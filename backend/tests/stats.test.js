const request = require('supertest');
const express = require('express');

// Import controllers
const {
  getDashboardStats,
  getGeographicStats,
  getOfferStats
} = require('../controllers/stats.controller.js');

// Mock all models
jest.mock('../models/Client.model.js');
jest.mock('../models/Commande.model.js');
jest.mock('../models/product.model.js');
jest.mock('../models/Confirmer.model.js');
jest.mock('../models/Message.model.js');
jest.mock('../models/Offer.model.js');

const _Client = require('../models/Client.model.js');
const _Commande = require('../models/Commande.model.js');
const _Product = require('../models/product.model.js');
const _Confirmer = require('../models/Confirmer.model.js');
const _Message = require('../models/Message.model.js');
const _Offer = require('../models/Offer.model.js');

// Support both CommonJS and transpiled ESM modules (which export default)
const Client = _Client && _Client.default ? _Client.default : _Client;
const Commande = _Commande && _Commande.default ? _Commande.default : _Commande;
const Product = _Product && _Product.default ? _Product.default : _Product;
const Confirmer = _Confirmer && _Confirmer.default ? _Confirmer.default : _Confirmer;
const Message = _Message && _Message.default ? _Message.default : _Message;
const Offer = _Offer && _Offer.default ? _Offer.default : _Offer;

// Ensure mocked model methods exist so tests can attach mock implementations
const ensureMockMethods = (m) => {
  if (!m) return;
  if (!m.countDocuments) m.countDocuments = jest.fn();
  if (!m.distinct) m.distinct = jest.fn();
  if (!m.aggregate) m.aggregate = jest.fn();
};

[Client, Commande, Product, Confirmer, Message, Offer].forEach(ensureMockMethods);

// Helper to mock res
const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

// Minimal express app for integration
const createApp = () => {
  const app = express();
  app.get('/stats/dashboard/:id_user', getDashboardStats);
  app.get('/stats/dashboard', getDashboardStats);
  app.get('/stats/geographic/:id_user', getGeographicStats);
  app.get('/stats/geographic', getGeographicStats);
  app.get('/stats/offers/:id_user', getOfferStats);
  app.get('/stats/offers', getOfferStats);
  return app;
};

describe('Stats Controller - getDashboardStats', () => {
  beforeEach(() => jest.clearAllMocks());

  test('getDashboardStats with id_user returns 200 with stats', async () => {
    // Mock Confirmer methods
    Confirmer.distinct.mockResolvedValue(['c1', 'c2']);
    Confirmer.countDocuments.mockResolvedValue(2);

    // Mock Product countDocuments
    Product.countDocuments.mockResolvedValue(2);

    // Mock Message countDocuments
    Message.countDocuments.mockResolvedValue(3);

    // Mock Offer countDocuments
    Offer.countDocuments.mockResolvedValue(2);

    const req = { params: { id_user: 'u1' } };
    const res = mockRes();

    await getDashboardStats(req, res);

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      data: expect.objectContaining({
        totalClients: expect.any(Number),
        totalOrders: expect.any(Number),
        totalProducts: expect.any(Number)
      })
    }));
  });

  test('getDashboardStats without id_user returns 200 with global stats', async () => {
    // Mock Client countDocuments
    Client.countDocuments.mockResolvedValue(20);

    // Mock Commande countDocuments
    Commande.countDocuments.mockResolvedValue(15);

    // Mock Product countDocuments
    Product.countDocuments.mockResolvedValue(8);

    // Mock Message countDocuments
    Message.countDocuments.mockResolvedValue(5);

    // Mock Offer countDocuments
    Offer.countDocuments.mockResolvedValue(3);

    const req = { params: {} };
    const res = mockRes();

    await getDashboardStats(req, res);

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      data: expect.objectContaining({
        totalClients: 20
      })
    }));
  });

  test('getDashboardStats throws error -> 500', async () => {
    Confirmer.distinct.mockRejectedValue(new Error('boom'));

    const req = { params: { id_user: 'u1' } };
    const res = mockRes();

    await getDashboardStats(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: false,
      message: expect.any(String)
    }));
  });
});

