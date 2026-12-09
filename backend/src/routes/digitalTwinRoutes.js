const router = require('express').Router();
const controller = require('../controllers/digitalTwinController');

router.post('/scenarios', controller.createScenario);
router.get('/scenarios', controller.listScenarios);
router.get('/scenarios/:id', controller.getScenario);

module.exports = router;
