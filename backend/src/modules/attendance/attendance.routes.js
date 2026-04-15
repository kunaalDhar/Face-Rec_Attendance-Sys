const express = require("express");
const authMiddleware = require("../../middlewares/authMiddleware");
const adminMiddleware = require("../../middlewares/adminMiddleware");
const attendanceController = require("./attendance.controller");

const router = express.Router();

router.post("/mark", authMiddleware, attendanceController.mark);
router.get("/mine", authMiddleware, attendanceController.myAttendance);
router.get("/all", authMiddleware, adminMiddleware, attendanceController.allAttendance);
router.get("/export.csv", authMiddleware, adminMiddleware, attendanceController.exportAttendanceCsv);

module.exports = router;
