"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";
import { Plus, Search, Phone, Trash2, Wallet, X } from "lucide-react";

type Customer = {
  id: string;
  nom: string;
  telephone: string | null;
  solde_credit: number;
  created_at: string;
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  // Champs du formulaire
  const [nom, setNom] = useState("");
  const [telephone, setTelephone] = useState("");
  const [isSaving, setIsSaving] = useState(false);
    // --- États pour l'encaissement ---
  const [paymentCustomer, setPaymentCustomer] = useState<Customer | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentNote, setPaymentNote] = useState("");
  const [isPaying, setIsPaying] = useState(false);

  // ==========================================
  // CHARGEMENT DES CLIENTS
  // ==========================================
  const fetchCustomers = async () => {
    const { data, error } = await supabase
      .from("customers")
      .select("*")
      .order("nom", { ascending: true });

    if (error) {
      console.error("Erreur chargement clients :", error);
    } else if (data) {
      setCustomers(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  // ==========================================
  // FILTRAGE
  // ==========================================
  const filteredCustomers = customers.filter((c) => {
    const term = search.toLowerCase();
    return (
      c.nom.toLowerCase().includes(term) ||
      (c.telephone && c.telephone.includes(search))
    );
  });

  // ==========================================
  // OUVRIR LE FORMULAIRE (Ajout ou Édition)
  // ==========================================
  const openForm = (customer?: Customer) => {
    if (customer) {
      setEditingCustomer(customer);
      setNom(customer.nom);
      setTelephone(customer.telephone || "");
    } else {
      setEditingCustomer(null);
      setNom("");
      setTelephone("");
    }
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingCustomer(null);
    setNom("");
    setTelephone("");
  };

  // ==========================================
  // ENREGISTRER (Ajout / Modification)
  // ==========================================
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nom.trim()) {
      alert("Le nom est obligatoire");
      return;
    }
    setIsSaving(true);

    try {
      if (editingCustomer) {
        // Modification
        const { error } = await supabase
          .from("customers")
          .update({
            nom: nom.trim(),
            telephone: telephone.trim() || null,
          })
          .eq("id", editingCustomer.id);
        if (error) throw error;
      } else {
        // Ajout
        const { error } = await supabase.from("customers").insert([
          {
            nom: nom.trim(),
            telephone: telephone.trim() || null,
            solde_credit: 0,
          },
        ]);
        if (error) throw error;
      }

      closeForm();
      fetchCustomers();
    } catch (error: any) {
      alert("Erreur : " + error.message);
    } finally {
      setIsSaving(false);
    }
  };

  // ==========================================
  // SUPPRIMER UN CLIENT
  // ==========================================
  const handleDelete = async (customer: Customer) => {
    if (customer.solde_credit > 0) {
      alert(
        `Impossible de supprimer ${customer.nom} : il/elle a une dette de ${customer.solde_credit.toLocaleString()} FCFA.`
      );
      return;
    }
    if (!confirm(`Supprimer définitivement ${customer.nom} ?`)) return;

    const { error } = await supabase
      .from("customers")
      .delete()
      .eq("id", customer.id);
    if (error) {
      alert("Erreur : " + error.message);
    } else {
      fetchCustomers();
    }
  };
    // ==========================================
  // ENCAISSEMENT D'UNE DETTE
  // ==========================================
  const openPaymentModal = (customer: Customer) => {
    setPaymentCustomer(customer);
    setPaymentAmount("");
    setPaymentNote("");
  };

  const closePaymentModal = () => {
    setPaymentCustomer(null);
    setPaymentAmount("");
    setPaymentNote("");
  };

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentCustomer) return;

    const montant = parseFloat(paymentAmount);
    if (!montant || montant <= 0) {
      alert("Veuillez saisir un montant valide.");
      return;
    }
    if (montant > paymentCustomer.solde_credit) {
      alert(`Le montant ne peut pas dépasser la dette (${paymentCustomer.solde_credit.toLocaleString()} FCFA).`);
      return;
    }

    setIsPaying(true);
    try {
      // 1. Enregistrer le paiement dans l'historique
      const { error: payErr } = await supabase.from("credit_payments").insert([
        {
          customer_id: paymentCustomer.id,
          montant: montant,
          note: paymentNote.trim() || null,
        },
      ]);
      if (payErr) throw payErr;

      // 2. Mettre à jour le solde du client
      const nouveauSolde = paymentCustomer.solde_credit - montant;
      const { error: updErr } = await supabase
        .from("customers")
        .update({ solde_credit: nouveauSolde })
        .eq("id", paymentCustomer.id);
      if (updErr) throw updErr;

      closePaymentModal();
      fetchCustomers();
      alert(`Paiement de ${montant.toLocaleString()} FCFA enregistré !`);
    } catch (error: any) {
      alert("Erreur : " + error.message);
    } finally {
      setIsPaying(false);
    }
  };

  // ==========================================
  // RENDU
  // ==========================================
  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Clients</h1>
          <p className="text-sm text-slate-500">
            {customers.length} client{customers.length > 1 ? "s" : ""} enregistré{customers.length > 1 ? "s" : ""}
          </p>
        </div>
        <button
          onClick={() => openForm()}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition flex items-center gap-2 shadow-sm"
        >
          <Plus size={18} /> Nouveau client
        </button>
      </div>

      {/* Barre de recherche */}
      <div className="mb-4 relative">
        <Search className="absolute left-3 top-3 text-slate-400" size={20} />
        <input
          type="text"
          placeholder="Rechercher un client (nom, téléphone)..."
          className="w-full pl-10 p-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Liste */}
      {loading ? (
        <p className="text-center text-slate-500 py-10">Chargement...</p>
      ) : filteredCustomers.length === 0 ? (
        <div className="bg-white rounded-xl p-10 text-center text-slate-500 border border-slate-100">
          {search
            ? "Aucun client ne correspond à votre recherche."
            : "Aucun client enregistré. Cliquez sur 'Nouveau client' pour commencer."}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCustomers.map((c) => (
            <div
              key={c.id}
              className="bg-white p-5 rounded-xl shadow-sm border border-slate-100 flex flex-col"
            >
              <div className="flex justify-between items-start mb-3">
                <h3 className="font-bold text-lg text-slate-800">{c.nom}</h3>
                <button
                  onClick={() => handleDelete(c)}
                  className="text-slate-300 hover:text-red-500 transition"
                  title="Supprimer"
                >
                  <Trash2 size={18} />
                </button>
              </div>

              <p className="text-sm text-slate-500 flex items-center gap-2 mb-4">
                <Phone size={14} />
                {c.telephone || "Pas de téléphone"}
              </p>

              <div className="mt-auto">
                {c.solde_credit > 0 ? (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-3">
                    <p className="text-xs text-red-600 font-medium">Dette en cours</p>
                    <p className="text-xl font-bold text-red-700">
                      {c.solde_credit.toLocaleString()} FCFA
                    </p>
                  </div>
                ) : (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-3">
                    <p className="text-xs text-green-600 font-medium">Situation</p>
                    <p className="text-sm font-bold text-green-700">Aucune dette ✓</p>
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    onClick={() => openForm(c)}
                    className="flex-1 py-2 text-sm font-medium bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition"
                  >
                    Modifier
                  </button>
                  {c.solde_credit > 0 && (
                    <button
                    onClick={() => openPaymentModal(c)}
                    className="flex-1 py-2 text-sm font-medium bg-green-600 text-white rounded-lg hover:bg-green-700 transition flex items-center justify-center gap-1"
                    >
                      <Wallet size={14} /> Encaisser
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* === MODALE FORMULAIRE === */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-900 p-4 text-white flex justify-between items-center">
              <h2 className="text-lg font-bold">
                {editingCustomer ? "Modifier le client" : "Nouveau client"}
              </h2>
              <button
                onClick={closeForm}
                className="text-slate-400 hover:text-white transition"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Nom complet *
                </label>
                <input
                  type="text"
                  required
                  className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Ex: Awa Ndiaye"
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Téléphone
                </label>
                <input
                  type="tel"
                  className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Ex: 771234567"
                  value={telephone}
                  onChange={(e) => setTelephone(e.target.value)}
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeForm}
                  className="flex-1 py-3 font-bold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 py-3 font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition disabled:bg-slate-300"
                >
                  {isSaving ? "Enregistrement..." : "Enregistrer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
            {/* === MODALE D'ENCAISSEMENT === */}
      {paymentCustomer && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-green-600 p-4 text-white flex justify-between items-center">
              <h2 className="text-lg font-bold">Encaisser une dette</h2>
              <button
                onClick={closePaymentModal}
                className="text-white/80 hover:text-white transition"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handlePayment} className="p-6 space-y-4">
              <div className="text-center bg-slate-50 p-4 rounded-xl">
                <p className="text-sm text-slate-500">Client</p>
                <p className="font-bold text-lg text-slate-800">{paymentCustomer.nom}</p>
                <div className="mt-2 pt-2 border-t border-slate-200">
                  <p className="text-sm text-slate-500">Dette actuelle</p>
                  <p className="text-2xl font-black text-red-600">
                    {paymentCustomer.solde_credit.toLocaleString()} FCFA
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Montant du paiement (FCFA) *
                </label>
                <input
                  type="number"
                  required
                  autoFocus
                  min="1"
                  max={paymentCustomer.solde_credit}
                  className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none text-lg font-bold"
                  placeholder="Ex: 5000"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                />
                {paymentAmount && parseFloat(paymentAmount) > 0 && (
                  <p className="mt-2 text-sm text-slate-600">
                    Nouveau solde après paiement :{" "}
                    <span className="font-bold">
                      {(paymentCustomer.solde_credit - parseFloat(paymentAmount)).toLocaleString()} FCFA
                    </span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Note (optionnel)
                </label>
                <input
                  type="text"
                  className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                  placeholder="Ex: Paiement partiel en espèces"
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closePaymentModal}
                  className="flex-1 py-3 font-bold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isPaying}
                  className="flex-1 py-3 font-bold text-white bg-green-600 rounded-xl hover:bg-green-700 transition disabled:bg-slate-300"
                >
                  {isPaying ? "Encaissement..." : "Valider le paiement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}