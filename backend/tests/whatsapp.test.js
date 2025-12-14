const request = require('supertest');
const express = require('express');

// Mock external whatsapp-web.js so whatsappConfig can instantiate Client/LocalAuth
jest.mock('whatsapp-web.js', () => {
  class ClientStub {
    constructor() {
      this.info = null;
      this.on = jest.fn();
      this.initialize = jest.fn().mockResolvedValue(undefined);
      this.logout = jest.fn().mockResolvedValue(undefined);
      this.destroy = jest.fn().mockResolvedValue(undefined);
      this.getState = jest.fn().mockReturnValue('UNKNOWN');
      this.sendMessage = jest.fn().mockResolvedValue(true);
    }
  }
  const LocalAuthStub = function () {};
  return {
    Client: ClientStub,
    LocalAuth: LocalAuthStub,
    MessageMedia: {
      fromUrl: jest.fn().mockResolvedValue({})
    }
  };
});

// Mock models and config
jest.mock('../models/Commande.model.js');
jest.mock('../models/Message.model.js');
jest.mock('../models/Client.model.js');
jest.mock('../models/Offer.model.js');
jest.mock('../config/whatsappConfig.js');

// Require controller (may be transpiled to have .default)
const _controller = require('../controllers/whatsapp.controller.js');
const _sendController = require('../controllers/send.controller.js');

const controller = _controller && _controller.default ? _controller.default : _controller;
const sendController = _sendController && _sendController.default ? _sendController.default : _sendController;

// Unpack exported handlers
const {
  getConnectionStatus,
  initConnection,
  logout,

  checkSession,
  getQRCode
} = controller;
const {
  sendMessage,
  sendOfferToAllClients,
  sendMessageToClient
} = sendController;


// Require mocked modules and unwrap .default if present
const _Commande = require('../models/Commande.model.js');
const _Message = require('../models/Message.model.js');
const _ClientModel = require('../models/Client.model.js');
const _OfferModel = require('../models/Offer.model.js');
const _whConfig = require('../config/whatsappConfig.js');

const Commande = _Commande && _Commande.default ? _Commande.default : _Commande;
const Message = _Message && _Message.default ? _Message.default : _Message;
const ClientModel = _ClientModel && _ClientModel.default ? _ClientModel.default : _ClientModel;
const OfferModel = _OfferModel && _OfferModel.default ? _OfferModel.default : _OfferModel;
const whConfig = _whConfig && _whConfig.default ? _whConfig.default : _whConfig;

// Ensure mocked methods exist
const ensureMock = (m) => {
  if (!m) return;
  if (!m.findById) m.findById = jest.fn();
  if (!m.find) m.find = jest.fn();
  if (!m.save) m.save = jest.fn();
  if (!m.countDocuments) m.countDocuments = jest.fn();
};

[Commande, Message, ClientModel, OfferModel].forEach(ensureMock);

// Prepare whatsapp config mock defaults
whConfig.client = whConfig.client || { sendMessage: jest.fn(), getState: jest.fn() };
whConfig.connectionState = whConfig.connectionState || { status: 'disconnected', qrCode: '', lastError: null, userInfo: null };
whConfig.initializeClient = whConfig.initializeClient || jest.fn();
whConfig.logoutClient = whConfig.logoutClient || jest.fn().mockResolvedValue(true);
whConfig.refreshConnectionState = whConfig.refreshConnectionState || jest.fn();

// Helper to create express app wired to controller routes
const createApp = () => {
  const app = express();
  app.use(express.json());
  app.get('/whatsapp/status', getConnectionStatus);
  app.post('/whatsapp/init', initConnection);
  app.post('/whatsapp/logout', logout);
  app.post('/whatsapp/send-message', sendMessage);
  app.post('/whatsapp/send-offer', sendOfferToAllClients);
  app.post('/whatsapp/send-to-clients', sendMessageToClient);
  app.get('/whatsapp/check-session', checkSession);
  app.get('/whatsapp/qr', getQRCode);
  return app;
};

