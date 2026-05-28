import { memo, useMemo, useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, FileText, Eye, Pencil, Copy, Bookmark, ChevronLeft, ChevronRight, GraduationCap, CheckCircle, Circle } from "lucide-react";
import { format } from "date-fns";

// --- Tipagem ---

interface PlanSubject {
  name: string;
}

interface PlanClass {
  name: string;
  grade?: string;
}

interface TeachingPlan {
  id: string;
  title: string;
  plan_date: string;
  status: "Rascunho" | "Aprovado" | string;
  subjects?: PlanSubject | null;
  classes?: PlanClass | null;
  bncc_skills?: string[];
  cieb_skill_codes?: string[];
  bncc_computing_aligned?: boolean;
}

interface PlanListTabProps {
  plans: TeachingPlan[];
  filteredPlans: TeachingPlan[];
  subjects: { id: string; name: string }[];
  search: string;
  setSearch: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  subjectFilter: string;
  setSubjectFilter: (v: string) => void;
  canManage: boolean;
  onNewPlan: () => void;
  onViewPlan: (plan: TeachingPlan) => void;
  onEditPlan: (plan: TeachingPlan) => void;
  onDuplicate: (plan: TeachingPlan) => void;
  onApprove: (id: string) => void;
}

// --- Utilitários ---

const formatDateCache = new Map<string, string>();

function formatPlanDate(dateStr: string): string {
  if (formatDateCache.has(dateStr)) return formatDateCache.get(dateStr)!;
  const formatted = format(new Date(dateStr), "dd/MM/yyyy");
  formatDateCache.set(dateStr, formatted);
  return formatted;
}

function planRowPropsAreEqual(prev: PlanRowProps, next: PlanRowProps): boolean {
  return (
    prev.plan.id === next.plan.id &&
    prev.canManage === next.canManage &&
    prev.plan.status === next.plan.status &&
    prev.plan.title === next.plan.title &&
    prev.plan.plan_date === next.plan.plan_date &&
    prev.plan.bncc_computing_aligned === next.plan.bncc_computing_aligned &&
    prev.plan.bncc_skills?.length === next.plan.bncc_skills?.length &&
    prev.plan.cieb_skill_codes?.length === next.plan.cieb_skill_codes?.length
  );
}

// --- Subcomponente memoizado ---

interface PlanRowProps {
  plan: TeachingPlan;
  canManage: boolean;
  onView: (plan: TeachingPlan) => void;
  onEdit: (plan: TeachingPlan) => void;
  onDuplicate: (plan: TeachingPlan) => void;
  onApprove: (id: string) => void;
}

