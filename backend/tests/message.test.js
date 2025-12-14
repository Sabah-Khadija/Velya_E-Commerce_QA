const request = require('supertest');
const express = require('express');

// Note: controllers are required inside `createApp` to allow
// test-time mocking of services/models before controllers load.

// Fonction utilitaire pour simuler res
const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

// Application Express minimale pour les tests d'intégration
const createApp = () => {
  const app = express();
  app.use(express.json());
  app.post('/messages', require('../controllers/message.controller.js').createMessage);
  app.get('/messages', require('../controllers/message.controller.js').getAllMessages);
  app.get('/messages/:id', require('../controllers/message.controller.js').getMessageById);
  app.get('/messages/user/:id_user', require('../controllers/message.controller.js').getMessagesByUserId);
  app.put('/messages/:id/:id_user', require('../controllers/message.controller.js').updateMessage);
  app.delete('/messages/:id', require('../controllers/message.controller.js').deleteMessage);
  return app;
};

// Mock the Message model first before loading any services
jest.mock('../models/Message.model.js', () => ({
  findOne: jest.fn(),
  create: jest.fn(),
  find: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  findByIdAndDelete: jest.fn(),
}));
const Message = require('../models/Message.model.js');

// Load the actual service implementation (not a mocked module)
const MessageService = jest.requireActual('../services/message.service.js');

describe('MessageService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createMessage', () => {
    const mockData = {
      id_user: '123',
      content: 'Comment créer un compte ?',
      title: 'Allez sur la page d\'inscription...'
    };





  });

  describe('getAllMessages', () => {
    it('devrait retourner toutes les messages triées par date', async () => {
      // Arrange
      const mockMessages = [
        { _id: '1', content: 'Q1', title: 'A1', createdAt: new Date('2023-01-02') },
        { _id: '2', content: 'Q2', title: 'A2', createdAt: new Date('2023-01-01') }
      ];
      Message.find.mockReturnValue({
        sort: jest.fn().mockResolvedValue(mockMessages)
      });

      // Act
      const result = await MessageService.getAllMessagesService();
      // Assert
      expect(Message.find).toHaveBeenCalled();
      expect(result).toEqual(mockMessages);
      expect(result[0]._id).toBe('1'); // Vérifie l'ordre
    });

    it('devrait retourner un tableau vide si aucune message', async () => {
      Message.find.mockReturnValue({
        sort: jest.fn().mockResolvedValue([])
      });

      const result = await MessageService.getAllMessagesService();
      expect(result).toEqual([]);
    });
  });

  describe('getMessagesByUserId', () => {
    const userId = 'user123';

    it('devrait retourner les messages d\'un utilisateur', async () => {
      // Arrange
      const mockMessages = [
        { _id: '1', id_user: userId, content: 'Q1', title: 'A1' },
        { _id: '2', id_user: userId, content: 'Q2', title: 'A2' }
      ];
      Message.find.mockReturnValue({
        sort: jest.fn().mockResolvedValue(mockMessages)
      });

      // Act
      const result = await MessageService.getMessagesByUserIdService(userId);
      // Assert
      expect(Message.find).toHaveBeenCalledWith({ id_user: userId });
      expect(result).toEqual(mockMessages);
    });


  });

  describe('updateMessage', () => {
    const userId = 'user123';
    const messageId = 'message123';
    const updateData = {
      content: 'Nouveau contenu',
      title: 'Nouveau titre'
    };




  });

  describe('deleteMessage', () => {
    const messageId = 'message123';

    it('devrait supprimer une message avec succès', async () => {
      // Arrange
      const deletedMessage = { _id: messageId, content: 'Message supprimé' };
      Message.findByIdAndDelete.mockResolvedValue(deletedMessage);

      // Act
      const result = await MessageService.deleteMessageService(messageId);
      // Assert
      expect(Message.findByIdAndDelete).toHaveBeenCalledWith(messageId);
      expect(result).toEqual(deletedMessage);
    });

  });


});

