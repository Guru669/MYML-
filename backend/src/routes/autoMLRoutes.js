const router = require('express').Router();
const autoMLController = require('../controllers/autoMLController');

router.post('/run', autoMLController.run);

module.exports = router;
