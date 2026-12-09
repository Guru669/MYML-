const router = require('express').Router();
const controller = require('../controllers/stressTestingController');

router.post('/run', controller.run);
router.get('/', controller.list);
router.get('/:id', controller.get);

module.exports = router;
