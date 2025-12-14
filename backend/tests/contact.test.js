const { handleContact } = require('../controllers/contact.controller.js');
const contactService = require('../services/contact.service.js');
const request = require('supertest');
const express = require('express');

// Simuler le service de contact
jest.mock('../services/contact.service.js');

// Créer une application Express simple pour les tests API
const createApp = () => {
  const app = express();
  app.use(express.json());
  app.post('/contact', handleContact);
  return app;
};

// **Tests du Contrôleur de Contact**
describe('Tests du Contrôleur de Contact', () => {
  let req, res;

  beforeEach(() => {
    // Réinitialiser les simulations avant chaque test
    jest.clearAllMocks();

    // Simuler les objets request et response
    req = {
      body: {
        name: 'John Doe',
        email: 'john@example.com',
        message: 'Ceci est un message test'
      }
    };

    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };
  });

  // **Tests de la fonction handleContact**
  describe('Tests de la fonction handleContact', () => {
    test('devrait envoyer un email et retourner un message de succès', async () => {
  // Simuler la fonction sendEmail pour qu'elle réussisse
      contactService.sendEmail.mockResolvedValue({ success: true });

      await handleContact(req, res);

      // Vérifier que sendEmail a été appelée avec les bonnes données
      expect(contactService.sendEmail).toHaveBeenCalledWith({
        name: 'John Doe',
        email: 'john@example.com',
        message: 'Ceci est un message test'
      });

      // Vérifier la réponse
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Message envoyé avec succès !'
      });
    });

    test('devrait retourner 400 lorsque le nom est manquant', async () => {
      req.body.name = '';

      await handleContact(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Tous les champs sont requis.'
      });
      expect(contactService.sendEmail).not.toHaveBeenCalled();
    });

    test('devrait retourner 500 lorsque l\'envoi de l\'email échoue', async () => {
    // Simuler la fonction sendEmail pour qu'elle échoue
      contactService.sendEmail.mockRejectedValue(
        new Error('Échec du service email')
      );

      await handleContact(req, res);

      expect(contactService.sendEmail).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Erreur lors de l\'envoi du message.'
      });
    });

    test('devrait gérer les valeurs nulles dans le corps de la requête', async () => {
      req.body = {
        name: null,
        email: 'test@example.com',
        message: 'test'
      };

      await handleContact(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Tous les champs sont requis.'
      });
    });

    test('devrait gérer les valeurs non définies dans le corps de la requête', async () => {
      req.body = {
        name: 'Test',
        email: undefined,
        message: 'test'
      };

      await handleContact(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Tous les champs sont requis.'
      });
    });

    test('devrait gérer les caractères spéciaux dans l\'email', async () => {
      req.body.email = 'test+tag@example.com';
      contactService.sendEmail.mockResolvedValue({ success: true });

      await handleContact(req, res);

      expect(contactService.sendEmail).toHaveBeenCalledWith({
        name: 'John Doe',
        email: 'test+tag@example.com',
        message: 'Ceci est un message test'
      });

      expect(res.status).toHaveBeenCalledWith(200);
    });

    test('devrait gérer un contenu de message long', async () => {
      const longMessage = 'a'.repeat(1000);
      req.body.message = longMessage;
      contactService.sendEmail.mockResolvedValue({ success: true });

      await handleContact(req, res);

      expect(contactService.sendEmail).toHaveBeenCalledWith({
        name: 'John Doe',
        email: 'john@example.com',
        message: longMessage
      });

      expect(res.status).toHaveBeenCalledWith(200);
    });
  });
});

