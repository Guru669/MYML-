const marketplaceService = require('../services/marketplaceService');

exports.createListing = async (req, res, next) => {
  try {
    const { modelId, description } = req.body;
    res.status(201).json(await marketplaceService.createListing(req.user._id, modelId, description));
  } catch (error) {
    next(error);
  }
};

exports.listListings = async (req, res, next) => {
  try {
    res.status(200).json(await marketplaceService.listListings(req.user._id));
  } catch (error) {
    next(error);
  }
};

exports.getListing = async (req, res, next) => {
  try {
    res.status(200).json(await marketplaceService.getListing(req.user._id, req.params.id));
  } catch (error) {
    next(error);
  }
};

exports.setVisibility = async (req, res, next) => {
  try {
    res.status(200).json(await marketplaceService.setVisibility(
      req.user._id,
      req.params.id,
      req.body.visibility
    ));
  } catch (error) {
    next(error);
  }
};

exports.verifyListing = async (req, res, next) => {
  try {
    res.status(200).json(await marketplaceService.verifyListing(req.user._id, req.params.id));
  } catch (error) {
    next(error);
  }
};

exports.exportMetadata = async (req, res, next) => {
  try {
    const metadata = await marketplaceService.exportMetadata(req.user._id, req.params.id);
    res.set('Content-Disposition', 'attachment; filename="myml-marketplace-metadata.json"');
    res.type('application/json').status(200).send(JSON.stringify(metadata, null, 2));
  } catch (error) {
    next(error);
  }
};
