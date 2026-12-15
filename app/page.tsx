import { Suspense } from "react";
import { supabase } from "../lib/supabase";
import { TrendingUp, AlertTriangle, Package, DollarSign } from "lucide-react";
import { io } from "next/cache";
async function StatsCards() {
  // On indique à Next.js qu'on va lire une valeur dynamique
  await io();
  // 1. Récupérer les ventes d'aujourd'hui uniquement
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  
  const { data: sales } = await supabase
    .from("sales")
    .select("*")
    .gte("created_at", startOfDay.toISOString());

  const caJour = sales?.reduce((acc, s) => acc + Number(s.total), 0) || 0;
  const nbVentesJour = sales?.length || 0;

  // 2. Calcul du bénéfice du jour (Prix vente - Prix achat)
  let beneficeJour = 0;
  
  if (sales && sales.length > 0) {
    const saleIds = sales.map((s) => s.id);
    const { data: saleItems } = await supabase
      .from("sale_items")
      .select("*")
      .in("sale_id", saleIds);

    if (saleItems && saleItems.length > 0) {
      const variantIds = [...new Set(saleItems.map((si) => si.variant_id))];
      const { data: variants } = await supabase
        .from("variants")
        .select("*")
        .in("id", variantIds);

      const productIds = [...new Set(variants?.map((v) => v.product_id) || [])];
      const { data: products } = await supabase
        .from("products")
        .select("*")
        .in("id", productIds);

      // On calcule le bénéfice ligne par ligne
      for (const si of saleItems) {
        const variant = variants?.find((v) => v.id === si.variant_id);
        const product = products?.find((p) => p.id === variant?.product_id);
        if (product) {
          beneficeJour += (Number(si.prix_unitaire) - Number(product.prix_achat)) * si.quantite;
        }
      }
    }
  }

  // 3. Alertes stock (variants dont stock <= seuil_min)
  const { data: allVariants } = await supabase.from("variants").select("*");
  const lowStock = allVariants?.filter((v) => v.stock <= v.seuil_min) || [];

  // 4. Nombre total de produits
  const { data: products } = await supabase.from("products").select("*");
  const totalProduits = products?.length || 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      
      {/* CARTE 1 : CA du jour */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 border-l-4 border-l-blue-500">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-slate-500 text-sm font-medium">CA du jour</p>
            <p className="text-2xl font-bold text-slate-800 mt-2">
              {caJour.toLocaleString()} <span className="text-sm font-normal text-slate-500">FCFA</span>
            </p>
            <p className="text-xs text-slate-400 mt-1">{nbVentesJour} vente{nbVentesJour > 1 ? "s" : ""}</p>
          </div>
          <DollarSign className="text-blue-500" size={28} />
        </div>
      </div>

      {/* CARTE 2 : Bénéfice du jour */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 border-l-4 border-l-green-500">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-slate-500 text-sm font-medium">Bénéfice du jour</p>
            <p className={`text-2xl font-bold mt-2 ${beneficeJour >= 0 ? "text-green-700" : "text-red-700"}`}>
              {beneficeJour.toLocaleString()} <span className="text-sm font-normal text-slate-500">FCFA</span>
            </p>
            <p className="text-xs text-slate-400 mt-1">Marge nette</p>
          </div>
          <TrendingUp className="text-green-500" size={28} />
        </div>
      </div>

      {/* CARTE 3 : Produits en catalogue */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 border-l-4 border-l-slate-500">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-slate-500 text-sm font-medium">Articles au catalogue</p>
            <p className="text-2xl font-bold text-slate-800 mt-2">{totalProduits}</p>
            <p className="text-xs text-slate-400 mt-1">Références totales</p>
          </div>
          <Package className="text-slate-500" size={28} />
        </div>
      </div>

      {/* CARTE 4 : Alertes stock */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 border-l-4 border-l-orange-500">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-slate-500 text-sm font-medium">Alertes stock</p>
            <p className={`text-2xl font-bold mt-2 ${lowStock.length > 0 ? "text-orange-600" : "text-green-700"}`}>
              {lowStock.length}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {lowStock.length > 0 ? "Articles à réapprovisionner" : "Tout va bien"}
            </p>
          </div>
          <AlertTriangle className={lowStock.length > 0 ? "text-orange-500" : "text-green-500"} size={28} />
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Bonjour Mme Diallo 👋</h1>
          <p className="text-slate-500 mt-1">Voici votre résumé du jour</p>
        </div>
        <a href="/logout" className="text-sm text-red-500 hover:underline">Se déconnecter</a>
      </div>

      <Suspense 
        fallback={
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 h-32 animate-pulse" />
            ))}
          </div>
        }
      >
        <StatsCards />
      </Suspense>
    </div>
  );
}