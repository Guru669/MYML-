const mongoose = require('mongoose');

const leadCaptureSchema = new mongoose.Schema({
  email: { type: String, required: true },
  source: { type: String },
  data: { type: Object },
}, { timestamps: true });

module.exports = mongoose.model('LeadCapture', leadCaptureSchema);
