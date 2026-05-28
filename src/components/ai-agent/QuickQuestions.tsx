import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";

interface QuickQuestionsProps {
  questionsByCategory: Record<string, any[]>;
  onSelect: (question: string) => void;
}

export function QuickQuestions({ questionsByCategory, onSelect }: QuickQuestionsProps) {
  const categories = Object.keys(questionsByCategory);

  if (categories.length === 0) return null;

  return (
    <div className="px-3 pb-3">
      <p className="text-xs font-medium text-muted-foreground mb-2 px-1">Perguntas sugeridas</p>
      <Accordion type="multiple" defaultValue={[categories[0]]} className="space-y-1">
        {categories.map((category) => (
          <AccordionItem key={category} value={category} className="border rounded-lg overflow-hidden">
            <AccordionTrigger className="px-3 py-2 text-sm font-medium hover:no-underline hover:bg-accent/50">
              {category}
            </AccordionTrigger>
            <AccordionContent className="px-2 pb-2 pt-0">
              <div className="space-y-1">
                {questionsByCategory[category].map((q: any) => (
                  <Button
                    key={q.id}
                    variant="ghost"
                    size="sm"
                    className="w-full justify-start text-left h-auto py-2 px-2 text-xs font-normal whitespace-normal"
                    onClick={() => onSelect(q.question_text)}
                  >
                    <span className="mr-2 shrink-0">{q.question_icon}</span>
                    <span className="line-clamp-2">{q.question_text}</span>
                  </Button>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
