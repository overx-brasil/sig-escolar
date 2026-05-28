import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Package, MapPin, Calendar, Hash, Tag } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const CATEGORY_LABELS: Record<string, string> = {
  moveis: "Móveis", eletronicos: "Eletrônicos", veiculos: "Veículos",
  equipamentos: "Equipamentos", informatica: "Informática", esportivo: "Esportivo",
  cozinha: "Cozinha", didatico: "Didático", outros: "Outros",
};

const CONDITION_LABELS: Record<string, string> = {
  otimo: "Ótimo", bom: "Bom", regular: "Regular", ruim: "Ruim", inservivel: "Inservível",
};

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  em_uso: { label: "Em Uso", color: "bg-emerald-100 text-emerald-800" },
  disponivel: { label: "Disponível", color: "bg-blue-100 text-blue-800" },
  manutencao: { label: "Manutenção", color: "bg-amber-100 text-amber-800" },
  baixado: { label: "Baixado", color: "bg-red-100 text-red-800" },
  cedido: { label: "Cedido", color: "bg-purple-100 text-purple-800" },
};

export default function AssetPublicViewPage() {
  const { id } = useParams<{ id: string }>();

  const { data: asset, isLoading, error } = useQuery({
    queryKey: ["public-asset", id],
    queryFn: async () => {
      if (!id) throw new Error("ID não informado");
      const { data, error } = await supabase
        .from("school_assets")
        .select("asset_number, name, description, category, status, condition, location, brand, model, serial_number, acquisition_date, responsible_name")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !asset) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
        <Card className="w-full max-w-md text-center">
          <CardContent className="pt-6">
            <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-lg font-semibold mb-2">Bem não encontrado</h2>
            <p className="text-sm text-muted-foreground">O patrimônio solicitado não foi localizado no sistema.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const status = STATUS_MAP[asset.status || "em_uso"] || STATUS_MAP.em_uso;

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="bg-primary text-primary-foreground rounded-t-lg pb-4">
          <div className="flex items-center gap-3">
            <Package className="h-6 w-6" />
            <div>
              <CardTitle className="text-lg">Patrimônio Escolar</CardTitle>
              <p className="text-primary-foreground/80 text-sm">SigEscolar — Consulta de Bem</p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">{asset.name}</h2>
            <Badge className={status.color}>{status.label}</Badge>
          </div>

          {asset.description && (
            <p className="text-sm text-muted-foreground">{asset.description}</p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <InfoItem icon={<Hash className="h-4 w-4" />} label="Nº Patrimônio" value={asset.asset_number} />
            <InfoItem icon={<Tag className="h-4 w-4" />} label="Categoria" value={CATEGORY_LABELS[asset.category] || asset.category} />
            {asset.location && <InfoItem icon={<MapPin className="h-4 w-4" />} label="Localização" value={asset.location} />}
            {asset.condition && <InfoItem icon={<Package className="h-4 w-4" />} label="Estado" value={CONDITION_LABELS[asset.condition] || asset.condition} />}
            {asset.brand && <InfoItem icon={<Tag className="h-4 w-4" />} label="Marca" value={asset.brand} />}
            {asset.model && <InfoItem icon={<Tag className="h-4 w-4" />} label="Modelo" value={asset.model} />}
            {asset.serial_number && <InfoItem icon={<Hash className="h-4 w-4" />} label="Nº Série" value={asset.serial_number} />}
            {asset.acquisition_date && <InfoItem icon={<Calendar className="h-4 w-4" />} label="Aquisição" value={new Date(asset.acquisition_date).toLocaleDateString("pt-BR")} />}
            {asset.responsible_name && <InfoItem icon={<Package className="h-4 w-4" />} label="Responsável" value={asset.responsible_name} />}
          </div>

          <p className="text-[10px] text-muted-foreground text-center pt-2 border-t">
            Registro verificado pelo sistema SigEscolar
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function InfoItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2 p-2 rounded-lg bg-muted/50">
      <span className="text-muted-foreground mt-0.5">{icon}</span>
      <div>
        <p className="text-[10px] text-muted-foreground">{label}</p>
        <p className="text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}
