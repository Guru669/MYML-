const router = require('express').Router();
const predictionController = require('../controllers/predictionController');

router.post('/single', predictionController.single);
router.post('/batch', predictionController.batch);
router.get('/history', predictionController.getHistory);

module.exports = router;
