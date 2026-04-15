const crypto = require("crypto");
const Razorpay = require("razorpay");
const env = require("../../config/env");
const ApiError = require("../../utils/apiError");
const PaymentTransaction = require("../../models/PaymentTransaction");

const assertPaymentConfig = () => {
  if (!env.razorpayKeyId || !env.razorpayKeySecret) {
    throw new ApiError(500, "Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.");
  }
};

const getRazorpayClient = () => {
  assertPaymentConfig();
  return new Razorpay({
    key_id: env.razorpayKeyId,
    key_secret: env.razorpayKeySecret,
  });
};

const normalizeAmountInPaise = (amountInInr) => {
  const numericAmount = Number(amountInInr || env.defaultPaymentAmountInr);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new ApiError(400, "Invalid payment amount");
  }
  if (numericAmount > 1000000) {
    throw new ApiError(400, "Payment amount is too high");
  }
  return Math.round(numericAmount * 100);
};

const buildReceipt = (userId) => {
  // Razorpay receipt must be <= 40 chars.
  const compactUser = String(userId).slice(-8);
  const timePart = Date.now().toString(36);
  return `rcpt_${compactUser}_${timePart}`.slice(0, 40);
};

const createOrder = async ({ userId, amountInInr }) => {
  const razorpay = getRazorpayClient();
  const amount = normalizeAmountInPaise(amountInInr);
  const receipt = buildReceipt(userId);
  let order;
  try {
    order = await razorpay.orders.create({
      amount,
      currency: env.paymentCurrency,
      receipt,
    });
  } catch (error) {
    const providerMessage =
      error?.error?.description || error?.description || error?.message || "Failed to create payment order";
    throw new ApiError(502, `Razorpay order creation failed: ${providerMessage}`);
  }

  const transaction = await PaymentTransaction.create({
    user: userId,
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    status: "created",
    receipt,
  });

  return {
    keyId: env.razorpayKeyId,
    order: {
      id: order.id,
      amount: order.amount,
      currency: order.currency,
    },
    transactionId: transaction._id,
  };
};

const verifySignature = (orderId, paymentId, signature) => {
  const body = `${orderId}|${paymentId}`;
  const generatedSignature = crypto
    .createHmac("sha256", env.razorpayKeySecret)
    .update(body)
    .digest("hex");

  return generatedSignature === signature;
};

const verifyPayment = async ({ userId, orderId, paymentId, signature }) => {
  assertPaymentConfig();
  if (!orderId || !paymentId || !signature) {
    throw new ApiError(400, "Missing payment verification fields");
  }

  const transaction = await PaymentTransaction.findOne({ orderId, user: userId });
  if (!transaction) {
    throw new ApiError(404, "Payment transaction not found");
  }
  if (transaction.status === "paid") {
    return transaction;
  }

  const signatureValid = verifySignature(orderId, paymentId, signature);
  if (!signatureValid) {
    transaction.status = "failed";
    transaction.failureReason = "Invalid signature";
    transaction.paymentId = paymentId;
    transaction.signature = signature;
    await transaction.save();
    throw new ApiError(400, "Payment signature verification failed");
  }

  transaction.status = "paid";
  transaction.paymentId = paymentId;
  transaction.signature = signature;
  transaction.paidAt = new Date();
  transaction.failureReason = "";
  await transaction.save();

  return transaction;
};

const markFailed = async ({ userId, orderId, reason }) => {
  if (!orderId) {
    throw new ApiError(400, "orderId is required");
  }

  const transaction = await PaymentTransaction.findOne({ orderId, user: userId });
  if (!transaction) {
    // Best-effort endpoint: order may fail before DB insert.
    return null;
  }

  if (transaction.status !== "paid") {
    transaction.status = "failed";
    transaction.failureReason = reason || "Payment failed on checkout";
    await transaction.save();
  }

  return transaction;
};

const listMyTransactions = async (userId) =>
  PaymentTransaction.find({ user: userId }).sort({ createdAt: -1 }).limit(20).lean();

module.exports = { createOrder, verifyPayment, markFailed, listMyTransactions };
