import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function PrivacidadePage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-card p-4 sm:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <Button variant="ghost" onClick={() => navigate(-1)} className="gap-2 mb-4">
          <ArrowLeft className="h-4 w-4" /> Voltar
        </Button>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Shield className="h-6 w-6 text-primary" />
              Política de Privacidade — SigEscolar
            </CardTitle>
          </CardHeader>
          <CardContent className="prose prose-sm max-w-none text-muted-foreground space-y-6">
            <section>
              <h3 className="text-foreground">1. Controlador dos Dados</h3>
              <p>
                A Secretaria Municipal de Educação de Santa Quitéria-CE é a controladora dos dados pessoais
                tratados no sistema SigEscolar, nos termos da Lei Geral de Proteção de Dados (Lei 13.709/2018).
              </p>
            </section>

            <section>
              <h3 className="text-foreground">2. Dados Coletados</h3>
              <p>
                Coletamos dados de identificação (nome, CPF, RG, data de nascimento), dados de contato
                (telefone, e-mail, endereço), dados acadêmicos (notas, frequência, matrículas) e dados
                sensíveis quando necessário (condição de saúde, deficiência, raça/cor) para fins de
                inclusão educacional e cumprimento de obrigações legais.
              </p>
            </section>

            <section>
              <h3 className="text-foreground">3. Base Legal</h3>
              <p>
                O tratamento dos dados é fundamentado no Art. 7°, incisos II (cumprimento de obrigação legal),
                III (execução de políticas públicas) e VIII (tutela da saúde) da LGPD. Dados de menores de idade
                são tratados conforme Art. 14 da LGPD, no melhor interesse da criança e do adolescente.
              </p>
            </section>

            <section>
              <h3 className="text-foreground">4. Finalidade</h3>
              <ul className="list-disc pl-5 space-y-1">
                <li>Gestão acadêmica e administrativa da rede municipal de ensino</li>
                <li>Cumprimento de obrigações junto ao MEC, Educacenso e órgãos de controle</li>
                <li>Comunicação institucional entre escola, secretaria e famílias</li>
                <li>Geração de relatórios estatísticos anonimizados</li>
                <li>Busca ativa de alunos em situação de infrequência</li>
              </ul>
            </section>

            <section>
              <h3 className="text-foreground">5. Compartilhamento</h3>
              <p>
                Os dados poderão ser compartilhados com o Ministério da Educação (Educacenso),
                Conselho Tutelar (casos de busca ativa), e órgãos de controle quando exigido por lei.
                Não realizamos compartilhamento com empresas privadas para fins comerciais.
              </p>
            </section>

            <section>
              <h3 className="text-foreground">6. Direitos do Titular</h3>
              <p>Conforme Art. 18 da LGPD, você tem direito a:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Confirmar a existência de tratamento de seus dados</li>
                <li>Acessar seus dados pessoais</li>
                <li>Corrigir dados incompletos ou desatualizados</li>
                <li>Solicitar anonimização ou eliminação de dados desnecessários</li>
                <li>Obter informações sobre compartilhamento</li>
                <li>Revogar o consentimento a qualquer momento</li>
              </ul>
            </section>

            <section>
              <h3 className="text-foreground">7. Segurança</h3>
              <p>
                Adotamos medidas técnicas e administrativas para proteger os dados: criptografia em
                trânsito (TLS), controle de acesso por perfil (RLS), registro de auditoria de todas
                as operações, autenticação com bloqueio após tentativas excessivas e backup automático.
              </p>
            </section>

            <section>
              <h3 className="text-foreground">8. Encarregado de Dados (DPO)</h3>
              <p>
                O Encarregado de Proteção de Dados pode ser contatado pelo e-mail{" "}
                <strong>dpo@edugestao.com</strong> ou presencialmente na Secretaria Municipal de Educação.
              </p>
            </section>

            <p className="text-xs text-muted-foreground pt-4 border-t">
              Última atualização: Março de 2026 • Santa Quitéria-CE
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
