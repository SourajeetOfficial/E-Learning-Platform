// routes/quizRoutes.js
const express = require("express");
const { authenticateUser, authorizeRoles } = require("../middleware/authMiddleware");
const {
    createQuiz,
    getQuizByLesson,
    submitQuizAttempt,
    getQuizAttempts
} = require("../controllers/quizController");

const router = express.Router();

router.post("/create", authenticateUser, authorizeRoles("instructor"), createQuiz);
router.get("/lesson/:lessonId", authenticateUser, getQuizByLesson);
router.post("/submit/:quizId", authenticateUser, authorizeRoles("student"), submitQuizAttempt);
router.get("/attempts/:quizId", authenticateUser, authorizeRoles("student"), getQuizAttempts);

module.exports = router;

