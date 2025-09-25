const mongoose = require("mongoose");
const Lesson = require("../models/lessonModel");
const Course = require("../models/courseModel");
const { 
    uploadToCloudinary, 
    deleteFromCloudinary, 
    batchUploadToCloudinary,
    deleteFolder 
} = require("../utils/cloudinaryUtils");

/**
 * Create a new lesson
 * @route POST /api/lessons
 */
const createLesson = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    
    // Track uploaded files for potential cleanup
    const uploadedFiles = [];
    
    try {
        const { title, courseId, sections, order } = req.body;

        if (!title || !courseId || !sections || order === undefined) {
            return res.status(400).json({ message: "Title, courseId, sections, and order are required." });
        }

        // Validate that the course exists and user has permission
        const course = await Course.findById(courseId).session(session);
        if (!course) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ message: "Course not found" });
        }

        if (course.instructor._id.toString() !== req.user.id) {
            await session.abortTransaction();
            session.endSession();
            return res.status(403).json({ message: "Unauthorized to add lessons to this course" });
        }

        // Create the lesson with empty sections initially
        const lesson = new Lesson({ 
            title, 
            course: courseId, 
            instructor: req.user.id, 
            sections: [] 
        });
        
        // Parse sections data
        const parsedSections = JSON.parse(sections);
        
        // Create folder path for Cloudinary - USING ONLY IDs
        const courseBaseFolder = `e-learning-platform/courses/${lesson.course}`;

        // Process each section
        for (let i = 0; i < parsedSections.length; i++) {
            const section = parsedSections[i];
            const newSection = {
                title: section.title || "",
                content: section.content || "",
                videoUrl: section.videoUrl || "",
                linkUrl: section.linkUrl || "",
                files: [],
            };

            // Handle file uploads for the current section
            const filesForSection = req.files[`sections[${i}][files]`];

            if (filesForSection && Array.isArray(filesForSection) && filesForSection.length > 0) {
                const lessonFolder = `${courseBaseFolder}/lessons/${lesson._id}/section-${i + 1}`;
                
                try {
                    // Upload files to Cloudinary
                    const uploadedSectionFiles = await batchUploadToCloudinary(filesForSection, lessonFolder);
                    newSection.files.push(...uploadedSectionFiles);
                    
                    // Track uploaded files for potential cleanup
                    uploadedFiles.push(...uploadedSectionFiles.map(file => file.public_id));
                } catch (uploadError) {
                    console.error("Error uploading files for section:", uploadError);
                    throw new Error(`File upload failed for section ${i + 1}`);
                }
            }

            lesson.sections.push(newSection);
        }

        // Save the lesson to the database
        await lesson.save({ session });
        
        // Add the lesson to the course
        course.lessons.push({ lesson: lesson._id, order: parseInt(order) });
        await course.save({ session });
        
        // Commit the transaction
        await session.commitTransaction();
        session.endSession();

        res.status(201).json({ 
            message: "Lesson created successfully!", 
            lesson 
        });

    } catch (error) {
        // Abort the transaction
        await session.abortTransaction();
        session.endSession();
        
        console.error("Error creating lesson:", error);
        
        // Clean up any uploaded files
        if (uploadedFiles.length > 0) {
            for (const publicId of uploadedFiles) {
                try {
                    await deleteFromCloudinary(publicId);
                } catch (cleanupError) {
                    console.error("Error during file cleanup:", cleanupError);
                }
            }
        }
        
        res.status(500).json({ 
            message: "Internal Server Error", 
            error: error.message 
        });
    }
};

/**
 * Get all lessons for a specific course
 * @route GET /api/lessons/course/:courseId
 */
const getLessonsByCourse = async (req, res) => {
    try {
        const { courseId } = req.params;

        const course = await Course.findById(courseId).populate({
            path: 'lessons.lesson',
            model: 'Lesson'
        });
        
        if (!course) {
            return res.status(404).json({ message: "Course not found" });
        }

        // Filter out null lessons (might happen if a lesson was deleted but reference remains)
        const validLessons = course.lessons.filter(item => item.lesson !== null);

        // Sort lessons by their order
        const sortedLessons = validLessons
            .sort((a, b) => a.order - b.order)
            .map(item => item.lesson);

        res.status(200).json(sortedLessons);
    } catch (error) {
        console.error("Error fetching lessons:", error);
        res.status(500).json({ message: "Internal Server Error", error: error.message });
    }
};

/**
 * Get a single lesson by ID
 * @route GET /api/lessons/single/:lessonId
 */
const getLessonById = async (req, res) => {
    try {
        const { lessonId } = req.params;
        const lesson = await Lesson.findById(lessonId);

        if (!lesson) {
            return res.status(404).json({ message: "Lesson not found" });
        }

        res.status(200).json(lesson);
    } catch (error) {
        console.error("Error fetching lesson:", error);
        res.status(500).json({ message: "Internal Server Error", error: error.message });
    }
};

