const router = require('express').Router();
const controller = require('../controllers/fairnessController');

router.post('/evaluate', controller.evaluate);
router.get('/', controller.list);
router.get('/:id', controller.get);

module.exports = router;
