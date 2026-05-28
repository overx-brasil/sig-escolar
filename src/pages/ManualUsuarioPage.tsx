import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageTransition } from "@/components/ui/page-transition";
import { AccessibilityBar } from "@/components/AccessibilityBar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, BookOpen, ExternalLink } from "lucide-react";
import { manualUsuarioSections } from "@/config/manualUsuarioContent";
import { ScreenshotViewer } from "@/components/manual/ScreenshotViewer";

export default function ManualUsuarioPage() {
  const [activeTab, setActiveTab] = useState(manualUsuarioSections[0]?.id || "");
  const [openAccordionItems, setOpenAccordionItems] = useState<string[]>([]);
  const [selectedQuestion, setSelectedQuestion] = useState<string>("");
  const navigate = useNavigate();

  const totalQuestions = manualUsuarioSections.reduce(
    (acc, s) => acc + s.items.length,
    0
  );

  const handleSelectQuestion = (value: string) => {
    setSelectedQuestion(value);
    if (value === "all") {
      setOpenAccordionItems([]);
      return;
    }
    const [sectionId, idx] = value.split("__");
    setActiveTab(sectionId);
    setOpenAccordionItems([`${sectionId}-${idx}`]);
  };

  return (
    <PageTransition>
      <AccessibilityBar />
      <div className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <BookOpen className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-3xl font-bold text-foreground">
                Manual do Usuário
              </h1>
              <p className="text-muted-foreground">
                Guia completo para uso do SIG Escolar — Secretaria de Educação
              </p>
            </div>
          </div>
          <Badge variant="outline" className="w-fit">
            {totalQuestions} tópicos em {manualUsuarioSections.length} módulos
          </Badge>
        </div>

        <div className="relative max-w-md">
          <Select value={selectedQuestion} onValueChange={handleSelectQuestion}>
            <SelectTrigger className="pl-10">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <SelectValue placeholder="Buscar tópico no manual..." />
            </SelectTrigger>
            <SelectContent className="max-h-80">
              <SelectItem value="all">📋 Todos os tópicos</SelectItem>
              {manualUsuarioSections.map((section) => (
                <SelectGroup key={section.id}>
                  <SelectLabel className="flex items-center gap-1.5">
                    <span>{section.icon}</span> {section.title}
                  </SelectLabel>
                  {section.items.map((item, idx) => (
                    <SelectItem
                      key={`${section.id}__${idx}`}
                      value={`${section.id}__${idx}`}
                    >
                      {item.question}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <ScrollArea className="w-full">
            <TabsList className="flex w-max gap-1 mb-4">
              {manualUsuarioSections.map((section) => (
                <TabsTrigger key={section.id} value={section.id} className="gap-1.5 whitespace-nowrap">
                  <span>{section.icon}</span>
                  <span className="hidden sm:inline">{section.title}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </ScrollArea>

          {manualUsuarioSections.map((section) => (
            <TabsContent key={section.id} value={section.id}>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
                    <span className="text-2xl">{section.icon}</span>
                    {section.title}
                  </h2>
                  {section.moduleUrl && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate(section.moduleUrl!)}
                    >
                      <ExternalLink className="mr-1.5 h-4 w-4" />
                      Ir para o módulo
                    </Button>
                  )}
                </div>

                <Accordion
                  type="multiple"
                  value={openAccordionItems}
                  onValueChange={setOpenAccordionItems}
                  className="space-y-2"
                >
                  {section.items.map((item, idx) => (
                    <AccordionItem
                      key={idx}
                      value={`${section.id}-${idx}`}
                      className="border rounded-lg px-4 bg-card"
                    >
                      <AccordionTrigger className="text-base font-medium hover:no-underline text-left">
                        {item.question}
                      </AccordionTrigger>
                      <AccordionContent>
                        <p className="text-muted-foreground leading-relaxed pb-2">
                          {item.answer}
                        </p>
                        {item.screenshots && item.screenshots.length > 0 && (
                          <ScreenshotViewer
                            screenshots={item.screenshots}
                            className="mt-3"
                          />
                        )}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </PageTransition>
  );
}