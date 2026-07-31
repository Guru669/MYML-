const router = require('express').Router();
const modelRegistryController = require('../controllers/modelRegistryController');

router.get('/', modelRegistryController.list);
router.get('/project/:projectId', modelRegistryController.list);
router.get('/:id', modelRegistryController.get);
router.post('/:id/deploy', modelRegistryController.deploy);
router.get('/:id/monitoring', modelRegistryController.getMonitoring);
router.delete('/:id', modelRegistryController.delete);

module.exports = router;
