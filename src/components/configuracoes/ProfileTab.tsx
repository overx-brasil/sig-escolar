import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Shield, RotateCcw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface ProfileTabProps {
  profile: {
    id?: string;
    full_name?: string;
    email?: string;
    role?: string;
    phone?: string;
  } | null;
}

const roleLabel = (role: string) => {
  const labels: Record<string, string> = {
    secretaria_educacao: "Secretaria de Educação",
    diretor: "Diretor",
    secretario_escolar: "Secretário Escolar",
    professor: "Professor",
    pais: "Pais/Responsável",
  };
  return labels[role] || role;
};

export default function ProfileTab({ profile }: ProfileTabProps) {
  const handleResetTour = async () => {
    if (profile?.id) {
      await supabase.from("profiles").update({ tour_completed: false }).eq("id", profile.id);
      toast.success("Tour resetado! Recarregue a página para ver o tour novamente.");
      window.location.reload();
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Shield className="h-5 w-5" />Meu Perfil</CardTitle>
        <CardDescription>Informações da sua conta</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-muted-foreground">Nome</label>
            <p className="font-medium">{profile?.full_name}</p>
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground">E-mail</label>
            <p className="font-medium">{profile?.email}</p>
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground">Perfil</label>
            <p><Badge>{roleLabel(profile?.role || "")}</Badge></p>
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground">Telefone</label>
            <p className="font-medium">{profile?.phone || "Não informado"}</p>
          </div>
        </div>
        <div className="pt-4 border-t">
          <Button variant="outline" size="sm" onClick={handleResetTour}>
            <RotateCcw className="h-4 w-4 mr-2" /> Rever tour de boas-vindas
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
