const path = require('path');
const fs = require('fs');

/**
 * Resolves a dataset or uploaded file path across common locations
 * (e.g. absolute, relative to CWD, relative to backend, or backend/uploads)
 */
function resolveFilePath(filePath) {
  if (!filePath) return '';
  
  if (path.isAbsolute(filePath) && fs.existsSync(filePath)) {
    return filePath;
  }

  const relativeToCwd = path.resolve(process.cwd(), filePath);
  if (fs.existsSync(relativeToCwd)) {
    return relativeToCwd;
  }

  const relativeToBackend = path.resolve(__dirname, '../../', filePath);
  if (fs.existsSync(relativeToBackend)) {
    return relativeToBackend;
  }

  const filename = path.basename(filePath);
  const inBackendUploads = path.resolve(__dirname, '../../uploads', filename);
  if (fs.existsSync(inBackendUploads)) {
    return inBackendUploads;
  }

  // Check in python-service storage
  const normalizedPath = filePath.replace(/\\/g, '/');
  if (normalizedPath.startsWith('storage/')) {
    const inPythonStorage = path.resolve(__dirname, '../../../python-service', filePath);
    if (fs.existsSync(inPythonStorage)) {
      return inPythonStorage;
    }
  }

  // Fallback to relativeToCwd or original
  return relativeToCwd;
}

module.exports = { resolveFilePath };
