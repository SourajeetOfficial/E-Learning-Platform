// const mongoose = require("mongoose");
// const Course = require("../models/courseModel");
// const Lesson = require("../models/lessonModel");
// const User = require("../models/userModel");
// const cloudinary = require("../config/cloudinaryConfig");
// const multer = require("multer");
// const upload = multer({ storage: multer.memoryStorage() });
// const { uploadToCloudinary } = require("../utils/cloudinaryUtils"); // Adjust the path

// // Helper function to consistently generate folder paths
// const generateCourseFolderPath = (courseId, courseTitle, instructorName) => {
//     const courseSlug = slugify(courseTitle || '');
//     const instructorSlug = slugify(instructorName || '');
//     return `e-learning-platform/courses/${courseId}`;
// };

// const slugify = (str) => {
//     return str.toLowerCase().trim().replace(/\s+/g, '-').replace(/[^\w-]+/g, '');
// };

// const checkCloudinaryFolderExists = async (folderPath) => {
//     try {
//         const result = await cloudinary.api.root_folders();
//         return result.folders.some(folder => folder.path === folderPath);
//     } catch (error) {
//         console.error("❌ Error checking Cloudinary folder:", error);
//         return false; // Assume folder doesn't exist on error to prevent blocking
//     }
// };

// // ✅ Create a new course (Instructors Only)
// const createCourse = async (req, res) => {
//     let coverImageResult = null;
//     const materialsResults = [];
//     let newCourse;

//     try {
//         const { title, description, category, price, difficultyLevel } = req.body;

//         if (!title || !description || !category || !price || !difficultyLevel) {
//             return res.status(400).json({ message: "❌ All fields are required!" });
//         }

//         const instructor = await User.findById(req.user.id).select("name email");
//         if (!instructor) {
//             return res.status(404).json({ message: "❌ Instructor not found" });
//         }

//         const courseId = new mongoose.Types.ObjectId();
        
//         // Check if a course with the same title already exists for this instructor
//         const existingCourse = await Course.findOne({ title: title, 'instructor._id': req.user.id });
//         if (existingCourse) {
//             return res.status(409).json({ message: `❌ You have already created a course with the title "${title}".` });
//         }

//         // Generate the consistent folder path using the courseId
//         const baseFolder = generateCourseFolderPath(courseId, title, instructor.name);
        
//         // Define subfolders
//         const coverImageFolder = `${baseFolder}/cover`;
//         const materialsFolder = `${baseFolder}/materials`;

//         newCourse = new Course({
//             _id: courseId,
//             title,
//             description,
//             category,
//             price,
//             difficultyLevel,
//             instructor: { _id: req.user.id, name: instructor.name },
//         });

//         await newCourse.validate();

//         // Handle cover image upload
//         if (req.files && req.files['coverImage'] && req.files['coverImage'][0]) {
//             coverImageResult = await uploadToCloudinary(req.files['coverImage'][0], coverImageFolder);
//             newCourse.coverImage = coverImageResult.secure_url;
//         }

//         // Handle materials upload
//         if (req.files && req.files['materials']) {
//             const materials = [];
//             for (const file of req.files['materials']) {
//                 const result = await uploadToCloudinary(file, materialsFolder);
//                 materialsResults.push(result);
//                 materials.push({
//                     url: result.secure_url,
//                     public_id: result.public_id,
//                     originalname: file.originalname,
//                 });
//             }
//             newCourse.materials = materials;
//         }

//         await newCourse.save();
//         res.status(201).json({ message: "✅ Course created successfully", course: newCourse });

//     } catch (error) {
//         console.error("❌ Error creating course:", error);

//         if (error.code === 11000) {
//             return res.status(409).json({ message: "❌ A course with this title already exists." });
//         }

//         // Clean up uploaded files in case of error
//         if (newCourse && newCourse._id) {
//             const baseCloudinaryFolder = generateCourseFolderPath(newCourse._id, req.body.title, req.user?.name);
            
//             if (coverImageResult?.public_id) {
//                 await cloudinary.uploader.destroy(coverImageResult.public_id);
//             }
            
