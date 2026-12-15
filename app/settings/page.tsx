"use client";

import { useState } from "react";
import { supabase } from "../../lib/supabase";
import { Lock, Save, CheckCircle, AlertCircle } from "lucide-react";
import Link from "next/link";

export default function SettingsPage() {
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    // --- Validations locales ---
    if (currentPin.length !== 4 || newPin.length !== 4 || confirmPin.length !== 4) {
      setError("Le code PIN doit faire exactement 4 chiffres.");
      return;
    }
    if (!/^\d{4}$/.test(newPin)) {
      setError("Le nouveau PIN ne doit contenir que des chiffres.");
      return;
    }
    if (newPin !== confirmPin) {
      setError("Le nouveau PIN et sa confirmation ne correspondent pas.");
      return;
    }
    if (newPin === currentPin) {
      setError("Le nouveau PIN doit être différent de l'actuel.");
      return;
    }

    setLoading(true);
    try {
      // On récupère l'utilisateur (premier = Mme Diallo, mono-utilisatrice)
      const { data: users, error: fetchErr } = await supabase
        .from("users")
        .select("*")
        .limit(1);

      if (fetchErr) throw fetchErr;
      if (!users || users.length === 0) {
        throw new Error("Aucun utilisateur trouvé dans la base.");
      }

      const user = users[0];

      // Vérification du PIN actuel
      if (user.pin_hash !== currentPin) {
        setError("Le code PIN actuel est incorrect.");
        setLoading(false);
        return;
      }

      // Mise à jour
      const { error: updErr } = await supabase
        .from("users")
        .update({ pin_hash: newPin })
        .eq("id", user.id);

      if (updErr) throw updErr;

      setSuccess(true);
      setCurrentPin("");
      setNewPin("");
      setConfirmPin("");
    } catch (err: any) {
      setError(err.message || "Une erreur est survenue.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-lg mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Paramètres</h1>
        <p className="text-sm text-slate-500">
          Gérez la sécurité de votre application
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-blue-50 p-3 rounded-full">
            <Lock className="text-blue-600" size={24} />
          </div>
          <div>
            <h2 className="font-bold text-slate-800">Changer le code PIN</h2>
            <p className="text-sm text-slate-500">
              Votre code à 4 chiffres protège l'accès à l'application
            </p>
          </div>
        </div>

        {/* Messages */}
        {success && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2 text-green-700">
            <CheckCircle size={18} />
            <span className="text-sm font-medium">
              Code PIN modifié avec succès ! Utilisez-le à la prochaine connexion.
            </span>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
            <AlertCircle size={18} />
            <span className="text-sm font-medium">{error}</span>
          </div>
        )}

        {/* Formulaire */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Code PIN actuel
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              required
              className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-center text-2xl tracking-widest font-mono"
              placeholder="••••"
              value={currentPin}
              onChange={(e) =>
                setCurrentPin(e.target.value.replace(/\D/g, "").slice(0, 4))
              }
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Nouveau code PIN
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              required
              className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-center text-2xl tracking-widest font-mono"
              placeholder="••••"
              value={newPin}
              onChange={(e) =>
                setNewPin(e.target.value.replace(/\D/g, "").slice(0, 4))
              }
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Confirmer le nouveau PIN
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              required
              className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-center text-2xl tracking-widest font-mono"
              placeholder="••••"
              value={confirmPin}
              onChange={(e) =>
                setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 4))
              }
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition disabled:bg-slate-300 flex items-center justify-center gap-2"
          >
            <Save size={18} />
            {loading ? "Enregistrement..." : "Enregistrer le nouveau PIN"}
          </button>
        </form>
      </div>

      <div className="mt-6 text-center">
        <Link
          href="/"
          className="text-sm text-slate-500 hover:text-slate-700 transition"
        >
          ← Retour au tableau de bord
        </Link>
      </div>
    </div>
  );
}