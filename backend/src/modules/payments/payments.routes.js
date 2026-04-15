const express = require("express");
const authMiddleware = require("../../middlewares/authMiddleware");
const adminMiddleware = require("../../middlewares/adminMiddleware");
const paymentsController = require("./payments.controller");

const router = express.Router();

router.post("/create-order", authMiddleware, adminMiddleware, paymentsController.createOrder);
router.post("/verify", authMiddleware, adminMiddleware, paymentsController.verifyPayment);
router.post("/fail", authMiddleware, adminMiddleware, paymentsController.markFailed);
router.get("/mine", authMiddleware, adminMiddleware, paymentsController.myTransactions);

module.exports = router;
