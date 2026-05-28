// Heavy Export Computation Web Worker
// Performs data transformation and filtering in a background thread to prevent blocking the UI main thread

self.onmessage = (event: MessageEvent) => {
  const { data, query } = event.data;
  console.log("[Worker] Processing heavy data export in background thread...");

  // Simulate heavy processing (e.g. formatting and filtering 10,000+ records)
  const filteredData = data.filter((item: any) => {
    if (!query) return true;
    return JSON.stringify(item).toLowerCase().includes(query.toLowerCase());
  });

  // Return processed results to main thread
  self.postMessage({ filteredData });
};

export {};
