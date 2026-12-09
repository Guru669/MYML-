const http = require('http');
require('dotenv').config();
const app = require('./src/app');
const { connectDB } = require('./src/config/db');
const { initSocket } = require('./src/config/socket');
const jobWorker = require('./src/services/jobWorker');
const trainingService = require('./src/services/trainingService');
const researchService = require('./src/services/researchService');
const digitalTwinService = require('./src/services/digitalTwinService');

const { PORT } = require('./src/config/env');
const server = http.createServer(app);

// Initialize Socket.IO
initSocket(server);
jobWorker.registerHandler(
  'training',
  trainingService.processTrainingJob,
  { onRecoveredFailure: trainingService.markTrainingFailed }
);
jobWorker.registerHandler(
  'research_experiment',
  researchService.processApprovedExperiment,
  { onRecoveredFailure: researchService.markExperimentFailed }
);
jobWorker.registerHandler(
  'digital_twin',
  digitalTwinService.processScenario,
  { onRecoveredFailure: digitalTwinService.markScenarioFailed }
);

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('--- UNHANDLED REJECTION ---');
  console.error(err.stack || err);
  console.error('---------------------------');
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('--- UNCAUGHT EXCEPTION ---');
  console.error(err.stack || err);
  console.error('--------------------------');
  // In a real app, you might want to exit after some cleanup
});

connectDB().then(async () => {
  await jobWorker.start();
  server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}).catch((error) => {
  console.error('Server startup failed:', error.message);
  process.exit(1);
});

process.on('SIGTERM', () => {
  jobWorker.stop();
  server.close(() => process.exit(0));
});
