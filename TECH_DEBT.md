# Technical Debt - SIG Escolar V.2.0

## 1. Supabase Type Inconsistencies (P1)
**Status:** Ongoing
**Description:** Multiple services reference tables and RPCs that are not present in the currently generated `src/integrations/supabase/types.ts`.
**Workaround:** Temporary use of `(supabase as any)` and `any` casting in:
- `src/services/quip/QuipCoreServices.ts`
- `src/services/gov/ProsperityDataEngine.ts`
- `src/services/quip/CarbonTokenService.ts`

**Missing Entities:**
- Tables: `carbon_tokens`, `quip_credentials`, `municipio_educacao`, `compliance_discrepancies`, `rotas_rurais`, `fornecedores_merenda`, `pncp_reference`.
- RPCs: `get_gov_api_secret`, `get_carbon_metrics`.

**Action Plan:**
1. Synchronize Supabase schema with the production/staging database.
2. Regenerate TypeScript types using `supabase gen types`.
3. Refactor services to remove `any` casting.

## 2. Unused Code Cleanup (P1-B Complete)
**Status:** Resolved
**Description:** High volume of `TS6133` (unused imports/variables) was cleaned up using automated scripts.
**Caveat:** Some regressions (missing icons) were manually fixed. Future cleanups should be done via `eslint --fix` or specialized tools.

## 3. Bundle Size Optimization (P1-B Ongoing)
**Status:** Target < 500kB
**Current Status:** ~576kB (Main chunk)
**Strategy:** 
- Lazy loading implemented for all main routes in `App.tsx`.
- Need to audit large libraries (e.g., `lucide-react`, `recharts`, `framer-motion`) for tree-shaking efficiency.

## 4. Test Mocks Reliability
**Status:** Improved
**Description:** Some tests were using static calls for instance methods or outdated table names.
**Action taken:** Fixed `ProsperityDataEngine.test.ts`, `AuthContext.test.tsx`, and `useSignedPhotoUrl.test.tsx`.
