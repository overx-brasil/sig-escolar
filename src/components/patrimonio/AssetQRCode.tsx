import { useState, useRef, useEffect, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { QrCode, Download, Printer } from "lucide-react";
import QRCode from "qrcode";
import jsPDF from "jspdf";

interface AssetQRProps {
  asset: {
    id: string;
    asset_number: string;
    name: string;
    category: string;
    location?: string | null;
    school_id: string;
  };
}

const CATEGORY_LABELS: Record<string, string> = {
  moveis: "Móveis", eletronicos: "Eletrônicos", veiculos: "Veículos",
  equipamentos: "Equipamentos", informatica: "Informática", esportivo: "Esportivo",
  cozinha: "Cozinha", didatico: "Didático", outros: "Outros",
};

export function AssetQRDialog({ asset }: AssetQRProps) {
  const [open, setOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const _canvasRef = useRef<HTMLCanvasElement>(null);

  const baseUrl = window.location.origin;
  const qrPayload = `${baseUrl}/patrimonio/bem/${asset.id}`;

  useEffect(() => {
    if (!open) return;
    QRCode.toDataURL(qrPayload, { width: 256, margin: 2, errorCorrectionLevel: "M" })
      .then(setQrDataUrl);
  }, [open, qrPayload]);

  const downloadPNG = useCallback(() => {
    if (!qrDataUrl) return;
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = `QR_${asset.asset_number}.png`;
    a.click();
  }, [qrDataUrl, asset.asset_number]);

  const downloadPDF = useCallback(async () => {
    if (!qrDataUrl) return;
    const doc = new jsPDF({ unit: "mm", format: [80, 100] });
    doc.setFontSize(8);
    doc.text("PATRIMÔNIO ESCOLAR", 40, 6, { align: "center" });
    doc.addImage(qrDataUrl, "PNG", 15, 10, 50, 50);
    doc.setFontSize(7);
    doc.text(asset.asset_number, 40, 65, { align: "center" });
    doc.setFontSize(6);
    const lines = doc.splitTextToSize(asset.name, 60);
    doc.text(lines, 40, 70, { align: "center" });
    doc.text(CATEGORY_LABELS[asset.category] || asset.category, 40, 78, { align: "center" });
    if (asset.location) doc.text(asset.location, 40, 83, { align: "center" });
    doc.setFontSize(5);
    doc.text("SigEscolar", 40, 95, { align: "center" });
    doc.save(`Etiqueta_QR_${asset.asset_number}.pdf`);
  }, [qrDataUrl, asset]);

  return (
    <>
      <Button variant="ghost" size="icon" className="h-8 w-8" title="QR Code" onClick={() => setOpen(true)}>
        <QrCode className="h-4 w-4" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">QR Code — {asset.asset_number}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 py-4">
            {qrDataUrl && <img src={qrDataUrl} alt="QR Code do bem" className="w-48 h-48 rounded-lg border" />}
            <div className="text-center space-y-1">
              <p className="font-semibold text-sm">{asset.name}</p>
              <Badge variant="outline">{CATEGORY_LABELS[asset.category] || asset.category}</Badge>
              {asset.location && <p className="text-xs text-muted-foreground">{asset.location}</p>}
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={downloadPNG}>
                <Download className="h-4 w-4 mr-1" /> PNG
              </Button>
              <Button size="sm" variant="outline" onClick={downloadPDF}>
                <Printer className="h-4 w-4 mr-1" /> Etiqueta PDF
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

interface BatchQRProps {
  assets: Array<{
    id: string;
    asset_number: string;
    name: string;
    category: string;
    location?: string | null;
    school_id: string;
  }>;
}

export function BatchQRButton({ assets }: BatchQRProps) {
  const [generating, setGenerating] = useState(false);

  const generateBatch = async () => {
    if (assets.length === 0) return;
    setGenerating(true);
    try {
      const doc = new jsPDF();
      const cols = 3;
      const rows = 5;
      const cellW = 60;
      const cellH = 52;
      const marginX = 15;
      const marginY = 10;
      let page = 0;

      for (let i = 0; i < assets.length; i++) {
        const posOnPage = i - page * cols * rows;
        if (posOnPage >= cols * rows) {
          doc.addPage();
          page++;
        }
        const idx = i - page * cols * rows;
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const x = marginX + col * cellW;
        const y = marginY + row * cellH;

        const payload = `${window.location.origin}/patrimonio/bem/${assets[i].id}`;
        const dataUrl = await QRCode.toDataURL(payload, { width: 200, margin: 1, errorCorrectionLevel: "M" });

        doc.setDrawColor(200);
        doc.rect(x, y, cellW - 2, cellH - 2);
        doc.addImage(dataUrl, "PNG", x + 10, y + 2, 36, 36);
        doc.setFontSize(7);
        doc.text(assets[i].asset_number, x + cellW / 2 - 1, y + 40, { align: "center" });
        doc.setFontSize(5);
        const name = assets[i].name.length > 30 ? assets[i].name.substring(0, 30) + "..." : assets[i].name;
        doc.text(name, x + cellW / 2 - 1, y + 44, { align: "center" });
        doc.text(assets[i].location || "", x + cellW / 2 - 1, y + 48, { align: "center" });
      }

      doc.save("Etiquetas_QR_Patrimonio.pdf");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Button variant="outline" size="sm" className="gap-2" onClick={generateBatch} disabled={generating || assets.length === 0}>
      <QrCode className="h-4 w-4" />
      {generating ? "Gerando..." : `QR Codes (${assets.length})`}
    </Button>
  );
}