describe('Stats Controller - getGeographicStats', () => {
  beforeEach(() => jest.clearAllMocks());

  test('getGeographicStats with id_user and clients returns data', async () => {
    Confirmer.distinct.mockResolvedValue(['c1', 'c2']);
    Client.aggregate.mockResolvedValueOnce([
      { country: 'USA', totalClients: 2, uniqueCitiesCount: 1, cities: ['NYC'] }
    ]);
    Client.aggregate.mockResolvedValueOnce([
      { country: 'USA', city: 'NYC', clientCount: 2, uniqueClientPhones: 2 }
    ]);
    Client.aggregate.mockResolvedValueOnce([
      { period: '2024-11', count: 2 }
    ]);

    const req = { params: { id_user: 'u1' } };
    const res = mockRes();

    await getGeographicStats(req, res);

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      data: expect.objectContaining({
        summary: expect.objectContaining({
          totalCountries: 1,
          totalClients: 2
        })
      })
    }));
  });

  test('getGeographicStats with id_user but no clients returns empty', async () => {
    Confirmer.distinct.mockResolvedValue([]);

    const req = { params: { id_user: 'u1' } };
    const res = mockRes();

    await getGeographicStats(req, res);

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      data: expect.objectContaining({
        summary: { totalCountries: 0, totalCities: 0, totalClients: 0 }
      })
    }));
  });

  test('getGeographicStats throws error -> 500', async () => {
    Confirmer.distinct.mockRejectedValue(new Error('boom'));

    const req = { params: { id_user: 'u1' } };
    const res = mockRes();

    await getGeographicStats(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: false,
      message: expect.any(String)
    }));
  });
});

describe('Stats Controller - getOfferStats', () => {
  beforeEach(() => jest.clearAllMocks());

  test('getOfferStats with id_user returns stats', async () => {
    Offer.aggregate.mockResolvedValue([
      { _id: { month: 11, year: 2024 }, count: 5 }
    ]);

    const req = { params: { id_user: 'u1' } };
    const res = mockRes();

    await getOfferStats(req, res);

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      data: expect.any(Array)
    }));
  });

  test('getOfferStats without id_user returns global stats', async () => {
    Offer.aggregate.mockResolvedValue([
      { _id: { month: 10, year: 2024 }, count: 3 },
      { _id: { month: 11, year: 2024 }, count: 7 }
    ]);

    const req = { params: {} };
    const res = mockRes();

    await getOfferStats(req, res);

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      data: expect.arrayContaining([
        expect.objectContaining({ _id: { month: 10, year: 2024 }, count: 3 })
      ])
    }));
  });

  test('getOfferStats throws error -> 500', async () => {
    Offer.aggregate.mockRejectedValue(new Error('boom'));

    const req = { params: { id_user: 'u1' } };
    const res = mockRes();

    await getOfferStats(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: false,
      message: expect.any(String)
    }));
  });
});

describe('Stats Routes - Integration', () => {
  let app;

  beforeEach(() => {
    jest.clearAllMocks();
    app = createApp();
  });

  test('GET /stats/dashboard/:id_user returns 200', async () => {
    Confirmer.distinct.mockResolvedValue(['c1']);
    Confirmer.countDocuments.mockResolvedValue(5);
    Product.countDocuments.mockResolvedValue(2);
    Message.countDocuments.mockResolvedValue(1);
    Offer.countDocuments.mockResolvedValue(1);

    const res = await request(app).get('/stats/dashboard/u1');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('success', true);
  });

  test('GET /stats/geographic/:id_user with no clients returns empty', async () => {
    Confirmer.distinct.mockResolvedValue([]);

    const res = await request(app).get('/stats/geographic/u1');
    expect(res.status).toBe(200);
    expect(res.body.data.summary.totalClients).toBe(0);
  });

  test('GET /stats/offers/:id_user returns 200', async () => {
    Offer.aggregate.mockResolvedValue([]);

    const res = await request(app).get('/stats/offers/u1');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('success', true);
  });

  test('GET /stats/dashboard (no id_user) returns 200', async () => {
    Client.countDocuments.mockResolvedValue(10);
    Commande.countDocuments.mockResolvedValue(5);
    Product.countDocuments.mockResolvedValue(3);
    Message.countDocuments.mockResolvedValue(2);
    Offer.countDocuments.mockResolvedValue(1);

    const res = await request(app).get('/stats/dashboard');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('success', true);
  });
});
