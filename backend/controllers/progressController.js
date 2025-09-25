//  new progressController.js file
const Progress = require("../models/progressModel");
const Course = require("../models/courseModel");
const Lesson = require("../models/lessonModel");

// Track lesson access
const trackLessonAccess = async (req, res) => {
    try {
        const { courseId, lessonId } = req.params;
        const userId = req.user.id;

        // Check if the user is enrolled in this course
        const course = await Course.findById(courseId);
        if (!course || !course.studentsEnrolled.includes(userId)) {
            return res.status(403).json({ message: "❌ You must be enrolled in this course" });
        }

        // Find or create progress record
        let progress = await Progress.findOne({ student: userId, course: courseId });
        
        if (!progress) {
            progress = new Progress({
                student: userId,
                course: courseId,
                completedLessons: [],
                lastAccessed: {
                    lesson: lessonId,
                    accessedAt: new Date()
                }
            });
        } else {
            progress.lastAccessed = {
                lesson: lessonId,
                accessedAt: new Date()
            };
        }

        await progress.save();
        
        res.status(200).json({ message: "✅ Progress tracked successfully", progress });
        
    } catch (error) {
        console.error("❌ Error tracking progress:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

// Mark lesson as completed
const markLessonComplete = async (req, res) => {
    try {
        const { courseId, lessonId } = req.params;
        const { sectionIndex } = req.body; // Optional: specific section completion
        const userId = req.user.id;

        // Check if the user is enrolled in this course
        const course = await Course.findById(courseId);
        if (!course || !course.studentsEnrolled.includes(userId)) {
            return res.status(403).json({ message: "❌ You must be enrolled in this course" });
        }

        // Find or create progress record
        let progress = await Progress.findOne({ student: userId, course: courseId });
        
        if (!progress) {
            progress = new Progress({
                student: userId,
                course: courseId,
                completedLessons: [],
            });
        }

        // Find if this lesson is already marked as completed
        const completedLessonIndex = progress.completedLessons.findIndex(
            item => item.lesson.toString() === lessonId
        );

        if (completedLessonIndex === -1) {
            // Add new completed lesson
            const completedLesson = {
                lesson: lessonId,
                completedAt: new Date(),
                completedSections: sectionIndex !== undefined ? [sectionIndex] : []
            };
            progress.completedLessons.push(completedLesson);
        } else if (sectionIndex !== undefined) {
            // Add section to existing completed lesson if not already completed
            if (!progress.completedLessons[completedLessonIndex].completedSections.includes(sectionIndex)) {
                progress.completedLessons[completedLessonIndex].completedSections.push(sectionIndex);
            }
        }

        // Calculate overall progress
        const totalLessons = course.lessons.length;
        const completedLessonsCount = progress.completedLessons.length;
        progress.overallProgress = Math.round((completedLessonsCount / totalLessons) * 100);

        await progress.save();
        
        res.status(200).json({ 
            message: "✅ Lesson marked as completed", 
            progress: progress.overallProgress 
        });
        
    } catch (error) {
        console.error("❌ Error marking lesson as complete:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

// Get student's progress for a course
const getProgress = async (req, res) => {
    try {
        const { courseId } = req.params;
        const userId = req.user.id;

        const progress = await Progress.findOne({ 
            student: userId, 
            course: courseId 
        }).populate('lastAccessed.lesson', 'title');
        
        if (!progress) {
            return res.status(404).json({ 
                message: "No progress found",
                progress: {
                    overallProgress: 0,
                    completedLessons: [],
                    lastAccessed: null
                }
            });
        }
        
        res.status(200).json({ progress });
        
    } catch (error) {
        console.error("❌ Error getting progress:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

module.exports = {
    trackLessonAccess,
    markLessonComplete,
    getProgress
};