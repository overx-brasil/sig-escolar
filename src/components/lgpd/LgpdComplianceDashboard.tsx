import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

import { Progress } from "@/components/ui/progress";
import {
  Shield, ShieldCheck, FileWarning, Database,
  AlertTriangle, CheckCircle, Clock
} from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

const COMPLIANCE_ITEMS = [
  { id: "consent", label: "Modal de Consentimento", desc: "Bloqueante no primeiro login", done: true },
  { id: "privacy", label: "Política de Privacidade", desc: "Página pública /privacidade", done: true },
  { id: "anonymize", label: "Anonimização de Dados", desc: "Fluxo de tickets LGPD", done: true },
  { id: "audit", label: "Registro de Auditoria", desc: "Log de todas as operações CRUD", done: true },
  { id: "rls", label: "Isolamento por RLS", desc: "Row Level Security em todas as tabelas", done: true },
  { id: "dpo", label: "Encarregado (DPO)", desc: "Canal de contato definido", done: true },
  { id: "mapping", label: "Mapeamento de Dados", desc: "Inventário de dados pessoais por tabela", done: false },
  { id: "ripd", label: "Relatório RIPD", desc: "Relatório de Impacto à Proteção de Dados", done: false },
  { id: "retention", label: "Política de Retenção", desc: "Prazos definidos por tipo de dado", done: false },
  { id: "incidents", label: "Gestão de Incidentes", desc: "Registro e notificação à ANPD", done: false },
];

export function LgpdComplianceDashboard() {
  const { data: mappingCount = 0 } = useQuery({
    queryKey: ["lgpd_mapping_count"],
    queryFn: async () => {
      const { count, error } = await supabase.from("lgpd_data_mapping").select("*", { count: "exact", head: true });
      if (error) throw error;
      return count || 0;
    },
  });

  const { data: activitiesCount = 0 } = useQuery({
    queryKey: ["lgpd_activities_count"],
    queryFn: async () => {
      const { count, error } = await supabase.from("lgpd_processing_activities").select("*", { count: "exact", head: true });
      if (error) throw error;
      return count || 0;
    },
  });

  const { data: incidentsOpen = 0 } = useQuery({
    queryKey: ["lgpd_incidents_open"],
    queryFn: async () => {
      const { count, error } = await supabase.from("lgpd_incidents").select("*", { count: "exact", head: true }).eq("status", "aberto");
      if (error) throw error;
      return count || 0;
    },
  });

  const { data: ticketsCount = 0 } = useQuery({
    queryKey: ["lgpd_tickets_count"],
    queryFn: async () => {
      const { count, error } = await supabase.from("support_tickets").select("*", { count: "exact", head: true }).eq("category", "LGPD").eq("status", "Aberto");
      if (error) throw error;
      return count || 0;
    },
  });

  // Update compliance items dynamically
  const items = COMPLIANCE_ITEMS.map(item => {
    if (item.id === "mapping") return { ...item, done: mappingCount > 0 };
    if (item.id === "ripd") return { ...item, done: activitiesCount > 0 };
    if (item.id === "incidents") return { ...item, done: true }; // table exists
    return item;
  });

  const doneCount = items.filter(i => i.done).length;
  const compliancePercent = Math.round((doneCount / items.length) * 100);

  const pieData = [
    { name: "Implementado", value: doneCount, color: "#16a34a" },
    { name: "Pendente", value: items.length - doneCount, color: "#dc2626" },
  ];

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6 flex items-center gap-3">
            <div className="rounded-full p-2 bg-primary/10"><ShieldCheck className="h-5 w-5 text-primary" /></div>
            <div><p className="text-2xl font-bold">{compliancePercent}%</p><p className="text-xs text-muted-foreground">Conformidade</p></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 flex items-center gap-3">
            <div className="rounded-full p-2 bg-blue-100 dark:bg-blue-900"><Database className="h-5 w-5 text-blue-600" /></div>
            <div><p className="text-2xl font-bold">{mappingCount}</p><p className="text-xs text-muted-foreground">Campos mapeados</p></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 flex items-center gap-3">
            <div className="rounded-full p-2 bg-yellow-100 dark:bg-yellow-900"><FileWarning className="h-5 w-5 text-yellow-600" /></div>
            <div><p className="text-2xl font-bold">{ticketsCount}</p><p className="text-xs text-muted-foreground">Tickets LGPD abertos</p></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 flex items-center gap-3">
            <div className="rounded-full p-2 bg-red-100 dark:bg-red-900"><AlertTriangle className="h-5 w-5 text-red-600" /></div>
            <div><p className="text-2xl font-bold">{incidentsOpen}</p><p className="text-xs text-muted-foreground">Incidentes abertos</p></div>
          </CardContent>
        </Card>
      </div>

      {/* Compliance checklist + chart */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><Shield className="h-5 w-5" />Checklist de Conformidade LGPD</CardTitle>
            <CardDescription>{doneCount} de {items.length} itens implementados</CardDescription>
            <Progress value={compliancePercent} className="mt-2" />
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 sm:grid-cols-2">
              {items.map(item => (
                <div key={item.id} className={`flex items-start gap-3 p-3 rounded-lg border ${item.done ? "bg-green-50/50 border-green-200 dark:bg-green-950/20 dark:border-green-800" : "bg-red-50/50 border-red-200 dark:bg-red-950/20 dark:border-red-800"}`}>
                  {item.done
                    ? <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                    : <Clock className="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0" />
                  }
                  <div>
                    <p className="font-medium text-sm">{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Status Geral</CardTitle>
          </CardHeader>
          <CardContent className="flex justify-center">
            <ResponsiveContainer width={200} height={200}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3}>
                  {pieData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
          <CardContent className="pt-0 space-y-2">
            {pieData.map(d => (
              <div key={d.name} className="flex items-center gap-2 text-sm">
                <div className="h-3 w-3 rounded-full" style={{ backgroundColor: d.color }} />
                <span>{d.name}: {d.value}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
