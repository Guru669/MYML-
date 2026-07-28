const mongoose = require('mongoose');

const assistantLogSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  message: { type: String, required: true },
  response: { type: String, required: true },
  context: { type: Object },
}, { timestamps: true });

module.exports = mongoose.model('AssistantLog', assistantLogSchema);
