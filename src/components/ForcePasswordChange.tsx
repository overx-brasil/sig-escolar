import { useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Lock, ShieldAlert } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface Props {
  open: boolean;
  onChanged: () => void;
}

export function ForcePasswordChange({ open, onChanged }: Props) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const checks = useMemo(() => ({
    minLength: newPassword.length >= 8,
    hasUpper: /[A-Z]/.test(newPassword),
    hasNumber: /[0-9]/.test(newPassword),
    hasSpecial: /[!@#$%^&*(),.?":{}|<>]/.test(newPassword),
    matches: newPassword === confirmPassword && newPassword.length > 0,
  }), [newPassword, confirmPassword]);

  const allValid = Object.values(checks).every(Boolean);
  const strengthLevel = [checks.minLength, checks.hasUpper, checks.hasNumber, checks.hasSpecial].filter(Boolean).length;

  const { user, refreshProfile } = useAuth();

  const handleSubmit = async () => {
    if (!allValid) return;
    setLoading(true);
    try {
      // Bypass para o Modo de Demonstração (Local)
      if (sessionStorage.getItem("sig_mock_session") === "true") {
        toast.success("Senha simulada atualizada (Modo Dev)");
        onChanged();
        return;
      }

      if (!user) throw new Error("Usuário não autenticado");

      const { error } = await supabase.auth.updateUser({
        password: newPassword,
        data: { must_change_password: false },
      });
      if (error) throw error;
      
      // Atualizar perfil no banco para remover flag se necessário (opcional se metadata for suficiente)
      await supabase.from("profiles").update({ 
        terms_accepted: true // Usando como exemplo de flag que pode ser resetada
      }).eq("id", user.id);

      toast.success("Senha atualizada com sucesso!");
      await refreshProfile();
      onChanged();
    } catch (e: any) {
      console.error("Erro ao alterar senha:", e);
      toast.error("Erro ao alterar senha: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="max-w-md" onPointerDownOutside={e => e.preventDefault()} onEscapeKeyDown={e => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-yellow-500" />
            Troca de Senha Obrigatória
          </DialogTitle>
          <DialogDescription>
            Você está usando uma senha temporária. Por segurança, defina uma nova senha para continuar.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Nova senha</label>
            <Input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} className="h-12" />
          </div>
          <div>
            <label className="text-sm font-medium">Confirmar nova senha</label>
            <Input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className="h-12" />
          </div>

          <div className="h-2 rounded-full bg-muted overflow-hidden">
            <div className={`h-full transition-all ${strengthLevel <= 1 ? "bg-red-500 w-1/4" : strengthLevel <= 2 ? "bg-yellow-500 w-2/4" : strengthLevel <= 3 ? "bg-yellow-500 w-3/4" : "bg-green-500 w-full"}`} />
          </div>

          <div className="space-y-1 text-sm">
            <p className={checks.minLength ? "text-green-600" : "text-muted-foreground"}>{checks.minLength ? "✅" : "❌"} Mínimo 8 caracteres</p>
            <p className={checks.hasUpper ? "text-green-600" : "text-muted-foreground"}>{checks.hasUpper ? "✅" : "❌"} Uma letra maiúscula</p>
            <p className={checks.hasNumber ? "text-green-600" : "text-muted-foreground"}>{checks.hasNumber ? "✅" : "❌"} Um número</p>
            <p className={checks.hasSpecial ? "text-green-600" : "text-muted-foreground"}>{checks.hasSpecial ? "✅" : "❌"} Um caractere especial</p>
            <p className={checks.matches ? "text-green-600" : "text-muted-foreground"}>{checks.matches ? "✅" : "❌"} Senhas conferem</p>
          </div>

          <Button onClick={handleSubmit} disabled={!allValid || loading} className="w-full h-12">
            <Lock className="h-4 w-4 mr-1" />
            {loading ? "Salvando..." : "Definir Nova Senha"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
