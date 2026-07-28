const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

if (!fs.existsSync('uploads/')) {
  fs.mkdirSync('uploads/', { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage });
const datasetController = require('../controllers/datasetController');

router.post('/upload', upload.single('file'), datasetController.uploadDataset);
router.get('/project/all', datasetController.getByUser);
router.get('/project/:projectId', datasetController.getByProject);
router.get('/preview', datasetController.previewDataset);
router.delete('/:id', datasetController.deleteDataset);

module.exports = router;
