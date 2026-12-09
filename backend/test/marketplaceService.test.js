const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const test = require('node:test');
const MarketplaceListing = require('../src/models/MarketplaceListing');
const artifactService = require('../src/services/artifactService');
const pythonClient = require('../src/clients/pythonClient');
const marketplaceService = require('../src/services/marketplaceService');

const originalCreate = MarketplaceListing.create;
const originalFindOne = MarketplaceListing.findOne;
const originalFindById = MarketplaceListing.findById;
const originalGetModelArtifact = artifactService.getModelArtifact;
const originalPythonPost = pythonClient.post;

test.afterEach(() => {
  MarketplaceListing.create = originalCreate;
  MarketplaceListing.findOne = originalFindOne;
  MarketplaceListing.findById = originalFindById;
  artifactService.getModelArtifact = originalGetModelArtifact;
  pythonClient.post = originalPythonPost;
});

test('marketplace listings are private by default and export no executable artifact path', async () => {
  const digest = crypto.createHash('sha256').update(fs.readFileSync(__filename)).digest('hex');
  pythonClient.post = async (path, body) => {
    assert.equal(path, '/api/v1/marketplace/verify-artifact');
    assert.equal(body.modelPath, __filename);
    return { sha256: digest, sizeBytes: fs.statSync(__filename).size };
  };
  artifactService.getModelArtifact = async ownerId => {
    assert.equal(ownerId, 'owner-id');
    return {
      model: {
        _id: 'model-id',
        projectId: 'project-id',
        name: 'Owned model',
        algorithm: 'RandomForest',
        type: 'classification',
        version: 2
      },
      path: __filename
    };
  };
  MarketplaceListing.create = async value => ({ _id: 'listing-id', ...value });

  const listing = await marketplaceService.createListing('owner-id', 'model-id', 'Verified metadata');

  assert.equal(listing.visibility, 'private');
  assert.equal(listing.artifact.integrityStatus, 'verified');
  assert.match(listing.artifact.sha256, /^[a-f0-9]{64}$/);
  assert.equal(Object.prototype.hasOwnProperty.call(listing, 'filePath'), false);
  assert.equal(listing.artifact.sizeBytes > 0, true);
});

test('only the listing owner can publish; verification mismatch hides a public listing', async () => {
  let listing = {
    _id: '0123456789abcdef01234567',
    ownerId: 'owner-id',
    modelId: 'model-id',
    name: 'Owned model',
    description: '',
    artifactSha256: crypto.createHash('sha256').update(fs.readFileSync(__filename)).digest('hex'),
    artifactSizeBytes: fs.statSync(__filename).size,
    integrityStatus: 'verified',
    visibility: 'private',
    save: async function save() { return this; }
  };
  const artifactHash = crypto.createHash('sha256').update(fs.readFileSync(__filename)).digest('hex');
  pythonClient.post = async () => ({
    sha256: artifactHash,
    sizeBytes: fs.statSync(__filename).size
  });
  MarketplaceListing.findOne = async filter => {
    assert.equal(filter.ownerId, 'owner-id');
    return listing;
  };
  artifactService.getModelArtifact = async () => ({ path: __filename });

  const published = await marketplaceService.setVisibility(
    'owner-id',
    listing._id,
    'public'
  );
  assert.equal(published.visibility, 'public');

  listing.artifactSha256 = '0'.repeat(64);
  listing.artifactSizeBytes = 10;
  pythonClient.post = async () => ({
    sha256: artifactHash,
    sizeBytes: fs.statSync(__filename).size
  });
  const verification = await marketplaceService.verifyListing('owner-id', listing._id);
  assert.equal(verification.matches, false);
  assert.equal(verification.listing.visibility, 'private');
  assert.equal(verification.listing.artifact.integrityStatus, 'mismatch');
});

test('private listings are hidden from other users while public metadata omits model IDs', async () => {
  let visibility = 'private';
  MarketplaceListing.findById = () => ({
    lean: async () => ({
      _id: '0123456789abcdef01234567',
      ownerId: 'owner-id',
      modelId: 'private-model-id',
      name: 'Published model',
      description: '',
      artifactSha256: 'a'.repeat(64),
      artifactSizeBytes: 10,
      integrityStatus: 'verified',
      get visibility() { return visibility; }
    })
  });

  await assert.rejects(
    marketplaceService.getListing('another-user', '0123456789abcdef01234567'),
    error => error.statusCode === 404
  );
  visibility = 'public';
  const publicListing = await marketplaceService.getListing(
    'another-user',
    '0123456789abcdef01234567'
  );
  assert.equal(publicListing.visibility, 'public');
  assert.equal(Object.prototype.hasOwnProperty.call(publicListing, 'modelId'), false);
});
