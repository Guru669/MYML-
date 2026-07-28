const router = require('express').Router();
const projectController = require('../controllers/projectController');

router.post('/', projectController.create);
router.get('/', projectController.list);
router.get('/:id', projectController.get);
router.put('/:id', projectController.update);
router.delete('/:id', projectController.delete);

module.exports = router;
