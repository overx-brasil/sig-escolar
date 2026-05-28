# 🕵️‍♂️ Relatório Forense de Performance - SIGEscolar V2.0

> **Arquivos verificados:** 604

## 🚨 1. Componentes Gigantes (> 400 linhas)
Arquivos muito grandes são difíceis de manter e atrasam o "First Contentful Paint" se não usarem *Code Splitting* (`React.lazy`).

| Arquivo | Linhas | Ação Recomendada |
|---------|--------|------------------|
| `src\integrations\supabase\types.ts` | 9285 | Extrair sub-componentes / Lazy Load |
| `src\integrations\supabase\types.backup.ts` | 9234 | Extrair sub-componentes / Lazy Load |
| `src\pages\gov\AltaGestaoPage.tsx` | 1032 | Extrair sub-componentes / Lazy Load |
| `src\pages\CurriculoComputacaoPage.tsx` | 874 | Extrair sub-componentes / Lazy Load |
| `src\pages\PreEnrollmentPage.tsx` | 746 | Extrair sub-componentes / Lazy Load |
| `src\lib\pdfTemplates.ts` | 743 | Extrair sub-componentes / Lazy Load |
| `src\components\dashboard\SecretariaDashboardV2.tsx` | 709 | Extrair sub-componentes / Lazy Load |
| `src\config\sidebarMenus.ts` | 675 | Extrair sub-componentes / Lazy Load |
| `src\components\saude-mental\MentalHealthLegislationTab.tsx` | 664 | Extrair sub-componentes / Lazy Load |
| `src\components\transport\SeatMap.tsx` | 664 | Extrair sub-componentes / Lazy Load |
| `src\pages\PreEnrollmentAdminPage.tsx` | 660 | Extrair sub-componentes / Lazy Load |
| `src\pages\BuscaAtivaPage.tsx` | 657 | Extrair sub-componentes / Lazy Load |
| `src\services\gov\fndeService.ts` | 647 | Extrair sub-componentes / Lazy Load |
| `src\components\ui\sidebar.tsx` | 638 | Extrair sub-componentes / Lazy Load |
| `src\lib\pdfReportGenerator.ts` | 629 | Extrair sub-componentes / Lazy Load |
| `src\pages\ESGPage.tsx` | 615 | Extrair sub-componentes / Lazy Load |
| `src\pages\MecGestaoPresentePage.tsx` | 601 | Extrair sub-componentes / Lazy Load |
| `src\services\ai\perigonService.ts` | 583 | Extrair sub-componentes / Lazy Load |
| `src\pages\PowerBIPage.tsx` | 580 | Extrair sub-componentes / Lazy Load |
| `src\components\financeiro\FinancialExpensesTab.tsx` | 573 | Extrair sub-componentes / Lazy Load |
| `src\components\merenda\OutsourcedKitchenTab.tsx` | 573 | Extrair sub-componentes / Lazy Load |
| `src\components\inclusao\InclusionProfileTab.tsx` | 570 | Extrair sub-componentes / Lazy Load |
| `src\components\inclusao\PEITab.tsx` | 562 | Extrair sub-componentes / Lazy Load |
| `src\services\govbr\govBrAssinaturaService.ts` | 557 | Extrair sub-componentes / Lazy Load |
| `src\pages\IndicadoresPage.tsx` | 551 | Extrair sub-componentes / Lazy Load |
| `src\schemas\__tests__\schemas.test.ts` | 535 | Extrair sub-componentes / Lazy Load |
| `src\components\inclusao\InclusionReportsTab.tsx` | 531 | Extrair sub-componentes / Lazy Load |
| `src\lib\investmentCalculations.ts` | 528 | Extrair sub-componentes / Lazy Load |
| `src\components\alunos\StudentFormDialog.tsx` | 521 | Extrair sub-componentes / Lazy Load |
| `src\components\dashboard\PaisDashboard.tsx` | 519 | Extrair sub-componentes / Lazy Load |
| `src\components\financeiro\FinancialDashboardTab.tsx` | 516 | Extrair sub-componentes / Lazy Load |
| `src\components\esg\ODSProjectMarketplace.tsx` | 513 | Extrair sub-componentes / Lazy Load |
| `src\pages\PlanejamentoPage.tsx` | 510 | Extrair sub-componentes / Lazy Load |
| `src\components\api-monitor\MecStatusDrilldown.tsx` | 509 | Extrair sub-componentes / Lazy Load |
| `src\components\dashboard\ProfessorDashboard.tsx` | 508 | Extrair sub-componentes / Lazy Load |
| `src\pages\TeachersPage.tsx` | 495 | Extrair sub-componentes / Lazy Load |
| `src\components\layout\AppSidebar.tsx` | 492 | Extrair sub-componentes / Lazy Load |
| `src\components\merenda\RecipesTab.tsx` | 485 | Extrair sub-componentes / Lazy Load |
| `src\pages\TransportePage.tsx` | 483 | Extrair sub-componentes / Lazy Load |
| `src\components\notas\GradesEntryTab.tsx` | 477 | Extrair sub-componentes / Lazy Load |
| `src\services\gov\quipNetworkService.ts` | 477 | Extrair sub-componentes / Lazy Load |
| `src\components\merenda\NutritionDashboardTab.tsx` | 469 | Extrair sub-componentes / Lazy Load |
| `src\components\fardamento\UniformReports.tsx` | 467 | Extrair sub-componentes / Lazy Load |
| `src\config\manualDesenvolvedorContent.ts` | 463 | Extrair sub-componentes / Lazy Load |
| `src\modules\mrv\MRVProtocol.ts` | 463 | Extrair sub-componentes / Lazy Load |
| `src\components\matriculas\LotteryReassignmentMap.tsx` | 456 | Extrair sub-componentes / Lazy Load |
| `src\components\inclusao\InclusionMetricsTab.tsx` | 453 | Extrair sub-componentes / Lazy Load |
| `src\components\transport\RouteMonitoringTab.tsx` | 448 | Extrair sub-componentes / Lazy Load |
| `src\components\esg\ESGDashboardTab.tsx` | 439 | Extrair sub-componentes / Lazy Load |
| `src\components\api-monitor\GovApisTab.tsx` | 437 | Extrair sub-componentes / Lazy Load |
| `src\components\busca-ativa\ActiveSearchCasesTab.tsx` | 436 | Extrair sub-componentes / Lazy Load |
| `src\modules\esg-certification\ESGRegulation.ts` | 433 | Extrair sub-componentes / Lazy Load |
| `src\pages\ClassesPage.tsx` | 431 | Extrair sub-componentes / Lazy Load |
| `src\components\merenda\MerendaPNAETab.tsx` | 425 | Extrair sub-componentes / Lazy Load |
| `src\services\gov\OfficialDocTemplateService.ts` | 424 | Extrair sub-componentes / Lazy Load |
| `src\components\configuracoes\EducacensoTab.tsx` | 423 | Extrair sub-componentes / Lazy Load |
| `src\components\curriculo\CurriculoImplementacaoTab.tsx` | 423 | Extrair sub-componentes / Lazy Load |
| `src\pages\MyProfilePage.tsx` | 421 | Extrair sub-componentes / Lazy Load |
| `src\pages\AptidaoFederalPage.tsx` | 418 | Extrair sub-componentes / Lazy Load |
| `src\pages\AttendancePage.tsx` | 415 | Extrair sub-componentes / Lazy Load |
| `src\pages\SuperAdminPage.tsx` | 403 | Extrair sub-componentes / Lazy Load |
| `src\pages\UserManagementPage.tsx` | 401 | Extrair sub-componentes / Lazy Load |

