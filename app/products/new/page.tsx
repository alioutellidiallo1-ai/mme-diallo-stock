"use client";

import { useState } from "react";
import { supabase } from "../../../lib/supabase";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Upload, X } from "lucide-react";
import Link from "next/link";

export default function AjouterProduit() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string>("");
  const [photoPreview, setPhotoPreview] = useState<string>("");

  const [formData, setFormData] = useState({
    nom: "",
    categorie: "Hommes",
    prix_achat: "",
    prix_vente: "",
  });

  // ==========================================
  // UPLOAD DE LA PHOTO
  // ==========================================
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Vérification taille (5 Mo max)
    if (file.size > 5 * 1024 * 1024) {
      alert("La photo ne doit pas dépasser 5 Mo.");
      return;
    }

    setUploading(true);

    try {
      // On génère un nom unique pour éviter les collisions
      const ext = file.name.split(".").pop();
      const fileName = `product_${Date.now()}.${ext}`;

      // Upload vers Supabase Storage
      const { error: uploadErr } = await supabase.storage
        .from("product-photos")
        .upload(fileName, file, {
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadErr) throw uploadErr;

      // On récupère l'URL publique
      const { data: urlData } = supabase.storage
        .from("product-photos")
        .getPublicUrl(fileName);

      setPhotoUrl(urlData.publicUrl);
      setPhotoPreview(URL.createObjectURL(file));
    } catch (err: any) {
      alert("Erreur upload : " + err.message);
    } finally {
      setUploading(false);
    }
  };

  // ==========================================
  // ENREGISTREMENT DU PRODUIT
  // ==========================================
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { error } = await supabase.from("products").insert([
      {
        nom: formData.nom,
        prix_achat: parseFloat(formData.prix_achat),
        prix_vente: parseFloat(formData.prix_vente),
        photo_url: photoUrl || null,
      },
    ]);

    if (error) {
      alert("Erreur : " + error.message);
    } else {
      alert("Produit ajouté avec succès !");
      router.push("/products");
    }
    setLoading(false);
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/products"
          className="p-2 bg-slate-200 rounded-full hover:bg-slate-300 transition"
        >
          <ArrowLeft size={20} />
        </Link>
        <h1 className="text-2xl font-bold text-slate-800">Ajouter un article</h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 space-y-4"
      >
        {/* PHOTO */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Photo de l'article (optionnel)
          </label>

          {photoPreview ? (
            <div className="relative w-full max-w-xs">
              <img
                src={photoPreview}
                alt="Aperçu"
                className="w-full h-48 object-cover rounded-lg border border-slate-200"
              />
              <button
                type="button"
                onClick={() => {
                  setPhotoUrl("");
                  setPhotoPreview("");
                }}
                className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full hover:bg-red-600"
              >
                <X size={16} />
              </button>
            </div>
          ) : (
            <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition">
              <div className="text-center">
                {uploading ? (
                  <>
                    <div className="animate-spin inline-block w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full"></div>
                    <p className="text-sm text-slate-500 mt-2">Upload en cours...</p>
                  </>
                ) : (
                  <>
                    <Upload size={32} className="mx-auto text-slate-400 mb-2" />
                    <p className="text-sm text-slate-500">
                      Cliquez pour uploader une photo
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      JPG, PNG (max 5 Mo)
                    </p>
                  </>
                )}
              </div>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePhotoUpload}
                disabled={uploading}
              />
            </label>
          )}
        </div>

        {/* NOM */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Nom de l'article *
          </label>
          <input
            type="text"
            required
            placeholder="Ex: Chemise blanche"
            className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            value={formData.nom}
            onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
          />
        </div>

        {/* CATÉGORIE */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Catégorie
          </label>
          <select
            className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            value={formData.categorie}
            onChange={(e) =>
              setFormData({ ...formData, categorie: e.target.value })
            }
          >
            <option value="Hommes">Hommes</option>
            <option value="Femmes">Femmes</option>
            <option value="Enfants">Enfants</option>
          </select>
        </div>

        {/* PRIX */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Prix d'achat (FCFA) *
            </label>
            <input
              type="number"
              required
              placeholder="0"
              className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              value={formData.prix_achat}
              onChange={(e) =>
                setFormData({ ...formData, prix_achat: e.target.value })
              }
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Prix de vente (FCFA) *
            </label>
            <input
              type="number"
              required
              placeholder="0"
              className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              value={formData.prix_vente}
              onChange={(e) =>
                setFormData({ ...formData, prix_vente: e.target.value })
              }
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || uploading}
          className="w-full mt-4 bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition flex items-center justify-center gap-2 disabled:bg-slate-300"
        >
          <Save size={20} />
          {loading ? "Enregistrement..." : "Enregistrer l'article"}
        </button>
      </form>
    </div>
  );
}