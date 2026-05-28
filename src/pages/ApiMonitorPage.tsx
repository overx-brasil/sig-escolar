import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Activity, Globe } from "lucide-react";
import ApiOverviewTab from "@/components/api-monitor/ApiOverviewTab";
import ApiFederalTab from "@/components/api-monitor/ApiFederalTab";
import { GovApisTab } from "@/components/api-monitor/GovApisTab";
import ApiFunctionsTab from "@/components/api-monitor/ApiFunctionsTab";
import ApiComplianceTab from "@/components/api-monitor/ApiComplianceTab";
import { PageTransition } from "@/components/ui/page-transition";

export default function ApiMonitorPage() {
  return (
    <PageTransition>
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center">
            <Activity className="h-6 w-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Monitoramento de APIs</h1>
            <p className="text-sm text-muted-foreground">Conectividade, conformidade e integrações federais</p>
          </div>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="federal">Integrações Federais</TabsTrigger>
          <TabsTrigger value="gov-apis" className="gap-1"><Globe className="h-3 w-3" />APIs Gov</TabsTrigger>
          <TabsTrigger value="functions">Edge Functions</TabsTrigger>
          <TabsTrigger value="compliance">Conformidade</TabsTrigger>
        </TabsList>

        <TabsContent value="overview"><ApiOverviewTab /></TabsContent>
        <TabsContent value="federal"><ApiFederalTab /></TabsContent>
        <TabsContent value="gov-apis"><GovApisTab /></TabsContent>
        <TabsContent value="functions"><ApiFunctionsTab /></TabsContent>
        <TabsContent value="compliance"><ApiComplianceTab /></TabsContent>
      </Tabs>
    </div>
    </PageTransition>
  );
}
