const router = require('express').Router();
const controller = require('../controllers/syntheticDataController');

router.post('/analyze', controller.analyze);
router.post('/generate', controller.generate);
router.get('/', controller.list);
router.get('/:id/export.csv', controller.exportCsv);
router.get('/:id/export.xlsx', controller.exportXlsx);
router.get('/:id', controller.get);

module.exports = router;
