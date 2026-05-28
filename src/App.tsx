
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { AppLayout } from "@/components/layout/AppLayout";
import { ProfessorAppLayout } from "@/components/layout/ProfessorAppLayout";
import { ResponsavelAppLayout } from "@/components/layout/ResponsavelAppLayout";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { QueryErrorHandler } from "@/components/QueryErrorHandler";
import { ReactNode, useState, lazy, Suspense } from "react";
import { Loader2 } from "lucide-react";
import { ForcePasswordChange } from "@/components/ForcePasswordChange";
import { LgpdConsentModal } from "@/components/LgpdConsentModal";
import { createIndexedDBPersister } from "@/lib/queryPersister";
import { FirstAccessTour } from "@/components/onboarding/FirstAccessTour";
import { useLoginFlow } from "@/hooks/useLoginFlow";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { queryClient } from "@/lib/queryConfig";

// Lazy-loaded pages
const Index = lazy(() => import("./pages/Index"));
const Login = lazy(() => import("./pages/Login"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const SchoolsPage = lazy(() => import("./pages/SchoolsPage"));
const StudentsPage = lazy(() => import("./pages/StudentsPage"));
const ClassesPage = lazy(() => import("./pages/ClassesPage"));
const EnrollmentsPage = lazy(() => import("./pages/EnrollmentsPage"));
const AttendancePage = lazy(() => import("@/pages/AttendancePage"));
const GradesPage = lazy(() => import("./pages/GradesPage"));
const TeachersPage = lazy(() => import("./pages/TeachersPage"));
const PreEnrollmentPage = lazy(() => import("./pages/PreEnrollmentPage"));
const PreEnrollmentAdminPage = lazy(() => import("./pages/PreEnrollmentAdminPage"));
const ESGPage = lazy(() => import("@/pages/ESGPage"));
const SuperAdminPage = lazy(() => import("@/pages/SuperAdminPage")); // IMPORT DA ABA SUPER ADMIN
const RemoteLessonsPage = lazy(() => import("./pages/RemoteLessonsPage"));
const ReportsPage = lazy(() => import("./pages/ReportsPage"));
const FinancialPage = lazy(() => import("./pages/FinancialPage"));
const AuditPage = lazy(() => import("./pages/AuditPage"));
const CommunicationsPage = lazy(() => import("./pages/CommunicationsPage"));
const MerendaPage = lazy(() => import("./pages/MerendaPage"));
const CardapioPage = lazy(() => import("./pages/CardapioPage"));
const TransportePage = lazy(() => import("./pages/TransportePage"));
const BibliotecaPage = lazy(() => import("./pages/BibliotecaPage"));
const BuscaAtivaPage = lazy(() => import("./pages/BuscaAtivaPage"));
const DocumentosPage = lazy(() => import("./pages/DocumentosPage"));
const PlanejamentoPage = lazy(() => import("./pages/PlanejamentoPage"));
const CalendarioPage = lazy(() => import("./pages/CalendarioPage"));
const ConfiguracoesPage = lazy(() => import("./pages/ConfiguracoesPage"));
const NotificacoesPage = lazy(() => import("./pages/NotificacoesPage"));
const UserManagementPage = lazy(() => import("./pages/UserManagementPage"));
const MyProfilePage = lazy(() => import("./pages/MyProfilePage"));
const PowerBIPage = lazy(() => import("./pages/PowerBIPage"));
const InstallPage = lazy(() => import("./pages/InstallPage"));
const MetasPage = lazy(() => import("./pages/MetasPage"));
const FardamentoPage = lazy(() => import("./pages/FardamentoPage"));
const InclusaoPage = lazy(() => import("./pages/InclusaoPage"));
const NotFound = lazy(() => import("./pages/NotFound"));
const CurriculoComputacaoPage = lazy(() => import("./pages/CurriculoComputacaoPage"));
const ProfessorChamada = lazy(() => import("./pages/professor/ProfessorChamada"));
const ProfessorTurmas = lazy(() => import("./pages/professor/ProfessorTurmas"));
const ProfessorTurmaDetalhe = lazy(() => import("./pages/professor/ProfessorTurmaDetalhe"));
const ProfessorAluno = lazy(() => import("./pages/professor/ProfessorAluno"));
const ProfessorConquistas = lazy(() => import("./pages/professor/ProfessorConquistas"));
const ProfessorBoletim = lazy(() => import("./pages/professor/ProfessorBoletim"));
const ProfessorPerfil = lazy(() => import("./pages/professor/ProfessorPerfil"));
const ProfessorPontoPage = lazy(() => import("./pages/professor/ProfessorPontoPage"));
const ResponsavelHome = lazy(() => import("./pages/responsavel/ResponsavelHome"));
const ResponsavelNotas = lazy(() => import("./pages/responsavel/ResponsavelNotas"));
const ResponsavelFrequencia = lazy(() => import("./pages/responsavel/ResponsavelFrequencia"));
const ResponsavelComunicados = lazy(() => import("./pages/responsavel/ResponsavelComunicados"));
const ResponsavelPerfil = lazy(() => import("./pages/responsavel/ResponsavelPerfil"));
const PrivacidadePage = lazy(() => import("./pages/PrivacidadePage"));
const TransparenciaPage = lazy(() => import("./pages/TransparencyDashboard"));
const ValidarSeloPage = lazy(() => import("./pages/ValidarSeloPage"));
const MecGestaoPresentePage = lazy(() => import("./pages/MecGestaoPresentePage"));
const FundebPage = lazy(() => import("./pages/FundebPage"));
const AptidaoFederalPage = lazy(() => import("./pages/AptidaoFederalPage")); // Perspective: Compliance/Eligibility
const InvestmentPotentialPage = lazy(() => import("./pages/InvestmentPotentialPage")); // Perspective: Simulation/Gap
const RecursosFederaisPage = lazy(() => import("./pages/RecursosFederaisPage")); // Perspective: Monitoring/Capture
const ApiMonitorPage = lazy(() => import("./pages/ApiMonitorPage"));
const EcaDigitalPage = lazy(() => import("./pages/EcaDigitalPage"));
const MasterLoginPage = lazy(() => import("./pages/MasterLoginPage"));
const SaudeMentalPage = lazy(() => import("./pages/SaudeMentalPage"));
const CentralEnsinoPage = lazy(() => import("./pages/CentralEnsinoPage"));
const ValidarDocumentoPage = lazy(() => import("./pages/ValidarDocumentoPage"));
const AdminDevPage = lazy(() => import("./pages/AdminDevPage"));
const IndicadoresPage = lazy(() => import("./pages/IndicadoresPage"));
const AvaliacoesPage = lazy(() => import("./pages/AvaliacoesPage"));
const NpsPublicPage = lazy(() => import("./pages/NpsPublicPage"));
const ContratosPage = lazy(() => import("./pages/ContratosPage"));
const PatrimonioPage = lazy(() => import("./pages/PatrimonioPage"));
const ConselhosPage = lazy(() => import("./pages/ConselhosPage"));
const LgpdCompliancePage = lazy(() => import("./pages/LgpdCompliancePage"));
const ManualDesenvolvedorPage = lazy(() => import("./pages/ManualDesenvolvedorPage"));
const ManualUsuarioPage = lazy(() => import("./pages/ManualUsuarioPage"));
const AssetPublicViewPage = lazy(() => import("./pages/AssetPublicViewPage"));
const SpotHubPage = lazy(() => import("./pages/SpotHubPage"));
const GovBrCallbackPage = lazy(() => import("./pages/GovBrCallbackPage"));
const GovBrPlaygroundPage = lazy(() => import("./pages/GovBrPlaygroundPage"));
const ExportacoesFederaisPage = lazy(() => import("./pages/ExportacoesFederaisPage"));
const TransportePnatePage = lazy(() => import("./pages/TransportePnatePage"));
const ParceiroDashboardPage = lazy(() => import("./pages/ParceiroDashboardPage"));
const ProbationPage = lazy(() => import("./pages/ProbationPage"));
const VistoriasPage = lazy(() => import("./pages/VistoriasPage"));
const IegmPage = lazy(() => import("./pages/IegmPage"));
const AudienciasPage = lazy(() => import("./pages/AudienciasPage"));
const TransporteRuralPage = lazy(() => import("./pages/TransporteRuralPage"));
const PmePnePage = lazy(() => import("./pages/PmePnePage"));
const StorageAuditPage = lazy(() => import("./pages/admin/StorageAuditPage"));
const DriverDashboard = lazy(() => import("./pages/driver/DriverDashboard"));
const MalhaFinaPreventivaPage = lazy(() => import("./pages/gov/MalhaFinaPreventivaPage"));
const AltaGestaoPage = lazy(() => import("./pages/gov/AltaGestaoPage"));
const ConsoleMatrizPage = lazy(() => import("./pages/gov/ConsoleMatrizPage"));
const SoftSkillsPassportPage = lazy(() => import("./pages/student/SoftSkillsPassportPage"));
const SkillsTrailsPage = lazy(() => import("./pages/SkillsTrailsPage"));
const LandingPage = lazy(() => import("./pages/LandingPage"));


const persister = createIndexedDBPersister();

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center">
    <Loader2 className="h-8 w-8 animate-spin text-primary" />
  </div>
);

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, profile, loading, mustChangePassword, clearMustChangePassword } = useAuth();
  const loginFlow = useLoginFlow();
  const [showTour, setShowTour] = useState(true);
  const [localLgpdAccepted, setLocalLgpdAccepted] = useState(false);
  
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace />;

  // Auto-redirect parents to their dedicated portal
  if (loginFlow.role === "pai_responsavel") return <Navigate to="/responsavel" replace />;

  const alreadyAccepted = (profile as any)?.lgpd_accepted || localStorage.getItem("sigc-lgpd-accepted") === "true";
  const needsLgpd = profile && !alreadyAccepted && !localLgpdAccepted;

  return (
    <>
      {showTour && loginFlow.isFirstLogin && profile && (
        <FirstAccessTour
          role={loginFlow.role}
          userId={profile?.id ?? ""}
          onComplete={() => setShowTour(false)}
        />
      )}
      <AppLayout>
        {children}
        <ForcePasswordChange open={!!mustChangePassword} onChanged={clearMustChangePassword} />
        <LgpdConsentModal open={!!needsLgpd} onAccepted={() => {
          localStorage.setItem("sigc-lgpd-accepted", "true");
          setLocalLgpdAccepted(true);
        }} />
      </AppLayout>
    </>
  );
}

