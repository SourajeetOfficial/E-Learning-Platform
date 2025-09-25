const User = require("../models/userModel");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer")
require("dotenv").config();

const isVerificationEnabled = (process.env.EMAIL_VERIFICATION_ENABLED || "true").toLowerCase() === "true";

// No longer using in-memory pending registrations. Persist on User.

// Convert Allowed Teacher Domains from .env into an Array
const allowedDomains = process.env.TEACHER_ALLOWED_DOMAINS
    ? process.env.TEACHER_ALLOWED_DOMAINS.split(",").map(domain => domain.trim().toLowerCase())
    : [];


// Function to send verification email
const sendVerificationEmail = async (email, verificationToken) => {
    try {
        const transporter = nodemailer.createTransport({
            service: "gmail", // e.g., 'gmail', 'outlook', etc.
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS,
            },
        });

        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: email,
            subject: "Verify your email",
            html: `<p>Click <a href="${process.env.FRONTEND_URL}/verify/${verificationToken}">here</a> to verify your email.</p>`,// Replace with your frontend URL
        };

        await transporter.sendMail(mailOptions);
        console.log("Verification email sent");
    } catch (error) {
        console.error("Error sending verification email:", error);
    }
};

// ** User Registration (persistent)**
const registerUser = async (req, res) => {
    try {
        let { name, email, password, role } = req.body;

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: "⚠️ User already exists!" });
        }

        // Ensure valid role assignment
        const allowedRoles = ["student", "instructor"];
        if (!allowedRoles.includes(role)) {
            return res.status(400).json({ message: "❌ Invalid role assignment!" });
        }

        // Enforce email domain restriction for teachers
        if (role === "instructor") {
            const emailDomain = email.split("@")[1]?.toLowerCase();
            if (!allowedDomains.includes(emailDomain)) {
                return res.status(400).json({ message: "❌ Only specific domains are allowed to register as instructors." });
            }
        }

        // Create user. If verification is disabled, mark verified immediately
        let verificationToken;
        const userPayload = { name, email, password, role };
        if (isVerificationEnabled) {
            verificationToken = jwt.sign({ email }, process.env.JWT_SECRET, { expiresIn: "1d" });
            userPayload.verified = false;
            userPayload.verificationToken = verificationToken;
        } else {
            userPayload.verified = true;
        }

        const newUser = new User(userPayload);
        await newUser.save();

        if (isVerificationEnabled) {
            await sendVerificationEmail(email, verificationToken);
            return res.status(201).json({ message: "✅ Verification email sent! Please check your inbox to complete registration." });
        }

        return res.status(201).json({ message: "✅ Registration successful (email verification disabled)." });
   } catch (error) {
       console.error("❌ Error during registration:", error);
       res.status(500).json({ message: "❌ Error during registration", error: error.message });
   }
};


// ** Email Verification Endpoint (persistent)**
const verifyEmail = async (req, res) => {
    try {
        if (!isVerificationEnabled) {
            return res.status(200).json({ message: "✅ Email verification disabled." });
        }
        const token = req.params.token;
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Find user by verification token and email
        const user = await User.findOne({ email: decoded.email, verificationToken: token });
        if (!user) {
            return res.status(400).json({ message: "❌ Invalid or expired verification link." });
        }

        user.verified = true;
        user.verificationToken = undefined;
        await user.save();

        res.status(200).json({ message: "✅ Email verified successfully! You can now log in." });
    } catch (error) {
        console.error("❌ Error during email verification:", error);
        res.status(400).json({ message: "❌ Error verifying email.", error: error.message });
    }
};

//loginUser function
const loginUser = async (req, res) => {
    try {
        const { email, password, rememberMe } = req.body;

        // Find user by email
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: "⚠️ Invalid email or password!" });
        }

        // Block login if not verified and verification is enabled
        if (isVerificationEnabled && !user.verified) {
            return res.status(403).json({ message: "❌ Please verify your email before logging in." });
        }

        // ✅ Compare entered password with stored hashed password
        const isMatch = await user.comparePassword(password);
        console.log("📌 Password Match Result:", isMatch);

        if (!isMatch) {
            return res.status(400).json({ message: "⚠️ Invalid email or password!" });
        }

        // Set token expiration based on remember me option
        const expiresIn = rememberMe ? "7d" : "1h";

        // ✅ Generate JWT token with dynamic expiration
        const token = jwt.sign(
            { id: user._id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn }
        );

        res.json({ token, message: "✅ Login successful!" });
    } catch (error) {
        console.error("❌ Error logging in:", error);
        res.status(500).json({ message: "❌ Error logging in", error: error.message });
    }
};


//logout function

const logout = async (req, res) => {
    try {
        // // Option 1: Simple logout (just acknowledge)
        // res.status(200).json({ 
        //     success: true,
        //     message: 'Logged out successfully' 
        // });

        // Option 2: If using token invalidation (recommended)
        
        const token = req.header('Authorization')?.replace('Bearer ', '');
        // Add token to blacklist (if you implement one)
        // Or just rely on client-side token removal
        res.status(200).json({
            success: true,
            message: 'Logged out successfully'
        });
        
    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({
            success: false,
            message: 'Logout failed',
            error: error.message
        });
    }
};

// ** Get Logged-In User Data (Updated to Fetch User from DB) **
const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select("-password"); // ✅ Fetch user from DB
        if (!user) {
            return res.status(404).json({ message: "❌ User not found!" });
        }
        res.status(200).json(user);
    } catch (error) {
        console.error("❌ Error fetching user data:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};


// token refresh function
const refreshToken = async (req, res) => {
    try {
        // User is already verified by middleware
        const user = req.user;
        
        // Generate fresh token
        const token = jwt.sign(
            { id: user._id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );
        
        res.json({ token, message: "Token refreshed successfully" });
    } catch (error) {
        console.error("Error refreshing token:", error);
        res.status(500).json({ message: "Error refreshing token", error: error.message });
    }
};


module.exports = { registerUser, loginUser, getMe, verifyEmail,logout, refreshToken};

// Resend verification email
const resendVerification = async (req, res) => {
    try {
        if (!isVerificationEnabled) {
            return res.status(200).json({ message: "Email verification is disabled." });
        }
        const { email } = req.body;
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        if (user.verified) {
            return res.status(400).json({ message: "User is already verified" });
        }
        // Issue a fresh token
        const verificationToken = jwt.sign({ email: user.email }, process.env.JWT_SECRET, { expiresIn: "1d" });
        user.verificationToken = verificationToken;
        await user.save();
        await sendVerificationEmail(user.email, verificationToken);
        res.status(200).json({ message: "Verification email resent" });
    } catch (error) {
        console.error("Error resending verification:", error);
        res.status(500).json({ message: "Error resending verification", error: error.message });
    }
};

module.exports.resendVerification = resendVerification;


