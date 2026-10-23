const router = require('express').Router();
const pythonLabController = require('../controllers/pythonLabController');

router.post('/', pythonLabController.save);
router.post('/run-direct', pythonLabController.runDirect);
router.post('/:id/run', pythonLabController.run);
router.get('/project/:projectId', pythonLabController.list);

module.exports = router;
