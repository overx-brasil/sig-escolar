# 🔧 INSTRUÇÕES DE IMPLEMENTAÇÃO - Separação GHG vs ODS

> **Data:** 7 de abril de 2026  
> **Base:** EAP SIGEscolar - Diagnóstico Técnico #1  
> **Arquivos criados:** ✅ `esg-separation.ts`, `GHGInventory.tsx`, `ODSAlignment.tsx`

---

## 📋 RESUMO DO TRABALHO FEITO

### ✅ Arquivos Criados

1. **`src/lib/esg-separation.ts`**
   - Define claramente os 12 fatores GHG (auditáveis SBCE)
   - Define os 5 ODS relevantes (política pública)
   - Utilitários para separação técnica
   - Documentação das fontes normativas

2. **`src/components/esg/GHGInventory.tsx`**
   - Componente completo de Inventário GHG
   - Separado por Escopos 1, 2 e 3
   - Inputs para dados de entrada
   - Alerta de separação técnica

3. **`src/components/esg/ODSAlignment.tsx`**
   - Componente de Alinhamento ODS
   - Cards para cada ODS
   - Progresso das metas
   - Documentação de referência

---

## 🔄 PRÓXIMOS PASSOS (Para finalizar a separação)

### Passo 1: Atualizar ESGPage.tsx

Substituir as imports no topo do arquivo:

```typescript
// REMOVER:
import { CarbonTokenService } from "@/services/quip/QuipCoreServices";
import { QuipSecurityPanel } from "@/components/quip/QuipSecurityPanel";
import { QuipLedger } from "@/components/quip/QuipLedger";
import { ESGRevenueDashboard } from "@/components/quip/ESGRevenueDashboard";
import { useCarbonTokens } from "@/hooks/useQuipData";

// ADICIONAR:
import { GHGInventory } from "@/components/esg/GHGInventory";
import { ODSAlignment } from "@/components/esg/ODSAlignment";
```

### Passo 2: Substituir Tabs

No arquivo `ESGPage.tsx`, localizar a seção `<Tabs>` e substituir:

```tsx
// ANTES:
<Tabs defaultValue="registry" className="w-full space-y-10">
  <TabsList>
    <TabsTrigger value="registry">Registro de Ativos</TabsTrigger>
    <TabsTrigger value="tokens">Tokens SIG-C</TabsTrigger>
    <TabsTrigger value="revenue">Receita & Alocação</TabsTrigger>
    <TabsTrigger value="overview">Performance ESG</TabsTrigger>
    <TabsTrigger value="ods">Metas ODS (ONU)</TabsTrigger>
    <TabsTrigger value="carbon">Certificação SICAR</TabsTrigger>
  </TabsList>

// DEPOIS:
<Tabs defaultValue="inventario-ghg" className="w-full space-y-10">
  <TabsList>
    <TabsTrigger value="inventario-ghg">
      <TreePine className="h-4 w-4" /> Inventário GHG
    </TabsTrigger>
    <TabsTrigger value="ods-alinhamento">
      <Globe className="h-4 w-4" /> Alinhamento ODS
    </TabsTrigger>
    <TabsTrigger value="overview">Performance ESG</TabsTrigger>
    <TabsTrigger value="carbon">Certificação SICAR</TabsTrigger>
  </TabsList>
```

### Passo 3: Adicionar Conteúdo das Tabs

```tsx
<TabsContent value="inventario-ghg">
  <GHGInventory schoolId={schoolId || undefined} year={selectedYear} />
</TabsContent>

<TabsContent value="ods-alinhamento">
  <ODSAlignment schoolId={schoolId || undefined} year={selectedYear} />
</TabsContent>
```

---

## 📊 ESTRUTURA FINAL DO MÓDULO ESG

```
/esg
├── /inventario-ghg          # 12 fatores de emissão (auditável SBCE)
│   ├── Escopo 1: Diesel, GLP, Gerador, Refrigerantes
│   ├── Escopo 2: Energia Elétrica
│   └── Escopo 3: Transporte, Alimentos, Papel, Água, Resíduos, Viagens, Construção
├── /ods-alinhamento         # Objetivos de Desenvolvimento Sustentável (política pública)
│   ├── ODS 4: Educação de Qualidade
│   ├── ODS 7: Energia Limpa e Acessível
│   ├── ODS 11: Cidades e Comunidades Sustentáveis
│   ├── ODS 12: Consumo e Produção Responsáveis
│   └── ODS 13: Ação Contra Mudança Global do Clima
├── /performance             # Dashboard ESG consolidado
└── /certificacao            # Selo ESG com critérios técnicos
```

---

## ✅ VERIFICAÇÃO FINAL

Após implementar, verificar:

- [ ] Inventário GHG e ODS estão em tabs separadas
- [ ] Cada tab tem cor diferente (verde para GHG, azul para ODS)
- [ ] Alertas de separação técnica visíveis em ambas as tabs
- [ ] 12 fatores GHG listados com escopos corretos
- [ ] 5 ODS listados com metas da ONU
- [ ] Quip Network removido da interface principal
- [ ] Build passando sem erros
- [ ] Testes passando

---

**Status:** ⏳ **AGUARDANDO IMPLEMENTAÇÃO MANUAL**  
**Arquivos base criados:** ✅  
**Documentação completa:** ✅
