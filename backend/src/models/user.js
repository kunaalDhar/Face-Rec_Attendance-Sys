const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["admin", "user"], default: "user" },
    employeeId: { type: String, trim: true },
    phone: { type: String, trim: true },
    department: { type: String, trim: true },
    faceEnrolled: { type: Boolean, default: false },
    faceEmbeddings: {
      type: [[Number]],
      default: [],
    },
    faceImagePaths: {
      type: [String],
      default: [],
    },
    lastSeen: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
