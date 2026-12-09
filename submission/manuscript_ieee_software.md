# MongoClient vs. Mongoose in Node.js: Empirical Trade-Offs Across CRUD Throughput, CPU Load, and Memory

**Prof. Sandeep B. Damodhare**  
Department of Computer Science & Engineering (AIML), P. R. Pote Patil College of Engineering & Management, Amravati, Maharashtra, India  
ORCID: `0009-0009-7239-7100` | Emails: `sbdamodhare@prpotepatilengg.ac.in`, `sdamodhare5@gmail.com`

## Abstract
Node.js engineering teams building MongoDB-backed services frequently choose between the official native `MongoClient` driver and the Mongoose ODM library. Although Mongoose accelerates development through declarative schemas, validation, and lifecycle middleware, its abstraction layer introduces runtime overhead on Node.js's single-threaded event loop. This article presents a controlled empirical benchmark comparing `MongoClient`, standard Mongoose, and Mongoose `.lean()` across Create, Read, Update, and Delete (CRUD) operations at multiple dataset scales. Beyond wall-clock execution latency, we measure process CPU utilization and V8 heap/resident memory allocation to expose the runtime cost of document hydration and change tracking. Our results show that `MongoClient` consistently achieves lower execution times, reduced CPU load, and smaller memory footprints—with the performance gap widening significantly as document batch sizes grow—while `.lean()` recovers a substantial portion of read-path overhead. We distill these findings into actionable selection criteria for production backend architectures.

**Keywords:** Node.js, MongoDB, Mongoose, MongoClient, database driver performance, V8 memory overhead, empirical software engineering.

## Why Data-Access Layer Choice Matters in Node.js
JavaScript backends built on Node.js rely on a single-threaded event loop to multiplex asynchronous I/O. When paired with MongoDB, developers typically interact with the database either through the official native Node.js driver (`MongoClient`) or via Mongoose, a widely adopted ODM wrapper built on top of that native driver.

In early development stages, Mongoose is often the default choice: it enforces structural schemas over MongoDB's flexible BSON documents, performs automatic type casting, executes pre/post lifecycle hooks, and simplifies relational-style references via `.populate()`. However, every convenience layer sits directly in the critical request-response path. When Mongoose fetches documents, it does not simply return raw JavaScript objects deserialized from BSON; instead, it wraps each record into a full `MongooseDocument` instance complete with internal state trackers, getters/setters, virtual properties, and validation metadata.

## Benchmark Methodology and Experimental Setup
All experiments were executed locally on `127.0.0.1:27017` to isolate driver CPU and memory overhead from network latency. Using `src/benchmark.js`, we evaluate `MongoClient`, standard Mongoose, and Mongoose `.lean()` across Create (`insertMany`), Read (`find`), Update (`updateMany`), and Delete (`deleteMany`) operations over configurable dataset scales while capturing wall-clock duration (`performance.now()`), CPU time (`process.cpuUsage()`), and heap/RSS deltas (`process.memoryUsage()`).

## Practical Lessons for Backend Engineering Teams
1. **Default to `.lean()` on Read-Heavy Mongoose Endpoints:** Enforce `.lean()` on read-only endpoints where records are serialized directly to JSON and never mutated via `.save()`.
2. **Use Native `MongoClient` for High-Throughput Ingestion and Analytics:** Bypass the ODM layer for ETL pipelines, telemetry ingestion, and latency-critical workers operating under tight CPU/RAM budgets.
3. **Avoid Returning Unbounded Mongoose Document Arrays:** Combine pagination and projections with `.lean()` or native cursors to prevent event-loop stalls and heavy garbage collection pauses.
4. **Adopt a Hybrid Data-Access Architecture:** Use `Model.collection` when you need native driver throughput inside an existing Mongoose codebase without maintaining two connection pools.

## Reproducibility and Data Availability
The complete Node.js benchmark scripts, dataset generators, and measurement utilities used in this study are publicly accessible on GitHub at `https://github.com/SandeepDamodhare-ReactJs`.
