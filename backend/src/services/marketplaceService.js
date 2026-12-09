const mongoose = require('mongoose');
const MarketplaceListing = require('../models/MarketplaceListing');
const artifactService = require('./artifactService');
const pythonClient = require('../clients/pythonClient');

function invalidInput(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function notFound() {
  const error = new Error('Marketplace listing not found or access denied');
  error.statusCode = 404;
  return error;
}

function conflict(message) {
  const error = new Error(message);
  error.statusCode = 409;
  return error;
}

async function hashArtifact(path) {
  const result = await pythonClient.post('/api/v1/marketplace/verify-artifact', { modelPath: path });
  if (!result || !/^[a-f0-9]{64}$/.test(result.sha256) ||
      !Number.isInteger(result.sizeBytes) || result.sizeBytes < 0) {
    throw new Error('Model service returned an invalid artifact integrity result');
  }
  return result;
}

function toListingResponse(listing, includePrivateModelId = false) {
  const response = {
    _id: listing._id,
    name: listing.name,
    description: listing.description,
    algorithm: listing.algorithm,
    taskType: listing.taskType,
    version: listing.version,
    artifact: {
      sha256: listing.artifactSha256,
      sizeBytes: listing.artifactSizeBytes,
      integrityStatus: listing.integrityStatus
    },
    visibility: listing.visibility,
    publishedAt: listing.publishedAt,
    createdAt: listing.createdAt,
    updatedAt: listing.updatedAt
  };
  if (includePrivateModelId) response.modelId = listing.modelId;
  return response;
}

exports.createListing = async (ownerId, modelId, description = '') => {
  if (typeof description !== 'string' || description.length > 2000) {
    throw invalidInput('Description must be at most 2000 characters');
  }
  const { model, path } = await artifactService.getModelArtifact(ownerId, modelId);
  const artifact = await hashArtifact(path);
  const listing = await MarketplaceListing.create({
    ownerId,
    projectId: model.projectId,
    modelId: model._id,
    name: model.name,
    description: description.trim(),
    algorithm: model.algorithm,
    taskType: model.type,
    version: model.version,
    artifactSha256: artifact.sha256,
    artifactSizeBytes: artifact.sizeBytes,
    integrityStatus: 'verified',
    visibility: 'private'
  });
  return toListingResponse(listing, true);
};

exports.listListings = async ownerId => {
  const listings = await MarketplaceListing.find({
    $or: [
      { visibility: 'public', integrityStatus: 'verified' },
      { ownerId }
    ]
  }).sort({ createdAt: -1 }).limit(100).lean();
  return listings.map(listing => toListingResponse(
    listing,
    listing.ownerId.toString() === ownerId.toString()
  ));
};

exports.getListing = async (ownerId, listingId) => {
  if (!mongoose.Types.ObjectId.isValid(listingId)) throw invalidInput('Invalid marketplace listing ID');
  const listing = await MarketplaceListing.findById(listingId).lean();
  const isOwner = listing && listing.ownerId.toString() === ownerId.toString();
  if (!listing ||
      (!isOwner &&
       (listing.visibility !== 'public' || listing.integrityStatus !== 'verified'))) {
    throw notFound();
  }
  return toListingResponse(listing, isOwner);
};

exports.setVisibility = async (ownerId, listingId, visibility) => {
  if (!mongoose.Types.ObjectId.isValid(listingId)) throw invalidInput('Invalid marketplace listing ID');
  if (!['private', 'public'].includes(visibility)) {
    throw invalidInput('Visibility must be private or public');
  }
  const listing = await MarketplaceListing.findOne({ _id: listingId, ownerId });
  if (!listing) throw notFound();
  if (visibility === 'public' && listing.integrityStatus !== 'verified') {
    throw conflict('Verify the model artifact before publishing this listing');
  }
  if (visibility === 'public') {
    const { path } = await artifactService.getModelArtifact(ownerId, listing.modelId);
    const artifact = await hashArtifact(path);
    const matches = artifact.sha256 === listing.artifactSha256 &&
      artifact.sizeBytes === listing.artifactSizeBytes;
    if (!matches) {
      listing.integrityStatus = 'mismatch';
      listing.visibility = 'private';
      listing.publishedAt = undefined;
      await listing.save();
      throw conflict('Model artifact changed since verification; verify it again before publishing');
    }
  }
  listing.visibility = visibility;
  listing.publishedAt = visibility === 'public' ? new Date() : undefined;
  await listing.save();
  return toListingResponse(listing, true);
};

exports.verifyListing = async (ownerId, listingId) => {
  if (!mongoose.Types.ObjectId.isValid(listingId)) throw invalidInput('Invalid marketplace listing ID');
  const listing = await MarketplaceListing.findOne({ _id: listingId, ownerId });
  if (!listing) throw notFound();
  const { path } = await artifactService.getModelArtifact(ownerId, listing.modelId);
  const artifact = await hashArtifact(path);
  const matches = artifact.sha256 === listing.artifactSha256 &&
    artifact.sizeBytes === listing.artifactSizeBytes;
  listing.integrityStatus = matches ? 'verified' : 'mismatch';
  if (!matches) {
    listing.visibility = 'private';
    listing.publishedAt = undefined;
  }
  await listing.save();
  return {
    listing: toListingResponse(listing, true),
    matches
  };
};

exports.exportMetadata = async (ownerId, listingId) => {
  const listing = await exports.getListing(ownerId, listingId);
  return {
    format: 'myml-marketplace-metadata-v1',
    name: listing.name,
    description: listing.description,
    algorithm: listing.algorithm,
    taskType: listing.taskType,
    version: listing.version,
    artifact: listing.artifact,
    notice: 'Metadata only. No executable model artifact is included or loaded.'
  };
};
