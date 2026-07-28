const fs = require('fs').promises;
const path = require('path');

exports.storeFile = async (file) => {
  // In a real app, this might move the file to a permanent location or S3
  // For now, we assume multer already put it in 'uploads/'
  // Multer already adds the extension via path.extname(file.originalname)
  return {
    path: file.path,
    filename: file.filename,
    originalname: file.originalname
  };
};
