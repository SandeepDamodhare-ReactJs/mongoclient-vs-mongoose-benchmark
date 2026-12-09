export const config = {
  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017",
  dbName: process.env.MONGO_DB || "benchmark_driver_perf",
  collectionName: process.env.MONGO_COLLECTION || "records_bench",
  defaultScales: [100, 10000],
  defaultRuns: 3
};
