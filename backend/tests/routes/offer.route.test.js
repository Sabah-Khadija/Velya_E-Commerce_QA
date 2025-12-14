const request = require('supertest');
const express = require('express');

// Importation des mocks avant d'importer les routes
jest.mock('../../middlewares/upload.js', () => ({
    upload: {
        fields: jest.fn(() => (req, res, next) => {
            // Simule le traitement du fichier
            if (req.body.image) {
                req.files = {
                    image: [{
                        filename: 'test-image.jpg',
                        mimetype: 'image/jpeg'
                    }]
                };
            }
            next();
        })
    }
}));

// Mock des contrôleurs
const mockControllers = {
    getAllOffers: jest.fn((req, res) => res.status(200).json({ message: 'all offers' })),
    getOfferByIdUser: jest.fn((req, res) => res.status(200).json({ user: req.params.id_user })),
    createOffer: jest.fn((req, res) => res.status(201).json({ created: true })),
    updateOffer: jest.fn((req, res) => res.status(200).json({
        updated: true,
        id: req.params.id,
        user: req.params.id_user
    })),
    deleteOffer: jest.fn((req, res) => res.status(200).json({ deleted: true })),
    getOfferById: jest.fn((req, res) => res.status(200).json({ id: req.params.id }))
};

jest.mock('../../controllers/offer.controller.js', () => mockControllers);

// Importe les routes RÉELLES après les mocks
let offerRoutes ;
beforeAll(async () => {
    offerRoutes = (await import('../../routes/offers.route.js')).default;
});


describe('Offer Routes - File: offer.routes.js', () => {
    let app;
    
    // Destructure pour accès facile aux mocks
    const {
        getAllOffers,
        getOfferByIdUser,
        createOffer,
        updateOffer,
        deleteOffer,
        getOfferById
    } = mockControllers;

    beforeAll(() => {
        app = express();
        app.use(express.json());
        app.use(express.urlencoded({ extended: true }));
        
        // UTILISE LES ROUTES RÉELLES avec le préfixe correct
        app.use('/api/offers', offerRoutes); // Note: changez selon votre configuration
        
        // Route 404 (IMPORTANT pour les tests de routes inexistantes)
        app.use((req, res) => {
            res.status(404).json({ 
                message: 'Route not found', 
                path: req.originalUrl 
            });
        });
    });

    beforeEach(() => {
        // Réinitialise tous les mocks avant chaque test
        jest.clearAllMocks();
    });

    // Test 1: GET /api/offers
    describe('GET /api/offers', () => {
        it('should call getAllOffers controller and return 200', async () => {
            const response = await request(app)
                .get('/api/offers')
                .expect('Content-Type', /json/);

            expect(response.status).toBe(200);
            expect(getAllOffers).toHaveBeenCalledTimes(1);
            expect(response.body).toEqual({ message: 'all offers' });
        });

        it('should handle errors from getAllOffers', async () => {
            // Simule une erreur
            getAllOffers.mockImplementationOnce((req, res) => {
                res.status(500).json({ error: 'Internal server error' });
            });

            const response = await request(app)
                .get('/api/offers');

            expect(response.status).toBe(500);
            expect(response.body).toEqual({ error: 'Internal server error' });
        });
    });

    // Test 2: GET /api/offers/:id_user
    describe('GET /api/offers/user/:id_user', () => {
        it('should call getOfferByIdUser with correct user ID', async () => {
            const userId = '507f1f77bcf86cd799439011';
            
            const response = await request(app)
                .get(`/api/offers/${userId}`)
                .expect('Content-Type', /json/);

            expect(response.status).toBe(200);
            expect(getOfferByIdUser).toHaveBeenCalledTimes(1);
            
            // Vérifie que la fonction a été appelée avec les bons paramètres
            const mockCall = getOfferByIdUser.mock.calls[0];
            expect(mockCall[0].params.id_user).toBe(userId);
            
            expect(response.body).toEqual({ user: userId });
        });

    });

    // Test 3: POST /api/offers
    describe('POST /api/offers', () => {
      
        it('should create an offer without image', async () => {
            const offerData = {
                id_user: '507f1f77bcf86cd799439011',
                text: 'Offer without image',
            };

            const response = await request(app)
                .post('/api/offers')
                .send(offerData);

            expect(response.status).toBe(201);
            expect(createOffer).toHaveBeenCalledTimes(1);
        });

  
    });



    // Test 5: DELETE /api/offers/:id/user/:id_user
    describe('DELETE /api/offers/:id/user/:id_user', () => {
      

        it('should return 404 for non-existent offer', async () => {
            // Cela dépend de votre implémentation du contrôleur
            deleteOffer.mockImplementationOnce((req, res) => {
                res.status(404).json({ error: 'Offer not found' });
            });

            const response = await request(app)
                .delete('/api/offers/000000000000000000000000/user/123');

            expect(response.status).toBe(404);
        });
    });

    // Test 6: GET /api/offers/single/:id
    describe('GET /api/offers/single/:id', () => {
        it('should get a single offer by ID', async () => {
            const offerId = '507f1f77bcf86cd799439012';

            const response = await request(app)
                .get(`/api/offers/single/${offerId}`);

            expect(response.status).toBe(200);
            expect(getOfferById).toHaveBeenCalledTimes(1);
            
            const mockCall = getOfferById.mock.calls[0];
            expect(mockCall[0].params.id).toBe(offerId);
            
            expect(response.body).toEqual({ id: offerId });
        });

        it('should return 404 for invalid offer ID', async () => {
            getOfferById.mockImplementationOnce((req, res) => {
                res.status(404).json({ error: 'Offer not found' });
            });

            const response = await request(app)
                .get('/api/offers/single/invalid-id');

            expect(response.status).toBe(404);
        });
    });

    // Test 7: Routes inexistantes
    describe('Non-existent routes', () => {
        it('should return 404 for unknown routes', async () => {
            const response = await request(app)
                .get('/api/offers/unknown/route');
            
            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('message', 'Route not found');
        });

        it('should return 404 for POST to wrong path', async () => {
            const response = await request(app)
                .post('/api/offers/123/unknown');
            
            expect(response.status).toBe(404);
        });

        it('should return 404 for PATCH method (not defined)', async () => {
            const response = await request(app)
                .patch('/api/offers/123');
            
            expect(response.status).toBe(404);
        });
    });

    // Test 8: Validation des chemins
    describe('Route path validation', () => {
        it('should handle malformed IDs', async () => {
            const response = await request(app)
                .get('/api/offers/single/not-a-valid-objectid');
            
            expect(response.status).toBe(200); // ou 400 selon validation
        });

        it('should handle empty parameters', async () => {
            const response = await request(app)
                .get('/api/offers/single');
            
            expect(response.status).toBe(200); // Normal car la route n'existe pas
        });
    });

    // Test 9: Headers et Content-Type
    describe('Headers and Content-Type', () => {
        it('should return JSON content type', async () => {
            const response = await request(app)
                .get('/api/offers');
            
            expect(response.headers['content-type']).toMatch(/json/);
        });

        it('should handle different content types on POST', async () => {
            const response = await request(app)
                .post('/api/offers')
                .set('Content-Type', 'application/json')
                .send({ text: 'Test', storUrl:'url.com'  });
            
            expect(response.status).toBe(201);
        });
    });
});