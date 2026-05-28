import { ReactNode } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { AppHeader } from "./AppHeader";
import { Breadcrumbs } from "./Breadcrumbs";
import { PageHelp } from "@/components/help/PageHelp";
import { AuraManager } from "@/components/aura-help/AuraManager";
import { AIAgentButton } from "@/components/ai-agent/AIAgentButton";
import { AccessibilityBar } from "@/components/AccessibilityBar";

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0 bg-background/50">
          <AppHeader />
          <main className="flex-1 p-4 sm:p-8 overflow-auto">
            <div className="max-w-[1600px] mx-auto space-y-6">
              <Breadcrumbs />
              {children}
            </div>
          </main>
        </div>
      </div>
      <PageHelp />
      <AuraManager />
      <AIAgentButton />
      <AccessibilityBar />
    </SidebarProvider>
  );
}
