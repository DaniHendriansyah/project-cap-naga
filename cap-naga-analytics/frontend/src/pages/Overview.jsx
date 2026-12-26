import { useEffect, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import { Package, TrendingUp, DollarSign, Percent } from "lucide-react";
import api, { formatRupiah } from "../api/client";

const COLORS = {
  "FAST-MOVING": "#10b981",
  REGULAR: "#3b82f6",
  "SLOW-MOVING": "#f59e0b",
};

export default function Overview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/api/summary")
      .then((res) => setData(res.data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-slate-500">Memuat ringkasan data...</p>;
  if (!data) return <p className="text-red-600">Gagal memuat data. Pastikan backend FastAPI berjalan di port 8000.</p>;

  const pieData = Object.entries(data.distribusi_prediksi).map(([name, value]) => ({
    name,
    value,
  }));

  const cards = [
    { label: "Total SKU", value: data.total_sku.toLocaleString("id-ID"), icon: Package, color: "text-blue-600 bg-blue-50" },
    { label: "Total Omzet", value: formatRupiah(data.total_omzet), icon: TrendingUp, color: "text-emerald-600 bg-emerald-50" },
    { label: "Total Laba Kotor", value: formatRupiah(data.total_laba_kotor), icon: DollarSign, color: "text-indigo-600 bg-indigo-50" },
    { label: "Rata-rata Margin", value: `${data.rata2_margin_persen}%`, icon: Percent, color: "text-amber-600 bg-amber-50" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Ringkasan Performa</h2>
        <p className="text-sm text-slate-500">Gambaran umum SKU dan distribusi hasil klasifikasi Random Forest.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-xl border border-slate-200 p-5 flex items-center gap-4 shadow-sm">
            <div className={`p-3 rounded-lg ${color}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">{label}</p>
              <p className="text-lg font-bold text-slate-900">{value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-4">Distribusi Kelas Produk</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={COLORS[entry.name] || "#94a3b8"} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-4">Top 10 Kategori (Omzet)</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.top_kategori} layout="vertical" margin={{ left: 40, right: 20 }}>
                <XAxis type="number" tickFormatter={(v) => `${(v / 1e9).toFixed(1)}M`} />
                <YAxis type="category" dataKey="kategori_produk" width={120} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatRupiah(v)} />
                <Bar dataKey="total_omzet" fill="#2563eb" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}