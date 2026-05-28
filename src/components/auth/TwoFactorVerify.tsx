import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { ShieldAlert, Loader2 } from 'lucide-react';

export function TwoFactorVerify({ factorId, onVerified }: { factorId: string, onVerified: () => void }) {
  const [loading, setLoading] = useState(false);
  const [code, setCode] = useState('');

  const verify = async () => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code,
      });

      if (error) throw error;
      toast.success("Verificado! ✓");
      onVerified();
    } catch (err) {
      toast.error("Código inválido. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-10 bg-white/[0.03] backdrop-blur-2xl border border-white/10 rounded-[3rem] shadow-3xl space-y-8 max-w-[400px] w-full animate-in fade-in slide-in-from-bottom-8 duration-700">
      <div className="text-center space-y-4">
        <div className="w-20 h-20 bg-primary/20 rounded-[2rem] flex items-center justify-center mx-auto shadow-inner border border-white/10">
          <ShieldAlert className="h-10 w-10 text-primary" />
        </div>
        <div>
          <h2 className="text-3xl font-black text-white tracking-tighter">Segunda Etapa</h2>
          <p className="text-white/40 text-sm font-medium mt-1">Informe o código gerado no seu aplicativo de segurança.</p>
        </div>
      </div>

      <div className="space-y-6">
        <div className="space-y-2">
          <Label className="text-[10px] font-black uppercase tracking-widest text-white/30 ml-1">Código de 6 dígitos</Label>
          <Input 
            value={code} 
            onChange={(e) => setCode(e.target.value)}
            placeholder="000000"
            className="h-16 bg-white/[0.02] border-white/5 rounded-2xl text-center text-3xl font-black tracking-[0.5em] text-white focus:ring-primary/20 transition-all"
          />
        </div>

        <Button 
          onClick={verify} 
          className="w-full h-16 bg-primary hover:bg-primary-dark text-white rounded-[2rem] font-black text-xs uppercase tracking-[0.3em] shadow-premium transition-all"
          disabled={loading || code.length < 6}
        >
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Verificar Identidade"}
        </Button>
      </div>

      <p className="text-[10px] text-center text-white/20 font-black uppercase tracking-widest">
        Sistema de Segurança Camada 7
      </p>
    </div>
  );
}
