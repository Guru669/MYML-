const router = require('express').Router();
const assistantController = require('../controllers/assistantController');

router.post('/ask', assistantController.ask);
router.post('/recommend', assistantController.getRecommendations);
router.get('/history/:projectId', assistantController.getHistory);

module.exports = router;