//             for (const materialResult of materialsResults) {
//                 if (materialResult?.public_id) {
//                     await cloudinary.uploader.destroy(materialResult.public_id);
//                 }
//             }
            
//             // Try to delete the base folder
//             try {
//                 await cloudinary.api.delete_folder(baseCloudinaryFolder);
//             } catch (deleteError) {
//                 console.error("Error deleting folder:", deleteError);
//             }
//         }

//         res.status(500).json({ message: "❌ Error creating course", error: error.message });
//     }
// };

// // Enhanced getCourses with filtering and sorting
// const getCourses = async (req, res) => {
//     try {
//         const { 
//             page = 1, 
//             limit = 10, 
//             category, 
//             instructor, 
//             difficultyLevel,
//             sortBy = "createdAt", 
//             sortOrder = "desc",
//             status = "published" // Default to published courses for students
//         } = req.query;

//         // Build filter object
//         const filter = {};
        
//         // Only show published courses to regular users
//         if (req.user && req.user.role === "instructor") {
//             // If instructor, show their own courses (all statuses)
//             filter["instructor._id"] = req.user.id;
//         } else if (status) {
//             // For students or public, respect status filter (defaulting to published)
//             filter.status = status;
//         }
        
//         if (category) filter.category = category;
//         if (instructor) filter["instructor._id"] = instructor;
//         if (difficultyLevel) filter.difficultyLevel = difficultyLevel;

//         // Build sort object
//         const sort = {};
//         sort[sortBy] = sortOrder === "asc" ? 1 : -1;

//         const courses = await Course.find(filter)
//             .limit(limit * 1)
//             .skip((page - 1) * limit)
//             .sort(sort);

//         const totalCourses = await Course.countDocuments(filter);

//         res.status(200).json({
//             totalPages: Math.ceil(totalCourses / limit),
//             currentPage: Number(page),
//             totalCourses,
//             courses
//         });
//     } catch (error) {
//         console.error("❌ Error fetching courses:", error);
//         res.status(500).json({ message: "Internal Server Error" });
//     }
// };

// // ✅ Get a single course by ID (Public)
// const getCourseById = async (req, res) => {
//     try {
//         const { id } = req.params;

//         const course = await Course.findById(id).populate("lessons");

//         if (!course) {
//             return res.status(404).json({ message: "❌ Course not found" });
//         }

//         res.status(200).json(course);
//     } catch (error) {
//         console.error("❌ Error fetching course:", error);
//         res.status(500).json({ message: "Internal Server Error" });
//     }
// };

// // ✅ Update a course (Instructor or Admin Only)
// const updateCourse = async (req, res) => {
//     try {
//         const { courseId } = req.params;
//         const { title, description, category, price, difficultyLevel, status } = req.body;

//         const course = await Course.findById(courseId);

//         if (!course) {
//             return res.status(404).json({ message: "❌ Course not found" });
//         }

//         if (course.instructor._id.toString() !== req.user.id && req.user.role !== "admin") {
//             return res.status(403).json({ message: "❌ Unauthorized" });
//         }

//         if (title) course.title = title;
//         if (description) course.description = description;
//         if (category) course.category = category;
//         if (price) course.price = price;
//         if (difficultyLevel) course.difficultyLevel = difficultyLevel;
//         if (status && ['draft', 'published'].includes(status)) course.status = status;

//         // Generate consistent folder path for cover image
//         const baseFolder = generateCourseFolderPath(courseId, course.title, course.instructor.name);
//         const coverImageFolder = `${baseFolder}/cover`;

//         if (req.file) {
//             // If there's an existing cover image, delete it
//             if (course.coverImage) {
//                 try {
//                     const publicIdMatch = course.coverImage.match(/\/([^/]+)$/);
//                     if (publicIdMatch && publicIdMatch[1]) {
//                         const publicIdWithoutExtension = publicIdMatch[1].split('.')[0];
//                         await cloudinary.uploader.destroy(publicIdWithoutExtension);
//                     }
//                 } catch (deleteError) {
//                     console.error("Error deleting existing cover image:", deleteError);
//                 }
//             }
            
