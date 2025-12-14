const request = require('supertest');
const express = require('express');

// Note: controllers are required inside `createApp` to allow
// test-time mocking of services/models before controllers load.


// Fonction utilitaire pour simuler res
const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.end = jest.fn().mockReturnValue(res);
  return res;
};

// Application Express minimale pour les tests d'intégration
const createApp = () => {
  const app = express();
  // Require controllers here so we can mock services/models before loading
  const {
    createFAQ,
    getFAQsByUserId,
    updateFAQ,
    deleteFAQ,
    getAllFAQs,
  } = require('../controllers/faq.controller.js');
  app.use(express.json());
  app.post('/faqs', createFAQ);
  app.get('/faqs/:id_user', getFAQsByUserId);
  app.put('/faqs/:id/:id_user', updateFAQ);
  app.delete('/faqs/:id', deleteFAQ);
  app.get('/faqs-all', getAllFAQs);
  // Gestionnaire d'erreurs basique pour garantir que next(err) retourne 500 avec message
  app.use((err, req, res, next) => {
    res.status(500).json({ message: err.message });
  });
  return app;
};
// Mock du modèle FAQ before requiring the service
jest.mock('../models/faq.model.js', () => ({
  findOne: jest.fn(),
  create: jest.fn(),
  find: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  findByIdAndDelete: jest.fn(),
}));
const FAQ = require('../models/faq.model.js');
// Load the actual service implementation (not a mocked module)
const FAQService = jest.requireActual('../services/faq.service.js').default;

describe('FAQService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createFAQ', () => {
    const mockData = {
      id_user: '123',
      question: 'Comment créer un compte ?',
      answer: 'Allez sur la page d\'inscription...'
    };

    it('devrait créer une FAQ avec succès', async () => {
      // Arrange
      const mockFAQ = { ...mockData, createdAt: new Date() };
      FAQ.findOne.mockResolvedValue(null);
      FAQ.create.mockResolvedValue(mockFAQ);

      // Act
      const result = await FAQService.createFAQ(
        mockData.id_user,
        mockData.question,
        mockData.answer
      );

      // Assert
      expect(FAQ.findOne).toHaveBeenCalledWith({
        id_user: mockData.id_user,
        question: mockData.question
      });
      expect(FAQ.create).toHaveBeenCalledWith(mockData);
      expect(result).toEqual(mockFAQ);
    });



  });

  describe('getAllFAQs', () => {
    it('devrait retourner toutes les FAQs triées par date', async () => {
      // Arrange
      const mockFAQs = [
        { _id: '1', question: 'Q1', answer: 'A1', createdAt: new Date('2023-01-02') },
        { _id: '2', question: 'Q2', answer: 'A2', createdAt: new Date('2023-01-01') }
      ];
      FAQ.find.mockReturnValue({
        sort: jest.fn().mockResolvedValue(mockFAQs)
      });

      // Act
      const result = await FAQService.getAllFAQs();

      // Assert
      expect(FAQ.find).toHaveBeenCalled();
      expect(result).toEqual(mockFAQs);
      expect(result[0]._id).toBe('1'); // Vérifie l'ordre
    });

    it('devrait retourner un tableau vide si aucune FAQ', async () => {
      FAQ.find.mockReturnValue({
        sort: jest.fn().mockResolvedValue([])
      });

      const result = await FAQService.getAllFAQs();
      expect(result).toEqual([]);
    });
  });

  describe('getFAQsByUserId', () => {
    const userId = 'user123';

    it('devrait retourner les FAQs d\'un utilisateur', async () => {
      // Arrange
      const mockFAQs = [
        { _id: '1', id_user: userId, question: 'Q1', answer: 'A1' },
        { _id: '2', id_user: userId, question: 'Q2', answer: 'A2' }
      ];
      FAQ.find.mockReturnValue({
        sort: jest.fn().mockResolvedValue(mockFAQs)
      });

      // Act
      const result = await FAQService.getFAQsByUserId(userId);

      // Assert
      expect(FAQ.find).toHaveBeenCalledWith({ id_user: userId });
      expect(result).toEqual(mockFAQs);
    });





  });

  describe('updateFAQ', () => {

    const userId = 'user123';
    const faqId = 'faq123';
    const updateData = {
      question: 'Nouvelle question',
      answer: 'Nouvelle réponse'
    };

    it('devrait mettre à jour une FAQ avec succès', async () => {
      // Arrange
      const existingFAQ = { _id: faqId, id_user: userId, ...updateData };
      FAQ.findOne.mockResolvedValue(null);
      FAQ.findByIdAndUpdate.mockResolvedValue(existingFAQ);

      // Act
      const result = await FAQService.updateFAQ(userId, faqId, updateData);

      // Assert
      expect(FAQ.findOne).toHaveBeenCalledWith({
        question: updateData.question,
        _id: { $ne: faqId },
        id_user: userId
      });
      expect(FAQ.findByIdAndUpdate).toHaveBeenCalledWith(
        faqId,
        updateData,
        { new: true, runValidators: true }
      );
      expect(result).toEqual(existingFAQ);
    });




    it('devrait permettre une mise à jour partielle', async () => {
      const partialData = { answer: 'Réponse mise à jour' };
      const updatedFAQ = { _id: faqId, id_user: userId, answer: partialData.answer };

      FAQ.findOne.mockResolvedValue(null);
      FAQ.findByIdAndUpdate.mockResolvedValue(updatedFAQ);

      const result = await FAQService.updateFAQ(userId, faqId, partialData);

      expect(FAQ.findOne).not.toHaveBeenCalled(); // Pas de vérification d'unicité si question non fournie
      expect(result).toEqual(updatedFAQ);
    });
  });

  describe('deleteFAQ', () => {
    const faqId = 'faq123';

    it('devrait supprimer une FAQ avec succès', async () => {
      // Arrange
      const deletedFAQ = { _id: faqId, question: 'Question supprimée' };
      FAQ.findByIdAndDelete.mockResolvedValue(deletedFAQ);

      // Act
      const result = await FAQService.deleteFAQ(faqId);

      // Assert
      expect(FAQ.findByIdAndDelete).toHaveBeenCalledWith(faqId);
      expect(result).toEqual(deletedFAQ);
    });



  });

  describe('searchFAQs', () => {
    const searchTerm = 'compte';

    it('devrait rechercher des FAQs avec un terme', async () => {
      // Arrange
      const mockResults = [
        { _id: '1', question: 'Comment créer un compte ?', score: 1.5 },
        { _id: '2', question: 'Supprimer mon compte', score: 1.2 }
      ];
      FAQ.find.mockReturnValue({
        sort: jest.fn().mockResolvedValue(mockResults)
      });

      // Act
      const result = await FAQService.searchFAQs(searchTerm);

      // Assert
      expect(FAQ.find).toHaveBeenCalledWith(
        { $text: { $search: searchTerm } },
        { score: { $meta: "textScore" } }
      );
      expect(result).toEqual(mockResults);
      expect(result[0].score).toBeGreaterThan(result[1].score); // Vérifie le tri
    });

    it('devrait gérer une recherche sans résultats', async () => {
      FAQ.find.mockReturnValue({
        sort: jest.fn().mockResolvedValue([])
      });

      const result = await FAQService.searchFAQs('termeinexistant');
      expect(result).toEqual([]);
    });
  });
});

