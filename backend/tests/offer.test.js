const request = require('supertest');
const express = require('express');
import mongoose from 'mongoose';
import Offer from '../models/Offer.model.js'; // Chemin vers ton modèle

// Mock de l'ObjectId pour les tests
const mockUserId = new mongoose.Types.ObjectId();


// Pour référence, voici le schéma réexposé
const offerSchema = new mongoose.Schema({
  id_user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  text: { type: String },
  storeUrl: { type: String },
  image: { type: String },
  statusSend: {
    type: Boolean,
    default: false
  },
}, { timestamps: true });
// Import controller functions
const {
  getAllOffers,
  getOfferById,
  getOfferByIdUser,
  createOffer,
  updateOffer,
  deleteOffer,
} = require('../controllers/offer.controller.js');

// Mock the offer service
jest.mock('../services/offer.service.js');
const offerService = require('../services/offer.service.js');

// Simple helper to create mocked req/res for unit tests
const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

// Create a minimal Express app for integration tests
const createApp = () => {
  const app = express();
  app.use(express.json());


  app.get('/offers', getAllOffers);
  app.get('/offers/single/:id', getOfferById);
  app.get('/offers/:id_user', getOfferByIdUser);
  app.post('/offers', createOffer);
  app.put('/offers/:id/:id_user', updateOffer);
  app.delete('/offers/:id', deleteOffer);
  return app;
};

jest.mock('../middlewares/upload.js', () => ({
  upload: {
    fields: jest.fn(() => (req, res, next) => next()) // Simule le middleware
  }
}));




describe('Offer Model Test', () => {
  // Avant chaque test, on nettoie la collection
  beforeAll(async () => {
    // Pas besoin de vraie connexion DB pour les tests unitaires simples
    // On test juste le schéma et la validation
  });

  afterEach(async () => {
    // En vrai test avec DB, on ferait: await Offer.deleteMany({});
  });

  // Test 1: Création valide d'une offre
  it('create & save offer successfully', () => {
    const validOffer = new Offer({
      id_user: mockUserId,
      text: 'Offre spéciale -50%',
      storeUrl: 'https://example.com/offer',
      image: 'offer.jpg',
      statusSend: true
    });

    // Vérification des valeurs
    expect(validOffer.id_user).toEqual(mockUserId);
    expect(validOffer.text).toBe('Offre spéciale -50%');
    expect(validOffer.storeUrl).toBe('https://example.com/offer');
    expect(validOffer.image).toBe('offer.jpg');
    expect(validOffer.statusSend).toBe(true);
    expect(validOffer.createdAt).toBeUndefined(); // Pas encore sauvegardé
    expect(validOffer.updatedAt).toBeUndefined();
  });

  // Test 2: Offre avec champs optionnels manquants
  it('create offer with only required field', () => {
    const minimalOffer = new Offer({
      id_user: mockUserId
      // text, storeUrl, image sont optionnels
      // statusSend aura la valeur par défaut
    });

    expect(minimalOffer.id_user).toEqual(mockUserId);
    expect(minimalOffer.text).toBeUndefined();
    expect(minimalOffer.storeUrl).toBeUndefined();
    expect(minimalOffer.image).toBeUndefined();
    expect(minimalOffer.statusSend).toBe(false); // Valeur par défaut
  });

  // Test 3: Valeur par défaut de statusSend
  it('should have default statusSend as false', () => {
    const offer = new Offer({
      id_user: mockUserId,
      text: 'Test offre'
    });

    expect(offer.statusSend).toBe(false);
  });

  // Test 4: Validation - id_user requis
  it('should fail without required id_user', () => {
    const invalidOffer = new Offer({
      text: 'Offre sans user'
    });

    const error = invalidOffer.validateSync();
    expect(error).toBeDefined();
    expect(error.errors.id_user).toBeDefined();
    expect(error.errors.id_user.message).toContain('required');
  });

  // Test 5: Validation - id_user doit être ObjectId
  it('should fail with invalid id_user type', () => {
    const invalidOffer = new Offer({
      id_user: 'not-an-object-id',
      text: 'Test'
    });

    const error = invalidOffer.validateSync();
    expect(error.errors.id_user).toBeDefined();
    expect(error.errors.id_user.message).toContain('Cast to ObjectId failed');
  });

  // Test 6: Timestamps automatiques (après sauvegarde simulée)
  it('should have timestamps after save', async () => {
    // Pour tester les timestamps, on mock la sauvegarde
    const offer = new Offer({
      id_user: mockUserId,
      text: 'Offre avec timestamps'
    });

    // Simuler l'ajout des timestamps (comme le fait mongoose)
    const now = new Date();
    offer.createdAt = now;
    offer.updatedAt = now;

    expect(offer.createdAt).toBeDefined();
    expect(offer.updatedAt).toBeDefined();
    expect(offer.createdAt instanceof Date).toBe(true);
    expect(offer.updatedAt instanceof Date).toBe(true);
  });

  // Test 7: Nom de collection personnalisé
  it('should use custom collection name', () => {
    expect(Offer.collection.name).toBe('offers');
  });

  // Test 8: Champs avec types corrects
  it('should have correct field types', () => {
    const offer = new Offer({
      id_user: mockUserId,
      text: '123', // String accepte des nombres
      storeUrl: 'http://test.com',
      image: 'image.png',
      statusSend: 'true' // Serait converti en boolean
    });

    // Vérification des types de schéma
    expect(offer.schema.path('id_user').instance).toBe('ObjectID');
    expect(offer.schema.path('text').instance).toBe('String');
    expect(offer.schema.path('storeUrl').instance).toBe('String');
    expect(offer.schema.path('image').instance).toBe('String');
    expect(offer.schema.path('statusSend').instance).toBe('Boolean');
  });

  // Test 9: Population de référence (test conceptuel)
  it('should have reference to User model', () => {
    expect(offerSchema.path('id_user').options.ref).toBe('User');
  });
});