/**
 * Update a lesson
 * @route PUT /api/lessons/:lessonId
 */
const updateLesson = async (req, res) => {
    // Start a session for transaction
    const session = await mongoose.startSession();
    session.startTransaction();
    
    // Track uploaded files for potential cleanup
    const newlyUploadedFiles = [];
    
    try {
        const { lessonId } = req.params;
        const { title, sections: sectionsData, order } = req.body;

        console.log("Updating lesson:", lessonId);
        console.log("Request files:", Object.keys(req.files || {}));
        
        // Find the lesson and validate it exists
        const lesson = await Lesson.findById(lessonId).session(session);
        if (!lesson) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ message: "Lesson not found" });
        }

        // Check authorization
        const course = await Course.findById(lesson.course).session(session);
        if (!course || course.instructor._id.toString() !== req.user.id) {
            await session.abortTransaction();
            session.endSession();
            return res.status(403).json({ message: "Unauthorized to update this lesson" });
        }
        
        // Create path for Cloudinary storage - USING ONLY IDs
        const courseBaseFolder = `e-learning-platform/courses/${lesson.course}`;
        const lessonFolder = `${courseBaseFolder}/lessons/${lesson._id}`;
        
        // Update the lesson title if provided
        if (title) {
            lesson.title = title;
        }

        // Process sections if provided
        if (sectionsData) {
            // Parse sections data
            let parsedSections;
            try {
                parsedSections = Array.isArray(sectionsData) ? sectionsData : JSON.parse(sectionsData);
            } catch (error) {
                await session.abortTransaction();
                session.endSession();
                return res.status(400).json({ message: "Invalid sections format" });
            }
            
            // Create a lookup map for existing sections
            const existingSectionMap = new Map();
            lesson.sections.forEach((section, index) => {
                if (section._id) {
                    existingSectionMap.set(section._id.toString(), { section, index });
                }
            });
            
            // Track the new sections array
            let updatedSections = [];
            
            // Track which sections have been processed
            const processedSectionIds = new Set();
            
            // Process all sections from the request
            for (let i = 0; i < parsedSections.length; i++) {
                const sectionData = parsedSections[i];
                
                // If this section has an ID and exists in our current sections
                if (sectionData._id && existingSectionMap.has(sectionData._id)) {
                    const { section, index } = existingSectionMap.get(sectionData._id);
                    processedSectionIds.add(sectionData._id);
                    
                    // Update this section with new values, preserving existing values for unspecified fields
                    const updatedSection = {
                        ...section, // Keep all existing properties
                        _id: section._id,
                        // Override with new values if provided
                        title: sectionData.title !== undefined ? sectionData.title : section.title,
                        content: sectionData.content !== undefined ? sectionData.content : section.content,
                        videoUrl: sectionData.videoUrl !== undefined ? sectionData.videoUrl : section.videoUrl,
                        linkUrl: sectionData.linkUrl !== undefined ? sectionData.linkUrl : section.linkUrl,
                        // Keep existing files
                        files: [...section.files]
                    };
                    
                    // Handle file deletions if specified
                    if (sectionData.filesToDelete && Array.isArray(sectionData.filesToDelete) && sectionData.filesToDelete.length > 0) {
                        for (const publicIdToDelete of sectionData.filesToDelete) {
                            try {
                                await deleteFromCloudinary(publicIdToDelete);
                                console.log("Deleted file from Cloudinary:", publicIdToDelete);
                                
                                // Remove from the section's files array
                                updatedSection.files = updatedSection.files.filter(
                                    file => file.public_id !== publicIdToDelete
                                );
                            } catch (deleteError) {
                                console.error("Error deleting file:", deleteError);
                                // Continue with other operations
                            }
                        }
                    }
                    
                    updatedSections.push(updatedSection);
                }
                // If this section doesn't have an ID or it's not an existing one, it's new
                else if (!sectionData._id) {
                    // Add as a new section
                    const newSection = {
                        title: sectionData.title || "",
                        content: sectionData.content || "",
                        videoUrl: sectionData.videoUrl || "",
                        linkUrl: sectionData.linkUrl || "",
                        files: []
                    };
                    
                    updatedSections.push(newSection);
                }
            }
            
            // Find sections that were deleted (present in original but not in updated sections)
            for (const section of lesson.sections) {
                if (section._id && !processedSectionIds.has(section._id.toString())) {
                    // This section was deleted - clean up its files
                    for (const file of section.files) {
                        try {
                            await deleteFromCloudinary(file.public_id);
                            console.log("Deleted orphaned file from Cloudinary:", file.public_id);
                        } catch (deleteError) {
                            console.error("Error deleting orphaned file:", deleteError);
                        }
                    }
                }
            }
            
            // Handle file uploads for new/updated sections BEFORE assigning to lesson
            for (const key in req.files) {
                const match = key.match(/^sections\[(\d+)\]\[files\]$/);
                if (match) {
                    const sectionIndex = parseInt(match[1]);
                    
                    // Check if this section index exists in parsedSections
                    if (sectionIndex >= 0 && sectionIndex < parsedSections.length) {
                        const sectionData = parsedSections[sectionIndex];
                        const targetIndex = sectionIndex; // Match to the current array index
                        
                        if (targetIndex !== -1 && targetIndex < updatedSections.length) {
                            const filesForSection = req.files[key];
                            if (Array.isArray(filesForSection) && filesForSection.length > 0) {
                                // Upload files to Cloudinary - using only IDs in path
                                const sectionFolder = `${lessonFolder}/section-${targetIndex + 1}`;
                                
                                try {
                                    // Upload files to Cloudinary
                                    const uploadedSectionFiles = await batchUploadToCloudinary(filesForSection, sectionFolder);
                                    
                                    // Track new uploads for potential cleanup
                                    newlyUploadedFiles.push(...uploadedSectionFiles.map(f => f.public_id));
                                    
                                    // Add files to the section
                                    updatedSections[targetIndex].files.push(...uploadedSectionFiles);
                                    console.log(`Added ${uploadedSectionFiles.length} files to section ${targetIndex}`);
                                } catch (uploadError) {
                                    console.error("Error uploading files:", uploadError);
                                    throw new Error(`File upload failed for section ${targetIndex + 1}`);
                                }
                            }
                        }
                    }
                }
            }
            
            // Update the lesson with the final sections array (after file processing)
            lesson.sections = updatedSections;
            
            // Mark sections as modified for Mongoose
            lesson.markModified('sections');
        }
        
        // Save the lesson
        await lesson.save({ session });
        
        // Update lesson order in course if needed
        if (order !== undefined) {
            const lessonIndexInCourse = course.lessons.findIndex(item => 
                item.lesson && item.lesson.toString() === lessonId
            );
            
            if (lessonIndexInCourse > -1) {
                course.lessons[lessonIndexInCourse].order = parseInt(order);
                await course.save({ session });
            }
        }
        
        // Commit the transaction
        await session.commitTransaction();
        session.endSession();
        
        res.status(200).json({ 
            message: "Lesson updated successfully!", 
            lesson 
        });
        
    } catch (error) {
        // Roll back the transaction
        await session.abortTransaction();
        session.endSession();
        
        console.error("Error updating lesson:", error);
        
        // Clean up any newly uploaded files
        for (const publicId of newlyUploadedFiles) {
            try {
                await deleteFromCloudinary(publicId);
                console.log("Cleaned up file during error recovery:", publicId);
            } catch (cleanupError) {
                console.error("Error during cleanup:", cleanupError);
            }
        }
        
        res.status(500).json({ 
            message: "Internal Server Error", 
            error: error.message 
        });
    }
};

