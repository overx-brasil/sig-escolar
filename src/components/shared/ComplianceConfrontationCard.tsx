
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

/**
 * ComplianceConfrontationCard
 * Displays a comparison between external (federal) data and internal (local) data.
 * Provides an "Agile Path" button that either auto‑fixes the data or opens a detailed report.
 */
export default function ComplianceConfrontationCard({
  title,
  externalStatus,
  localStatus,
  onResolve,
  autoFix = false,
}: {
  title: string;
  externalStatus: string;
  localStatus: string;
  onResolve: () => void;
  /**
   * If true, the button will attempt an automatic overwrite of local data.
   * If false, it will open a modal with a discrepancy report (to be implemented later).
   */
  autoFix?: boolean;
}) {
  const isMatch = externalStatus === localStatus;

  const handleClick = async () => {
    try {
      await onResolve();
      toast.success(isMatch ? 'Dados alinhados!' : 'Ação concluída.');
    } catch (e) {
      console.error(e);
      toast.error('Falha ao executar o caminho ágil.');
    }
  };

  return (
    <Card className="bg-gradient-to-br from-slate-900/80 to-slate-800/80 backdrop-blur-sm border border-slate-600 shadow-xl transition-transform hover:scale-[1.02]">
      <CardHeader className="flex flex-col gap-2">
        <CardTitle className="text-lg font-black text-white uppercase tracking-wider">
          {title}
        </CardTitle>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="bg-slate-700/50 text-slate-200 border-slate-500">
            Externo: {externalStatus}
          </Badge>
          <Badge variant={isMatch ? 'default' : 'destructive'} className="bg-slate-700/50 text-slate-200 border-slate-500">
            Local: {localStatus}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="flex justify-end">
        <Button
          variant={isMatch ? 'secondary' : 'default'}
          size="sm"
          onClick={handleClick}
          className="font-black uppercase tracking-wider"
        >
          {isMatch ? 'Tudo OK' : autoFix ? 'Corrigir Automaticamente' : 'Abrir Relatório'}
        </Button>
      </CardContent>
    </Card>
  );
}
