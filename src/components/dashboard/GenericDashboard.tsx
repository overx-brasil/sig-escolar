import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { BookOpen, Users, DollarSign, GraduationCap, BarChart3, Bell } from "lucide-react";

const ROLE_LABELS: Record<string, string> = {
  monitor: "Monitor(a)",
  contador: "Contador(a)",
  bibliotecario: "Bibliotecário(a)",
  merendeira: "Merendeira",
  motorista: "Motorista",
  presidente_cae: "Presidente do CAE",
  conselheiro_fundeb: "Conselheiro FUNDEB",
  presidente_cme: "Presidente do CME",
};

const QUICK_LINKS = [
  { label: "Alunos", icon: Users, href: "/alunos" },
  { label: "Biblioteca", icon: BookOpen, href: "/biblioteca" },
  { label: "Financeiro", icon: DollarSign, href: "/financeiro" },
  { label: "Relatórios", icon: BarChart3, href: "/relatorios" },
  { label: "Notificações", icon: Bell, href: "/notificacoes" },
  { label: "Turmas", icon: GraduationCap, href: "/turmas" },
];

export default function GenericDashboard() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const roleLabel = ROLE_LABELS[profile?.role || ""] || "Usuário";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Olá, {profile?.full_name?.split(" ")[0] || roleLabel}! 👋</h1>
        <p className="text-muted-foreground">Bem-vindo(a) ao SigEscolar. Acesse os módulos disponíveis abaixo.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {QUICK_LINKS.map(link => (
          <Card
            key={link.href}
            className="cursor-pointer hover:border-primary/50 transition-colors"
            onClick={() => navigate(link.href)}
          >
            <CardContent className="p-6 flex flex-col items-center gap-3 text-center">
              <link.icon className="h-8 w-8 text-primary" />
              <span className="font-medium">{link.label}</span>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
