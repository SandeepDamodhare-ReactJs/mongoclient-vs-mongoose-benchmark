import { performance } from "node:perf_hooks";

export function forceGcIfAvailable() {
  if (typeof global.gc === "function") {
    global.gc();
  }
}

export function toMb(bytes) {
  return Number((bytes / (1024 * 1024)).toFixed(3));
}

export function cpuToMs(cpuUsageObj) {
  return Number(((cpuUsageObj.user + cpuUsageObj.system) / 1000).toFixed(3));
}

export async function measureOperation(fn) {
  forceGcIfAvailable();
  const memStart = process.memoryUsage();
  const cpuStart = process.cpuUsage();
  const t0 = performance.now();

  const result = await fn();

  const elapsedMs = Number((performance.now() - t0).toFixed(3));
  const cpuDelta = process.cpuUsage(cpuStart);
  const memEnd = process.memoryUsage();

  forceGcIfAvailable();
  const memAfterGc = process.memoryUsage();

  return {
    resultCount: typeof result === "number" ? result : Array.isArray(result) ? result.length : 1,
    elapsedMs,
    cpuMs: cpuToMs(cpuDelta),
    heapUsedDeltaMb: toMb(memEnd.heapUsed - memStart.heapUsed),
    heapUsedAfterGcDeltaMb: toMb(memAfterGc.heapUsed - memStart.heapUsed),
    rssDeltaMb: toMb(memEnd.rss - memStart.rss)
  };
}
