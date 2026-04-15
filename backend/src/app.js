const express = require("express");
const cors = require("cors");
const env = require("./config/env");
const errorHandler = require("./middlewares/errorHandler");
const path = require("path");
const authRoutes = require("./modules/auth/auth.routes");
const usersRoutes = require("./modules/users/users.routes");
const attendanceRoutes = require("./modules/attendance/attendance.routes");
const faceRoutes = require("./modules/face/face.routes");
const paymentsRoutes = require("./modules/payments/payments.routes");

const app = express();

app.use(
  cors({
    origin: env.corsOrigin,
  })
);
app.use(express.json({ limit: "5mb" }));
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

app.get("/", (_req, res) => {
  res.json({ message: "Face attendance API running" });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/face", faceRoutes);
app.use("/api/payments", paymentsRoutes);

app.use(errorHandler);

module.exports = app;
