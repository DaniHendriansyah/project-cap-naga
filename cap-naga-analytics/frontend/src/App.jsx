import { BrowserRouter, NavLink, Route, Routes } from "react-router-dom";
import { LayoutDashboard, PackageSearch, Layers } from "lucide-react";
import Overview from "./pages/Overview";
import Products from "./pages/Products";
import Bundling from "./pages/Bundling";

const navItems = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/products", label: "Produk & Prediksi", icon: PackageSearch },
  { to: "/bundling", label: "Bundling Apriori", icon: Layers },
];

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col md:flex-row">
        <aside className="w-full md:w-64 bg-slate-900 text-white p-5 flex-shrink-0">
          <div className="mb-8">
            <h1 className="text-lg font-bold tracking-tight">Cap Naga Analytics</h1>
            <p className="text-xs text-slate-400">Toko Cap Naga Elektronik Baru</p>
          </div>
          <nav className="flex md:flex-col gap-2">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full">
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route path="/products" element={<Products />} />
            <Route path="/bundling" element={<Bundling />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}