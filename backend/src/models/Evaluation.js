const mongoose = require('mongoose');

const evaluationSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  modelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Model', required: true },
  datasetId: { type: mongoose.Schema.Types.ObjectId, ref: 'Dataset', required: true },
  metrics: { type: Object, required: true },
  plots: { type: Object }, // paths to generated plots
}, { timestamps: true });

module.exports = mongoose.model('Evaluation', evaluationSchema);
