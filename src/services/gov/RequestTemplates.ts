/**
 * RequestTemplates — Biblioteca de Modelos de Solicitação e Canais Oficiais
 * para desbloquear APIs federativas (MEC, FNDE, Tesouro, etc.).
 */

export interface APIRequestTemplate {
  service: string;
  body: string;
  channel: string;
  contact: string;
  subject: string;
  instructions: string;
}

export const API_REQUEST_TEMPLATES: Record<string, APIRequestTemplate> = {
  SIMEC: {
    service: "SIMEC (MEC)",
    subject: "Solicitação de Acesso às APIs do SIMEC/PAR/PDDE",
    channel: "Sistema Eletrônico de Informações (SEI/MEC)",
    contact: "suporte.simec@mec.gov.br",
    instructions: "O pedido deve ser protocolado via SEI pelo Prefeito ou Secretário de Educação, solicitando as chaves de integração para o Sistema de Gestão Escolar v2.0.",
    body: `Ao Ministério da Educação (MEC)
Coordenação-Geral de Monitoramento e Controle

Assunto: Solicitação de Credenciais de Integração de Dados

Prezados,

O Município de [NOME_MUNICIPIO]/[UF], por intermédio da Secretaria Municipal de Educação, solicita as credenciais (tokens/chaves de API) para integração do nosso sistema de gestão (SigEscolar-v2.0) com os módulos PAR, PDDE e Obras 2.0 do SIMEC.

Esta integração visa garantir a conformidade estratégica, a transparência na prestação de contas e a otimização da captação de recursos federais.

Dados para Cadastro:
CNPJ da Prefeitura: [CNPJ_PREFEITURA]
Secretário(a) de Educação: [NOME_SECRETARIO]
Responsável Técnico: [NOME_RESP_TECNICO]

Atenciosamente,
[NOME_PREFEITO]
Prefeito Municipal`
  },
  SICONFI: {
    service: "SICONFI (Tesouro Nacional)",
    subject: "Cadastro de Gestor / Chave de API Siconfi",
    channel: "Portal Siconfi",
    contact: "siconfi@tesouro.gov.br",
    instructions: "O cadastro deve ser feito pelo Titular do Poder Executivo no Portal Siconfi, gerando o token de acesso para leitura de DCA e RREO.",
    body: `Ao Tesouro Nacional (STN)
Coordenação de Informações Contábeis e Fiscais

Solicitamos a liberação de acesso de leitura para integração automatizada via WebService Siconfi. A intenção é monitorar o cumprimento do Mínimo Constitucional em Educação (MDE) em tempo real através do ecossistema SigEscolar v2.0.

Município: [NOME_MUNICIPIO]/[UF]
CNPJ: [CNPJ_PREFEITURA]

Cordialmente,
Secretaria Municipal de Educação`
  },
  GOV_BR: {
    service: "Assinatura Gov.br",
    subject: "Integração de Assinatura Avançada Eletrônica",
    channel: "Portal Gov.br / Certificado ICP-Brasil",
    contact: "atendimento@itinerante.fazenda.gov.br",
    instructions: "É necessário possuir o Selo Ouro no Gov.br da instituição ou um Certificado Digital ICP-Brasil Tipo A1/A3 válido para assinar ofícios e documentos de auditoria.",
    body: `Solicitação de vínculo de Ente Público para Assinatura Eletrônica Avançada.

O Município de [NOME_MUNICIPIO] requer o setup de integração para que os gestores escolares possam assinar as atas de recebimento de merenda e conselhos via sistema SigEscolar-v2.0 com fé pública através da ponte Gov.br.`
  },
  PNCP: {
    service: "PNCP (Portal de Compras Públicas)",
    subject: "Token de Integração de Compras e Licitações",
    channel: "Portal Nacional de Contratações Públicas",
    contact: "suporte.pncp@gestao.gov.br",
    instructions: "Solicite o token de desenvolvedor para que o SigEscolar possa publicar automaticamente os editais de licitação de materiais escolares.",
    body: `Solicitação de Token de Publicação PNCP (API).

Prefeitura Municipal de [NOME_MUNICIPIO]
Setor de Compras e Licitações

Solicitamos acesso à API de publicação do PNCP para sincronização com nosso módulo de Patrimônio e Finanças.`
  }
};
