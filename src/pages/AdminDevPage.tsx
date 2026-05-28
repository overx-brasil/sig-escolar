import { useAuth } from "@/contexts/AuthContext";
import { Navigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AIUsageDashboard } from "@/components/admin-dev/AIUsageDashboard";
import { CreditManagement } from "@/components/admin-dev/CreditManagement";
import { UserOverview } from "@/components/admin-dev/UserOverview";
import { SystemMetrics } from "@/components/admin-dev/SystemMetrics";
import { Shield, BotMessageSquare, CreditCard, Users, Database, ClipboardCheck, ScrollText } from "lucide-react";
import { ProductionChecklist } from "@/components/admin-dev/ProductionChecklist";
import { TechnicalConstitution } from "@/components/admin-dev/TechnicalConstitution";
import { GodModePanel } from "@/components/admin-dev/GodModePanel";
import { PageTransition } from "@/components/ui/page-transition";

export default function AdminDevPage() {
  const { profile } = useAuth();

  const allowedRoles = ["desenvolvedor", "super_admin", "gestor_escolar", "secretaria"];
  if (!profile || !allowedRoles.includes(profile.role)) {
    return <Navigate to="/" replace />;
  }

  return (
    <PageTransition>
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Shield className="h-7 w-7 text-primary" />
        <div>
          <h1 className="text-2xl font-bold">Painel do Desenvolvedor</h1>
          <p className="text-muted-foreground text-sm">Administração, métricas e controle de créditos</p>
        </div>
      </div>

      <Tabs defaultValue="godmode" className="w-full">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="godmode" className="gap-1.5 bg-rose-50 text-rose-600 data-[state=active]:bg-rose-500 data-[state=active]:text-white font-black uppercase tracking-widest text-[10px] items-center">
            <Shield className="h-3.5 w-3.5" /> MODO DEUS
          </TabsTrigger>
          <TabsTrigger value="ai-usage" className="gap-1.5">
            <BotMessageSquare className="h-4 w-4" /> Uso IA
          </TabsTrigger>
          <TabsTrigger value="credits" className="gap-1.5">
            <CreditCard className="h-4 w-4" /> Créditos
          </TabsTrigger>
          <TabsTrigger value="users" className="gap-1.5">
            <Users className="h-4 w-4" /> Usuários
          </TabsTrigger>
          <TabsTrigger value="system" className="gap-1.5">
            <Database className="h-4 w-4" /> Sistema
          </TabsTrigger>
          <TabsTrigger value="production" className="gap-1.5">
            <ClipboardCheck className="h-4 w-4" /> Produção
          </TabsTrigger>
          <TabsTrigger value="constitution" className="gap-1.5">
            <ScrollText className="h-4 w-4" /> Constituição
          </TabsTrigger>
        </TabsList>

        <TabsContent value="godmode">
          <GodModePanel />
        </TabsContent>
        <TabsContent value="ai-usage">
          <AIUsageDashboard />
        </TabsContent>
        <TabsContent value="credits">
          <CreditManagement />
        </TabsContent>
        <TabsContent value="users">
          <UserOverview />
        </TabsContent>
        <TabsContent value="system">
          <SystemMetrics />
        </TabsContent>
        <TabsContent value="production">
          <ProductionChecklist />
        </TabsContent>
        <TabsContent value="constitution">
          <TechnicalConstitution />
        </TabsContent>
      </Tabs>
    </div>
    </PageTransition>
  );
}
