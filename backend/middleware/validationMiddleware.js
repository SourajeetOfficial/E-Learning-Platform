// middleware/validationMiddleware.js
const mongoose = require('mongoose');

/**
 * Validates lesson creation request
 */
const validateLessonCreate = (req, res, next) => {
    const { title, courseId, sections, order } = req.body;
    const errors = {};
    
    // Required fields
    if (!title) errors.title = 'Title is required';
    if (!courseId) errors.courseId = 'Course ID is required';
    if (!sections) errors.sections = 'Sections are required';
    if (order === undefined) errors.order = 'Order is required';
    
    // Validate courseId is a valid ObjectId
    if (courseId && !mongoose.Types.ObjectId.isValid(courseId)) {
        errors.courseId = 'Invalid course ID format';
    }
    
    // Validate sections format
    if (sections) {
        try {
            const parsedSections = typeof sections === 'string' ? JSON.parse(sections) : sections;
            
            if (!Array.isArray(parsedSections)) {
                errors.sections = 'Sections must be an array';
            }
        } catch (error) {
            errors.sections = 'Invalid JSON format for sections';
        }
    }
    
    // Validate order is a non-negative number
    if (order !== undefined) {
        const parsedOrder = parseInt(order);
        if (isNaN(parsedOrder) || parsedOrder < 0) {
            errors.order = 'Order must be a non-negative integer';
        }
    }
    
    // If there are errors, return them
    if (Object.keys(errors).length > 0) {
        return res.status(400).json({ errors });
    }
    
    // If everything is valid, proceed
    next();
};

/**
 * Validates lesson update request
 */
const validateLessonUpdate = (req, res, next) => {
    const { title, sections, order } = req.body;
    const { lessonId } = req.params;
    const errors = {};
    
    // Validate lessonId is a valid ObjectId
    if (!mongoose.Types.ObjectId.isValid(lessonId)) {
        errors.lessonId = 'Invalid lesson ID format';
    }
    
    // Validate title if provided
    if (title !== undefined && (!title || typeof title !== 'string')) {
        errors.title = 'Title must be a non-empty string';
    }
    
    // Validate order if provided
    if (order !== undefined) {
        const parsedOrder = parseInt(order);
        if (isNaN(parsedOrder) || parsedOrder < 0) {
            errors.order = 'Order must be a non-negative integer';
        }
    }
    
    // Validate sections if provided
    if (sections) {
        try {
            const parsedSections = typeof sections === 'string' ? JSON.parse(sections) : sections;
            
            if (!Array.isArray(parsedSections)) {
                errors.sections = 'Sections must be an array';
            } else {
                // Check each section
                parsedSections.forEach((section, index) => {
                    if (!section || typeof section !== 'object') {
                        errors[`sections[${index}]`] = 'Each section must be an object';
                    }
                    
                    // If it has an ID, validate it's a proper ObjectId
                    if (section._id && !mongoose.Types.ObjectId.isValid(section._id)) {
                        errors[`sections[${index}]._id`] = 'Invalid section ID format';
                    }
                    
                    // Validate filesToDelete if present
                    if (section.filesToDelete && !Array.isArray(section.filesToDelete)) {
                        errors[`sections[${index}].filesToDelete`] = 'filesToDelete must be an array';
                    }
                });
            }
        } catch (error) {
            errors.sections = 'Invalid JSON format for sections';
        }
    }
    
    // If there are errors, return them
    if (Object.keys(errors).length > 0) {
        return res.status(400).json({ errors });
    }
    
    // If everything is valid, proceed
    next();
};

module.exports = {
    validateLessonCreate,
    validateLessonUpdate
};