describe('WhatsApp Controller', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // default connected false
    whConfig.connectionState.status = 'disconnected';
    whConfig.connectionState.qrCode = '';
  });

  test('getConnectionStatus returns connection info', async () => {
    whConfig.connectionState.status = 'connected';
    whConfig.connectionState.qrCode = 'QRDATA';

    const res = await request(createApp()).get('/whatsapp/status');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('status', 'connected');
    expect(res.body).toHaveProperty('qrCode', 'QRDATA');
  });

  test('initConnection when not connecting calls initializeClient', async () => {
    whConfig.connectionState.status = 'disconnected';
    const res = await request(createApp()).post('/whatsapp/init');
    expect(res.status).toBe(200);
    expect(whConfig.initializeClient).toHaveBeenCalled();
    expect(res.body).toHaveProperty('status');
  });

  test('logout returns success when logoutClient resolves true', async () => {
    whConfig.logoutClient.mockResolvedValue(true);
    const res = await request(createApp()).post('/whatsapp/logout');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('message', 'Successfully disconnected');
  });

  describe('sendMessage', () => {
    test('missing fields returns an error result', async () => {
      const res = await request(createApp()).post('/whatsapp/send-message').send({ number: '123' });
      expect(res.status).toBe(200);
      expect(res.body.results).toBeInstanceOf(Array);
      expect(res.body.results[0].success).toBe(false);
    });

    test('order not found produces error result', async () => {
      Commande.findById.mockResolvedValue(null);
      const payload = { number: '+12345678', message: 'hi', orderId: 'o1' };
      const res = await request(createApp()).post('/whatsapp/send-message').send(payload);
      expect(res.status).toBe(200);
      expect(res.body.results[0].success).toBe(false);
      expect(Commande.findById).toHaveBeenCalledWith('o1');
    });

    test('successful send marks commande and returns success', async () => {
      const fakeCommande = { statusMsg: false, save: jest.fn(), id: 'o1' };
      Commande.findById.mockResolvedValue(fakeCommande);
      whConfig.client.sendMessage.mockResolvedValue(true);

      const payload = { number: '+12345678', message: 'hello', orderId: 'o1' };
      const res = await request(createApp()).post('/whatsapp/send-message').send(payload);
      expect(res.status).toBe(200);
      expect(res.body.results[0].success).toBe(true);
      expect(fakeCommande.statusMsg).toBe(true);
      expect(fakeCommande.save).toHaveBeenCalled();
    });
  });

  describe('sendOfferToAllClients', () => {
    test('offer not found returns 404', async () => {
      OfferModel.findById.mockResolvedValue(null);
      const res = await request(createApp()).post('/whatsapp/send-offer').send({ offerId: 'x' });
      expect(res.status).toBe(404);
    });

    test('test mode sends to single client and returns sentCount', async () => {
      const offer = { image: null, video: null, text: 'sale', storeUrl: null, statusSend: false, save: jest.fn() };
      OfferModel.findById.mockResolvedValue(offer);
      ClientModel.find.mockResolvedValue([{ customerPhone: '+212600000000' }]);
      whConfig.client.sendMessage.mockResolvedValue(true);

      const res = await request(createApp()).post('/whatsapp/send-offer?test=true').send({ offerId: 'o1' });
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('sentCount');
      expect(res.body.sentCount).toBeGreaterThanOrEqual(0);
    });
  });

  describe('sendMessageToClient', () => {

    test('message not found returns 404', async () => {
      Message.findById.mockResolvedValue(null);
      const res = await request(createApp()).post('/whatsapp/send-to-clients').send({ messageId: 'm1' });
      expect(res.status).toBe(404);
    });

    test('successful send to clients updates message and returns summary', async () => {
      const messageDoc = { title: 'T', content: 'C', statusSend: false, save: jest.fn() };
      Message.findById.mockResolvedValue(messageDoc);
      ClientModel.find.mockResolvedValue([{ customerPhone: '+212600000001' }]);
      whConfig.client.sendMessage.mockResolvedValue(true);

      const res = await request(createApp()).post('/whatsapp/send-to-clients').send({ messageId: 'm1' });
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('success', true);
      expect(messageDoc.save).toHaveBeenCalled();
    });
  });

  test('checkSession returns auth state', async () => {
    whConfig.connectionState.status = 'connected';
    const res = await request(createApp()).get('/whatsapp/check-session');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('valid', true);
  });



  test('getQRCode returns qr when available', async () => {
    whConfig.connectionState.qrCode = 'QR123';
    const res = await request(createApp()).get('/whatsapp/qr');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('qr', 'QR123');
  });
});
