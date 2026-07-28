const mongoose = require('mongoose');

const datasetSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  filePath: { type: String, required: true },
  rowCount: { type: Number },
  columns: [String],
  qualityScore: { type: Number },
  validated: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('Dataset', datasetSchema);
