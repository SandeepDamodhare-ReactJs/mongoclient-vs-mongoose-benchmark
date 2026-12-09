# MongoClient vs. Mongoose in Node.js: Empirical Benchmark Suite

Author: **Prof. Sandeep B. Damodhare**  
Affiliation: Department of Computer Science & Engineering (AIML), P. R. Pote Patil College of Engineering & Management, Amravati, Maharashtra, India  
ORCID: `0009-0009-7239-7100` | GitHub: `https://github.com/SandeepDamodhare-ReactJs`

## Overview
This project benchmarks **Native `MongoClient`** against **Mongoose ODM** (both standard `Document` hydration and `.lean()` queries) across **Create, Read, Update, and Delete (CRUD)** operations while capturing:
- Execution time (`performance.now()` in ms)
- CPU usage (`process.cpuUsage()` user + system time in ms)
- V8 heap & RSS memory deltas (`process.memoryUsage()` in MB)

## Prerequisites
- Node.js (`v20+` / `v24+` recommended)
- MongoDB running locally on `mongodb://127.0.0.1:27017`

## Quick Start
```bash
npm install
npm run bench -- --scales=100,10000 --runs=3
npm run report
```
*(Tip: Running with `--expose-gc` allows explicit garbage-collection normalization between runs for cleaner memory deltas.)*
