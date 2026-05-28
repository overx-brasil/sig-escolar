import { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, MapPin, X, Loader2 } from "lucide-react";

interface AddressSearchProps {
  onSelect: (lat: string, lng: string) => void;
  initialLat?: string;
  initialLng?: string;
  placeholder?: string;
}

interface NominatimResult {
  display_name: string;
  lat: string;
  lon: string;
}

export function AddressSearch({ onSelect, initialLat, initialLng, placeholder = "Digite o endereço ou ponto de referência..." }: AddressSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<NominatimResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedLabel, setSelectedLabel] = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (query.length < 3) {
      setResults([]);
      setShowDropdown(false);
      return;
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5&countrycodes=br`,
          { headers: { "Accept-Language": "pt-BR", "User-Agent": "EdunexiaApp/1.0" } }
        );
        const data: NominatimResult[] = await res.json();
        setResults(data);
        setShowDropdown(data.length > 0);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 500);

    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query]);

  const handleSelect = (r: NominatimResult) => {
    onSelect(r.lat, r.lon);
    setSelectedLabel(r.display_name);
    setQuery("");
    setShowDropdown(false);
  };

  const handleClear = () => {
    onSelect("", "");
    setSelectedLabel("");
    setQuery("");
  };

  return (
    <div ref={containerRef} className="space-y-2">
      <label className="text-sm font-medium flex items-center gap-1.5">
        <MapPin className="h-3.5 w-3.5 text-primary" />
        Localização (busca por endereço)
      </label>

      {selectedLabel && (
        <div className="flex items-start gap-2 p-2 rounded-md bg-muted text-sm">
          <MapPin className="h-4 w-4 mt-0.5 text-primary shrink-0" />
          <span className="flex-1 break-words">{selectedLabel}</span>
          <Button type="button" variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={handleClear}>
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      <div className="relative">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={placeholder}
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="pl-9 pr-9"
          />
          {loading && <Loader2 className="absolute right-2.5 top-2.5 h-4 w-4 animate-spin text-muted-foreground" />}
        </div>

        {showDropdown && (
          <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover shadow-md">
            {results.map((r, i) => (
              <button
                key={i}
                type="button"
                className="flex items-start gap-2 w-full px-3 py-2 text-left text-sm hover:bg-accent transition-colors"
                onClick={() => handleSelect(r)}
              >
                <MapPin className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                <span className="break-words">{r.display_name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-xs text-muted-foreground">Latitude</label>
          <Input value={initialLat || ""} readOnly className="bg-muted/50 text-xs" placeholder="—" />
        </div>
        <div>
          <label className="text-xs text-muted-foreground">Longitude</label>
          <Input value={initialLng || ""} readOnly className="bg-muted/50 text-xs" placeholder="—" />
        </div>
      </div>
    </div>
  );
}
