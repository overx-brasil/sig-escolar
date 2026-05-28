import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { GovBrSignatureButton } from '@/components/govbr/GovBrSignatureButton';
import { ShieldCheck, AlertCircle, Fingerprint, ShieldAlert } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';

const mockGovBrConfig = {
  client_id: 'mock_client_id',
  client_secret: 'mock_client_secret',
  redirect_uri: 'http://localhost:8080/auth/govbr/callback',
  environment: 'homologacao' as const,
};

const mockBuffer = new ArrayBuffer(8); // Dummy buffer

export default function GovBrPlaygroundPage() {
  const handleSuccess = (p7s: string) => {
    toast.success('Assinatura concluída no playground!', {
      description: `Assinatura gerada: ${p7s.substring(0, 15)}...`,
    });
  };

  const handleError = (err: Error) => {
    toast.error('Erro recebido do componente.', {
      description: err.message,
    });
  };

  return (
    <div className="container mx-auto py-10 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">Playground: Assinatura Gov.br</h1>
        <p className="text-muted-foreground">
          Ambiente isolado para testar os estados da interface de usuário da assinatura Gov.br.
          Nenhuma requisição real é feita nestes testes.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Teste 1: Sucesso Absoluto */}
        <Card className="border-emerald-200">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-emerald-700">
              <ShieldCheck className="h-5 w-5" />
              Cenário: Sucesso
            </CardTitle>
            <CardDescription>
              Simula o fluxo completo onde o usuário tem nível Ouro e assina com sucesso.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <GovBrSignatureButton
              govBrConfig={mockGovBrConfig}
              documentId="doc-1"
              documentBuffer={mockBuffer}
              documentName="Relatorio_Mock.pdf"
              mockMode="success"
              onSuccess={handleSuccess}
              onError={handleError}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
            />
          </CardContent>
        </Card>

        {/* Teste 2: Nível Insuficiente (Bronze) */}
        <Card className="border-amber-200">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-amber-700">
              <ShieldAlert className="h-5 w-5" />
              Cenário: Nível Bronze
            </CardTitle>
            <CardDescription>
              Simula o bloqueio de usuário que possui conta Bronze (não apta para assinatura).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <GovBrSignatureButton
              govBrConfig={mockGovBrConfig}
              documentId="doc-2"
              documentBuffer={mockBuffer}
              documentName="Relatorio_Mock.pdf"
              mockMode="nivel_insuficiente"
              onSuccess={handleSuccess}
              onError={handleError}
              className="w-full bg-[#1351b4] hover:bg-[#0c326f] text-white"
            />
          </CardContent>
        </Card>

        {/* Teste 3: CPF Inválido */}
        <Card className="border-rose-200">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-rose-700">
              <AlertCircle className="h-5 w-5" />
              Cenário: CPF Inválido
            </CardTitle>
            <CardDescription>
              Simula o erro retornado quando o CPF está cancelado, nulo ou titular falecido.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <GovBrSignatureButton
              govBrConfig={mockGovBrConfig}
              documentId="doc-3"
              documentBuffer={mockBuffer}
              documentName="Relatorio_Mock.pdf"
              mockMode="cpf_invalido"
              onSuccess={handleSuccess}
              onError={handleError}
              variant="outline"
              className="w-full border-rose-200 hover:bg-rose-50 text-rose-700"
            />
          </CardContent>
        </Card>

        {/* Teste 4: Erro Genérico */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <Fingerprint className="h-5 w-5" />
              Cenário: Erro Desconhecido
            </CardTitle>
            <CardDescription>
              Simula uma falha de rede ou timeout durante a comunicação com a API do ITI.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <GovBrSignatureButton
              govBrConfig={mockGovBrConfig}
              documentId="doc-4"
              documentBuffer={mockBuffer}
              documentName="Relatorio_Mock.pdf"
              mockMode="error"
              onSuccess={handleSuccess}
              onError={handleError}
              variant="secondary"
              className="w-full"
            />
          </CardContent>
        </Card>
      </div>

      <Separator className="my-8" />
      
      <div className="text-sm text-muted-foreground p-4 bg-muted/50 rounded-lg">
        <strong>Nota de Desenvolvimento:</strong> Esta página utiliza a propriedade <code>mockMode</code> injetada temporariamente no componente <code>GovBrSignatureButton</code> para emular delays de rede e transição de status do hook interno, sem disparar redirecionamentos reais do protocolo OAuth 2.0.
      </div>
    </div>
  );
}
