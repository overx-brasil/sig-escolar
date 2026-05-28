import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Trash2 } from "lucide-react";

interface LandingConfig {
  hero_title: string;
  hero_subtitle: string;
  hero_description: string;
  hero_gradient_start: string;
  hero_gradient_end: string;
  hero_image_url: string;
  hero_logo_url: string;
  motivational_text: string;
  motivational_subtext: string;
  footer_text: string;
  info_cards: any[];
  timeline_steps: any[];
}

interface SectionEditorProps {
  sectionType: string;
  config: LandingConfig;
  onChange: (config: LandingConfig) => void;
}

function HeroEditor({ config, onChange }: { config: LandingConfig; onChange: (c: LandingConfig) => void }) {
  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-lg">Hero / Cabeçalho</h3>
      <div>
        <Label>Título Principal</Label>
        <Input value={config.hero_title} onChange={e => onChange({ ...config, hero_title: e.target.value })} />
      </div>
      <div>
        <Label>Subtítulo</Label>
        <Input value={config.hero_subtitle} onChange={e => onChange({ ...config, hero_subtitle: e.target.value })} />
      </div>
      <div>
        <Label>Descrição</Label>
        <Textarea value={config.hero_description} onChange={e => onChange({ ...config, hero_description: e.target.value })} rows={3} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Cor Gradiente Início</Label>
          <div className="flex items-center gap-2">
            <input type="color" value={config.hero_gradient_start} onChange={e => onChange({ ...config, hero_gradient_start: e.target.value })} className="w-10 h-10 rounded cursor-pointer border" />
            <Input value={config.hero_gradient_start} onChange={e => onChange({ ...config, hero_gradient_start: e.target.value })} className="flex-1" />
          </div>
        </div>
        <div>
          <Label>Cor Gradiente Fim</Label>
          <div className="flex items-center gap-2">
            <input type="color" value={config.hero_gradient_end} onChange={e => onChange({ ...config, hero_gradient_end: e.target.value })} className="w-10 h-10 rounded cursor-pointer border" />
            <Input value={config.hero_gradient_end} onChange={e => onChange({ ...config, hero_gradient_end: e.target.value })} className="flex-1" />
          </div>
        </div>
      </div>
      <div>
        <Label>URL da Imagem do Hero (opcional)</Label>
        <Input value={config.hero_image_url || ""} onChange={e => onChange({ ...config, hero_image_url: e.target.value })} placeholder="https://..." />
      </div>
      <div>
        <Label>URL da Logo da Escola (exibida no hero)</Label>
        <Input value={config.hero_logo_url || ""} onChange={e => onChange({ ...config, hero_logo_url: e.target.value })} placeholder="https://exemplo.com/logo.png" />
        <p className="text-xs text-muted-foreground mt-1">Se vazio, usa a logo padrão do sistema.</p>
      </div>
      <div className="rounded-lg p-4 text-sm flex items-center gap-3" style={{ background: `linear-gradient(135deg, ${config.hero_gradient_start} 0%, ${config.hero_gradient_end} 100%)` }}>
        {config.hero_logo_url && (
          <img src={config.hero_logo_url} alt="Logo preview" className="w-12 h-12 object-contain rounded bg-white/20 p-1" />
        )}
        <div>
          <p className="text-white font-bold">{config.hero_title}</p>
          <p className="text-white/80 text-xs">{config.hero_subtitle}</p>
        </div>
      </div>
    </div>
  );
}

