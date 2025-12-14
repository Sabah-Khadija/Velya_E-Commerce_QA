// tests/whatsapp.routes.integration.test.js
const request = require('supertest');
const express = require('express');
const mongoose = require('mongoose');

// Mock des dépendances
jest.mock('../../models/Chat.model.js', () => ({
  find: jest.fn(),
  create: jest.fn()
}));

jest.mock('../../models/Confirmer.model.js', () => ({
  find: jest.fn(),
  updateMany: jest.fn()
}));

jest.mock('../../config/whatsappConfig.js', () => ({
  getClientStatus: jest.fn(() => 'connected')
}));

const Chat = require('../../models/Chat.model.js');
const Confirmer = require('../../models/Confirmer.model.js');
const { getClientStatus } = require('../../config/whatsappConfig.js');

// Import dynamique du routeur
let whatsappRouter;
beforeAll(async () => {
  whatsappRouter = (await import('../../routes/api.js')).default;
});

describe('WhatsApp Routes Integration Tests', () => {
  let app;

  beforeAll(() => {
    app = express();
    app.use(express.json());
    app.use('/api', whatsappRouter);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/chats/:user', () => {

    it('should handle database errors', async () => {
      Chat.find.mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        limit: jest.fn().mockRejectedValue(new Error('DB Error'))
      });

      const response = await request(app)
        .get('/api/chats/123456789@c.us');

      expect(response.status).toBe(500);
      expect(response.body).toEqual({ error: 'Erreur de base de données' });
    });

    it('should limit results to 50', async () => {
      Chat.find.mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([])
      });

      await request(app).get('/api/chats/test@c.us');

      expect(Chat.find().limit).toHaveBeenCalledWith(50);
    });
  });

  describe('GET /api/status', () => {
    it('should return client status', async () => {
      getClientStatus.mockReturnValue('connected');

      const response = await request(app)
        .get('/api/status');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ status: 'connected' });
    });

    it('should show different statuses', async () => {
      const statuses = ['connected', 'disconnected', 'connecting'];
      
      for (const status of statuses) {
        getClientStatus.mockReturnValue(status);

        const response = await request(app)
          .get('/api/status');

        expect(response.body.status).toBe(status);
      }
    });
  });

  describe('POST /api/admin/migrate-confirmer-userid', () => {
    beforeEach(() => {
      // Mock User model
      jest.mock('../models/User.model.js', () => ({
        findOne: jest.fn()
      }), { virtual: true });
    });


    it('should handle no records to migrate', async () => {
      Confirmer.find.mockResolvedValue([]);

      const response = await request(app)
        .post('/api/admin/migrate-confirmer-userid');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        success: true,
        message: 'Aucun enregistrement à migrer',
        updated: 0
      });
    });

    it('should handle no users in database', async () => {
      const User = require('../models/User.model.js');
      User.findOne.mockResolvedValue(null);

      const response = await request(app)
        .post('/api/admin/migrate-confirmer-userid');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    it('should handle database errors', async () => {
      Confirmer.find.mockRejectedValue(new Error('DB Error'));

      const response = await request(app)
        .post('/api/admin/migrate-confirmer-userid');

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
    });
  });

  describe('Route not found', () => {
    it('should return 404 for unknown routes', async () => {
      const testRoutes = [
        '/api/unknown',
        '/api/chats',
        '/api/admin/other',
        '/api/status/extra'
      ];

      for (const route of testRoutes) {
        const response = await request(app).get(route);
        expect(response.status).toBe(404);
      }
    });

    it('should return 404 for wrong HTTP methods', async () => {
      const testCases = [
        { method: 'POST', route: '/api/status' },
        { method: 'PUT', route: '/api/chats/user1' },
        { method: 'DELETE', route: '/api/admin/migrate-confirmer-userid' },
        { method: 'PATCH', route: '/api/status' }
      ];

      for (const test of testCases) {
        const response = await request(app)[test.method.toLowerCase()](test.route);
        expect(response.status).toBe(404);
      }
    });
  });


});