import { useAuth } from "@/contexts/AuthContext";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LogOut, Mail, Phone, School, Shield } from "lucide-react";
import { PageTransition } from "@/components/ui/page-transition";

export default function ProfessorPerfil() {
  const { profile, signOut } = useAuth();

  const initials = profile?.full_name
    ?.split(" ")
    .map((n: string) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "P";

  const isTeacher = profile?.role === "professor";

  return (
    <PageTransition>
    <div className="px-4 py-4 space-y-4">
      <div className="flex flex-col items-center gap-3 py-6">
        <Avatar className="h-20 w-20 border-4 border-primary/20">
          <AvatarFallback className="text-2xl font-bold bg-primary/10 text-primary">
            {initials}
          </AvatarFallback>
        </Avatar>
        <h1 className="text-lg font-bold">{profile?.full_name}</h1>
        <div className="flex items-center gap-2">
          <p className="text-sm text-muted-foreground capitalize">{profile?.role?.replace(/_/g, " ")}</p>
          {!isTeacher && (
            <Badge variant="outline" className="text-[10px]">
              <Shield className="h-3 w-3 mr-1" /> Supervisão
            </Badge>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="p-4 space-y-3">
          {profile?.email && (
            <div className="flex items-center gap-3 text-sm">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <span>{profile.email}</span>
            </div>
          )}
          {profile?.phone && (
            <div className="flex items-center gap-3 text-sm">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <span>{profile.phone}</span>
            </div>
          )}
          <div className="flex items-center gap-3 text-sm">
            <School className="h-4 w-4 text-muted-foreground" />
            <span>{isTeacher ? "Escola vinculada" : "Acesso a todas as escolas"}</span>
          </div>
        </CardContent>
      </Card>

      <Button variant="outline" className="w-full" onClick={() => signOut()}>
        <LogOut className="h-4 w-4 mr-2" /> Sair
      </Button>
    </div>
    </PageTransition>
  );
}
