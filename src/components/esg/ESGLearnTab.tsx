import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpen } from "lucide-react";

const ICONS = ["🌍", "👣", "💰", "📊", "🏅", "💡", "⚖️"];

export default function ESGLearnTab() {
  const { data: carbonData } = useQuery({
    queryKey: ["carbon-inventory-learn"],
    queryFn: async () => {
      const { data } = await supabase.from("carbon_inventory").select("total_co2_saved").eq("year", 2026);
      return data ?? [];
    },
  });

  const totalCO2Tons = (carbonData ?? []).reduce((s: number, c: any) => s + Number(c.total_co2_saved || 0), 0) / 1000;
  const valMin = (totalCO2Tons * 60).toFixed(0);
  const valMed = (totalCO2Tons * 150).toFixed(0);
  const valMax = (totalCO2Tons * 365).toFixed(0);

  const content = [
    {
      title: "O que é ESG?",
      content: "ESG significa Environmental (Ambiental), Social e Governance (Governança). Na educação pública, mede como a rede escolar cuida do meio ambiente, promove inclusão social e mantém transparência na gestão. O SigEscolar calcula automaticamente esses indicadores usando dados reais do sistema — você não precisa fazer nada extra."
    },
    {
      title: "O que é Pegada de Carbono?",
      content: "A pegada de carbono mede a quantidade de CO₂ emitida pelas atividades da rede escolar.\n\nExemplos concretos:\n• 1 folha de papel A4 = 5g de CO₂\n• 1 km de ônibus escolar = 120g de CO₂\n• 1 kg de merenda desperdiçada = 2,5 kg de CO₂\n\nO SigEscolar mede automaticamente quanto CO₂ sua rede EVITA ao usar documentos digitais, otimizar transporte e reduzir desperdício."
    },
    {
      title: "O que são Créditos de Carbono?",
      content: "1 crédito de carbono = 1 tonelada de CO₂ que deixou de ser emitida. Empresas que poluem muito COMPRAM créditos de quem reduz emissões.\n\nCom a Lei 15.042/2024 (SBCE — Sistema Brasileiro de Comércio de Emissões), aproximadamente 5.000 empresas no Brasil serão OBRIGADAS a compensar suas emissões.\n\nNo mercado voluntário brasileiro, 1 tonelada de CO₂ vale entre R$ 60 e R$ 365."
    },
    {
      title: "Quanto vale o CO₂ da minha rede?",
      content: `Sua rede evitou ${totalCO2Tons.toFixed(2)} toneladas de CO₂ em 2026.\n\nNo mercado voluntário brasileiro:\n• Valor mínimo (R$ 60/tCO₂): R$ ${valMin}\n• Valor médio (R$ 150/tCO₂): R$ ${valMed}\n• Valor máximo (R$ 365/tCO₂): R$ ${valMax}\n\nPara monetizar, são necessários: (1) certificar a metodologia, (2) registrar os créditos em plataforma oficial, (3) encontrar compradores.`
    },
    {
      title: "O Selo SigEscolar ESG",
      content: "O SigEscolar oferece 4 níveis de certificação ESG:\n\n🥉 Bronze (ESG 40-54): Escola em transição sustentável\n🥈 Prata (ESG 55-69): Escola comprometida com ESG\n🥇 Ouro (ESG 70-84): Escola referência em sustentabilidade\n💎 Diamante (ESG 85-100): Escola modelo nacional\n\nO selo é válido por 1 ano, renovável, e pode ser usado em documentos oficiais, prestações de contas ao TCE, relatórios ao FNDE e captação de recursos."
    },
    {
      title: "Oportunidades de Receita com ESG",
      content: "1. Venda de créditos de carbono no mercado voluntário (R$ 60-365/tCO₂)\n2. Selo ESG para captação de recursos federais e internacionais (BNDES, Banco Mundial, BID)\n3. Programa 'Adote uma Escola Verde' — empresas compensam emissões adotando escolas\n4. Economia direta de custos: papel, transporte e merenda representam R$ 85-180 mil/ano\n5. Acesso a editais ESG que exigem indicadores ambientais e sociais"
    },
    {
      title: "Marco Legal",
      content: "• Lei 15.042/2024 — Criou o SBCE (Sistema Brasileiro de Comércio de Emissões)\n• Lei 12.187/2009 — Política Nacional sobre Mudança do Clima\n• Acordo de Paris — Brasil comprometido com meta de redução de emissões\n• ODS/ONU — 17 Objetivos de Desenvolvimento Sustentável até 2030\n• FNDE Resolução 06/2020 — PNAE com ênfase em sustentabilidade\n• Lei 13.709/2018 — LGPD (proteção de dados pessoais)\n• Lei 12.527/2011 — Lei de Acesso à Informação (transparência pública)"
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-primary" />
          Central Educativa ESG
        </CardTitle>
        <p className="text-xs text-muted-foreground">Entenda ESG, pegada de carbono, créditos e oportunidades para sua rede escolar.</p>
      </CardHeader>
      <CardContent>
        <Accordion type="single" collapsible className="w-full">
          {content.map((item, i) => (
            <AccordionItem key={i} value={`item-${i}`}>
              <AccordionTrigger className="text-sm">
                <span className="flex items-center gap-2">
                  <span>{ICONS[i]}</span>
                  {item.title}
                </span>
              </AccordionTrigger>
              <AccordionContent>
                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                  {item.content}
                </p>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </CardContent>
    </Card>
  );
}
