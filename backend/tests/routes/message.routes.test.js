const request = require('supertest');
const express = require('express');

// Setup minimal
const mockControllers = {
    getAllMessages: jest.fn((req, res) => res.json({ messages: [] })),
    getMessagesByUserId: jest.fn((req, res) => res.json({ user: req.params.id_user })),
    createMessage: jest.fn((req, res) => res.status(201).json({ created: true })),
    updateMessage: jest.fn((req, res) => res.json({ updated: true })),
    deleteMessage: jest.fn((req, res) => res.json({ deleted: true }))
};

jest.mock('../../controllers/message.controller.js', () => mockControllers);

let messageRoutes ;
beforeAll(async () => {
    messageRoutes = (await import('../../routes/message.route.js')).default;
});

describe('Message Routes - Basic Tests', () => {
    let app;
    
    beforeAll(() => {
        app = express();
        app.use(express.json());
        app.use(express.urlencoded({ extended: true }));
        app.use('/api/messages', messageRoutes);
    });

    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('GET /messages should return all messages', async () => {
        const response = await request(app).get('/api/messages');
        expect(response.status).toBe(200);
        expect(mockControllers.getAllMessages).toHaveBeenCalled();
    });

    test('POST /messages should create message', async () => {
        const response = await request(app)
            .post('/api/messages')
            .send({ title: 'Hello', content: 'Hello' });
        
        expect(response.status).toBe(201);
        expect(mockControllers.createMessage).toHaveBeenCalled();
    });

    test('GET /messages/:id_user should get user messages', async () => {
        const response = await request(app).get('/api/messages/user123');
        expect(response.status).toBe(200);
        expect(mockControllers.getMessagesByUserId).toHaveBeenCalled();
    });

    test('PUT /messages/:id/:id_user should update message', async () => {
        const response = await request(app)
            .put('/api/messages/msg123/user123')
            .send({ title: 'Updated', content: 'Updated' });
        
        expect(response.status).toBe(200);
        expect(mockControllers.updateMessage).toHaveBeenCalled();
    });

    test('DELETE /messages/:id should delete message', async () => {
        const response = await request(app).delete('/api/messages/msg123');
        expect(response.status).toBe(200);
        expect(mockControllers.deleteMessage).toHaveBeenCalled();
    });
});