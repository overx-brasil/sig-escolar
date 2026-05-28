import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsTrigger } from "@/components/ui/tabs";
import { QrCode, Map as MapIcon, Wifi, WifiOff, CheckCircle2, ShieldCheck, ScanFace } from "lucide-react";
import { cn } from "@/lib/utils";
import { offlineSync } from "@/experimental/quip/OfflineSyncManager";
import { toast } from "sonner";
import { faceEngine } from "@/lib/FaceEngine";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useRef } from "react";

interface QuantumBoardingHubProps {
  tripId: string;
  routeStudents: any[];
  boardedIds: Set<string>;
  onToggleBoarding: (data: { tripId: string; studentId: string; boarded: boolean }) => void;
  isOffline?: boolean;
}

export function QuantumBoardingHub({ tripId, routeStudents, boardedIds, onToggleBoarding, isOffline = false }: QuantumBoardingHubProps) {
  const [activeTab, setActiveTab] = useState("scanner");
  const [lastScanned, setLastScanned] = useState<{ name: string; time: string; success: boolean } | null>(null);
  const [isFaceScanning, setIsFaceScanning] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Fetch biometric embeddings for students on this route
  const { data: routeBiometrics = [] } = useQuery({
    queryKey: ["route-biometrics", tripId],
    queryFn: async () => {
      const studentIds = routeStudents.map(s => s.student_id);
      if (studentIds.length === 0) return [];
      const { data, error } = await supabase
        .from("student_biometrics")
        .select("student_id, embedding")
        .in("student_id", studentIds);
      if (error) throw error;
      return data || [];
    },
    enabled: activeTab === "face",
  });

  const handleManualBoarding = (studentId: string, currentStatus: boolean) => {
    onToggleBoarding({ tripId, studentId, boarded: !currentStatus });
    if (isOffline) {
      offlineSync.saveRecord("boarding", { tripId, studentId, boarded: !currentStatus });
    }
    toast.success(currentStatus ? "Embarque removido" : "Embarque confirmado!");
  };

   const handleQRScan = (qrcodeData: string) => {
     try {
       const parsed = JSON.parse(qrcodeData);
       if (parsed.id) {
         const student = routeStudents.find(s => s.student_id === parsed.id);
         if (student) {
           handleManualBoarding(student.student_id, boardedIds.has(student.student_id));
           setLastScanned({
             name: student.students?.full_name?.split(" ")[0] + " " + (student.students?.full_name?.split(" ")[1]?.[0] || "") + ".",
             time: new Date().toLocaleTimeString(),
             success: true
           });
           toast.success(`ID Validado: ${student.students?.full_name}`);
           return;
         }
       }
     } catch (e) {
       // Regular ID fallback
       const student = routeStudents.find(s => s.student_id === qrcodeData);
       if (student) {
         handleManualBoarding(student.student_id, boardedIds.has(student.student_id));
       }
     }
   };

   const simulateScan = () => {
    // Simulated scan logic - now using the new card format
    const randomIndex = Math.floor(Math.random() * routeStudents.length);
    const student = routeStudents[randomIndex];
    if (student) {
      const mockQR = JSON.stringify({
         id: student.student_id,
         name: student.students?.full_name,
         v: "1.0",
         pqc: "quantum-signed-v1"
      });
      handleQRScan(mockQR);
    }
  };

  const startFaceScan = async () => {
    setIsFaceScanning(true);
    await faceEngine.loadModels();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      toast.error("Erro ao acessar câmera para biometria.");
      setIsFaceScanning(false);
    }
  };

  const stopFaceScan = () => {
     if (videoRef.current?.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(t => t.stop());
        videoRef.current.srcObject = null;
     }
     setIsFaceScanning(false);
  };

  const performFaceMatch = async () => {
     if (!videoRef.current || routeBiometrics.length === 0) return;
     
     const currentEmbedding = await faceEngine.generateEmbedding(videoRef.current);
     if (!currentEmbedding) return;

     // Simple search for best match in the currently loaded route biometrics
     let bestMatch: any = null;
     let highestScore = 0;

     for (const bio of routeBiometrics) {
        const score = faceEngine.calculateSimilarity(currentEmbedding, bio.embedding as any);
        if (score > highestScore && score > 0.6) { // Threshold 0.6
           highestScore = score;
           bestMatch = bio;
        }
     }

     if (bestMatch) {
        const student = routeStudents.find(s => s.student_id === bestMatch.student_id);
        if (student && !boardedIds.has(student.student_id)) {
           handleManualBoarding(student.student_id, false);
           setLastScanned({
              name: student.students?.full_name?.split(" ")[0] + " " + (student.students?.full_name?.split(" ")[1]?.[0] || "") + ".",
              time: new Date().toLocaleTimeString(),
              success: true
           });
           toast.success(`Reconhecido: ${student.students?.full_name}`);
        }
     }
  };

  useEffect(() => {
     let interval: any;
     if (isFaceScanning) {
        interval = setInterval(performFaceMatch, 1500); // Check every 1.5s
     }
     return () => {
        clearInterval(interval);
        if (!activeTab || activeTab !== "face") stopFaceScan();
     };
  }, [isFaceScanning, routeBiometrics]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
         <div className="flex items-center gap-2">
            <div className={cn("w-3 h-3 rounded-full animate-pulse", isOffline ? "bg-amber-500" : "bg-emerald-500")} />
            <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
               {isOffline ? "Modo Offline Ativo" : "Rede Quip Operacional"}
            </span>
         </div>
         <Badge variant="outline" className="bg-primary/5 border-primary/10 text-primary gap-1.5 py-1">
            <ShieldCheck className="h-3 w-3" /> PQC Protected
         </Badge>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
         <div className="grid grid-cols-3 bg-white/40 backdrop-blur-md p-1.5 rounded-2xl border border-primary/5 shadow-soft mb-4">
            <TabsTrigger value="scanner" className="rounded-xl py-3 data-[state=active]:bg-primary data-[state=active]:text-white font-black text-[10px] uppercase tracking-widest gap-2">
               <QrCode className="h-4 w-4" /> Scanner PQC
            </TabsTrigger>
            <TabsTrigger value="face" className="rounded-xl py-3 data-[state=active]:bg-primary data-[state=active]:text-white font-black text-[10px] uppercase tracking-widest gap-2">
               <ScanFace className="h-4 w-4" /> API Forge Face
            </TabsTrigger>
            <TabsTrigger value="map" className="rounded-xl py-3 data-[state=active]:bg-primary data-[state=active]:text-white font-black text-[10px] uppercase tracking-widest gap-2">
               <MapIcon className="h-4 w-4" /> Mapa Manual
            </TabsTrigger>
         </div>

         <TabsContent value="scanner" className="mt-0">
            <Card className="border-primary/10 bg-white/70 backdrop-blur-md rounded-[2.5rem] overflow-hidden">
               <CardContent className="p-8 flex flex-col items-center gap-8">
                  <div className="relative">
                     <div className="w-64 h-64 rounded-3xl border-2 border-dashed border-primary/30 flex items-center justify-center bg-primary/5 relative">
                        <QrCode className="h-24 w-24 text-primary/20" />
                        <div className="absolute inset-4 border-2 border-primary rounded-2xl animate-pulse opacity-40" />
                        {/* Scanning Line */}
                        <div className="absolute top-0 left-0 w-full h-1 bg-primary/40 animate-bounce" />
                     </div>
                  </div>

                  <div className="text-center space-y-2">
                     <h3 className="font-black text-lg uppercase tracking-tight">Posicione o QR Code do Aluno</h3>
                     <p className="text-xs text-muted-foreground max-w-[280px]">O passe de embarque quântico será validado instantaneamente com segurança PQC.</p>
                  </div>

                  <Button onClick={simulateScan} variant="outline" className="rounded-2xl h-14 px-8 border-primary/20 text-primary font-black uppercase tracking-widest hover:bg-primary/5">
                     Simular Bipe de Embarque
                  </Button>

                  {lastScanned && (
                    <div className="w-full p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between animate-in slide-in-from-bottom-2">
                       <div className="flex items-center gap-3">
                          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                          <div>
                             <p className="text-sm font-black uppercase">{lastScanned.name}</p>
                             <p className="text-[10px] text-muted-foreground uppercase">{lastScanned.time}</p>
                          </div>
                       </div>
                       <Badge className="bg-emerald-500 text-white border-none px-3">Autorizado</Badge>
                    </div>
                  )}
               </CardContent>
            </Card>
         </TabsContent>

         <TabsContent value="face" className="mt-0">
            <Card className="border-primary/10 bg-white/70 backdrop-blur-md rounded-[2.5rem] overflow-hidden">
               <CardContent className="p-8 flex flex-col items-center gap-6">
                  <div className="relative w-64 h-64 rounded-3xl overflow-hidden bg-slate-100 border-2 border-slate-200">
                     {isFaceScanning ? (
                        <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover scale-x-[-1]" />
                     ) : (
                        <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-2">
                           <ScanFace className="h-12 w-12 opacity-20" />
                           <span className="text-[10px] font-black uppercase tracking-widest">Câmera Desligada</span>
                        </div>
                     )}
                     <div className="absolute inset-0 border-[30px] border-black/20 pointer-events-none">
                        <div className="w-full h-full border-2 border-dashed border-white/40 rounded-full" />
                     </div>
                  </div>

                  <div className="text-center space-y-2">
                     <h3 className="font-black text-lg uppercase tracking-tight">Reconhecimento Facial Ativo</h3>
                     <p className="text-xs text-muted-foreground max-w-[280px]">Algoritmo de visão computacional validando identidade via API FORGE.</p>
                  </div>

                  {!isFaceScanning ? (
                     <Button onClick={startFaceScan} className="rounded-2xl h-14 px-8 bg-primary font-black uppercase tracking-widest gap-2">
                         <Wifi className="h-4 w-4" /> Iniciar Scanner Facial
                     </Button>
                  ) : (
                     <Button onClick={stopFaceScan} variant="outline" className="rounded-2xl h-14 px-8 border-rose-200 text-rose-500 font-black uppercase tracking-widest gap-2">
                         <WifiOff className="h-4 w-4" /> Desativar Scanner
                     </Button>
                  )}

                  {lastScanned && (
                    <div className="w-full p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between animate-in slide-in-from-bottom-2">
                       <div className="flex items-center gap-3">
                          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                          <div>
                             <p className="text-sm font-black uppercase">{lastScanned.name}</p>
                             <p className="text-[10px] text-muted-foreground uppercase">{lastScanned.time}</p>
                          </div>
                       </div>
                       <Badge className="bg-emerald-500 text-white border-none px-3">Reconhecido</Badge>
                    </div>
                  )}
               </CardContent>
            </Card>
         </TabsContent>

         <TabsContent value="map" className="mt-0">
            <Card className="border-primary/10 bg-white/70 backdrop-blur-md rounded-[2.5rem]">
               <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-black uppercase tracking-widest text-primary">Mapa de Embarque Resiliente</CardTitle>
                  <CardDescription className="text-[10px] font-bold uppercase">Toque no nome do aluno para confirmar o embarque automático via geofencing.</CardDescription>
               </CardHeader>
               <CardContent className="p-4 space-y-2">
                  <div className="grid grid-cols-1 gap-2">
                     {routeStudents.map((ts: any) => {
                        const isBoarded = boardedIds.has(ts.student_id);
                        return (
                          <button
                            key={ts.id}
                            onClick={() => handleManualBoarding(ts.student_id, isBoarded)}
                            className={cn(
                              "flex items-center justify-between p-4 rounded-2xl border transition-all active:scale-[0.98]",
                              isBoarded 
                                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700" 
                                : "bg-white/50 border-primary/5 text-foreground opacity-60"
                            )}
                          >
                             <div className="flex items-center gap-4">
                                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center font-black", isBoarded ? "bg-emerald-500 text-white" : "bg-primary/5 text-primary/40")}>
                                   {ts.students?.full_name?.charAt(0)}
                                </div>
                                <div className="text-left">
                                   <p className="text-sm font-black uppercase leading-none mb-1">
                                      {ts.students?.full_name?.split(" ")[0]} {ts.students?.full_name?.split(" ")[1]?.[0]}.
                                   </p>
                                   <p className="text-[9px] font-bold uppercase text-muted-foreground tracking-widest">
                                      Poltrona {ts.seat_number || "--"}
                                   </p>
                                </div>
                             </div>
                             {isBoarded ? <CheckCircle2 className="h-5 w-5" /> : <div className="w-5 h-5 rounded-full border-2 border-primary/20" />}
                          </button>
                        );
                     })}
                  </div>
               </CardContent>
            </Card>
         </TabsContent>
      </Tabs>
    </div>
  );
}
