const router = require('express').Router();
const evaluationController = require('../controllers/evaluationController');

router.post('/', evaluationController.evaluate);
router.get('/model/:modelId', evaluationController.getByModel);

module.exports = router;
