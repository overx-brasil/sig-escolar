import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";
import { LogOut, Mail, Shield } from "lucide-react";
import { PageTransition } from "@/components/ui/page-transition";

export default function ResponsavelPerfil() {
  const { profile, signOut } = useAuth();

  const initials = profile?.full_name
    ?.split(" ")
    .map((n: string) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "R";

  return (
    <PageTransition>
    <div className="p-4 space-y-4 max-w-lg mx-auto">
      <h2 className="text-lg font-semibold">Meu Perfil</h2>

      <Card>
        <CardContent className="pt-6 flex flex-col items-center gap-4">
          <Avatar className="h-20 w-20 border-2 border-primary/20">
            <AvatarFallback className="bg-primary/10 text-primary text-2xl font-bold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="text-center">
            <p className="text-base font-semibold">{profile?.full_name}</p>
            <p className="text-sm text-muted-foreground">Pai/Responsável</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-4 space-y-3">
          <div className="flex items-center gap-3">
            <Mail className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">E-mail</p>
              <p className="text-sm">{profile?.email || "—"}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Shield className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Perfil</p>
              <p className="text-sm">Responsável</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Button variant="outline" className="w-full gap-2" onClick={() => signOut()}>
        <LogOut className="h-4 w-4" /> Sair da conta
      </Button>
    </div>
    </PageTransition>
  );
}