function PublicRoute({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (session) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function RootRoute() {
  const { session, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (session) return <ProtectedRoute><Index /></ProtectedRoute>;
  return <LandingPage />;
}


function ProfessorRoute() {
  const { session, loading, mustChangePassword, clearMustChangePassword } = useAuth();
  if (loading) return <PageLoader />;
  if (!session) return <Navigate to="/login" replace />;
  return (
    <>
      <ProfessorAppLayout />
      <ForcePasswordChange open={mustChangePassword} onChanged={clearMustChangePassword} />
    </>
  );
}

function ResponsavelRoute() {
  const { session, loading, mustChangePassword, clearMustChangePassword } = useAuth();
  if (loading) return <PageLoader />;
  if (!session) return <Navigate to="/login" replace />;
  return (
    <>
      <ResponsavelAppLayout />
      <ForcePasswordChange open={mustChangePassword} onChanged={clearMustChangePassword} />
    </>
  );
}

const App = () => (
  <PersistQueryClientProvider
    client={queryClient}
    persistOptions={{ persister }}
  >
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <ErrorBoundary>
        <BrowserRouter>
          <AuthProvider>
            <QueryErrorHandler />
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
                <Route path="/auth/govbr/callback" element={<PublicRoute><GovBrCallbackPage /></PublicRoute>} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/pre-matricula" element={<PreEnrollmentPage />} />
                <Route path="/privacidade" element={<PrivacidadePage />} />
                <Route path="/transparencia" element={<TransparenciaPage />} />
                <Route path="/validar-selo" element={<ValidarSeloPage />} />
                <Route path="/verificar/:code" element={<ValidarDocumentoPage />} />
                <Route path="/verificar" element={<ValidarDocumentoPage />} />
                <Route path="/nps/:token" element={<NpsPublicPage />} />
                <Route path="/patrimonio/bem/:id" element={<AssetPublicViewPage />} />
                <Route path="/master-access" element={<MasterLoginPage />} />
                <Route path="/" element={<RootRoute />} />
                <Route path="/apresentacao" element={<LandingPage />} />
                <Route path="/escolas" element={<ProtectedRoute><SchoolsPage /></ProtectedRoute>} />

                <Route path="/alunos" element={<ProtectedRoute><StudentsPage /></ProtectedRoute>} />
                <Route path="/turmas" element={<ProtectedRoute><ClassesPage /></ProtectedRoute>} />
                <Route path="/matriculas" element={<ProtectedRoute><EnrollmentsPage /></ProtectedRoute>} />
                <Route path="/frequencia" element={<ProtectedRoute><AttendancePage /></ProtectedRoute>} />
                <Route path="/notas" element={<ProtectedRoute><GradesPage /></ProtectedRoute>} />
                <Route path="/professores" element={<ProtectedRoute><TeachersPage /></ProtectedRoute>} />
                <Route path="/vagas" element={<ProtectedRoute><PreEnrollmentAdminPage /></ProtectedRoute>} />
                <Route path="/relatorios" element={<ProtectedRoute><ReportsPage /></ProtectedRoute>} />
                <Route path="/financeiro" element={<ProtectedRoute><FinancialPage /></ProtectedRoute>} />
                <Route path="/materiais" element={<ProtectedRoute><RemoteLessonsPage /></ProtectedRoute>} />
                <Route path="/auditoria" element={<ProtectedRoute><AuditPage /></ProtectedRoute>} />
                <Route path="/comunicados" element={<ProtectedRoute><CommunicationsPage /></ProtectedRoute>} />
                <Route path="/merenda/*" element={<ProtectedRoute><MerendaPage /></ProtectedRoute>} />
                <Route path="/cardapio" element={<ProtectedRoute><CardapioPage /></ProtectedRoute>} />
                <Route path="/transporte" element={<ProtectedRoute><TransportePage /></ProtectedRoute>} />
                <Route path="/transporte/pnate" element={<ProtectedRoute><TransportePnatePage /></ProtectedRoute>} />
                <Route path="/biblioteca/*" element={<ProtectedRoute><BibliotecaPage /></ProtectedRoute>} />
                <Route path="/busca-ativa" element={<ProtectedRoute><BuscaAtivaPage /></ProtectedRoute>} />
                <Route path="/documentos" element={<ProtectedRoute><DocumentosPage /></ProtectedRoute>} />
                <Route path="/planejamento" element={<ProtectedRoute><PlanejamentoPage /></ProtectedRoute>} />
                <Route path="/calendario" element={<ProtectedRoute><CalendarioPage /></ProtectedRoute>} />
                <Route path="/configuracoes" element={<ProtectedRoute><ConfiguracoesPage /></ProtectedRoute>} />
                <Route path="/notificacoes" element={<ProtectedRoute><NotificacoesPage /></ProtectedRoute>} />
                <Route path="/usuarios" element={<ProtectedRoute><UserManagementPage /></ProtectedRoute>} />
                <Route path="/meu-perfil" element={<ProtectedRoute><MyProfilePage /></ProtectedRoute>} />
                <Route path="/spot-hub" element={<ProtectedRoute><SpotHubPage /></ProtectedRoute>} />
                <Route path="/painel-bi" element={<ProtectedRoute><PowerBIPage /></ProtectedRoute>} />
                <Route path="/instalar" element={<ProtectedRoute><InstallPage /></ProtectedRoute>} />
                <Route path="/metas" element={<ProtectedRoute><MetasPage /></ProtectedRoute>} />
                <Route path="/esg" element={<ProtectedRoute><ESGPage /></ProtectedRoute>} />
                <Route path="/fardamento" element={<ProtectedRoute><FardamentoPage /></ProtectedRoute>} />
                <Route path="/inclusao" element={<ProtectedRoute><InclusaoPage /></ProtectedRoute>} />
                <Route path="/mec-gestao-presente" element={<ProtectedRoute><MecGestaoPresentePage /></ProtectedRoute>} />
                <Route path="/fundeb" element={<ProtectedRoute><FundebPage /></ProtectedRoute>} />
                <Route path="/recursos-federais" element={<ProtectedRoute><RecursosFederaisPage /></ProtectedRoute>} />
                <Route path="/aptidao-federal" element={<ProtectedRoute><AptidaoFederalPage /></ProtectedRoute>} />
                <Route path="/exportacoes-federais" element={<ProtectedRoute><ExportacoesFederaisPage /></ProtectedRoute>} />
                <Route path="/curriculo-computacao" element={<ProtectedRoute><CurriculoComputacaoPage /></ProtectedRoute>} />
                <Route path="/api-monitor" element={<ProtectedRoute><ApiMonitorPage /></ProtectedRoute>} />
                <Route path="/eca-digital" element={<ProtectedRoute><EcaDigitalPage /></ProtectedRoute>} />
                <Route path="/potencial-investimentos" element={<ProtectedRoute><InvestmentPotentialPage /></ProtectedRoute>} />
                <Route path="/saude-mental" element={<ProtectedRoute><SaudeMentalPage /></ProtectedRoute>} />
                <Route path="/central-ensino" element={<ProtectedRoute><CentralEnsinoPage /></ProtectedRoute>} />
                <Route path="/indicadores-inep" element={<ProtectedRoute><IndicadoresPage /></ProtectedRoute>} />
                <Route path="/indicadores-externos" element={<ProtectedRoute><IndicadoresPage /></ProtectedRoute>} />
                <Route path="/indicadores" element={<ProtectedRoute><IndicadoresPage /></ProtectedRoute>} />
                <Route path="/avaliacoes" element={<ProtectedRoute><AvaliacoesPage /></ProtectedRoute>} />
                <Route path="/contratos" element={<ProtectedRoute><ContratosPage /></ProtectedRoute>} />
                <Route path="/patrimonio" element={<ProtectedRoute><PatrimonioPage /></ProtectedRoute>} />
                <Route path="/conselhos" element={<ProtectedRoute><ConselhosPage /></ProtectedRoute>} />
                <Route path="/lgpd-compliance" element={<ProtectedRoute><LgpdCompliancePage /></ProtectedRoute>} />
                <Route path="/manual-desenvolvedor" element={<ProtectedRoute><ManualDesenvolvedorPage /></ProtectedRoute>} />
                <Route path="/manual-usuario" element={<ProtectedRoute><ManualUsuarioPage /></ProtectedRoute>} />
                <Route path="/admin-dev" element={<ProtectedRoute><AdminDevPage /></ProtectedRoute>} />
                <Route path="/dev/govbr-playground" element={<ProtectedRoute><GovBrPlaygroundPage /></ProtectedRoute>} />
                <Route path="/parceiro/dashboard" element={<ProtectedRoute><ParceiroDashboardPage /></ProtectedRoute>} />
                <Route path="/estagio-probatorio" element={<ProtectedRoute><ProbationPage /></ProtectedRoute>} />
                <Route path="/vistorias" element={<ProtectedRoute><VistoriasPage /></ProtectedRoute>} />
                <Route path="/transporte-rural" element={<ProtectedRoute><TransporteRuralPage /></ProtectedRoute>} />
                <Route path="/ieg-m" element={<ProtectedRoute><IegmPage /></ProtectedRoute>} />
                <Route path="/audiencia-publica" element={<ProtectedRoute><AudienciasPage /></ProtectedRoute>} />
                <Route path="/pme-pne" element={<ProtectedRoute><PmePnePage /></ProtectedRoute>} />
                <Route path="/admin/storage-audit" element={<ProtectedRoute><StorageAuditPage /></ProtectedRoute>} />
                <Route path="/driver" element={<ProtectedRoute><DriverDashboard /></ProtectedRoute>} />
                <Route path="/malha-fina-preventiva" element={<ProtectedRoute><MalhaFinaPreventivaPage /></ProtectedRoute>} />
                <Route path="/alta-gestao" element={<ProtectedRoute><AltaGestaoPage /></ProtectedRoute>} />
                <Route path="/console-matriz" element={<ProtectedRoute><ConsoleMatrizPage /></ProtectedRoute>} />
                <Route path="/estudante/passaporte-competencias" element={<ProtectedRoute><SoftSkillsPassportPage /></ProtectedRoute>} />
                <Route path="/ensino-digital/trilhas" element={<ProtectedRoute><SkillsTrailsPage /></ProtectedRoute>} />
                <Route path="/ensino-digital/trilhas/gestao" element={<ProtectedRoute><SkillsTrailsPage /></ProtectedRoute>} />
                <Route path="/super-admin" element={<ProtectedRoute><SuperAdminPage /></ProtectedRoute>} />
                <Route path="/super-admin/*" element={<ProtectedRoute><SuperAdminPage /></ProtectedRoute>} />
                <Route path="/professor" element={<ProfessorRoute />}>
                  <Route index element={<Navigate to="/professor/chamada" replace />} />
                  <Route path="chamada" element={<ProfessorChamada />} />
                  <Route path="turmas" element={<ProfessorTurmas />} />
                  <Route path="turmas/:classId" element={<ProfessorTurmaDetalhe />} />
                  <Route path="aluno/:studentId" element={<ProfessorAluno />} />
                  <Route path="conquistas" element={<ProfessorConquistas />} />
                  <Route path="boletim" element={<ProfessorBoletim />} />
                  <Route path="perfil" element={<ProfessorPerfil />} />
                  <Route path="ponto" element={<ProfessorPontoPage />} />
                </Route>
                <Route path="/responsavel" element={<ResponsavelRoute />}>
                  <Route index element={<ResponsavelHome />} />
                  <Route path="filhos" element={<Navigate to="/responsavel" replace />} />
                  <Route path="notas" element={<ResponsavelNotas />} />
                  <Route path="boletim" element={<ResponsavelNotas />} />
                  <Route path="frequencia" element={<ResponsavelFrequencia />} />
                  <Route path="comunicados" element={<ResponsavelComunicados />} />
                  <Route path="cardapio" element={<Navigate to="/cardapio" replace />} />
                  <Route path="transporte" element={<Navigate to="/transporte" replace />} />
                  <Route path="trilhas" element={<Navigate to="/ensino-digital/trilhas" replace />} />
                  <Route path="perfil" element={<ResponsavelPerfil />} />
                </Route>
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </AuthProvider>
        </BrowserRouter>
      </ErrorBoundary>
    </TooltipProvider>
  </PersistQueryClientProvider>
);

export default App;
