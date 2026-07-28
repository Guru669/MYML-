const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, required: true },
  details: { type: Object },
}, { timestamps: true });

module.exports = mongoose.model('Activity', activitySchema);
