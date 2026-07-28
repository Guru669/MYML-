const router = require('express').Router();
const preprocessingController = require('../controllers/preprocessingController');

router.post('/apply', preprocessingController.apply);
router.get('/preview', preprocessingController.preview);
router.get('/history/:projectId', preprocessingController.getHistory);

module.exports = router;
