"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Home,
  ShoppingCart,
  Package,
  Users,
  Menu,
  BarChart3,
  Settings,
  LogOut,
} from "lucide-react";

export default function BottomNav() {
  const pathname = usePathname();
  const [sheetOpen, setSheetOpen] = useState(false);

  const links = [
    { href: "/", label: "Accueil", icon: Home },
    { href: "/sales", label: "Vendre", icon: ShoppingCart },
    { href: "/products", label: "Articles", icon: Package },
    { href: "/customers", label: "Clients", icon: Users },
  ];

  return (
    <>
      <nav className="md:hidden fixed bottom-0 w-full bg-white border-t border-slate-200 flex justify-around p-2 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-40">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive =
            pathname === link.href ||
            (link.href !== "/" && pathname.startsWith(link.href));
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
                isActive
                  ? "text-blue-600"
                  : "text-slate-400 hover:text-slate-600"
              }`}
            >
              <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
              <span
                className={`text-[10px] mt-1 ${
                  isActive ? "font-bold" : "font-medium"
                }`}
              >
                {link.label}
              </span>
            </Link>
          );
        })}

        <button
          onClick={() => setSheetOpen(true)}
          className="flex flex-col items-center p-2 rounded-lg transition-colors text-slate-400 hover:text-slate-600"
        >
          <Menu size={22} strokeWidth={2} />
          <span className="text-[10px] mt-1 font-medium">Menu</span>
        </button>
      </nav>

      {/* Bottom sheet */}
      {sheetOpen && (
        <div
          className="md:hidden fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-end"
          onClick={() => setSheetOpen(false)}
        >
          <div
            className="bg-white w-full rounded-t-2xl p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center mb-4">
              <div className="w-10 h-1 bg-slate-300 rounded-full"></div>
            </div>

            <Link
              href="/reports"
              onClick={() => setSheetOpen(false)}
              className="flex items-center gap-3 p-4 rounded-xl hover:bg-slate-50 transition"
            >
              <BarChart3 size={22} className="text-slate-600" />
              <span className="font-medium text-slate-800">Rapports</span>
            </Link>

            <Link
              href="/settings"
              onClick={() => setSheetOpen(false)}
              className="flex items-center gap-3 p-4 rounded-xl hover:bg-slate-50 transition"
            >
              <Settings size={22} className="text-slate-600" />
              <span className="font-medium text-slate-800">Paramètres</span>
            </Link>

            <Link
              href="/logout"
              onClick={() => setSheetOpen(false)}
              className="flex items-center gap-3 p-4 rounded-xl hover:bg-red-50 transition"
            >
              <LogOut size={22} className="text-red-500" />
              <span className="font-medium text-red-600">Déconnexion</span>
            </Link>
          </div>
        </div>
      )}
    </>
  );
}