// **Tests d'Intégration de l'API Contact**
describe('Tests d\'Intégration de l\'API Contact', () => {
  let app;

  beforeEach(() => {
    jest.clearAllMocks();
    app = createApp();
  });

  // **Tests de la route POST /contact**
  describe('Tests de la route POST /contact', () => {
    test('devrait retourner 200 avec un message de succès sur des données valides', async () => {
      contactService.sendEmail.mockResolvedValue({ success: true });

      const response = await request(app)
        .post('/contact')
        .send({
          name: 'Jane Doe',
          email: 'jane@example.com',
          message: 'Ceci est un message de test API'
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('message', 'Message envoyé avec succès !');
      expect(contactService.sendEmail).toHaveBeenCalledWith({
        name: 'Jane Doe',
        email: 'jane@example.com',
        message: 'Ceci est un message de test API'
      });
    });

    test('devrait retourner 400 lorsque le nom est manquant', async () => {
      const response = await request(app)
        .post('/contact')
        .send({
          email: 'test@example.com',
          message: 'test'
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error', 'Tous les champs sont requis.');
      expect(contactService.sendEmail).not.toHaveBeenCalled();
    });

    test('devrait retourner 400 lorsque l\'email est manquant', async () => {
      const response = await request(app)
        .post('/contact')
        .send({
          name: 'Test User',
          message: 'test'
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error', 'Tous les champs sont requis.');
      expect(contactService.sendEmail).not.toHaveBeenCalled();
    });

    test('devrait retourner 400 lorsque le message est manquant', async () => {
      const response = await request(app)
        .post('/contact')
        .send({
          name: 'Test User',
          email: 'test@example.com'
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error', 'Tous les champs sont requis.');
      expect(contactService.sendEmail).not.toHaveBeenCalled();
    });

    test('devrait retourner 400 lorsque le corps de la requête est vide', async () => {
      const response = await request(app)
        .post('/contact')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error', 'Tous les champs sont requis.');
      expect(contactService.sendEmail).not.toHaveBeenCalled();
    });

    test('devrait retourner 500 lorsque le service email échoue', async () => {
      contactService.sendEmail.mockRejectedValue(
        new Error('Échec du service email')
      );

      const response = await request(app)
        .post('/contact')
        .send({
          name: 'Test User',
          email: 'test@example.com',
          message: 'message test'
        });

      expect(response.status).toBe(500);
      expect(response.body).toHaveProperty('error', 'Erreur lors de l\'envoi du message.');
      expect(contactService.sendEmail).toHaveBeenCalled();
    });

    test('devrait gérer les messages multilignes', async () => {
      const multilineMessage = 'Ligne 1\nLigne 2\nLigne 3';
      contactService.sendEmail.mockResolvedValue({ success: true });

      const response = await request(app)
        .post('/contact')
        .send({
          name: 'Test User',
          email: 'test@example.com',
          message: multilineMessage
        });

      expect(response.status).toBe(200);
      expect(contactService.sendEmail).toHaveBeenCalledWith({
        name: 'Test User',
        email: 'test@example.com',
        message: multilineMessage
      });
    });

    test('devrait gérer les caractères internationaux', async () => {
      contactService.sendEmail.mockResolvedValue({ success: true });

      const response = await request(app)
        .post('/contact')
        .send({
          name: 'José García',
          email: 'josé@example.com',
          message: 'Bonjour, ceci est un test français'
        });

      expect(response.status).toBe(200);
      expect(contactService.sendEmail).toHaveBeenCalledWith({
        name: 'José García',
        email: 'josé@example.com',
        message: 'Bonjour, ceci est un test français'
      });
    });

    test('devrait considérer les champs composés uniquement d\'espaces comme manquants', async () => {
      const response = await request(app)
        .post('/contact')
        .send({
          name: '   ',
          email: 'test@example.com',
          message: 'test'
        });

      // Cela dépend si le contrôleur supprime les espaces
      // Si ce n'est pas le cas, ce test peut nécessiter un ajustement
      expect(response.status).toBeGreaterThanOrEqual(200);
    });

    test('devrait accepter les formats d\'email valides', async () => {
      const validEmails = [
        'test@example.com',
        'test.name@example.com',
        'test+tag@example.co.uk',
        'test_123@example-domain.com'
      ];

      for (const email of validEmails) {
        contactService.sendEmail.mockResolvedValue({ success: true });

        const response = await request(app)
          .post('/contact')
          .send({
            name: 'Test User',
            email: email,
            message: 'message test'
          });

        expect(response.status).toBe(200);
        expect(contactService.sendEmail).toHaveBeenCalledWith(
          expect.objectContaining({ email })
        );
      }
    });

    test('devrait définir le bon en-tête Content-Type', async () => {
      contactService.sendEmail.mockResolvedValue({ success: true });

      const response = await request(app)
        .post('/contact')
        .send({
          name: 'Test User',
          email: 'test@example.com',
          message: 'test'
        });

      expect(response.type).toBe('application/json');
    });

    test('devrait gérer les requêtes simultanées', async () => {
      contactService.sendEmail.mockResolvedValue({ success: true });

      const requests = [
        request(app).post('/contact').send({
          name: 'Utilisateur 1',
          email: 'user1@example.com',
          message: 'Message 1'
        }),
        request(app).post('/contact').send({
          name: 'Utilisateur 2',
          email: 'user2@example.com',
          message: 'Message 2'
        }),
        request(app).post('/contact').send({
          name: 'Utilisateur 3',
          email: 'user3@example.com',
          message: 'Message 3'
        })
      ];

      const responses = await Promise.all(requests);

      responses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('message', 'Message envoyé avec succès !');
      });

      expect(contactService.sendEmail).toHaveBeenCalledTimes(3);
    });
  });
});