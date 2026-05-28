import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { History, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { GovBrSignatureModal } from "@/components/gov/GovBrSignatureModal";
import { toast } from "sonner";

interface DocumentHistoryTabProps {
  generationLog: any[];
}

export default function DocumentHistoryTab({ generationLog }: DocumentHistoryTabProps) {
  const [signingModalOpen, setSigningModalOpen] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<any>(null);

  const handleSign = (log: any) => {
    setSelectedDoc(log);
    setSigningModalOpen(true);
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><History className="h-5 w-5" />Histórico de Documentos Gerados</CardTitle>
        <p className="text-sm text-muted-foreground">Últimos 100 documentos gerados</p>
      </CardHeader>
      <CardContent>
        {generationLog.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">Nenhum documento gerado ainda</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data/Hora</TableHead>
                 <TableHead>Documento</TableHead>
                <TableHead>Aluno</TableHead>
                <TableHead>Gerado por</TableHead>
                <TableHead className="text-right whitespace-nowrap">Ação Digital</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {generationLog.map((log: any) => (
                <TableRow key={log.id}>
                  <TableCell className="text-sm">{new Date(log.generated_at).toLocaleString("pt-BR")}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">{log.document_label}</Badge>
                  </TableCell>
                  <TableCell className="font-medium">{log.student_name}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{log.user_name || "—"}</TableCell>
                  <TableCell className="text-right">
                     <Button 
                        size="sm" 
                        variant="outline" 
                        className="h-8 rounded-lg border-emerald-500/20 text-emerald-600 hover:bg-emerald-50 text-[10px] font-black uppercase tracking-tighter gap-1.5 shadow-sm transition-all active:scale-95"
                        onClick={() => handleSign(log)}
                      >
                        <ShieldCheck className="h-3.5 w-3.5" /> Assinar Gov.br
                     </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <GovBrSignatureModal 
        open={signingModalOpen} 
        onOpenChange={setSigningModalOpen} 
        documentId={selectedDoc?.id || ""} 
        documentTitle={selectedDoc?.document_label || "Documento Escolar"} 
        onSuccess={() => {
           toast.success("Ata averbada com sucesso!");
        }}
      />
    </Card>
  );
}
