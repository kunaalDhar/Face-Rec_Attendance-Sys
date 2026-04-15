const REQUIRED = ["MONGO_URI", "JWT_SECRET"];

for (const key of REQUIRED) {
  if (!process.env[key]) {
    throw new Error(`Missing required env variable: ${key}`);
  }
}

module.exports = {
  port: process.env.PORT || 5000,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiry: process.env.JWT_EXPIRES_IN || "1d",
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:3002",
  faceServiceUrl: process.env.FACE_SERVICE_URL || "http://localhost:8000",
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || "",
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || "",
  paymentCurrency: process.env.PAYMENT_CURRENCY || "INR",
  defaultPaymentAmountInr: Number(process.env.PAYMENT_AMOUNT_INR || 499),
};
