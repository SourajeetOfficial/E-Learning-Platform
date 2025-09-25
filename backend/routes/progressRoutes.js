// routes/progressRoutes.js
const express = require("express");
const { authenticateUser, authorizeRoles } = require("../middleware/authMiddleware");
const {
    trackLessonAccess,
    markLessonComplete,
    getProgress
} = require("../controllers/progressController");

const router = express.Router();

router.post("/track/:courseId/:lessonId", authenticateUser, authorizeRoles("student"), trackLessonAccess);
router.post("/complete/:courseId/:lessonId", authenticateUser, authorizeRoles("student"), markLessonComplete);
router.get("/:courseId", authenticateUser, authorizeRoles("student"), getProgress);

module.exports = router;