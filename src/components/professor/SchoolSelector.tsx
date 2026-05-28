import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { School } from "lucide-react";

interface SchoolSelectorProps {
  schools: { id: string; name: string }[] | undefined;
  value: string;
  onChange: (id: string) => void;
  variant?: "default" | "ghost";
  className?: string;
}

export function SchoolSelector({ schools, value, onChange, variant = "default", className }: SchoolSelectorProps) {
  return (
    <div className={cn(
      "flex items-center gap-2 p-3 rounded-lg border transition-all",
      variant === "default" ? "bg-primary/5 border-primary/20 shadow-sm" : "bg-transparent border-transparent",
      className
    )}>
      <School className="h-4 w-4 text-primary shrink-0" />
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="border-0 bg-transparent shadow-none h-8">
          <SelectValue placeholder="Selecione a escola" />
        </SelectTrigger>
        <SelectContent>
          {schools?.map((s) => (
            <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
