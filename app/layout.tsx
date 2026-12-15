import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Home, ShoppingCart, Package, Users, BarChart3, Settings, LogOut } from "lucide-react";
import Link from "next/link";
import BottomNav from "./components/BottomNav";
import { LogoFull } from "./components/Logo";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Boutique Mme Diallo",
  description: "Application de gestion de stock et de ventes",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
        <html lang="fr" suppressHydrationWarning>
      <body className={`${inter.className} flex h-screen overflow-hidden bg-slate-50`}>
        
        {/* MENU LATÉRAL (Pour PC/Tablette) */}
        <aside className="hidden md:flex flex-col w-64 bg-slate-900 text-white h-full">
          <div className="p-6 border-b border-slate-800 flex justify-center">
            <LogoFull className="text-white" />
          </div>
          <nav className="flex-1 p-4 space-y-2">
            <Link href="/" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-800 transition">
              <Home size={20} /> Tableau de bord
            </Link>
            <Link href="/sales" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-800 transition">
              <ShoppingCart size={20} /> Nouvelle Vente
            </Link>
            <Link href="/products" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-800 transition">
              <Package size={20} /> Articles
            </Link>
            <Link href="/customers" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-800 transition">
              <Users size={20} /> Clients
            </Link>
            <Link href="/reports" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-800 transition">
              <BarChart3 size={20} /> Rapports
            </Link>
          </nav>
          <div className="p-4 border-t border-slate-800">
            <Link href="/settings" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-800 transition">
              <Settings size={20} /> Paramètres
            </Link>
          </div>
          <div className="p-4 border-t border-slate-800">
  <Link
    href="/logout"
    className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-800 transition text-red-400"
  >
    <LogOut size={20} /> Déconnexion
  </Link>
</div>
        </aside>

        {/* CONTENU PRINCIPAL */}
        <main className="flex-1 h-full overflow-y-auto pb-20 md:pb-0">
          {children}
        </main>

        {/* MENU DU BAS (Pour Mobile) - Uniquement ce composant ! */}
        <BottomNav />

      </body>
    </html>
  );
}