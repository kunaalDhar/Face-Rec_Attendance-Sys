const asyncHandler = require("../../utils/asyncHandler");
const paymentsService = require("./payments.service");

const createOrder = asyncHandler(async (req, res) => {
  const data = await paymentsService.createOrder({
    userId: req.user.id,
    amountInInr: req.body?.amountInInr,
  });
  res.status(201).json({ message: "Payment order created", ...data });
});

const verifyPayment = asyncHandler(async (req, res) => {
  const transaction = await paymentsService.verifyPayment({
    userId: req.user.id,
    orderId: req.body?.razorpay_order_id,
    paymentId: req.body?.razorpay_payment_id,
    signature: req.body?.razorpay_signature,
  });
  res.json({ message: "Payment verified successfully", transaction });
});

const markFailed = asyncHandler(async (req, res) => {
  const transaction = await paymentsService.markFailed({
    userId: req.user.id,
    orderId: req.body?.orderId,
    reason: req.body?.reason,
  });
  res.json({
    message: transaction ? "Payment marked as failed" : "No transaction found to mark failed",
    transaction,
  });
});

const myTransactions = asyncHandler(async (req, res) => {
  const transactions = await paymentsService.listMyTransactions(req.user.id);
  res.json({ transactions });
});

module.exports = { createOrder, verifyPayment, markFailed, myTransactions };
