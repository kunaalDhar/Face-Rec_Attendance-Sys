const express = require("express");
const authMiddleware = require("../../middlewares/authMiddleware");
const adminMiddleware = require("../../middlewares/adminMiddleware");
const usersController = require("./users.controller");

const router = express.Router();

router.get("/", authMiddleware, adminMiddleware, usersController.getUsers);

module.exports = router;
