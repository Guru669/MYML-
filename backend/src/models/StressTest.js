const mongoose = require('mongoose');

const stressTestSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  modelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Model', required: true },
  datasetId: { type: mongoose.Schema.Types.ObjectId, ref: 'Dataset', required: true },
  targetColumn: { type: String, required: true },
  configuration: { type: mongoose.Schema.Types.Mixed, required: true },
  taskType: { type: String, enum: ['classification', 'regression'], required: true },
  sampleCount: { type: Number, min: 2, required: true },
  baselineMetrics: { type: mongoose.Schema.Types.Mixed, required: true },
  scenarios: [{ type: mongoose.Schema.Types.Mixed }],
  warnings: [{ type: String }],
}, { timestamps: true });

stressTestSchema.index({ ownerId: 1, projectId: 1, createdAt: -1 });
stressTestSchema.index({ ownerId: 1, modelId: 1, createdAt: -1 });

module.exports = mongoose.model('StressTest', stressTestSchema);
