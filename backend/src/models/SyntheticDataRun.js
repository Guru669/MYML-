const mongoose = require('mongoose');

const syntheticDataRunSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  sourceDatasetId: { type: mongoose.Schema.Types.ObjectId, ref: 'Dataset', required: true },
  operation: { type: String, enum: ['analysis', 'generation'], required: true },
  configuration: { type: mongoose.Schema.Types.Mixed, required: true },
  summary: { type: mongoose.Schema.Types.Mixed, required: true },
  columns: [{ type: String }],
  rows: [{ type: mongoose.Schema.Types.Mixed, select: false }],
  rowCount: { type: Number, min: 0, required: true },
}, { timestamps: true });

syntheticDataRunSchema.index({ ownerId: 1, projectId: 1, createdAt: -1 });
syntheticDataRunSchema.index({ ownerId: 1, sourceDatasetId: 1, createdAt: -1 });

module.exports = mongoose.model('SyntheticDataRun', syntheticDataRunSchema);
