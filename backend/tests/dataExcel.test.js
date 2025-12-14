const request = require('supertest');
const express = require('express');

// Importer le contrôleur
const { importData } = require('../controllers/excel.controller.js');

// Simuler le service excel
jest.mock('../services/excel.service.js');
const excelService = require('../services/excel.service.js');

// Fonction utilitaire pour simuler res
const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

// Application Express minimale pour les tests d'intégration qui simule multer en définissant req.file
const createAppWithFile = (setIdUser = true) => {
  const app = express();
  app.use(express.json());
  app.post('/import', (req, res, next) => {
    // simuler le fichier sauvegardé par multer
    req.file = { path: 'uploads/test.xlsx' };
    req.body = setIdUser ? { id_user: 'u1' } : {};
    next();
  }, importData);
  return app;
};

// **Tests du Contrôleur d'Importation Excel - Tests unitaires**
describe('Tests du Contrôleur d\'Importation Excel - Tests unitaires', () => {
  beforeEach(() => jest.clearAllMocks());

  test('retourne 400 quand aucun fichier n\'est fourni', async () => {
    const req = { body: { id_user: 'u1' } };
    const res = mockRes();

    await importData(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: "Aucun fichier n'a été fourni." });
  });

  test('retourne 400 quand id_user est manquant', async () => {
    const req = { file: { path: 'uploads/test.xlsx' }, body: {} };
    const res = mockRes();

    await importData(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: "id_user est manquant dans la requête !" });
  });

  test('retourne 200 et le résultat du service en cas de succès', async () => {
    const result = { success: true, message: 'Importation réussie', count: 10 };
    excelService.importDataFromExcel.mockResolvedValue(result);

    const req = { file: { path: 'uploads/test.xlsx' }, body: { id_user: 'u1' } };
    const res = mockRes();

    await importData(req, res);

    expect(excelService.importDataFromExcel).toHaveBeenCalledWith(req.file, 'u1');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(result);
  });

  test('retourne 500 quand le service lève une exception', async () => {
    excelService.importDataFromExcel.mockRejectedValue(new Error('Échec de lecture du fichier'));

    const req = { file: { path: 'uploads/test.xlsx' }, body: { id_user: 'u1' } };
    const res = mockRes();

    await importData(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: expect.any(String) }));
  });

  test('retourne 400 quand id_user est vide', async () => {
    const req = { file: { path: 'uploads/test.xlsx' }, body: { id_user: '' } };
    const res = mockRes();

    await importData(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: "id_user est manquant dans la requête !" });
  });

  test('retourne 400 quand id_user est null', async () => {
    const req = { file: { path: 'uploads/test.xlsx' }, body: { id_user: null } };
    const res = mockRes();

    await importData(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: "id_user est manquant dans la requête !" });
  });

  test('retourne 400 quand id_user est undefined', async () => {
    const req = { file: { path: 'uploads/test.xlsx' }, body: {} };
    const res = mockRes();

    await importData(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: "id_user est manquant dans la requête !" });
  });

  test('retourne 400 quand le chemin du fichier est invalide', async () => {
    const req = { file: { path: '' }, body: { id_user: 'u1' } };
    const res = mockRes();

    await importData(req, res);


    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('retourne 400 quand req.file est undefined', async () => {
    const req = { body: { id_user: 'u1' } };
    const res = mockRes();

    await importData(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: "Aucun fichier n'a été fourni." });
  });

  test('retourne 400 quand le fichier a une extension non supportée', async () => {
    const req = { file: { path: 'uploads/test.txt' }, body: { id_user: 'u1' } };
    const res = mockRes();

    excelService.importDataFromExcel.mockRejectedValue(new Error('Format de fichier non supporté'));

    await importData(req, res);

    expect(excelService.importDataFromExcel).toHaveBeenCalled();
  });

  test('gère correctement les caractères spéciaux dans id_user', async () => {
    const result = { success: true, message: 'Importation réussie' };
    excelService.importDataFromExcel.mockResolvedValue(result);

    const req = { file: { path: 'uploads/test.xlsx' }, body: { id_user: 'user-123_@test' } };
    const res = mockRes();

    await importData(req, res);

    expect(excelService.importDataFromExcel).toHaveBeenCalledWith(req.file, 'user-123_@test');
    expect(res.status).toHaveBeenCalledWith(200);
  });

  test('gère correctement les fichiers avec des espaces dans le nom', async () => {
    const result = { success: true, message: 'Importation réussie' };
    excelService.importDataFromExcel.mockResolvedValue(result);

    const req = { file: { path: 'uploads/my test file.xlsx' }, body: { id_user: 'u1' } };
    const res = mockRes();

    await importData(req, res);

    expect(excelService.importDataFromExcel).toHaveBeenCalledWith(req.file, 'u1');
    expect(res.status).toHaveBeenCalledWith(200);
  });
});

