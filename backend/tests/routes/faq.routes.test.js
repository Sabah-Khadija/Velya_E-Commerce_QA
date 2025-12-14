// tests/faq.routes.simple.test.js
const request = require('supertest');
const express = require('express');

// Setup minimal
const mockControllers = {
    createFAQ: jest.fn((req, res) => res.status(201).json({ created: true })),
    getFAQsByUserId: jest.fn((req, res) => res.json({ user: req.params.id_user })),
    updateFAQ: jest.fn((req, res) => res.json({ updated: true })),
    deleteFAQ: jest.fn((req, res) => res.json({ deleted: true }))
};

jest.mock('../../controllers/faq.controller.js', () => mockControllers);

let faqRoutes ;
beforeAll(async () => {
    faqRoutes = (await import('../../routes/faq.routes.js')).default;
});

describe('FAQ Routes - Quick Tests', () => {
    let app;
    
    beforeAll(() => {
        app = express();
        app.use(express.json());
        app.use('/api/faqs', faqRoutes);
    });

    test('POST /api/faqs should create FAQ', async () => {
        const response = await request(app)
            .post('/api/faqs')
            .send({ 
                id_user: 'user1', 
                question: 'Test?', 
                answer: 'Test answer' 
            });
        
        expect(response.status).toBe(201);
        expect(mockControllers.createFAQ).toHaveBeenCalled();
    });

    test('GET /api/faqs/:id_user should return user FAQs', async () => {
        const response = await request(app).get('/api/faqs/user1');
        expect(response.status).toBe(200);
        expect(mockControllers.getFAQsByUserId).toHaveBeenCalled();
    });

    test('PUT /api/faqs/:id/:id_user should update FAQ', async () => {
        const response = await request(app)
            .put('/api/faqs/faq1/user1')
            .send({ question: 'Updated?' });
        
        expect(response.status).toBe(200);
        expect(mockControllers.updateFAQ).toHaveBeenCalled();
    });

    test('DELETE /api/faqs/:id should delete FAQ', async () => {
        const response = await request(app).delete('/api/faqs/faq1');
        expect(response.status).toBe(200);
        expect(mockControllers.deleteFAQ).toHaveBeenCalled();
    });
});