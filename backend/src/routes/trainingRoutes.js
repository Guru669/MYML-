const router = require('express').Router();
const trainingController = require('../controllers/trainingController');

router.get('/algorithms', trainingController.getAlgorithms);
router.post('/analyze', trainingController.analyze);
router.post('/start', trainingController.start);
router.post('/compare', trainingController.compare);
router.get('/:id', trainingController.get);
router.get('/project/:projectId', trainingController.list);

module.exports = router;
