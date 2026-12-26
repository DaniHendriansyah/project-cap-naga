import io

from fastapi import File, UploadFile
from app.database import get_conn, init_db
from app.schemas import ProductCreate, ProductUpdate

from pathlib import Path
from typing import Optional


import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from app.schemas import ProductPredictRequest
from app.services.apriori_service import get_category_rules, get_sku_rules
from app.services.ml_service import predict_product

DATA_PATH = Path(__file__).resolve().parents[1] / "artifacts" / "hasil_prediksi_random_forest.csv"

app = FastAPI(
    title="Cap Naga Analytics API",
    version="0.1.0",
    description="API MVP untuk klasifikasi performa produk dan rekomendasi bundling Toko Cap Naga Elektronik Baru.",
)

init_db()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def _load_active_products_df() -> pd.DataFrame:
    conn = get_conn()
    try:
        return pd.read_sql_query("SELECT * FROM products WHERE is_active = 1", conn)
    finally:
        conn.close()


@app.get("/api/summary")
def get_summary():
    df_products = _load_active_products_df()
    dist_pred = df_products["prediksi_rf"].value_counts().to_dict()
    top_kategori = (
        df_products.groupby("kategori_produk", as_index=False)
        .agg(
            total_sku=("sku_standar", "count"),
            total_omzet=("total_omzet", "sum"),
            total_laba=("total_laba_kotor", "sum"),
        )
        .sort_values("total_omzet", ascending=False)
        .head(10)
        .to_dict(orient="records")
    )
    top_brand = (
        df_products.groupby("brand", as_index=False)
        .agg(total_sku=("sku_standar", "count"), total_omzet=("total_omzet", "sum"))
        .sort_values("total_omzet", ascending=False)
        .head(10)
        .to_dict(orient="records")
    )
    return {
        "total_sku": int(len(df_products)),
        "total_omzet": float(df_products["total_omzet"].sum()),
        "total_laba_kotor": float(df_products["total_laba_kotor"].sum()),
        "rata2_margin_persen": round(float(df_products["margin_efektif_persen"].mean()), 2),
        "distribusi_prediksi": dist_pred,
        "top_kategori": top_kategori,
        "top_brand": top_brand,
    }


@app.get("/api/products")
def get_products(
    search: Optional[str] = Query(None, description="Cari nama SKU"),
    kategori: Optional[str] = Query(None),
    brand: Optional[str] = Query(None),
    kelas: Optional[str] = Query(None, description="FAST-MOVING / REGULAR / SLOW-MOVING"),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
):
    df = _load_active_products_df()
    if search:
        df = df[df["sku_standar"].astype(str).str.lower().str.contains(search.strip().lower(), na=False)]
    if kategori:
        df = df[df["kategori_produk"].astype(str).str.upper() == kategori.strip().upper()]
    if brand:
        df = df[df["brand"].astype(str).str.upper() == brand.strip().upper()]
    if kelas:
        df = df[df["prediksi_rf"].astype(str).str.upper() == kelas.strip().upper()]

    total = int(len(df))
    start = (page - 1) * limit
    end = start + limit
    slice_df = df.iloc[start:end]
    items = slice_df.where(pd.notnull(slice_df), None).to_dict(orient="records")

    return {
        "total": total,
        "page": page,
        "limit": limit,
        "items": items,
    }


@app.get("/api/filters")
def get_filters():
    df_products = _load_active_products_df()
    return {
        "kategori": sorted(df_products["kategori_produk"].dropna().unique().tolist()),
        "brand": sorted(df_products["brand"].dropna().unique().tolist()),
        "kelas": ["FAST-MOVING", "REGULAR", "SLOW-MOVING"],
    }


@app.get("/api/bundling")
def get_bundling(
    kategori: Optional[str] = Query(None),
    sku: Optional[str] = Query(None),
):
    sku_rules = get_sku_rules(sku)
    kategori_rules = get_category_rules(kategori)
    return {
        "rules_sku": sku_rules,
        "rules_kategori": kategori_rules,
        "catatan_rules_sku": "Support sangat kecil; gunakan sebagai highlight bundling terbatas atau fallback ke rules_kategori.",
    }


@app.post("/api/predict")
def predict_sku(payload: ProductPredictRequest):
    try:
        return predict_product(payload.model_dump())
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Gagal melakukan prediksi: {exc}")

