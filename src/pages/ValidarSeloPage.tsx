import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, CheckCircle2, XCircle, Leaf, Award, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

interface CertResult {
  found: boolean;
  data?: {
    certificate_number: string;
    level: string;
    esg_score_avg: number;
    co2_total_saved: number;
    trees_equivalent: number;
    certification_year: number;
    valid_until: string;
    school_name?: string;
  };
}

export default function ValidarSeloPage() {
  const [certNumber, setCertNumber] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<CertResult | null>(null);

  const handleValidate = async () => {
    if (!certNumber.trim()) {
      toast.error("Digite o número do certificado");
      return;
    }

    setIsLoading(true);
    setResult(null);

    try {
      const { data, error } = await supabase
        .from("esg_certifications")
        .select("*, school_id")
        .eq("certificate_number", certNumber.trim().toUpperCase())
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        setResult({ found: false });
        return;
      }

      // Get school name
      let schoolName = "";
      if (data.school_id) {
        const { data: school } = await supabase
          .from("schools")
          .select("name")
          .eq("id", data.school_id)
          .single();
        schoolName = school?.name || "";
      }

      setResult({
        found: true,
        data: {
          certificate_number: data.certificate_number || "",
          level: data.level || "",
          esg_score_avg: Number(data.esg_score_avg) || 0,
          co2_total_saved: Number(data.co2_total_saved) || 0,
          trees_equivalent: Number(data.trees_equivalent) || 0,
          certification_year: data.certification_year || 0,
          valid_until: data.valid_until || "",
          school_name: schoolName,
        },
      });
    } catch (err) {
      console.error(err);
      toast.error("Erro ao validar certificado");
    } finally {
      setIsLoading(false);
    }
  };

  const levelColors: Record<string, string> = {
    Bronze: "bg-amber-700 text-white",
    Prata: "bg-gray-400 text-white",
    Ouro: "bg-yellow-500 text-white",
    Diamante: "bg-cyan-400 text-white",
  };

  const isValid = result?.data?.valid_until
    ? new Date(result.data.valid_until) >= new Date()
    : false;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[hsl(142,40%,95%)] to-background">
      <header className="bg-[hsl(207,60%,27%)] text-white py-6 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Award className="h-6 w-6" />
            <h1 className="text-xl md:text-2xl font-bold">Validação de Selo ESG</h1>
          </div>
          <p className="text-white/70 text-sm">SigEscolar — Selo de Sustentabilidade Educacional</p>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Search className="h-4 w-4" /> Verificar Certificado
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Digite o número do certificado para verificar sua autenticidade.
              Formato: <code className="text-xs bg-muted px-1 py-0.5 rounded">SigEscolar-ESG-XXXX-XXXXX</code>
            </p>
            <div className="flex gap-2">
              <Input
                value={certNumber}
                onChange={(e) => setCertNumber(e.target.value.toUpperCase())}
                placeholder="SigEscolar-ESG-2026-00001"
                className="font-mono text-sm"
                onKeyDown={(e) => e.key === "Enter" && handleValidate()}
              />
              <Button onClick={handleValidate} disabled={isLoading}>
                {isLoading ? "Verificando..." : "Validar"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Result */}
        {result && (
          <Card className={result.found ? "border-green-300" : "border-red-300"}>
            <CardContent className="p-6">
              {result.found && result.data ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-8 w-8 text-green-600 shrink-0" />
                    <div>
                      <p className="text-lg font-bold text-green-700">
                        {isValid ? "✅ Certificado VÁLIDO" : "⚠️ Certificado EXPIRADO"}
                      </p>
                      <p className="text-sm text-muted-foreground">Autenticidade verificada com sucesso</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-2">
                    <div>
                      <p className="text-xs text-muted-foreground">Escola</p>
                      <p className="text-sm font-medium">{result.data.school_name || "—"}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Nível</p>
                      <Badge className={levelColors[result.data.level] || ""}>{result.data.level}</Badge>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Score ESG</p>
                      <p className="text-sm font-bold">{result.data.esg_score_avg.toFixed(1)}/100</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Ano</p>
                      <p className="text-sm font-medium">{result.data.certification_year}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Leaf className="h-3 w-3" /> CO₂ Evitado
                      </p>
                      <p className="text-sm font-medium">{result.data.co2_total_saved.toFixed(1)} kg</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">🌳 Árvores Equivalentes</p>
                      <p className="text-sm font-medium">{result.data.trees_equivalent.toFixed(1)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Certificado</p>
                      <p className="text-xs font-mono">{result.data.certificate_number}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Válido até</p>
                      <p className="text-sm font-medium">
                        {result.data.valid_until
                          ? new Date(result.data.valid_until).toLocaleDateString("pt-BR")
                          : "—"}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <XCircle className="h-8 w-8 text-red-600 shrink-0" />
                  <div>
                    <p className="text-lg font-bold text-red-700">❌ Certificado não encontrado</p>
                    <p className="text-sm text-muted-foreground">
                      Verifique o número digitado e tente novamente.
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <div className="text-center">
          <a href="/transparencia" className="text-sm text-primary hover:underline inline-flex items-center gap-1">
            <ArrowLeft className="h-3 w-3" /> Portal de Transparência
          </a>
        </div>
      </main>

      <footer className="text-center text-xs text-muted-foreground py-6">
        <p>SigEscolar — Sistema Integrado de Gestão Escolar</p>
        <p>Selo de Sustentabilidade Educacional — Santa Quitéria-CE</p>
      </footer>
    </div>
  );
}
