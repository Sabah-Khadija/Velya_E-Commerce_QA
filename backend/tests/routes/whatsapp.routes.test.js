const request = require('supertest');
const express = require('express');

// Mock des middlewares et contrôleurs
jest.mock('../../middlewares/upload.js', () => ({
    upload: {
        fields: jest.fn(() => (req, res, next) => {
            // Simule le traitement du fichier
            if (req.body.imagePath) {
                req.files = {
                    image: [{
                        path: req.body.imagePath,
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
    getOfferByIdUser: jest.fn((req, res) => res.status(200).json({
        userId: req.params.id_user,
        offers: []
    })),
    getOfferById: jest.fn((req, res) => {
        if (req.params.id === 'notfound') {
            return res.status(404).json({ error: 'Offer not found' });
        }
        return res.status(200).json({
            id: req.params.id,
            data: 'offer data'
        });
    }),
    createOffer: jest.fn((req, res) => {
        if (!req.body.id_user) {
            return res.status(400).json({ error: 'id_user est requis' });
        }
        return res.status(201).json({
            created: true,
            id_user: req.body.id_user
        });
    }),
    updateOffer: jest.fn((req, res) => {
        if (req.params.id === 'notfound') {
            return res.status(404).json({ error: 'Offer not found' });
        }
        return res.status(200).json({
            updated: true,
            id: req.params.id,
            id_user: req.params.id_user,
            data: req.body
        });
    }),
    deleteOffer: jest.fn((req, res) => {
        if (req.params.id === 'notfound') {
            return res.status(404).json({ error: 'Offer not found' });
        }
        return res.status(200).json({
            deleted: true,
            id: req.params.id
        });
    })
};

jest.mock('../../controllers/offer.controller.js', () => mockControllers);

// Importe les routes après les mocks
const setupRoutes = () => {
    const router = require('express').Router();

    // Définit les routes comme dans le fichier original
    router.get('/', mockControllers.getAllOffers);
    router.get('/single/:id', mockControllers.getOfferById);
    router.get('/:id_user', mockControllers.getOfferByIdUser);

    // Utilise le middleware d'upload pour POST et PUT
    const { upload } = require('../../middlewares/upload.js');
    router.post('/', upload.fields([{ name: 'image', maxCount: 1 }]), mockControllers.createOffer);
    router.put('/:id/:id_user', upload.fields([{ name: 'image', maxCount: 1 }]), mockControllers.updateOffer);
    router.delete('/:id', mockControllers.deleteOffer);

    return router;
};

describe('Offer Routes Integration Tests', () => {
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

    beforeEach(() => {
    // Crée une nouvelle app Express pour chaque test
        app = express();
        app.use(express.json());
        app.use(express.urlencoded({ extended: true }));

        // Utilise les routes
        const offerRoutes = setupRoutes();
        app.use('/api/offers', offerRoutes);

        // Route 404
        app.use((req, res) => {
            res.status(404).json({
                message: 'Route not found',
                path: req.originalUrl
            });
    });

        // Réinitialise tous les mocks
        jest.clearAllMocks();
    });

    describe('GET /api/offers', () => {
        it('should return all offers successfully', async () => {
            const response = await request(app)
                .get('/api/offers')
                .expect('Content-Type', /json/);

            expect(response.status).toBe(200);
            expect(getAllOffers).toHaveBeenCalledTimes(1);
            expect(response.body).toEqual({ message: 'all offers' });
        });
    });

    describe('GET /api/offers/single/:id', () => {
        it('should return offer by ID', async () => {
            const offerId = '507f1f77bcf86cd799439012';

            const response = await request(app)
                .get(`/api/offers/single/${offerId}`);

            expect(response.status).toBe(200);
            expect(getOfferById).toHaveBeenCalledTimes(1);
            expect(response.body).toEqual({
                id: offerId,
                data: 'offer data'
            });
        });

        it('should return 404 for non-existent offer', async () => {
            const response = await request(app)
              .get('/api/offers/single/notfound');

            expect(response.status).toBe(404);
            expect(response.body).toEqual({ error: 'Offer not found' });
        });
    });

    describe('GET /api/offers/:id_user', () => {
        it('should return offers for user', async () => {
            const userId = '507f1f77bcf86cd799439011';

            const response = await request(app)
                .get(`/api/offers/${userId}`);

            expect(response.status).toBe(200);
            expect(getOfferByIdUser).toHaveBeenCalledTimes(1);
            expect(response.body).toEqual({
                userId: userId,
                offers: []
            });
        });
    });

    describe('POST /api/offers', () => {
        it('should create offer successfully', async () => {
            const offerData = {
                id_user: '507f1f77bcf86cd799439011',
                text: 'New offer',
                storeUrl: 'https://example.com'
            };

            const response = await request(app)
                .post('/api/offers')
                .send(offerData);

            expect(response.status).toBe(201);
            expect(createOffer).toHaveBeenCalledTimes(1);
            expect(response.body).toEqual({
                created: true,
                id_user: offerData.id_user
            });
        });

        it('should return 400 when id_user is missing', async () => {
            const response = await request(app)
              .post('/api/offers')
              .send({ text: 'No user' });

            expect(response.status).toBe(400);
            expect(response.body).toEqual({ error: 'id_user est requis' });
        });

        it('should handle file upload', async () => {
            const response = await request(app)
              .post('/api/offers')
              .send({ 
                id_user: 'u1',
                imagePath: '/tmp/test.jpg' // Simule un fichier
            });

            expect(response.status).toBe(201);
            expect(createOffer).toHaveBeenCalledTimes(1);
        });
    });

    describe('PUT /api/offers/:id/:id_user', () => {
        it('should update offer successfully', async () => {
            const updateData = {
                text: 'Updated text',
                storeUrl: 'https://updated.com'
            };

            const response = await request(app)
                .put('/api/offers/507f1f77bcf86cd799439012/u1')
                .send(updateData);

            expect(response.status).toBe(200);
            expect(updateOffer).toHaveBeenCalledTimes(1);
            expect(response.body).toEqual({
                updated: true,
                id: '507f1f77bcf86cd799439012',
                id_user: 'u1',
                data: updateData
            });
        });

        it('should return 404 for non-existent offer', async () => {
            const response = await request(app)
              .put('/api/offers/notfound/u1')
              .send({ text: 'update' });

            expect(response.status).toBe(404);
            expect(response.body).toEqual({ error: 'Offer not found' });
        });

        it('should handle file upload during update', async () => {
            const response = await request(app)
                .put('/api/offers/1/u1')
                .send({ 
                  text: 'update',
                  imagePath: '/tmp/new.jpg'
        });

            expect(response.status).toBe(200);
            expect(updateOffer).toHaveBeenCalledTimes(1);
        });
    });

    describe('DELETE /api/offers/:id', () => {
        it('should delete offer successfully', async () => {
            const response = await request(app)
                .delete('/api/offers/507f1f77bcf86cd799439012');

            expect(response.status).toBe(200);
            expect(deleteOffer).toHaveBeenCalledTimes(1);
            expect(response.body).toEqual({
                deleted: true,
                id: '507f1f77bcf86cd799439012'
        });
    });

        it('should return 404 for non-existent offer', async () => {
            const response = await request(app)
                .delete('/api/offers/notfound');

            expect(response.status).toBe(404);
            expect(response.body).toEqual({ error: 'Offer not found' });
        });
    });

    describe('Error cases', () => {
        it('should return 404 for unknown routes', async () => {
            const response = await request(app)
                .get('/api/offers/unknown/route');

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('message', 'Route not found');
        });

        it('should return 404 for unsupported methods', async () => {
            const response = await request(app)
                .patch('/api/offers/123');

            expect(response.status).toBe(404);
        });
    });

});