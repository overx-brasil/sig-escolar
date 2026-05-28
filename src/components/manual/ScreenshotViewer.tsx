import { useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export interface Screenshot {
  url: string;
  alt: string;
  caption: string;
}

interface ScreenshotViewerProps {
  screenshots: Screenshot[];
  className?: string;
}

export function ScreenshotViewer({ screenshots, className }: ScreenshotViewerProps) {
  const [selected, setSelected] = useState<Screenshot | null>(null);

  if (!screenshots || screenshots.length === 0) return null;

  return (
    <>
      <div className={cn("grid gap-4", screenshots.length > 1 ? "sm:grid-cols-2" : "grid-cols-1", className)}>
        {screenshots.map((shot, i) => (
          <figure
            key={i}
            className="group cursor-pointer overflow-hidden rounded-lg border border-border bg-muted/30 transition-shadow hover:shadow-lg"
            onClick={() => setSelected(shot)}
            role="button"
            tabIndex={0}
            aria-label={`Ampliar: ${shot.caption}`}
            onKeyDown={(e) => e.key === "Enter" && setSelected(shot)}
          >
            <div className="relative overflow-hidden">
              <img
                src={shot.url}
                alt={shot.alt}
                loading="lazy"
                className="w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/10">
                <span className="rounded-full bg-background/80 px-3 py-1 text-xs font-medium text-foreground opacity-0 transition-opacity group-hover:opacity-100">
                  🔍 Clique para ampliar
                </span>
              </div>
            </div>
            <figcaption className="px-3 py-2 text-sm text-muted-foreground text-center">
              {shot.caption}
            </figcaption>
          </figure>
        ))}
      </div>

      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-5xl p-2">
          {selected && (
            <figure>
              <img
                src={selected.url}
                alt={selected.alt}
                className="w-full rounded-md"
              />
              <figcaption className="mt-2 text-center text-sm text-muted-foreground">
                {selected.caption}
              </figcaption>
            </figure>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
