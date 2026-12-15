import { Suspense } from "react";
import ProductDetailClient from "./ProductDetailClient";

// Config autorisée car ce fichier est un Server Component (pas de "use client")
export const instant = false;

export default function ProductDetailPage() {
  return (
    <Suspense fallback={<div className="p-6 text-slate-500">Chargement de la fiche produit...</div>}>
      <ProductDetailClient />
    </Suspense>
  );
}