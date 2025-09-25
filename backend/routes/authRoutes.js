const express = require("express");
const {
    registerUser,
    loginUser,
    getMe,
    verifyEmail,
    refreshToken,
    logout,
    resendVerification,
  } = require("../controllers/authController");
  
const { authenticateUser } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/me", authenticateUser, getMe);
router.get("/verify/:token", verifyEmail);
router.post("/resend-verification", resendVerification);
router.post('/refresh-token', authenticateUser, refreshToken);
router.post('/logout', logout);

module.exports = router;
