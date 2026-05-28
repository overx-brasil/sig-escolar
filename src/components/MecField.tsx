import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface MecFieldProps {
  label: string;
  required?: boolean;
  mec?: boolean;
  showError?: boolean;
  children: React.ReactNode;
}

/**
 * Field wrapper that shows MEC badge and error highlighting for mandatory federal fields.
 */
export default function MecField({ label, required, mec, showError, children }: MecFieldProps) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1">
        <Label className={cn(showError && "text-destructive")}>
          {label}{required && " *"}
        </Label>
        {mec && (
          <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 border-amber-500 text-amber-600 font-semibold">
            MEC
          </Badge>
        )}
      </div>
      <div className={cn(showError && "[&>*]:border-destructive [&>*]:ring-destructive/30")}>
        {children}
      </div>
    </div>
  );
}
