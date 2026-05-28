import { useState } from "react";
import { PageTransition } from "@/components/ui/page-transition";
import { AccessibilityBar } from "@/components/AccessibilityBar";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Search, Code, BookOpen } from "lucide-react";
import { manualDesenvolvedorSections } from "@/config/manualDesenvolvedorContent";
import { ScreenshotViewer } from "@/components/manual/ScreenshotViewer";
import ReactMarkdown from "react-markdown";

export default function ManualDesenvolvedorPage() {
  const [search, setSearch] = useState("");
  const lowerSearch = search.toLowerCase();

  const filtered = manualDesenvolvedorSections.filter(
    (s) =>
      !search ||
      s.title.toLowerCase().includes(lowerSearch) ||
      s.content.toLowerCase().includes(lowerSearch)
  );

  return (
    <PageTransition>
      <AccessibilityBar />
      <div className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Code className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-3xl font-bold text-foreground">
                Manual do Desenvolvedor
              </h1>
              <p className="text-muted-foreground">
                Documentação técnica para novos programadores do SIG Escolar
              </p>
            </div>
          </div>
          <Badge variant="outline" className="w-fit">
            <BookOpen className="mr-1 h-3 w-3" />
            {manualDesenvolvedorSections.length} seções
          </Badge>
        </div>

        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar na documentação..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        {filtered.length === 0 ? (
          <p className="text-muted-foreground py-8 text-center">
            Nenhuma seção encontrada para "{search}".
          </p>
        ) : (
          <ScrollArea className="h-[calc(100vh-280px)]">
            <Accordion type="multiple" className="space-y-2">
              {filtered.map((section) => (
                <AccordionItem
                  key={section.id}
                  value={section.id}
                  className="border rounded-lg px-4 bg-card"
                >
                  <AccordionTrigger className="text-lg font-semibold hover:no-underline">
                    <span className="flex items-center gap-2">
                      <span className="text-xl">{section.icon}</span>
                      {section.title}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="prose prose-sm dark:prose-invert max-w-none pb-4">
                      <ReactMarkdown
                        components={{
                          code({ className, children, ...props }) {
                            const isBlock = className?.includes("language-");
                            if (isBlock) {
                              return (
                                <pre className="bg-muted rounded-md p-4 overflow-x-auto text-sm">
                                  <code className={className} {...props}>
                                    {children}
                                  </code>
                                </pre>
                              );
                            }
                            return (
                              <code
                                className="bg-muted px-1.5 py-0.5 rounded text-sm font-mono"
                                {...props}
                              >
                                {children}
                              </code>
                            );
                          },
                          table({ children }) {
                            return (
                              <div className="overflow-x-auto">
                                <table className="min-w-full border-collapse border border-border text-sm">
                                  {children}
                                </table>
                              </div>
                            );
                          },
                          th({ children }) {
                            return (
                              <th className="border border-border bg-muted px-3 py-2 text-left font-semibold">
                                {children}
                              </th>
                            );
                          },
                          td({ children }) {
                            return (
                              <td className="border border-border px-3 py-2">
                                {children}
                              </td>
                            );
                          },
                        }}
                      >
                        {section.content}
                      </ReactMarkdown>
                    </div>
                    {section.screenshots && section.screenshots.length > 0 && (
                      <ScreenshotViewer
                        screenshots={section.screenshots}
                        className="mt-2 mb-4"
                      />
                    )}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </ScrollArea>
        )}
      </div>
    </PageTransition>
  );
}
