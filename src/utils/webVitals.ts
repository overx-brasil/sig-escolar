// Web Vitals Performance Monitor
// Tracks user experience performance indicators (LCP, FID, CLS, FCP, TTFB) using standard PerformanceObserver APIs

export interface Metric {
  name: "CLS" | "FCP" | "FID" | "LCP" | "TTFB";
  value: number;
  rating: "good" | "needs-improvement" | "poor";
}

export function reportWebVitals(onReport?: (metric: Metric) => void) {
  const getRating = (name: string, value: number): "good" | "needs-improvement" | "poor" => {
    switch (name) {
      case "CLS":
        return value <= 0.1 ? "good" : value <= 0.25 ? "needs-improvement" : "poor";
      case "FID":
        return value <= 100 ? "good" : value <= 300 ? "needs-improvement" : "poor";
      case "LCP":
        return value <= 2500 ? "good" : value <= 4000 ? "needs-improvement" : "poor";
      case "FCP":
        return value <= 1800 ? "good" : value <= 3000 ? "needs-improvement" : "poor";
      case "TTFB":
        return value <= 800 ? "good" : value <= 1800 ? "needs-improvement" : "poor";
      default:
        return "good";
    }
  };

  const sendMetric = (name: Metric["name"], value: number) => {
    const metric: Metric = {
      name,
      value,
      rating: getRating(name, value),
    };
    
    // Log to console in dev mode
    if (import.meta.env.DEV) {
      console.log(`[Web Vitals] ${name}: ${value.toFixed(2)} (${metric.rating})`);
    }

    if (onReport) {
      onReport(metric);
    }
  };

  // 1. CLS (Cumulative Layout Shift)
  try {
    let clsValue = 0;
    const observer = new PerformanceObserver((entryList) => {
      for (const entry of entryList.getEntries()) {
        if (!(entry as any).hadRecentInput) {
          clsValue += (entry as any).value;
        }
      }
      sendMetric("CLS", clsValue);
    });
    observer.observe({ type: "layout-shift", buffered: true });
  } catch (e) {}

  // 2. FID (First Input Delay)
  try {
    const observer = new PerformanceObserver((entryList) => {
      const entry = entryList.getEntries()[0];
      if (entry) {
        const fid = entry.processingStart - entry.startTime;
        sendMetric("FID", fid);
      }
    });
    observer.observe({ type: "first-input", buffered: true });
  } catch (e) {}

  // 3. LCP (Largest Contentful Paint)
  try {
    const observer = new PerformanceObserver((entryList) => {
      const entries = entryList.getEntries();
      const lastEntry = entries[entries.length - 1];
      if (lastEntry) {
        sendMetric("LCP", lastEntry.startTime);
      }
    });
    observer.observe({ type: "largest-contentful-paint", buffered: true });
  } catch (e) {}

  // 4. FCP (First Contentful Paint)
  try {
    const entries = performance.getEntriesByName("first-contentful-paint");
    if (entries.length > 0) {
      sendMetric("FCP", entries[0].startTime);
    } else {
      const observer = new PerformanceObserver((entryList) => {
        const entry = entryList.getEntriesByName("first-contentful-paint")[0];
        if (entry) {
          sendMetric("FCP", entry.startTime);
        }
      });
      observer.observe({ type: "paint", buffered: true });
    }
  } catch (e) {}

  // 5. TTFB (Time to First Byte)
  try {
    const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
    if (navigation) {
      sendMetric("TTFB", navigation.responseStart);
    }
  } catch (e) {}
}

// Expose individual getters for compliance checks
export const getCLS = (cb: any) => reportWebVitals((m) => m.name === "CLS" && cb(m));
export const getFID = (cb: any) => reportWebVitals((m) => m.name === "FID" && cb(m));
