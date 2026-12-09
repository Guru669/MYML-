const mongoose = require('mongoose');

const fairnessReportSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  modelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Model', required: true },
  datasetId: { type: mongoose.Schema.Types.ObjectId, ref: 'Dataset', required: true },
  targetColumn: { type: String, required: true },
  groupColumn: { type: String, required: true },
  configuration: { type: mongoose.Schema.Types.Mixed, required: true },
  results: { type: mongoose.Schema.Types.Mixed, required: true },
}, { timestamps: true });

fairnessReportSchema.index({ ownerId: 1, projectId: 1, createdAt: -1 });
fairnessReportSchema.index({ ownerId: 1, modelId: 1, createdAt: -1 });

module.exports = mongoose.model('FairnessReport', fairnessReportSchema);
