"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";
import { Calendar, Download, Printer, TrendingUp, Package, FileText } from "lucide-react";

type Sale = {
  id: string;
  reference: string;
  total: number;
  statut: string;
  customer_phone: string | null;
  created_at: string;
};

type SaleItem = {
  id: string;
  sale_id: string;
  variant_id: string;
  quantite: number;
  prix_unitaire: number;
};

export default function ReportsPage() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [sales, setSales] = useState<Sale[]>([]);
  const [saleItems, setSaleItems] = useState<SaleItem[]>([]);
  const [variants, setVariants] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [totalCA, setTotalCA] = useState(0);
  const [totalBenefice, setTotalBenefice] = useState(0);
  const [nbVentes, setNbVentes] = useState(0);
  const [panierMoyen, setPanierMoyen] = useState(0);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [inventoryValue, setInventoryValue] = useState({ achat: 0, vente: 0 });

  // ==========================================
  // INITIALISATION : période par défaut = mois actuel
  // ==========================================
  useEffect(() => {
    const now = new Date();
    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    setStartDate(first.toISOString().split("T")[0]);
    setEndDate(last.toISOString().split("T")[0]);
  }, []);

  // ==========================================
  // CHARGEMENT À CHAQUE CHANGEMENT DE PÉRIODE
  // ==========================================
  useEffect(() => {
    if (startDate && endDate) {
      fetchData();
    }
  }, [startDate, endDate]);

  const fetchData = async () => {
    setLoading(true);

    // 1. Ventes de la période
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    const { data: salesData } = await supabase
      .from("sales")
      .select("*")
      .gte("created_at", start.toISOString())
      .lte("created_at", end.toISOString())
      .order("created_at", { ascending: false });

    const salesList = (salesData || []) as Sale[];
    setSales(salesList);

    // 2. Lignes de vente
    let itemsList: SaleItem[] = [];
    if (salesList.length > 0) {
      const { data: itemsData } = await supabase
        .from("sale_items")
        .select("*")
        .in("sale_id", salesList.map((s) => s.id));
      itemsList = (itemsData || []) as SaleItem[];
    }
    setSaleItems(itemsList);

    // 3. Variantes concernées
    let variantsList: any[] = [];
    if (itemsList.length > 0) {
      const variantIds = [...new Set(itemsList.map((i) => i.variant_id))];
      const { data: varData } = await supabase
        .from("variants")
        .select("*")
        .in("id", variantIds);
      variantsList = varData || [];
    }
    setVariants(variantsList);

    // 4. Tous les produits (pour nom + prix_achat)
    const { data: prodData } = await supabase.from("products").select("*");
    const productsList = prodData || [];
    setProducts(productsList);

    // 5. KPIs
    const ca = salesList.reduce((acc, s) => acc + Number(s.total), 0);
    setTotalCA(ca);
    setNbVentes(salesList.length);
    setPanierMoyen(salesList.length > 0 ? ca / salesList.length : 0);

    // 6. Bénéfice réel
    let benefice = 0;
    for (const item of itemsList) {
      const variant = variantsList.find((v) => v.id === item.variant_id);
      const product = variant
        ? productsList.find((p) => p.id === variant.product_id)
        : null;
      if (product) {
        benefice +=
          (Number(item.prix_unitaire) - Number(product.prix_achat)) *
          item.quantite;
      }
    }
    setTotalBenefice(benefice);

    // 7. Top 5 produits
    const productTotals: Record<string, { nom: string; quantite: number; ca: number }> = {};
    for (const item of itemsList) {
      const variant = variantsList.find((v) => v.id === item.variant_id);
      const product = variant
        ? productsList.find((p) => p.id === variant.product_id)
        : null;
      if (product) {
        if (!productTotals[product.id]) {
          productTotals[product.id] = { nom: product.nom, quantite: 0, ca: 0 };
        }
        productTotals[product.id].quantite += item.quantite;
        productTotals[product.id].ca +=
          Number(item.prix_unitaire) * item.quantite;
      }
    }
    const top = Object.values(productTotals)
      .sort((a, b) => b.quantite - a.quantite)
      .slice(0, 5);
    setTopProducts(top);

    // 8. Valeur du stock (sur tout le stock actuel, pas seulement la période)
    const { data: allVariants } = await supabase
      .from("variants")
      .select("*")
      .gt("stock", 0);
    const allVariantsList = allVariants || [];
    let achatValue = 0;
    let venteValue = 0;
    for (const v of allVariantsList) {
      const product = productsList.find((p) => p.id === v.product_id);
      if (product) {
        achatValue += Number(product.prix_achat) * v.stock;
        venteValue += Number(product.prix_vente) * v.stock;
      }
    }
    setInventoryValue({ achat: achatValue, vente: venteValue });

    setLoading(false);
  };

  // ==========================================
  // BOUTONS DE PÉRIODE RAPIDE
  // ==========================================
  const setToday = () => {
    const today = new Date().toISOString().split("T")[0];
    setStartDate(today);
    setEndDate(today);
  };

  const setThisWeek = () => {
    const now = new Date();
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(now.getFullYear(), now.getMonth(), diff);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    setStartDate(monday.toISOString().split("T")[0]);
    setEndDate(sunday.toISOString().split("T")[0]);
  };

  const setThisMonth = () => {
    const now = new Date();
    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    setStartDate(first.toISOString().split("T")[0]);
    setEndDate(last.toISOString().split("T")[0]);
  };

  const setThisYear = () => {
    const now = new Date();
    const first = new Date(now.getFullYear(), 0, 1);
    const last = new Date(now.getFullYear(), 11, 31);
    setStartDate(first.toISOString().split("T")[0]);
    setEndDate(last.toISOString().split("T")[0]);
  };

  // ==========================================
  // EXPORT EXCEL
  // ==========================================
  const handleExportExcel = async () => {
    const XLSX = await import("xlsx");

    // Feuille 1 : Synthèse
    const summary = [
      { Indicateur: "Période", Valeur: `${startDate} au ${endDate}` },
      { Indicateur: "Chiffre d'affaires (FCFA)", Valeur: totalCA },
      { Indicateur: "Bénéfice (FCFA)", Valeur: totalBenefice },
      { Indicateur: "Nombre de ventes", Valeur: nbVentes },
      { Indicateur: "Panier moyen (FCFA)", Valeur: Math.round(panierMoyen) },
      { Indicateur: "Valeur stock (achat)", Valeur: inventoryValue.achat },
      { Indicateur: "Valeur stock (vente potentielle)", Valeur: inventoryValue.vente },
    ];
    const wsSummary = XLSX.utils.json_to_sheet(summary);

    // Feuille 2 : Ventes
    const salesData = sales.map((s) => ({
      Référence: s.reference,
      Date: new Date(s.created_at).toLocaleString("fr-FR"),
      "Total (FCFA)": s.total,
      Statut: s.statut,
      "Téléphone client": s.customer_phone || "-",
    }));
    const wsSales = XLSX.utils.json_to_sheet(salesData);

    // Feuille 3 : Top produits
    const topData = topProducts.map((p, i) => ({
      Rang: i + 1,
      Produit: p.nom,
      "Quantité vendue": p.quantite,
      "CA (FCFA)": p.ca,
    }));
    const wsTop = XLSX.utils.json_to_sheet(topData);

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, wsSummary, "Synthèse");
    XLSX.utils.book_append_sheet(wb, wsSales, "Ventes");
    XLSX.utils.book_append_sheet(wb, wsTop, "Top produits");

    XLSX.writeFile(wb, `Rapport_${startDate}_${endDate}.xlsx`);
  };

  // ==========================================
  // EXPORT PDF (impression)
  // ==========================================
    const handlePrint = async () => {
    const html2pdf = (await import("html2pdf.js")).default;

    const element = document.createElement("div");
    element.style.padding = "20px";
    element.style.fontFamily = "Arial, sans-serif";
    element.style.color = "#000";
    element.style.backgroundColor = "#fff";

    element.innerHTML = `
      <h1 style="color: #1F4E79; text-align: center; margin: 0 0 5px 0; font-size: 22px;">Rapport Boutique Mme Diallo</h1>
      <p style="text-align: center; color: #666; margin: 0 0 30px 0; font-size: 13px;">Période : du ${startDate} au ${endDate}</p>

      <h2 style="color: #1F4E79; border-bottom: 2px solid #1F4E79; padding-bottom: 5px; font-size: 15px;">Synthèse</h2>
      <table style="width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 13px;">
        <tr><td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Chiffre d'affaires</strong></td><td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${totalCA.toLocaleString("fr-FR")} FCFA</td></tr>
        <tr><td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Bénéfice</strong></td><td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${totalBenefice.toLocaleString("fr-FR")} FCFA</td></tr>
        <tr><td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Nombre de ventes</strong></td><td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${nbVentes}</td></tr>
        <tr><td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Panier moyen</strong></td><td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${Math.round(panierMoyen).toLocaleString("fr-FR")} FCFA</td></tr>
      </table>

      <h2 style="color: #1F4E79; border-bottom: 2px solid #1F4E79; padding-bottom: 5px; font-size: 15px; margin-top: 25px;">Top 5 des produits</h2>
      <table style="width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 13px;">
        <thead>
          <tr style="background: #f0f0f0;">
            <th style="padding: 8px; text-align: left; border-bottom: 1px solid #ccc;">#</th>
            <th style="padding: 8px; text-align: left; border-bottom: 1px solid #ccc;">Produit</th>
            <th style="padding: 8px; text-align: right; border-bottom: 1px solid #ccc;">Quantité</th>
            <th style="padding: 8px; text-align: right; border-bottom: 1px solid #ccc;">CA</th>
          </tr>
        </thead>
        <tbody>
          ${topProducts.map((p, i) => `
            <tr>
              <td style="padding: 6px; border-bottom: 1px solid #eee;">${i + 1}</td>
              <td style="padding: 6px; border-bottom: 1px solid #eee;">${p.nom}</td>
              <td style="padding: 6px; border-bottom: 1px solid #eee; text-align: right;">${p.quantite}</td>
              <td style="padding: 6px; border-bottom: 1px solid #eee; text-align: right;">${p.ca.toLocaleString("fr-FR")} F</td>
            </tr>
          `).join("")}
        </tbody>
      </table>

      <h2 style="color: #1F4E79; border-bottom: 2px solid #1F4E79; padding-bottom: 5px; font-size: 15px; margin-top: 25px;">Valeur du stock</h2>
      <table style="width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 13px;">
        <tr><td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Valeur d'achat</strong></td><td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${inventoryValue.achat.toLocaleString("fr-FR")} FCFA</td></tr>
        <tr><td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Valeur de vente potentielle</strong></td><td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${inventoryValue.vente.toLocaleString("fr-FR")} FCFA</td></tr>
        <tr><td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Marge potentielle</strong></td><td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${(inventoryValue.vente - inventoryValue.achat).toLocaleString("fr-FR")} FCFA</td></tr>
      </table>

      <h2 style="color: #1F4E79; border-bottom: 2px solid #1F4E79; padding-bottom: 5px; font-size: 15px; margin-top: 25px;">Détail des ventes (${sales.length})</h2>
      <table style="width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 12px;">
        <thead>
          <tr style="background: #f0f0f0;">
            <th style="padding: 6px; text-align: left; border-bottom: 1px solid #ccc;">Date</th>
            <th style="padding: 6px; text-align: left; border-bottom: 1px solid #ccc;">Référence</th>
            <th style="padding: 6px; text-align: left; border-bottom: 1px solid #ccc;">Statut</th>
            <th style="padding: 6px; text-align: right; border-bottom: 1px solid #ccc;">Montant</th>
          </tr>
        </thead>
        <tbody>
          ${sales.map((s) => `
            <tr>
              <td style="padding: 5px; border-bottom: 1px solid #eee;">${new Date(s.created_at).toLocaleString("fr-FR")}</td>
              <td style="padding: 5px; border-bottom: 1px solid #eee; font-family: monospace; font-size: 11px;">${s.reference}</td>
              <td style="padding: 5px; border-bottom: 1px solid #eee;">${s.statut}</td>
              <td style="padding: 5px; border-bottom: 1px solid #eee; text-align: right;">${Number(s.total).toLocaleString("fr-FR")} F</td>
            </tr>
          `).join("")}
        </tbody>
      </table>

      <p style="text-align: right; margin-top: 30px; font-style: italic; color: #666; font-size: 11px;">
        Rapport généré le ${new Date().toLocaleString("fr-FR")}
      </p>
    `;

    // On ajoute temporairement l'élément au DOM (nécessaire pour html2canvas)
    document.body.appendChild(element);

    try {
      await html2pdf().set({
        margin: 10,
        filename: `Rapport_${startDate}_${endDate}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" }
      }).from(element).save();
    } finally {
      document.body.removeChild(element);
    }
  };

  // ==========================================
  // RENDU
  // ==========================================
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Rapports</h1>
        <p className="text-sm text-slate-500">Analysez vos ventes et votre stock</p>
      </div>

      {/* SÉLECTEUR DE PÉRIODE */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 mb-6">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <Calendar size={18} className="text-slate-400" />
          <span className="font-medium text-slate-700 mr-2">Période :</span>
          <button
            onClick={setToday}
            className="px-3 py-1 text-sm bg-slate-100 hover:bg-slate-200 rounded-lg transition"
          >
            Aujourd'hui
          </button>
          <button
            onClick={setThisWeek}
            className="px-3 py-1 text-sm bg-slate-100 hover:bg-slate-200 rounded-lg transition"
          >
            Cette semaine
          </button>
          <button
            onClick={setThisMonth}
            className="px-3 py-1 text-sm bg-slate-100 hover:bg-slate-200 rounded-lg transition"
          >
            Ce mois
          </button>
          <button
            onClick={setThisYear}
            className="px-3 py-1 text-sm bg-slate-100 hover:bg-slate-200 rounded-lg transition"
          >
            Cette année
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="date"
            className="p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <span className="text-slate-400">→</span>
          <input
            type="date"
            className="p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />

          <div className="ml-auto flex gap-2">
            <button
              onClick={handleExportExcel}
              className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition flex items-center gap-2"
            >
              <Download size={16} /> Excel
            </button>
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition flex items-center gap-2"
            >
              <Printer size={16} /> PDF
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-10 text-slate-500">
          Chargement des données...
        </div>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-white p-5 rounded-xl shadow-sm border-l-4 border-l-blue-500">
              <p className="text-xs text-slate-500 font-medium">Chiffre d'affaires</p>
              <p className="text-2xl font-bold text-slate-800 mt-1">
                {totalCA.toLocaleString()} <span className="text-sm font-normal">F</span>
              </p>
            </div>
            <div className="bg-white p-5 rounded-xl shadow-sm border-l-4 border-l-green-500">
              <p className="text-xs text-slate-500 font-medium">Bénéfice</p>
              <p
                className={`text-2xl font-bold mt-1 ${
                  totalBenefice >= 0 ? "text-green-700" : "text-red-700"
                }`}
              >
                {totalBenefice.toLocaleString()} <span className="text-sm font-normal">F</span>
              </p>
            </div>
            <div className="bg-white p-5 rounded-xl shadow-sm border-l-4 border-l-slate-500">
              <p className="text-xs text-slate-500 font-medium">Nombre de ventes</p>
              <p className="text-2xl font-bold text-slate-800 mt-1">{nbVentes}</p>
            </div>
            <div className="bg-white p-5 rounded-xl shadow-sm border-l-4 border-l-orange-500">
              <p className="text-xs text-slate-500 font-medium">Panier moyen</p>
              <p className="text-2xl font-bold text-slate-800 mt-1">
                {Math.round(panierMoyen).toLocaleString()} <span className="text-sm font-normal">F</span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* TOP PRODUITS */}
            <div className="bg-white p-5 rounded-xl shadow-sm">
              <h2 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                <TrendingUp size={18} /> Top 5 des produits vendus
              </h2>
              {topProducts.length === 0 ? (
                <p className="text-slate-500 text-sm">Aucune vente sur cette période.</p>
              ) : (
                <div className="space-y-3">
                  {topProducts.map((p, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <span className="w-6 h-6 bg-slate-900 text-white text-xs font-bold rounded-full flex items-center justify-center shrink-0">
                        {i + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-slate-800 text-sm truncate">{p.nom}</p>
                        <p className="text-xs text-slate-500">
                          {p.quantite} vendu(s) • {p.ca.toLocaleString()} F
                        </p>
                      </div>
                      <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden shrink-0">
                        <div
                          className="h-full bg-blue-500"
                          style={{
                            width: `${(p.quantite / topProducts[0].quantite) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* VALEUR DU STOCK */}
            <div className="bg-white p-5 rounded-xl shadow-sm">
              <h2 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                <Package size={18} /> Valeur du stock
              </h2>
              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                  <span className="text-sm text-slate-600">Valeur d'achat</span>
                  <span className="font-bold text-slate-800">
                    {inventoryValue.achat.toLocaleString()} F
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                  <span className="text-sm text-green-700">Valeur de vente potentielle</span>
                  <span className="font-bold text-green-700">
                    {inventoryValue.vente.toLocaleString()} F
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                  <span className="text-sm text-blue-700">Marge potentielle</span>
                  <span className="font-bold text-blue-700">
                    {(inventoryValue.vente - inventoryValue.achat).toLocaleString()} F
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* TABLEAU DES VENTES */}
          <div className="bg-white p-5 rounded-xl shadow-sm">
            <h2 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
              <FileText size={18} /> Détail des ventes ({sales.length})
            </h2>
            {sales.length === 0 ? (
              <p className="text-slate-500 text-sm">Aucune vente sur cette période.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="text-left p-2 text-slate-600 font-medium">Date</th>
                      <th className="text-left p-2 text-slate-600 font-medium">Référence</th>
                      <th className="text-left p-2 text-slate-600 font-medium">Statut</th>
                      <th className="text-right p-2 text-slate-600 font-medium">Montant</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sales.map((s) => (
                      <tr key={s.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="p-2 text-slate-700">
                          {new Date(s.created_at).toLocaleString("fr-FR")}
                        </td>
                        <td className="p-2 font-mono text-xs text-slate-600">
                          {s.reference}
                        </td>
                        <td className="p-2">
                          <span
                            className={`px-2 py-1 text-xs rounded-full ${
                              s.statut === "payée"
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {s.statut}
                          </span>
                        </td>
                        <td className="p-2 text-right font-bold text-slate-800">
                          {Number(s.total).toLocaleString()} F
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}