const mongoose = require("mongoose");

const LessonSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
        },
        course: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Course",
            required: true,
        },
        instructor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        duration: {
            type: Number, // 📌 Estimated lesson time in minutes
            default: 0,
        },
        sections: [
            {
                title: String, // Section title (e.g., "Introduction", "Advanced Concepts")
                content: String, // Text content for this section
                videoUrl: String, // Optional video link for this section
                linkUrl: String, // Optional URL/link attachment for this section
                files: [
                    {
                        url: String, // URL of the uploaded file on Cloudinary
                        public_id: String, // Public ID of the file on Cloudinary
                        originalname: String, // Original name of the uploaded file
                    },
                ],
            },
        ],
        // Quizzes are modeled separately in Quiz model; no embedded quizzes here
    },
    { timestamps: true } // ✅ Auto-manages createdAt & updatedAt
);

module.exports = mongoose.model("Lesson", LessonSchema);