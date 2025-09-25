// new model for progress tracking
// models/progressModel.js
const mongoose = require("mongoose");

const ProgressSchema = new mongoose.Schema(
    {
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        course: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Course",
            required: true
        },
        completedLessons: [
            {
                lesson: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "Lesson"
                },
                completedAt: {
                    type: Date,
                    default: Date.now
                },
                completedSections: [Number]
            }
        ],
        lastAccessed: {
            lesson: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Lesson"
            },
            accessedAt: {
                type: Date,
                default: Date.now
            }
        },
        overallProgress: {
            type: Number, // Percentage of course completed
            default: 0
        }
    },
    { timestamps: true }
);

// Create a compound index for quick lookups
ProgressSchema.index({ student: 1, course: 1 }, { unique: true });

module.exports = mongoose.model("Progress", ProgressSchema);