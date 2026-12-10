
import mongoose from "mongoose";

const parkingSchema = new mongoose.Schema(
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
    capacity: {
      type: Number,
      required: true,
      min: 0,
    },
    occupied: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ["open", "closed", "full", "maintenance"],
      default: "open",
    },
  },
  { timestamps: true }
);

const Parking = mongoose.model("Parking", parkingSchema);

export default Parking;
