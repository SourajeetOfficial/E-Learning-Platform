const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const morgan = require("morgan");
const connectDB = require("./config/db");

// ✅ Load environment variables properly
dotenv.config({ path: "./.env" });

const app = express();

// ✅ Debugging: Ensure MONGO_URI is correctly loaded
if (!process.env.MONGO_URI) {
    console.error("❌ ERROR: MONGO_URI is not defined. Check your .env file.");
    process.exit(1);
}

// Middleware
app.use(express.json({ limit: "2mb" }));
app.use(helmet());
app.use(morgan("dev"));

// CORS from env
const allowedOrigin = process.env.CORS_ORIGIN || "http://localhost:3000";
app.use(cors({ origin: allowedOrigin, credentials: true }));

// Basic rate limiter
const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 300 });
app.use("/api", apiLimiter);

// ✅ Connect to MongoDB via central config
connectDB();

// ✅ Import Routes
const courseRoutes = require("./routes/courseRoutes");
const lessonRoutes = require("./routes/lessonRoutes");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require('./routes/userRoutes');
const userProfileRoutes = require('./routes/userProfileRoutes');
const quizRoutes = require("./routes/quizRoutes");
const progressRoutes = require("./routes/progressRoutes");

// Health route
app.get("/health", (req, res) => res.status(200).json({ status: "ok" }));

app.use('/api/users', userRoutes);
app.use('/api/users', userProfileRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/lessons", lessonRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/quizzes", quizRoutes);
app.use("/api/progress", progressRoutes);

// Centralized error handler
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
    console.error("Unhandled error:", err);
    const status = err.status || 500;
    res.status(status).json({ message: err.message || "Internal Server Error" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
