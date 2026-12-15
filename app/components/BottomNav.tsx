"use client"; // Obligatoire pour utiliser usePathname

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ShoppingCart, Package, Users } from "lucide-react";

export default function BottomNav() {
  const pathname = usePathname();

  // On définit nos liens
  const links = [
    { href: "/", label: "Accueil", icon: Home },
    { href: "/sales", label: "Vendre", icon: ShoppingCart },
    { href: "/products", label: "Articles", icon: Package },
    { href: "/customers", label: "Clients", icon: Users },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 w-full bg-white border-t border-slate-200 flex justify-around p-2 pb-safe shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-50">
      {links.map((link) => {
        const Icon = link.icon;
        // On vérifie si on est sur la page active
        const isActive = pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href));

        return (
          <Link
            key={link.href}
            href={link.href}
            className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
              isActive ? "text-blue-600" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
            <span className={`text-[10px] mt-1 ${isActive ? "font-bold" : "font-medium"}`}>
              {link.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}