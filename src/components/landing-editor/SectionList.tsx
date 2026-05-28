import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Eye, EyeOff, Type, LayoutGrid, ListOrdered, MessageSquareHeart, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface SectionItem {
  id: string;
  type: string;
  visible: boolean;
  order: number;
}

const sectionLabels: Record<string, { label: string; icon: any }> = {
  hero: { label: "Hero / Cabeçalho", icon: Type },
  info_cards: { label: "Cards Informativos", icon: LayoutGrid },
  timeline: { label: "Como Funciona", icon: ListOrdered },
  banner: { label: "Banner Motivacional", icon: MessageSquareHeart },
  footer: { label: "Rodapé", icon: FileText },
};

function SortableItem({ item, isSelected, onSelect, onToggle }: {
  item: SectionItem;
  isSelected: boolean;
  onSelect: () => void;
  onToggle: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: item.id });
  const style = { transform: CSS.Transform.toString(transform), transition };
  const meta = sectionLabels[item.type] || { label: item.type, icon: Type };
  const Icon = meta.icon;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-colors ${
        isSelected ? "border-primary bg-primary/5 shadow-sm" : "border-border hover:bg-muted/50"
      } ${!item.visible ? "opacity-50" : ""}`}
      onClick={onSelect}
    >
      <button {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing p-1 text-muted-foreground hover:text-foreground">
        <GripVertical className="h-4 w-4" />
      </button>
      <Icon className="h-4 w-4 text-muted-foreground" />
      <span className="flex-1 text-sm font-medium">{meta.label}</span>
      <Button
        size="icon"
        variant="ghost"
        className="h-7 w-7"
        onClick={(e) => { e.stopPropagation(); onToggle(); }}
      >
        {item.visible ? <Eye className="h-4 w-4 text-primary" /> : <EyeOff className="h-4 w-4 text-muted-foreground" />}
      </Button>
    </div>
  );
}

interface SectionListProps {
  sections: SectionItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onReorder: (sections: SectionItem[]) => void;
  onToggleVisibility: (id: string) => void;
}

export default function SectionList({ sections, selectedId, onSelect, onReorder, onToggleVisibility }: SectionListProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = sections.findIndex(s => s.id === active.id);
      const newIndex = sections.findIndex(s => s.id === over.id);
      const reordered = arrayMove(sections, oldIndex, newIndex).map((s, i) => ({ ...s, order: i }));
      onReorder(reordered);
    }
  };

  const sorted = [...sections].sort((a, b) => a.order - b.order);

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Seções da Página</h3>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={sorted.map(s => s.id)} strategy={verticalListSortingStrategy}>
          {sorted.map(item => (
            <SortableItem
              key={item.id}
              item={item}
              isSelected={selectedId === item.id}
              onSelect={() => onSelect(item.id)}
              onToggle={() => onToggleVisibility(item.id)}
            />
          ))}
        </SortableContext>
      </DndContext>
      <p className="text-xs text-muted-foreground mt-3">Arraste para reordenar • Clique no 👁 para ocultar</p>
    </div>
  );
}