function InfoCardsEditor({ config, onChange }: { config: LandingConfig; onChange: (c: LandingConfig) => void }) {
  const cards = config.info_cards || [];

  const updateCard = (index: number, field: string, value: any) => {
    const updated = [...cards];
    updated[index] = { ...updated[index], [field]: value };
    onChange({ ...config, info_cards: updated });
  };

  const addCard = () => {
    onChange({ ...config, info_cards: [...cards, { title: "Novo Card", icon: "FileText", color: "#2E86C1", bg: "#EBF5FB", lines: ["Texto do card"] }] });
  };

  const removeCard = (index: number) => {
    onChange({ ...config, info_cards: cards.filter((_, i) => i !== index) });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-lg">Cards Informativos</h3>
        <Button size="sm" variant="outline" onClick={addCard}><Plus className="h-3 w-3 mr-1" /> Adicionar</Button>
      </div>
      {cards.map((card: any, i: number) => (
        <Card key={i} className="border-l-4" style={{ borderLeftColor: card.color }}>
          <CardContent className="pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <Label className="font-semibold">Card {i + 1}</Label>
              <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => removeCard(i)}><Trash2 className="h-3 w-3" /></Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs">Título</Label>
                <Input value={card.title} onChange={e => updateCard(i, "title", e.target.value)} />
              </div>
              <div>
                <Label className="text-xs">Cor da Borda</Label>
                <div className="flex gap-1">
                  <input type="color" value={card.color} onChange={e => { updateCard(i, "color", e.target.value); }} className="w-10 h-10 rounded cursor-pointer border" />
                  <Input value={card.color} onChange={e => updateCard(i, "color", e.target.value)} className="flex-1" />
                </div>
              </div>
            </div>
            <div>
              <Label className="text-xs">Linhas (uma por linha)</Label>
              <Textarea
                value={(card.lines || []).join("\n")}
                onChange={e => updateCard(i, "lines", e.target.value.split("\n"))}
                rows={3}
              />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function TimelineEditor({ config, onChange }: { config: LandingConfig; onChange: (c: LandingConfig) => void }) {
  const steps = config.timeline_steps || [];

  const updateStep = (index: number, field: string, value: string) => {
    const updated = [...steps];
    updated[index] = { ...updated[index], [field]: value };
    onChange({ ...config, timeline_steps: updated });
  };

  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-lg">Como Funciona (Timeline)</h3>
      {steps.map((step: any, i: number) => (
        <div key={i} className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold shrink-0" style={{ backgroundColor: step.color }}>
            {step.number || i + 1}
          </div>
          <div className="flex-1 space-y-2">
            <Textarea value={step.text} onChange={e => updateStep(i, "text", e.target.value)} rows={2} />
            <div className="flex items-center gap-2">
              <Label className="text-xs">Cor:</Label>
              <input type="color" value={step.color} onChange={e => updateStep(i, "color", e.target.value)} className="w-8 h-8 rounded cursor-pointer border" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function BannerEditor({ config, onChange }: { config: LandingConfig; onChange: (c: LandingConfig) => void }) {
  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-lg">Banner Motivacional</h3>
      <div>
        <Label>Frase Principal</Label>
        <Textarea value={config.motivational_text} onChange={e => onChange({ ...config, motivational_text: e.target.value })} rows={2} />
      </div>
      <div>
        <Label>Subtexto</Label>
        <Input value={config.motivational_subtext} onChange={e => onChange({ ...config, motivational_subtext: e.target.value })} />
      </div>
    </div>
  );
}

function FooterEditor({ config, onChange }: { config: LandingConfig; onChange: (c: LandingConfig) => void }) {
  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-lg">Rodapé</h3>
      <div>
        <Label>Texto do Rodapé</Label>
        <Input value={config.footer_text} onChange={e => onChange({ ...config, footer_text: e.target.value })} />
      </div>
    </div>
  );
}

export default function SectionEditor({ sectionType, config, onChange }: SectionEditorProps) {
  switch (sectionType) {
    case "hero": return <HeroEditor config={config} onChange={onChange} />;
    case "info_cards": return <InfoCardsEditor config={config} onChange={onChange} />;
    case "timeline": return <TimelineEditor config={config} onChange={onChange} />;
    case "banner": return <BannerEditor config={config} onChange={onChange} />;
    case "footer": return <FooterEditor config={config} onChange={onChange} />;
    default: return <p className="text-muted-foreground text-sm">Selecione uma seção para editar</p>;
  }
}
