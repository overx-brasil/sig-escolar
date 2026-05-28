import { TransportCostDashboard } from "@/components/transport/TransportCostDashboard";
import { RouteMonitoringTab } from "@/components/transport/RouteMonitoringTab";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart3, TrendingUp } from "lucide-react";

interface TransportDashboardTabProps {
  trips: any[];
  routes: any[];
  vehicles: any[];
  transportStudents: any[];
}

export function TransportDashboardTab({ trips, routes, vehicles, transportStudents }: TransportDashboardTabProps) {
  return (
    <Tabs defaultValue="costs" className="space-y-4">
      <TabsList>
        <TabsTrigger value="costs" className="gap-1"><BarChart3 className="h-3.5 w-3.5" />Custos</TabsTrigger>
        <TabsTrigger value="monitoring" className="gap-1"><TrendingUp className="h-3.5 w-3.5" />Monitoramento</TabsTrigger>
      </TabsList>
      <TabsContent value="costs">
        <TransportCostDashboard trips={trips} routes={routes} vehicles={vehicles} transportStudents={transportStudents} />
      </TabsContent>
      <TabsContent value="monitoring">
        <RouteMonitoringTab trips={trips} routes={routes} vehicles={vehicles} transportStudents={transportStudents} />
      </TabsContent>
    </Tabs>
  );
}
