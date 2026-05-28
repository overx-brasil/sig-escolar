import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Save, ExternalLink, Loader2 } from "lucide-react";
import SectionList, { type SectionItem } from "./SectionList";
import SectionEditor from "./SectionEditor";
import { useAuth } from "@/contexts/AuthContext";

const defaultSections: SectionItem[] = [
  { id: "hero", type: "hero", visible: true, order: 0 },
  { id: "info_cards", type: "info_cards", visible: true, order: 1 },
  { id: "how_it_works", type: "timeline", visible: true, order: 2 },
  { id: "motivational", type: "banner", visible: true, order: 3 },
  { id: "footer", type: "footer", visible: true, order: 4 },
];

const defaultConfig = {
  hero_title: "Pré-Matrícula Online 2026",
  hero_subtitle: "Garanta a vaga do seu filho na rede municipal de ensino 🌟",
  hero_description: "O processo é rápido, seguro e 100% gratuito. Faça de qualquer lugar, pelo celular ou computador.",
  hero_gradient_start: "#1B4F72",
  hero_gradient_end: "#27AE60",
  hero_image_url: "",
  hero_logo_url: "",
  motivational_text: "💚 Toda criança merece uma educação de qualidade.",
  motivational_subtext: "Estamos aqui para acolher o seu filho. Faça a pré-matrícula agora mesmo!",
  footer_text: "Secretaria Municipal de Educação",
  info_cards: [] as any[],
  timeline_steps: [] as any[],
};

export default function LandingPageEditor() {
  const queryClient = useQueryClient();
  const { profile } = useAuth();
  const [sections, setSections] = useState<SectionItem[]>(defaultSections);
  const [config, setConfig] = useState(defaultConfig);
  const [selectedId, setSelectedId] = useState<string | null>("hero");
  const [hasChanges, setHasChanges] = useState(false);

  const { data: dbConfig, isLoading } = useQuery({
    queryKey: ["landing-page-config", profile?.school_id],
    queryFn: async () => {
      let query = supabase.from("landing_page_config").select("*").eq("page_key", "pre_enrollment");
      if (profile?.school_id) query = query.eq("school_id", profile.school_id);

      const { data, error } = await query.maybeSingle();
      if (error) throw error;
      return data as any;
    },
  });

  useEffect(() => {
    if (dbConfig) {
      if (dbConfig.sections) {
        setSections(dbConfig.sections as SectionItem[]);
      }
      setConfig({
        hero_title: dbConfig.hero_title || defaultConfig.hero_title,
        hero_subtitle: dbConfig.hero_subtitle || defaultConfig.hero_subtitle,
        hero_description: dbConfig.hero_description || defaultConfig.hero_description,
        hero_gradient_start: dbConfig.hero_gradient_start || defaultConfig.hero_gradient_start,
        hero_gradient_end: dbConfig.hero_gradient_end || defaultConfig.hero_gradient_end,
        hero_image_url: dbConfig.hero_image_url || "",
        hero_logo_url: dbConfig.hero_logo_url || "",
        motivational_text: dbConfig.motivational_text || defaultConfig.motivational_text,
        motivational_subtext: dbConfig.motivational_subtext || defaultConfig.motivational_subtext,
        footer_text: dbConfig.footer_text || defaultConfig.footer_text,
        info_cards: (dbConfig.info_cards as any[]) || [],
        timeline_steps: (dbConfig.timeline_steps as any[]) || [],
      });
    }
  }, [dbConfig]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      const payload = {
        page_key: "pre_enrollment",
        school_id: profile?.school_id || null,
        sections: sections,
        hero_title: config.hero_title,
        hero_subtitle: config.hero_subtitle,
        hero_description: config.hero_description,
        hero_gradient_start: config.hero_gradient_start,
        hero_gradient_end: config.hero_gradient_end,
        hero_image_url: config.hero_image_url || null,
        hero_logo_url: config.hero_logo_url || null,
        motivational_text: config.motivational_text,
        motivational_subtext: config.motivational_subtext,
        footer_text: config.footer_text,
        info_cards: config.info_cards,
        timeline_steps: config.timeline_steps,
        updated_by: user?.user?.id || null,
        updated_at: new Date().toISOString(),
      };

      const matchCondition = profile?.school_id
        ? { page_key: "pre_enrollment", school_id: profile.school_id }
        : { page_key: "pre_enrollment" };

      // Try update first
      const { data: existing, error: fetchErr } = await supabase
        .from("landing_page_config")
        .select("id")
        .match(matchCondition)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase.from("landing_page_config").update(payload as any).eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("landing_page_config").insert(payload as any);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success("Landing page salva com sucesso!");
      setHasChanges(false);
      queryClient.invalidateQueries({ queryKey: ["landing-page-config"] });
    },
    onError: (err: any) => toast.error("Erro ao salvar: " + err.message),
  });

  const handleConfigChange = (newConfig: typeof config) => {
    setConfig(newConfig);
    setHasChanges(true);
  };

  const handleSectionsChange = (newSections: SectionItem[]) => {
    setSections(newSections);
    setHasChanges(true);
  };

  const handleToggleVisibility = (id: string) => {
    handleSectionsChange(sections.map(s => s.id === id ? { ...s, visible: !s.visible } : s));
  };

  const selectedSection = sections.find(s => s.id === selectedId);

  if (isLoading) {
    return <div className="grid grid-cols-3 gap-4"><Skeleton className="h-64" /><Skeleton className="h-64 col-span-2" /></div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Editor da Landing Page</h2>
          <p className="text-sm text-muted-foreground">Personalize textos, cores e ordem das seções</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => window.open("/pre-matricula", "_blank")}>
            <ExternalLink className="h-4 w-4 mr-1" /> Ver Página
          </Button>
          <Button
            size="sm"
            onClick={() => saveMutation.mutate()}
            disabled={!hasChanges || saveMutation.isPending}
            className="gap-1"
          >
            {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Salvar Alterações
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-4">
            <SectionList
              sections={sections}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onReorder={handleSectionsChange}
              onToggleVisibility={handleToggleVisibility}
            />
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardContent className="pt-4">
            {selectedSection ? (
              <SectionEditor
                sectionType={selectedSection.type}
                config={config}
                onChange={handleConfigChange}
              />
            ) : (
              <p className="text-muted-foreground text-center py-8">Selecione uma seção para editar</p>
            )}
          </CardContent>
        </Card>
      </div>

      {hasChanges && (
        <div className="fixed bottom-4 right-4 z-50">
          <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending} className="shadow-lg gap-2">
            {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Salvar Alterações
          </Button>
        </div>
      )}
    </div>
  );
}
