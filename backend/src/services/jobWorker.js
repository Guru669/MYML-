const crypto = require('crypto');
const { getIO } = require('../config/socket');
const backgroundJobService = require('./backgroundJobService');

const LEASE_MS = 120000;
const HEARTBEAT_MS = 30000;
const POLL_MS = 1000;
const workerId = `${process.pid}-${crypto.randomBytes(8).toString('hex')}`;
const handlers = new Map();
const recoveryHandlers = new Map();
let pollTimer;
let pollInProgress = false;

function emitJob(job) {
  if (!job) return;
  const io = getIO();
  if (io) io.to(job.ownerId.toString()).emit('job:updated', job.toJSON ? job.toJSON() : job);
}

async function processNext() {
  if (pollInProgress) return;
  pollInProgress = true;
  let heartbeat;
  try {
    const job = await backgroundJobService.claimNextJob(workerId, LEASE_MS);
    if (!job) return;
    emitJob(job);

    const handler = handlers.get(job.type);
    if (!handler) {
      const failed = await backgroundJobService.failJob(
        job,
        workerId,
        new Error(`No worker registered for job type "${job.type}"`)
      );
      emitJob(failed);
      return;
    }

    heartbeat = setInterval(() => {
      backgroundJobService.extendLease(job._id, workerId, LEASE_MS)
        .catch((error) => console.error('Background job lease renewal failed:', error.message));
    }, HEARTBEAT_MS);
    if (heartbeat.unref) heartbeat.unref();

    try {
      const result = await handler(job.payload, job);
      const completed = await backgroundJobService.completeJob(job._id, workerId, result);
      emitJob(completed);
    } catch (error) {
      const failed = await backgroundJobService.failJob(job, workerId, error);
      emitJob(failed);
      console.error(`Background job ${job._id} failed:`, error.message);
    }
  } catch (error) {
    console.error('Background job worker polling failed:', error.message);
  } finally {
    if (heartbeat) clearInterval(heartbeat);
    pollInProgress = false;
  }
}

exports.registerHandler = (type, handler, { onRecoveredFailure } = {}) => {
  if (!type || typeof handler !== 'function') {
    throw new TypeError('A job type and handler function are required');
  }
  if (handlers.has(type)) {
    throw new Error(`A handler is already registered for job type "${type}"`);
  }
  handlers.set(type, handler);
  if (onRecoveredFailure) recoveryHandlers.set(type, onRecoveredFailure);
};

exports.start = async () => {
  if (pollTimer) return;
  const recovered = await backgroundJobService.recoverExpiredJobs();
  if (recovered.retried || recovered.failed) {
    console.warn('Recovered expired background jobs:', recovered);
  }
  const onTrainingFailure = recoveryHandlers.get('training');
  if (onTrainingFailure) {
    for (const trainingRunId of recovered.failedTrainingRunIds) {
      await onTrainingFailure(trainingRunId, 'Worker stopped before training completed');
    }
  }
  for (const failedJob of recovered.failedJobDetails || []) {
    if (failedJob.type === 'training') continue;
    const onRecoveredFailure = recoveryHandlers.get(failedJob.type);
    if (onRecoveredFailure) {
      await onRecoveredFailure(failedJob.payload, 'Worker stopped before the job completed');
    }
  }
  pollTimer = setInterval(processNext, POLL_MS);
  if (pollTimer.unref) pollTimer.unref();
  processNext();
};

exports.stop = () => {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = undefined;
};
