import { useState, useRef, useCallback, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Camera, RotateCw, RefreshCw, Check, X } from "lucide-react";
import { toast } from "sonner";

interface InvoiceScannerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCapture: (file: File) => void;
}

const InvoiceScanner = ({ open, onOpenChange, onCapture }: InvoiceScannerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [captured, setCaptured] = useState<string | null>(null);
  const [rotation, setRotation] = useState(0);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
  }, []);

  const startCamera = useCallback(async () => {
    setCaptured(null);
    setRotation(0);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch {
      toast.error("Câmera não disponível. Use o campo de upload de arquivo.");
      onOpenChange(false);
    }
  }, [onOpenChange]);

  useEffect(() => {
    if (open) startCamera();
    return () => stopStream();
  }, [open, startCamera, stopStream]);

  const capturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    setCaptured(canvas.toDataURL("image/jpeg", 0.85));
    stopStream();
  };

  const rotateImage = () => {
    const newRotation = (rotation + 90) % 360;
    setRotation(newRotation);
    if (!captured) return;
    const img = new Image();
    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const isVertical = newRotation === 90 || newRotation === 270;
      canvas.width = isVertical ? img.height : img.width;
      canvas.height = isVertical ? img.width : img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((newRotation * Math.PI) / 180);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);
      setCaptured(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.src = captured;
  };

  const confirmCapture = () => {
    if (!captured) return;
    fetch(captured)
      .then(r => r.blob())
      .then(blob => {
        const file = new File([blob], `scan_${Date.now()}.jpg`, { type: "image/jpeg" });
        onCapture(file);
        onOpenChange(false);
        toast.success("Nota fiscal escaneada com sucesso!");
      });
  };

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) stopStream(); onOpenChange(v); }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5" /> Escanear Nota Fiscal
          </DialogTitle>
        </DialogHeader>

        <div className="relative bg-muted rounded-lg overflow-hidden aspect-[4/3] flex items-center justify-center">
          {!captured ? (
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
          ) : (
            <img src={captured} alt="Nota fiscal escaneada" className="w-full h-full object-contain" />
          )}
        </div>

        <canvas ref={canvasRef} className="hidden" />

        <DialogFooter className="flex-row gap-2 justify-center sm:justify-center">
          {!captured ? (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                <X className="h-4 w-4 mr-1" /> Cancelar
              </Button>
              <Button onClick={capturePhoto}>
                <Camera className="h-4 w-4 mr-1" /> Capturar
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={() => startCamera()}>
                <RefreshCw className="h-4 w-4 mr-1" /> Recapturar
              </Button>
              <Button variant="outline" onClick={rotateImage}>
                <RotateCw className="h-4 w-4 mr-1" /> Girar
              </Button>
              <Button onClick={confirmCapture}>
                <Check className="h-4 w-4 mr-1" /> Usar esta foto
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default InvoiceScanner;
