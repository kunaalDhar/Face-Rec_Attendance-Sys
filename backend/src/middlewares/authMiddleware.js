const jwt = require("jsonwebtoken");
const env = require("../config/env");
const ApiError = require("../utils/apiError");

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const [scheme, token] = authHeader.split(" ");

  if (scheme !== "Bearer" || !token) {
    return next(new ApiError(401, "Unauthorized"));
  }

  try {
    req.user = jwt.verify(token, env.jwtSecret);
    next();
  } catch (_err) {
    next(new ApiError(401, "Invalid token"));
  }
};

module.exports = authMiddleware;
