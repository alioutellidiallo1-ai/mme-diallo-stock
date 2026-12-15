import { Suspense } from "react";
import { supabase } from "../../lib/supabase";
import Link from "next/link";
import { Plus, ChevronRight } from "lucide-react";

async function ProductList() {
  const { data: products } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (!products || products.length === 0) {
    return <p className="text-slate-500">Aucun article en catalogue.</p>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {products.map((product) => (
        <Link
          key={product.id}
          href={`/products/${product.id}`}
          className="bg-white rounded-xl shadow-sm border border-slate-100 hover:border-blue-400 hover:shadow-md transition group flex flex-col overflow-hidden"
        >
          {/* PHOTO DU PRODUIT */}
          {product.photo_url ? (
            <div className="w-full h-40 bg-slate-100 overflow-hidden">
              <img
                src={product.photo_url}
                alt={product.nom}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>
          ) : (
            <div className="w-full h-40 bg-slate-100 flex items-center justify-center text-slate-400">
              📷 Pas de photo
            </div>
          )}

          <div className="p-4 flex flex-col flex-1">
            <div className="flex justify-between items-start mb-2">
              <h3 className="font-bold text-lg text-slate-800 group-hover:text-blue-600 transition">
                {product.nom}
              </h3>
              <ChevronRight className="text-slate-300 group-hover:text-blue-500" />
            </div>

            <div className="text-sm text-slate-500 mb-4">
              <p>
                Prix de vente :{" "}
                <span className="font-semibold text-slate-700">
                  {product.prix_vente} FCFA
                </span>
              </p>
              <p className="text-xs mt-1">
                Ajouté le : {new Date(product.created_at).toLocaleDateString()}
              </p>
            </div>

            <div className="mt-auto pt-4 border-t border-slate-50">
              <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded">
                Gérer les variantes & Stock →
              </span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}

export default function ProductsPage() {
  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Catalogue</h1>
          <p className="text-sm text-slate-500">Tous vos articles en boutique</p>
        </div>
        <Link
          href="/products/new"
          className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition flex items-center gap-2 shadow-sm"
        >
          <Plus size={18} /> Nouvel Article
        </Link>
      </div>

      <Suspense
        fallback={<p className="text-slate-500">Chargement du catalogue...</p>}
      >
        <ProductList />
      </Suspense>
    </div>
  );
}