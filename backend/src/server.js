require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const connectDB = require('./config/db');
const setupSwagger = require('./config/swagger');
const apiRoutes = require('./routes');
const notFoundHandler = require('./middleware/notFound.middleware');
const errorHandler = require('./middleware/error.middleware');

const app = express();

// Security Middlewares
app.use(helmet());
app.use(cors());

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // limit each IP to 200 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 429,
      message: 'Too many requests from this IP, please try again after 15 minutes'
    }
  }
});
app.use('/api', limiter);

// Body Parsing Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Setup Swagger API Documentation UI
setupSwagger(app);

// Health Check Route
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    service: 'Personal Execution System API',
    swagger: `http://localhost:${process.env.PORT || 5001}/api-docs`,
    timestamp: new Date().toISOString()
  });
});

// API Routes Aggregator
app.use('/api/v1', apiRoutes);

// 404 & Global Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

const { initPushNotifierJob } = require('./jobs/pushNotifier.job');

const PORT = process.env.PORT || 5001;

if (require.main === module) {
  connectDB().then(() => {
    initPushNotifierJob();
  });
  const server = app.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`🚀 Personal Execution System Backend API Running!`);
    console.log(`📡 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🔗 URL: http://localhost:${PORT}`);
    console.log(`📚 Swagger Docs: http://localhost:${PORT}/api-docs`);
    console.log(`🏥 Health check: http://localhost:${PORT}/health`);
    console.log(`=======================================================`);
  });

  process.on('unhandledRejection', (err) => {
    console.error(`[Unhandled Rejection] ${err.message}`);
    server.close(() => process.exit(1));
  });
}

module.exports = app;
