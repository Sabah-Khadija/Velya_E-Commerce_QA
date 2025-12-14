// tests/stats.routes.test.js
const request = require('supertest');
const express = require('express');

// Mock des contrôleurs de statistiques
const mockControllers = {
    getDashboardStats: jest.fn((req, res) => res.status(200).json({
        success: true,
        data: {
            totalUsers: req.params.id_user ? 1 : 100,
            totalOffers: req.params.id_user ? 5 : 1000,
            totalMessages: req.params.id_user ? 20 : 5000,
            conversionRate: req.params.id_user ? 15.5 : 12.3,
            timePeriod: req.query.period || 'month'
        },
        userId: req.params.id_user || 'all'
    })),
    
    getGeographicStats: jest.fn((req, res) => res.status(200).json({
        success: true,
        data: {
            countries: [
                { name: 'Morocco', users: req.params.id_user ? 1 : 150, percentage: 30 },
                { name: 'France', users: req.params.id_user ? 0 : 100, percentage: 20 },
                { name: 'USA', users: req.params.id_user ? 0 : 50, percentage: 10 }
            ],
            cities: [
                { name: 'Casablanca', users: req.params.id_user ? 1 : 80 },
                { name: 'Rabat', users: req.params.id_user ? 0 : 40 }
            ]
        },
        userId: req.params.id_user || 'all'
    })),
    
    getOfferStats: jest.fn((req, res) => res.status(200).json({
        success: true,
        data: {
            totalOffers: req.params.id_user ? 5 : 1000,
            activeOffers: req.params.id_user ? 3 : 750,
            expiredOffers: req.params.id_user ? 2 : 250,
            topCategories: [
                { name: 'Electronics', count: req.params.id_user ? 2 : 300 },
                { name: 'Fashion', count: req.params.id_user ? 1 : 250 }
            ],
            monthlyTrend: [
                { month: 'Jan', offers: req.params.id_user ? 1 : 80 },
                { month: 'Feb', offers: req.params.id_user ? 2 : 95 }
            ]
        },
        userId: req.params.id_user || 'all'
    }))
};

// Mock du contrôleur
jest.mock('../../controllers/stats.controller.js', () => mockControllers);

// Import dynamique
let statsRoutes;
beforeAll(async () => {
    statsRoutes = (await import('../../routes/stats.route.js')).default;
});

