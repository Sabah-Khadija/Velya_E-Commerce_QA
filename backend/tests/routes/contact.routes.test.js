const request = require('supertest');
const express = require('express');

// Setup minimal du mock
const mockControllers = {
    handleContact: jest.fn((req, res) => res.status(200).json({ 
        success: true, 
        message: 'Message sent successfully' 
    }))
};

jest.mock('../../controllers/contact.controller.js', () => mockControllers);

// Import dynamique pour ES6 module
let contactRoutes;
beforeAll(async () => {
    contactRoutes = (await import('../../routes/contact.route.js')).default;
});

describe('Contact Routes - Quick Tests', () => {
    let app;
    
    beforeAll(() => {
        app = express();
        app.use(express.json());
        app.use('/api/contact', contactRoutes);
    });

    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('POST /api/contact should handle contact form submission', async () => {
        const contactData = {
            name: 'John Doe',
            email: 'john@example.com',
            message: 'I need help with...'
        };

        const response = await request(app)
            .post('/api/contact')
            .send(contactData);
        
        expect(response.status).toBe(200);
        expect(mockControllers.handleContact).toHaveBeenCalledTimes(1);
        
        // Vérifie que les données sont passées au contrôleur
        const mockCall = mockControllers.handleContact.mock.calls[0];
        expect(mockCall[0].body).toEqual(contactData);
        
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe('Message sent successfully');
    });

    test('POST /api/contact should return 400 for missing required fields', async () => {
        // Simule une erreur de validation
        mockControllers.handleContact.mockImplementationOnce((req, res) => {
            res.status(400).json({
                success: false,
                message: 'Name, email, and message are required'
            });
        });

        const response = await request(app)
            .post('/api/contact')
            .send({ name: 'John' }); // Données incomplètes

        expect(response.status).toBe(400);
        expect(response.body.success).toBe(false);
        expect(mockControllers.handleContact).toHaveBeenCalledTimes(1);
    });

    test('POST /api/contact should validate email format', async () => {
        mockControllers.handleContact.mockImplementationOnce((req, res) => {
            res.status(400).json({
                success: false,
                message: 'Invalid email format'
            });
        });

        const response = await request(app)
            .post('/api/contact')
            .send({
                name: 'John',
                email: 'invalid-email',
                message: 'Test'
            });

        expect(response.status).toBe(400);
        expect(response.body.success).toBe(false);
    });

    test('POST /api/contact should handle server errors', async () => {
        mockControllers.handleContact.mockImplementationOnce((req, res) => {
            res.status(500).json({
                success: false,
                message: 'Internal server error'
            });
        });

        const response = await request(app)
            .post('/api/contact')
            .send({
                name: 'John',
                email: 'john@example.com',
                message: 'Test'
            });

        expect(response.status).toBe(500);
        expect(response.body.success).toBe(false);
    });

    test('Other HTTP methods should return 404', async () => {
        const testMethods = ['GET', 'PUT', 'DELETE', 'PATCH'];
        
        for (const method of testMethods) {
            const response = await request(app)[method.toLowerCase()]('/api/contact');
            expect(response.status).toBe(404);
        }
    });

    test('POST to wrong path should return 404', async () => {
        const response = await request(app)
            .post('/api/contact/wrong-path');
        
        expect(response.status).toBe(404);
    });
});