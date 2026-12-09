import fs from "node:fs";
import path from "node:path";

const inputPath = path.resolve("results/benchmark_results.json");
if (!fs.existsSync(inputPath)) {
  console.error("No results/benchmark_results.json found. Run `npm run bench` first.");
  process.exit(1);
}

const payload = JSON.parse(fs.readFileSync(inputPath, "utf8"));
const groups = new Map();

for (const row of payload.results) {
  const key = `${row.scale}__${row.op}__${row.driver}`;
  if (!groups.has(key)) {
    groups.set(key, {
      scale: row.scale,
      op: row.op,
      driver: row.driver,
      elapsed: [],
      cpu: [],
      heap: []
    });
  }
  const g = groups.get(key);
  g.elapsed.push(row.elapsedMs);
  g.cpu.push(row.cpuMs);
  g.heap.push(row.heapUsedDeltaMb);
}

const avg = (arr) => Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(2));

console.log("| Scale | Operation | Driver | Avg Time (ms) | Avg CPU (ms) | Avg Heap Delta (MB) |");
console.log("| :--- | :--- | :--- | ---: | ---: | ---: |");

for (const g of groups.values()) {
  console.log(
    `| ${g.scale} | ${g.op} | ${g.driver} | ${avg(g.elapsed)} | ${avg(g.cpu)} | ${avg(g.heap)} |`
  );
}