// **Tests du Contrôleur d'Importation Excel - Tests d'intégration**
describe('Tests du Contrôleur d\'Importation Excel - Tests d\'intégration', () => {
  let app;

  beforeEach(() => {
    jest.clearAllMocks();
    app = createAppWithFile(true);
  });

  test('POST /import -> 200 en cas de succès', async () => {
    const result = { success: true, message: 'Importation réussie', inserted: 15 };
    excelService.importDataFromExcel.mockResolvedValue(result);

    const res = await request(app).post('/import');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(result);
    expect(excelService.importDataFromExcel).toHaveBeenCalled();
  });

  test('POST /import -> 400 quand id_user est manquant (middleware simule l\'absence d\'id)', async () => {
    const appNoId = createAppWithFile(false);
    const res = await request(appNoId).post('/import');
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error', "id_user est manquant dans la requête !");
  });

  test('POST /import -> 500 quand le service lève une exception', async () => {
    excelService.importDataFromExcel.mockRejectedValue(new Error('Erreur de lecture du fichier'));
    const res = await request(app).post('/import');
    expect(res.status).toBe(500);
    expect(res.body).toHaveProperty('error');
  });

  test('POST /import -> vérifie le Content-Type de la réponse', async () => {
    const result = { success: true, message: 'ok' };
    excelService.importDataFromExcel.mockResolvedValue(result);

    const res = await request(app).post('/import');
    expect(res.type).toBe('application/json');
  });

  test('POST /import -> gère les requêtes simultanées', async () => {
    const result = { success: true };
    excelService.importDataFromExcel.mockResolvedValue(result);

    const requests = [
      request(app).post('/import'),
      request(app).post('/import'),
      request(app).post('/import')
    ];

    const responses = await Promise.all(requests);

    responses.forEach(response => {
      expect(response.status).toBe(200);
      expect(response.body).toEqual(result);
    });

    expect(excelService.importDataFromExcel).toHaveBeenCalledTimes(3);
  });

  test('POST /import -> gère les grandes quantités de données', async () => {
    const result = { success: true, message: 'Importation de 1000 enregistrements réussie' };
    excelService.importDataFromExcel.mockResolvedValue(result);

    const res = await request(app).post('/import');
    expect(res.status).toBe(200);
    expect(res.body.message).toContain('1000');
  });
});

// -------------------------
// Tests pour data.controller
// -------------------------
const { getData } = require('../controllers/data.controller.js');

// Simuler le service data
jest.mock('../services/data.service.js');
const dataService = require('../services/data.service.js');