/**
 * Delete a lesson
 * @route DELETE /api/lessons/:lessonId
 */
const deleteLesson = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    
    try {
        const { lessonId } = req.params;

        const lesson = await Lesson.findById(lessonId).session(session);
        if (!lesson) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ message: "Lesson not found" });
        }

        const course = await Course.findById(lesson.course).session(session);
        if (!course || course.instructor._id.toString() !== req.user.id) {
            await session.abortTransaction();
            session.endSession();
            return res.status(403).json({ message: "Unauthorized to delete this lesson" });
        }

        // Define the folder path for this lesson's files - USING ONLY IDs
        const courseBaseFolder = `e-learning-platform/courses/${lesson.course}`;
        const lessonFolder = `${courseBaseFolder}/lessons/${lesson._id}`;

        // Delete all files in the lesson folder
        try {
            await deleteFolder(lessonFolder);
            console.log(`Deleted lesson folder: ${lessonFolder}`);
        } catch (deleteError) {
            console.error("Error deleting lesson folder:", deleteError);
            // Continue with other operations - don't stop the whole deletion process
        }

        // Remove the lesson reference from the course
        course.lessons = course.lessons.filter(item => 
            item.lesson && item.lesson.toString() !== lessonId
        );
        await course.save({ session });

        // Delete the lesson from the database
        await lesson.deleteOne({ session });
        
        // Commit the transaction
        await session.commitTransaction();
        session.endSession();

        res.status(200).json({ message: "Lesson deleted successfully!" });

    } catch (error) {
        // Roll back the transaction
        await session.abortTransaction();
        session.endSession();
        
        console.error("Error deleting lesson:", error);
        res.status(500).json({ 
            message: "Internal Server Error", 
            error: error.message 
        });
    }
};

module.exports = {
    createLesson,
    getLessonsByCourse,
    getLessonById,
    updateLesson,
    deleteLesson
};