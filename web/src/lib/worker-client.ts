import type { AnalysisSummary, ColumnMapping } from "@/core";
import type {
  ParsedPayload,
  WorkerRequest,
  WorkerResponse,
} from "@/workers/analytics.worker";

export class AnalyticsWorkerClient {
  private worker: Worker | null = null;

  private ensureWorker(): Worker {
    if (typeof Worker === "undefined") {
      throw new Error("Web Worker tidak tersedia di lingkungan ini.");
    }
    if (!this.worker) {
      this.worker = new Worker(
        new URL("../workers/analytics.worker.ts", import.meta.url),
        { type: "module" }
      );
    }
    return this.worker;
  }

  async parseFile(
    file: File,
    onProgress?: (label: string) => void
  ): Promise<ParsedPayload> {
    const buffer = await file.arrayBuffer();
    const worker = this.ensureWorker();

    return new Promise<ParsedPayload>((resolve, reject) => {
      const cleanup = () => {
        worker.removeEventListener("message", handleMessage);
        worker.removeEventListener("error", handleError);
      };

      const handleMessage = (event: MessageEvent<WorkerResponse>) => {
        const res = event.data;
        if (res.type === "progress") {
          onProgress?.(res.label);
        } else if (res.type === "parsed") {
          cleanup();
          resolve(res.payload);
        } else if (res.type === "error") {
          cleanup();
          reject(new Error(res.message));
        }
      };

      const handleError = () => {
        cleanup();
        reject(new Error("Gagal menjalankan Web Worker pembaca file."));
      };

      worker.addEventListener("message", handleMessage);
      worker.addEventListener("error", handleError);
      worker.postMessage(
        { type: "parse", buffer, fileName: file.name } satisfies WorkerRequest,
        [buffer]
      );
    });
  }

  async analyze(
    mapping: ColumnMapping,
    periodLabel: string,
    fileName: string,
    onProgress?: (label: string) => void
  ): Promise<AnalysisSummary> {
    const worker = this.ensureWorker();

    return new Promise<AnalysisSummary>((resolve, reject) => {
      const cleanup = () => {
        worker.removeEventListener("message", handleMessage);
        worker.removeEventListener("error", handleError);
      };

      const handleMessage = (event: MessageEvent<WorkerResponse>) => {
        const res = event.data;
        if (res.type === "progress") {
          onProgress?.(res.label);
        } else if (res.type === "result") {
          cleanup();
          resolve(res.summary);
        } else if (res.type === "error") {
          cleanup();
          reject(new Error(res.message));
        }
      };

      const handleError = () => {
        cleanup();
        reject(new Error("Gagal menyelesaikan perhitungan di Web Worker."));
      };

      worker.addEventListener("message", handleMessage);
      worker.addEventListener("error", handleError);
      worker.postMessage({
        type: "analyze",
        mapping,
        periodLabel,
        fileName,
      } satisfies WorkerRequest);
    });
  }

  dispose(): void {
    this.worker?.terminate();
    this.worker = null;
  }
}