const PlanRow = memo(function PlanRow({
  plan,
  canManage,
  onView,
  onEdit,
  onDuplicate,
  onApprove,
}: PlanRowProps) {
  const bnccSkills = plan.bncc_skills || [];
  const ciebCodes = plan.cieb_skill_codes || [];
  const formattedDate = formatPlanDate(plan.plan_date);

  return (
    <TableRow className="hover:bg-slate-50/50 transition-colors border-slate-100">
      <TableCell className="py-3.5">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-500 shrink-0">
            <Bookmark className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-900 truncate max-w-[200px]">
              {plan.title}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              {plan.subjects?.name || "Disciplina não definida"}
            </p>
          </div>
        </div>
      </TableCell>
      <TableCell className="py-3.5">
        <p className="text-sm text-slate-600">{plan.classes?.name || "Geral"}</p>
        {plan.classes?.grade && (
          <p className="text-xs text-slate-400 mt-0.5">{plan.classes.grade}</p>
        )}
      </TableCell>
      <TableCell className="py-3.5">
        <div className="flex flex-wrap gap-1 max-w-[140px]">
          {bnccSkills.slice(0, 2).map((s) => (
            <span key={s} className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-xs">
              {s}
            </span>
          ))}
          {bnccSkills.length > 2 && (
            <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-slate-500 text-xs">
              +{bnccSkills.length - 2}
            </span>
          )}
          {bnccSkills.length === 0 && <span className="text-xs text-slate-300">—</span>}
        </div>
      </TableCell>
      <TableCell className="py-3.5">
        {plan.bncc_computing_aligned ? (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-normal">
            Alinhado
          </span>
        ) : ciebCodes.length > 0 ? (
          <span className="text-xs text-slate-500">{ciebCodes.length} skills</span>
        ) : (
          <span className="text-xs text-slate-300">—</span>
        )}
      </TableCell>
      <TableCell className="py-3.5">
        <span className="text-sm text-slate-500">{formattedDate}</span>
      </TableCell>
      <TableCell className="py-3.5">
        {plan.status === "Aprovado" ? (
          <span className="inline-flex items-center gap-1.5 text-sm text-emerald-600">
            <CheckCircle className="h-4 w-4" />
            Aprovado
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-sm text-amber-600">
            <Circle className="h-4 w-4" />
            Rascunho
          </span>
        )}
      </TableCell>
      <TableCell className="py-3.5 text-right">
        <div className="flex gap-0.5 justify-end">
          <Button variant="ghost" size="icon" onClick={() => onView(plan)} className="h-7 w-7 text-slate-400 hover:text-indigo-600">
            <Eye className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onDuplicate(plan)} className="h-7 w-7 text-slate-400 hover:text-indigo-600">
            <Copy className="h-3.5 w-3.5" />
          </Button>
          {canManage && (
            <Button variant="ghost" size="icon" onClick={() => onEdit(plan)} className="h-7 w-7 text-slate-400 hover:text-indigo-600">
              <Pencil className="h-3.5 w-3.5" />
            </Button>
          )}
          {canManage && plan.status === "Rascunho" && (
            <Button onClick={() => onApprove(plan.id)} size="sm" className="h-7 bg-indigo-600 hover:bg-indigo-700 text-white text-xs px-3">
              Aprovar
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}, planRowPropsAreEqual);

// --- Paginação ---

const PLANS_PER_PAGE = 15;

function PaginationControls({
  currentPage,
  totalPages,
  totalItems,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  const start = currentPage * PLANS_PER_PAGE + 1;
  const end = Math.min((currentPage + 1) * PLANS_PER_PAGE, totalItems);

  const pages = useMemo(() => {
    if (totalPages <= 5) return Array.from({ length: totalPages }, (_, i) => i);
    if (currentPage <= 2) return [0, 1, 2, 3, 4];
    if (currentPage >= totalPages - 3) return [totalPages - 5, totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1];
    return [currentPage - 2, currentPage - 1, currentPage, currentPage + 1, currentPage + 2];
  }, [currentPage, totalPages]);

  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
      <span className="text-sm text-slate-500">
        {start}–{end} de {totalItems}
      </span>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon" disabled={currentPage === 0} onClick={() => onPageChange(currentPage - 1)} className="h-7 w-7 text-slate-400 disabled:opacity-30">
          <ChevronLeft className="h-3.5 w-3.5" />
        </Button>
        {pages.map((page) => (
          <Button key={page} variant={page === currentPage ? "default" : "ghost"} size="sm" onClick={() => onPageChange(page)}
            className={cn("h-7 min-w-[28px] px-2 text-xs", page === currentPage ? "bg-indigo-600 text-white hover:bg-indigo-700" : "text-slate-500 hover:text-slate-700")}>
            {page + 1}
          </Button>
        ))}
        <Button variant="ghost" size="icon" disabled={currentPage === totalPages - 1} onClick={() => onPageChange(currentPage + 1)} className="h-7 w-7 text-slate-400 disabled:opacity-30">
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

// --- Componente principal ---

export default function PlanListTab({
  filteredPlans,
  subjects,
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  subjectFilter,
  setSubjectFilter,
  canManage,
  onNewPlan,
  onViewPlan,
  onEditPlan,
  onDuplicate,
  onApprove,
}: PlanListTabProps) {
  const [currentPage, setCurrentPage] = useState(0);

  const { paginatedPlans, totalPages } = useMemo(() => {
    const total = Math.ceil(filteredPlans.length / PLANS_PER_PAGE);
    const start = currentPage * PLANS_PER_PAGE;
    const page = filteredPlans.slice(start, start + PLANS_PER_PAGE);
    return { paginatedPlans: page, totalPages: Math.max(total, 1) };
  }, [filteredPlans, currentPage]);

  const handleStatusFilter = useCallback((v: string) => { setStatusFilter(v); setCurrentPage(0); }, [setStatusFilter]);
  const handleSubjectFilter = useCallback((v: string) => { setSubjectFilter(v); setCurrentPage(0); }, [setSubjectFilter]);

  const approvedCount = useMemo(() => filteredPlans.filter(p => p.status === "Aprovado").length, [filteredPlans]);
  const bnccCount = useMemo(() => filteredPlans.filter(p => (p.bncc_skills?.length ?? 0) > 0).length, [filteredPlans]);

  return (
    <div className="space-y-4">
      {/* Stats simples — estilo Manual */}
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2">
          <GraduationCap className="h-5 w-5 text-indigo-500" />
          <span className="text-sm text-slate-600"><strong className="text-slate-900">{filteredPlans.length}</strong> planos</span>
        </div>
        <div className="flex items-center gap-2">
          <CheckCircle className="h-5 w-5 text-emerald-500" />
          <span className="text-sm text-slate-600"><strong className="text-slate-900">{approvedCount}</strong> aprovados</span>
        </div>
        <div className="flex items-center gap-2">
          <Bookmark className="h-5 w-5 text-purple-500" />
          <span className="text-sm text-slate-600"><strong className="text-slate-900">{bnccCount}</strong> com BNCC</span>
        </div>
      </div>

      {/* Filtros — estilo Manual */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[240px] max-w-sm relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input placeholder="Buscar plano..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10 h-9 border-slate-200" />
        </div>
        <Select value={statusFilter} onValueChange={handleStatusFilter}>
          <SelectTrigger className="w-[140px] h-9 border-slate-200">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="Rascunho">Rascunho</SelectItem>
            <SelectItem value="Aprovado">Aprovado</SelectItem>
          </SelectContent>
        </Select>
        <Select value={subjectFilter} onValueChange={handleSubjectFilter}>
          <SelectTrigger className="w-[170px] h-9 border-slate-200">
            <SelectValue placeholder="Disciplina" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas</SelectItem>
            {subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Tabela — estilo Manual */}
      <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-slate-100 bg-slate-50/50">
                <TableHead className="font-medium text-slate-500 text-xs">Plano</TableHead>
                <TableHead className="font-medium text-slate-500 text-xs">Turma</TableHead>
                <TableHead className="font-medium text-slate-500 text-xs">BNCC</TableHead>
                <TableHead className="font-medium text-slate-500 text-xs">CIEB</TableHead>
                <TableHead className="font-medium text-slate-500 text-xs">Data</TableHead>
                <TableHead className="font-medium text-slate-500 text-xs">Status</TableHead>
                <TableHead className="text-right font-medium text-slate-500 text-xs">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedPlans.length > 0 ? (
                paginatedPlans.map((plan) => (
                  <PlanRow key={plan.id} plan={plan} canManage={canManage} onView={onViewPlan} onEdit={onEditPlan} onDuplicate={onDuplicate} onApprove={onApprove} />
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <FileText className="h-8 w-8 text-slate-300" />
                      <p className="text-sm text-slate-500">Nenhum plano encontrado</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <PaginationControls currentPage={currentPage} totalPages={totalPages} totalItems={filteredPlans.length} onPageChange={setCurrentPage} />
      </div>
    </div>
  );
}
