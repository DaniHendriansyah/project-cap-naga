from pathlib import Path
import numpy as np
import pandas as pd

APRIORI_PATH = Path(__file__).resolve().parents[2] / "artifacts" / "Hasil_Apriori_Resmi_Cap_Naga.xlsx"

_rules_kategori = None
_rules_sku = None


def _clean_df_for_json(df: pd.DataFrame) -> list[dict]:
    cleaned = df.replace([np.inf, -np.inf], None)
    cleaned = cleaned.where(pd.notnull(cleaned), None)
    return cleaned.to_dict(orient="records")


def _load_rules():
    global _rules_kategori, _rules_sku
    if _rules_kategori is None:
        _rules_kategori = pd.read_excel(APRIORI_PATH, sheet_name="Rules_Kategori")
    if _rules_sku is None:
        _rules_sku = pd.read_excel(APRIORI_PATH, sheet_name="Rules_SKU")


def get_category_rules(kategori: str | None = None) -> list[dict]:
    _load_rules()
    df = _rules_kategori.copy()
    if kategori:
        k = kategori.strip().lower()
        df = df[df["antecedents"].astype(str).str.lower().str.contains(k, na=False)]
    df = df.sort_values(by=["lift", "confidence"], ascending=False)
    return _clean_df_for_json(df)


def get_sku_rules(sku: str | None = None) -> list[dict]:
    _load_rules()
    df = _rules_sku.copy()
    if sku:
        s = sku.strip().lower()
        df = df[df["antecedents"].astype(str).str.lower().str.contains(s, na=False)]
    df = df.sort_values(by=["lift", "confidence"], ascending=False)
    return _clean_df_for_json(df)