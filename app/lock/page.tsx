"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { Delete, Lock } from "lucide-react";

export default function LockScreen() {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleNumberClick = (num: string) => {
    if (pin.length < 4) {
      setPin(pin + num);
      setError("");
    }
  };

  const handleDelete = () => {
    setPin(pin.slice(0, -1));
    setError("");
  };

  const handleLogin = async () => {
    if (pin.length < 4) return;
    setLoading(true);

    // On vérifie le PIN dans la base de données
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('pin_hash', pin)
      .single();

    if (error || !data) {
      setError("Code PIN incorrect");
      setPin("");
      setLoading(false);
    } else {
      // On stocke un cookie pour dire que l'utilisateur est connecté
      document.cookie = "mme_diallo_auth=true; path=/; max-age=86400"; // Valide 24h
      router.push("/");
      router.refresh();
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 text-white">
      <div className="mb-8 text-center">
        <div className="bg-blue-600 p-4 rounded-full inline-block mb-4 shadow-lg">
          <Lock size={40} />
        </div>
        <h1 className="text-2xl font-bold">Boutique Mme Diallo</h1>
        <p className="text-slate-400 mt-2">Entrez votre code PIN</p>
      </div>

      {/* Les points du PIN */}
      <div className="flex gap-4 mb-8">
        {[0, 1, 2, 3].map((index) => (
          <div
            key={index}
            className={`w-4 h-4 rounded-full transition-all duration-300 ${
              pin.length > index ? "bg-blue-500 scale-125" : "bg-slate-600"
            }`}
          />
        ))}
      </div>

      {error && <p className="text-red-400 mb-4 font-semibold">{error}</p>}

      {/* Le pavé numérique */}
      <div className="grid grid-cols-3 gap-6">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
          <button
            key={num}
            onClick={() => handleNumberClick(num.toString())}
            className="w-20 h-20 rounded-full bg-slate-800 text-2xl font-bold hover:bg-slate-700 active:scale-95 transition-all flex items-center justify-center"
          >
            {num}
          </button>
        ))}
        <div></div> {/* Case vide pour centrer le 0 */}
        <button
          onClick={() => handleNumberClick("0")}
          className="w-20 h-20 rounded-full bg-slate-800 text-2xl font-bold hover:bg-slate-700 active:scale-95 transition-all flex items-center justify-center"
        >
          0
        </button>
        <button
          onClick={handleDelete}
          className="w-20 h-20 rounded-full bg-slate-800 text-xl hover:bg-slate-700 active:scale-95 transition-all flex items-center justify-center"
        >
          <Delete size={28} />
        </button>
      </div>

      {/* Bouton de connexion */}
      <button
        onClick={handleLogin}
        disabled={pin.length < 4 || loading}
        className={`mt-10 px-12 py-3 rounded-full font-bold text-lg transition-all ${
          pin.length === 4
            ? "bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/50"
            : "bg-slate-700 text-slate-500 cursor-not-allowed"
        }`}
      >
        {loading ? "Vérification..." : "Déverrouiller"}
      </button>
    </div>
  );
}