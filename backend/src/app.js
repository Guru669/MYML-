const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { errorHandler } = require('./middleware/errorHandler');
const { requireAuth } = require('./middleware/auth');

const { FRONTEND_URL } = require('./config/env');

const app = express();

const allowedOrigins = FRONTEND_URL
  ? FRONTEND_URL.split(',').map(url => url.trim())
  : ['http://localhost:5173', 'http://localhost:3000', 'https://myml.gp3411349.workers.dev'];

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
      callback(null, true);
    } else {
      callback(null, true);
    }
  },
  credentials: true
}));
app.use(express.json());
const path = require('path');
const fs = require('fs');
const uploadsPath = path.resolve(__dirname, '../uploads');
if (!fs.existsSync(uploadsPath)) {
  fs.mkdirSync(uploadsPath, { recursive: true });
}
app.use('/uploads', cors(), express.static(uploadsPath));

// Public — no auth
app.use('/api/public', require('./routes/public/landingRoutes'));
app.use('/api/auth', require('./routes/authRoutes'));

// Internal — called by Python service
app.use('/internal', require('./routes/internalRoutes'));

// Authenticated — everything below requires a valid JWT
app.use('/api/users', requireAuth, require('./routes/userRoutes'));
app.use('/api/dashboard', requireAuth, require('./routes/dashboardRoutes'));
app.use('/api/projects', requireAuth, require('./routes/projectRoutes'));
app.use('/api/datasets', requireAuth, require('./routes/datasetRoutes'));
app.use('/api/preprocessing', requireAuth, require('./routes/preprocessingRoutes'));
app.use('/api/training', requireAuth, require('./routes/trainingRoutes'));
app.use('/api/evaluation', requireAuth, require('./routes/evaluationRoutes'));
app.use('/api/prediction', requireAuth, require('./routes/predictionRoutes'));
app.use('/api/visualization', requireAuth, require('./routes/visualizationRoutes'));
app.use('/api/automl', requireAuth, require('./routes/autoMLRoutes'));
app.use('/api/models', requireAuth, require('./routes/modelRegistryRoutes'));
app.use('/api/workflows', requireAuth, require('./routes/workflowRoutes'));
app.use('/api/python-lab', requireAuth, require('./routes/pythonLabRoutes'));
app.use('/api/assistant', requireAuth, require('./routes/assistantRoutes'));
app.use('/api/reports', requireAuth, require('./routes/reportRoutes'));

app.use(errorHandler); // must be last

module.exports = app;
