import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, Users, History, Settings, GraduationCap, ClipboardList, BookOpen, ArrowRightLeft, UserCheck, CheckCircle2, Award, ScrollText, Sparkles, ChevronRight, ShieldCheck } from "lucide-react";

import DocumentGeneratorTab from "@/components/documentos/DocumentGeneratorTab";
import DocumentBatchTab from "@/components/documentos/DocumentBatchTab";
import DocumentHistoryTab from "@/components/documentos/DocumentHistoryTab";
import { useDocumentGeneration, type DocTypeOption } from "@/hooks/useDocumentGeneration";
import { PageTransition } from "@/components/ui/page-transition";
import { GammaAIButton } from "@/components/ui/GammaAIButton";

const DOC_TYPES: DocTypeOption[] = [
  { value: "declaracao_matricula", label: "Declaração de Matrícula", icon: GraduationCap, desc: "Comprova vínculo ativo do aluno" },
  { value: "declaracao_frequencia", label: "Declaração de Frequência", icon: ClipboardList, desc: "Atesta presença regular nas aulas" },
  { value: "historico_escolar", label: "Histórico Escolar", icon: BookOpen, desc: "Rendimento completo por ano letivo" },
  { value: "boletim", label: "Boletim Escolar", icon: FileText, desc: "Notas por disciplina e bimestre" },
  { value: "transferencia", label: "Declaração de Transferência", icon: ArrowRightLeft, desc: "Liberação para outra unidade" },
  { value: "ficha_individual", label: "Ficha Individual do Aluno", icon: UserCheck, desc: "Dados completos + frequência + notas" },
  { value: "atestado_vaga", label: "Atestado de Vaga", icon: CheckCircle2, desc: "Confirma disponibilidade de vaga" },
  { value: "declaracao_conclusao", label: "Declaração de Conclusão", icon: Award, desc: "Certificação de conclusão de ciclo" },
  { value: "ata_resultado", label: "Ata de Resultado Final", icon: ScrollText, desc: "Resultado final com notas e situação" },
];

