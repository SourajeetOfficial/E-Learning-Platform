const express = require('express');
const multer = require("multer");
const { authenticateUser } = require('../middleware/authMiddleware');
const { uploadProfilePicture,updateUserProfile, upload } = require('../controllers/userProfileController');

const router = express.Router();
// userProfileRoutes.js
router.post(
    "/profile-picture",
    authenticateUser,
    upload.single("profilePicture"),
    (err, req, res, next) => {
        if (err instanceof multer.MulterError && err.code === "UNEXPECTED_FIELD") {
            return res.status(400).json({ message: "❌ Only one file is allowed for profilePicture." });
        }
        next(err); // Pass other errors to the default error handler
    },
    uploadProfilePicture
);

// Add this route to your user/profile routes file
router.put('/profile', authenticateUser, updateUserProfile);
module.exports = router;