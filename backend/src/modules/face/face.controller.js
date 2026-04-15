const asyncHandler = require("../../utils/asyncHandler");
const faceService = require("./face.service");

const enroll = asyncHandler(async (req, res) => {
  const result = await faceService.enrollFace({
    userId: req.user.id,
    images: req.body.images,
  });
  res.json({ message: "Face enrolled successfully", ...result });
});

const verifyAndMark = asyncHandler(async (req, res) => {
  const result = await faceService.verifyAndMarkAttendance({
    userId: req.user.id,
    image: req.body.image,
    deviceInfo: req.body.deviceInfo,
    location: req.body.location,
  });
  res.status(201).json({ message: "Attendance marked using face", ...result });
});

const recognizeAndMark = asyncHandler(async (req, res) => {
  const result = await faceService.recognizeAndMarkAttendance({
    image: req.body.image,
    deviceInfo: req.body.deviceInfo,
    location: req.body.location,
  });

  if (!result.matched) {
    return res.status(200).json({
      message: "Face not recognized. Please register as a new user.",
      userFound: false,
    });
  }

  return res.status(200).json({
    message: result.alreadyMarked ? "Attendance already marked for today." : "Attendance marked by face recognition.",
    userFound: true,
    ...result,
  });
});

module.exports = { enroll, verifyAndMark, recognizeAndMark };
