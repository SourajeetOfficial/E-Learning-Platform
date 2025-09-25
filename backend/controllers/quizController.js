// controllers/quizController.js
const Quiz = require("../models/quizModel");
const QuizAttempt = require("../models/quizAttemptModel");
const Course = require("../models/courseModel");
const Lesson = require("../models/lessonModel");

// Create a new quiz (Instructor only)
const createQuiz = async (req, res) => {
    try {
        const { title, description, lessonId, timeLimit, maxAttempts, passingScore, questions } = req.body;
        
        // Validate required fields
        if (!title || !lessonId || !questions || !Array.isArray(questions)) {
            return res.status(400).json({ message: "❌ Required fields missing or invalid" });
        }
        
        // Get the lesson to find the course
        const lesson = await Lesson.findById(lessonId);
        if (!lesson) {
            return res.status(404).json({ message: "❌ Lesson not found" });
        }
        
        // Verify instructor has permission for this course
        const course = await Course.findById(lesson.course);
        if (!course || course.instructor._id.toString() !== req.user.id) {
            return res.status(403).json({ message: "❌ Unauthorized to create quiz for this lesson" });
        }
        
        // Create quiz
        const quiz = new Quiz({
            title,
            description,
            lesson: lessonId,
            course: lesson.course,
            timeLimit: timeLimit || 30,
            maxAttempts: maxAttempts || 3,
            passingScore: passingScore || 70,
            questions,
            instructor: req.user.id
        });
        
        await quiz.save();
        
        res.status(201).json({ message: "✅ Quiz created successfully", quiz });
        
    } catch (error) {
        console.error("❌ Error creating quiz:", error);
        res.status(500).json({ message: "Internal Server Error", error: error.message });
    }
};

// Get quiz by lesson ID
const getQuizByLesson = async (req, res) => {
    try {
        const { lessonId } = req.params;
        
        const quiz = await Quiz.findOne({ lesson: lessonId });
        
        if (!quiz) {
            return res.status(404).json({ message: "❌ No quiz found for this lesson" });
        }
        
        // If user is a student, remove correct answers
        if (req.user.role === "student") {
            const sanitizedQuiz = {
                _id: quiz._id,
                title: quiz.title,
                description: quiz.description,
                lesson: quiz.lesson,
                timeLimit: quiz.timeLimit,
                maxAttempts: quiz.maxAttempts,
                passingScore: quiz.passingScore,
                questions: quiz.questions.map(q => ({
                    _id: q._id,
                    text: q.text,
                    options: q.options.map(o => ({
                        _id: o._id,
                        text: o.text
                        // Remove isCorrect flag
                    }))
                }))
            };
            
            // Check if student has remaining attempts
            const attemptCount = await QuizAttempt.countDocuments({
                student: req.user.id,
                quiz: quiz._id
            });
            
            sanitizedQuiz.attemptsRemaining = Math.max(0, quiz.maxAttempts - attemptCount);
            
            return res.status(200).json(sanitizedQuiz);
        }
        
        res.status(200).json(quiz);
        
    } catch (error) {
        console.error("❌ Error fetching quiz:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

// Submit a quiz attempt (Students only)
const submitQuizAttempt = async (req, res) => {
    try {
        const { quizId } = req.params;
        const { answers, startTime } = req.body;
        
        // Validate required fields
        if (!quizId || !answers || !Array.isArray(answers)) {
            return res.status(400).json({ message: "❌ Required fields missing or invalid" });
        }
        
        // Get the quiz
        const quiz = await Quiz.findById(quizId);
        if (!quiz) {
            return res.status(404).json({ message: "❌ Quiz not found" });
        }
        
        // Check if student is enrolled in the course
        const course = await Course.findById(quiz.course);
        if (!course || !course.studentsEnrolled.includes(req.user.id)) {
            return res.status(403).json({ message: "❌ You must be enrolled in this course to take the quiz" });
        }
        
        // Check if maximum attempts reached
        const attemptCount = await QuizAttempt.countDocuments({
            student: req.user.id,
            quiz: quizId
        });
        
        if (attemptCount >= quiz.maxAttempts) {
            return res.status(400).json({ message: "❌ Maximum attempts reached for this quiz" });
        }
        
        // Calculate end time and time spent
        const endTime = new Date();
        const parsedStartTime = startTime ? new Date(startTime) : new Date(Date.now() - 1000 * 60 * quiz.timeLimit); // Default to maximum time
        const timeSpent = Math.round((endTime - parsedStartTime) / 1000); // In seconds
        
        // Verify answers and calculate score
        const gradedAnswers = [];
        let correctCount = 0;
        
        for (const answer of answers) {
            const question = quiz.questions.id(answer.questionId);
            
            if (!question) continue;
            
            const selectedOption = parseInt(answer.selectedOption);
            const isCorrect = question.options[selectedOption] && question.options[selectedOption].isCorrect;
            
            if (isCorrect) correctCount++;
            
            gradedAnswers.push({
                question: question._id,
                selectedOption,
                isCorrect
            });
        }
        
        // Calculate final score as percentage
        const score = Math.round((correctCount / quiz.questions.length) * 100);
        const passed = score >= quiz.passingScore;
        
        // Create the attempt record
        const quizAttempt = new QuizAttempt({
            student: req.user.id,
            quiz: quizId,
            answers: gradedAnswers,
            score,
            passed,
            startTime: parsedStartTime,
            endTime,
            timeSpent,
            attemptNumber: attemptCount + 1
        });
        
        await quizAttempt.save();
        
        res.status(200).json({
            message: "✅ Quiz submitted successfully",
            score,
            passed,
            timeSpent,
            attemptNumber: quizAttempt.attemptNumber,
            attemptsRemaining: quiz.maxAttempts - quizAttempt.attemptNumber
        });
        
    } catch (error) {
        console.error("❌ Error submitting quiz:", error);
        res.status(500).json({ message: "Internal Server Error", error: error.message });
    }
};

// Get quiz attempts for a student
const getQuizAttempts = async (req, res) => {
    try {
        const { quizId } = req.params;
        
        const attempts = await QuizAttempt.find({
            student: req.user.id,
            quiz: quizId
        }).sort({ attemptNumber: -1 });
        
        res.status(200).json(attempts);
        
    } catch (error) {
        console.error("❌ Error fetching quiz attempts:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

module.exports = {
    createQuiz,
    getQuizByLesson,
    submitQuizAttempt,
    getQuizAttempts
};