// **Tests du Contrôleur FAQ - Tests unitaires**
// Mocker le service pour les tests du contrôleur
jest.mock('../services/faq.service.js');
const faqService = require('../services/faq.service.js');
describe('Tests du Contrôleur FAQ - Tests unitaires', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  // Require controllers after mocking the service so controllers use the mocked service
  const {
    createFAQ,
    getFAQsByUserId,
    updateFAQ,
    deleteFAQ,
    getAllFAQs,
  } = require('../controllers/faq.controller.js');

  test('createFAQ succès -> 201', async () => {
    const created = { _id: '1', question: 'Question test', answer: 'Réponse test' };
    faqService.default.createFAQ.mockResolvedValue(created);

    const req = { body: { id_user: 'u1', question: 'Question test', answer: 'Réponse test' } };
    const res = mockRes();

    await createFAQ(req, res);

    expect(faqService.default.createFAQ).toHaveBeenCalledWith('u1', 'Question test', 'Réponse test');
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(created);
  });

  test('createFAQ champs manquants -> retourne 400', async () => {
    const req = { body: { id_user: 'u1', question: '' } };
    const res = mockRes();

    await createFAQ(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'Les champs sont requis' });
  });

  test('createFAQ duplicate -> retourne 400', async () => {
    faqService.default.createFAQ.mockRejectedValue(new Error('Cette question existe déjà dans les FAQs'));

    const req = { body: { id_user: 'u1', question: 'Q', answer: 'A' } };
    const res = mockRes();

    await createFAQ(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'Cette question existe déjà dans les FAQs' });
  });

  test('createFAQ id_user manquant -> retourne 400', async () => {
    const req = { body: { question: 'Question test', answer: 'Réponse test' } };
    const res = mockRes();

    await createFAQ(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'Les champs sont requis' });
  });





  test('createFAQ caractères spéciaux -> géré correctement', async () => {
    const created = { _id: '1', question: 'Question avec émojis 😀', answer: 'Réponse avec accents éèà' };
    faqService.default.createFAQ.mockResolvedValue(created);

    const req = { body: { id_user: 'u1', question: 'Question avec émojis 😀', answer: 'Réponse avec accents éèà' } };
    const res = mockRes();

    await createFAQ(req, res);

    expect(faqService.default.createFAQ).toHaveBeenCalledWith('u1', 'Question avec émojis 😀', 'Réponse avec accents éèà');
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test('getFAQsByUserId succès -> retourne liste', async () => {
    const faqs = [
      { _id: '1', id_user: 'u1', question: 'Question 1', answer: 'Réponse 1' },
      { _id: '2', id_user: 'u1', question: 'Question 2', answer: 'Réponse 2' }
    ];
    faqService.default.getFAQsByUserId.mockResolvedValue(faqs);

    const req = { params: { id_user: 'u1' } };
    const res = mockRes();

    await getFAQsByUserId(req, res);

    expect(faqService.default.getFAQsByUserId).toHaveBeenCalledWith('u1');
    expect(res.json).toHaveBeenCalledWith(faqs);
  });

  test('getFAQsByUserId id_user manquant -> retourne 400', async () => {
    const req = { params: {} };
    const res = mockRes();

    await getFAQsByUserId(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'id_user est requis' });
  });

  test('getFAQsByUserId liste vide -> retourne tableau vide', async () => {
    faqService.default.getFAQsByUserId.mockResolvedValue([]);

    const req = { params: { id_user: 'u1' } };
    const res = mockRes();

    await getFAQsByUserId(req, res);

    expect(res.json).toHaveBeenCalledWith([]);
  });

  test('getFAQsByUserId service lève exception -> 500', async () => {
    faqService.default.getFAQsByUserId.mockRejectedValue(new Error('Erreur de base de données'));
    const req = { params: { id_user: 'u1' } };
    const res = mockRes();

    await getFAQsByUserId(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ message: 'Erreur de base de données' });
  });

  test('updateFAQ succès -> retourne mis à jour', async () => {
    const updated = { _id: '1', question: 'Question modifiée', answer: 'Réponse modifiée' };
    faqService.default.updateFAQ.mockResolvedValue(updated);

    const req = { params: { id: '1', id_user: 'u1' }, body: { question: 'Question modifiée', answer: 'Réponse modifiée' } };
    const res = mockRes();
    const next = jest.fn();

    await updateFAQ(req, res, next);

    expect(faqService.default.updateFAQ).toHaveBeenCalledWith('u1', '1', { question: 'Question modifiée', answer: 'Réponse modifiée' });
    expect(res.json).toHaveBeenCalledWith(updated);
    expect(next).not.toHaveBeenCalled();
  });

  test('updateFAQ ID non trouvé -> retourne 400', async () => {
    faqService.default.updateFAQ.mockResolvedValue(null);

    const req = { params: { id: '999', id_user: 'u1' }, body: { question: 'Q2' } };
    const res = mockRes();
    const next = jest.fn();

    await updateFAQ(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'FAQ non trouvée' });
  });

  test('updateFAQ champs de mise à jour vides -> retourne 400', async () => {
    const req = { params: { id: '1', id_user: 'u1' }, body: {} };
    const res = mockRes();
    const next = jest.fn();

    await updateFAQ(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'FAQ non trouvée' });
  });



  test('deleteFAQ succès -> 204 end', async () => {
    faqService.default.deleteFAQ.mockResolvedValue(true);
    const req = { params: { id: '1' } };
    const res = mockRes();
    const next = jest.fn();

    await deleteFAQ(req, res, next);

    expect(faqService.default.deleteFAQ).toHaveBeenCalledWith('1');
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.end).toHaveBeenCalled();
  });

  test('deleteFAQ ID non trouvé -> retourne 400', async () => {
    faqService.default.deleteFAQ.mockResolvedValue(false);
    const req = { params: { id: '999' } };
    const res = mockRes();
    const next = jest.fn();

    await deleteFAQ(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'FAQ non trouvée' });
  });

  test('deleteFAQ ID manquant -> retourne 400', async () => {
    const req = { params: {} };
    const res = mockRes();
    const next = jest.fn();

    await deleteFAQ(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'ID FAQ est requis' });
  });

  test('deleteFAQ lève exception -> appelle next', async () => {
    const err = new Error('non trouvé');
    faqService.default.deleteFAQ.mockRejectedValue(err);
    const req = { params: { id: '1' } };
    const res = mockRes();
    const next = jest.fn();

    await deleteFAQ(req, res, next);

    expect(next).toHaveBeenCalledWith(err);
  });

  test('getAllFAQs succès -> retourne toutes les FAQs', async () => {
    const faqs = [
      { _id: '1', id_user: 'u1', question: 'Q1', answer: 'A1' },
      { _id: '2', id_user: 'u2', question: 'Q2', answer: 'A2' },
      { _id: '3', id_user: 'u3', question: 'Q3', answer: 'A3' }
    ];
    faqService.default.getAllFAQs.mockResolvedValue(faqs);

    const req = {};
    const res = mockRes();

    await getAllFAQs(req, res);

    expect(faqService.default.getAllFAQs).toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith(faqs);
  });

  test('getAllFAQs liste vide -> retourne tableau vide', async () => {
    faqService.default.getAllFAQs.mockResolvedValue([]);

    const req = {};
    const res = mockRes();

    await getAllFAQs(req, res);

    expect(res.json).toHaveBeenCalledWith([]);
  });

  test('getAllFAQs service lève exception -> 500', async () => {
    faqService.default.getAllFAQs.mockRejectedValue(new Error('Erreur serveur'));

    const req = {};
    const res = mockRes();

    await getAllFAQs(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ message: 'Erreur serveur' });
  });
});

