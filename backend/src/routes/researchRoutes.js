const router = require('express').Router();
const controller = require('../controllers/researchController');

router.post('/sessions', controller.createSession);
router.get('/sessions', controller.listSessions);
router.get('/sessions/:id', controller.getSession);
router.post('/sessions/:id/experiments', controller.createExperiment);
router.post('/experiments/:id/approve', controller.approveExperiment);

module.exports = router;
