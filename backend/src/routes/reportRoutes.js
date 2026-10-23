const router = require('express').Router();
const reportController = require('../controllers/reportController');

router.post('/generate', reportController.generate);
router.get('/', reportController.list);
router.get('/project/:projectId', reportController.list);

module.exports = router;
