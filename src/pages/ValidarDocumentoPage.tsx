import { useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, Search, Shield, FileText, Loader2 } from "lucide-react";

export default function ValidarDocumentoPage() {
  const { code: urlCode } = useParams<{ code?: string }>();
  const [inputCode, setInputCode] = useState(urlCode || "");
  const [searchCode, setSearchCode] = useState(urlCode || "");

  const { data: doc, isLoading } = useQuery({
    queryKey: ["verify-document", searchCode],
    queryFn: async () => {
      if (!searchCode) return null;
      const { data, error } = await supabase.rpc("verify_document_by_code", { p_code: searchCode.toUpperCase().trim() });
      if (error) throw error;
      if (!data || (Array.isArray(data) && data.length === 0)) return null;
      const result = Array.isArray(data) ? data[0] : data;
      return { ...result, verification_code: searchCode.toUpperCase().trim() };
    },
    enabled: !!searchCode,
  });

  const handleSearch = () => {
    if (inputCode.trim()) setSearchCode(inputCode.trim().toUpperCase());
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30">
      {/* Header */}
      <div className="bg-primary text-primary-foreground py-6 px-4">
        <div className="max-w-2xl mx-auto text-center space-y-2">
          <div className="flex items-center justify-center gap-2">
            <Shield className="h-6 w-6" />
            <h1 className="text-xl font-bold">Verificação de Documento</h1>
          </div>
          <p className="text-sm opacity-80">SigEscolar — Sistema Integrado de Gestão Escolar</p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto p-4 space-y-6 mt-6">
        {/* Search */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex gap-2">
              <Input
                placeholder="Digite o código de verificação (ex: A3B5C7D9)"
                value={inputCode}
                onChange={e => setInputCode(e.target.value.toUpperCase())}
                onKeyDown={e => e.key === "Enter" && handleSearch()}
                className="font-mono text-lg tracking-wider"
                maxLength={8}
              />
              <Button onClick={handleSearch} disabled={!inputCode.trim() || isLoading}>
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Result */}
        {searchCode && !isLoading && (
          <Card className={doc ? "border-green-500/50" : "border-destructive/50"}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {doc ? (
                  <>
                    <CheckCircle2 className="h-6 w-6 text-green-600" />
                    <span className="text-green-700">Documento Autêntico</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-6 w-6 text-destructive" />
                    <span className="text-destructive">Documento Não Encontrado</span>
                  </>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {doc ? (
                <div className="space-y-4">
                  <div className="bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
                    <p className="text-sm text-green-800 dark:text-green-200">
                      Este documento foi gerado eletronicamente pelo SigEscolar e sua autenticidade foi verificada com sucesso.
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-muted-foreground">Tipo do Documento</p>
                      <p className="font-medium flex items-center gap-1">
                        <FileText className="h-4 w-4 text-primary" />
                        {doc.document_type}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Gerado em</p>
                      <p className="font-medium">
                        {doc.generated_at ? new Date(doc.generated_at).toLocaleDateString("pt-BR", {
                          day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
                        }) : "—"}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t">
                    <Badge variant="outline" className="text-xs">
                      Código: {doc.verification_code}
                    </Badge>
                  </div>
                </div>
              ) : (
                <div className="text-center space-y-2">
                  <p className="text-sm text-muted-foreground">
                    Nenhum documento foi encontrado com o código <strong className="font-mono">{searchCode}</strong>.
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Verifique se o código foi digitado corretamente. Códigos são compostos por 8 caracteres alfanuméricos.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Info */}
        <div className="text-center text-xs text-muted-foreground space-y-1">
          <p>Este serviço permite verificar a autenticidade de documentos gerados pelo SigEscolar.</p>
          <p>O código de verificação está impresso no rodapé do documento.</p>
        </div>
      </div>
    </div>
  );
}
