const router = require('express').Router();
const jobController = require('../controllers/jobController');

router.get('/', jobController.list);
router.get('/:id', jobController.get);
router.post('/:id/cancel', jobController.cancel);

module.exports = router;
