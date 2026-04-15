const express = require("express");
const authMiddleware = require("../../middlewares/authMiddleware");
const faceController = require("./face.controller");

const router = express.Router();

router.post("/enroll", authMiddleware, faceController.enroll);
router.post("/verify-and-mark", authMiddleware, faceController.verifyAndMark);
router.post("/recognize", faceController.recognizeAndMark);

module.exports = router;
