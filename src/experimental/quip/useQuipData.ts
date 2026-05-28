import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface QuipNode {
  name: string;
  status: "online" | "offline" | "mining";
  latency: string;
  security: string;
}

export interface CarbonWallet {
  balance: number;
  totalMinted: number;
  miningPower: string;
  marketValueBRL: number;
  history: Array<{
    date: string;
    type: "MINT" | "TRANSFER" | "REDEEM";
    amount: number;
    desc: string;
  }>;
}

export function useQuipNetworkStatus() {
  const isMock = sessionStorage.getItem("sig_mock_session") === "true";

  return useQuery({
    queryKey: ["quip-network-status", isMock],
    queryFn: async () => {
      if (isMock) {
        return {
          status: "online",
          secureNodes: 42,
          interlocks24h: 1242045,
          uptime: "99.98%",
          threatLevel: "Low",
          nodes: [
            { name: "Escola Municipal A", status: "online", latency: "12ms", security: "High (PQC)" },
            { name: "Centro de Educação B", status: "online", latency: "18ms", security: "High (PQC)" },
            { name: "Secretaria de Educação", status: "mining", latency: "5ms", security: "Quantum Intact" },
            { name: "Node Rural C", status: "online", latency: "45ms", security: "Stable" },
          ]
        };
      }

      const { data: nodes, error } = await supabase
        .from("school_nodes")
        .select("*");
      
      if (error) throw error;

      return {
        status: "online",
        secureNodes: nodes?.length || 0,
        interlocks24h: 0, // No real ledger yet
        uptime: "100%",
        threatLevel: "Low",
        nodes: nodes || []
      };
    }
  });
}

export function useCarbonTokens(ownerId?: string) {
  const isMock = sessionStorage.getItem("sig_mock_session") === "true";

  return useQuery({
    queryKey: ["carbon-tokens", ownerId, isMock],
    queryFn: async (): Promise<CarbonWallet | null> => {
      if (isMock) {
        return {
          balance: 1245.85,
          totalMinted: 5000.00,
          miningPower: "98.2%",
          marketValueBRL: 15420.00,
          history: [
            { date: "2024-04-01", type: "MINT", amount: 12.5, desc: "Economia Transporte" },
            { date: "2024-03-28", type: "TRANSFER", amount: -5.0, desc: "Taxa Governança" }
          ]
        };
      }

      if (!ownerId) return null;

      const { data, error } = await supabase
        .from("carbon_tokens")
        .select("*")
        .eq("owner_id", ownerId)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      
      // Map DB record to CarbonWallet interface if needed, or return null
      if (!data) return null;
      
      return {
        balance: Number(data.balance),
        totalMinted: Number(data.total_minted || 0),
        miningPower: "100%",
        marketValueBRL: Number(data.balance) * 12.4, // Mock current rate
        history: [] // DB history would come from carbon_transactions
      };
    }
  });
}

export function useQuantumCredentials(studentId?: string) {
  const isMock = sessionStorage.getItem("sig_mock_session") === "true";

  return useQuery({
    queryKey: ["quantum-credentials", studentId, isMock],
    queryFn: async () => {
      if (isMock) {
        return [
          {
            id: "qc-1",
            student_name: "ALUNO DEMONSTRAÇÃO QUIP",
            credential_type: "Diploma",
            issue_date: "2024-04-04",
            pqc_commitment_hash: "q6e84d32f1a5b9c8d7e6f54321098765432109876543210987654321098765432"
          }
        ];
      }

      let query = supabase.from("quip_credentials").select("*");
      if (studentId) query = query.eq("student_id", studentId);
      
      const { data, error } = await query;
      if (error) throw error;
      return data;
    }
  });
}
