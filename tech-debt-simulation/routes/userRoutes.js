const express = require('express');

function createUserRouter({ repository }) {
  const router = express.Router();

  router.post('/', async (req, res, next) => {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      if (!name || name.length > 100) {
        return res.status(400).json({
          error: {
            code: 'INVALID_USER',
            message: 'name must be a non-empty string of at most 100 characters.'
          }
        });
      }

      const user = await repository.create({ name });
      return res.status(201).json(user);
    } catch (error) {
      return next(error);
    }
  });

  router.get('/', async (_req, res, next) => {
    try {
      return res.status(200).json(await repository.getAll());
    } catch (error) {
      return next(error);
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      const id = Number.parseInt(req.params.id, 10);
      if (!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({
          error: { code: 'INVALID_ID', message: 'id must be a positive integer.' }
        });
      }

      const user = await repository.findById(id);
      if (!user) {
        return res.status(404).json({
          error: { code: 'USER_NOT_FOUND', message: 'User not found.' }
        });
      }
      return res.status(200).json(user);
    } catch (error) {
      return next(error);
    }
  });

  return router;
}

module.exports = { createUserRouter };
