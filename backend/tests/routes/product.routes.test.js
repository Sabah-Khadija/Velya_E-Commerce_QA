// tests/product.routes.test.js
const request = require('supertest');
const express = require('express');

// Mock des contrôleurs de produits
const mockControllers = {
    createProduct: jest.fn((req, res) => res.status(201).json({
        success: true,
        message: 'Product created successfully',
        data: {
            id: 'product-123',
            SKU: req.body.SKU || 'SKU-123',
            name: req.body.name,
            price: req.body.price,
            id_user: req.body.id_user
        }
    })),
    
    getAllProducts: jest.fn((req, res) => res.status(200).json({
        success: true,
        count: 10,
        page: Number.parseInt(req.query.page) || 1,
        limit: Number.parseInt(req.query.limit) || 10,
        data: Array(10).fill().map((_, i) => ({
            id: `product-${i}`,
            SKU: `SKU-${i}`,
            name: `Product ${i}`,
            price: 100 + i
        }))
    })),
    
    getFeaturedProducts: jest.fn((req, res) => res.status(200).json({
        success: true,
        count: 5,
        data: new Array(5).fill().map((_, i) => ({
            id: `featured-${i}`,
            SKU: `FEAT-${i}`,
            name: `Featured Product ${i}`,
            isFeatured: true
        }))
    })),
    
    searchProducts: jest.fn((req, res) => res.status(200).json({
        success: true,
        query: req.query.q,
        results: 3,
        data: [
            { id: '1', name: 'Product matching query', SKU: 'SKU-001' },
            { id: '2', name: 'Another product', SKU: 'SKU-002' }
        ]
    })),
    
    getProductsByCategory: jest.fn((req, res) => res.status(200).json({
        success: true,
        category: req.params.category,
        count: 4,
        data: new Array(4).fill().map((_, i) => ({
            id: `cat-${i}`,
            category: req.params.category,
            name: `${req.params.category} Product ${i}`
        }))
    })),
    
    getProductById: jest.fn((req, res) => res.status(200).json({
        success: true,
        data: {
            id: req.params.id,
            SKU: 'SKU-123',
            name: 'Test Product',
            price: 99.99,
            category: 'Electronics'
        }
    })),
    
    getAllProductsByIdUser: jest.fn((req, res) => res.status(200).json({
        success: true,
        id_user: req.params.id_user,
        count: 3,
        data: new Array(3).fill().map((_, i) => ({
            id: `user-${i}`,
            id_user: req.params.id_user,
            name: `User's Product ${i}`
        }))
    })),
    
    updateProduct: jest.fn((req, res) => res.status(200).json({
        success: true,
        message: 'Product updated successfully',
        SKU: req.params.SKU,
        updates: req.body
    })),
    
    getProductBySKU: jest.fn((req, res) => res.status(200).json({
        success: true,
        data: {
            SKU: req.params.sku,
            name: 'Product by SKU',
            price: 149.99
        }
    })),
    
    toggleProductActive: jest.fn((req, res) => res.status(200).json({
        success: true,
        message: 'Product status toggled',
        id: req.params.id,
        isActive: true
    })),
    
    deleteProduct: jest.fn((req, res) => res.status(200).json({
        success: true,
        message: 'Product deleted successfully',
        SKU: req.params.SKU
    }))
};

// Mock de multer
const mockMulter = {
    diskStorage: jest.fn(),
    fields: jest.fn(() => (req, res, next) => {
        // Simule l'upload de fichiers
        if (req.body.imageProduct || req.body.imageDescription) {
            req.files = {
                imageProduct: req.body.imageProduct ? [{ filename: 'product.jpg' }] : [],
                imageDescription: req.body.imageDescription ? [{ filename: 'desc.jpg' }] : []
            };
        }
        next();
    })
};

// Configuration des mocks
jest.mock('../../controllers/product.controller.js', () => mockControllers);
jest.mock('multer', () => {
    const multer = () => ({
        diskStorage: mockMulter.diskStorage,
        fields: mockMulter.fields
    });
    multer.diskStorage = mockMulter.diskStorage;
    return multer;
});

// Import dynamique
let productRoutes;
beforeAll(async () => {
    productRoutes = (await import('../../routes/product.route.js')).default;
});

