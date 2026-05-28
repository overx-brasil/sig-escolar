import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

/**
 * CredentialVault
 * UI for Master users to store and view API credentials (tokens) securely in Supabase Vault.
 * Uses the RPC `upsert_gov_api_secret` (assumed to exist) which encrypts the secret server‑side.
 */
export default function CredentialVault({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [service, setService] = useState('');
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!service || !token) {
      toast.error('Preencha serviço e token.');
      return;
    }
    setLoading(true);
    const { error } = await supabase.rpc('upsert_gov_api_secret', {
      service_name: service,
      secret: token,
    });
    setLoading(false);
    if (error) {
      console.error(error);
      toast.error('Falha ao salvar credencial.');
    } else {
      toast.success('Credencial salva com sucesso.');
      setService('');
      setToken('');
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-slate-900 text-white">
        <DialogHeader>
          <DialogTitle className="text-xl font-black uppercase tracking-wider">Cofre de Credenciais</DialogTitle>
          <DialogDescription className="text-sm text-slate-400">
            Armazene tokens de APIs federais (SERPRO, Conecta Gov.br, etc.) de forma criptografada.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 mt-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Serviço</label>
            <Input value={service} onChange={e => setService(e.target.value)} placeholder="ex: siconfi" />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Token (secreto)</label>
            <Input type="password" value={token} onChange={e => setToken(e.target.value)} placeholder="token aqui" />
          </div>
          <div className="flex justify-end gap-2 mt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>Cancelar</Button>
            <Button onClick={handleSave} disabled={loading}>Salvar</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