//             // Upload new cover image
//             const result = await uploadToCloudinary(req.file, coverImageFolder);
//             course.coverImage = result.secure_url;
//         }

//         await course.save();

//         res.status(200).json({ message: "✅ Course updated successfully!", course });
//     } catch (error) {
//         console.error("❌ Error updating course:", error);
//         res.status(500).json({ message: "Internal Server Error" });
//     }
// };

// // ✅ Update course status (Instructor or Admin Only)
// const updateCourseStatus = async (req, res) => {
//     try {
//         const { courseId } = req.params;
//         const { status } = req.body;

//         if (!status || !['draft', 'published'].includes(status)) {
//             return res.status(400).json({ message: "❌ Invalid status. Must be 'draft' or 'published'." });
//         }

//         const course = await Course.findById(courseId);

//         if (!course) {
//             return res.status(404).json({ message: "❌ Course not found" });
//         }

//         if (course.instructor._id.toString() !== req.user.id && req.user.role !== "admin") {
//             return res.status(403).json({ message: "❌ Unauthorized" });
//         }

//         course.status = status;
//         await course.save();

//         res.status(200).json({ message: `✅ Course status updated to ${status}`, course });

//     } catch (error) {
//         console.error("❌ Error updating course status:", error);
//         res.status(500).json({ message: "❌ Error updating course status", error: error.message });
//     }
// };

// // ✅ Enroll in a course
// const enrollCourse = async (req, res) => {
//     try {
//         const { courseId } = req.params;
//         const userId = req.user.id;

//         const course = await Course.findById(courseId);
//         if (!course) {
//             return res.status(404).json({ message: "❌ Course not found" });
//         }

//         if (course.studentsEnrolled.includes(userId)) {
//             return res.status(400).json({ message: "⚠️ Already enrolled in this course" });
//         }

//         course.studentsEnrolled.push(userId);
//         await course.save();

//         res.status(200).json({ message: "✅ Successfully enrolled!", course });
//     } catch (error) {
//         console.error("❌ Error enrolling in course:", error);
//         res.status(500).json({ message: "Internal Server Error" });
//     }
// };

// // ✅ Delete a course (Instructor or Admin Only)
// const deleteCourse = async (req, res) => {
//     try {
//         const { courseId } = req.params;
//         const course = await Course.findById(courseId).populate("instructor", "_id");

//         if (!course) {
//             return res.status(404).json({ message: "❌ Course not found" });
//         }

//         const instructorId = course.instructor?._id ? course.instructor._id.toString() : course.instructor.toString();

//         if (instructorId !== req.user.id && req.user.role !== "admin") {
//             return res.status(403).json({ message: "❌ Unauthorized - Access Denied" });
//         }

//         // Delete all lessons associated with this course
//         await Lesson.deleteMany({ course: courseId });

//         // Generate the consistent folder path
//         const baseFolder = generateCourseFolderPath(courseId, course.title, course.instructor.name);
        
//         // Delete the entire course folder in Cloudinary
//         try {
//             await cloudinary.api.delete_folder(baseFolder);
//         } catch (deleteError) {
//             console.error("Error deleting course folder:", deleteError);
//             // Continue with deletion even if the folder deletion fails
//         }

//         await course.deleteOne();

//         res.status(200).json({ message: "✅ Course deleted successfully!" });
//     } catch (error) {
//         console.error("❌ Error deleting course:", error);
//         res.status(500).json({ message: "Internal Server Error" });
//     }
// };

// module.exports = {
//     createCourse,
//     getCourses,
//     getCourseById,
//     updateCourse,
//     enrollCourse,
//     deleteCourse,
//     updateCourseStatus,
//     upload,
//     generateCourseFolderPath, // Export for use in lessonController
// };

const mongoose = require("mongoose");
const Course = require("../models/courseModel");
const Lesson = require("../models/lessonModel");
const User = require("../models/userModel");
const { 
    uploadToCloudinary, 
    deleteFromCloudinary, 
    batchUploadToCloudinary,
    deleteFolder 
} = require("../utils/cloudinaryUtils");
const { upload } = require("../middleware/uploadMiddleware");