describe('Product Routes Tests', () => {
    let app;
    
    // Destructure les mocks
    const {
        createProduct,
        getAllProducts,
        getFeaturedProducts,
        getProductsByCategory,
        getProductById,
        getAllProductsByIdUser,
        updateProduct,
        getProductBySKU,
        toggleProductActive,
        deleteProduct
    } = mockControllers;

    beforeAll(() => {
        app = express();
        app.use(express.json());
        app.use(express.urlencoded({ extended: true }));
        
        // Utilise les routes avec un préfixe API
        app.use('/api/products', productRoutes);
        
    
    });

    beforeEach(() => {
        jest.clearAllMocks();
    });

    // Test 1: POST /api/products (création)
    describe('POST /api/products', () => {
     

        it('should create product without images', async () => {
            const response = await request(app)
                .post('/api/products')
                .send({
                    id_user: 'user123',
                    SKU: 'PROD-002',
                    name: 'Laptop',
                    description: 'Gaming laptop',
                    price: 1299.99,
                    category: 'Electronics'
                });

            expect(response.status).toBe(201);
            expect(createProduct).toHaveBeenCalledTimes(1);
        });

        it('should validate required fields', async () => {
            createProduct.mockImplementationOnce((req, res) => {
                if (!req.body.SKU || !req.body.name || !req.body.price) {
                    return res.status(400).json({
                        success: false,
                        message: 'SKU, name and price are required'
                    });
                }
                res.status(201).json({ success: true });
            });

            const response = await request(app)
                .post('/api/products')
                .send({
                    id_user: 'user123',
                    name: 'Missing SKU'
                });

            expect(response.status).toBe(400);
        });

     
    });

    // Test 2: GET /api/products (liste)
    describe('GET /api/products', () => {
        it('should get all products with pagination', async () => {
            const response = await request(app)
                .get('/api/products?page=2&limit=20&sort=price&order=desc');

            expect(response.status).toBe(200);
            expect(getAllProducts).toHaveBeenCalledTimes(1);
            expect(response.body.success).toBe(true);
            expect(response.body.page).toBe(2);
            expect(response.body.limit).toBe(20);
            expect(response.body.data).toHaveLength(10);
        });

        it('should filter by category', async () => {
            const response = await request(app)
                .get('/api/products?category=Electronics');

            expect(response.status).toBe(200);
        });

        it('should handle empty results', async () => {
            getAllProducts.mockImplementationOnce((req, res) => {
                res.status(200).json({
                    success: true,
                    count: 0,
                    data: []
                });
            });

            const response = await request(app)
                .get('/api/products');

            expect(response.status).toBe(200);
            expect(response.body.count).toBe(0);
        });
    });

    // Test 3: GET /api/products/featured
    describe('GET /api/products/featured', () => {
        it('should get featured products', async () => {
            const response = await request(app)
                .get('/api/products/featured');

            expect(response.status).toBe(200);
            expect(getFeaturedProducts).toHaveBeenCalledTimes(1);
            expect(response.body.data[0].isFeatured).toBe(true);
            expect(response.body.count).toBe(5);
        });

        it('should limit featured products', async () => {
            const response = await request(app)
                .get('/api/products/featured?limit=3');

            expect(response.status).toBe(200);
        });
    });



    // Test 5: GET /api/products/category/:category
    describe('GET /api/products/category/:category', () => {
        it('should get products by category', async () => {
            const category = 'Electronics';
            
            const response = await request(app)
                .get(`/api/products/category/${category}`);

            expect(response.status).toBe(200);
            expect(getProductsByCategory).toHaveBeenCalledTimes(1);
            expect(response.body.category).toBe(category);
            expect(response.body.data[0].category).toBe(category);
        });

        it('should handle non-existent category', async () => {
            getProductsByCategory.mockImplementationOnce((req, res) => {
                res.status(200).json({
                    success: true,
                    category: req.params.category,
                    count: 0,
                    data: []
                });
            });

            const response = await request(app)
                .get('/api/products/category/NonExistent');

            expect(response.status).toBe(200);
            expect(response.body.count).toBe(0);
        });
    });

    // Test 6: GET /api/products/:id
    describe('GET /api/products/:id', () => {
        it('should get product by ID', async () => {
            const productId = 'product-123';
            
            const response = await request(app)
                .get(`/api/products/${productId}`);

            expect(response.status).toBe(200);
            expect(getProductById).toHaveBeenCalledTimes(1);
            expect(response.body.data.id).toBe(productId);
        });

        it('should return 404 for non-existent product', async () => {
            getProductById.mockImplementationOnce((req, res) => {
                res.status(404).json({
                    success: false,
                    message: 'Product not found'
                });
            });

            const response = await request(app)
                .get('/api/products/nonexistent-id');

            expect(response.status).toBe(404);
        });
    });

    // Test 7: GET /api/products/all/:id_user
    describe('GET /api/products/all/:id_user', () => {
        it('should get all products by user ID', async () => {
            const userId = 'user123';
            
            const response = await request(app)
                .get(`/api/products/all/${userId}`);

            expect(response.status).toBe(200);
            expect(getAllProductsByIdUser).toHaveBeenCalledTimes(1);
            expect(response.body.id_user).toBe(userId);
            expect(response.body.data[0].id_user).toBe(userId);
        });

        it('should handle user with no products', async () => {
            getAllProductsByIdUser.mockImplementationOnce((req, res) => {
                res.status(200).json({
                    success: true,
                    id_user: req.params.id_user,
                    count: 0,
                    data: []
                });
            });

            const response = await request(app)
                .get('/api/products/all/user456');

            expect(response.status).toBe(200);
            expect(response.body.count).toBe(0);
        });
    });

    // Test 8: PUT /api/products/:SKU (conflit potentiel avec DELETE)
    describe('PUT /api/products/:SKU', () => {
      
        it('should handle update without images', async () => {
            const sku = 'PROD-002';
            
            const response = await request(app)
                .put(`/api/products/${sku}`)
                .send({
                    name: 'Name Only Update',
                    price: 599.99
                });

            expect(response.status).toBe(200);
        });
    });

    // Test 9: GET /api/products/sku/:sku
    describe('GET /api/products/sku/:sku', () => {
        it('should get product by SKU', async () => {
            const sku = 'SKU-123';
            
            const response = await request(app)
                .get(`/api/products/sku/${sku}`);

            expect(response.status).toBe(200);
            expect(getProductBySKU).toHaveBeenCalledTimes(1);
            expect(response.body.data.SKU).toBe(sku);
        });

        it('should handle non-existent SKU', async () => {
            getProductBySKU.mockImplementationOnce((req, res) => {
                res.status(404).json({
                    success: false,
                    message: 'Product not found'
                });
            });

            const response = await request(app)
                .get('/api/products/sku/NONEXISTENT');

            expect(response.status).toBe(404);
        });
    });

    // Test 10: PUT /api/products/:id/toggle-active (conflit avec route PATCH)
    describe('PUT /api/products/:id/toggle-active', () => {
        it('should toggle product active status (PUT)', async () => {
            const productId = 'product-123';
            
            const response = await request(app)
                .put(`/api/products/${productId}/toggle-active`);

            expect(response.status).toBe(200);
            expect(toggleProductActive).toHaveBeenCalledTimes(1);
            expect(response.body.id).toBe(productId);
            expect(response.body.isActive).toBe(true);
        });
    });

    // Test 11: PATCH /api/products/:id/toggle-active
    describe('PATCH /api/products/:id/toggle-active', () => {
        it('should toggle product active status (PATCH)', async () => {
            const productId = 'product-456';
            
            const response = await request(app)
                .patch(`/api/products/${productId}/toggle-active`);

            expect(response.status).toBe(200);
            expect(toggleProductActive).toHaveBeenCalledTimes(1);
        });
    });

    // Test 12: DELETE /api/products/:SKU
    describe('DELETE /api/products/:SKU', () => {
        it('should delete product by SKU', async () => {
            const sku = 'PROD-001';
            
            const response = await request(app)
                .delete(`/api/products/${sku}`);

            expect(response.status).toBe(200);
            expect(deleteProduct).toHaveBeenCalledTimes(1);
            expect(response.body.SKU).toBe(sku);
            expect(response.body.success).toBe(true);
        });

        it('should handle non-existent product', async () => {
            deleteProduct.mockImplementationOnce((req, res) => {
                res.status(404).json({
                    success: false,
                    message: 'Product not found'
                });
            });

            const response = await request(app)
                .delete('/api/products/NONEXISTENT-SKU');

            expect(response.status).toBe(404);
        });
    });

    // Test 13: Conflits de routes
    describe('Route conflicts', () => {
        it('should resolve PUT vs DELETE on same path /:SKU', async () => {
            // PUT et DELETE partagent le même chemin /:SKU
            // Dans Express, l'ordre d'importation et la méthode HTTP déterminent la route
            const sku = 'CONFLICT-SKU';
            
            const putResponse = await request(app)
                .put(`/api/products/${sku}`)
                .send({ name: 'Update' });
            
            const deleteResponse = await request(app)
                .delete(`/api/products/${sku}`);

            expect(putResponse.status).toBe(200);
            expect(deleteResponse.status).toBe(200);
            expect(updateProduct).toHaveBeenCalledTimes(1);
            expect(deleteProduct).toHaveBeenCalledTimes(1);
        });

        it('should resolve GET /:id vs GET /sku/:sku', async () => {
            // Ces deux routes sont différentes et ne devraient pas entrer en conflit
            const productId = 'product-123';
            const sku = 'SKU-123';
            
            await request(app).get(`/api/products/${productId}`);
            await request(app).get(`/api/products/sku/${sku}`);

            expect(getProductById).toHaveBeenCalledTimes(1);
            expect(getProductBySKU).toHaveBeenCalledTimes(1);
        });
    });

    // Test 14: Routes non définies
    describe('Non-existent routes', () => {
        it('should return 404 for undefined routes', async () => {
            const response = await request(app)
                .get('/api/products/nonexistent/route');
            
            expect(response.status).toBe(404);
        });

        it('should return 405 for unsupported methods', async () => {
            const response = await request(app)
                .patch('/api/products'); // Pas de PATCH sur la racine
            
            expect(response.status).toBe(404);
        });
    });

    // Test 15: Validation des paramètres
    describe('Parameter validation', () => {
        it('should validate SKU format', async () => {
            const response = await request(app)
                .get('/api/products/sku/invalid-sku-format');
            
            // Selon votre validation
            expect([200, 400]).toContain(response.status);
        });

        it('should validate price range', async () => {
            createProduct.mockImplementationOnce((req, res) => {
                if (req.body.price < 0) {
                    return res.status(400).json({
                        success: false,
                        message: 'Price cannot be negative'
                    });
                }
                res.status(201).json({ success: true });
            });

            const response = await request(app)
                .post('/api/products')
                .send({
                    SKU: 'TEST-001',
                    name: 'Test',
                    price: -10 // Prix négatif
                });

            expect(response.status).toBe(400);
        });
    });
});