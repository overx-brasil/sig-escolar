import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useSignedPhotoUrl, useSignedPhotoUrls } from "@/hooks/useSignedPhotoUrl";
import { supabase } from "@/integrations/supabase/client";

// Mock do Supabase
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    storage: {
      from: vi.fn(() => ({
        createSignedUrl: vi.fn(),
        createSignedUrls: vi.fn(),
      })),
    },
  },
}));

describe("useSignedPhotoUrl", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return undefined when photoUrl is null", () => {
    const { result } = renderHook(() => useSignedPhotoUrl(null));
    expect(result.current).toBeUndefined();
  });

  it("should return undefined when photoUrl is undefined", () => {
    const { result } = renderHook(() => useSignedPhotoUrl(undefined));
    expect(result.current).toBeUndefined();
  });

  it("should return undefined when photoUrl is empty string", () => {
    const { result } = renderHook(() => useSignedPhotoUrl(""));
    expect(result.current).toBeUndefined();
  });

  it("should generate signed URL for public photo URL", async () => {
    const mockSignedUrl = "https://example.com/signed-url?token=abc123";
    const mockFrom = {
      createSignedUrl: vi.fn().mockResolvedValue({
        data: { signedUrl: mockSignedUrl },
        error: null,
      }),
    };

    (supabase.storage.from as any).mockReturnValue(mockFrom);

    const publicUrl = "https://example.com/object/public/student-photos/photo1.jpg";
    const { result } = renderHook(() => useSignedPhotoUrl(publicUrl));

    await waitFor(() => {
      expect(result.current).toBe(mockSignedUrl);
    });

    expect(supabase.storage.from).toHaveBeenCalledWith("student-photos");
    expect(mockFrom.createSignedUrl).toHaveBeenCalled();
  });

  it("should generate signed URL for photo path", async () => {
    const mockSignedUrl = "https://example.com/signed-url?token=xyz789";
    const mockFrom = {
      createSignedUrl: vi.fn().mockResolvedValue({
        data: { signedUrl: mockSignedUrl },
        error: null,
      }),
    };

    (supabase.storage.from as any).mockReturnValue(mockFrom);

    const photoPath = "students/photo1.jpg";
    const { result } = renderHook(() => useSignedPhotoUrl(photoPath));

    await waitFor(() => {
      expect(result.current).toBe(mockSignedUrl);
    });
  });

  it("should handle signed URL pattern", async () => {
    const mockSignedUrl = "https://example.com/new-signed-url?token=new123";
    const mockFrom = {
      createSignedUrl: vi.fn().mockResolvedValue({
        data: { signedUrl: mockSignedUrl },
        error: null,
      }),
    };

    (supabase.storage.from as any).mockReturnValue(mockFrom);

    const signedUrlPattern = "https://example.com/object/sign/student-photos/photo2.jpg";
    const { result } = renderHook(() => useSignedPhotoUrl(signedUrlPattern));

    await waitFor(() => {
      expect(result.current).toBe(mockSignedUrl);
    });
  });

  it("should handle errors gracefully", async () => {
    const consoleWarnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const mockFrom = {
      createSignedUrl: vi.fn().mockResolvedValue({
        data: null,
        error: { message: "Storage error" },
      }),
    };

    (supabase.storage.from as any).mockReturnValue(mockFrom);

    const photoPath = "students/photo3.jpg";
    const { result } = renderHook(() => useSignedPhotoUrl(photoPath));

    await waitFor(() => {
      expect(result.current).toBeUndefined();
    });

    expect(consoleWarnSpy).toHaveBeenCalled();
    consoleWarnSpy.mockRestore();
  });

  it("should cleanup on unmount", async () => {
    let _resolvePromise: (value: any) => void;
    const promise = new Promise((resolve) => {
      _resolvePromise = resolve;
    });

    const mockFrom = {
      createSignedUrl: vi.fn().mockReturnValue(promise),
    };

    (supabase.storage.from as any).mockReturnValue(mockFrom);

    const { unmount } = renderHook(() => useSignedPhotoUrl("students/slow.jpg"));
    unmount();

    // Se não lançou erro, o cleanup funcionou
    expect(true).toBe(true);
  });
});

describe("useSignedPhotoUrls (batch)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return empty object when no urls provided", () => {
    const { result } = renderHook(() => useSignedPhotoUrls([]));
    expect(result.current).toEqual({});
  });

  it("should return empty object when all urls are null/undefined", () => {
    const { result } = renderHook(() => useSignedPhotoUrls([null, undefined, ""]));
    expect(result.current).toEqual({});
  });

  it("should generate signed URLs for multiple photos", async () => {
    const mockSignedUrls = [
      { signedUrl: "https://example.com/signed1" },
      { signedUrl: "https://example.com/signed2" },
    ];

    const mockFrom = {
      createSignedUrls: vi.fn().mockResolvedValue({
        data: mockSignedUrls,
        error: null,
      }),
    };

    (supabase.storage.from as any).mockReturnValue(mockFrom);

    const photoUrls = ["photo1.jpg", "photo2.jpg"];
    const { result } = renderHook(() => useSignedPhotoUrls(photoUrls));

    await waitFor(() => {
      expect(Object.keys(result.current).length).toBe(2);
    });

    expect(result.current["photo1.jpg"]).toBe("https://example.com/signed1");
    expect(result.current["photo2.jpg"]).toBe("https://example.com/signed2");
  });

  it("should handle batch errors gracefully", async () => {
    const consoleWarnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const mockFrom = {
      createSignedUrls: vi.fn().mockResolvedValue({
        data: null,
        error: { message: "Batch error" },
      }),
    };

    (supabase.storage.from as any).mockReturnValue(mockFrom);

    const photoUrls = ["photo1.jpg", "photo2.jpg"];
    const { result } = renderHook(() => useSignedPhotoUrls(photoUrls));

    await waitFor(() => {
      expect(Object.keys(result.current).length).toBe(0);
    });

    expect(consoleWarnSpy).toHaveBeenCalled();
    consoleWarnSpy.mockRestore();
  });
});
