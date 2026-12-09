import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { MongoClient } from "mongodb";
import { config } from "./config.js";
import { BenchmarkRecord } from "./schema.js";
import { measureOperation } from "./metrics.js";

function parseArgs(argv) {
  const args = {
    scales: config.defaultScales,
    runs: config.defaultRuns
  };
  for (const arg of argv.slice(2)) {
    if (arg.startsWith("--scales=")) {
      args.scales = arg
        .replace("--scales=", "")
        .split(",")
        .map((n) => Number(n.trim()))
        .filter((n) => Number.isFinite(n) && n > 0);
    } else if (arg.startsWith("--runs=")) {
      const r = Number(arg.replace("--runs=", "").trim());
      if (Number.isFinite(r) && r > 0) args.runs = r;
    }
  }
  return args;
}

function generateDocs(count, runTag) {
  const docs = new Array(count);
  for (let i = 0; i < count; i++) {
    docs[i] = {
      code: `${runTag}_DOC_${i}`,
      category: i % 2 === 0 ? "alpha" : "beta",
      amount: (i * 17) % 10000,
      active: i % 3 !== 0,
      tags: ["bench", i % 5 === 0 ? "priority" : "standard"],
      meta: {
        region: i % 4 === 0 ? "ap-south" : "us-east",
        tier: (i % 3) + 1
      },
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }
  return docs;
}

async function runScaleSuite(scale, runs, nativeCol) {
  const records = [];

  for (let r = 1; r <= runs; r++) {
    const tag = `s${scale}_r${r}`;

    // Clean state before run
    await nativeCol.deleteMany({});
    const seedDocs = generateDocs(scale, tag);

    // 1. CREATE (MongoClient)
    const mCreate = await measureOperation(async () => {
      const res = await nativeCol.insertMany(seedDocs, { ordered: false });
      return res.insertedCount;
    });

    // 2. READ (MongoClient)
    const mRead = await measureOperation(async () => {
      return nativeCol.find({ category: "alpha" }).toArray();
    });

    // 3. UPDATE (MongoClient)
    const mUpdate = await measureOperation(async () => {
      const res = await nativeCol.updateMany(
        { category: "alpha" },
        { $inc: { amount: 1 } }
      );
      return res.modifiedCount;
    });

    // 4. DELETE (MongoClient)
    const mDelete = await measureOperation(async () => {
      const res = await nativeCol.deleteMany({ category: "beta" });
      return res.deletedCount;
    });

    // Reset and seed for Mongoose standard
    await nativeCol.deleteMany({});
    const mgCreateDocs = generateDocs(scale, `${tag}_mg`);

    // 1. CREATE (Mongoose)
    const gCreate = await measureOperation(async () => {
      const inserted = await BenchmarkRecord.insertMany(mgCreateDocs, { ordered: false });
      return inserted.length;
    });

    // 2. READ (Mongoose standard Document hydration)
    const gRead = await measureOperation(async () => {
      return BenchmarkRecord.find({ category: "alpha" }).exec();
    });

    // 2b. READ (Mongoose .lean())
    const gReadLean = await measureOperation(async () => {
      return BenchmarkRecord.find({ category: "alpha" }).lean().exec();
    });

    // 3. UPDATE (Mongoose)
    const gUpdate = await measureOperation(async () => {
      const res = await BenchmarkRecord.updateMany(
        { category: "alpha" },
        { $inc: { amount: 1 } }
      ).exec();
      return res.modifiedCount;
    });

    // 4. DELETE (Mongoose)
    const gDelete = await measureOperation(async () => {
      const res = await BenchmarkRecord.deleteMany({ category: "beta" }).exec();
      return res.deletedCount;
    });

    records.push(
      { scale, run: r, driver: "MongoClient", op: "create", ...mCreate },
      { scale, run: r, driver: "MongoClient", op: "read", ...mRead },
      { scale, run: r, driver: "MongoClient", op: "update", ...mUpdate },
      { scale, run: r, driver: "MongoClient", op: "delete", ...mDelete },
      { scale, run: r, driver: "Mongoose", op: "create", ...gCreate },
      { scale, run: r, driver: "Mongoose", op: "read", ...gRead },
      { scale, run: r, driver: "Mongoose-lean", op: "read-lean", ...gReadLean },
      { scale, run: r, driver: "Mongoose", op: "update", ...gUpdate },
      { scale, run: r, driver: "Mongoose", op: "delete", ...gDelete }
    );
  }

  return records;
}

async function main() {
  const { scales, runs } = parseArgs(process.argv);
  const client = new MongoClient(config.mongoUri);
  await client.connect();
  const nativeCol = client.db(config.dbName).collection(config.collectionName);

  await mongoose.connect(config.mongoUri, { dbName: config.dbName });
  await BenchmarkRecord.init();

  // Warmup
  await nativeCol.insertMany(generateDocs(25, "warmup"));
  await nativeCol.deleteMany({});

  const allResults = [];
  for (const scale of scales) {
    console.log(`Running benchmark suite for scale=${scale} (${runs} runs)...`);
    const suiteRows = await runScaleSuite(scale, runs, nativeCol);
    allResults.push(...suiteRows);
  }

  await nativeCol.deleteMany({});
  await mongoose.disconnect();
  await client.close();

  const outDir = path.resolve("results");
  fs.mkdirSync(outDir, { recursive: true });
  const jsonPath = path.join(outDir, "benchmark_results.json");
  fs.writeFileSync(
    jsonPath,
    JSON.stringify(
      {
        timestamp: new Date().toISOString(),
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
        results: allResults
      },
      null,
      2
    )
  );

  console.log(`Saved benchmark results to ${jsonPath}`);
}

main().catch((err) => {
  console.error("Benchmark failed:", err);
  process.exit(1);
});
