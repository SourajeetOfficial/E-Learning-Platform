const express = require("express");
const {
    createLesson,
    getLessonsByCourse,
    getLessonById,
    updateLesson,
    deleteLesson
} = require("../controllers/lessonController");

const { authenticateUser } = require("../middleware/authMiddleware");
const { validateLessonCreate, validateLessonUpdate } = require("../middleware/validationMiddleware");
const multer = require("multer");
const upload = multer({ storage: multer.memoryStorage() });

const router = express.Router();

// Define a reusable file upload configuration for both create and update routes
const lessonFileUploadConfig = [
    { name: 'title', maxCount: 1 },
    { name: 'courseId', maxCount: 1 },
    { name: 'order', maxCount: 1 },
    { name: 'sections', maxCount: 1 },
    // Support up to 10 sections with 5 files each for flexibility
    ...Array.from({ length: 10 }, (_, i) => ({ 
        name: `sections[${i}][files]`, 
        maxCount: 5 
    }))
];

// ✅ Route for creating a lesson with file uploads
router.post(
    "/",
    authenticateUser,
    upload.fields(lessonFileUploadConfig),
    validateLessonCreate,
    createLesson
);

// ✅ Route for getting all lessons in a course
router.get("/course/:courseId", getLessonsByCourse);

// ✅ Route for getting a single lesson by ID
router.get("/single/:lessonId", getLessonById);

// ✅ Route for updating a lesson with file uploads
router.put(
    "/:lessonId",
    authenticateUser,
    upload.fields(lessonFileUploadConfig),
    validateLessonUpdate,
    updateLesson
);

// ✅ Route for deleting a lesson
router.delete("/:lessonId", authenticateUser, deleteLesson);

module.exports = router;