import mongoose from "mongoose";

const adminSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true },
    collegeName: { type: String, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, default: "admin", enum: ["admin"] },
  },
  { timestamps: true },
);

const Admin = mongoose.model("Admin", adminSchema);

export default Admin;
