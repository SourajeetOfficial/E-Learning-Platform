const express = require('express');
const { authenticateUser } = require('../middleware/authMiddleware');
const { getUserProfile } = require('../controllers/userController'); // Assuming you have a getUserProfile function in userController

const router = express.Router();

router.get('/profile', authenticateUser, getUserProfile); // Route to get user profile

module.exports = router;