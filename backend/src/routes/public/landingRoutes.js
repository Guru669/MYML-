const router = require('express').Router();
const { rateLimiter } = require('../../middleware/rateLimiter');
const landingController = require('../../controllers/landingController');

router.post('/lead', rateLimiter, landingController.captureLead);
router.post('/contact', rateLimiter, landingController.submitContact);
router.get('/health', landingController.healthCheck);

module.exports = router;
