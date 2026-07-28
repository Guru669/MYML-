const mongoose = require('mongoose');

const workflowSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  nodes: { type: Array, default: [] },
  edges: { type: Array, default: [] },
}, { timestamps: true });

module.exports = mongoose.model('Workflow', workflowSchema);
