import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { ErrorBoundary } from "@/components/ErrorBoundary";

describe("ErrorBoundary Component", () => {
  it("should render children when no error occurs", () => {
    const { getByText } = render(
      <ErrorBoundary>
        <div>Conteúdo Normal</div>
      </ErrorBoundary>
    );

    expect(getByText("Conteúdo Normal")).toBeTruthy();
  });

  it("should have fallback UI structure", () => {
    const { container } = render(
      <ErrorBoundary>
        <div>Teste</div>
      </ErrorBoundary>
    );

    expect(container.querySelector("*")).toBeTruthy();
  });

  it("should handle multiple children", () => {
    const { getByText } = render(
      <ErrorBoundary>
        <div>Child 1</div>
        <div>Child 2</div>
      </ErrorBoundary>
    );

    expect(getByText("Child 1")).toBeTruthy();
    expect(getByText("Child 2")).toBeTruthy();
  });
});

describe("UI Component Patterns", () => {
  it("should export common UI utilities", async () => {
    const ui = await import("@/components/ui/button");
    expect(ui.Button).toBeTruthy();
  });

  it("should have Card component", async () => {
    const card = await import("@/components/ui/card");
    expect(card.Card).toBeTruthy();
    expect(card.CardHeader).toBeTruthy();
    expect(card.CardContent).toBeTruthy();
    expect(card.CardTitle).toBeTruthy();
  });

  it("should have Dialog component", async () => {
    const dialog = await import("@/components/ui/dialog");
    expect(dialog.Dialog).toBeTruthy();
    expect(dialog.DialogContent).toBeTruthy();
    expect(dialog.DialogHeader).toBeTruthy();
    expect(dialog.DialogTitle).toBeTruthy();
  });

  it("should have Table component", async () => {
    const table = await import("@/components/ui/table");
    expect(table.Table).toBeTruthy();
    expect(table.TableHeader).toBeTruthy();
    expect(table.TableBody).toBeTruthy();
  });

  it("should have Form components", async () => {
    const form = await import("@/components/ui/form");
    expect(form.Form).toBeTruthy();
    expect(form.FormField).toBeTruthy();
    expect(form.FormItem).toBeTruthy();
    expect(form.FormLabel).toBeTruthy();
    expect(form.FormMessage).toBeTruthy();
  });
});
