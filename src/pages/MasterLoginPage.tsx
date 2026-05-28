import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { 
  ShieldAlert, 
  Terminal, 
  Lock, 
  Loader2, 
  Cpu, 
  ShieldCheck, 
  Zap,
  Activity,
  Globe,
  Boxes
} from "lucide-react";
import { PageTransition } from "@/components/ui/page-transition";

export default function MasterLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [securityLevel, setSecurityLevel] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setInterval(() => {
      setSecurityLevel(s => (s + 1) % 100);
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  const handleMasterLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // Mock bypass for dev access
    const isDev = (email.toLowerCase().trim() === "dev@sigescolar.com" || email.toLowerCase().trim() === "super_master@sigescolar.com") && (password.trim() === "admin123" || password.trim() === "admin");
    if (isDev) {
      sessionStorage.setItem("sig_mock_role", "super_master");
      toast.success("ACESSO MASTER AUTORIZADO");
      setTimeout(() => {
        window.location.href = "/super-admin";
      }, 500);
      return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setLoading(false);
      toast.error("FALHA NA AUTENTICAÇÃO DE NÍVEL 7");
    } else {
      // Check if user has admin/dev role
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();

      if (profile?.role === "desenvolvedor" || profile?.role === "super_master") {
        toast.success("PROTOCOLO DE ACESSO EXECUTADO");
        navigate("/super-admin");
      } else {
        setLoading(false);
        toast.error("ACESSO NEGADO: PRIVILÉGIOS INSUFICIENTES");
        await supabase.auth.signOut();
      }
    }
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-[#050505] text-white font-mono flex items-center justify-center p-6 relative overflow-hidden">
        {/* Cyber Background */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-transparent pointer-events-none" />
        
        {/* Animated Orbs */}
        <div className="absolute top-1/4 -left-20 w-96 h-96 bg-primary/20 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-indigo-600/20 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '2s' }} />

        <div className="w-full max-w-md relative z-10 space-y-8">
          {/* Top Branding */}
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-black border-2 border-primary/30 rounded-none relative group">
              <div className="absolute inset-0 bg-primary/10 animate-pulse" />
              <ShieldAlert className="h-10 w-10 text-primary relative z-10" />
            </div>
            <div className="space-y-1">
              <h1 className="text-3xl font-black tracking-[0.3em] uppercase">Matrix Access</h1>
              <p className="text-[10px] text-primary font-black uppercase tracking-[0.5em] animate-pulse">Security Level 7 Restricted</p>
            </div>
          </div>

          {/* Login Form */}
          <form onSubmit={handleMasterLogin} className="space-y-6 bg-white/[0.02] border border-white/5 p-8 backdrop-blur-3xl relative">
             <div className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-primary" />
             <div className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-primary" />
             <div className="absolute bottom-0 left-0 w-2 h-2 border-b-2 border-l-2 border-primary" />
             <div className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-primary" />

             <div className="space-y-2">
                <Label className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-500">Identity Identifier</Label>
                <div className="relative">
                  <Terminal className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/40" />
                  <Input 
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="bg-black border-white/10 rounded-none pl-10 h-12 text-xs focus:border-primary/50 transition-all uppercase tracking-widest placeholder:text-white/5"
                    placeholder="ADMIN_ROOT_@SIG"
                    required
                  />
                </div>
             </div>

             <div className="space-y-2">
                <Label className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-500">Encryption Key</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/40" />
                  <Input 
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-black border-white/10 rounded-none pl-10 h-12 text-xs focus:border-primary/50 transition-all tracking-[0.5em] placeholder:text-white/5"
                    placeholder="••••••••"
                    required
                  />
                </div>
             </div>

             <div className="pt-4">
                <Button 
                  type="submit" 
                  disabled={loading}
                  className="w-full h-14 bg-primary hover:bg-primary/90 text-white rounded-none font-black text-xs uppercase tracking-[0.3em] transition-all relative overflow-hidden group"
                >
                  {loading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      Execute Authorization <Zap className="ml-2 h-4 w-4 fill-white" />
                    </>
                  )}
                </Button>
             </div>
          </form>

          {/* System Info */}
          <div className="grid grid-cols-3 gap-4">
             {[
               { icon: Cpu, label: "Neural", value: "Active" },
               { icon: Activity, label: "Pulse", value: "98.2%" },
               { icon: ShieldCheck, label: "Vault", value: "Locked" }
             ].map((item, i) => (
               <div key={i} className="bg-white/[0.02] border border-white/5 p-3 flex flex-col items-center justify-center space-y-1">
                 <item.icon className="h-3 w-3 text-slate-500" />
                 <span className="text-[8px] font-black text-slate-600 uppercase">{item.label}</span>
                 <span className="text-[9px] font-black text-white">{item.value}</span>
               </div>
             ))}
          </div>

          <div className="flex items-center justify-between px-2">
             <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[8px] font-black text-emerald-500/50 uppercase tracking-widest italic">Global Node: Brumado_BA</span>
             </div>
             <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Build 2026.4.28</span>
          </div>
        </div>

        {/* Floating Icons Decal */}
        <Globe className="absolute -bottom-20 -left-20 h-80 w-80 text-white/[0.02] pointer-events-none" />
        <Boxes className="absolute -top-20 -right-20 h-80 w-80 text-white/[0.02] pointer-events-none" />
      </div>
    </PageTransition>
  );
}
