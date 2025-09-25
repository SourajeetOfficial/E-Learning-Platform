const express = require("express");
const multer = require("multer");
const { authenticateUser, authorizeRoles } = require("../middleware/authMiddleware");
const {
    createCourse,
    getCourses,
    getCourseById,
    enrollCourse,
    updateCourse,
    deleteCourse,
    updateCourseStatus // We'll create this controller function
} = require("../controllers/courseController");

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() }); // Store files in memory

// courseRoutes.js
router.post(
    "/create",
    authenticateUser,
    authorizeRoles("instructor"),
    upload.fields([{ name: 'coverImage', maxCount: 1 }, { name: 'materials', maxCount: 10 }]),
    (err, req, res, next) => {
        if (err instanceof multer.MulterError) {
            if (err.code === "LIMIT_UNEXPECTED_FILE") {
                return res.status(400).json({ message: `❌ Unexpected field: ${err.fieldname} or limit exceeded.` });
            }
        }
        next(err); // Pass other errors to the default error handler
    },
    createCourse
);

router.put(
    "/:courseId",
    authenticateUser,
    authorizeRoles("instructor"),
    upload.fields([{ name: 'coverImage', maxCount: 1 }, { name: 'materials', maxCount: 10 }]),
    (err, req, res, next) => {
        if (err instanceof multer.MulterError) {
            if (err.code === "LIMIT_UNEXPECTED_FILE") {
                return res.status(400).json({ message: `❌ Unexpected field: ${err.fieldname} or limit exceeded.` });
            }
        }
        next(err); // Pass other errors to the default error handler
    },
    updateCourse
);

router.put("/:courseId/status", authenticateUser, authorizeRoles("instructor", "admin"), updateCourseStatus); // New route

router.get("/", getCourses);
router.get("/:id", getCourseById);
router.post("/enroll/:courseId", authenticateUser, enrollCourse); // ✅ Students enroll
router.delete("/:courseId", authenticateUser, authorizeRoles("instructor", "admin"), deleteCourse); // ✅ Teachers/Admin delete

module.exports = router;