// models/quizAttemptModel.js
const mongoose = require("mongoose");

const QuizAttemptSchema = new mongoose.Schema(
    {
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        quiz: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Quiz",
            required: true
        },
        answers: [{
            question: {
                type: mongoose.Schema.Types.ObjectId
            },
            selectedOption: Number,
            isCorrect: Boolean
        }],
        score: {
            type: Number,
            default: 0
        },
        passed: {
            type: Boolean,
            default: false
        },
        startTime: {
            type: Date,
            default: Date.now
        },
        endTime: Date,
        timeSpent: Number, // In seconds
        attemptNumber: {
            type: Number,
            default: 1
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("QuizAttempt", QuizAttemptSchema);