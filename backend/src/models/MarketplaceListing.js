const mongoose = require('mongoose');

const marketplaceListingSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  modelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Model', required: true },
  name: { type: String, required: true },
  description: { type: String, maxlength: 2000, default: '' },
  algorithm: { type: String },
  taskType: { type: String },
  version: { type: Number },
  artifactSha256: { type: String, required: true },
  artifactSizeBytes: { type: Number, min: 0, required: true },
  integrityStatus: { type: String, enum: ['verified', 'mismatch'], required: true },
  visibility: { type: String, enum: ['private', 'public'], default: 'private', required: true },
  publishedAt: { type: Date }
}, { timestamps: true });

marketplaceListingSchema.index({ visibility: 1, integrityStatus: 1, createdAt: -1 });
marketplaceListingSchema.index({ ownerId: 1, createdAt: -1 });

module.exports = mongoose.model('MarketplaceListing', marketplaceListingSchema);
