import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Shield, LogOut } from "lucide-react";
import { isUUID } from "@/lib/utils";

export function LgpdConsentModal({ open, onAccepted }: { open: boolean; onAccepted: () => void }) {
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const { profile, signOut, refreshProfile } = useAuth();

  const handleAccept = async () => {
    if (!profile?.id) return;

    // Bypass para o Modo de Demonstração (Local) ou Mock IDs
    if (sessionStorage.getItem("sig_mock_session") === "true" || !isUUID(profile.id)) {
      toast.success("Consentimento simulado (Modo Dev)");
      localStorage.setItem("sigc-lgpd-accepted", "true");
      onAccepted();
      return;
    }

    setLoading(true);
    const { error } = await supabase
      .from("profiles")
      .update({ lgpd_accepted: true, lgpd_accepted_at: new Date().toISOString() })
      .eq("id", profile.id);
    setLoading(false);
    if (error) {
      toast.error("Erro ao registrar consentimento: " + error.message);
    } else {
      localStorage.setItem("sigc-lgpd-accepted", "true");
      toast.success("Consentimento registrado com sucesso!");
      await refreshProfile();
      onAccepted();
    }
  };

  return (
    <Dialog open={open}>
      <DialogContent className="max-w-lg [&>button]:hidden" onPointerDownOutside={e => e.preventDefault()} onEscapeKeyDown={e => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Shield className="h-5 w-5 text-primary" />
            Termo de Consentimento — LGPD
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="h-[300px] border rounded-md p-4 text-sm leading-relaxed text-muted-foreground">
          <h3 className="font-semibold text-foreground mb-2">1. Dados Coletados</h3>
          <p className="mb-4">
            O SigEscolar coleta e armazena dados pessoais de alunos, responsáveis, professores e servidores
            necessários para a gestão educacional municipal, incluindo: nome completo, CPF, data de nascimento,
            endereço, contato telefônico, e-mail, dados de frequência, notas e informações de saúde quando
            aplicável. Dados de menores são tratados com base no melhor interesse da criança (Art. 14, LGPD).
          </p>

          <h3 className="font-semibold text-foreground mb-2">2. Finalidade do Tratamento</h3>
          <p className="mb-4">
            Os dados são utilizados exclusivamente para: (a) gestão acadêmica e administrativa da rede municipal
            de ensino; (b) cumprimento de obrigações legais junto ao MEC, Educacenso e órgãos de controle;
            (c) comunicação entre escola, secretaria e famílias; (d) geração de relatórios estatísticos
            anonimizados para políticas públicas educacionais. A base legal é o Art. 7°, II e III da Lei 13.709/2018.
          </p>

          <h3 className="font-semibold text-foreground mb-2">3. Seus Direitos</h3>
          <p className="mb-4">
            Conforme a LGPD (Art. 18), você tem direito a: (a) confirmar a existência de tratamento;
            (b) acessar seus dados; (c) corrigir dados incompletos ou desatualizados; (d) solicitar
            anonimização ou eliminação de dados desnecessários; (e) revogar o consentimento a qualquer momento.
            Solicitações podem ser feitas através do módulo "Busca Ativa" ou junto à Secretaria de Educação.
            O Encarregado de Proteção de Dados (DPO) pode ser contatado pelo e-mail dpo@sigescolar.com.br
          </p>
        </ScrollArea>

        <div className="flex items-start gap-3 pt-2">
          <Checkbox id="lgpd" checked={accepted} onCheckedChange={v => setAccepted(!!v)} />
          <label htmlFor="lgpd" className="text-sm cursor-pointer leading-snug">
            Li e aceito os termos de uso e política de privacidade do SigEscolar conforme a LGPD.
          </label>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="ghost" onClick={signOut} className="gap-2">
            <LogOut className="h-4 w-4" /> Sair
          </Button>
          <Button onClick={handleAccept} disabled={!accepted || loading} className="gap-2">
            {loading ? "Salvando..." : "Continuar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