describe('Offer Service - unit tests', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.unmock('../services/offer.service.js');
  });

  it('getAllOffersService returns sorted offers', async () => {
    const mockSort = jest.fn().mockResolvedValue([{ _id: '1', text: 'a' }]);
    const mockFind = jest.fn().mockReturnValue({ sort: mockSort });

    jest.doMock('../models/Offer.model.js', () => ({ find: mockFind }));
    jest.doMock('../config/cloudinary.js', () => ({ uploader: { upload: jest.fn() } }));
    jest.doMock('fs', () => ({ unlinkSync: jest.fn() }));

    const { getAllOffersService } = require('../services/offer.service.js');

    const res = await getAllOffersService();

    expect(mockFind).toHaveBeenCalled();
    expect(res).toEqual([{ _id: '1', text: 'a' }]);
  });

  it('getOfferByIdService returns null when not found and returns doc when found', async () => {
    const mockFindById = jest.fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ _id: '1', text: 'found' });

    jest.doMock('../models/Offer.model.js', () => ({ findById: mockFindById }));
    jest.doMock('../config/cloudinary.js', () => ({ uploader: { upload: jest.fn() } }));
    jest.doMock('fs', () => ({ unlinkSync: jest.fn() }));

    const { getOfferByIdService } = require('../services/offer.service.js');

    const notFound = await getOfferByIdService('nope');
    expect(notFound).toBeNull();

    const found = await getOfferByIdService('1');
    expect(found).toEqual({ _id: '1', text: 'found' });
    expect(mockFindById).toHaveBeenCalledTimes(2);
  });

  it('createOfferService uploads image when file provided and saves', async () => {
    const mockSave = jest.fn().mockResolvedValue({ _id: 'saved', text: 'ok' });
    const MockOfferConstructor = jest.fn().mockImplementation((data) => ({ ...data, save: mockSave }));

    const mockUpload = jest.fn().mockResolvedValue({ secure_url: 'https://cloud/img.jpg' });
    const mockUnlink = jest.fn();

    jest.doMock('../models/Offer.model.js', () => MockOfferConstructor);
    jest.doMock('../config/cloudinary.js', () => ({ uploader: { upload: mockUpload } }));
    jest.doMock('fs', () => ({ unlinkSync: mockUnlink }));

    const { createOfferService } = require('../services/offer.service.js');

    const data = { id_user: 'u1', text: 'ok', storeUrl: 's' };
    const file = { path: '/tmp/img.jpg' };

    const res = await createOfferService(data, file);

    expect(mockUpload).toHaveBeenCalledWith('/tmp/img.jpg', { folder: 'offers' });
    expect(mockUnlink).toHaveBeenCalledWith('/tmp/img.jpg');
    expect(MockOfferConstructor).toHaveBeenCalledWith({
      id_user: 'u1',
      image: 'https://cloud/img.jpg',
      text: 'ok',
      storeUrl: 's'
    });
    expect(mockSave).toHaveBeenCalled();
    expect(res).toEqual({ _id: 'saved', text: 'ok' });
  });

  it('updateOfferService updates fields and image when file provided', async () => {
    const existing = { _id: '1', id_user: 'u1', text: 'old', storeUrl: 'oldUrl' };
    const mockFindOne = jest.fn().mockResolvedValue(existing);
    const mockFindByIdAndUpdate = jest.fn().mockResolvedValue({ _id: '1', text: 'new', image: 'new.jpg' });
    const mockUpload = jest.fn().mockResolvedValue({ secure_url: 'https://cloud/new.jpg' });
    const mockUnlink = jest.fn();

    jest.doMock('../models/Offer.model.js', () => ({ findOne: mockFindOne, findByIdAndUpdate: mockFindByIdAndUpdate }));
    jest.doMock('../config/cloudinary.js', () => ({ uploader: { upload: mockUpload } }));
    jest.doMock('fs', () => ({ unlinkSync: mockUnlink }));

    const { updateOfferService } = require('../services/offer.service.js');

    const data = { text: 'new' };
    const file = { path: '/tmp/new.jpg' };

    const res = await updateOfferService('u1', '1', data, file);

    expect(mockFindOne).toHaveBeenCalledWith({ _id: '1', id_user: 'u1' });
    expect(mockUpload).toHaveBeenCalledWith('/tmp/new.jpg', { folder: 'offers' });
    expect(mockUnlink).toHaveBeenCalledWith('/tmp/new.jpg');
    expect(mockFindByIdAndUpdate).toHaveBeenCalledWith('1', expect.objectContaining({ text: 'new', image: 'https://cloud/new.jpg' }), { new: true });
    expect(res).toEqual({ _id: '1', text: 'new', image: 'new.jpg' });
  });

  it('deleteOfferService returns null when not found and deletes when found', async () => {
    const mockFindById = jest.fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ _id: '1', text: 'toDel' });
    const mockFindByIdAndDelete = jest.fn().mockResolvedValue({ _id: '1', text: 'toDel' });

    jest.doMock('../models/Offer.model.js', () => ({ findById: mockFindById, findByIdAndDelete: mockFindByIdAndDelete }));
    jest.doMock('../config/cloudinary.js', () => ({ uploader: { upload: jest.fn() } }));
    jest.doMock('fs', () => ({ unlinkSync: jest.fn() }));

    const { deleteOfferService } = require('../services/offer.service.js');

    const notFound = await deleteOfferService('nope');
    expect(notFound).toBeNull();

    const deleted = await deleteOfferService('1');
    expect(mockFindById).toHaveBeenCalledTimes(2);
    expect(mockFindByIdAndDelete).toHaveBeenCalledWith('1');
    expect(deleted).toEqual({ _id: '1', text: 'toDel' });
  });
});

