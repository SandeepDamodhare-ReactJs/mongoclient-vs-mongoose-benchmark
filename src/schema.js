import mongoose from "mongoose";

const BenchmarkRecordSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, index: true },
    category: { type: String, required: true, index: true },
    amount: { type: Number, required: true },
    active: { type: Boolean, default: true },
    tags: [{ type: String }],
    meta: {
      region: String,
      tier: Number
    }
  },
  { timestamps: true }
);

export const BenchmarkRecord =
  mongoose.models.BenchmarkRecord ||
  mongoose.model("BenchmarkRecord", BenchmarkRecordSchema);
