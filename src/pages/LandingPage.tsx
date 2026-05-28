import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { 
  Heart, 
  ShieldCheck, 
  Leaf, 
  Cpu, 
  FileText, 
  Users, 
  ArrowRight, 
  CheckCircle2, 
  Star,
  Award,
  Zap,
  Activity,
  Globe
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

const LandingPage = () => {
  const navigate = useNavigate();

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { duration: 0.5 }
    }
  };

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900 overflow-x-hidden">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="container mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary/20">
              <Award className="w-6 h-6" />
            </div>
            <span className="text-2xl font-bold tracking-tight text-slate-800">
              Sig<span className="text-primary">Escolar</span>
            </span>
          </div>
          
          <div className="hidden md:flex items-center gap-8">
            <a href="#solucoes" className="text-sm font-medium text-slate-600 hover:text-primary transition-colors">Tecnologia</a>
            <a href="#fomento" className="text-sm font-medium text-slate-600 hover:text-primary transition-colors">Fomento</a>
            <a href="#esg" className="text-sm font-medium text-slate-600 hover:text-primary transition-colors">Sustentabilidade</a>
            <div className="h-4 w-[1px] bg-slate-200"></div>

            <Button variant="ghost" onClick={() => navigate("/login")} className="text-slate-600">
              Entrar
            </Button>
            <Button onClick={() => navigate("/login")} className="bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20 px-6">
              Agendar Demo
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 md:pt-48 md:pb-32 px-6 relative overflow-hidden">
        {/* Background Tech Elements */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-3xl -mr-64 -mt-64 animate-pulse-subtle"></div>
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-indigo-500/5 rounded-full blur-3xl -ml-48 -mb-48"></div>

        <div className="container mx-auto grid md:grid-cols-2 gap-12 items-center relative z-10">
          <motion.div 
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-bold mb-6 tracking-widest uppercase border border-slate-800 shadow-xl shadow-slate-900/10">
              <div className="w-2 h-2 rounded-full bg-primary animate-pulse"></div>
              <span>GovTech V2.0 State-of-the-Art</span>
            </div>
            <h1 className="text-5xl md:text-7xl font-extrabold leading-[1.1] text-slate-900 mb-6 tracking-tight">
              Inteligência que <br />
              <span className="bg-gradient-to-r from-primary via-indigo-600 to-primary bg-clip-text text-transparent">Garante o Fomento.</span>
            </h1>
            <p className="text-xl text-slate-600 mb-10 max-w-lg leading-relaxed font-medium">
              Não perca mais recursos federais por falhas de dados. O SigEscolar antecipa inconsistências e garante a máxima adesão aos convênios do governo federal.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button size="lg" onClick={() => navigate("/login")} className="h-16 px-10 text-lg shadow-2xl shadow-primary/30 bg-primary hover:bg-primary/90 rounded-2xl group transition-all">
                Maximizar Arrecadação
                <Zap className="ml-2 w-5 h-5 group-hover:rotate-12 transition-transform" />
              </Button>
              <Button size="lg" variant="outline" onClick={() => navigate("/login")} className="h-16 px-10 text-lg rounded-2xl border-slate-200 hover:bg-slate-50">
                Ver Demonstração
              </Button>
            </div>
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
            className="relative"
          >
            <div className="absolute -inset-1 bg-gradient-to-r from-primary to-indigo-500 rounded-[2.5rem] blur opacity-20 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
            <div className="relative bg-white rounded-[2.5rem] p-4 shadow-2xl border border-slate-100 overflow-hidden">
              <img 
                src="/images/landing/hero.png" 
                alt="Inteligência Educacional" 
                className="rounded-[2rem] w-full object-cover transition-transform duration-700 hover:scale-[1.02]"
              />
              {/* Floating Data Card */}
              <div className="absolute top-12 -right-8 bg-slate-900/90 backdrop-blur-xl p-5 rounded-2xl shadow-2xl border border-slate-700 hidden lg:block animate-bounce-in">
                <div className="flex items-center gap-4 mb-3">
                  <div className="w-10 h-10 bg-primary/20 rounded-xl flex items-center justify-center">
                    <Activity className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider font-bold text-slate-400">Adesão Federal</p>
                    <p className="text-xl font-black text-white">98.4%</p>
                  </div>
                </div>
                <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                  <div className="w-4/5 h-full bg-primary"></div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Gov Funding Section (New) */}
      <section id="fomento" className="py-24 relative overflow-hidden bg-white">
        <div className="container mx-auto px-6">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <motion.div 
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center text-primary mb-8 shadow-xl shadow-primary/5">
                <Globe className="w-8 h-8" />
              </div>
              <h2 className="text-4xl md:text-5xl font-extrabold mb-6 text-slate-900 tracking-tight leading-tight">
                Mais Recursos, <br />
                <span className="text-primary italic">Menos Burocracia.</span>
              </h2>
              <p className="text-lg text-slate-600 mb-10 leading-relaxed font-medium">
                Nossa **Malha Fina Preventiva** analisa seus dados em tempo real, cruzando informações com os requisitos do MEC, FNDE e INEP para garantir que sua secretaria nunca perca um prazo ou um convênio por falta de conformidade.
              </p>
              
              <div className="space-y-6">
                {[
                  { title: "Aptidão Federal Automática", desc: "Monitoramento constante de pendências no CAUC e SICONFI." },
                  { title: "Malha Fina Preventiva", desc: "Identifica erros no Censo Escolar antes da transmissão oficial." },
                  { title: "Potencial de Investimento", desc: "Simulador que aponta verbas não exploradas para sua cidade." }
                ].map((item, i) => (
                  <div key={i} className="flex gap-4 p-4 rounded-2xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
                    <div className="mt-1">
                      <CheckCircle2 className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 text-lg">{item.title}</h4>
                      <p className="text-slate-500">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="relative"
            >
              <div className="absolute -inset-4 bg-primary/10 rounded-[3rem] blur-3xl opacity-50"></div>
              <div className="relative rounded-[3rem] overflow-hidden shadow-premium border border-slate-100 bg-white p-2">
                <img 
                  src="/images/landing/govtech.png" 
                  alt="GovTech Dashboard" 
                  className="rounded-[2.5rem] w-full"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Solutions Grid */}

      {/* Solutions Grid */}
      <section id="solucoes" className="py-24 bg-slate-50">
        <div className="container mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-slate-900">Tudo o que sua escola precisa</h2>
            <p className="text-slate-600">Uma plataforma completa que integra gestão, pedagogia e sustentabilidade com uma linguagem que você já conhece.</p>
          </div>

          <motion.div 
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid md:grid-cols-2 lg:grid-cols-4 gap-8"
          >
            {/* Feature 1 */}
            <motion.div variants={itemVariants} className="bg-white p-8 rounded-2xl shadow-premium border border-slate-100 hover:border-primary/20 transition-all group">
              <div className="w-14 h-14 bg-red-50 rounded-xl flex items-center justify-center text-red-500 mb-6 group-hover:scale-110 transition-transform shadow-lg shadow-red-500/10">
                <Heart className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-slate-800 tracking-tight">IA de Acolhimento</h3>
              <p className="text-slate-600 leading-relaxed text-sm">
                Algoritmos que ajudam a cuidar de cada criança, antecipando necessidades pedagógicas e garantindo inclusão real.
              </p>
            </motion.div>

            {/* Feature 2 */}
            <motion.div variants={itemVariants} className="bg-white p-8 rounded-2xl shadow-premium border border-slate-100 hover:border-primary/20 transition-all group">
              <div className="w-14 h-14 bg-blue-50 rounded-xl flex items-center justify-center text-blue-500 mb-6 group-hover:scale-110 transition-transform shadow-lg shadow-blue-500/10">
                <Cpu className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-slate-800 tracking-tight">Smart Logística</h3>
              <p className="text-slate-600 leading-relaxed text-sm">
                Roteirização inteligente e telemetria para garantir que cada aluno chegue à escola com segurança e pontualidade.
              </p>
            </motion.div>

            {/* Feature 3 */}
            <motion.div variants={itemVariants} className="bg-white p-8 rounded-2xl shadow-premium border border-slate-100 hover:border-primary/20 transition-all group">
              <div className="w-14 h-14 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-500 mb-6 group-hover:scale-110 transition-transform shadow-lg shadow-indigo-500/10">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-slate-800 tracking-tight">Compliance 360°</h3>
              <p className="text-slate-600 leading-relaxed text-sm">
                Auditoria em tempo real de contas e notas fiscais, eliminando riscos de glosas em convênios federais.
              </p>
            </motion.div>

            {/* Feature 4 */}
            <motion.div variants={itemVariants} className="bg-white p-8 rounded-2xl shadow-premium border border-slate-100 hover:border-primary/20 transition-all group">
              <div className="w-14 h-14 bg-orange-50 rounded-xl flex items-center justify-center text-orange-500 mb-6 group-hover:scale-110 transition-transform shadow-lg shadow-orange-500/10">
                <Activity className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-slate-800 tracking-tight">Big Data Educacional</h3>
              <p className="text-slate-600 leading-relaxed text-sm">
                Dashboards preditivos que cruzam frequência e notas para combater a evasão escolar antes que ela aconteça.
              </p>
            </motion.div>

          </motion.div>
        </div>
      </section>

      {/* ESG Section */}
      <section id="esg" className="py-24 overflow-hidden">
        <div className="container mx-auto px-6">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <motion.div 
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="relative order-2 md:order-1"
            >
              <img 
                src="/images/landing/esg.png" 
                alt="Sustentabilidade Escolar" 
                className="rounded-3xl shadow-2xl border border-slate-100"
              />
              <div className="absolute -top-6 -right-6 bg-white p-6 rounded-2xl shadow-xl border border-slate-50 flex items-center gap-3">
                <Leaf className="w-8 h-8 text-green-500" />
                <div>
                  <p className="text-sm font-bold">Escola Verde</p>
                  <p className="text-xs text-slate-500">Selo ESG Ativo</p>
                </div>
              </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="order-1 md:order-2"
            >
              <div className="w-12 h-12 bg-green-50 rounded-full flex items-center justify-center text-green-600 mb-6">
                <Leaf className="w-6 h-6" />
              </div>
              <h2 className="text-4xl font-bold mb-6 text-slate-900 leading-tight">Garantia de <span className="text-green-600">Ar Puro</span></h2>
              <p className="text-lg text-slate-600 mb-8 leading-relaxed">
                Sua escola como exemplo de sustentabilidade para as novas gerações. Monitoramos o impacto ambiental e emissões de carbono, preparando o caminho para um mundo mais limpo.
              </p>
              <ul className="space-y-4">
                {[
                  "Inventário de Carbono Simplificado",
                  "Monitoramento de Ativos Ambientais",
                  "Educação Climática Integrada",
                  "Certificação Metodologia ECM v2.1"
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-3 text-slate-700">
                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                    <span className="font-medium">{item}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Methodology Section */}
      <section id="metodologia" className="py-24 bg-primary/5">
        <div className="container mx-auto px-6 text-center">
          <div className="max-w-3xl mx-auto">
            <Award className="w-16 h-16 text-primary mx-auto mb-8 animate-pulse-subtle" />
            <h2 className="text-4xl font-bold mb-6">Metodologia ECM v2.1 Patenteada</h2>
            <p className="text-xl text-slate-600 mb-10 leading-relaxed">
              Baseada em décadas de experiência educacional e tecnologia de ponta, nossa metodologia garante que a tecnologia seja uma aliada da humanização, não um obstáculo.
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {[
                { label: "Segurança", icon: ShieldCheck },
                { label: "Confiança", icon: Star },
                { label: "Impacto", icon: Zap },
                { label: "Cuidado", icon: Heart }
              ].map((item, i) => (
                <div key={i} className="p-6 bg-white rounded-2xl shadow-soft border border-primary/5">
                  <item.icon className="w-8 h-8 text-primary mx-auto mb-3" />
                  <p className="font-bold text-slate-800">{item.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-6">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="container mx-auto max-w-5xl bg-slate-900 rounded-[3rem] p-12 md:p-20 text-center relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/20 rounded-full blur-3xl -mr-32 -mt-32"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -ml-32 -mb-32"></div>
          
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-8 relative z-10">
            Pronto para transformar sua rede de ensino?
          </h2>
          <p className="text-slate-400 text-lg mb-12 max-w-2xl mx-auto relative z-10">
            Junte-se a centenas de municípios que já utilizam o SigEscolar para criar uma educação mais eficiente, humana e sustentável.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center relative z-10">
            <Button size="lg" onClick={() => navigate("/login")} className="h-14 px-10 bg-primary hover:bg-primary/90 text-white border-none shadow-xl shadow-primary/30">
              Solicitar Demonstração Gratuita
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate("/login")} className="h-14 px-10 border-slate-700 text-white hover:bg-slate-800">
              Falar com Consultor
            </Button>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-slate-100">
        <div className="container mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white">
              <Award className="w-5 h-5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-800">
              Sig<span className="text-primary">Escolar</span>
            </span>
          </div>
          <div className="text-slate-500 text-sm">
            © 2026 SigEscolar. Todos os direitos reservados. Metodologia ECM v2.1 Patenteada.
          </div>
          <div className="flex gap-6">
            <Link to="/privacidade" className="text-sm text-slate-500 hover:text-primary">Privacidade</Link>
            <Link to="/termos" className="text-sm text-slate-500 hover:text-primary">Termos</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
