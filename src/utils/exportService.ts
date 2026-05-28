// Export Service using Background Web Workers
// Protects the Main UI Thread from freezing during huge file exports (WCAG AAA and performance standards)

export async function processHeavyExport(data: any[], query: string): Promise<any[]> {
  return new Promise((resolve, reject) => {
    try {
      // Spawn standard HTML5 Web Worker using Vite standard module URL
      const worker = new Worker(
        new URL("./export.worker.ts", import.meta.url),
        { type: "module" }
      );

      worker.onmessage = (event) => {
        resolve(event.data.filteredData);
        worker.terminate();
      };

      worker.onerror = (error) => {
        reject(error);
        worker.terminate();
      };

      worker.postMessage({ data, query });
    } catch (e) {
      // Fallback for environment constraints
      console.warn("[ExportService] Web Worker failed to spawn, using fallback main-thread execution");
      const filtered = data.filter((item: any) => {
        if (!query) return true;
        return JSON.stringify(item).toLowerCase().includes(query.toLowerCase());
      });
      resolve(filtered);
    }
  });
}
