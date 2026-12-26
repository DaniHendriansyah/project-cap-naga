from pydantic import BaseModel, Field


class ProductPredictRequest(BaseModel):
    kategori_produk: str = Field(..., example="KULKAS")
    brand: str = Field(..., example="POLYTRON")
    total_omzet: float = Field(..., gt=0, example=4500000)
    rata2_omzet: float = Field(..., gt=0, example=2250000)
    total_laba_kotor: float = Field(..., ge=0, example=550000)
    rata2_laba_kotor: float = Field(..., ge=0, example=275000)
    rata2_margin_persen: float = Field(..., ge=0, example=12.22)
    median_margin_persen: float = Field(..., ge=0, example=12.22)
    rasio_multi_item: float = Field(0.0, ge=0, le=1, example=0.5)
    rasio_akhir_pekan: float = Field(0.0, ge=0, le=1, example=0.3)
    jumlah_kanal_bayar: int = Field(1, ge=1, example=1)
    recency_hari: int = Field(30, ge=0, example=30)
    lama_umur_produk_hari: int = Field(60, ge=1, example=60)
    margin_efektif_persen: float = Field(..., ge=0, example=12.22)

from typing import Optional


class ProductCreate(ProductPredictRequest):
    sku_standar: str = Field(..., example="KULKAS POLYTRON PRW25MNX BARU")


class ProductUpdate(BaseModel):
    kategori_produk: Optional[str] = None
    brand: Optional[str] = None
    total_omzet: Optional[float] = None
    rata2_omzet: Optional[float] = None
    total_laba_kotor: Optional[float] = None
    rata2_laba_kotor: Optional[float] = None
    rata2_margin_persen: Optional[float] = None
    median_margin_persen: Optional[float] = None
    rasio_multi_item: Optional[float] = None
    rasio_akhir_pekan: Optional[float] = None
    jumlah_kanal_bayar: Optional[int] = None
    recency_hari: Optional[int] = None
    lama_umur_produk_hari: Optional[int] = None
    margin_efektif_persen: Optional[float] = None