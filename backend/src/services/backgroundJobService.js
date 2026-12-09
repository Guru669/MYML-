const mongoose = require('mongoose');
const BackgroundJob = require('../models/BackgroundJob');

const publicFields = [
  'ownerId',
  'projectId',
  'type',
  'status',
  'progress',
  'currentStep',
  'stepStatus',
  'stepDetail',
  'result',
  'error',
  'attempts',
  'maxAttempts',
  'startedAt',
  'completedAt',
  'cancelledAt',
  'createdAt',
  'updatedAt'
].join(' ');

exports.createJob = async ({
  ownerId,
  projectId,
  type,
  payload,
  retryable = false,
  maxAttempts = 1,
  runAt = new Date()
}) => {
  if (!ownerId || !projectId || !type || !payload) {
    const error = new Error('ownerId, projectId, type and payload are required');
    error.statusCode = 400;
    throw error;
  }
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 5) {
    const error = new Error('maxAttempts must be between 1 and 5');
    error.statusCode = 400;
    throw error;
  }

  const job = await BackgroundJob.create({
    ownerId,
    projectId,
    type,
    payload,
    retryable,
    maxAttempts: retryable ? maxAttempts : 1,
    runAt
  });
  return job.toJSON();
};

exports.listJobs = async (ownerId, projectId) => {
  const filter = { ownerId };
  if (projectId) {
    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      const error = new Error('Invalid project ID');
      error.statusCode = 400;
      throw error;
    }
    filter.projectId = projectId;
  }

  return BackgroundJob.find(filter)
    .select(publicFields)
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
};

exports.getJob = async (ownerId, jobId) => {
  if (!mongoose.Types.ObjectId.isValid(jobId)) {
    const error = new Error('Invalid job ID');
    error.statusCode = 400;
    throw error;
  }

  const job = await BackgroundJob.findOne({ _id: jobId, ownerId })
    .select(publicFields)
    .lean();
  if (!job) {
    const error = new Error('Job not found or access denied');
    error.statusCode = 404;
    throw error;
  }
  return job;
};

exports.cancelJob = async (ownerId, jobId) => {
  if (!mongoose.Types.ObjectId.isValid(jobId)) {
    const error = new Error('Invalid job ID');
    error.statusCode = 400;
    throw error;
  }

  const job = await BackgroundJob.findOneAndUpdate(
    { _id: jobId, ownerId, status: 'queued' },
    { $set: { status: 'cancelled', cancelledAt: new Date(), completedAt: new Date() } },
    { new: true }
  ).select(publicFields);

  if (job) return job;

  const existing = await BackgroundJob.findOne({ _id: jobId, ownerId }).select('status');
  if (!existing) {
    const error = new Error('Job not found or access denied');
    error.statusCode = 404;
    throw error;
  }

  const error = new Error('Only queued jobs can be cancelled');
  error.statusCode = 409;
  throw error;
};

exports.claimNextJob = (workerId, leaseMs) => {
  const now = new Date();
  return BackgroundJob.findOneAndUpdate(
    { status: 'queued', runAt: { $lte: now } },
    {
      $set: {
        status: 'running',
        lockedBy: workerId,
        leaseExpiresAt: new Date(now.getTime() + leaseMs),
        startedAt: now
      },
      $unset: { error: 1 },
      $inc: { attempts: 1 }
    },
    { new: true, sort: { runAt: 1, createdAt: 1 } }
  ).select('+payload');
};

exports.extendLease = (jobId, workerId, leaseMs) => BackgroundJob.updateOne(
  { _id: jobId, status: 'running', lockedBy: workerId },
  { $set: { leaseExpiresAt: new Date(Date.now() + leaseMs) } }
);

exports.completeJob = async (jobId, workerId, result) => BackgroundJob.findOneAndUpdate(
  { _id: jobId, status: 'running', lockedBy: workerId },
  {
    $set: {
      status: 'completed',
      progress: 100,
      result,
      completedAt: new Date()
    },
    $unset: { lockedBy: 1, leaseExpiresAt: 1 }
  },
  { new: true }
);

exports.failJob = async (job, workerId, error) => {
  const message = error?.message || 'Job failed';
  const retry = job.retryable && job.attempts < job.maxAttempts;
  const now = new Date();
  return BackgroundJob.findOneAndUpdate(
    { _id: job._id, status: 'running', lockedBy: workerId },
    {
      $set: retry
        ? {
          status: 'queued',
          error: message,
          runAt: new Date(now.getTime() + Math.min(60000, 1000 * (2 ** job.attempts)))
        }
        : {
          status: 'failed',
          error: message,
          completedAt: now
        },
      $unset: { lockedBy: 1, leaseExpiresAt: 1 }
    },
    { new: true }
  );
};

exports.recoverExpiredJobs = async () => {
  const now = new Date();
  const expiredJobsToFail = await BackgroundJob.find({
    status: 'running',
    leaseExpiresAt: { $lte: now },
    $or: [
      { retryable: false },
      { $expr: { $gte: ['$attempts', '$maxAttempts'] } }
    ]
  }).select('+payload');
  const retryable = await BackgroundJob.updateMany(
    {
      status: 'running',
      leaseExpiresAt: { $lte: now },
      retryable: true,
      $expr: { $lt: ['$attempts', '$maxAttempts'] }
    },
    {
      $set: { status: 'queued', runAt: now },
      $unset: { lockedBy: 1, leaseExpiresAt: 1 }
    }
  );
  const failed = await BackgroundJob.updateMany(
    {
      status: 'running',
      leaseExpiresAt: { $lte: now },
      $or: [
        { retryable: false },
        { $expr: { $gte: ['$attempts', '$maxAttempts'] } }
      ]
    },
    {
      $set: {
        status: 'failed',
        error: 'Worker lease expired before the job completed',
        completedAt: now
      },
      $unset: { lockedBy: 1, leaseExpiresAt: 1 }
    }
  );
  return {
    retried: retryable.modifiedCount,
    failed: failed.modifiedCount,
    failedTrainingRunIds: expiredJobsToFail
      .filter(job => job.type === 'training')
      .map((job) => job.payload?.trainingRunId)
      .filter(Boolean),
    failedJobDetails: expiredJobsToFail.map(job => ({
      type: job.type,
      payload: job.payload
    }))
  };
};

exports.updateTrainingProgress = async ({ userId, trainingRunId, step, status, detail }) => {
  if (!mongoose.Types.ObjectId.isValid(userId) ||
      !mongoose.Types.ObjectId.isValid(trainingRunId) ||
      typeof step !== 'string' ||
      typeof status !== 'string') {
    return null;
  }

  return BackgroundJob.findOneAndUpdate(
    {
      ownerId: userId,
      type: 'training',
      'payload.trainingRunId': trainingRunId,
      status: 'running'
    },
    {
      $set: { currentStep: step, stepStatus: status, stepDetail: detail }
    },
    { new: true }
  ).select(publicFields);
};
