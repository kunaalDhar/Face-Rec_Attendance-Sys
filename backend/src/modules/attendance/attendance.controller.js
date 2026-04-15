const asyncHandler = require("../../utils/asyncHandler");
const attendanceService = require("./attendance.service");

const mark = asyncHandler(async (req, res) => {
  const attendance = await attendanceService.markAttendance({
    userId: req.user.id,
    method: "manual",
    deviceInfo: req.body.deviceInfo,
    location: req.body.location,
  });
  res.status(201).json({ message: "Attendance marked", attendance });
});

const myAttendance = asyncHandler(async (req, res) => {
  const records = await attendanceService.getMyAttendance(req.user.id);
  res.json({ records });
});

const allAttendance = asyncHandler(async (req, res) => {
  const records = await attendanceService.getAllAttendance(req.query);
  res.json({ records });
});

const escapeCsv = (value) => {
  const normalized = value === null || value === undefined ? "" : String(value);
  return `"${normalized.replaceAll('"', '""')}"`;
};

const exportAttendanceCsv = asyncHandler(async (req, res) => {
  const records = await attendanceService.getAllAttendance(req.query);

  const headers = [
    "StudentName",
    "Email",
    "StudentID",
    "Department",
    "Date",
    "CheckInTime",
    "Method",
    "Status",
    "Confidence",
  ];

  const rows = records.map((record) => [
    record.user?.name || "",
    record.user?.email || "",
    record.user?.employeeId || "",
    record.user?.department || "",
    record.date || "",
    record.checkInTime ? new Date(record.checkInTime).toISOString() : "",
    record.method || "",
    record.status || "",
    record.confidence ?? "",
  ]);

  const csv = [headers, ...rows]
    .map((row) => row.map((cell) => escapeCsv(cell)).join(","))
    .join("\n");

  const stamp = new Date().toISOString().slice(0, 10);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="attendance-sheet-${stamp}.csv"`);
  res.status(200).send(csv);
});

module.exports = { mark, myAttendance, allAttendance, exportAttendanceCsv };
