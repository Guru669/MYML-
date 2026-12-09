const mongoose = require('mongoose');

const backgroundJobSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  type: { type: String, required: true, trim: true },
  payload: { type: mongoose.Schema.Types.Mixed, required: true, select: false },
  status: {
    type: String,
    enum: ['queued', 'running', 'completed', 'failed', 'cancelled'],
    default: 'queued',
    required: true
  },
  progress: { type: Number, min: 0, max: 100, default: 0 },
  currentStep: { type: String },
  stepStatus: { type: String },
  stepDetail: { type: mongoose.Schema.Types.Mixed },
  result: { type: mongoose.Schema.Types.Mixed },
  error: { type: String },
  attempts: { type: Number, min: 0, default: 0 },
  maxAttempts: { type: Number, min: 1, default: 1 },
  retryable: { type: Boolean, default: false },
  runAt: { type: Date, default: Date.now },
  lockedBy: { type: String },
  leaseExpiresAt: { type: Date },
  startedAt: { type: Date },
  completedAt: { type: Date },
  cancelledAt: { type: Date },
}, { timestamps: true });

backgroundJobSchema.index({ ownerId: 1, createdAt: -1 });
backgroundJobSchema.index({ projectId: 1, status: 1, createdAt: -1 });
backgroundJobSchema.index({ status: 1, runAt: 1, createdAt: 1 });
backgroundJobSchema.index({ type: 1, 'payload.trainingRunId': 1, status: 1 });

backgroundJobSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.payload;
    delete ret.lockedBy;
    delete ret.leaseExpiresAt;
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('BackgroundJob', backgroundJobSchema);
