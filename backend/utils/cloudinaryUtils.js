// utils/cloudinaryUtils.js
const cloudinary = require('../config/cloudinaryConfig');

/**
 * Uploads a file to Cloudinary
 * @param {Object} file - Multer file object with buffer
 * @param {String} folder - Target folder path in Cloudinary
 * @returns {Promise<Object>} - Cloudinary upload result
 */
async function uploadToCloudinary(file, folder) {
    return new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream(
            { resource_type: "auto", folder: folder },
            (error, result) => {
                if (error) {
                    reject(error);
                } else {
                    resolve({ secure_url: result.secure_url, public_id: result.public_id });
                }
            }
        ).end(file.buffer);
    });
}

/**
 * Deletes a file from Cloudinary
 * @param {String} publicId - Cloudinary public ID of the file
 * @returns {Promise<Object>} - Deletion result
 */
async function deleteFromCloudinary(publicId) {
    return new Promise((resolve, reject) => {
        cloudinary.uploader.destroy(publicId, (error, result) => {
            if (error) {
                reject(error);
            } else {
                resolve(result);
            }
        });
    });
}

/**
 * Deletes all files in a Cloudinary folder
 * @param {String} folderPath - Path to the folder in Cloudinary
 * @returns {Promise<Object>} - Result of the operation
 */
async function deleteFolder(folderPath) {
    try {
        // Get all resources in the folder (max 500 at a time)
        const { resources } = await cloudinary.api.resources({ 
            type: 'upload',
            prefix: folderPath,
            max_results: 500
        });
        
        // Delete each resource
        const deletePromises = resources.map(resource => 
            cloudinary.uploader.destroy(resource.public_id)
        );
        await Promise.all(deletePromises);
        
        // Cloudinary folders are virtual, so once all resources are deleted, the folder is effectively gone
        return { success: true, message: `Folder ${folderPath} emptied successfully` };
    } catch (error) {
        console.error(`Error deleting folder ${folderPath}:`, error);
        return { success: false, error };
    }
}

/**
 * Batch uploads multiple files to Cloudinary
 * @param {Array} files - Array of Multer file objects
 * @param {String} folder - Target folder path in Cloudinary
 * @returns {Promise<Array>} - Array of upload results
 */
async function batchUploadToCloudinary(files, folder) {
    if (!Array.isArray(files) || files.length === 0) {
        return [];
    }
    
    const uploadPromises = files.map(file => uploadToCloudinary(file, folder));
    const results = await Promise.all(uploadPromises);
    
    return results.map((result, index) => ({
        url: result.secure_url,
        public_id: result.public_id,
        originalname: files[index].originalname
    }));
}

module.exports = { 
    uploadToCloudinary, 
    deleteFromCloudinary, 
    deleteFolder,
    batchUploadToCloudinary
};