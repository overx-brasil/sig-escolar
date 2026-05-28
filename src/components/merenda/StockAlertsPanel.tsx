import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, ShoppingCart, XCircle, Clock, Wind } from "lucide-react";
import { format, differenceInDays } from "date-fns";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { drawStandardHeader, drawStandardFooter, COLORS as PDF_COLORS } from "@/lib/pdfReportGenerator";

interface Props {
  schoolId: string | null;
}

export default function StockAlertsPanel({ schoolId }: Props) {
  const { data: inventory = [] } = useQuery({
    queryKey: ["meal-inventory-alerts", schoolId],
    queryFn: async () => {
      if (!schoolId) return [];
      const { data, error } = await supabase
        .from("meal_inventory")
        .select("id, item_name, quantity, unit, min_quantity, expiration_date, category")
        .eq("school_id", schoolId)
        .order("item_name");
      if (error) throw error;
      return data;
    },
    enabled: !!schoolId,
  });

  // Stock movements last 30 days for consumption average
  const { data: movements = [] } = useQuery({
    queryKey: ["meal-movements-30d", schoolId],
    queryFn: async () => {
      if (!schoolId) return [];
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const { data, error } = await supabase
        .from("meal_stock_movements")
        .select("inventory_item_id, quantity, movement_type")
        .eq("school_id", schoolId)
        .eq("movement_type", "saída")
        .gte("created_at", format(thirtyDaysAgo, "yyyy-MM-dd"));
      if (error) throw error;
      return data;
    },
    enabled: !!schoolId,
  });

  const today = new Date();

  const critical = inventory.filter((i: any) => Number(i.quantity) <= 0);
  const low = inventory.filter((i: any) => Number(i.quantity) > 0 && Number(i.quantity) <= Number(i.min_quantity));
  const expiring7d = inventory.filter((i: any) => {
    if (!i.expiration_date) return false;
    const d = new Date(i.expiration_date + "T23:59:59");
    return d >= today && differenceInDays(d, today) <= 7;
  });

  const totalAlerts = critical.length + low.length + expiring7d.length;

  // Consumption average per item
  const consumptionMap = new Map<string, number>();
  movements.forEach((m: any) => {
    const current = consumptionMap.get(m.inventory_item_id) || 0;
    consumptionMap.set(m.inventory_item_id, current + Number(m.quantity || 0));
  });

  const generateShoppingListPDF = () => {
    const doc = new jsPDF();
    const startY = drawStandardHeader(doc, {
      title: "Lista de Compras — Logística de Nutrição",
      subtitle: `Gerada em ${format(new Date(), "dd/MM/yyyy HH:mm")} via Módulo de Merenda Central`,
      filename: "lista-compras-merenda.pdf",
    });

    const itemsToOrder = inventory
      .filter((i: any) => Number(i.quantity) <= Number(i.min_quantity))
      .map((item: any) => {
        const avgConsumption30d = consumptionMap.get(item.id) || 0;
        const dailyAvg = avgConsumption30d / 30;
        const suggested = Math.max(0, Math.ceil(dailyAvg * 15 - Number(item.quantity)));
        return {
          name: item.item_name,
          category: item.category || "Geral",
          current: Number(item.quantity),
          min: Number(item.min_quantity),
          unit: item.unit,
          avgDaily: dailyAvg.toFixed(2),
          suggested: suggested > 0 ? suggested : Number(item.min_quantity) * 2,
        };
      });

    autoTable(doc, {
      startY,
      head: [["Produto Matriculado", "Categoria", "Estoque Físico", "Mínimo FNDE", "Consumo/Dia", "Solicitação Automática"]],
      body: itemsToOrder.map((i) => [
        i.name.toUpperCase(),
        i.category.toUpperCase(),
        `${i.current} ${i.unit}`,
        `${i.min} ${i.unit}`,
        `${i.avgDaily} ${i.unit}/dia`,
        `${i.suggested} ${i.unit}`,
      ]),
      styles: { fontSize: 8, cellPadding: 3, fontStyle: "bold" },
      headStyles: { fillColor: [99, 102, 241], textColor: PDF_COLORS.white, fontStyle: "bold", fontSize: 7, halign: "center" },
      columnStyles: {
        0: { halign: "left" },
        2: { halign: "center", textColor: [225, 29, 72] }, // rose-600
        3: { halign: "center" },
        4: { halign: "center" },
        5: { halign: "center", textColor: [16, 185, 129] }, // emerald-500
      },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      theme: "grid",
    });

    const finalY = (doc as any).lastAutoTable?.finalY || 100;
    doc.setFontSize(9);
    doc.setTextColor(148, 163, 184); // slate-400
    doc.text(`ALERTA: ${itemsToOrder.length} Posições críticas para reabastecimento logístico.`, 14, finalY + 8);
    doc.text("A projeção de compras cobre 15 dias de fornecimento ininterrupto com base no histórico real dos últimos 30 dias de saída.", 14, finalY + 14);

    drawStandardFooter(doc);
    doc.save("pedido_reposicao_merenda.pdf");
  };

  if (!schoolId || totalAlerts === 0) return null;

  return (
    <div className="bg-amber-500/10 backdrop-blur-xl border border-amber-500/20 rounded-[2.5rem] p-6 shadow-premium relative overflow-hidden group">
      <div className="absolute right-0 top-0 h-full w-64 bg-gradient-to-l from-amber-500/10 to-transparent pointer-events-none" />
      <div className="flex items-start md:items-center justify-between gap-6 flex-col md:flex-row relative z-10">
        
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-500 flex items-center justify-center text-white shadow-lg shrink-0 group-hover:scale-110 transition-transform">
            <AlertTriangle className="h-7 w-7 animate-pulse" />
          </div>
          
          <div className="space-y-2">
            <h4 className="text-sm font-black text-amber-900 uppercase tracking-widest leading-none">Atenção Logística Requerida</h4>
            <div className="flex flex-wrap gap-2 items-center">
              {critical.length > 0 && (
                <div className="flex items-center gap-1.5 bg-white border border-rose-100 rounded-xl px-3 py-1.5 shadow-sm">
                  <Badge className="bg-rose-500 text-white gap-1 px-2 py-0 h-5 text-[9px] font-black uppercase tracking-widest border-none">
                     <XCircle className="h-3 w-3" /> {critical.length} Zerado
                  </Badge>
                  <span className="text-[10px] font-bold text-slate-500 max-w-[200px] truncate uppercase">
                    {critical.slice(0, 2).map((i: any) => i.item_name).join(", ")}
                    {critical.length > 2 && ` +${critical.length - 2}`}
                  </span>
                </div>
              )}
              {low.length > 0 && (
                <div className="flex items-center gap-1.5 bg-white border border-amber-100 rounded-xl px-3 py-1.5 shadow-sm">
                  <Badge className="bg-amber-500 text-white gap-1 px-2 py-0 h-5 text-[9px] font-black uppercase tracking-widest border-none">
                     <Wind className="h-3 w-3" /> {low.length} Baixo
                  </Badge>
                  <span className="text-[10px] font-bold text-slate-500 max-w-[200px] truncate uppercase">
                    {low.slice(0, 2).map((i: any) => i.item_name).join(", ")}
                    {low.length > 2 && ` +${low.length - 2}`}
                  </span>
                </div>
              )}
              {expiring7d.length > 0 && (
                <div className="flex items-center gap-1.5 bg-white border border-orange-100 rounded-xl px-3 py-1.5 shadow-sm">
                  <Badge className="bg-orange-500 text-white gap-1 px-2 py-0 h-5 text-[9px] font-black uppercase tracking-widest border-none">
                     <Clock className="h-3 w-3" /> {expiring7d.length} Vencimento Curto
                  </Badge>
                  <span className="text-[10px] font-bold text-slate-500 max-w-[200px] truncate uppercase">
                    {expiring7d.slice(0, 2).map((i: any) => i.item_name).join(", ")}
                    {expiring7d.length > 2 && ` +${expiring7d.length - 2}`}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {(critical.length + low.length) > 0 && (
          <Button onClick={generateShoppingListPDF} className="h-14 px-6 bg-white hover:bg-slate-50 text-amber-600 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg border border-amber-200 active:scale-95 transition-all w-full md:w-auto shrink-0 flex gap-2">
            <ShoppingCart className="h-4 w-4" /> Relatório de Reposição
          </Button>
        )}
        
      </div>
    </div>
  );
}
