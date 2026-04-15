const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../../models/user");
const env = require("../../config/env");
const ApiError = require("../../utils/apiError");
const ROLES = require("../../constants/roles");

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  employeeId: user.employeeId,
  phone: user.phone,
  department: user.department,
  faceEnrolled: user.faceEnrolled,
});

const register = async (payload) => {
  const { name, email, password, employeeId, department, phone } = payload;
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw new ApiError(400, "User already exists");

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password: hashedPassword,
    role: ROLES.USER,
    employeeId,
    department,
    phone,
  });

  return sanitizeUser(user);
};

const login = async ({ email, password }) => {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) throw new ApiError(400, "Invalid credentials");

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) throw new ApiError(400, "Invalid credentials");

  const token = jwt.sign({ id: user._id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiry,
  });

  return { token, user: sanitizeUser(user) };
};

const getCurrentUser = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, "User not found");
  return sanitizeUser(user);
};

module.exports = { register, login, getCurrentUser, sanitizeUser };