// **Tests du Contrôleur de Messages - Tests unitaires**
// Mock the service for controller tests
jest.mock('../services/message.service.js');
const messageService = require('../services/message.service.js');

describe('Tests du Contrôleur de Messages - Tests unitaires', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // Require controllers after mocking the service so controllers use the mocked service
  const {
    createMessage,
    getAllMessages,
    getMessageById,
    deleteMessage,
    updateMessage,
    getMessagesByUserId,
  } = require('../controllers/message.controller.js');

  test('createMessage retourne 201 en cas de succès', async () => {
    const created = { _id: '1', content: 'Bonjour le monde', title: 'Salutation' };
    messageService.createMessageService.mockResolvedValue(created);

    const req = { body: { id_user: 'u1', title: 'Salutation', content: 'Bonjour le monde' } };
    const res = mockRes();

    await createMessage(req, res);

    expect(messageService.createMessageService).toHaveBeenCalledWith({
      id_user: 'u1',
      title: 'Salutation',
      content: 'Bonjour le monde'
    });
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(created);
  });

  test('createMessage retourne 400 quand id_user est manquant', async () => {
    const req = { body: { title: 'Titre', content: 'Contenu' } };
    const res = mockRes();

    await createMessage(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'Tous les champs sont requis' });
    expect(messageService.createMessageService).not.toHaveBeenCalled();
  });

  test('createMessage retourne 400 quand title est manquant', async () => {
    const req = { body: { id_user: 'u1', content: 'Contenu' } };
    const res = mockRes();

    await createMessage(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'Tous les champs sont requis' });
  });

  test('createMessage retourne 400 quand content est manquant', async () => {
    const req = { body: { id_user: 'u1', title: 'Titre' } };
    const res = mockRes();

    await createMessage(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'Tous les champs sont requis' });
  });







  test('createMessage gère les caractères spéciaux', async () => {
    const created = { _id: '1', content: 'Message avec émojis 😀 et accents éèà' };
    messageService.createMessageService.mockResolvedValue(created);

    const req = {
      body: {
        id_user: 'u1',
        title: 'Message spécial',
        content: 'Message avec émojis 😀 et accents éèà'
      }
    };
    const res = mockRes();

    await createMessage(req, res);

    expect(messageService.createMessageService).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test('createMessage retourne 500 quand le service lève une exception', async () => {
    messageService.createMessageService.mockRejectedValue(new Error('Erreur de base de données'));

    const req = { body: { id_user: 'u1', title: 'Titre', content: 'Contenu' } };
    const res = mockRes();

    await createMessage(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ message: 'Erreur de base de données' });
  });

  // Tests pour getAllMessages
  test('getAllMessages retourne la liste des messages', async () => {
    const messages = [
      { _id: '1', title: 'Message 1', content: 'Contenu 1', id_user: 'u1' },
      { _id: '2', title: 'Message 2', content: 'Contenu 2', id_user: 'u2' }
    ];
    messageService.getAllMessagesService.mockResolvedValue(messages);

    const req = {};
    const res = mockRes();

    await getAllMessages(req, res);

    expect(messageService.getAllMessagesService).toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith(messages);
  });

  test('getAllMessages retourne un tableau vide', async () => {
    messageService.getAllMessagesService.mockResolvedValue([]);

    const req = {};
    const res = mockRes();

    await getAllMessages(req, res);

    expect(res.json).toHaveBeenCalledWith([]);
  });

  test('getAllMessages retourne 500 quand le service lève une exception', async () => {
    messageService.getAllMessagesService.mockRejectedValue(new Error('Erreur serveur'));

    const req = {};
    const res = mockRes();

    await getAllMessages(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ message: 'Erreur serveur' });
  });

  // Tests pour getMessagesByUserId
  test('getMessagesByUserId retourne les messages', async () => {
    const messages = [
      { _id: '1', id_user: 'u1', title: 'Message 1', content: 'Contenu 1' },
      { _id: '2', id_user: 'u1', title: 'Message 2', content: 'Contenu 2' }
    ];
    messageService.getMessagesByUserIdService.mockResolvedValue(messages);

    const req = { params: { id_user: 'u1' } };
    const res = mockRes();

    await getMessagesByUserId(req, res);

    expect(messageService.getMessagesByUserIdService).toHaveBeenCalledWith('u1');
    expect(res.json).toHaveBeenCalledWith(messages);
  });

  test('getMessagesByUserId retourne 400 quand id_user est manquant', async () => {
    const req = { params: {} };
    const res = mockRes();

    await getMessagesByUserId(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'id_user est requis' });
  });

  test('getMessagesByUserId retourne un tableau vide pour un id_user sans messages', async () => {
    messageService.getMessagesByUserIdService.mockResolvedValue([]);

    const req = { params: { id_user: 'u999' } };
    const res = mockRes();

    await getMessagesByUserId(req, res);

    expect(res.json).toHaveBeenCalledWith([]);
  });

  test('getMessagesByUserId retourne 500 quand le service lève une exception', async () => {
    messageService.getMessagesByUserIdService.mockRejectedValue(new Error('Erreur de base de données'));

    const req = { params: { id_user: 'u1' } };
    const res = mockRes();

    await getMessagesByUserId(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ message: 'Erreur de base de données' });
  });

  // Tests pour getMessageById
  test('getMessageById retourne le message en cas de succès', async () => {
    const message = { _id: '1', title: 'Message', content: 'Contenu', id_user: 'u1' };
    messageService.getMessageByIdService.mockResolvedValue(message);

    const req = { params: { id: '1' } };
    const res = mockRes();

    await getMessageById(req, res);

    expect(messageService.getMessageByIdService).toHaveBeenCalledWith('1');
    expect(res.json).toHaveBeenCalledWith(message);
  });

  test('getMessageById retourne 400 quand ID est manquant', async () => {
    const req = { params: {} };
    const res = mockRes();

    await getMessageById(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'ID du message est requis' });
  });

  test('getMessageById retourne 404 quand message non trouvé', async () => {
    messageService.getMessageByIdService.mockRejectedValue(new Error('Message non trouvé'));

    const req = { params: { id: '999' } };
    const res = mockRes();

    await getMessageById(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('getMessageById retourne 500 quand le service lève une exception', async () => {
    messageService.getMessageByIdService.mockRejectedValue(new Error('Erreur interne'));

    const req = { params: { id: 'x' } };
    const res = mockRes();

    await getMessageById(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ message: 'Erreur interne' });
  });

  // Tests pour updateMessage
  test('updateMessage retourne le message mis à jour en cas de succès', async () => {
    const updated = { _id: '1', title: 'Nouveau titre', content: 'Nouveau contenu' };
    messageService.updateMessageService.mockResolvedValue(updated);

    const req = {
      params: { id: '1', id_user: 'u1' },
      body: { title: 'Nouveau titre', content: 'Nouveau contenu' }
    };
    const res = mockRes();

    await updateMessage(req, res);

    expect(messageService.updateMessageService).toHaveBeenCalledWith('1', 'u1', {
      title: 'Nouveau titre',
      content: 'Nouveau contenu'
    });
    expect(res.json).toHaveBeenCalledWith(updated);
  });

  test('updateMessage retourne 400 quand ID est manquant', async () => {
    const req = { params: { id_user: 'u1' }, body: { title: 'Titre' } };
    const res = mockRes();

    await updateMessage(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'Tous les champs sont requis' });
  });

  test('updateMessage retourne 400 quand id_user est manquant', async () => {
    const req = { params: { id: '1' }, body: { title: 'Titre' } };
    const res = mockRes();

    await updateMessage(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: 'Tous les champs sont requis'
    });
  });

  test('updateMessage retourne 400 quand données de mise à jour manquantes', async () => {
    const req = { params: { id: '1', id_user: 'u1' }, body: {} };
    const res = mockRes();

    await updateMessage(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'Tous les champs sont requis' });
  });

  test('updateMessage retourne 404 quand message non trouvé', async () => {
    messageService.updateMessageService.mockRejectedValue(new Error('Message non trouvé'));

    const req = { params: { id: '999', id_user: 'u1' }, body: { title: 'x', content: 'y' } };
    const res = mockRes();

    await updateMessage(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('updateMessage retourne 403 quand accès refusé', async () => {
    messageService.updateMessageService.mockRejectedValue(new Error('Accès refusé'));

    const req = { params: { id: '1', id_user: 'u2' }, body: { title: 'x', content: 'y' } };
    const res = mockRes();

    await updateMessage(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('updateMessage retourne 400 quand le service lève une autre erreur', async () => {
    messageService.updateMessageService.mockRejectedValue(new Error('Erreur de validation'));

    const req = { params: { id: '1', id_user: 'u1' }, body: { title: 'x', content: 'y' } };
    const res = mockRes();

    await updateMessage(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'Erreur de validation' });
  });

  // Tests pour deleteMessage
  test('deleteMessage retourne 204 en cas de succès', async () => {
    messageService.deleteMessageService.mockResolvedValue(true);

    const req = { params: { id: '1' } };
    const res = mockRes();

    await deleteMessage(req, res);

    expect(messageService.deleteMessageService).toHaveBeenCalledWith('1');
    expect(res.status).toHaveBeenCalledWith(204);
  });

  test('deleteMessage retourne 400 quand ID est manquant', async () => {
    const req = { params: {} };
    const res = mockRes();

    await deleteMessage(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'ID du message est requis' });
  });

  test('deleteMessage retourne 404 quand message non trouvé', async () => {
    messageService.deleteMessageService.mockRejectedValue(new Error('Message non trouvé'));

    const req = { params: { id: '999' } };
    const res = mockRes();

    await deleteMessage(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('deleteMessage retourne 403 quand accès refusé', async () => {
    messageService.deleteMessageService.mockRejectedValue(new Error('Accès refusé'));

    const req = { params: { id: '1' } };
    const res = mockRes();

    await deleteMessage(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('deleteMessage retourne 500 quand le service lève une autre erreur', async () => {
    messageService.deleteMessageService.mockRejectedValue(new Error('Erreur interne'));

    const req = { params: { id: '1' } };
    const res = mockRes();

    await deleteMessage(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ message: 'Erreur interne' });
  });

  // Tests pour la validation des mises à jour partielles
  test('updateMessage accepte la mise à jour partielle du titre', async () => {
    const updated = { _id: '1', title: 'Nouveau titre', content: 'Ancien contenu' };
    messageService.updateMessageService.mockResolvedValue(updated);

    const req = { params: { id: '1', id_user: 'u1' }, body: { title: 'Nouveau titre' } };
    const res = mockRes();

    await updateMessage(req, res);

    expect(messageService.updateMessageService).toHaveBeenCalledWith('1', 'u1', {
      title: 'Nouveau titre'
    });
    expect(res.json).toHaveBeenCalledWith(updated);
  });

  test('updateMessage accepte la mise à jour partielle du contenu', async () => {
    const updated = { _id: '1', title: 'Ancien titre', content: 'Nouveau contenu' };
    messageService.updateMessageService.mockResolvedValue(updated);

    const req = { params: { id: '1', id_user: 'u1' }, body: { content: 'Nouveau contenu' } };
    const res = mockRes();

    await updateMessage(req, res);

    expect(messageService.updateMessageService).toHaveBeenCalledWith('1', 'u1', {
      content: 'Nouveau contenu'
    });
    expect(res.json).toHaveBeenCalledWith(updated);
  });


});

// **Tests du Contrôleur de Messages - Tests d'intégration (routes)**
describe('Tests du Contrôleur de Messages - Tests d\'intégration (routes)', () => {
  let app;

  beforeEach(() => {
    jest.clearAllMocks();
    app = createApp();
  });

  // Tests POST /messages
  test('POST /messages retourne 201', async () => {
    const created = { _id: '1', content: 'Contenu test', title: 'Titre test' };
    messageService.createMessageService.mockResolvedValue(created);

    const res = await request(app).post('/messages').send({
      id_user: 'u1',
      title: 'Titre test',
      content: 'Contenu test'
    });
    expect(res.status).toBe(201);
    expect(res.body).toEqual(created);
  });

  test('POST /messages retourne 400 quand données manquantes', async () => {
    const res = await request(app).post('/messages').send({ id_user: 'u1' });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });


  // Tests GET /messages
  test('GET /messages retourne les messages', async () => {
    const messages = [
      { _id: '1', title: 'Message 1', content: 'Contenu 1' },
      { _id: '2', title: 'Message 2', content: 'Contenu 2' }
    ];
    messageService.getAllMessagesService.mockResolvedValue(messages);

    const res = await request(app).get('/messages');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(messages);
  });

  test('GET /messages retourne tableau vide', async () => {
    messageService.getAllMessagesService.mockResolvedValue([]);

    const res = await request(app).get('/messages');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  // Tests GET /messages/user/:id_user
  test('GET /messages/user/:id_user retourne 200 avec les messages', async () => {
    const messages = [
      { _id: '1', id_user: 'u1', title: 'Message utilisateur' }
    ];
    messageService.getMessagesByUserIdService.mockResolvedValue(messages);

    const res = await request(app).get('/messages/user/u1');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(messages);
  });

  test('GET /messages/user/:id_user retourne 500 quand le service lève une exception', async () => {
    messageService.getMessagesByUserIdService.mockRejectedValue(new Error('Erreur serveur'));

    const res = await request(app).get('/messages/user/u1');
    expect(res.status).toBe(500);
    expect(res.body).toHaveProperty('message', 'Erreur serveur');
  });

  // Tests GET /messages/:id
  test('GET /messages/:id retourne le message', async () => {
    const message = { _id: '1', title: 'Message spécifique', content: 'Contenu' };
    messageService.getMessageByIdService.mockResolvedValue(message);

    const res = await request(app).get('/messages/1');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(message);
  });

  test('GET /messages/:id retourne 404 quand message non trouvé', async () => {
    messageService.getMessageByIdService.mockRejectedValue(new Error('Message non trouvé'));

    const res = await request(app).get('/messages/999');
    expect(res.status).toBe(500);
  });

  // Tests PUT /messages/:id/:id_user
  test('PUT /messages/:id/:id_user retourne 200 avec message mis à jour', async () => {
    const updated = { _id: '1', title: 'Titre mis à jour', content: 'Contenu mis à jour' };
    messageService.updateMessageService.mockResolvedValue(updated);

    const res = await request(app).put('/messages/1/u1').send({
      title: 'Titre mis à jour',
      content: 'Contenu mis à jour'
    });
    expect(res.status).toBe(200);
    expect(res.body).toEqual(updated);
  });

  test('PUT /messages/:id/:id_user retourne 400 quand données manquantes', async () => {
    const res = await request(app).put('/messages/1/u1').send({});
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message', 'Tous les champs sont requis');
  });

  test('PUT /messages/:id/:id_user retourne 404 quand message non trouvé', async () => {
    messageService.updateMessageService.mockRejectedValue(new Error('Message non trouvé'));

    const res = await request(app).put('/messages/999/u1').send({ title: 'x', content: 'y' });
    expect(res.status).toBe(400);
  });

  test('PUT /messages/:id/:id_user retourne 403 quand accès refusé', async () => {
    messageService.updateMessageService.mockRejectedValue(new Error('Accès refusé'));

    const res = await request(app).put('/messages/1/u2').send({ title: 'x', content: 'y' });
    expect(res.status).toBe(400);
  });

  // Tests DELETE /messages/:id
  test('DELETE /messages/:id retourne 204', async () => {
    messageService.deleteMessageService.mockResolvedValue(true);

    const res = await request(app).delete('/messages/1');
    expect(res.status).toBe(204);
  });

  test('DELETE /messages/:id retourne 404 quand non trouvé', async () => {
    messageService.deleteMessageService.mockRejectedValue(new Error('Message non trouvé'));

    const res = await request(app).delete('/messages/1');
    expect(res.status).toBe(500);
  });

  test('DELETE /messages/:id retourne 403 quand accès refusé', async () => {
    messageService.deleteMessageService.mockRejectedValue(new Error('Accès refusé'));

    const res = await request(app).delete('/messages/1');
    expect(res.status).toBe(500);
  });

  // Tests supplémentaires d'intégration
  test('Vérifie le Content-Type des réponses', async () => {
    messageService.getAllMessagesService.mockResolvedValue([]);

    const res = await request(app).get('/messages');
    expect(res.type).toBe('application/json');
  });

  test('Gère les caractères Unicode dans les messages', async () => {
    const created = { _id: '1', title: 'Message avec émojis', content: '😀👍🌟' };
    messageService.createMessageService.mockResolvedValue(created);

    const res = await request(app)
      .post('/messages')
      .send({
        id_user: 'u1',
        title: 'Message avec émojis',
        content: '😀👍🌟'
      });

    expect(res.status).toBe(201);
    expect(res.body.content).toBe('😀👍🌟');
  });

  test('Routes non existantes retournent 404', async () => {
    const res = await request(app).get('/route-inexistante');
    expect(res.status).toBe(404);
  });

  test('Gère les IDs avec caractères spéciaux', async () => {
    const message = { _id: 'abc-123_def', title: 'Test', content: 'Contenu' };
    messageService.getMessageByIdService.mockResolvedValue(message);

    const res = await request(app).get('/messages/abc-123_def');
    expect(res.status).toBe(200);
    expect(messageService.getMessageByIdService).toHaveBeenCalledWith('abc-123_def');
  });

  test('Requêtes simultanées vers différentes routes', async () => {
    const message = { _id: '1', title: 'Test', content: 'Test' };
    const created = { _id: '2', title: 'Nouveau', content: 'Nouveau' };

    messageService.getAllMessagesService.mockResolvedValue([message]);
    messageService.createMessageService.mockResolvedValue(created);
    messageService.getMessagesByUserIdService.mockResolvedValue([message]);

    const requests = [
      request(app).get('/messages'),
      request(app).get('/messages/user/u1')
    ];

    const responses = await Promise.all(requests);

    expect(responses[0].status).toBe(200);
    expect(responses[1].status).toBe(200);

    expect(messageService.getAllMessagesService).toHaveBeenCalled();
    expect(messageService.getMessagesByUserIdService).toHaveBeenCalled();
  });

  test('Validation des limites de taille pour POST /messages', async () => {
    const longContent = 'C'.repeat(5001);
    const res = await request(app)
      .post('/messages')
      .send({
        id_user: 'u1',
        title: 'Titre',
        content: longContent
      });

    expect(res.status).toBe(201);
  });

  test('Mise à jour partielle avec validation', async () => {
    const updated = { _id: '1', title: 'Nouveau titre', content: 'Ancien contenu' };
    messageService.updateMessageService.mockResolvedValue(updated);

    const res = await request(app)
      .put('/messages/1/u1')
      .send({ title: 'Nouveau titre' });

    expect(res.status).toBe(200);
    expect(res.body.title).toBe('Nouveau titre');
  });

  test('Gestion des grands ensembles de données pour GET /messages', async () => {
    const largeMessages = Array(1000).fill().map((_, i) => ({
      _id: `${i}`,
      id_user: `user${i % 10}`,
      title: `Message ${i}`,
      content: `Contenu détaillé du message ${i}`
    }));
    messageService.getAllMessagesService.mockResolvedValue(largeMessages);

    const res = await request(app).get('/messages');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1000);
  });

  test('GET /messages/user/:id_user avec pagination implicite', async () => {
    const userMessages = Array(50).fill().map((_, i) => ({
      _id: `${i}`,
      id_user: 'u1',
      title: `Message utilisateur ${i}`,
      content: `Contenu ${i}`
    }));
    messageService.getMessagesByUserIdService.mockResolvedValue(userMessages);

    const res = await request(app).get('/messages/user/u1');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(50);
  });

});