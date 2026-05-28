import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useTheme } from "@/hooks/useTheme";

describe("useTheme Hook", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("dark");
  });

  it("should return light theme by default", () => {
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("light");
  });

  it("should toggle from light to dark", () => {
    const { result } = renderHook(() => useTheme());
    
    expect(result.current.theme).toBe("light");
    
    act(() => {
      result.current.toggleTheme();
    });
    
    expect(result.current.theme).toBe("dark");
  });

  it("should toggle from dark to light", () => {
    localStorage.setItem("edugestao-theme", "dark");
    
    const { result } = renderHook(() => useTheme());
    
    expect(result.current.theme).toBe("dark");
    
    act(() => {
      result.current.toggleTheme();
    });
    
    expect(result.current.theme).toBe("light");
  });

  it("should persist theme in localStorage", () => {
    const { result } = renderHook(() => useTheme());
    
    act(() => {
      result.current.toggleTheme();
    });
    
    expect(localStorage.getItem("edugestao-theme")).toBe("dark");
  });

  it("should add dark class to document when theme is dark", () => {
    const { result } = renderHook(() => useTheme());
    
    act(() => {
      result.current.toggleTheme();
    });
    
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("should remove dark class from document when theme is light", () => {
    localStorage.setItem("edugestao-theme", "dark");
    
    const { result } = renderHook(() => useTheme());
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    
    act(() => {
      result.current.toggleTheme();
    });
    
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("should restore theme from localStorage on mount", () => {
    localStorage.setItem("edugestao-theme", "dark");
    
    const { result } = renderHook(() => useTheme());
    
    expect(result.current.theme).toBe("dark");
  });

  it("should toggle multiple times correctly", () => {
    const { result } = renderHook(() => useTheme());
    
    act(() => {
      result.current.toggleTheme(); // light -> dark
    });
    expect(result.current.theme).toBe("dark");
    
    act(() => {
      result.current.toggleTheme(); // dark -> light
    });
    expect(result.current.theme).toBe("light");
    
    act(() => {
      result.current.toggleTheme(); // light -> dark
    });
    expect(result.current.theme).toBe("dark");
  });

  it("should return toggleTheme function", () => {
    const { result } = renderHook(() => useTheme());
    
    expect(typeof result.current.toggleTheme).toBe("function");
  });

  it("should handle light theme preference from system", () => {
    // Simula sistema com tema claro
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false, // prefers-color-scheme: light
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    
    localStorage.clear();
    
    const { result } = renderHook(() => useTheme());
    
    expect(result.current.theme).toBe("light");
    
    window.matchMedia = originalMatchMedia;
  });

  it("should handle dark theme preference from system", () => {
    // Simula sistema com tema escuro
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: true, // prefers-color-scheme: dark
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    
    localStorage.clear();
    
    const { result } = renderHook(() => useTheme());
    
    expect(result.current.theme).toBe("dark");
    
    window.matchMedia = originalMatchMedia;
  });
});
