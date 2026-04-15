const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    date: { type: String, required: true },
    status: {
      type: String,
      enum: ["present", "absent", "late"],
      default: "present",
    },
    checkInTime: { type: Date, default: Date.now },
    checkOutTime: { type: Date },
    method: { type: String, enum: ["manual", "face"], default: "manual" },
    confidence: { type: Number },
    deviceInfo: { type: String },
    location: { type: String },
  },
  { timestamps: true }
);

attendanceSchema.index({ user: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: -1 });
attendanceSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("Attendance", attendanceSchema);