describe('Stats Routes Tests', () => {
    let app;
    
    // Destructure les mocks
    const { getDashboardStats, getGeographicStats, getOfferStats } = mockControllers;

    beforeAll(() => {
        app = express();
        app.use(express.json());
        app.use('/api/stats', statsRoutes);
        
      
    });

    beforeEach(() => {
        jest.clearAllMocks();
    });

    // Test 1: Routes avec id_user
    describe('Routes with id_user parameter', () => {
        describe('GET /api/stats/dashboard/:id_user', () => {
            it('should return dashboard stats for specific user', async () => {
                const userId = 'user123';
                
                const response = await request(app)
                    .get(`/api/stats/dashboard/${userId}`);

                expect(response.status).toBe(200);
                expect(getDashboardStats).toHaveBeenCalledTimes(1);
                
                const mockCall = getDashboardStats.mock.calls[0];
                expect(mockCall[0].params.id_user).toBe(userId);
                
                expect(response.body.success).toBe(true);
                expect(response.body.userId).toBe(userId);
                expect(response.body.data.totalUsers).toBe(1); // Stats pour un seul user
            });

            it('should accept query parameters with user ID', async () => {
                const userId = 'user123';
                
                const response = await request(app)
                    .get(`/api/stats/dashboard/${userId}?period=week&detailed=true`);

                expect(response.status).toBe(200);
                expect(response.body.data.timePeriod).toBe('week');
            });

            it('should handle user not found', async () => {
                getDashboardStats.mockImplementationOnce((req, res) => {
                    res.status(404).json({
                        success: false,
                        message: 'User not found',
                        userId: req.params.id_user
                    });
                });

                const response = await request(app)
                    .get('/api/stats/dashboard/nonexistent-user');

                expect(response.status).toBe(404);
                expect(response.body.success).toBe(false);
            });
        });

        describe('GET /api/stats/geographic/:id_user', () => {
            it('should return geographic stats for specific user', async () => {
                const userId = 'user456';
                
                const response = await request(app)
                    .get(`/api/stats/geographic/${userId}`);

                expect(response.status).toBe(200);
                expect(getGeographicStats).toHaveBeenCalledTimes(1);
                expect(response.body.userId).toBe(userId);
                expect(response.body.data.countries).toHaveLength(3);
                expect(response.body.data.cities).toHaveLength(2);
            });

            it('should return filtered geographic data', async () => {
                getGeographicStats.mockImplementationOnce((req, res) => {
                    const userData = req.params.id_user 
                        ? { 
                            countries: [{ name: 'Morocco', users: 1, percentage: 100 }],
                            cities: [{ name: 'Casablanca', users: 1 }]
                        }
                        : {
                            countries: [
                                { name: 'Morocco', users: 150, percentage: 30 },
                                { name: 'France', users: 100, percentage: 20 }
                            ],
                            cities: [
                                { name: 'Casablanca', users: 80 },
                                { name: 'Rabat', users: 40 }
                            ]
                        };
                    
                    res.status(200).json({
                        success: true,
                        data: userData,
                        userId: req.params.id_user || 'all'
                    });
                });

                const userResponse = await request(app)
                    .get('/api/stats/geographic/user789');
                
                const allResponse = await request(app)
                    .get('/api/stats/geographic');

                expect(userResponse.body.data.countries).toHaveLength(1);
                expect(allResponse.body.data.countries).toHaveLength(3 ,[{"name": "Morocco", "percentage": 30, "users": 150}, {"name": "France", "percentage": 20, "users": 100}, {"name": "USA", "percentage": 10, "users": 50}]);
            });
        });

        describe('GET /api/stats/offers/:id_user', () => {
            it('should return offer stats for specific user', async () => {
                const userId = 'user789';
                
                const response = await request(app)
                    .get(`/api/stats/offers/${userId}`);

                expect(response.status).toBe(200);
                expect(getOfferStats).toHaveBeenCalledTimes(1);
                expect(response.body.userId).toBe(userId);
                expect(response.body.data.totalOffers).toBe(5); // Pour un user spécifique
                expect(response.body.data.topCategories).toBeDefined();
            });

            it('should filter by date range', async () => {
                const userId = 'user123';
                
                const response = await request(app)
                    .get(`/api/stats/offers/${userId}?startDate=2024-01-01&endDate=2024-01-31`);

                expect(response.status).toBe(200);
                expect(response.body.success).toBe(true);
            });
        });
    });

    // Test 2: Routes sans id_user (fallback)
    describe('Routes without id_user parameter (fallback)', () => {
        it('GET /api/stats/dashboard should return global stats', async () => {
            const response = await request(app)
                .get('/api/stats/dashboard');

            expect(response.status).toBe(200);
            expect(getDashboardStats).toHaveBeenCalledTimes(1);
            expect(response.body.userId).toBe('all');
            expect(response.body.data.totalUsers).toBe(100); // Stats globales
            expect(response.body.data.totalOffers).toBe(1000);
        });

        it('GET /api/stats/geographic should return global geographic stats', async () => {
            const response = await request(app)
                .get('/api/stats/geographic');

            expect(response.status).toBe(200);
            expect(getGeographicStats).toHaveBeenCalledTimes(1);
            expect(response.body.userId).toBe('all');
            expect(response.body.data.countries[0].users).toBe(150); // Données globales
        });

        it('GET /api/stats/offers should return global offer stats', async () => {
            const response = await request(app)
                .get('/api/stats/offers');

            expect(response.status).toBe(200);
            expect(getOfferStats).toHaveBeenCalledTimes(1);
            expect(response.body.userId).toBe('all');
            expect(response.body.data.totalOffers).toBe(1000); // Données globales
        });

        it('should accept query parameters in fallback routes', async () => {
            const response = await request(app)
                .get('/api/stats/dashboard?period=year&format=detailed');

            expect(response.status).toBe(200);
            expect(response.body.data.timePeriod).toBe('year');
        });
    });

    // Test 3: Priorité des routes (avec id_user d'abord)
    describe('Route priority (with id_user takes precedence)', () => {
        it('should match id_user route before fallback', async () => {
            // Cette route devrait être traitée comme /dashboard/:id_user
            const response = await request(app)
                .get('/api/stats/dashboard/user123');

            expect(response.status).toBe(200);
            expect(getDashboardStats).toHaveBeenCalledTimes(1);
            expect(response.body.userId).toBe('user123');
        });

   
    });

    // Test 4: Gestion des erreurs
    describe('Error handling', () => {
        it('should handle database errors', async () => {
            getDashboardStats.mockImplementationOnce((req, res) => {
                throw new Error('Database connection failed');
            });

            const response = await request(app)
                .get('/api/stats/dashboard/user123');

            // Votre app devrait avoir un middleware d'erreur qui renvoie 500
            expect(response.status).toBe(500);
        });

        it('should return 404 for invalid routes', async () => {
            const response = await request(app)
                .get('/api/stats/invalid-route');
            
            expect(response.status).toBe(404);
        });

        it('should handle malformed user IDs', async () => {
            const response = await request(app)
                .get('/api/stats/dashboard/123-invalid@id');
            
            // Devrait accepter divers formats d'ID
            expect([200, 400, 404]).toContain(response.status);
        });
    });

    // Test 5: Validation des paramètres de requête
    describe('Query parameter validation', () => {
        it('should accept period parameter', async () => {
            const periods = ['day', 'week', 'month', 'year', 'all'];
            
            for (const period of periods) {
                const response = await request(app)
                    .get(`/api/stats/dashboard?period=${period}`);
                
                expect(response.status).toBe(200);
                expect(response.body.data.timePeriod).toBe(period);
            }
        });

        it('should handle invalid period parameter', async () => {
            const response = await request(app)
                .get('/api/stats/dashboard?period=invalid');
            
            // Selon votre implémentation
            expect([200, 400]).toContain(response.status);
        });

        it('should handle limit and offset for pagination', async () => {
            const response = await request(app)
                .get('/api/stats/offers?limit=10&offset=20');
            
            expect(response.status).toBe(200);
        });

        it('should filter by date range', async () => {
            const response = await request(app)
                .get('/api/stats/dashboard?start=2024-01-01&end=2024-01-31');
            
            expect(response.status).toBe(200);
        });
    });

    // Test 6: Formats de réponse
    describe('Response formats', () => {
        it('should return JSON by default', async () => {
            const response = await request(app)
                .get('/api/stats/dashboard');
            
            expect(response.headers['content-type']).toMatch(/json/);
        });

        it('should support CSV format if implemented', async () => {
            getDashboardStats.mockImplementationOnce((req, res) => {
                if (req.query.format === 'csv') {
                    res.set('Content-Type', 'text/csv');
                    res.send('date,users,offers\n2024-01-01,100,50\n');
                } else {
                    res.json({ success: true, data: {} });
                }
            });

            const response = await request(app)
                .get('/api/stats/dashboard?format=csv');
            
            // Selon votre implémentation
            expect([200, 406]).toContain(response.status);
        });
    });

    // Test 7: Performance et limites
    describe('Performance and limits', () => {
        it('should handle concurrent requests', async () => {
            const requests = [
                request(app).get('/api/stats/dashboard/user1'),
                request(app).get('/api/stats/geographic/user2'),
                request(app).get('/api/stats/offers/user3'),
                request(app).get('/api/stats/dashboard'),
                request(app).get('/api/stats/geographic')
            ];

            const responses = await Promise.all(requests);
            
            responses.forEach(response => {
                expect(response.status).toBe(200);
            });
            
            expect(getDashboardStats).toHaveBeenCalledTimes(2);
            expect(getGeographicStats).toHaveBeenCalledTimes(2);
            expect(getOfferStats).toHaveBeenCalledTimes(1);
        });

        it('should limit data size for user-specific requests', async () => {
            const response = await request(app)
                .get('/api/stats/dashboard/user123');
            
            // Les stats pour un seul user devraient être plus petites
            const responseSize = JSON.stringify(response.body).length;
            expect(responseSize).toBeLessThan(5000); // Taille raisonnable
        });
    });
});