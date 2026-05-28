import { describe, it, expect, beforeEach } from "vitest";
import { useGodModeStore } from "@/stores/useGodModeStore";

describe("useGodModeStore", () => {
  beforeEach(() => {
    localStorage.removeItem("sigescolar-godmode-storage");
  });

  it("should have modules object defined", () => {
    const state = useGodModeStore.getState();
    expect(state.modules).toBeDefined();
    expect(typeof state.modules).toBe("object");
  });

  it("should toggle criminal_check module", () => {
    const store = useGodModeStore.getState();
    const initial = store.modules.criminal_check;

    store.toggleModule("criminal_check");
    expect(useGodModeStore.getState().modules.criminal_check).toBe(!initial);
  });

  it("should toggle spot_3d module", () => {
    const store = useGodModeStore.getState();
    const initial = store.modules.spot_3d;

    store.toggleModule("spot_3d");
    expect(useGodModeStore.getState().modules.spot_3d).toBe(!initial);
  });

  it("should toggle sig_ai module", () => {
    const store = useGodModeStore.getState();
    const initial = store.modules.sig_ai;

    store.toggleModule("sig_ai");
    expect(useGodModeStore.getState().modules.sig_ai).toBe(!initial);
  });

  it("should enable all modules", () => {
    useGodModeStore.getState().enableAll();

    const state = useGodModeStore.getState();
    expect(state.modules.criminal_check).toBe(true);
    expect(state.modules.spot_3d).toBe(true);
    expect(state.modules.sig_ai).toBe(true);
    expect(state.modules.whatsapp_bot).toBe(true);
    expect(state.modules.transparency_hub).toBe(true);
    expect(state.modules.facial_recognition).toBe(true);
    expect(state.modules.oidc_govbr).toBe(true);
  });

  it("should disable all modules", () => {
    useGodModeStore.getState().disableAll();

    const state = useGodModeStore.getState();
    expect(state.modules.criminal_check).toBe(false);
    expect(state.modules.spot_3d).toBe(false);
    expect(state.modules.sig_ai).toBe(false);
    expect(state.modules.whatsapp_bot).toBe(false);
    expect(state.modules.transparency_hub).toBe(false);
    expect(state.modules.facial_recognition).toBe(false);
    expect(state.modules.oidc_govbr).toBe(false);
  });

  it("should persist state in localStorage", () => {
    useGodModeStore.getState().enableAll();

    const stored = localStorage.getItem("sigescolar-godmode-storage");
    expect(stored).toBeTruthy();

    const parsed = JSON.parse(stored!);
    expect(parsed.state.modules.sig_ai).toBe(true);
  });

  it("should toggle multiple modules independently", () => {
    useGodModeStore.getState().disableAll();

    useGodModeStore.getState().toggleModule("criminal_check");
    expect(useGodModeStore.getState().modules.criminal_check).toBe(true);
    expect(useGodModeStore.getState().modules.whatsapp_bot).toBe(false);

    useGodModeStore.getState().toggleModule("whatsapp_bot");
    expect(useGodModeStore.getState().modules.criminal_check).toBe(true);
    expect(useGodModeStore.getState().modules.whatsapp_bot).toBe(true);
  });

  it("should not affect other modules when toggling one", () => {
    const store = useGodModeStore.getState();
    const initialState = { ...store.modules };

    store.toggleModule("criminal_check");
    const newState = useGodModeStore.getState().modules;

    Object.keys(initialState).forEach(key => {
      if (key !== "criminal_check") {
        expect(newState[key as keyof typeof newState]).toBe(initialState[key as keyof typeof initialState]);
      }
    });
  });

  it("should have toggleModule function", () => {
    const store = useGodModeStore.getState();
    expect(typeof store.toggleModule).toBe("function");
  });

  it("should have enableAll function", () => {
    const store = useGodModeStore.getState();
    expect(typeof store.enableAll).toBe("function");
  });

  it("should have disableAll function", () => {
    const store = useGodModeStore.getState();
    expect(typeof store.disableAll).toBe("function");
  });
});
