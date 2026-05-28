import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { toast } from "sonner";
import { Save, Upload, Building2, Shield, Image, Loader2, Trash2 } from "lucide-react";
import { logAudit } from "@/lib/auditLog";

interface InstitutionConfig {
  id?: string;
  municipality_name: string;
  state: string;
  cnpj: string;
  address: string;
  city: string;
  zip_code: string;
  secretary_name: string;
  secretary_title: string;
  mayor_name: string;
  phone: string;
  email: string;
  website: string;
  coat_of_arms_url: string | null;
  logo_url: string | null;
  watermark_url: string | null;
  confidentiality_seal_url: string | null;
  digital_certificate_info: any;
}

const EMPTY_CONFIG: InstitutionConfig = {
  municipality_name: "",
  state: "CE",
  cnpj: "",
  address: "",
  city: "",
  zip_code: "",
  secretary_name: "",
  secretary_title: "Secretário(a) de Educação",
  mayor_name: "",
  phone: "",
  email: "",
  website: "",
  coat_of_arms_url: null,
  logo_url: null,
  watermark_url: null,
  confidentiality_seal_url: null,
  digital_certificate_info: null,
};

export default function InstitutionConfigTab() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<InstitutionConfig>(EMPTY_CONFIG);
  const [uploading, setUploading] = useState<string | null>(null);

  const { data: config, isLoading } = useQuery({
    queryKey: ["institution-config"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("municipal_institution_config")
        .select("*")
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (config) {
      setForm({
        id: config.id,
        municipality_name: config.municipality_name || "",
        state: config.state || "CE",
        cnpj: config.cnpj || "",
        address: config.address || "",
        city: config.city || "",
        zip_code: config.zip_code || "",
        secretary_name: config.secretary_name || "",
        secretary_title: config.secretary_title || "Secretário(a) de Educação",
        mayor_name: config.mayor_name || "",
        phone: config.phone || "",
        email: config.email || "",
        website: config.website || "",
        coat_of_arms_url: config.coat_of_arms_url,
        logo_url: config.logo_url,
        watermark_url: config.watermark_url,
        confidentiality_seal_url: config.confidentiality_seal_url,
        digital_certificate_info: config.digital_certificate_info,
      });
    }
  }, [config]);

  const saveMutation = useMutation({
    mutationFn: async (data: InstitutionConfig) => {
      const payload = { ...data };
      delete (payload as any).id;

      if (data.id) {
        const { error } = await supabase
          .from("municipal_institution_config")
          .update(payload)
          .eq("id", data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("municipal_institution_config")
          .insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["institution-config"] });
      logAudit({ table_name: "municipal_institution_config", action: "UPSERT", module: "configuracoes" });
      toast.success("Dados institucionais salvos com sucesso!");
    },
    onError: (e: any) => toast.error("Erro ao salvar: " + e.message),
  });

  const uploadAsset = async (file: File, assetType: string) => {
    setUploading(assetType);
    try {
      const ext = file.name.split(".").pop();
      const path = `${assetType}/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("institutional-assets")
        .upload(path, file, { upsert: true });
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("institutional-assets")
        .getPublicUrl(path);

      const fieldMap: Record<string, keyof InstitutionConfig> = {
        brasao: "coat_of_arms_url",
        logo: "logo_url",
        marca_dagua: "watermark_url",
        selo_lgpd: "confidentiality_seal_url",
      };

      const field = fieldMap[assetType];
      if (field) {
        setForm(prev => ({ ...prev, [field]: urlData.publicUrl }));
      }
      toast.success("Imagem enviada com sucesso!");
    } catch (e: any) {
      toast.error("Erro no upload: " + e.message);
    } finally {
      setUploading(null);
    }
  };

  const handleFileInput = (assetType: string) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) uploadAsset(file, assetType);
    };
    input.click();
  };

  const clearAsset = (field: keyof InstitutionConfig) => {
    setForm(prev => ({ ...prev, [field]: null }));
  };

  const updateField = (field: keyof InstitutionConfig, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  if (isLoading) {
    return <div className="flex items-center justify-center p-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-6">
      {/* Dados da Secretaria */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Building2 className="h-5 w-5" />Dados da Secretaria de Educação</CardTitle>
          <CardDescription>Informações institucionais que aparecem nos documentos oficiais</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Nome do Município *</Label>
              <Input value={form.municipality_name} onChange={e => updateField("municipality_name", e.target.value)} placeholder="Ex: Santa Quitéria" />
            </div>
            <div className="space-y-2">
              <Label>Estado</Label>
              <Input value={form.state} onChange={e => updateField("state", e.target.value)} placeholder="CE" />
            </div>
            <div className="space-y-2">
              <Label>CNPJ</Label>
              <Input value={form.cnpj} onChange={e => updateField("cnpj", e.target.value)} placeholder="00.000.000/0001-00" />
            </div>
            <div className="space-y-2">
              <Label>Cidade</Label>
              <Input value={form.city} onChange={e => updateField("city", e.target.value)} placeholder="Santa Quitéria" />
            </div>
            <div className="md:col-span-2 space-y-2">
              <Label>Endereço</Label>
              <Input value={form.address} onChange={e => updateField("address", e.target.value)} placeholder="Rua, número, bairro" />
            </div>
            <div className="space-y-2">
              <Label>CEP</Label>
              <Input value={form.zip_code} onChange={e => updateField("zip_code", e.target.value)} placeholder="00000-000" />
            </div>
            <div className="space-y-2">
              <Label>Telefone</Label>
              <Input value={form.phone} onChange={e => updateField("phone", e.target.value)} placeholder="(00) 0000-0000" />
            </div>
            <div className="space-y-2">
              <Label>E-mail</Label>
              <Input value={form.email} onChange={e => updateField("email", e.target.value)} placeholder="educacao@municipio.ce.gov.br" />
            </div>
            <div className="space-y-2">
              <Label>Website</Label>
              <Input value={form.website} onChange={e => updateField("website", e.target.value)} placeholder="https://..." />
            </div>
          </div>

          <div className="border-t pt-4 grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Nome do(a) Secretário(a) de Educação</Label>
              <Input value={form.secretary_name} onChange={e => updateField("secretary_name", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Cargo/Título</Label>
              <Input value={form.secretary_title} onChange={e => updateField("secretary_title", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Nome do(a) Prefeito(a)</Label>
              <Input value={form.mayor_name} onChange={e => updateField("mayor_name", e.target.value)} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Identidade Visual */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Image className="h-5 w-5" />Identidade Visual</CardTitle>
          <CardDescription>Brasão, logomarca, marca d'água e selo de confidencialidade para os documentos</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              { key: "brasao", label: "Brasão da Prefeitura", field: "coat_of_arms_url" as keyof InstitutionConfig, desc: "Aparece no cabeçalho dos PDFs" },
              { key: "logo", label: "Logomarca", field: "logo_url" as keyof InstitutionConfig, desc: "Logo alternativa da secretaria" },
              { key: "marca_dagua", label: "Marca d'Água", field: "watermark_url" as keyof InstitutionConfig, desc: "Imagem diagonal nos documentos" },
              { key: "selo_lgpd", label: "Selo Confidencial", field: "confidentiality_seal_url" as keyof InstitutionConfig, desc: "Selo LGPD no rodapé" },
            ].map(asset => (
              <div key={asset.key} className="border rounded-lg p-4 space-y-3">
                <div>
                  <p className="font-medium text-sm">{asset.label}</p>
                  <p className="text-xs text-muted-foreground">{asset.desc}</p>
                </div>
                {form[asset.field] ? (
                  <div className="relative">
                    <img
                      src={form[asset.field] as string}
                      alt={asset.label}
                      className="w-full h-24 object-contain rounded border bg-muted"
                    />
                    <Button
                      variant="destructive"
                      size="icon"
                      className="absolute top-1 right-1 h-6 w-6"
                      onClick={() => clearAsset(asset.field)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ) : (
                  <div className="w-full h-24 rounded border border-dashed flex items-center justify-center bg-muted/50">
                    <span className="text-xs text-muted-foreground">Nenhuma imagem</span>
                  </div>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => handleFileInput(asset.key)}
                  disabled={uploading === asset.key}
                >
                  {uploading === asset.key ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4 mr-2" />
                  )}
                  Enviar Imagem
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Certificado Digital */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Shield className="h-5 w-5" />Certificado Digital</CardTitle>
          <CardDescription>Informações do certificado digital para assinatura eletrônica de documentos</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label>Tipo do Certificado</Label>
              <Input
                value={form.digital_certificate_info?.type || ""}
                onChange={e => setForm(prev => ({
                  ...prev,
                  digital_certificate_info: { ...prev.digital_certificate_info, type: e.target.value }
                }))}
                placeholder="A1 / A3"
              />
            </div>
            <div className="space-y-2">
              <Label>Emissor</Label>
              <Input
                value={form.digital_certificate_info?.issuer || ""}
                onChange={e => setForm(prev => ({
                  ...prev,
                  digital_certificate_info: { ...prev.digital_certificate_info, issuer: e.target.value }
                }))}
                placeholder="Ex: SERASA, Certisign"
              />
            </div>
            <div className="space-y-2">
              <Label>Validade</Label>
              <Input
                type="date"
                value={form.digital_certificate_info?.valid_until || ""}
                onChange={e => setForm(prev => ({
                  ...prev,
                  digital_certificate_info: { ...prev.digital_certificate_info, valid_until: e.target.value }
                }))}
              />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Os dados do certificado são exibidos nos documentos para referência. A assinatura digital criptográfica requer integração com o software do certificado (ICP-Brasil).
          </p>
        </CardContent>
      </Card>

      {/* Preview */}
      <Card>
        <CardHeader>
          <CardTitle>Preview do Cabeçalho</CardTitle>
          <CardDescription>Prévia de como o cabeçalho aparecerá nos documentos PDF</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg p-6 bg-white max-w-xl mx-auto space-y-2 text-center">
            {form.coat_of_arms_url ? (
              <img src={form.coat_of_arms_url} alt="Brasão" className="h-16 mx-auto object-contain" />
            ) : (
              <div className="w-16 h-16 mx-auto rounded bg-primary flex items-center justify-center">
                <span className="text-white font-bold text-sm">
                  {form.municipality_name ? form.municipality_name.split(" ").map(w => w[0]).join("").slice(0, 3).toUpperCase() : "SQ"}
                </span>
              </div>
            )}
            <p className="font-bold text-primary text-sm">
              {form.municipality_name ? `PREFEITURA MUNICIPAL DE ${form.municipality_name.toUpperCase()}` : "PREFEITURA MUNICIPAL DE SANTA QUITÉRIA"}
            </p>
            <p className="text-xs text-muted-foreground">Secretaria Municipal de Educação</p>
            {form.address && <p className="text-[10px] text-muted-foreground">{form.address} — {form.city || ""}/{form.state}</p>}
            <div className="border-t border-primary pt-1 mt-2" />
          </div>
        </CardContent>
      </Card>

      {/* Save button */}
      <div className="flex justify-end">
        <Button onClick={() => saveMutation.mutate(form)} disabled={saveMutation.isPending} size="lg">
          {saveMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          Salvar Dados Institucionais
        </Button>
      </div>
    </div>
  );
}
