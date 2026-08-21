const express = require('express');
const { createUserRepository } = require('./db');
const { createUserRouter } = require('./routes/userRoutes');

function createApp({ repository = createUserRepository() } = {}) {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/users', createUserRouter({ repository }));

  app.use((err, _req, res, _next) => {
    console.error(err);
    if (res.headersSent) return;
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred.'
      }
    });
  });

  return app;
}

if (require.main === module) {
  const port = Number.parseInt(process.env.PORT || '3000', 10);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }
  createApp().listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}

module.exports = { createApp };
