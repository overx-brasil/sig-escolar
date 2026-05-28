import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

type GovApiName = "cpf" | "cep" | "cadunico" | "pcd" | "cnpj" | "bpc" | "cadunico_indicadores" | "cadunico_familia" | "faixa_renda" | "cns" | "siconfi";

const FUNCTION_MAP: Record<GovApiName, string> = {
  cpf: "gov-cpf-validate",
  cep: "gov-cep-lookup",
  cadunico: "gov-cadunico-check",
  pcd: "gov-pcd-check",
  cnpj: "gov-cnpj-lookup",
  bpc: "gov-bpc-check",
  cadunico_indicadores: "gov-cadunico-indicadores",
  cadunico_familia: "gov-cadunico-familia",
  faixa_renda: "gov-faixa-renda",
  cns: "gov-cns-lookup",
  siconfi: "gov-siconfi-lookup",
};

export function useGovApi(apiName: GovApiName) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const invoke = async (body: Record<string, string>) => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke(FUNCTION_MAP[apiName], { body });
      if (fnError) throw new Error(fnError.message);
      if (!data?.success && data?.error) {
        setError(data.error);
        return { success: false, error: data.error, data: data.data, source: data.source };
      }
      setResult(data.data);
      return { success: true, data: data.data, source: data.source };
    } catch (err: any) {
      const msg = err.message || "Erro ao consultar API";
      setError(msg);
      return { success: false, error: msg };
    } finally {
      setLoading(false);
    }
  };

  return { invoke, loading, result, error, reset: () => { setResult(null); setError(null); } };
}
