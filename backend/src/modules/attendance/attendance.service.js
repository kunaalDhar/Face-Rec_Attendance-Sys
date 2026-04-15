const Attendance = require("../../models/Attendance");
const User = require("../../models/user");
const ApiError = require("../../utils/apiError");

const getDateKey = () => new Date().toISOString().split("T")[0];

const markAttendance = async ({ userId, method = "manual", confidence, deviceInfo, location }) => {
  const date = getDateKey();

  const existing = await Attendance.findOne({ user: userId, date });
  if (existing) {
    throw new ApiError(400, "Attendance already marked for today");
  }

  return Attendance.create({
    user: userId,
    date,
    method,
    confidence,
    deviceInfo,
    location,
    status: "present",
    checkInTime: new Date(),
  });
};

const getMyAttendance = async (userId) =>
  Attendance.find({ user: userId }).sort({ date: -1 }).limit(100).lean();

const getTodayAttendanceByUser = async (userId) => {
  const date = getDateKey();
  return Attendance.findOne({ user: userId, date });
};

const buildDateQuery = (filters = {}) => {
  if (filters.date) {
    return { date: String(filters.date) };
  }

  if (filters.from || filters.to) {
    const dateQuery = {};
    if (filters.from) dateQuery.$gte = String(filters.from);
    if (filters.to) dateQuery.$lte = String(filters.to);
    return { date: dateQuery };
  }

  return {};
};

const buildUserIdsFromFilters = async (filters = {}) => {
  const userQuery = {};
  if (filters.department) {
    userQuery.department = { $regex: String(filters.department), $options: "i" };
  }

  if (filters.q) {
    const safeQuery = String(filters.q).trim();
    if (safeQuery) {
      userQuery.$or = [
        { name: { $regex: safeQuery, $options: "i" } },
        { email: { $regex: safeQuery, $options: "i" } },
        { employeeId: { $regex: safeQuery, $options: "i" } },
      ];
    }
  }

  if (!Object.keys(userQuery).length) return null;

  const users = await User.find(userQuery).select("_id");
  if (!users.length) return [];
  return users.map((user) => user._id);
};

const getAllAttendance = async (filters = {}) => {
  const query = { ...buildDateQuery(filters) };
  if (filters.user) query.user = filters.user;
  const rawLimit = Number(filters.limit);
  const limit = Number.isFinite(rawLimit)
    ? Math.min(Math.max(Math.trunc(rawLimit), 1), 500)
    : 200;

  const filteredUserIds = await buildUserIdsFromFilters(filters);
  if (Array.isArray(filteredUserIds) && filteredUserIds.length === 0) {
    return [];
  }
  if (filteredUserIds) {
    if (filters.user) {
      query.user = filteredUserIds.some((id) => String(id) === String(filters.user))
        ? filters.user
        : { $in: [] };
    } else {
      query.user = { $in: filteredUserIds };
    }
  }

  return Attendance.find(query)
    .populate("user", "name email employeeId department")
    .sort({ date: -1 })
    .limit(limit)
    .lean();
};

module.exports = { markAttendance, getMyAttendance, getTodayAttendanceByUser, getAllAttendance };
