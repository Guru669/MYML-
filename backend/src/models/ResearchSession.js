const mongoose = require('mongoose');

const researchSessionSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  datasetId: { type: mongoose.Schema.Types.ObjectId, ref: 'Dataset', required: true },
  modelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Model', required: true },
  question: { type: String, required: true, maxlength: 500 },
  evidence: { type: mongoose.Schema.Types.Mixed, required: true },
  suggestions: [{ type: mongoose.Schema.Types.Mixed }],
}, { timestamps: true });

researchSessionSchema.index({ ownerId: 1, projectId: 1, createdAt: -1 });

module.exports = mongoose.model('ResearchSession', researchSessionSchema);
