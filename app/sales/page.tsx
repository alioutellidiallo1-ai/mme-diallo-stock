"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";
import { Search, ShoppingCart, Trash2, Plus, Minus, CreditCard } from "lucide-react";
import { HangerIcon } from "../components/Logo";


// ==========================================
// TYPES
// ==========================================
type CartItem = {
  variant_id: string;
  product_nom: string;
  taille: string;
  couleur: string;
  prix_unitaire: number;
  quantite: number;
  stock_max: number;
};

type ReceiptData = {
  reference: string;
  date: string;
  items: CartItem[];
  total: number;
  paymentMethod: string;
  amountReceived: number;
  change: number;
  customerPhone: string;  // <-- AJOUTÉ
};

// ==========================================
// COMPOSANT PRINCIPAL
// ==========================================
export default function POSScreen() {
  // --- États des données ---
  const [variants, setVariants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // --- États de la recherche & panier ---
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);

  // --- États de la modale de paiement ---
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("Espèces");
  const [amountReceived, setAmountReceived] = useState("");
  const [transactionRef, setTransactionRef] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
    // --- États pour le crédit ---
  const [customers, setCustomers] = useState<any[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");

  // --- État du reçu (affiché après paiement) ---
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null);

  // ==========================================
  // CHARGEMENT DES DONNÉES
  // ==========================================
  const fetchData = async () => {
    const { data: variantsData, error: varError } = await supabase
      .from("variants")
      .select("*")
      .gt("stock", 0);

    const { data: productsData, error: prodError } = await supabase
      .from("products")
      .select("*");

    if (varError || prodError) {
      console.error("Erreur de chargement :", varError || prodError);
      setLoading(false);
      return;
    }

    if (variantsData && productsData) {
        const combined = variantsData.map((variant) => {
        const product = productsData.find((p) => p.id === variant.product_id);
        return {
          ...variant,
          product_nom: product ? product.nom : "Produit inconnu",
          prix_vente: product ? product.prix_vente : 0,
          photo_url: product ? product.photo_url : null,
        };
      });
      setVariants(combined);
    }
        const { data: customersData } = await supabase
      .from("customers")
      .select("*")
      .order("nom", { ascending: true });
    if (customersData) setCustomers(customersData);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ==========================================
  // RECHERCHE
  // ==========================================
  const filteredVariants = variants.filter((v) => {
    const searchTerm = search.toLowerCase();
    const productName = v.product_nom?.toLowerCase() || "";
    return (
      productName.includes(searchTerm) ||
      v.taille?.toLowerCase().includes(searchTerm) ||
      v.couleur?.toLowerCase().includes(searchTerm) ||
      v.code_barre?.includes(searchTerm)
    );
  });

  // ==========================================
  // GESTION DU PANIER
  // ==========================================
  const addToCart = (variant: any) => {
    const existingItem = cart.find((item) => item.variant_id === variant.id);

    if (existingItem) {
      if (existingItem.quantite < variant.stock) {
        setCart(
          cart.map((item) =>
            item.variant_id === variant.id
              ? { ...item, quantite: item.quantite + 1 }
              : item
          )
        );
      } else {
        alert("Stock maximum atteint pour cet article !");
      }
    } else {
      setCart([
        ...cart,
        {
          variant_id: variant.id,
          product_nom: variant.product_nom,
          taille: variant.taille,
          couleur: variant.couleur,
          prix_unitaire: variant.prix_vente,
          quantite: 1,
          stock_max: variant.stock,
        },
      ]);
    }
  };

  const updateQuantity = (variant_id: string, delta: number) => {
    setCart(
      cart.map((item) => {
        if (item.variant_id === variant_id) {
          const newQte = item.quantite + delta;
          if (newQte > 0 && newQte <= item.stock_max) {
            return { ...item, quantite: newQte };
          }
        }
        return item;
      })
    );
  };

  const removeFromCart = (variant_id: string) => {
    setCart(cart.filter((item) => item.variant_id !== variant_id));
  };

  const total = cart.reduce(
    (acc, item) => acc + item.prix_unitaire * item.quantite,
    0
  );

  // ==========================================
  // RÉINITIALISATION DES CHAMPS DE PAIEMENT
  // ==========================================
  const resetPaymentFields = () => {
    setAmountReceived("");
    setTransactionRef("");
    setCustomerPhone("");
    setPaymentMethod("Espèces");
    setSelectedCustomerId("");  // <-- AJOUTÉ
  };

  const closePaymentModal = () => {
    setIsPaymentModalOpen(false);
    resetPaymentFields();
  };

  // ==========================================
  // TRAITEMENT DU PAIEMENT
  // ==========================================
  const processPayment = async () => {
    if (cart.length === 0) return;
    setIsProcessing(true);

    try {
      // 1. Créer la vente
      const reference = `VTE-${Date.now()}`;
      const { data: saleData, error: saleError } = await supabase
        .from("sales")
        .insert([
          {
            reference,
            total,
            montant_paye: paymentMethod === "Crédit" ? 0 : total,
            statut: paymentMethod === "Crédit" ? "crédit" : "payée",
            remise: 0,
            customer_phone: customerPhone || null,
            customer_id: paymentMethod === "Crédit" ? selectedCustomerId : null,
          },
        ])
        .select()
        .single();

      if (saleError) throw new Error("Erreur vente : " + saleError.message);

      // 2. Enregistrer les articles
      const saleItems = cart.map((item) => ({
        sale_id: saleData.id,
        variant_id: item.variant_id,
        quantite: item.quantite,
        prix_unitaire: item.prix_unitaire,
      }));

      const { error: itemsError } = await supabase
        .from("sale_items")
        .insert(saleItems);
      if (itemsError)
        throw new Error("Erreur articles : " + itemsError.message);

      // 3. Enregistrer le paiement
      const { error: paymentError } = await supabase
        .from("payments")
        .insert([
          {
            sale_id: saleData.id,
            methode: paymentMethod,
            montant: paymentMethod === "Crédit" ? 0 : total,
            reference_transaction: transactionRef || null,
          },
        ]);
      if (paymentError)
        throw new Error("Erreur paiement : " + paymentError.message);
            // 3-bis. Si vente à crédit : ajouter au solde du client
      if (paymentMethod === "Crédit" && selectedCustomerId) {
        const customer = customers.find((c) => c.id === selectedCustomerId);
        if (customer) {
          const { error: updErr } = await supabase
            .from("customers")
            .update({ solde_credit: Number(customer.solde_credit) + total })
            .eq("id", selectedCustomerId);
          if (updErr) throw new Error("Erreur dette client : " + updErr.message);
        }
      }

      // 4. Déduire le stock
      for (const item of cart) {
        const { data: variantData } = await supabase
          .from("variants")
          .select("stock")
          .eq("id", item.variant_id)
          .single();

        if (variantData) {
          await supabase
            .from("variants")
            .update({ stock: variantData.stock - item.quantite })
            .eq("id", item.variant_id);
        }
      }

      // 5. Préparer le reçu
      const now = new Date();
      const amountRec = parseFloat(amountReceived) || 0;
      const change = paymentMethod === "Espèces" ? amountRec - total : 0;

      setReceiptData({
        reference,
        date: now.toLocaleString("fr-FR"),
        items: [...cart],
        total,
        paymentMethod,
        amountReceived: amountRec,
        change: change > 0 ? change : 0,
        customerPhone: customerPhone,  // <-- AJOUTÉ
      });

      // 6. Fermer la modale de paiement (le panier est vidé quand on clique sur "Nouvelle vente")
      setIsPaymentModalOpen(false);
      resetPaymentFields();

      // 7. Rafraîchir les stocks affichés
      fetchData();
    } catch (error: any) {
      alert(error.message);
    } finally {
      setIsProcessing(false);
    }
  };

  // ==========================================
  // IMPRESSION DU REÇU
  // ==========================================
  const handlePrint = () => {
    if (!receiptData) return;

    const printWindow = window.open("", "_blank", "width=400,height=600");
    if (!printWindow) return;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Reçu ${receiptData.reference}</title>
        <style>
          body { font-family: 'Courier New', monospace; padding: 20px; max-width: 350px; margin: 0 auto; }
          h1 { text-align: center; font-size: 18px; margin-bottom: 5px; }
          .center { text-align: center; }
          .line { border-top: 1px dashed #000; margin: 10px 0; }
          .flex { display: flex; justify-content: space-between; }
          .small { font-size: 12px; }
          .total { font-size: 16px; font-weight: bold; }
        </style>
      </head>
      <body>
        <div style="text-align:center; margin-bottom: 5px;">
        <svg width="40" height="40" viewBox="0 0 100 100" style="display:inline-block;">
      <g fill="none" stroke="#000" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M 50 30 C 50 18 62 18 62 30"/>
      <path d="M 50 30 L 85 62 L 15 62 Z"/>
        </g>
        </svg>
        </div>
        <h1 style="margin: 0;">Mme Diallo</h1>
        <p class="center small">Yeumbeul, Sénégal</p>
        <div class="line"></div>
        <p class="small">Réf : ${receiptData.reference}</p>
        <p class="small">Date : ${receiptData.date}</p>
        <div class="line"></div>
        ${receiptData.items
          .map(
            (item) => `
          <div class="flex small">
            <span>${item.product_nom} (${item.taille}/${item.couleur}) x${item.quantite}</span>
            <span>${(item.prix_unitaire * item.quantite).toLocaleString()} F</span>
          </div>
        `
          )
          .join("")}
        <div class="line"></div>
        <div class="flex total">
          <span>TOTAL</span>
          <span>${receiptData.total.toLocaleString()} F</span>
        </div>
        <p class="small">Mode : ${receiptData.paymentMethod}</p>
        ${
          receiptData.paymentMethod === "Espèces"
            ? `
          <p class="small">Reçu : ${receiptData.amountReceived.toLocaleString()} F</p>
          <p class="small">Monnaie : ${receiptData.change.toLocaleString()} F</p>
        `
            : ""
        }
        <div class="line"></div>
        <p class="center small">Merci de votre visite !</p>
      </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.onload = () => {
      printWindow.print();
    };
  };

  // ==========================================
  // ENVOI WHATSAPP
  // ==========================================
    const handleWhatsApp = () => {
    if (!receiptData || !receiptData.customerPhone) return;

    let phone = receiptData.customerPhone.replace(/\D/g, "");
    if (phone.startsWith("0")) phone = phone.substring(1);
    const fullPhone = "221" + phone;

    // Petit séparateur ASCII fiable
    const line = "------------------------------";

    const articles = receiptData.items
      .map(
        (i) =>
          `• ${i.product_nom} (${i.taille}/${i.couleur}) x${i.quantite} = ${(
            i.prix_unitaire * i.quantite
          ).toLocaleString("fr-FR")} F`
      )
      .join("\n");

    const paiement =
      receiptData.paymentMethod === "Espèces"
        ? `Reçu : ${receiptData.amountReceived.toLocaleString("fr-FR")} F\nMonnaie : ${receiptData.change.toLocaleString("fr-FR")} F`
        : receiptData.paymentMethod === "Crédit"
        ? `*VENTE À CRÉDIT* - Montant dû : ${receiptData.total.toLocaleString("fr-FR")} F`
        : `Référence transaction : ${transactionRef || "N/A"}`;

    const text = `*RECU - BOUTIQUE MME DIALLO*
${line}

*Reference :* ${receiptData.reference}
*Date :* ${receiptData.date}

${line}
*ARTICLES*
${line}
${articles}

${line}
*TOTAL : ${receiptData.total.toLocaleString("fr-FR")} FCFA*
*Mode de paiement :* ${receiptData.paymentMethod}
${paiement}

${line}
Merci de votre visite !`;

    const url = `https://wa.me/${fullPhone}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank");
  };

  // ==========================================
  // VALIDATION DU BOUTON WHATSAPP
  // ==========================================
  const phoneDigits = (receiptData?.customerPhone || "").replace(/\D/g, "");
  const canSendWhatsApp = phoneDigits.length >= 9;

  // ==========================================
  // RENDU
  // ==========================================
  return (
    <div className="flex flex-col md:flex-row h-[calc(100vh-64px)] md:h-screen overflow-hidden bg-slate-50">

      {/* === PARTIE GAUCHE : RECHERCHE ET ARTICLES === */}
      <div className="flex-1 flex flex-col h-1/2 md:h-full border-r border-slate-200">
        {/* Barre de recherche */}
        <div className="p-4 bg-white shadow-sm z-10">
          <div className="relative">
            <Search className="absolute left-3 top-3 text-slate-400" size={20} />
            <input
              type="text"
              placeholder="Rechercher un article, taille, couleur..."
              className="w-full pl-10 p-3 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Grille des articles */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <p className="text-center text-slate-500 mt-10">Chargement du stock...</p>
          ) : filteredVariants.length === 0 ? (
            <p className="text-center text-slate-500 mt-10">
              Aucun article en stock trouvé.
            </p>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredVariants.map((variant) => (
                <button
                  key={variant.id}
                  onClick={() => addToCart(variant)}
                  className="bg-white rounded-xl shadow-sm border border-slate-100 hover:border-blue-500 hover:shadow-md transition text-left flex flex-col h-full overflow-hidden"
                >
                  {/* PHOTO */}
                  {variant.photo_url ? (
                    <div className="w-full h-32 bg-slate-100 overflow-hidden">
                      <img
                        src={variant.photo_url}
                        alt={variant.product_nom}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-full h-32 bg-slate-100 flex items-center justify-center text-slate-400 text-2xl">
                      👕
                    </div>
                  )}

                  <div className="p-3 flex flex-col flex-1">
                    <h3 className="font-bold text-slate-800 line-clamp-2 leading-tight">
                      {variant.product_nom}
                    </h3>
                    <p className="text-sm text-slate-500 mt-1">
                      {variant.taille} • {variant.couleur}
                    </p>
                    <div className="mt-auto pt-3 flex justify-between items-end">
                      <span className="font-bold text-blue-600">
                        {variant.prix_vente} F
                      </span>
                      <span className="text-xs font-semibold bg-slate-100 px-2 py-1 rounded text-slate-600">
                        Stock: {variant.stock}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* === PARTIE DROITE : LE PANIER === */}
      <div className="w-full md:w-[400px] bg-white flex flex-col h-1/2 md:h-full shadow-[-5px_0_15px_-5px_rgba(0,0,0,0.1)] z-20">
        <div className="p-4 border-b border-slate-100 flex items-center gap-3 bg-slate-900 text-white">
          <ShoppingCart size={24} />
          <h2 className="text-lg font-bold">Panier ({cart.length})</h2>
        </div>

        {/* Liste des articles dans le panier */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <ShoppingCart size={48} className="mb-2 opacity-20" />
              <p>Le panier est vide</p>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.variant_id}
                className="flex justify-between items-center bg-slate-50 p-3 rounded-lg border border-slate-100"
              >
                <div className="flex-1">
                  <p className="font-semibold text-slate-800 text-sm leading-tight">
                    {item.product_nom}
                  </p>
                  <p className="text-xs text-slate-500">
                    {item.taille} • {item.couleur}
                  </p>
                  <p className="font-bold text-blue-600 mt-1">
                    {item.prix_unitaire} F
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center bg-white border border-slate-200 rounded-lg overflow-hidden">
                    <button
                      onClick={() => updateQuantity(item.variant_id, -1)}
                      className="p-1 hover:bg-slate-100 text-slate-600"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="w-8 text-center font-bold text-sm">
                      {item.quantite}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.variant_id, 1)}
                      className="p-1 hover:bg-slate-100 text-slate-600"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  <button
                    onClick={() => removeFromCart(item.variant_id)}
                    className="text-red-400 hover:text-red-600 p-1"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Total et bouton de paiement */}
        <div className="p-4 bg-slate-50 border-t border-slate-200">
          <div className="flex justify-between items-center mb-4">
            <span className="text-slate-500 font-medium">Total à payer</span>
            <span className="text-3xl font-bold text-slate-900">
              {total.toLocaleString()} F
            </span>
          </div>
          <button
            onClick={() => setIsPaymentModalOpen(true)}
            disabled={cart.length === 0}
            className={`w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition shadow-lg ${
              cart.length > 0
                ? "bg-green-600 hover:bg-green-700 text-white shadow-green-600/30"
                : "bg-slate-300 text-slate-500 cursor-not-allowed shadow-none"
            }`}
          >
            <CreditCard size={24} />
            Encaisser le paiement
          </button>
        </div>
      </div>

      {/* === MODALE DE PAIEMENT === */}
      {isPaymentModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            {/* En-tête */}
            <div className="bg-slate-900 p-4 text-white flex justify-between items-center">
              <h2 className="text-xl font-bold">Encaisser le paiement</h2>
              <button
                onClick={closePaymentModal}
                className="text-slate-400 hover:text-white transition"
              >
                ✕
              </button>
            </div>

            {/* Contenu */}
            <div className="p-6">
              <div className="text-center mb-6">
                <p className="text-slate-500 mb-1">Total à payer</p>
                <p className="text-4xl font-black text-slate-900">
                  {total.toLocaleString()} FCFA
                </p>
              </div>

              {/* Choix du mode de paiement */}
              <p className="font-semibold text-slate-700 mb-3">Mode de paiement :</p>
              <div className="grid grid-cols-2 gap-3 mb-6">
                <button
                  onClick={() => setPaymentMethod("Espèces")}
                  className={`flex flex-col items-center justify-center p-4 border-2 rounded-xl transition ${
                    paymentMethod === "Espèces"
                      ? "border-green-500 bg-green-50"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <span className="text-2xl mb-2">💵</span>
                  <span
                    className={`font-bold ${
                      paymentMethod === "Espèces"
                        ? "text-green-700"
                        : "text-slate-700"
                    }`}
                  >
                    Espèces
                  </span>
                </button>

                <button
                  onClick={() => setPaymentMethod("Wave")}
                  className={`flex flex-col items-center justify-center p-4 border-2 rounded-xl transition ${
                    paymentMethod === "Wave"
                      ? "border-blue-500 bg-blue-50"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <span className="text-2xl mb-2">📱</span>
                  <span
                    className={`font-bold ${
                      paymentMethod === "Wave"
                        ? "text-blue-700"
                        : "text-slate-700"
                    }`}
                  >
                    Wave
                  </span>
                </button>

                <button
                  onClick={() => setPaymentMethod("Orange Money")}
                  className={`flex flex-col items-center justify-center p-4 border-2 rounded-xl transition ${
                    paymentMethod === "Orange Money"
                      ? "border-orange-500 bg-orange-50"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <span className="text-2xl mb-2">📲</span>
                  <span
                    className={`font-bold ${
                      paymentMethod === "Orange Money"
                        ? "text-orange-700"
                        : "text-slate-700"
                    }`}
                  >
                    Orange Money
                  </span>
                </button>

                <button
                  onClick={() => setPaymentMethod("Crédit")}
                  className={`flex flex-col items-center justify-center p-4 border-2 rounded-xl transition ${
                    paymentMethod === "Crédit"
                      ? "border-red-500 bg-red-50"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <span className="text-2xl mb-2">⏳</span>
                  <span
                    className={`font-bold ${
                      paymentMethod === "Crédit"
                        ? "text-red-700"
                        : "text-slate-700"
                    }`}
                  >
                    À Crédit
                  </span>
                </button>
              </div>

              {/* Champs conditionnels */}
              {paymentMethod === "Espèces" && (
                <div className="mb-6 bg-green-50 p-4 rounded-xl border border-green-200">
                  <label className="block text-sm font-medium text-green-800 mb-2">
                    Montant reçu du client
                  </label>
                  <input
                    type="number"
                    className="w-full p-3 border border-green-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none text-lg font-bold"
                    placeholder="Ex: 10000"
                    value={amountReceived}
                    onChange={(e) => setAmountReceived(e.target.value)}
                  />
                  {amountReceived && parseFloat(amountReceived) >= total && (
                    <p className="mt-2 text-green-700 font-bold text-lg">
                      Monnaie à rendre :{" "}
                      {(parseFloat(amountReceived) - total).toLocaleString()} FCFA
                    </p>
                  )}
                </div>
              )}

              {(paymentMethod === "Wave" ||
                paymentMethod === "Orange Money") && (
                <div className="mb-6 bg-blue-50 p-4 rounded-xl border border-blue-200">
                  <label className="block text-sm font-medium text-blue-800 mb-2">
                    Numéro de transaction {paymentMethod}
                  </label>
                  <input
                    type="text"
                    className="w-full p-3 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="Ex: TX-123456789"
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                  />
                </div>
              )}

                            {paymentMethod === "Crédit" && (
                <div className="mb-6 bg-red-50 p-4 rounded-xl border border-red-200 space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-red-800 mb-2">
                      Client concerné * (obligatoire pour le crédit)
                    </label>
                    <select
                      required
                      className="w-full p-3 border border-red-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none bg-white"
                      value={selectedCustomerId}
                      onChange={(e) => {
                        setSelectedCustomerId(e.target.value);
                        // Auto-remplir le téléphone si le client en a un
                        const cust = customers.find((c) => c.id === e.target.value);
                        if (cust?.telephone) setCustomerPhone(cust.telephone);
                      }}
                    >
                      <option value="">-- Choisir un client --</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nom} {c.telephone ? `(${c.telephone})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  {selectedCustomerId && (
                    <>
                      {(() => {
                        const cust = customers.find((c) => c.id === selectedCustomerId);
                        if (!cust) return null;
                        const nouveauSolde = Number(cust.solde_credit) + total;
                        return (
                          <div className="bg-white p-3 rounded-lg border border-red-200">
                            <p className="text-xs text-red-700">
                              Dette actuelle : {Number(cust.solde_credit).toLocaleString()} F
                            </p>
                            <p className="text-sm font-bold text-red-700 mt-1">
                              Nouveau solde après vente : {nouveauSolde.toLocaleString()} F
                            </p>
                          </div>
                        );
                      })()}
                    </>
                  )}
                  
                  {customers.length === 0 && (
                    <p className="text-xs text-red-600">
                      ⚠️ Aucun client enregistré. Créez d'abord un client dans la page "Clients".
                    </p>
                  )}
                </div>
              )}

              {/* Téléphone client */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  📞 Téléphone du client (optionnel, pour WhatsApp)
                </label>
                <input
                  type="tel"
                  className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Ex: 771234567"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                />
              </div>

              {/* Boutons d'action */}
              <div className="flex gap-3">
                <button
                  onClick={closePaymentModal}
                  className="flex-1 py-3 font-bold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition"
                >
                  Annuler
                </button>
                <button
                  onClick={processPayment}
                  disabled={
                    isProcessing ||
                    (paymentMethod === "Espèces" &&
                      (!amountReceived || parseFloat(amountReceived) < total)) ||
                    (paymentMethod === "Crédit" && !selectedCustomerId)
                  }
                  className={`flex-1 py-3 font-bold text-white rounded-xl transition shadow-lg ${
                    isProcessing ||
                    (paymentMethod === "Espèces" &&
                      (!amountReceived || parseFloat(amountReceived) < total)) ||
                    (paymentMethod === "Crédit" && !selectedCustomerId)
                      ? "bg-slate-300 cursor-not-allowed shadow-none"
                      : "bg-blue-600 hover:bg-blue-700 shadow-blue-600/30"
                  }`}
                >
                  {isProcessing ? "Traitement en cours..." : "Valider le paiement"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === MODALE DE REÇU === */}
      {receiptData && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            {/* En-tête succès */}
            <div className="bg-green-600 p-4 text-white text-center">
              <div className="text-4xl mb-2">✅</div>
              <h2 className="text-xl font-bold">Vente enregistrée !</h2>
            </div>

            {/* Aperçu du reçu */}
            <div className="p-6 bg-slate-50">
              <div className="bg-white p-4 rounded-xl border border-slate-200 text-sm font-mono">
                <div className="flex flex-col items-center mb-2">
                <div className="flex flex-col items-center mb-2">
                <HangerIcon size={32} className="text-slate-800 mb-1" />
                <p className="text-center font-bold text-base">Mme Diallo</p>
                </div>
              </div>
                <p className="text-center text-xs text-slate-500 mb-3">
                  Yeumbeul, Sénégal
                </p>
                <div className="border-t border-dashed border-slate-300 my-2"></div>

                <p className="text-xs">Réf : {receiptData.reference}</p>
                <p className="text-xs">Date : {receiptData.date}</p>

                <div className="border-t border-dashed border-slate-300 my-2"></div>

                {receiptData.items.map((item, i) => (
                  <div key={i} className="flex justify-between text-xs mb-1">
                    <span>
                      {item.product_nom} ({item.taille}/{item.couleur}) ×
                      {item.quantite}
                    </span>
                    <span>
                      {(item.prix_unitaire * item.quantite).toLocaleString()} F
                    </span>
                  </div>
                ))}

                <div className="border-t border-dashed border-slate-300 my-2"></div>

                <div className="flex justify-between font-bold">
                  <span>TOTAL</span>
                  <span>{receiptData.total.toLocaleString()} F</span>
                </div>
                <p className="text-xs mt-1">Mode : {receiptData.paymentMethod}</p>
                {receiptData.paymentMethod === "Espèces" && (
                  <>
                    <p className="text-xs">
                      Reçu : {receiptData.amountReceived.toLocaleString()} F
                    </p>
                    <p className="text-xs">
                      Monnaie : {receiptData.change.toLocaleString()} F
                    </p>
                  </>
                )}
                <div className="border-t border-dashed border-slate-300 my-2"></div>
                <p className="text-center text-xs text-slate-500">
                  Merci de votre visite !
                </p>
              </div>
            </div>

            {/* Boutons d'action */}
            <div className="p-4 space-y-2">
              <button
                onClick={handlePrint}
                className="w-full py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition"
              >
                🖨️ Imprimer le reçu
              </button>

              <button
                onClick={handleWhatsApp}
                disabled={!canSendWhatsApp}
                className={`w-full py-3 font-bold rounded-xl transition ${
                  canSendWhatsApp
                    ? "bg-green-600 text-white hover:bg-green-700"
                    : "bg-slate-200 text-slate-400 cursor-not-allowed"
                }`}
              >
                📱 Envoyer par WhatsApp
              </button>

              <button
                onClick={() => {
                  setReceiptData(null);
                  setCart([]);
                  resetPaymentFields();
                }}
                className="w-full py-3 bg-slate-800 text-white font-bold rounded-xl hover:bg-slate-900 transition"
              >
                ✨ Nouvelle vente
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}