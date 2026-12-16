import { Suspense } from "react";
import ProductDetailClient from "./ProductDetailClient";

export const instant = false;

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <Suspense
      fallback={
        <div className="p-6 text-slate-500">Chargement de la fiche produit...</div>
      }
    >
      <ProductDetailClient productId={id} />
    </Suspense>
  );
}