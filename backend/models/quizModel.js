// models/quizModel.js
const mongoose = require("mongoose");

const QuestionSchema = new mongoose.Schema({
    text: {
        type: String,
        required: true
    },
    options: [{
        text: String,
        isCorrect: Boolean
    }],
    explanation: String
});

const QuizSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true
        },
        description: String,
        lesson: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Lesson",
            required: true
        },
        course: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Course",
            required: true
        },
        timeLimit: {
            type: Number, // In minutes
            default: 30
        },
        questions: [QuestionSchema],
        maxAttempts: {
            type: Number,
            default: 3
        },
        passingScore: {
            type: Number,
            default: 70 // Percentage
        },
        instructor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Quiz", QuizSchema);