## ⚠️ 2. Possível Falta de Memoização em Componentes Pesados
Arquivos com mais de 150 linhas sem nenhum `useMemo`, `useCallback` ou `React.memo` podem sofrer de "Re-renderizações excessivas".

- `src\App.tsx`
- `src\components\AccessibilityBar.tsx`
- `src\components\admin-dev\CreditManagement.tsx`
- `src\components\admin-dev\GodModePanel.tsx`
- `src\components\admin-dev\ProductionChecklist.tsx`
- `src\components\admin-dev\ProductionSeedModal.tsx`
- `src\components\admin-dev\SystemMetrics.tsx`
- `src\components\admin-dev\TechnicalConstitution.tsx`
- `src\components\ai-agent\AIAgentChat.tsx`
- `src\components\ai-agent\StrategicCommandCenter.tsx`
- `src\components\alunos\FaceEnrollmentDialog.tsx`
- `src\components\alunos\StudentCardDialog.tsx`
- `src\components\alunos\StudentFormDialog.tsx`
- `src\components\alunos\StudentListSection.tsx`
- `src\components\api-monitor\ApiComplianceTab.tsx`
- `src\components\api-monitor\ApiFunctionsTab.tsx`
- `src\components\api-monitor\ApiOverviewTab.tsx`
- `src\components\api-monitor\GovApisTab.tsx`
- `src\components\audiencias\HearingFormDialog.tsx`
- `src\components\audit\AuditLogTable.tsx`
- `src\components\aulas-remotas\LessonCatalogTab.tsx`
- `src\components\aulas-remotas\LessonPlayerView.tsx`
- `src\components\aulas-remotas\LessonTeacherDashboardTab.tsx`
- `src\components\avaliacoes\AssessmentResultsTab.tsx`
- `src\components\avaliacoes\AssessmentsTab.tsx`
- `src\components\avaliacoes\NpsPublicForm.tsx`
- `src\components\avaliacoes\NpsResultsDashboard.tsx`
- `src\components\avaliacoes\NpsSurveyFormDialog.tsx`
- `src\components\avaliacoes\NpsSurveysTab.tsx`
- `src\components\avaliacoes\QuestionBankTab.tsx`
- `src\components\biblioteca\BookCollectionTab.tsx`
- `src\components\biblioteca\BookLoansTab.tsx`
- `src\components\biblioteca\LibraryDashboardTab.tsx`
- `src\components\biblioteca\LibraryReadingReportTab.tsx`
- `src\components\biblioteca\LibraryReservationsTab.tsx`
- `src\components\busca-ativa\ActiveSearchCasesTab.tsx`
- `src\components\busca-ativa\ActiveSearchDashboardTab.tsx`
- `src\components\cardapio\AcceptabilityTab.tsx`
- `src\components\cardapio\MenuPlanningTab.tsx`
- `src\components\central-ensino\ComplianceDashboard.tsx`
- `src\components\central-ensino\LearningGuidesTab.tsx`
- `src\components\compliance\ComplianceAnalytics.tsx`
- `src\components\compliance\DataExchangeHub.tsx`
- `src\components\compliance\IntegrationStatusHub.tsx`
- `src\components\comunicados\CommunicationAnalyticsTab.tsx`
- `src\components\comunicados\CommunicationFormDialog.tsx`
- `src\components\comunicados\CommunicationListTab.tsx`
- `src\components\configuracoes\EducacensoTab.tsx`
- `src\components\configuracoes\EvaluationConfigTab.tsx`
- `src\components\configuracoes\InstitutionConfigTab.tsx`
- `src\components\configuracoes\SpotIntegrationCard.tsx`
- `src\components\configuracoes\SpotUserMappingSection.tsx`
- `src\components\configuracoes\UserPermissionsTab.tsx`
- `src\components\conselhos\CouncilDocumentsTab.tsx`
- `src\components\contratos\BiddingProcessesTab.tsx`
- `src\components\contratos\BiddingTimelineSheet.tsx`
- `src\components\contratos\ContractAlertsTab.tsx`
- `src\components\contratos\ContractComplianceTab.tsx`
- `src\components\contratos\ContractDetailSheet.tsx`
- `src\components\contratos\ContractsDashboardTab.tsx`
- `src\components\contratos\ContractsListTab.tsx`
- `src\components\dashboard\BibliotecarioDashboard.tsx`
- `src\components\dashboard\CoordenadorPedagogicoDashboard.tsx`
- `src\components\dashboard\DiretorDashboard.tsx`
- `src\components\dashboard\DropoutRiskCard.tsx`
- `src\components\dashboard\ExternalIndicatorsPanel.tsx`
- `src\components\dashboard\MonitorDashboard.tsx`
- `src\components\dashboard\NutricionistaDashboard.tsx`
- `src\components\dashboard\PaisDashboard.tsx`
- `src\components\dashboard\ProfessorDashboard.tsx`
- `src\components\dashboard\SecretariaDashboard.tsx`
- `src\components\dashboard\SecretarioEscolarDashboard.tsx`
- `src\components\data\CsvStagingMonitor.tsx`
- `src\components\eca-digital\EcaAgeVerificationLog.tsx`
- `src\components\eca-digital\EcaPurposeMonitor.tsx`
- `src\components\eca-digital\EcaRiskClassification.tsx`
- `src\components\eca-digital\FlorenceAnalysis.tsx`
- `src\components\escolas\SchoolFormDialog.tsx`
- `src\components\escolas\SchoolListSection.tsx`
- `src\components\esg\ESGActionsTab.tsx`
- `src\components\esg\ESGCertificationTab.tsx`
- `src\components\esg\ESGDashboardTab.tsx`
- `src\components\esg\ESGSimulator.tsx`
- `src\components\esg\GHGInventory.tsx`
- `src\components\esg\ODSAlignment.tsx`
- `src\components\esg\ODSProjectMarketplace.tsx`
- `src\components\fardamento\UniformCatalog.tsx`
- `src\components\fardamento\UniformDashboard.tsx`
- `src\components\fardamento\UniformDistribution.tsx`
- `src\components\fardamento\UniformExchanges.tsx`
- `src\components\fardamento\UniformReports.tsx`
- `src\components\fardamento\UniformStock.tsx`
- `src\components\fardamento\UniformStudentHistory.tsx`
- `src\components\frequencia\AttendanceEntryTab.tsx`
- `src\components\frequencia\AttendanceReportTab.tsx`
- `src\components\gov\BbGestaoAgilExportButton.tsx`
- `src\components\gov\CBPEStatusCard.tsx`
- `src\components\gov\FNDEDashboard.tsx`
- `src\components\gov\SecurityAuditWidget.tsx`
- `src\components\govbr\GovBrSignatureButton.tsx`
- `src\components\inclusao\AEETab.tsx`
- `src\components\inclusao\AIReportGenerator.tsx`
- `src\components\inclusao\InclusionProfileTab.tsx`
- `src\components\inclusao\InclusionReportsTab.tsx`
- `src\components\inclusao\PAEETab.tsx`
- `src\components\indicadores\EligibilityPanel.tsx`
- `src\components\indicadores\IdebGoalsTab.tsx`
- `src\components\investment\PddeSection.tsx`
- `src\components\landing-editor\LandingPageEditor.tsx`
- `src\components\landing-editor\SectionEditor.tsx`
- `src\components\layout\AppHeader.tsx`
- `src\components\lgpd\LgpdActivitiesTab.tsx`
- `src\components\lgpd\LgpdComplianceDashboard.tsx`
- `src\components\lgpd\LgpdDataMappingTab.tsx`
- `src\components\lgpd\LgpdIncidentsTab.tsx`
- `src\components\lgpd\SpotLgpdLogsTab.tsx`
- `src\components\mapas\SchoolResourcesMap.tsx`
- `src\components\matriculas\BatchReEnrollmentTab.tsx`
- `src\components\matriculas\DependencyExemptionTab.tsx`
- `src\components\matriculas\EnrollmentsListTab.tsx`
- `src\components\matriculas\EnrollmentVacanciesTab.tsx`
- `src\components\matriculas\LotteryConfigTab.tsx`
- `src\components\matriculas\LotteryDashboardTab.tsx`
- `src\components\matriculas\LotteryEntriesTab.tsx`
- `src\components\matriculas\LotteryExecutionTab.tsx`
- `src\components\matriculas\NewEnrollmentTab.tsx`
- `src\components\matriculas\TransferTab.tsx`
- `src\components\merenda\FndePassivoRecoverPanel.tsx`
- `src\components\merenda\InventoryTab.tsx`
- `src\components\merenda\MerendaPNAETab.tsx`
- `src\components\merenda\NutritionDashboardTab.tsx`
- `src\components\merenda\OutsourcedKitchenTab.tsx`
- `src\components\merenda\RecipesTab.tsx`
- `src\components\merenda\StockAlertsPanel.tsx`
- `src\components\notas\GradesEntryTab.tsx`
- `src\components\patrimonio\AssetDisposalTab.tsx`
- `src\components\patrimonio\AssetMaintenanceTab.tsx`
- `src\components\patrimonio\AssetTransfersTab.tsx`
- `src\components\professores\ProbationEvaluationForm.tsx`
- `src\components\professores\TeacherDashboardTab.tsx`
- `src\components\professores\TeachersBySchoolTab.tsx`
- `src\components\quip\QuantumRouteSimulator.tsx`
- `src\components\recursos-federais\ReportsSection.tsx`
- `src\components\recursos-federais\VaarActionPanel.tsx`
- `src\components\recursos-federais\VaarSection.tsx`
- `src\components\relatorios\QualityIndexReport.tsx`
- `src\components\relatorios\SchoolComparisonSection.tsx`
- `src\components\saude-mental\MentalHealthDashboardTab.tsx`
- `src\components\saude-mental\MentalHealthLegislationTab.tsx`
- `src\components\saude-mental\MentalHealthReferralsTab.tsx`
- `src\components\saude-mental\MentalHealthScreeningTab.tsx`
- `src\components\spot\SpotHubSelector.tsx`
- `src\components\student\SkillStepPlayer.tsx`
- `src\components\transport\QuantumBoardingHub.tsx`
- `src\components\transport\RouteOptimizationTab.tsx`
- `src\components\transport\StudentsTab.tsx`
- `src\components\transport\TripsTab.tsx`
- `src\components\transport\VehiclesTab.tsx`
- `src\components\turmas\ClassFormDialog.tsx`
- `src\components\ui\context-menu.tsx`
- `src\components\ui\dropdown-menu.tsx`
- `src\components\ui\menubar.tsx`
- `src\components\usuarios\GlobalLoginLogs.tsx`
- `src\components\usuarios\RolePermissionsManager.tsx`
- `src\components\usuarios\UserFormDialog.tsx`
- `src\components\usuarios\UserListTab.tsx`
- `src\components\vistorias\FacilityCheckDialog.tsx`
- `src\contexts\__tests__\AuthContext.test.tsx`
- `src\experimental\quip\components\QuantumRouteSimulator.tsx`
- `src\hooks\__tests__\useSignedPhotoUrl.test.tsx`
- `src\hooks\__tests__\useTheme.test.tsx`
- `src\pages\admin\StorageAuditPage.tsx`
- `src\pages\AptidaoFederalPage.tsx`
- `src\pages\AttendancePage.tsx`
- `src\pages\AuditPage.tsx`
- `src\pages\CalendarioPage.tsx`
- `src\pages\CardapioPage.tsx`
- `src\pages\ClassesPage.tsx`
- `src\pages\ConfiguracoesPage.tsx`
- `src\pages\DocumentosPage.tsx`
- `src\pages\driver\DriverDashboard.tsx`
- `src\pages\EnrollmentsPage.tsx`
- `src\pages\ExportacoesFederaisPage.tsx`
- `src\pages\gov\ConsoleMatrizPage.tsx`
- `src\pages\gov\MalhaFinaPreventivaPage.tsx`
- `src\pages\IegmPage.tsx`
- `src\pages\InstallPage.tsx`
- `src\pages\LgpdCompliancePage.tsx`
- `src\pages\Login.tsx`
- `src\pages\ManualUsuarioPage.tsx`
- `src\pages\MecGestaoPresentePage.tsx`
- `src\pages\MerendaPage.tsx`
- `src\pages\MetasPage.tsx`
- `src\pages\NotificacoesPage.tsx`
- `src\pages\ParceiroDashboardPage.tsx`
- `src\pages\PmePnePage.tsx`
- `src\pages\PreEnrollmentAdminPage.tsx`
- `src\pages\PreEnrollmentPage.tsx`
- `src\pages\ProbationPage.tsx`
- `src\pages\professor\ProfessorAluno.tsx`
- `src\pages\professor\ProfessorBoletim.tsx`
- `src\pages\professor\ProfessorChamada.tsx`
- `src\pages\professor\ProfessorConquistas.tsx`
- `src\pages\professor\ProfessorTurmas.tsx`
- `src\pages\RemoteLessonsPage.tsx`
- `src\pages\ReportsPage.tsx`
- `src\pages\responsavel\ResponsavelHome.tsx`
- `src\pages\responsavel\ResponsavelNotas.tsx`
- `src\pages\SchoolsPage.tsx`
- `src\pages\SimuladorRecursosPage.tsx`
- `src\pages\SpotHubPage.tsx`
- `src\pages\student\SoftSkillsPassportPage.tsx`
- `src\pages\StudentsPage.tsx`
- `src\pages\SuperAdminPage.tsx`
- `src\pages\TeachersPage.tsx`
- `src\pages\TransparenciaPage.tsx`
- `src\pages\TransparencyDashboard.tsx`
- `src\pages\TransportePnatePage.tsx`
- `src\pages\TransporteRuralPage.tsx`
- `src\pages\UserManagementPage.tsx`
- `src\pages\ValidarSeloPage.tsx`
- `src\pages\VistoriasPage.tsx`