@app.post("/api/products")
def create_product(payload: ProductCreate):
    data = payload.model_dump()
    features = {k: v for k, v in data.items() if k != "sku_standar"}
    pred = predict_product(features)
    data["prediksi_rf"] = pred["prediksi_kelas"]

    conn = get_conn()
    try:
        cols = ", ".join(data.keys())
        placeholders = ", ".join(["?"] * len(data))
        conn.execute(
            f"INSERT INTO products ({cols}) VALUES ({placeholders})",
            list(data.values()),
        )
        conn.commit()
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Gagal menyimpan SKU: {exc}")
    finally:
        conn.close()

    return {"status": "created", "sku_standar": data["sku_standar"], "prediksi": pred}


@app.put("/api/products/{sku_standar}")
def update_product(sku_standar: str, payload: ProductUpdate):
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="Tidak ada data yang diubah")

    conn = get_conn()
    try:
        set_clause = ", ".join([f"{k} = ?" for k in updates.keys()])
        cur = conn.execute(
            f"UPDATE products SET {set_clause} WHERE sku_standar = ? AND is_active = 1",
            [*updates.values(), sku_standar],
        )
        conn.commit()
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="SKU tidak ditemukan")
    finally:
        conn.close()

    return {"status": "updated", "sku_standar": sku_standar, "updated_fields": list(updates.keys())}


@app.delete("/api/products/{sku_standar}")
def archive_product(sku_standar: str):
    conn = get_conn()
    try:
        cur = conn.execute(
            "UPDATE products SET is_active = 0 WHERE sku_standar = ? AND is_active = 1",
            (sku_standar,),
        )
        conn.commit()
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="SKU tidak ditemukan")
    finally:
        conn.close()

    return {"status": "archived", "sku_standar": sku_standar}


@app.post("/api/products/import")
async def import_products(file: UploadFile = File(...)):
    content = await file.read()
    filename = file.filename.lower()
    if filename.endswith(".csv"):
        df = pd.read_csv(io.BytesIO(content))
    elif filename.endswith((".xlsx", ".xls")):
        df = pd.read_excel(io.BytesIO(content))
    else:
        raise HTTPException(status_code=400, detail="Format file harus .csv atau .xlsx")

    required = ["sku_standar", "kategori_produk", "brand", "total_omzet", "margin_efektif_persen"]
    missing = [c for c in required if c not in df.columns]
    if missing:
        raise HTTPException(status_code=400, detail=f"Kolom wajib hilang: {missing}")

    inserted = 0
    conn = get_conn()
    try:
        for _, row in df.iterrows():
            features = {
                "kategori_produk": str(row["kategori_produk"]),
                "brand": str(row["brand"]),
                "total_omzet": float(row.get("total_omzet", 0)),
                "rata2_omzet": float(row.get("rata2_omzet", row.get("total_omzet", 0))),
                "total_laba_kotor": float(row.get("total_laba_kotor", 0)),
                "rata2_laba_kotor": float(row.get("rata2_laba_kotor", 0)),
                "rata2_margin_persen": float(row.get("rata2_margin_persen", row.get("margin_efektif_persen", 0))),
                "median_margin_persen": float(row.get("median_margin_persen", row.get("margin_efektif_persen", 0))),
                "rasio_multi_item": float(row.get("rasio_multi_item", 0)),
                "rasio_akhir_pekan": float(row.get("rasio_akhir_pekan", 0)),
                "jumlah_kanal_bayar": int(row.get("jumlah_kanal_bayar", 1)),
                "recency_hari": int(row.get("recency_hari", 0)),
                "lama_umur_produk_hari": int(row.get("lama_umur_produk_hari", 1)),
                "margin_efektif_persen": float(row.get("margin_efektif_persen", 0)),
            }
            pred = predict_product(features)["prediksi_kelas"]
            conn.execute(
                """
                INSERT OR IGNORE INTO products (
                    sku_standar, kategori_produk, brand, total_omzet, rata2_omzet,
                    total_laba_kotor, rata2_laba_kotor, rata2_margin_persen, median_margin_persen,
                    rasio_multi_item, rasio_akhir_pekan, jumlah_kanal_bayar, recency_hari,
                    lama_umur_produk_hari, margin_efektif_persen, prediksi_rf, is_active
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
                """,
                (
                    str(row["sku_standar"]), features["kategori_produk"], features["brand"],
                    features["total_omzet"], features["rata2_omzet"], features["total_laba_kotor"],
                    features["rata2_laba_kotor"], features["rata2_margin_persen"], features["median_margin_persen"],
                    features["rasio_multi_item"], features["rasio_akhir_pekan"], features["jumlah_kanal_bayar"],
                    features["recency_hari"], features["lama_umur_produk_hari"], features["margin_efektif_persen"],
                    pred,
                ),
            )
            inserted += conn.total_changes > 0 and 1 or 0
        conn.commit()
    finally:
        conn.close()

    return {"status": "imported", "total_rows_diproses": len(df)}