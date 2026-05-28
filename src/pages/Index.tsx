import { useAuth } from "@/contexts/AuthContext";
import { DashboardSkeleton } from "@/components/ui/dashboard-skeleton";
import { PageTransition } from "@/components/ui/page-transition";
import SecretariaDashboard from "@/components/dashboard/SecretariaDashboard";
import SecretariaDashboardV2 from "@/components/dashboard/SecretariaDashboardV2";
import DiretorDashboard from "@/components/dashboard/DiretorDashboard";
import SecretarioEscolarDashboard from "@/components/dashboard/SecretarioEscolarDashboard";
import ProfessorDashboard from "@/components/dashboard/ProfessorDashboard";
import PaisDashboard from "@/components/dashboard/PaisDashboard";
import GenericDashboard from "@/components/dashboard/GenericDashboard";
import NutricionistaDashboard from "@/components/dashboard/NutricionistaDashboard";
import CoordenadorPedagogicoDashboard from "@/components/dashboard/CoordenadorPedagogicoDashboard";
import CoordenadorTransporteDashboard from "@/components/dashboard/CoordenadorTransporteDashboard";
import MonitorDashboard from "@/components/dashboard/MonitorDashboard";
import ContadorDashboard from "@/components/dashboard/ContadorDashboard";
import BibliotecarioDashboard from "@/components/dashboard/BibliotecarioDashboard";
import PresidenteCAEDashboard from "@/components/dashboard/PresidenteCAEDashboard";
import ConselheiroFundebDashboard from "@/components/dashboard/ConselheiroFundebDashboard";
import PsicologoDashboard from "@/components/dashboard/PsicologoDashboard";
import AssistenteSocialDashboard from "@/components/dashboard/AssistenteSocialDashboard";

const dashboardByRole: Record<string, React.ComponentType> = {
  secretaria_educacao: SecretariaDashboardV2,
  desenvolvedor: SecretariaDashboardV2,
  diretor: DiretorDashboard,
  secretario_escolar: SecretarioEscolarDashboard,
  professor: ProfessorDashboard,
  pai_responsavel: PaisDashboard,
  nutricionista: NutricionistaDashboard,
  coordenador_pedagogico: CoordenadorPedagogicoDashboard,
  coordenador_transporte: CoordenadorTransporteDashboard,
  monitor: MonitorDashboard,
  contador: ContadorDashboard,
  bibliotecario: BibliotecarioDashboard,
  presidente_cae: PresidenteCAEDashboard,
  conselheiro_fundeb: ConselheiroFundebDashboard,
  presidente_cme: SecretariaDashboard,
  psicologo: PsicologoDashboard,
  assistente_social: AssistenteSocialDashboard,
};

export default function Index() {
  const { loading, effectiveRole } = useAuth();

  if (loading) {
    return <DashboardSkeleton cards={6} columns={3} />;
  }

  const DashboardComponent = dashboardByRole[effectiveRole] || GenericDashboard;

  return (
    <PageTransition>
      <DashboardComponent />
    </PageTransition>
  );
}
