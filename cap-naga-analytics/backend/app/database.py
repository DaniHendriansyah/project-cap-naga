import sqlite3
from pathlib import Path
import pandas as pd

BASE_DIR = Path(__file__).resolve().parents[1]
DB_PATH = BASE_DIR / "cap_naga.db"
CSV_PATH = BASE_DIR / "artifacts" / "hasil_prediksi_random_forest.csv"


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sku_standar TEXT UNIQUE NOT NULL,
            kategori_produk TEXT NOT NULL,
            brand TEXT NOT NULL,
            total_omzet REAL DEFAULT 0,
            rata2_omzet REAL DEFAULT 0,
            total_laba_kotor REAL DEFAULT 0,
            rata2_laba_kotor REAL DEFAULT 0,
            rata2_margin_persen REAL DEFAULT 0,
            median_margin_persen REAL DEFAULT 0,
            rasio_multi_item REAL DEFAULT 0,
            rasio_akhir_pekan REAL DEFAULT 0,
            jumlah_kanal_bayar INTEGER DEFAULT 1,
            recency_hari INTEGER DEFAULT 0,
            lama_umur_produk_hari INTEGER DEFAULT 1,
            margin_efektif_persen REAL DEFAULT 0,
            prediksi_rf TEXT,
            is_active INTEGER DEFAULT 1
        )
        """
    )
    conn.commit()

    # Seed otomatis dari CSV jika tabel masih kosong
    count = cur.execute("SELECT COUNT(*) FROM products").fetchone()[0]
    if count == 0 and CSV_PATH.exists():
        df = pd.read_csv(CSV_PATH)
        cols = [
            "sku_standar", "kategori_produk", "brand",
            "total_omzet", "rata2_omzet", "total_laba_kotor", "rata2_laba_kotor",
            "rata2_margin_persen", "median_margin_persen", "rasio_multi_item",
            "rasio_akhir_pekan", "jumlah_kanal_bayar", "recency_hari",
            "lama_umur_produk_hari", "margin_efektif_persen", "prediksi_rf",
        ]
        df_seed = df[cols].copy()
        df_seed["is_active"] = 1
        df_seed.to_sql("products", conn, if_exists="append", index=False)

    conn.close()