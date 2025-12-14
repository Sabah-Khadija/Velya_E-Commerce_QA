// tests/excel.routes.simple.test.js
const request = require('supertest');
const express = require('express');

// Mocks simples
const mockControllers = {
    importData: jest.fn((req, res) => res.json({ imported: true }))
};

const mockMulter = {
    single: jest.fn(() => (req, res, next) => {
        if (req.get('Content-Type')?.includes('multipart/form-data')) {
            req.file = {
                originalname: 'test.xlsx',
                mimetype: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                size: 1024
            };
        }
        next();
    })
};

jest.mock('../../controllers/excel.controller.js', () => mockControllers);
jest.mock('multer', () => {
    const multer = () => mockMulter;
    multer.diskStorage = jest.fn();
    return multer;
});

let excelRoutes;
beforeAll(async () => {
    excelRoutes = (await import('../../routes/excel.routes.js')).default;
});

describe('Excel Routes - Simple Tests', () => {
    let app;
    
    beforeAll(() => {
        app = express();
        app.use(express.json());
        app.use('/api/excel', excelRoutes);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    test('POST /api/excel/import works', async () => {
        const response = await request(app)
            .post('/api/excel/import')
            .attach('file', Buffer.from('test'), 'data.xlsx');
        
        expect(response.status).toBe(200);
        expect(mockControllers.importData).toHaveBeenCalled();
        expect(mockMulter.single).toHaveBeenCalledWith('file');
    });

    test('GET /api/excel/import returns 404', async () => {
        const response = await request(app).get('/api/excel/import');
        expect(response.status).toBe(404);
    });

    test('POST without file handles gracefully', async () => {
        const response = await request(app)
            .post('/api/excel/import')
            .send({});
        
        // Selon votre implémentation
        expect([200, 400, 422]).toContain(response.status);
    });
});



// Mock simple
const mockGetData = jest.fn((req, res) => res.json({ 
    user: req.params.id_user, 
    data: 'test' 
}));

jest.mock('../../controllers/data.controller.js', () => ({
    getData: mockGetData
}));

let dataRoutes;
beforeAll(async () => {
    dataRoutes = (await import('../../routes/data.routes.js')).default;
});

describe('Data Routes - Simple Tests', () => {
    let app;
    
    beforeAll(() => {
        app = express();
        app.use('/data', dataRoutes);
    });

    afterEach(() => {
        mockGetData.mockClear();
    });

    test('GET /data/afficher/:id_user works', async () => {
        const response = await request(app)
            .get('/data/afficher/user123');
        
        expect(response.status).toBe(200);
        expect(mockGetData).toHaveBeenCalled();
        expect(response.body.user).toBe('user123');
    });

    test('Other HTTP methods return 404', async () => {
        const methods = ['POST', 'PUT', 'DELETE', 'PATCH'];
        
        for (const method of methods) {
            const response = await request(app)[method.toLowerCase()]('/data/afficher/user123');
            expect(response.status).toBe(404);
        }
    });

    test('Other routes return 404', async () => {
        const response = await request(app)
            .get('/data/other-route');
        
        expect(response.status).toBe(404);
    });
});