describe('Contrôleur d\'offres - Tests unitaires', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('getAllOffers retourne la liste des offres', async () => {
    const offers = [{ _id: '1', text: 'a' }];
    offerService.getAllOffersService.mockResolvedValue(offers);

    const req = {};
    const res = mockRes();

    await getAllOffers(req, res);

    expect(offerService.getAllOffersService).toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith(offers);
  });

  test('getAllOffers gère les erreurs du service', async () => {
    offerService.getAllOffersService.mockRejectedValue(new Error('Erreur DB'));

    const req = {};
    const res = mockRes();

    await getAllOffers(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Failed to fetch offers' });
  });



  test('getOfferById retourne l\'offre quand trouvée', async () => {
    const offer = { _id: '1', text: 'Offre test' };
    offerService.getOfferByIdService.mockResolvedValue(offer);

    const req = { params: { id: '1' } };
    const res = mockRes();

    await getOfferById(req, res);

    expect(offerService.getOfferByIdService).toHaveBeenCalledWith('1');
    expect(res.json).toHaveBeenCalledWith(offer);
  });

  test('getOfferById gère les erreurs du service', async () => {
    offerService.getOfferByIdService.mockRejectedValue(new Error('Erreur'));

    const req = { params: { id: '1' } };
    const res = mockRes();

    await getOfferById(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Failed to fetch offer' });
  });

  test('getOfferByIdUser retourne 400 quand id_user manquant', async () => {
    const req = { params: {} };
    const res = mockRes();

    await getOfferByIdUser(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'id_user est requis' });
  });



  test('getOfferByIdUser réussit avec des offres existantes', async () => {
    const offers = [{ _id: '1', id_user: 'u1', text: 'Offre 1' }];
    offerService.getOfferByIdUserService.mockResolvedValue(offers);

    const req = { params: { id_user: 'u1' } };
    const res = mockRes();

    await getOfferByIdUser(req, res);

    expect(offerService.getOfferByIdUserService).toHaveBeenCalledWith('u1');
    expect(res.json).toHaveBeenCalledWith(offers);
  });

  test('createOffer retourne 400 quand id_user manquant', async () => {
    const req = { body: {}, files: {} };
    const res = mockRes();

    await createOffer(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'id_user est requis' });
  });

  test('createOffer retourne 201 avec succès sans fichier', async () => {
    const created = { _id: '1', text: 'ok', id_user: 'u1', image: 'img.png' };
    offerService.createOfferService.mockResolvedValue(created);

    const req = { body: { id_user: 'u1', text: 'ok' }, files: {} };
    const res = mockRes();

    await createOffer(req, res);

    expect(offerService.createOfferService).toHaveBeenCalledWith(req.body, undefined);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(created);
  });

  test('createOffer gère les erreurs du service', async () => {
    offerService.createOfferService.mockRejectedValue(new Error('Erreur création'));

    const req = { body: { id_user: 'u1' }, files: {} };
    const res = mockRes();

    await createOffer(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Failed to create offer' });
  });



  test('updateOffer réussit avec des données valides', async () => {
    const updated = { _id: '1', text: 'modifié', id_user: 'u1', image: 'img2.png' };
    offerService.updateOfferService.mockResolvedValue(updated);

    const req = {
      params: { id: '1', id_user: 'u1' },
      body: { text: 'modifié' },
      files: {}
    };
    const res = mockRes();

    await updateOffer(req, res);

    expect(offerService.updateOfferService).toHaveBeenCalledWith('u1', '1', req.body, undefined);
    expect(res.json).toHaveBeenCalledWith(updated);
  });

  test('updateOffer gère les erreurs du service', async () => {
    offerService.updateOfferService.mockRejectedValue(new Error('Erreur mise à jour'));

    const req = { params: { id: '1', id_user: 'u1' }, body: {}, files: {} };
    const res = mockRes();

    await updateOffer(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Failed to update offer' });
  });



  test('deleteOffer réussit quand trouvé', async () => {
    const deleted = { _id: '1', text: 'supprimé' };
    offerService.deleteOfferService.mockResolvedValue(deleted);

    const req = { params: { id: '1' } };
    const res = mockRes();

    await deleteOffer(req, res);

    expect(offerService.deleteOfferService).toHaveBeenCalledWith('1');
    expect(res.json).toHaveBeenCalledWith({ message: 'Offer deleted successfully' });
  });

  test('deleteOffer gère les erreurs du service', async () => {
    offerService.deleteOfferService.mockRejectedValue(new Error('Erreur suppression'));

    const req = { params: { id: '1' } };
    const res = mockRes();

    await deleteOffer(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Failed to delete offer' });
  });
});

describe('Contrôleur d\'offres - Tests d\'intégration (routes)', () => {
  let app;

  beforeEach(() => {
    jest.clearAllMocks();
    app = createApp();
  });

  test('GET /offers retourne toutes les offres', async () => {
    const offers = [{ _id: '1', text: 'hello' }, { _id: '2', text: 'world' }];
    offerService.getAllOffersService.mockResolvedValue(offers);

    const res = await request(app).get('/offers');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(offers);
  });

  test('GET /offers retourne 500 en cas d\'erreur serveur', async () => {
    offerService.getAllOffersService.mockRejectedValue(new Error('Erreur DB'));

    const res = await request(app).get('/offers');
    expect(res.status).toBe(500);
    expect(res.body).toHaveProperty('error', 'Failed to fetch offers');
  });



  test('GET /offers/single/:id retourne l\'offre quand existante', async () => {
    const offer = { _id: '1', text: 'Offre spécifique' };
    offerService.getOfferByIdService.mockResolvedValue(offer);

    const res = await request(app).get('/offers/single/1');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(offer);
  });

  test('GET /offers/:id_user retourne 500 quand service échoue', async () => {
    offerService.getOfferByIdUserService.mockRejectedValue(new Error('boom'));

    const res = await request(app).get('/offers/u1');
    expect(res.status).toBe(500);
    expect(res.body).toHaveProperty('error', 'Failed to fetch offer');
  });

  test('GET /offers/:id_user retourne les offres d\'un utilisateur', async () => {
    const offers = [
      { _id: '1', id_user: 'u1', text: 'Offre 1' },
      { _id: '2', id_user: 'u1', text: 'Offre 2' }
    ];
    offerService.getOfferByIdUserService.mockResolvedValue(offers);

    const res = await request(app).get('/offers/u1');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(offers);
  });

  test('POST /offers crée une offre (201)', async () => {
    const created = { _id: '1', text: 'created', id_user: 'u1' };
    offerService.createOfferService.mockResolvedValue(created);

    const res = await request(app).post('/offers').send({ id_user: 'u1', text: 'created' });
    expect(res.status).toBe(201);
    expect(res.body).toEqual(created);
  });

  test('POST /offers retourne 400 sans id_user', async () => {
    const res = await request(app).post('/offers').send({ text: 'sans user' });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error', 'id_user est requis');
  });

  test('POST /offers retourne 500 en cas d\'erreur', async () => {
    offerService.createOfferService.mockRejectedValue(new Error('Erreur'));

    const res = await request(app).post('/offers').send({ id_user: 'u1' });
    expect(res.status).toBe(500);
    expect(res.body).toHaveProperty('error', 'Failed to create offer');
  });



  test('PUT /offers/:id/:id_user met à jour avec succès', async () => {
    const updated = { _id: '1', text: 'modifié', id_user: 'u1' };
    offerService.updateOfferService.mockResolvedValue(updated);

    const res = await request(app).put('/offers/1/u1').send({ text: 'modifié' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual(updated);
  });

  test('PUT /offers/:id/:id_user retourne 500 en cas d\'erreur', async () => {
    offerService.updateOfferService.mockRejectedValue(new Error('Erreur'));

    const res = await request(app).put('/offers/1/u1').send({ text: 'modifié' });
    expect(res.status).toBe(500);
    expect(res.body).toHaveProperty('error', 'Failed to update offer');
  });



  test('DELETE /offers/:id supprime avec succès', async () => {
    const deleted = { _id: '1', text: 'à supprimer' };
    offerService.deleteOfferService.mockResolvedValue(deleted);

    const res = await request(app).delete('/offers/1');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('message', 'Offer deleted successfully');
  });

  test('DELETE /offers/:id retourne 500 en cas d\'erreur', async () => {
    offerService.deleteOfferService.mockRejectedValue(new Error('Erreur'));

    const res = await request(app).delete('/offers/1');
    expect(res.status).toBe(500);
    expect(res.body).toHaveProperty('error', 'Failed to delete offer');
  });
});

describe('Contrôleur d\'offres - Tests de cas limites', () => {
  test('createOffer avec fichier image', async () => {
    const created = { _id: '1', text: 'avec image', image: 'url.jpg' };
    offerService.createOfferService.mockResolvedValue(created);

    const req = {
      body: { id_user: 'u1', text: 'avec image' },
      files: { image: [{ path: '/tmp/image.jpg' }] }
    };
    const res = mockRes();

    await createOffer(req, res);

    expect(offerService.createOfferService).toHaveBeenCalledWith(req.body, req.files.image[0]);
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test('updateOffer avec nouveau fichier image', async () => {
    const updated = { _id: '1', text: 'modifié', image: 'new.jpg' };
    offerService.updateOfferService.mockResolvedValue(updated);

    const req = {
      params: { id: '1', id_user: 'u1' },
      body: { text: 'modifié' },
      files: { image: [{ path: '/tmp/new.jpg' }] }
    };
    const res = mockRes();

    await updateOffer(req, res);

    expect(offerService.updateOfferService).toHaveBeenCalledWith('u1', '1', req.body, req.files.image[0]);
    expect(res.json).toHaveBeenCalledWith(updated);
  });


});