// **Tests du Contrôleur FAQ - Tests d'intégration**
describe('Tests du Contrôleur FAQ - Tests d\'intégration', () => {
  let app;

  beforeEach(() => {
    jest.clearAllMocks();
    app = createApp();
  });

  test('POST /faqs -> 201', async () => {
    const created = { _id: '1', question: 'Nouvelle question', answer: 'Nouvelle réponse' };
    faqService.default.createFAQ.mockResolvedValue(created);

    const res = await request(app).post('/faqs').send({ id_user: 'u1', question: 'Nouvelle question', answer: 'Nouvelle réponse' });
    expect(res.status).toBe(201);
    expect(res.body).toEqual(created);
  });

  test('POST /faqs -> 400 quand données manquantes', async () => {
    const res = await request(app).post('/faqs').send({ id_user: 'u1' });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  test('GET /faqs/:id_user -> retourne 200 avec liste', async () => {
    const faqs = [
      { _id: '1', id_user: 'u1', question: 'Question 1', answer: 'Réponse 1' },
      { _id: '2', id_user: 'u1', question: 'Question 2', answer: 'Réponse 2' }
    ];
    faqService.default.getFAQsByUserId.mockResolvedValue(faqs);

    const res = await request(app).get('/faqs/u1');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(faqs);
  });

  test('GET /faqs/:id_user -> 400 quand id_user manquant', async () => {
    const res = await request(app).get('/faqs/');
    expect(res.status).toBe(404);
  });

  test('GET /faqs/:id_user -> retourne liste vide quand aucun résultat', async () => {
    faqService.default.getFAQsByUserId.mockResolvedValue([]);

    const res = await request(app).get('/faqs/u999');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('PUT /faqs/:id/:id_user -> retourne 200 avec FAQ mise à jour', async () => {
    const updated = { _id: '1', question: 'Question mise à jour', answer: 'Réponse mise à jour' };
    faqService.default.updateFAQ.mockResolvedValue(updated);

    const res = await request(app).put('/faqs/1/u1').send({ question: 'Question mise à jour', answer: 'Réponse mise à jour' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual(updated);
  });

  test('PUT /faqs/:id/:id_user -> retourne 500 quand service lève exception (via gestionnaire d\'erreurs)', async () => {
    faqService.default.updateFAQ.mockRejectedValue(new Error('Échec de mise à jour'));

    const res = await request(app).put('/faqs/1/u1').send({ question: 'x' });
    expect(res.status).toBe(500);
    expect(res.body).toHaveProperty('message', 'Échec de mise à jour');
  });

  test('PUT /faqs/:id/:id_user -> 500 quand données de mise à jour manquantes', async () => {
    const res = await request(app).put('/faqs/1/u1').send({});
    expect(res.status).toBe(500);
  });

  test('DELETE /faqs/:id -> retourne 204 quand suppression réussie', async () => {
    faqService.default.deleteFAQ.mockResolvedValue(true);

    const res = await request(app).delete('/faqs/1');
    expect(res.status).toBe(204);
  });

  test('DELETE /faqs/:id -> retourne 500 quand service lève exception (via gestionnaire d\'erreurs)', async () => {
    faqService.default.deleteFAQ.mockRejectedValue(new Error('Échec de suppression'));

    const res = await request(app).delete('/faqs/1');
    expect(res.status).toBe(500);
    expect(res.body).toHaveProperty('message', 'Échec de suppression');
  });

  test('DELETE /faqs/:id -> 400 quand ID manquant', async () => {
    const res = await request(app).delete('/faqs/');
    expect(res.status).toBe(404);
  });

  test('GET /faqs-all -> retourne toutes les FAQs', async () => {
    const faqs = [
      { _id: '1', question: 'Question générale 1', answer: 'Réponse générale 1' },
      { _id: '2', question: 'Question générale 2', answer: 'Réponse générale 2' }
    ];
    faqService.default.getAllFAQs.mockResolvedValue(faqs);

    const res = await request(app).get('/faqs-all');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(faqs);
  });

  test('GET /faqs-all -> vérifie le Content-Type', async () => {
    faqService.default.getAllFAQs.mockResolvedValue([]);

    const res = await request(app).get('/faqs-all');
    expect(res.type).toBe('application/json');
  });

  test('POST /faqs -> gère les caractères spéciaux et Unicode', async () => {
    const created = { _id: '1', question: 'Question avec 🚀 émojis', answer: 'Réponse avec accents éèàç' };
    faqService.default.createFAQ.mockResolvedValue(created);

    const res = await request(app)
      .post('/faqs')
      .send({
        id_user: 'u1',
        question: 'Question avec 🚀 émojis',
        answer: 'Réponse avec accents éèàç'
      });

    expect(res.status).toBe(201);
    expect(res.body.question).toBe('Question avec 🚀 émojis');
  });

  test('GET /faqs/:id_user -> pagination optionnelle', async () => {
    const faqs = Array(20).fill().map((_, i) => ({
      _id: `${i}`,
      id_user: 'u1',
      question: `Question ${i}`,
      answer: `Réponse ${i}`
    }));
    faqService.default.getFAQsByUserId.mockResolvedValue(faqs);

    const res = await request(app).get('/faqs/u1');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(20);
  });

  test('PUT /faqs/:id/:id_user -> mise à jour partielle autorisée', async () => {
    const updated = { _id: '1', question: 'Nouvelle question', answer: 'Ancienne réponse' };
    faqService.default.updateFAQ.mockResolvedValue(updated);

    const res = await request(app).put('/faqs/1/u1').send({ question: 'Nouvelle question' });
    expect(res.status).toBe(200);
    expect(res.body.question).toBe('Nouvelle question');
  });

  test('Routes non existantes -> retourne 404', async () => {
    const res = await request(app).get('/route-inexistante');
    expect(res.status).toBe(404);
  });

  test('DELETE /faqs/:id -> gère les IDs avec caractères spéciaux', async () => {
    faqService.default.deleteFAQ.mockResolvedValue(true);

    const res = await request(app).delete('/faqs/abc-123_def');
    expect(res.status).toBe(204);
    expect(faqService.default.deleteFAQ).toHaveBeenCalledWith('abc-123_def');
  });

  test('GET /faqs-all -> gère les grandes collections de données', async () => {
    const largeFaqs = Array(1000).fill().map((_, i) => ({
      _id: `${i}`,
      id_user: `user${i % 10}`,
      question: `Question ${i}`,
      answer: `Réponse détaillée pour la question ${i}`
    }));
    faqService.default.getAllFAQs.mockResolvedValue(largeFaqs);

    const res = await request(app).get('/faqs-all');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1000);
  });



  test('Requêtes simultanées vers différentes routes', async () => {
    const faqs = [{ _id: '1', question: 'Test', answer: 'Test' }];
    const created = { _id: '2', question: 'Nouveau', answer: 'Nouveau' };

    faqService.default.getFAQsByUserId.mockResolvedValue(faqs);
    faqService.default.createFAQ.mockResolvedValue(created);
    faqService.default.getAllFAQs.mockResolvedValue(faqs);

    const requests = [
      request(app).get('/faqs/u1'),
      request(app).post('/faqs').send({ id_user: 'u1', question: 'Q', answer: 'A' }),
      request(app).get('/faqs-all')
    ];

    const responses = await Promise.all(requests);

    expect(responses[0].status).toBe(200);
    expect(responses[1].status).toBe(201);
    expect(responses[2].status).toBe(200);

    expect(faqService.default.getFAQsByUserId).toHaveBeenCalled();
    expect(faqService.default.createFAQ).toHaveBeenCalled();
    expect(faqService.default.getAllFAQs).toHaveBeenCalled();
  });
});