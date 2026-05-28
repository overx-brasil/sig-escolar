import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link2 } from "lucide-react";
import { toast } from "sonner";
import SpotIntegrationCard from "./SpotIntegrationCard";

export default function IntegrationsTab() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Link2 className="h-5 w-5" />Integrações Externas</CardTitle>
          <CardDescription>Conectores com sistemas estaduais, federais e plataformas 3D</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="border-2 border-dashed">
              <CardContent className="p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-lg">SIGE Ceará</h3>
                  <Badge variant="secondary">Em preparação</Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  Sistema Integrado de Gestão Escolar da SEDUC-CE. Quando disponível, permitirá sincronização automática de dados de matrículas, frequência e censo escolar com o sistema estadual.
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" disabled>
                    <Link2 className="h-4 w-4 mr-2" />Conectar API
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => {
                    toast.info("Funcionalidade disponível em breve. Use a exportação Educacenso como alternativa.");
                  }}>
                    Exportar dados formato SIGE
                  </Button>
                </div>
              </CardContent>
            </Card>
            <Card className="border-2 border-dashed">
              <CardContent className="p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-lg">Educacenso/INEP</h3>
                  <Badge variant="default">Disponível</Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  Exportação de dados no formato oficial do Censo Escolar (INEP/MEC). Acesse a aba Educacenso para validar e exportar.
                </p>
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>

      <SpotIntegrationCard />
    </div>
  );
}
