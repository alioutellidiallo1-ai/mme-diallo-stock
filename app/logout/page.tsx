"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LogoutPage() {
  const router = useRouter();

  useEffect(() => {
    // 1. On supprime le cookie d'authentification
    document.cookie = "mme_diallo_auth=; path=/; max-age=0";
    
    // 2. On redirige vers l'écran de verrouillage
    router.replace("/lock");
    router.refresh();
  }, [router]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-900 text-white">
      <div className="text-center">
        <div className="text-4xl mb-4">🔒</div>
        <p>Déconnexion en cours...</p>
      </div>
    </div>
  );
}