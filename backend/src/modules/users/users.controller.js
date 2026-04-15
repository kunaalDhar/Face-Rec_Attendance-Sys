const asyncHandler = require("../../utils/asyncHandler");
const usersService = require("./users.service");

const getUsers = asyncHandler(async (_req, res) => {
  const users = await usersService.listUsers();
  res.json({ users });
});

module.exports = { getUsers };
