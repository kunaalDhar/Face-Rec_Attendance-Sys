const User = require("../../models/user");

const listUsers = async () =>
  User.find().select("-password").sort({ createdAt: -1 });

module.exports = { listUsers };