/**
 * Helper function to generate consistent Cloudinary folder paths using only IDs
 * @param {String} courseId - Course ID
 * @returns {String} - Base folder path for the course
 */
const generateCourseFolderPath = (courseId) => {
    return `e-learning-platform/courses/${courseId}`;
};

/**
 * Create a new course (Instructors Only)
 * @route POST /api/courses
 */
const createCourse = async (req, res) => {
    let coverImageResult = null;
    const materialsResults = [];
    let newCourse;

    try {
        const { title, description, category, price, difficultyLevel } = req.body;

        if (!title || !description || !category || !price || !difficultyLevel) {
            return res.status(400).json({ message: "All fields are required!" });
        }

        const instructor = await User.findById(req.user.id).select("name email");
        if (!instructor) {
            return res.status(404).json({ message: "Instructor not found" });
        }

        // Check if a course with the same title already exists for this instructor
        const existingCourse = await Course.findOne({ title: title, 'instructor._id': req.user.id });
        if (existingCourse) {
            return res.status(409).json({ message: `You have already created a course with the title "${title}".` });
        }

        // Generate a new course ID
        const courseId = new mongoose.Types.ObjectId();
        
        // Create the course with minimal info first
        newCourse = new Course({
            _id: courseId,
            title,
            description,
            category,
            price,
            difficultyLevel,
            instructor: { _id: req.user.id, name: instructor.name },
            materials: []
        });

        // Validate the course before proceeding with uploads
        await newCourse.validate();

        // Generate consistent folder paths using only IDs
        const baseFolder = generateCourseFolderPath(courseId);
        const coverImageFolder = `${baseFolder}/cover`;
        const materialsFolder = `${baseFolder}/materials`;

        // Handle cover image upload
        if (req.files && req.files['coverImage'] && req.files['coverImage'][0]) {
            coverImageResult = await uploadToCloudinary(req.files['coverImage'][0], coverImageFolder);
            newCourse.coverImage = coverImageResult.secure_url;
        }

        // Handle materials upload
        if (req.files && req.files['materials']) {
            for (const file of req.files['materials']) {
                const result = await uploadToCloudinary(file, materialsFolder);
                materialsResults.push(result);
                newCourse.materials.push({
                    url: result.secure_url,
                    public_id: result.public_id,
                    originalname: file.originalname,
                });
            }
        }

        await newCourse.save();
        res.status(201).json({ message: "Course created successfully", course: newCourse });

    } catch (error) {
        console.error("Error creating course:", error);

        if (error.code === 11000) {
            return res.status(409).json({ message: "A course with this title already exists." });
        }

        // Clean up uploaded files in case of error
        if (newCourse && newCourse._id) {
            const baseFolder = generateCourseFolderPath(newCourse._id);
            
            // Clean up cover image
            if (coverImageResult?.public_id) {
                await deleteFromCloudinary(coverImageResult.public_id);
            }
            
            // Clean up materials
            for (const materialResult of materialsResults) {
                if (materialResult?.public_id) {
                    await deleteFromCloudinary(materialResult.public_id);
                }
            }
            
            // Try to delete the base folder
            try {
                await deleteFolder(baseFolder);
            } catch (deleteError) {
                console.error("Error deleting folder:", deleteError);
            }
        }

        res.status(500).json({ message: "Error creating course", error: error.message });
    }
};

/**
 * Get all courses with filtering and sorting
 * @route GET /api/courses
 */
