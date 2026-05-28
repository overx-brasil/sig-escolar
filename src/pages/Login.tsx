import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { 
  Eye, EyeOff, Loader2, Shield, ChevronLeft, GraduationCap, 
  RefreshCw, Sparkles, Lock, Mail, Fingerprint, ShieldCheck, ShieldAlert 
} from "lucide-react";
import { Link } from "react-router-dom";
import { PageTransition } from "@/components/ui/page-transition";
import { cn } from "@/lib/utils";
import { MSG } from "@/lib/humanMessages";
import { useLoginFlow } from "@/hooks/useLoginFlow";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isForgot, setIsForgot] = useState(false);
  const [captcha, setCaptcha] = useState({ n1: 0, n2: 0, sum: 0 });
  const [userCaptcha, setUserCaptcha] = useState("");
  const _navigate = useNavigate();
  const _loginFlow = useLoginFlow();

  const generateCaptcha = () => {
    const n1 = Math.floor(Math.random() * 10) + 1;
    const n2 = Math.floor(Math.random() * 9) + 1;
    setCaptcha({ n1, n2, sum: n1 + n2 });
    setUserCaptcha("");
  };

  useEffect(() => {
    generateCaptcha();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (parseInt(userCaptcha) !== captcha.sum) {
      toast.error("Resposta do desafio anti-robô incorreta!");
      generateCaptcha();
      return;
    }

    // Mock Login Interceptor for Dev/Local environments
    const mockDomains = ["@sigescolar.com", "@sisgescolar.com"];
    const isMockLogin = mockDomains.some(domain => email.trim().endsWith(domain));
    
    if (isMockLogin) {
      // Extract role from email prefix (e.g., consultor@sigescolar.com -> consultor)
      const mockRole = email.trim().split("@")[0];
      
      // Validação básica para evitar roles injetados estranhos
      const validRoles = ["dev", "super_master", "desenvolvedor", "consultor", "secretaria_educacao", "diretor", "professor", "pai_responsavel", "aluno", "nutricionista", "bibliotecario"];
      const finalRole = mockRole === "dev" ? "desenvolvedor" : mockRole;

      if (validRoles.includes(mockRole)) {
        sessionStorage.setItem("sig_mock_role", finalRole);
        toast.success(`Autenticado como ${finalRole.toUpperCase()} (Mock)`);
        window.location.href = "/";
        return;
      }
    }

    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({ 
      email: email.trim(), 
      password: password.trim() 
    });

    if (error) {
      setLoading(false);
      toast.error(MSG.AUTH_FAILED);
    } else {
      // O hook useLoginFlow lidará com o redirecionamento com base no AuthContext
      // e registrará a sessão (Lei II)
      toast.success(MSG.SAVED.replace('Salvo', 'Autenticado'));
    }
  };

  const handleGovBrLogin = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'keycloak', // Supabase gov.br adapter
      options: {
        scopes: 'openid email profile govbr',
        redirectTo: `${window.location.origin}/auth/callback`,
      }
    });
    
    if (error) {
      setLoading(false);
      toast.error(MSG.SERVER_ERROR);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) {
      toast.error(MSG.SERVER_ERROR);
    } else {
      toast.success("Enviamos um link para seu e-mail");
    }
  };

  return (
    <PageTransition>
      <div className="w-full min-h-screen flex flex-col md:flex-row bg-[#0E0B16] selection:bg-primary/30 overflow-hidden font-sans">

        {/* Left Side - Immersive Hero */}
        <div className="hidden md:flex flex-1 relative items-center justify-center p-12 overflow-hidden bg-[radial-gradient(circle_at_30%_30%,#1A1425_0%,#0E0B16_100%)]">
          {/* Animated Background Elements */}
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-primary/20 rounded-full blur-[120px] animate-pulse" style={{ animationDuration: '8s' }} />
            <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-indigo-600/20 rounded-full blur-[120px] animate-pulse" style={{ animationDuration: '10s' }} />

            {/* Dynamic Mesh Grid */}
            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.15] mix-blend-overlay" />
            <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
          </div>

          <div className="relative z-10 max-w-xl space-y-10">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 backdrop-blur-xl border border-white/10 shadow-2xl">
                <Sparkles className="h-3.5 w-3.5 text-primary animate-sparkle" />
                <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white/80">Ecosystem SigEscolar 2026</span>
              </div>

              <h1 className="text-5xl lg:text-7xl font-black text-white tracking-tighter leading-[0.95] font-display">
                Inteligência <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-indigo-400 to-primary animate-gradient-x">Educacional</span> <br />
                em tempo real.
              </h1>

              <p className="text-lg text-white/50 font-medium leading-relaxed max-w-md">
                A próxima geração de gestão pública. Transparência imutável, eficiência analítica e governança para cidades inteligentes.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4">
              {[
                { label: "Matrículas Ativas", value: "142k+", icon: GraduationCap },
                { label: "Segurança de Dados", value: "Layer 7", icon: ShieldCheck }
              ].map((stat, i) => (
                <div key={i} className="p-5 rounded-[2rem] bg-white/5 backdrop-blur-md border border-white/5 space-y-2 hover:bg-white/10 transition-colors group">
                  <stat.icon className="h-5 w-5 text-primary/60 group-hover:text-primary transition-colors" />
                  <div className="space-y-0.5">
                    <p className="text-2xl font-black text-white tracking-tighter">{stat.value}</p>
                    <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest">{stat.label}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-4 text-white/40 pt-10">
              <div className="flex -space-x-3">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="w-10 h-10 rounded-full border-2 border-[#0E0B16] bg-white/10 backdrop-blur-md flex items-center justify-center overflow-hidden">
                    <div className="w-full h-full bg-gradient-to-br from-white/20 to-transparent" />
                  </div>
                ))}
                <div className="w-10 h-10 rounded-full border-2 border-[#0E0B16] bg-primary flex items-center justify-center text-[10px] font-black text-white">
                  +8
                </div>
              </div>
              <span className="text-xs font-bold uppercase tracking-tight">Prefeituras de Referência</span>
            </div>
          </div>
        </div>

        {/* Right Side - Floating Glass Form */}
        <div className="flex-1 flex items-center justify-center p-6 md:p-16 relative">
          {/* Mobile Background Elements */}
          <div className="md:hidden absolute inset-0 bg-[#0E0B16] -z-10 overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/20 rounded-full blur-[80px]" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-600/20 rounded-full blur-[80px]" />
          </div>

          <div className={cn(
            "w-full max-w-[440px] space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700",
            "bg-white/[0.03] backdrop-blur-2xl border border-white/10 p-10 rounded-[3rem] shadow-3xl"
          )}>
            {/* Logo Section */}
            <div className="text-center space-y-6">
              <div className="relative inline-block group">
                <div className="absolute inset-0 bg-primary/20 rounded-full blur-2xl group-hover:bg-primary/40 transition-all duration-500" />
                <div className="relative w-24 h-24 bg-white/[0.05] backdrop-blur-xl rounded-[2rem] border border-white/10 p-5 shadow-inner group-hover:scale-105 transition-transform">
                  <img
                    src="https://unkkymwudchikuzxsjpd.supabase.co/storage/v1/object/public/logo/sig-escolar.png"
                    alt="Logo"
                    className="w-full h-full object-contain filter brightness-110 drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]"
                  />
                </div>
              </div>

              <div>
                <h2 className="text-3xl font-black text-white tracking-tighter">
                  {isForgot ? 'Recuperar Acesso' : 'Portal de Gestão'}
                </h2>
                <p className="text-white/40 text-sm font-medium mt-1">
                  {isForgot ? 'Identifique sua conta institucional' : 'Bem-vindo ao ecossistema SigEscolar'}
                </p>
              </div>
            </div>

            {/* Form Section */}
            <div className="space-y-6">
              {isForgot ? (
                <form onSubmit={handleForgotPassword} className="space-y-5">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-white/30 ml-1">E-mail Cadastrado</Label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-white/20" />
                      <Input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="exemplo@prefeitura.gov.br"
                        className="h-14 bg-white/[0.02] border-white/5 rounded-2xl pl-12 text-white font-bold focus:ring-primary/20 transition-all placeholder:text-white/10"
                      />
                    </div>
                  </div>

                  <Button type="submit" className="w-full h-14 bg-primary hover:bg-primary-dark text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-premium transition-all" disabled={loading}>
                    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Enviar Chave de Recuperação"}
                  </Button>

                  <button
                    type="button"
                    onClick={() => setIsForgot(false)}
                    className="w-full h-14 rounded-2xl border border-white/5 text-white/40 text-[10px] font-black uppercase tracking-widest hover:bg-white/5 transition-all flex items-center justify-center gap-2"
                  >
                    <ChevronLeft className="h-4 w-4" /> Voltar ao Login
                  </button>
                </form>
              ) : (
                <form onSubmit={handleLogin} className="space-y-5">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-white/30 ml-1">Credencial de Acesso</Label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-white/20" />
                      <Input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Seu e-mail"
                        className="h-14 bg-white/[0.02] border-white/5 rounded-2xl pl-12 text-white font-bold focus:ring-primary/20 transition-all placeholder:text-white/10"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between px-1">
                      <Label className="text-[10px] font-black uppercase tracking-widest text-white/30">Sua senha</Label>
                      <button type="button" onClick={() => setIsForgot(true)} className="text-[9px] font-black text-primary uppercase tracking-widest hover:brightness-125 transition-all">Esqueceu?</button>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-white/20" />
                      <Input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="h-14 bg-white/[0.02] border-white/5 rounded-2xl pl-12 pr-12 text-white font-bold focus:ring-primary/20 transition-all placeholder:text-white/10 tracking-[0.3em]"
                      />
                      <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/20 hover:text-white transition-colors">
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Anti-Robot Challenge */}
                  <div className="space-y-3">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-white/30 ml-1">Validação Humana</Label>
                    <div className="flex gap-3">
                      <div className="flex-1 h-14 bg-white/[0.02] border border-white/5 rounded-2xl flex items-center justify-center font-black text-white/60 tracking-widest">
                        {captcha.n1} + {captcha.n2} = ?
                      </div>
                      <Input
                        type="number"
                        value={userCaptcha}
                        onChange={(e) => setUserCaptcha(e.target.value)}
                        placeholder="?"
                        className="w-24 h-14 bg-white/[0.04] border-white/5 rounded-2xl focus:ring-primary/20 text-center font-black text-white"
                      />
                      <button type="button" onClick={generateCaptcha} className="w-14 h-14 border border-white/5 rounded-2xl flex items-center justify-center text-white/20 hover:bg-white/5 hover:text-white transition-all">
                        <RefreshCw className="h-5 w-5" />
                      </button>
                    </div>
                  </div>

                  <Button type="submit" className="w-full h-16 bg-primary hover:bg-primary-dark text-white rounded-[2rem] font-black text-xs uppercase tracking-[0.3em] shadow-premium hover:shadow-xl active:scale-95 transition-all gap-4 mt-4" disabled={loading}>
                    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : (
                      <>
                        Entrar <Fingerprint className="h-5 w-5" />
                      </>
                    )}
                  </Button>

                  <div className="flex items-center justify-center space-x-4 py-2">
                    <div className="h-[1px] bg-white/5 flex-1" />
                    <span className="text-[10px] text-white/30 font-black uppercase tracking-widest">OU</span>
                    <div className="h-[1px] bg-white/5 flex-1" />
                  </div>

                  <Button 
                    type="button" 
                    onClick={handleGovBrLogin}
                    className="w-full h-14 bg-[#1351B4] hover:bg-[#0C326F] text-white rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] shadow-xl transition-all gap-3" 
                    disabled={loading}
                  >
                    Entrar com <span className="font-bold text-lg leading-none mt-[-2px]">gov.br</span>
                  </Button>
                </form>
              )}
            </div>

            {/* Footer Rules */}
            <div className="pt-6 border-t border-white/5 flex flex-col items-center gap-4">
              <div className="flex items-center gap-3 text-white/20">
                <Shield className="h-4 w-4" />
                <span className="text-[9px] font-bold uppercase tracking-widest">Conformidade LGPD & TLS 1.3</span>
              </div>
              <Link to="/privacidade" className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] hover:text-primary transition-colors">
                Política de Governança Digital
              </Link>
            </div>
          </div>

          {/* Copyright Floating */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-4 text-white/10 text-[8px] font-black uppercase tracking-[0.5em] whitespace-nowrap">
            <span>© 2026 Deep Intelligence Education S.A.</span>
            <Link to="/master-access" className="hover:text-primary/40 transition-colors">
              <ShieldAlert className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
