import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { ShieldCheck, Loader2 } from 'lucide-react';
import { MSG } from '@/lib/humanMessages';
import QRCode from 'qrcode';

export function TwoFactorSetup() {
  const [loading, setLoading] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [factorId, setFactorId] = useState<string | null>(null);
  const [code, setCode] = useState('');

  const startEnrollment = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        issuer: 'SigEscolar',
        friendlyName: 'Dispositivo Principal',
      });

      if (error) throw error;

      setFactorId(data.id);
      const url = await QRCode.toDataURL(data.totp.qr_code);
      setQrCodeUrl(url);
    } catch (err) {
      toast.error(MSG.SERVER_ERROR);
    } finally {
      setLoading(false);
    }
  };

  const verifyEnrollment = async () => {
    if (!factorId) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code,
      });

      if (error) throw error;

      toast.success("Autenticação em duas etapas ativada! ✓");
      // Atualizar perfil
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase
          .from('profiles')
          .update({
            two_factor_enabled: true,
            two_factor_secret: secret
          })
          .eq('id', user.id);
      }
      
      window.location.reload();
    } catch (err) {
      toast.error("Código inválido. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 bg-white/5 backdrop-blur-xl border border-white/10 rounded-[2rem] space-y-6 max-w-md mx-auto">
      <div className="text-center space-y-2">
        <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-4">
          <ShieldCheck className="h-8 w-8 text-primary" />
        </div>
        <h3 className="text-xl font-black text-white">Segurança em Duas Etapas</h3>
        <p className="text-white/40 text-sm">Proteja sua conta institucional com um código extra.</p>
      </div>

      {!qrCodeUrl ? (
        <Button 
          onClick={startEnrollment} 
          className="w-full h-14 bg-primary hover:bg-primary-dark text-white rounded-2xl font-black text-xs uppercase tracking-widest"
          disabled={loading}
        >
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Configurar 2FA agora"}
        </Button>
      ) : (
        <div className="space-y-6 animate-in fade-in zoom-in duration-500">
          <div className="bg-white p-4 rounded-2xl flex justify-center">
            <img src={qrCodeUrl} alt="QR Code 2FA" className="w-48 h-48" />
          </div>
          <p className="text-white/60 text-xs text-center">
            Escaneie o código acima com o Google Authenticator ou similar.
          </p>
          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase tracking-widest text-white/30 ml-1">Código de 6 dígitos</Label>
            <Input 
              value={code} 
              onChange={(e) => setCode(e.target.value)}
              placeholder="000000"
              className="h-14 bg-white/[0.02] border-white/5 rounded-2xl text-center text-xl font-black tracking-[0.5em] text-white"
            />
          </div>
          <Button 
            onClick={verifyEnrollment} 
            className="w-full h-14 bg-primary hover:bg-primary-dark text-white rounded-2xl font-black text-xs uppercase tracking-widest"
            disabled={loading || code.length < 6}
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Confirmar e Ativar"}
          </Button>
        </div>
      )}
    </div>
  );
}
