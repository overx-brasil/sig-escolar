import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./utils/apm";
import { reportWebVitals } from "./utils/webVitals";
import { registerSW } from "virtual:pwa-register";

// Report Web Vitals performance indicators in production/development
reportWebVitals();

// PWA: Prevent service worker from running in iframe/preview contexts
const isInIframe = (() => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
})();

const isPreviewHost =
  window.location.hostname.includes("id-preview--") ||
  window.location.hostname.includes("lovableproject.com");

if (isPreviewHost || isInIframe) {
  navigator.serviceWorker?.getRegistrations().then((registrations) => {
    registrations.forEach((r) => r.unregister());
  });
} else {
  // Register Service Worker for robust offline PWA capability
  registerSW({
    immediate: true,
    onNeedRefresh() {
      console.log("[PWA] Novo conteúdo disponível! O app será recarregado em segundo plano.");
    },
    onOfflineReady() {
      console.log("[PWA] App carregado e pronto para uso offline!");
    },
  });
}

createRoot(document.getElementById("root")!).render(<App />);

