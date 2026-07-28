const router = require('express').Router();
const { getIO } = require('../config/socket');

router.post('/training-progress', (req, res) => {
  const { userId, trainingRunId, step, status, detail } = req.body;
  const io = getIO();

  if (userId && io) {
    io.to(userId.toString()).emit('training:step', {
      trainingRunId,
      step,
      status,
      detail
    });
  }

  res.sendStatus(200);
});

module.exports = router;
