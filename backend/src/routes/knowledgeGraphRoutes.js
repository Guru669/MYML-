const router = require('express').Router();
const controller = require('../controllers/knowledgeGraphController');

router.get('/export', controller.exportGraph);
router.get('/', controller.getGraph);

module.exports = router;
