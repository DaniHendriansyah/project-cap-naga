import { useEffect, useState } from "react";
import { ArrowRight, Layers, Tag } from "lucide-react";
import api from "../api/client";

export default function Bundling() {
  const [data, setData] = useState({ rules_kategori: [], rules_sku: [], catatan_rules_sku: "" });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/api/bundling")
      .then((res) => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-slate-500">Memuat aturan bundling Apriori...</p>;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Rekomendasi Bundling (Apriori)</h2>
        <p className="text-sm text-slate-500">Pola pembelian bersama antar kategori dan SKU untuk strategi cross-selling.</p>
      </div>

      {/* Rules Kategori */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Layers className="w-5 h-5 text-blue-600" />
          <h3 className="font-semibold text-slate-800">Rekomendasi Utama — Antar Kategori ({data.rules_kategori.length} aturan)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b">
              <tr>
                <th className="px-3 py-2.5">Jika Membeli</th>
                <th className="px-3 py-2.5"></th>
                <th className="px-3 py-2.5">Cenderung Membeli</th>
                <th className="px-3 py-2.5 text-right">Support</th>
                <th className="px-3 py-2.5 text-right">Confidence</th>
                <th className="px-3 py-2.5 text-right">Lift</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.rules_kategori.map((r, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="px-3 py-2.5 font-medium text-slate-900">{r.antecedents}</td>
                  <td className="px-3 py-2.5 text-slate-400"><ArrowRight className="w-4 h-4" /></td>
                  <td className="px-3 py-2.5 font-medium text-blue-700">{r.consequents}</td>
                  <td className="px-3 py-2.5 text-right">{(r.support * 100).toFixed(2)}%</td>
                  <td className="px-3 py-2.5 text-right">{(r.confidence * 100).toFixed(1)}%</td>
                  <td className="px-3 py-2.5 text-right font-semibold">{Number(r.lift).toFixed(2)}x</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Rules SKU */}
      <div className="bg-white rounded-xl border border-amber-200 p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-1">
          <Tag className="w-5 h-5 text-amber-600" />
          <h3 className="font-semibold text-slate-800">Highlight Spesifik — Antar SKU ({data.rules_sku.length} aturan)</h3>
        </div>
        <p className="text-xs text-amber-700 mb-4">{data.catatan_rules_sku}</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-amber-50 text-slate-700 text-xs uppercase border-b border-amber-200">
              <tr>
                <th className="px-3 py-2.5">SKU Asal</th>
                <th className="px-3 py-2.5"></th>
                <th className="px-3 py-2.5">Pasangan SKU</th>
                <th className="px-3 py-2.5 text-right">Support</th>
                <th className="px-3 py-2.5 text-right">Confidence</th>
                <th className="px-3 py-2.5 text-right">Lift</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-100">
              {data.rules_sku.map((r, idx) => (
                <tr key={idx} className="hover:bg-amber-50/50">
                  <td className="px-3 py-2.5 font-medium text-slate-900">{r.antecedents}</td>
                  <td className="px-3 py-2.5 text-amber-500"><ArrowRight className="w-4 h-4" /></td>
                  <td className="px-3 py-2.5 font-medium text-amber-800">{r.consequents}</td>
                  <td className="px-3 py-2.5 text-right">{(r.support * 100).toFixed(2)}%</td>
                  <td className="px-3 py-2.5 text-right">{(r.confidence * 100).toFixed(1)}%</td>
                  <td className="px-3 py-2.5 text-right font-semibold">{Number(r.lift).toFixed(2)}x</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}