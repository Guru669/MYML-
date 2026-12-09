const mongoose = require('mongoose');

const digitalTwinScenarioSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  modelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Model', required: true },
  datasetId: { type: mongoose.Schema.Types.ObjectId, ref: 'Dataset', required: true },
  name: { type: String, required: true, maxlength: 100 },
  configuration: { type: mongoose.Schema.Types.Mixed, required: true },
  status: {
    type: String,
    enum: ['queued', 'running', 'completed', 'failed'],
    default: 'queued',
    required: true
  },
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'BackgroundJob' },
  stressTestId: { type: mongoose.Schema.Types.ObjectId, ref: 'StressTest' },
  resultSummary: { type: mongoose.Schema.Types.Mixed },
  error: { type: String },
  completedAt: { type: Date }
}, { timestamps: true });

digitalTwinScenarioSchema.index({ ownerId: 1, projectId: 1, createdAt: -1 });
digitalTwinScenarioSchema.index({ ownerId: 1, modelId: 1, createdAt: -1 });

module.exports = mongoose.model('DigitalTwinScenario', digitalTwinScenarioSchema);
