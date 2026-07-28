const router = require('express').Router();
const visualizationController = require('../controllers/visualizationController');

router.get('/data/:datasetId', visualizationController.getVisualizationData);

module.exports = router;
