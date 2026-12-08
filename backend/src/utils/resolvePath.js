const path = require('path');
const fs = require('fs');

/**
 * Resolves a dataset or uploaded file path across common locations
 * (e.g. absolute, relative to CWD, relative to backend, or backend/uploads)
 */
function resolveFilePath(filePath) {
  if (!filePath) return '';
  
  if (filePath.startsWith('http://') || filePath.startsWith('https://')) {
    return filePath;
  }

  const filename = path.basename(filePath);
  const inBackendUploads = path.resolve(__dirname, '../../uploads', filename);

  // If running in production (e.g. Render) where Python service is remote, return HTTP URL for uploaded files
  const externalUrl = process.env.RENDER_EXTERNAL_URL || process.env.BACKEND_URL;
  const pythonUrl = process.env.PYTHON_SERVICE_URL;

  if (externalUrl && pythonUrl && !pythonUrl.includes('localhost') && !pythonUrl.includes('127.0.0.1')) {
    if (fs.existsSync(inBackendUploads) || filePath.includes('uploads')) {
      return `${externalUrl.replace(/\/$/, '')}/uploads/${filename}`;
    }
  }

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
