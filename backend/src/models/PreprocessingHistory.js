const mongoose = require('mongoose');

const preprocessingHistorySchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  datasetId: { type: mongoose.Schema.Types.ObjectId, ref: 'Dataset', required: true },
  config: { type: Object, required: true },
  resultDatasetId: { type: mongoose.Schema.Types.ObjectId, ref: 'Dataset' },
  status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' },
}, { timestamps: true });

module.exports = mongoose.model('PreprocessingHistory', preprocessingHistorySchema);
