// In your courseModel.js

const mongoose = require("mongoose");

const CourseSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
        },
        slug: String,
        description: {
            type: String,
            required: true,
        },
        category: {
            type: String,
            required: true,
        },
        price: {
            type: Number,
            required: true,
            default: 0,
        },
        coverImage: String,
        materials: [
            {
                url: String,
                public_id: String,
                originalname: String,
            },
        ],
        instructor: {
            // Note: stored as an object with {_id, name} in controllers
            type: Object,
            required: true,
        },
        difficultyLevel: {
            type: String,
            enum: ["Beginner", "Intermediate", "Advanced"],
            default: "Beginner",
        },
        status: {
            type: String,
            enum: ["draft", "published"],
            default: "draft",
        },
        lessons: [
            {
                lesson: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "Lesson",
                },
                order: {
                    type: Number,
                    default: 0,
                },
            },
        ],
        studentsEnrolled: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
            },
        ],
    },
    { timestamps: true }
);

// Unique per instructor + title
CourseSchema.index({ 'instructor._id': 1, title: 1 }, { unique: true });

module.exports = mongoose.model("Course", CourseSchema);