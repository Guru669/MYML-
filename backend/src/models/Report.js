const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: false },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  type: { type: String, enum: ['PDF', 'HTML', 'DOC'], default: 'PDF' },
  filePath: { type: String, required: true },
}, { timestamps: true });

module.exports = mongoose.model('Report', reportSchema);
