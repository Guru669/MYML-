const router = require('express').Router();
const { getIO } = require('../config/socket');
const { requireServiceAuth } = require('../middleware/serviceAuth');

router.post('/training-progress', requireServiceAuth, async (req, res, next) => {
  const { userId, trainingRunId, step, status, detail } = req.body;
  const io = getIO();

  if (!userId || !trainingRunId || !step || !status) {
    return res.status(400).json({ error: 'userId, trainingRunId, step and status are required' });
  }

  try {
    const trainingService = require('../services/trainingService');
    const job = await trainingService.recordTrainingProgress({
      userId,
      trainingRunId,
      step,
      status,
      detail
    });

    if (io) {
      io.to(userId.toString()).emit('training:step', {
        trainingRunId,
        step,
        status,
        detail
      });
      if (job) io.to(userId.toString()).emit('job:updated', job);
    }

    return res.sendStatus(200);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
