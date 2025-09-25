// userProfileController.js
const User = require('../models/userModel');
const cloudinary = require("../config/cloudinaryConfig");
const multer = require("multer");
const upload = multer({ storage: multer.memoryStorage() });
const { uploadToCloudinary } = require("../utils/cloudinaryUtils"); // Import from utils

const uploadProfilePicture = async (req, res) => {
    try {
        const userId = req.user.id;
        const folder = `e-learning-platform/users/user-${userId}/profile-pictures`;
        const cloudinaryResult = await uploadToCloudinary(req.file, folder); // Get the full result

        // Update the user's profile picture URL in the database
        const user = await User.findByIdAndUpdate(
            userId,
            { profilePicture: cloudinaryResult.secure_url }, // Use secure_url
            { new: true }
        );

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.status(200).json({ message: 'Profile picture uploaded successfully', profilePictureUrl: cloudinaryResult.secure_url });
    } catch (error) {
        console.error('Error uploading profile picture:', error);
        res.status(500).json({ message: 'Internal Server Error', error: error.message });
    }
};

// Add this function to userProfileController.js below existing functions
const updateUserProfile = async (req, res) => {
    try {
        const { name } = req.body;
        
        // Only allow updating specific fields
        const updatedUser = await User.findByIdAndUpdate(
            req.user.id,
            { name },
            { new: true, runValidators: true }
        ).select('-password');
        
        if (!updatedUser) {
            return res.status(404).json({ message: 'User not found' });
        }
        
        res.status(200).json({
            success: true,
            data: updatedUser,
            message: 'Profile updated successfully'
        });
    } catch (error) {
        console.error('Error updating profile:', error);
        res.status(500).json({ message: 'Internal Server Error', error: error.message });
    }
};

// Don't forget to export the new function at the bottom
module.exports = { uploadProfilePicture, upload, updateUserProfile };
