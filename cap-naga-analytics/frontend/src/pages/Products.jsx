import { useCallback, useEffect, useRef, useState } from "react";
import {
  Search,
  Sparkles,
  Plus,
  Pencil,
  Archive,
  Upload,
  X,
} from "lucide-react";
import api, { formatRupiah } from "../api/client";

const BADGE = {
  "FAST-MOVING": "bg-emerald-100 text-emerald-800",
  REGULAR: "bg-blue-100 text-blue-800",
  "SLOW-MOVING": "bg-amber-100 text-amber-800",
};

const INITIAL_FORM = {
  kategori_produk: "KULKAS",
  brand: "POLYTRON",
  total_omzet: 4500000,
  rata2_omzet: 2250000,
  total_laba_kotor: 550000,
  rata2_laba_kotor: 275000,
  rata2_margin_persen: 12.22,
  median_margin_persen: 12.22,
  rasio_multi_item: 0.5,
  rasio_akhir_pekan: 0.3,
  jumlah_kanal_bayar: 1,
  recency_hari: 30,
  lama_umur_produk_hari: 60,
  margin_efektif_persen: 12.22,
};

export default function Products() {
  const [filters, setFilters] = useState({ kategori: [], brand: [], kelas: [] });
  const [search, setSearch] = useState("");
  const [kategori, setKategori] = useState("");
  const [kelas, setKelas] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ total: 0, items: [] });

  // Simulasi Prediksi
  const [form, setForm] = useState(INITIAL_FORM);
  const [prediction, setPrediction] = useState(null);
  const [predicting, setPredicting] = useState(false);

  // Modal Tambah / Edit SKU
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSku, setEditingSku] = useState(null);
  const [crudForm, setCrudForm] = useState({ sku_standar: "", ...INITIAL_FORM });
  const [saving, setSaving] = useState(false);

  // Import CSV/Excel
  const fileInputRef = useRef(null);
  const [importing, setImporting] = useState(false);

  const fetchProducts = useCallback(() => {
    const params = { page, limit: 15 };
    if (search) params.search = search;
    if (kategori) params.kategori = kategori;
    if (kelas) params.kelas = kelas;

    api
      .get("/api/products", { params })
      .then((res) => setResult(res.data))
      .catch(console.error);
  }, [search, kategori, kelas, page]);

  const fetchFilters = useCallback(() => {
    api
      .get("/api/filters")
      .then((res) => setFilters(res.data))
      .catch(console.error);
  }, []);

  useEffect(() => {
    fetchFilters();
  }, [fetchFilters]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handlePredict = async (e) => {
    e.preventDefault();
    setPredicting(true);
    try {
      const payload = Object.fromEntries(
        Object.entries(form).map(([k, v]) =>
          k === "kategori_produk" || k === "brand" ? [k, v] : [k, Number(v)]
        )
      );
      const res = await api.post("/api/predict", payload);
      setPrediction(res.data);
    } catch (err) {
      console.error(err);
      alert("Gagal memprediksi. Cek nilai input dan pastikan backend berjalan.");
    } finally {
      setPredicting(false);
    }
  };

  const openCreateModal = () => {
    setEditingSku(null);
    setCrudForm({ sku_standar: "", ...INITIAL_FORM });
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingSku(item.sku_standar);
    setCrudForm({
      sku_standar: item.sku_standar,
      kategori_produk: item.kategori_produk,
      brand: item.brand,
      total_omzet: item.total_omzet,
      rata2_omzet: item.rata2_omzet,
      total_laba_kotor: item.total_laba_kotor,
      rata2_laba_kotor: item.rata2_laba_kotor,
      rata2_margin_persen: item.rata2_margin_persen,
      median_margin_persen: item.median_margin_persen,
      rasio_multi_item: item.rasio_multi_item,
      rasio_akhir_pekan: item.rasio_akhir_pekan,
      jumlah_kanal_bayar: item.jumlah_kanal_bayar,
      recency_hari: item.recency_hari,
      lama_umur_produk_hari: item.lama_umur_produk_hari,
      margin_efektif_persen: item.margin_efektif_persen,
    });
    setModalOpen(true);
  };

  const handleSaveCrud = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const numericConverted = Object.fromEntries(
        Object.entries(crudForm).map(([k, v]) =>
          ["sku_standar", "kategori_produk", "brand"].includes(k)
            ? [k, v]
            : [k, Number(v)]
        )
      );

      if (editingSku) {
        const { sku_standar, ...updatePayload } = numericConverted;
        await api.put(
          `/api/products/${encodeURIComponent(editingSku)}`,
          updatePayload
        );
        alert(`SKU "${editingSku}" berhasil diperbarui.`);
      } else {
        const res = await api.post("/api/products", numericConverted);
        alert(
          `SKU "${res.data.sku_standar}" ditambahkan (Prediksi: ${res.data.prediksi.prediksi_kelas}).`
        );
      }

      setModalOpen(false);
      fetchProducts();
      fetchFilters();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.detail || "Gagal menyimpan data SKU.");
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (sku) => {
    if (!window.confirm(`Arsipkan SKU "${sku}"? Data tidak akan tampil di daftar aktif.`)) {
      return;
    }
    try {
      await api.delete(`/api/products/${encodeURIComponent(sku)}`);
      fetchProducts();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.detail || "Gagal mengarsipkan SKU.");
    }
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await api.post("/api/products/import", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      alert(`Import selesai: ${res.data.total_rows_diproses} baris diproses.`);
      fetchProducts();
      fetchFilters();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.detail || "Gagal mengimpor file.");
    } finally {
      setImporting(false);
      e.target.value = "";
    }
  };

  const totalPages = Math.max(1, Math.ceil(result.total / 15));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Produk &amp; Simulasi Klasifikasi
          </h2>
          <p className="text-sm text-slate-500">
            Kelola SKU di SQLite, impor laporan baru, atau simulasikan prediksi produk.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            className="hidden"
            onChange={handleImportFile}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
            className="flex items-center gap-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium text-sm px-4 py-2 rounded-lg transition disabled:opacity-60"
          >
            <Upload className="w-4 h-4" />
            {importing ? "Mengimpor..." : "Import CSV/Excel"}
          </button>
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm px-4 py-2 rounded-lg transition"
          >
            <Plus className="w-4 h-4" />
            Tambah SKU
          </button>
        </div>
      </div>

      {/* Form Simulasi Prediksi */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-5 h-5 text-blue-600" />
          <h3 className="font-semibold text-slate-800">
            Simulasi Prediksi SKU Baru (Tanpa Simpan)
          </h3>
        </div>
        <form onSubmit={handlePredict} className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          {Object.keys(INITIAL_FORM).map((key) => (
            <label key={key} className="flex flex-col gap-1">
              <span className="text-xs text-slate-500">{key}</span>
              <input
                type={key === "kategori_produk" || key === "brand" ? "text" : "number"}
                step="any"
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </label>
          ))}
          <div className="col-span-2 md:col-span-4 flex flex-wrap items-center gap-4 pt-2">
            <button
              type="submit"
              disabled={predicting}
              className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-5 py-2 rounded-lg transition disabled:opacity-60"
            >
              {predicting ? "Memprediksi..." : "Prediksi Kelas"}
            </button>
            {prediction && (
              <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2">
                <span className="text-slate-500">Hasil:</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${BADGE[prediction.prediksi_kelas]}`}
                >
                  {prediction.prediksi_kelas}
                </span>
                <span className="text-xs text-slate-600">
                  {Object.entries(prediction.probabilitas)
                    .map(([k, v]) => `${k}: ${(v * 100).toFixed(1)}%`)
                    .join(" | ")}
                </span>
              </div>
            )}
          </div>
        </form>
      </div>

      {/* Filter & Tabel Produk */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Cari nama SKU..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={kategori}
            onChange={(e) => {
              setKategori(e.target.value);
              setPage(1);
            }}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
          >
            <option value="">Semua Kategori</option>
            {filters.kategori.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
          <select
            value={kelas}
            onChange={(e) => {
              setKelas(e.target.value);
              setPage(1);
            }}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
          >
            <option value="">Semua Kelas</option>
            {filters.kelas.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b">
              <tr>
                <th className="px-3 py-2.5">SKU</th>
                <th className="px-3 py-2.5">Kategori</th>
                <th className="px-3 py-2.5">Brand</th>
                <th className="px-3 py-2.5 text-right">Omzet</th>
                <th className="px-3 py-2.5 text-right">Margin</th>
                <th className="px-3 py-2.5">Prediksi RF</th>
                <th className="px-3 py-2.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result.items.map((item) => (
                <tr key={item.sku_standar} className="hover:bg-slate-50">
                  <td className="px-3 py-2.5 font-medium text-slate-900">
                    {item.sku_standar}
                  </td>
                  <td className="px-3 py-2.5">{item.kategori_produk}</td>
                  <td className="px-3 py-2.5">{item.brand}</td>
                  <td className="px-3 py-2.5 text-right">
                    {formatRupiah(item.total_omzet)}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    {Number(item.margin_efektif_persen).toFixed(1)}%
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${BADGE[item.prediksi_rf]}`}
                    >
                      {item.prediksi_rf}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => openEditModal(item)}
                        title="Edit SKU"
                        className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleArchive(item.sku_standar)}
                        title="Arsipkan SKU"
                        className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded"
                      >
                        <Archive className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-2">
          <span>
            Menampilkan {result.items.length} dari {result.total.toLocaleString("id-ID")} SKU
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1 border rounded disabled:opacity-40"
            >
              Prev
            </button>
            <span>
              Hal {page} / {totalPages}
            </span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1 border rounded disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Modal Tambah / Edit SKU */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editingSku ? `Edit SKU: ${editingSku}` : "Tambah SKU Baru"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCrud} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {!editingSku && (
                <label className="flex flex-col gap-1 sm:col-span-2">
                  <span className="text-xs font-medium text-slate-600">sku_standar *</span>
                  <input
                    type="text"
                    required
                    value={crudForm.sku_standar}
                    onChange={(e) =>
                      setCrudForm({ ...crudForm, sku_standar: e.target.value })
                    }
                    placeholder="Contoh: KULKAS POLYTRON PRW25MNX BARU"
                    className="border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </label>
              )}

              {Object.keys(INITIAL_FORM).map((key) => (
                <label key={key} className="flex flex-col gap-1">
                  <span className="text-xs text-slate-500">{key}</span>
                  <input
                    type={
                      key === "kategori_produk" || key === "brand" ? "text" : "number"
                    }
                    step="any"
                    required
                    value={crudForm[key]}
                    onChange={(e) =>
                      setCrudForm({ ...crudForm, [key]: e.target.value })
                    }
                    className="border border-slate-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </label>
              ))}

              <div className="sm:col-span-2 flex justify-end gap-2 pt-4 border-t mt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm border rounded-lg hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : editingSku ? "Simpan Perubahan" : "Simpan & Prediksi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}