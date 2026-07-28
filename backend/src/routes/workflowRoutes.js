const router = require('express').Router();
const workflowController = require('../controllers/workflowController');

router.post('/', workflowController.save);
router.get('/project/:projectId', workflowController.list);
router.get('/:id', workflowController.get);
router.delete('/:id', workflowController.delete);

module.exports = router;
