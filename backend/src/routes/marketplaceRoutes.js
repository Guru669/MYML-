const router = require('express').Router();
const controller = require('../controllers/marketplaceController');

router.post('/', controller.createListing);
router.get('/', controller.listListings);
router.get('/:id/export', controller.exportMetadata);
router.post('/:id/verify', controller.verifyListing);
router.patch('/:id/visibility', controller.setVisibility);
router.get('/:id', controller.getListing);

module.exports = router;
