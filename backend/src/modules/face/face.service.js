const User = require("../../models/user");
const attendanceService = require("../attendance/attendance.service");
const authService = require("../auth/auth.service");
const ApiError = require("../../utils/apiError");
const env = require("../../config/env");
const ROLES = require("../../constants/roles");
const fs = require("fs/promises");
const path = require("path");

const callFaceService = async (path, payload) => {
  let response;
  try {
    response = await fetch(`${env.faceServiceUrl}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    throw new ApiError(502, `Face service unreachable at ${env.faceServiceUrl}${path}: ${error.message}`);
  }

  let data = {};
  try {
    data = await response.json();
  } catch (_error) {
    data = {};
  }

  if (!response.ok) {
    throw new ApiError(response.status, data.detail || data.message || "Face service request failed");
  }
  return data;
};

const saveEnrollmentImages = async (userId, images) => {
  const relativeDir = path.join("uploads", "faces", String(userId));
  const absoluteDir = path.join(process.cwd(), relativeDir);
  await fs.mkdir(absoluteDir, { recursive: true });

  const savedPaths = [];
  for (const [index, image] of images.entries()) {
    const fileName = `sample_${Date.now()}_${index + 1}.jpg`;
    const absoluteFile = path.join(absoluteDir, fileName);
    await fs.writeFile(absoluteFile, Buffer.from(image, "base64"));
    savedPaths.push(`/${relativeDir.replaceAll("\\", "/")}/${fileName}`);
  }

  return savedPaths;
};

const enrollFace = async ({ userId, images }) => {
  if (!Array.isArray(images) || images.length < 3) {
    throw new ApiError(400, "At least 3 images are required for enrollment");
  }

  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, "User not found");
  if (user.role === ROLES.ADMIN) {
    throw new ApiError(403, "Admin accounts cannot be enrolled for attendance");
  }

  const savedImagePaths = await saveEnrollmentImages(userId, images);
  const faceResult = await callFaceService("/face/enroll", { images });

  user.faceEmbeddings = faceResult.embeddings;
  user.faceImagePaths = savedImagePaths;
  user.faceEnrolled = true;
  user.lastSeen = new Date();
  await user.save();

  return {
    faceEnrolled: true,
    sampleCount: faceResult.sample_count,
    savedImagePaths,
  };
};

const verifyAndMarkAttendance = async ({ userId, image, deviceInfo, location }) => {
  const user = await User.findById(userId);
  if (!user || !user.faceEnrolled || user.faceEmbeddings.length === 0) {
    throw new ApiError(400, "Face not enrolled for this user");
  }
  if (user.role === ROLES.ADMIN) {
    throw new ApiError(403, "Admin accounts cannot mark attendance");
  }

  const verifyResult = await callFaceService("/face/verify", {
    image,
    stored_embeddings: user.faceEmbeddings,
  });

  if (!verifyResult.matched) {
    const confidence = Number(verifyResult.confidence || 0);
    throw new ApiError(401, `Face verification failed (confidence: ${confidence})`);
  }

  const confidence = Number(verifyResult.confidence || 0);
  user.lastSeen = new Date();
  await user.save();

  const attendance = await attendanceService.markAttendance({
    userId,
    method: "face",
    confidence,
    deviceInfo,
    location,
  });

  return { attendance, confidence };
};

const recognizeAndMarkAttendance = async ({ image, deviceInfo, location }) => {
  const users = await User.find({
    role: { $ne: ROLES.ADMIN },
    faceEnrolled: true,
    faceEmbeddings: { $exists: true, $ne: [] },
  });
  if (!users.length) {
    throw new ApiError(400, "No enrolled users available for recognition");
  }

  let bestMatch = null;
  for (const user of users) {
    let verifyResult;
    try {
      verifyResult = await callFaceService("/face/verify", {
        image,
        stored_embeddings: user.faceEmbeddings,
      });
    } catch (err) {
      continue;
    }

    const confidence = Number(verifyResult.confidence || 0);
    if (verifyResult.matched && (!bestMatch || confidence > bestMatch.confidence)) {
      bestMatch = { user, confidence };
    }
  }

  if (!bestMatch) {
    return { matched: false };
  }

  const matchedUser = bestMatch.user;
  const confidence = bestMatch.confidence;

  try {
    const attendance = await attendanceService.markAttendance({
      userId: matchedUser._id,
      method: "face",
      confidence,
      deviceInfo,
      location,
    });

    return {
      matched: true,
      user: authService.sanitizeUser(matchedUser),
      attendance,
      confidence,
    };
  } catch (err) {
    if (err instanceof ApiError && err.statusCode === 400 && err.message.includes("Attendance already marked")) {
      const attendance = await attendanceService.getTodayAttendanceByUser(matchedUser._id);
      return {
        matched: true,
        alreadyMarked: true,
        user: authService.sanitizeUser(matchedUser),
        attendance,
        confidence,
      };
    }
    throw err;
  }
};

module.exports = { enrollFace, verifyAndMarkAttendance, recognizeAndMarkAttendance };