## 📦 3. Importações Pesadas
- `src\components\ai-agent\StrategicCommandCenter.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\components\busca-ativa\ActiveSearchCasesTab.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\components\cardapio\AcceptabilityTab.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\components\cardapio\MenuPlanningTab.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\components\compliance\IntegrationStatusHub.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\components\comunicados\CommunicationAnalyticsTab.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\components\comunicados\CommunicationListTab.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\components\financeiro\FinancialComplianceTab.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\components\financeiro\FinancialDashboardTab.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\components\financeiro\FinancialExpensesTab.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\components\inclusao\InclusionMetricsTab.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\components\inclusao\InclusionProfileTab.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\components\layout\AppHeader.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\components\matriculas\LotteryConfigTab.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\components\merenda\NutritionDashboardTab.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\components\merenda\RecipesTab.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\components\notas\GradesEntryTab.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\components\planejamento\PlanDashboardTab.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\components\planejamento\PlanListTab.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\components\saude-mental\MentalHealthLegislationTab.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\components\spot\SpotHubSelector.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\components\usuarios\RolePermissionsManager.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\pages\AttendancePage.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\pages\BibliotecaPage.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\pages\BuscaAtivaPage.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\pages\CardapioPage.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\pages\DocumentosPage.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\pages\FundebPage.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\pages\InclusaoPage.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\pages\IndicadoresPage.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\pages\InvestmentPotentialPage.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\pages\LgpdCompliancePage.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\pages\Login.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\pages\NotificacoesPage.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\pages\PowerBIPage.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\pages\PreEnrollmentAdminPage.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\pages\professor\ProfessorConquistas.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\pages\RemoteLessonsPage.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\pages\ReportsPage.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\pages\SaudeMentalPage.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\pages\SuperAdminPage.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\pages\TransparenciaPage.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
- `src\pages\TransparencyDashboard.tsx`: Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).
