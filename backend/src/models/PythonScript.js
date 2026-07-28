const mongoose = require('mongoose');

const pythonScriptSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  code: { type: String, required: true },
  history: [{
    executedAt: { type: Date, default: Date.now },
    output: String,
    status: String,
  }]
}, { timestamps: true });

module.exports = mongoose.model('PythonScript', pythonScriptSchema);
