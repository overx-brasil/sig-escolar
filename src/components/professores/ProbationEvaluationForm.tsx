import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const formSchema = z.object({
  pontualidade: z.number().min(1).max(10),
  assiduidade: z.number().min(1).max(10),
  disciplina: z.number().min(1).max(10),
  iniciativa: z.number().min(1).max(10),
  produtividade: z.number().min(1).max(10),
  qualidade_trabalho: z.number().min(1).max(10),
  relacionamento: z.number().min(1).max(10),
  conhecimento_tecnico: z.number().min(1).max(10),
  periodo: z.string(),
  resultado: z.string().min(1, "Selecione o resultado provisório"),
  observacoes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export default function ProbationEvaluationForm({ 
  open, 
  onOpenChange, 
  scheduleId,
  teacherId,
  teacherName,
  onSuccess 
}: { 
  open: boolean; 
  onOpenChange: (open: boolean) => void;
  scheduleId: string;
  teacherId: string;
  teacherName: string;
  onSuccess: () => void;
}) {
  const { profile } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      pontualidade: 5,
      assiduidade: 5,
      disciplina: 5,
      iniciativa: 5,
      produtividade: 5,
      qualidade_trabalho: 5,
      relacionamento: 5,
      conhecimento_tecnico: 5,
      periodo: "1",
      resultado: "",
      observacoes: "",
    },
  });

  const watchAllFields = form.watch();
  const mediaGeral = (
    (watchAllFields.pontualidade + watchAllFields.assiduidade + watchAllFields.disciplina +
     watchAllFields.iniciativa + watchAllFields.produtividade + watchAllFields.qualidade_trabalho +
     watchAllFields.relacionamento + watchAllFields.conhecimento_tecnico) / 8
  ).toFixed(2);

  const onSubmit = async (data: FormValues) => {
    if (!profile?.id) return;
    setIsSubmitting(true);
    try {
      const { error } = await supabase.from("probation_evaluations").insert({
        teacher_id: teacherId,
        avaliador_id: profile.id,
        periodo: parseInt(data.periodo),
        data_avaliacao: new Date().toISOString().split("T")[0],
        pontualidade: data.pontualidade,
        assiduidade: data.assiduidade,
        disciplina: data.disciplina,
        iniciativa: data.iniciativa,
        produtividade: data.produtividade,
        qualidade_trabalho: data.qualidade_trabalho,
        relacionamento: data.relacionamento,
        conhecimento_tecnico: data.conhecimento_tecnico,
        resultado: data.resultado,
        observacoes: data.observacoes,
        assinado_avaliador: true,
        assinado_em: new Date().toISOString(),
        status: "assinado"
      });

      if (error) throw error;
      
      toast.success("Avaliação registrada com sucesso!");
      form.reset();
      onSuccess();
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e.message || "Erro ao salvar avaliação");
    } finally {
      setIsSubmitting(false);
    }
  };

  const DimensionSlider = ({ name, label }: { name: keyof FormValues, label: string }) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <div className="flex justify-between items-center mb-2">
            <FormLabel className="text-xs uppercase tracking-widest font-black text-muted-foreground">{label}</FormLabel>
            <span className="text-primary font-bold">{field.value}</span>
          </div>
          <FormControl>
             <Slider 
                min={1} 
                max={10} 
                step={0.5} 
                value={[field.value as number]} 
                onValueChange={(vals) => field.onChange(vals[0])} 
                className="w-full"
             />
          </FormControl>
        </FormItem>
      )}
    />
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-[400px] sm:w-[600px] overflow-y-auto bg-[#F8F9FE]">
        <SheetHeader className="mb-6">
          <SheetTitle className="text-2xl font-black uppercase text-primary tracking-tighter">Avaliação de Estágio</SheetTitle>
          <SheetDescription>
            Avaliação oficial das 8 dimensões obrigatórias para <span className="font-bold text-foreground">{teacherName}</span>.
          </SheetDescription>
        </SheetHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <div className="bg-primary/10 rounded-2xl p-4 flex items-center justify-between border border-primary/20">
               <span className="text-xs font-black uppercase tracking-widest text-primary/70">Média Geral Projetada</span>
               <span className="text-3xl font-black text-primary">{mediaGeral}</span>
            </div>

            <div className="space-y-6 bg-white p-6 rounded-[2rem] shadow-sm border border-border">
              <div className="grid grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="periodo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Período de Avaliação</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="rounded-xl bg-background">
                            <SelectValue placeholder="Selecione o período" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="1">1º Ano (12 meses)</SelectItem>
                          <SelectItem value="2">2º Ano (24 meses)</SelectItem>
                          <SelectItem value="3">3º Ano (36 meses)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="resultado"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Referendo (Indicado)</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="rounded-xl bg-background">
                            <SelectValue placeholder="Parecer" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="aprovado">Aprovado</SelectItem>
                          <SelectItem value="aprovado_ressalvas">Aprovado com Ressalvas</SelectItem>
                          <SelectItem value="reprovado">Reprovado</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="space-y-6 pt-4 border-t border-border">
                <DimensionSlider name="pontualidade" label="Pontualidade" />
                <DimensionSlider name="assiduidade" label="Assiduidade" />
                <DimensionSlider name="disciplina" label="Disciplina" />
                <DimensionSlider name="iniciativa" label="Iniciativa" />
                <DimensionSlider name="produtividade" label="Produtividade" />
                <DimensionSlider name="qualidade_trabalho" label="Qualidade do Trabalho" />
                <DimensionSlider name="relacionamento" label="Relacionamento / Cooperação" />
                <DimensionSlider name="conhecimento_tecnico" label="Conhecimento Técnico" />
              </div>

              <FormField
                control={form.control}
                name="observacoes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Fundamentação (Opcional)</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Observações e justificativas sobre as notas atribuídas..." className="resize-none rounded-xl bg-background" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="flex gap-4">
              <Button type="button" variant="outline" className="flex-1 rounded-xl" onClick={() => onOpenChange(false)}>Cancelar</Button>
              <Button type="submit" className="flex-1 rounded-xl bg-primary hover:bg-primary/90 font-black uppercase tracking-widest" disabled={isSubmitting}>
                {isSubmitting ? "Assinando..." : "Assinar Digitalmente"}
              </Button>
            </div>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}
