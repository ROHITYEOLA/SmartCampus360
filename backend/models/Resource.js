
import mongoose from "mongoose";

const resourceSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
    },
    usage: {
      type: Number,
      required: true,
      min: 0,
    },
    utilization: {
      type: Number,
      min: 0,
      max: 100,
    },
    unit: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

const Resource = mongoose.model("Resource", resourceSchema);

export default Resource;