export default function DocumentosPage() {
  const [activeTab, setActiveTab] = useState("gerar");
  const doc = useDocumentGeneration(DOC_TYPES);

  return (
    <PageTransition>
      <div className="space-y-6 animate-in fade-in duration-500">
        {/* Quantum Black Header */}
        <div className="bg-slate-950 rounded-[3rem] p-10 text-white shadow-2xl relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-white/5">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-primary/5 to-transparent pointer-events-none" />

          <div className="w-24 h-24 rounded-[2.5rem] bg-white flex items-center justify-center text-primary shadow-[0_0_50px_rgba(37,99,235,0.3)] shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
            <FileText className="h-10 w-10 animate-pulse" />
          </div>

          <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
              <Badge className="bg-primary/20 text-blue-400 border-primary/20 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                Certificação & Registros
              </Badge>
              <span className="h-1 w-1 rounded-full bg-white/20" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">Blockchain Ready</span>
            </div>
            <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-white">
              Documentos <span className="italic">Escolares & Certidões</span>
            </h1>
            <p className="text-sm text-white/80 font-medium max-w-2xl leading-relaxed italic text-balance">
              Emissão, autenticação e histórico de documentos pedagógicos com rastro digital e segurança pós-quântica.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10">
            <div className="px-8 py-5 rounded-[2rem] bg-white/5 border border-white/10 backdrop-blur-xl text-center shadow-inner group-hover:border-primary/30 transition-all">
              <p className="text-[8px] font-black uppercase tracking-[0.2em] text-white/40 mb-1">Integridade Digital</p>
              <div className="flex items-center gap-2 text-emerald-400 font-black uppercase text-xs tracking-widest leading-none">
                <ShieldCheck className="h-4 w-4" /> Autenticidade OK
              </div>
            </div>
            <GammaAIButton 
              prompt="Assistente de Documento Escolar - Santa Quitéria. Ajuda na redação de matrizes de documentos, personalização de declarações e auditoria de histórico acadêmico."
              buttonText="Documento AI"
              variant="outline"
              className="text-white border-white/20 hover:bg-white/10"
            />
          </div>

          <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-white/[0.02] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="overflow-x-auto pb-2 scrollbar-hide">
            <TabsList className="h-11 p-1 bg-white/40 backdrop-blur-md border border-primary/10 rounded-xl inline-flex min-w-full sm:min-w-0">
              <TabsTrigger value="gerar" className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-4 text-xs font-bold transition-all gap-2">
                <FileText className="h-3.5 w-3.5" /> Emissão Individual
              </TabsTrigger>
              <TabsTrigger value="lote" className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-4 text-xs font-bold transition-all gap-2">
                <Users className="h-3.5 w-3.5" /> Geração em Lote
              </TabsTrigger>
              <TabsTrigger value="historico" className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-4 text-xs font-bold transition-all gap-2">
                <History className="h-3.5 w-3.5" /> Rastro Digital
              </TabsTrigger>
              <TabsTrigger value="modelos" className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-4 text-xs font-bold transition-all gap-2">
                <Settings className="h-3.5 w-3.5" /> Gestão de Modelos
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="mt-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <TabsContent value="gerar">
              <DocumentGeneratorTab
                docTypes={DOC_TYPES} docType={doc.docType} setDocType={doc.setDocType}
                search={doc.search} setSearch={doc.setSearch}
                selectedStudent={doc.selectedStudent} setSelectedStudent={doc.setSelectedStudent}
                filteredStudents={doc.filteredStudents} enrollments={doc.enrollments}
                attendanceStats={doc.attendanceStats} needsAttendance={doc.needsAttendance}
                generating={doc.generating} onGenerate={doc.generateDocument}
              />
            </TabsContent>

            <TabsContent value="lote">
              <DocumentBatchTab
                docTypes={DOC_TYPES} docType={doc.docType} setDocType={doc.setDocType}
                search={doc.search} setSearch={doc.setSearch}
                filteredStudents={doc.filteredStudents} selectedStudents={doc.selectedStudents}
                toggleBatchStudent={doc.toggleBatchStudent} selectAllFiltered={doc.selectAllFiltered}
                generating={doc.generating} onGenerateBatch={doc.generateBatch}
              />
            </TabsContent>

            <TabsContent value="historico">
              <DocumentHistoryTab generationLog={doc.generationLog} />
            </TabsContent>

            <TabsContent value="modelos">
              <div className="space-y-6">
                <div className="p-6 rounded-3xl bg-primary/5 border border-primary/10 flex flex-col md:flex-row items-center justify-between gap-6 overflow-hidden relative group">
                   <div className="absolute right-0 top-0 opacity-10 transform translate-x-1/4 -translate-y-1/4 group-hover:rotate-12 transition-transform duration-700">
                      <Sparkles className="w-48 h-48" />
                   </div>
                   <div className="space-y-1 relative z-10">
                      <h3 className="text-lg font-black text-foreground tracking-tight flex items-center gap-2">
                        <Settings className="h-5 w-5 text-primary" /> Personalização de Matrizes
                      </h3>
                      <p className="text-xs text-muted-foreground font-medium max-w-xl leading-relaxed">
                        Customize os textos padrões utilizando variáveis dinâmicas: 
                        <code className="mx-1 px-1.5 py-0.5 bg-white/60 rounded text-primary font-black">{"{NOME_ALUNO}"}</code>, 
                        <code className="mx-1 px-1.5 py-0.5 bg-white/60 rounded text-primary font-black">{"{SERIE}"}</code> e mais.
                      </p>
                   </div>
                   <Button variant="outline" className="h-10 bg-white border-primary/10 text-primary hover:bg-primary hover:text-white rounded-xl font-bold text-[10px] uppercase gap-2 shadow-sm transition-all relative z-10">
                      Ver Documentação <ChevronRight className="h-3 w-3" />
                   </Button>
                </div>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 animate-in fade-in duration-500 delay-150">
                  {doc.templates.map((tpl: any) => (
                    <TemplateCard key={tpl.id} template={tpl} docTypes={DOC_TYPES} onSave={(updated: any) => doc.saveTemplate.mutate(updated)} />
                  ))}
                  {doc.templates.length === 0 && (
                    <div className="col-span-full py-20 flex flex-col items-center justify-center text-muted-foreground gap-4">
                       <FileText className="h-12 w-12 opacity-10" />
                       <p className="text-sm font-medium italic">Nenhum modelo de matriz configurado no sistema</p>
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </PageTransition>
  );
}

function TemplateCard({ template, docTypes, onSave }: { template: any; docTypes: DocTypeOption[]; onSave: (t: any) => void }) {
  const [editing, setEditing] = useState(false);
  const [bodyText, setBodyText] = useState(template.body_text || "");
  const [sigLines, setSigLines] = useState(Array.isArray(template.signature_lines) ? template.signature_lines.join(", ") : "");

  const handleSave = () => {
    onSave({ ...template, body_text: bodyText, signature_lines: sigLines.split(",").map((s: string) => s.trim()).filter(Boolean) });
    setEditing(false);
  };

  const docIcon = docTypes.find(d => d.value === template.document_type);

  return (
    <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-3xl overflow-hidden group hover:shadow-xl transition-all">
      <CardHeader className="p-5 border-b border-primary/5 flex flex-row items-center justify-between space-y-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
            {docIcon ? <docIcon.icon className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
          </div>
          <div>
            <p className="font-bold text-foreground text-sm leading-tight">{template.label}</p>
            {template.is_default && <Badge variant="secondary" className="bg-primary/5 text-primary border-none rounded-full h-4 px-1.5 text-[8px] font-black uppercase mt-1">Padrão</Badge>}
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-5">
        {!editing ? (
          <div className="space-y-4">
            <div className="p-3 rounded-xl bg-muted/20 border border-transparent group-hover:border-primary/5 transition-colors">
               <p className="text-[11px] text-muted-foreground font-medium leading-relaxed line-clamp-4 italic">
                  "{template.body_text}"
               </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => setEditing(true)} className="w-full h-9 rounded-xl border-primary/10 text-primary font-bold text-[10px] uppercase gap-2 hover:bg-white transition-all shadow-sm">
              <Settings className="h-3 w-3" /> Configurar Matriz
            </Button>
          </div>
        ) : (
          <div className="space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="space-y-1.5">
               <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Corpo do Texto</Label>
               <Textarea 
                 value={bodyText} 
                 onChange={e => setBodyText(e.target.value)} 
                 rows={6} 
                 className="text-xs font-medium rounded-xl border-primary/5 bg-white/60 focus:ring-primary/10" 
                 placeholder="Sua declaração aqui..."
               />
            </div>
            <div className="space-y-1.5">
               <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Linhas de Assinatura</Label>
               <Input 
                 value={sigLines} 
                 onChange={e => setSigLines(e.target.value)} 
                 className="text-xs font-medium h-9 rounded-xl border-primary/5 bg-white/60 focus:ring-primary/10" 
                 placeholder="Cargo 1, Cargo 2..."
               />
               <p className="text-[9px] text-muted-foreground italic">Ex: Secretário Escolar, Diretor(a)</p>
            </div>
            <div className="flex gap-2 pt-2">
               <Button size="sm" variant="outline" className="flex-1 rounded-xl h-9 font-bold text-[10px] uppercase border-primary/10" onClick={() => setEditing(false)}>Cancelar</Button>
               <Button size="sm" className="flex-1 rounded-xl h-9 font-bold text-[10px] uppercase bg-primary shadow-sm active:scale-95 transition-all" onClick={handleSave}>Gravar</Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