const getCourses = async (req, res) => {
    try {
        const { 
            page = 1, 
            limit = 10, 
            category, 
            instructor, 
            difficultyLevel,
            sortBy = "createdAt", 
            sortOrder = "desc",
            status = "published" // Default to published courses for students
        } = req.query;

        // Build filter object
        const filter = {};
        
        // Only show published courses to regular users
        if (req.user && req.user.role === "instructor") {
            // If instructor, show their own courses (all statuses)
            filter["instructor._id"] = req.user.id;
        } else if (status) {
            // For students or public, respect status filter (defaulting to published)
            filter.status = status;
        }
        
        if (category) filter.category = category;
        if (instructor) filter["instructor._id"] = instructor;
        if (difficultyLevel) filter.difficultyLevel = difficultyLevel;

        // Build sort object
        const sort = {};
        sort[sortBy] = sortOrder === "asc" ? 1 : -1;

        const courses = await Course.find(filter)
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .sort(sort);

        const totalCourses = await Course.countDocuments(filter);

        res.status(200).json({
            totalPages: Math.ceil(totalCourses / limit),
            currentPage: Number(page),
            totalCourses,
            courses
        });
    } catch (error) {
        console.error("Error fetching courses:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

/**
 * Get a single course by ID
 * @route GET /api/courses/:id
 */
const getCourseById = async (req, res) => {
    try {
        const { id } = req.params;

        const course = await Course.findById(id).populate({
            path: "lessons.lesson",
            model: "Lesson"
        });

        if (!course) {
            return res.status(404).json({ message: "Course not found" });
        }

        res.status(200).json(course);
    } catch (error) {
        console.error("Error fetching course:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

/**
 * Update a course (Instructor or Admin Only)
 * @route PUT /api/courses/:courseId
 */
const updateCourse = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    
    // Track newly uploaded files for cleanup in case of error
    const newlyUploadedFiles = [];
    
    try {
        const { courseId } = req.params;
        const { 
            title, 
            description, 
            category, 
            price, 
            difficultyLevel, 
            status,
            materialsToDelete 
        } = req.body;

        const course = await Course.findById(courseId).session(session);

        if (!course) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ message: "Course not found" });
        }

        if (course.instructor._id.toString() !== req.user.id && req.user.role !== "admin") {
            await session.abortTransaction();
            session.endSession();
            return res.status(403).json({ message: "Unauthorized" });
        }

        // Update basic course information
        if (title) course.title = title;
        if (description) course.description = description;
        if (category) course.category = category;
        if (price) course.price = price;
        if (difficultyLevel) course.difficultyLevel = difficultyLevel;
        if (status && ['draft', 'published'].includes(status)) course.status = status;

        // Generate consistent folder paths using only IDs
        const baseFolder = generateCourseFolderPath(courseId);
        const coverImageFolder = `${baseFolder}/cover`;
        const materialsFolder = `${baseFolder}/materials`;

        // Handle cover image update
        if (req.files && req.files['coverImage'] && req.files['coverImage'][0]) {
            // If there's an existing cover image, delete it first
            if (course.coverImage) {
                try {
                    // Extract the public_id from the URL
                    const publicIdMatch = course.coverImage.match(/\/v\d+\/([^/]+)$/);
                    if (publicIdMatch && publicIdMatch[1]) {
                        const publicId = publicIdMatch[1].split('.')[0];
                        await deleteFromCloudinary(`${coverImageFolder}/${publicId}`);
                    }
                } catch (deleteError) {
                    console.error("Error deleting existing cover image:", deleteError);
                    // Continue with the update process
                }
            }
            
            // Upload new cover image
            const result = await uploadToCloudinary(req.files['coverImage'][0], coverImageFolder);
            newlyUploadedFiles.push(result.public_id);
            course.coverImage = result.secure_url;
        }

        // Handle materials deletion if specified
        if (materialsToDelete && Array.isArray(JSON.parse(materialsToDelete))) {
            const idsToDelete = JSON.parse(materialsToDelete);
            
            for (const publicId of idsToDelete) {
                try {
                    await deleteFromCloudinary(publicId);
                    console.log("Deleted material file:", publicId);
                } catch (deleteError) {
                    console.error("Error deleting material file:", deleteError);
                }
            }
            
            // Filter out deleted materials from the course
            course.materials = course.materials.filter(
                material => !idsToDelete.includes(material.public_id)
            );
        }

        // Handle new materials upload
        if (req.files && req.files['materials']) {
            for (const file of req.files['materials']) {
                const result = await uploadToCloudinary(file, materialsFolder);
                newlyUploadedFiles.push(result.public_id);
                
                course.materials.push({
                    url: result.secure_url,
                    public_id: result.public_id,
                    originalname: file.originalname,
                });
            }
        }

        await course.save({ session });
        
        // Commit the transaction
        await session.commitTransaction();
        session.endSession();

        res.status(200).json({ message: "Course updated successfully!", course });
    } catch (error) {
        // Abort the transaction
        await session.abortTransaction();
        session.endSession();
        
        console.error("Error updating course:", error);
        
        // Clean up any newly uploaded files
        for (const publicId of newlyUploadedFiles) {
            try {
                await deleteFromCloudinary(publicId);
                console.log("Cleaned up file during error recovery:", publicId);
            } catch (cleanupError) {
                console.error("Error during cleanup:", cleanupError);
            }
        }
        
        res.status(500).json({ message: "Internal Server Error", error: error.message });
    }
};

/**
 * Update course status
 * @route PATCH /api/courses/:courseId/status
 */
const updateCourseStatus = async (req, res) => {
    try {
        const { courseId } = req.params;
        const { status } = req.body;

        if (!status || !['draft', 'published'].includes(status)) {
            return res.status(400).json({ message: "Invalid status. Must be 'draft' or 'published'." });
        }

        const course = await Course.findById(courseId);

        if (!course) {
            return res.status(404).json({ message: "Course not found" });
        }

        if (course.instructor._id.toString() !== req.user.id && req.user.role !== "admin") {
            return res.status(403).json({ message: "Unauthorized" });
        }

        course.status = status;
        await course.save();

        res.status(200).json({ message: `Course status updated to ${status}`, course });

    } catch (error) {
        console.error("Error updating course status:", error);
        res.status(500).json({ message: "Error updating course status", error: error.message });
    }
};

/**
 * Enroll in a course
 * @route POST /api/courses/:courseId/enroll
 */
const enrollCourse = async (req, res) => {
    try {
        const { courseId } = req.params;
        const userId = req.user.id;

        const course = await Course.findById(courseId);
        if (!course) {
            return res.status(404).json({ message: "Course not found" });
        }

        if (course.studentsEnrolled.includes(userId)) {
            return res.status(400).json({ message: "Already enrolled in this course" });
        }

        course.studentsEnrolled.push(userId);
        await course.save();

        res.status(200).json({ message: "Successfully enrolled!", course });
    } catch (error) {
        console.error("Error enrolling in course:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

/**
 * Delete a course
 * @route DELETE /api/courses/:courseId
 */
const deleteCourse = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    
    try {
        const { courseId } = req.params;
        const course = await Course.findById(courseId).session(session);

        if (!course) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ message: "Course not found" });
        }

        const instructorId = course.instructor?._id ? course.instructor._id.toString() : course.instructor.toString();

        if (instructorId !== req.user.id && req.user.role !== "admin") {
            await session.abortTransaction();
            session.endSession();
            return res.status(403).json({ message: "Unauthorized - Access Denied" });
        }

        // Delete all lessons associated with this course
        await Lesson.deleteMany({ course: courseId }).session(session);

        // Generate the consistent folder path
        const baseFolder = generateCourseFolderPath(courseId);
        
        // Delete the entire course folder in Cloudinary
        try {
            await deleteFolder(baseFolder);
        } catch (deleteError) {
            console.error("Error deleting course folder:", deleteError);
            // Continue with deletion even if the folder deletion fails
        }

        await course.deleteOne({ session });
        
        // Commit the transaction
        await session.commitTransaction();
        session.endSession();

        res.status(200).json({ message: "Course deleted successfully!" });
    } catch (error) {
        // Abort the transaction
        await session.abortTransaction();
        session.endSession();
        
        console.error("Error deleting course:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

module.exports = {
    createCourse,
    getCourses,
    getCourseById,
    updateCourse,
    enrollCourse,
    deleteCourse,
    updateCourseStatus,
    generateCourseFolderPath, // Export for use in lessonController
};