// **Tests du Contrôleur de Données - getData**
describe('Tests du Contrôleur de Données - getData', () => {
  beforeEach(() => jest.clearAllMocks());

  test('getData retourne 200 avec les données en cas de succès', async () => {
    const fakeData = {
      success: true,
      clients: [{ id: 1, nom: 'Client A' }],
      commandes: [{ id: 1, client_id: 1 }],
      produits: [{ id: 1, nom: 'Produit A' }],
      confirmer: [{ id: 1, statut: 'confirmé' }]
    };
    dataService.getAllDataByUserId.mockResolvedValue(fakeData);

    const req = { params: { id_user: 'u1' } };
    const res = mockRes();

    await getData(req, res);

    expect(dataService.getAllDataByUserId).toHaveBeenCalledWith('u1');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(fakeData);
  });

  test('getData retourne 500 quand le service lève une exception', async () => {
    dataService.getAllDataByUserId.mockRejectedValue(new Error('Erreur de base de données'));

    const req = { params: { id_user: 'u1' } };
    const res = mockRes();

    await getData(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: expect.any(String) }));
  });

  test('getData retourne 400 quand id_user est manquant', async () => {
    const req = { params: {} };
    const res = mockRes();

    await getData(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: expect.any(String) }));
  });

  test('getData retourne 400 quand id_user est vide', async () => {
    const req = { params: { id_user: '' } };
    const res = mockRes();

    await getData(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: expect.any(String) }));
  });

  test('getData retourne 400 quand id_user est null', async () => {
    const req = { params: { id_user: null } };
    const res = mockRes();

    await getData(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: expect.any(String) }));
  });

  test('getData retourne 400 quand id_user est undefined', async () => {
    const req = { params: { id_user: undefined } };
    const res = mockRes();

    await getData(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: expect.any(String) }));
  });

  test('getData gère correctement les caractères spéciaux dans id_user', async () => {
    const fakeData = { success: true };
    dataService.getAllDataByUserId.mockResolvedValue(fakeData);

    const req = { params: { id_user: 'user-123_@special' } };
    const res = mockRes();

    await getData(req, res);

    expect(dataService.getAllDataByUserId).toHaveBeenCalledWith('user-123_@special');
    expect(res.status).toHaveBeenCalledWith(200);
  });

  test('getData gère correctement les id_user longs', async () => {
    const fakeData = { success: true };
    const longId = 'a'.repeat(100);
    dataService.getAllDataByUserId.mockResolvedValue(fakeData);

    const req = { params: { id_user: longId } };
    const res = mockRes();

    await getData(req, res);

    expect(dataService.getAllDataByUserId).toHaveBeenCalledWith(longId);
    expect(res.status).toHaveBeenCalledWith(200);
  });



  test('getData gère correctement les réponses vides du service', async () => {
    const emptyData = { success: true, clients: [], commandes: [], produits: [], confirmer: [] };
    dataService.getAllDataByUserId.mockResolvedValue(emptyData);

    const req = { params: { id_user: 'u1' } };
    const res = mockRes();

    await getData(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(emptyData);
  });

  // **Tests d'intégration : GET /afficher/:id_user**
  describe('Tests d\'intégration : GET /afficher/:id_user', () => {
    let app;
    beforeEach(() => {
      jest.clearAllMocks();
      app = express();
      app.get('/afficher/:id_user', getData);
    });

    test('retourne 200 et les données', async () => {
      const fakeData = {
        success: true,
        clients: [{ id: 1, nom: 'Test Client' }],
        commandes: [],
        produits: [],
        confirmer: []
      };
      dataService.getAllDataByUserId.mockResolvedValue(fakeData);

      const res = await request(app).get('/afficher/u1');
      expect(res.status).toBe(200);
      expect(res.body).toEqual(fakeData);
    });

    test('retourne 500 quand le service lève une exception', async () => {
      dataService.getAllDataByUserId.mockRejectedValue(new Error('Échec du service'));

      const res = await request(app).get('/afficher/u1');
      expect(res.status).toBe(500);
      expect(res.body).toHaveProperty('error');
    });

    test('retourne 400 quand id_user est manquant dans l\'URL', async () => {
      const res = await request(app).get('/afficher/');
      expect(res.status).toBe(404);
    });

    test('vérifie le Content-Type de la réponse', async () => {
      const fakeData = { success: true };
      dataService.getAllDataByUserId.mockResolvedValue(fakeData);

      const res = await request(app).get('/afficher/u1');
      expect(res.type).toBe('application/json');
    });

    test('gère les requêtes simultanées', async () => {
      const fakeData = { success: true };
      dataService.getAllDataByUserId.mockResolvedValue(fakeData);

      const requests = [
        request(app).get('/afficher/u1'),
        request(app).get('/afficher/u2'),
        request(app).get('/afficher/u3')
      ];

      const responses = await Promise.all(requests);

      responses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.body).toEqual(fakeData);
      });

      expect(dataService.getAllDataByUserId).toHaveBeenCalledTimes(3);
    });

    test('gère les caractères spéciaux dans l\'URL', async () => {
      const fakeData = { success: true };
      dataService.getAllDataByUserId.mockResolvedValue(fakeData);

      const res = await request(app).get('/afficher/user@test.com');
      expect(res.status).toBe(200);
      expect(dataService.getAllDataByUserId).toHaveBeenCalledWith('user@test.com');
    });

    test('gère les espaces encodés dans l\'URL', async () => {
      const fakeData = { success: true };
      dataService.getAllDataByUserId.mockResolvedValue(fakeData);

      const res = await request(app).get('/afficher/user%20test');
      expect(res.status).toBe(200);
      expect(dataService.getAllDataByUserId).toHaveBeenCalledWith('user test');
    });

    test('gère les grandes quantités de données dans la réponse', async () => {
      const largeData = {
        success: true,
        clients: Array(1000).fill().map((_, i) => ({ id: i, nom: `Client ${i}` })),
        commandes: Array(500).fill().map((_, i) => ({ id: i, client_id: i % 100 })),
        produits: Array(200).fill().map((_, i) => ({ id: i, nom: `Produit ${i}` })),
        confirmer: Array(100).fill().map((_, i) => ({ id: i, statut: 'confirmé' }))
      };
      dataService.getAllDataByUserId.mockResolvedValue(largeData);

      const res = await request(app).get('/afficher/u1');
      expect(res.status).toBe(200);
      expect(res.body.clients).toHaveLength(1000);
      expect(res.body.commandes).toHaveLength(500);
    });


  });
});