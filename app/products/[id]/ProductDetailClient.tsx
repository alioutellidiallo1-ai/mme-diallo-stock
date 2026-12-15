"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";
import { ArrowLeft, Plus, Save, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

// Liste de bases pour les tailles
const TAILLES_STANDARD = ["S", "M", "L", "XL", "XXL"];
const TAILLES_ENFANTS = ["2 ans", "4 ans", "6 ans", "8 ans", "10 ans", "12 ans", "14 ans"];

export default function ProductDetailClient() {
  const params = useParams();
  const productId = params.id as string;

  const [product, setProduct] = useState<any>(null);
  const [variants, setVariants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Formulaire nouvelle variante
  const [taille, setTaille] = useState("");
  const [couleur, setCouleur] = useState("");
  const [stockInitial, setStockInitial] = useState("");
  const [codeBarre, setCodeBarre] = useState("");

  const chargerDonnees = async () => {
    // Charger le produit
    const { data: prod } = await supabase
      .from("products")
      .select("*")
      .eq("id", productId)
      .single();
    if (prod) setProduct(prod);

    // Charger ses variantes
    const { data: vars } = await supabase
      .from("variants")
      .select("*")
      .eq("product_id", productId)
      .order("created_at", { ascending: false });
    if (vars) setVariants(vars);

    setLoading(false);
  };

  useEffect(() => {
    chargerDonnees();
  }, [productId]);

  const handleAjouterVariante = async (e: React.FormEvent) => {
    e.preventDefault();

    const { error } = await supabase.from("variants").insert([
      {
        product_id: productId,
        taille: taille,
        couleur: couleur,
        stock: parseInt(stockInitial) || 0,
        code_barre: codeBarre || null,
        seuil_min: 3,
      },
    ]);

    if (error) {
      alert("Erreur : " + error.message);
    } else {
      setTaille("");
      setCouleur("");
      setStockInitial("");
      setCodeBarre("");
      chargerDonnees();
    }
  };

  if (loading) return <div className="p-6">Chargement...</div>;
  if (!product) return <div className="p-6">Article introuvable.</div>;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* EN-TÊTE AVEC PHOTO */}
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/products"
          className="p-2 bg-slate-200 rounded-full hover:bg-slate-300 transition"
        >
          <ArrowLeft size={20} />
        </Link>

        {product.photo_url ? (
          <img
            src={product.photo_url}
            alt={product.nom}
            className="w-20 h-20 rounded-lg object-cover border border-slate-200"
          />
        ) : (
          <div className="w-20 h-20 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 text-2xl">
            📷
          </div>
        )}

        <div>
          <h1 className="text-2xl font-bold text-slate-800">{product.nom}</h1>
          <p className="text-sm text-slate-500">
            Prix de vente : {product.prix_vente} FCFA | Prix d'achat :{" "}
            {product.prix_achat} FCFA
          </p>
        </div>
      </div>

      {/* GRILLE : FORMULAIRE + TABLEAU */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Formulaire d'ajout de variante */}
        <div className="md:col-span-1">
          <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-100">
            <h2 className="text-lg font-bold mb-4 text-slate-800">
              Ajouter une variante
            </h2>
            <form onSubmit={handleAjouterVariante} className="space-y-4">
              <div>
                <label className="block text-sm text-slate-700 mb-1">
                  Taille
                </label>
                <input
                  type="text"
                  required
                  list="tailles-suggestions"
                  className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Ex: M, 4 ans..."
                  value={taille}
                  onChange={(e) => setTaille(e.target.value)}
                />
                <datalist id="tailles-suggestions">
                  {TAILLES_STANDARD.map((t) => (
                    <option key={t} value={t} />
                  ))}
                  {TAILLES_ENFANTS.map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-sm text-slate-700 mb-1">
                  Couleur
                </label>
                <input
                  type="text"
                  required
                  className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Ex: Rouge, Bleu..."
                  value={couleur}
                  onChange={(e) => setCouleur(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm text-slate-700 mb-1">
                  Stock initial
                </label>
                <input
                  type="number"
                  required
                  className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="0"
                  value={stockInitial}
                  onChange={(e) => setStockInitial(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm text-slate-700 mb-1">
                  Code-barres (Optionnel)
                </label>
                <input
                  type="text"
                  className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Scanner ou saisir"
                  value={codeBarre}
                  onChange={(e) => setCodeBarre(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="w-full bg-slate-800 text-white font-medium py-2 rounded-lg hover:bg-slate-900 transition flex items-center justify-center gap-2"
              >
                <Plus size={18} /> Ajouter au stock
              </button>
            </form>
          </div>
        </div>

        {/* Liste des variantes existantes */}
        <div className="md:col-span-2">
          <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="p-3 text-sm font-semibold text-slate-600">
                    Taille
                  </th>
                  <th className="p-3 text-sm font-semibold text-slate-600">
                    Couleur
                  </th>
                  <th className="p-3 text-sm font-semibold text-slate-600">
                    Code-barres
                  </th>
                  <th className="p-3 text-sm font-semibold text-slate-600 text-center">
                    Stock
                  </th>
                </tr>
              </thead>
              <tbody>
                {variants.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-6 text-center text-slate-500">
                      Aucune variante en stock. Ajoutez-en une à gauche.
                    </td>
                  </tr>
                ) : (
                  variants.map((variant) => (
                    <tr
                      key={variant.id}
                      className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                    >
                      <td className="p-3 font-medium">{variant.taille}</td>
                      <td className="p-3">{variant.couleur}</td>
                      <td className="p-3 text-sm text-slate-500">
                        {variant.code_barre || "-"}
                      </td>
                      <td className="p-3 text-center">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-sm font-bold ${
                            variant.stock > variant.seuil_min
                              ? "bg-green-100 text-green-700"
                              : variant.stock > 0
                              ? "bg-orange-100 text-orange-700"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {variant.stock}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}