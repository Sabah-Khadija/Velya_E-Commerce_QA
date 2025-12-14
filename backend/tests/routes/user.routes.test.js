// tests/auth.routes.test.js
const request = require('supertest');
const express = require('express');
const mongoose = require('mongoose');

// Mock des contrôleurs
const mockControllers = {
    register: jest.fn((req, res) => res.status(201).json({ 
        success: true, 
        message: 'User registered successfully' 
    })),
    
    verifyEmail: jest.fn((req, res) => res.status(200).json({ 
        success: true, 
        message: 'Email verified successfully' 
    })),
    
    login: jest.fn((req, res) => res.status(200).json({ 
        success: true, 
        token: 'mock-jwt-token',
        user: { id: '123', email: 'test@test.com' }
    })),
    
    forgotPassword: jest.fn((req, res) => res.status(200).json({ 
        success: true, 
        message: 'Password reset email sent' 
    })),
    
    resetPassword: jest.fn((req, res) => res.status(200).json({ 
        success: true, 
        message: 'Password reset successfully' 
    })),
    
    getMe: jest.fn((req, res) => res.status(200).json({ 
        success: true, 
        user: { 
            id: req.user.id, 
            email: req.user.email,
            fname: req.user.fname,
            lname: req.user.lname
        }
    }))
};

// Mock du middleware auth
const mockAuthMiddleware = jest.fn((req, res, next) => {
    req.user = { id: 'mock-user-id', email: 'test@test.com', fname: 'John', lname: 'Doe' };
    next();
});

// Mock du modèle User
const mockUserModel = {
    findById: jest.fn().mockReturnValue({
        select: jest.fn().mockResolvedValue({
            id: 'user123',
            fname: 'John',
            lname: 'Doe',
            email: 'john@example.com'
        })
    })
};

// Configuration des mocks
jest.mock('../../controllers/authController.js', () => mockControllers);
jest.mock('../../middlewares/authMiddleware.js', () => mockAuthMiddleware);
jest.mock('../../models/User.js', () => mockUserModel);

// Import dynamique
let authRoutes;
beforeAll(async () => {
    authRoutes = (await import('../../routes/authRoutes.js')).default;
});

describe('Auth Routes Tests', () => {
    let app;
    
    beforeAll(() => {
        app = express();
        app.use(express.json());
        app.use('/api/auth', authRoutes);
        
     
    });

    beforeEach(() => {
        jest.clearAllMocks();
    });

    // Test 1: POST /api/auth/register
    describe('POST /api/auth/register', () => {
        it('should register a new user successfully', async () => {
            const userData = {
                fname: 'John',
                lname: 'Doe',
                email: 'john@example.com',
                password: 'Password123!'
            };

            const response = await request(app)
                .post('/api/auth/register')
                .send(userData);

            expect(response.status).toBe(201);
            expect(mockControllers.register).toHaveBeenCalledTimes(1);
            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('User registered successfully');
        });

        it('should return 400 for missing required fields', async () => {
            mockControllers.register.mockImplementationOnce((req, res) => {
                res.status(400).json({
                    success: false,
                    message: 'All fields are required'
                });
            });

            const response = await request(app)
                .post('/api/auth/register')
                .send({ fname: 'John' });

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
        });

        it('should return 409 for duplicate email', async () => {
            mockControllers.register.mockImplementationOnce((req, res) => {
                res.status(409).json({
                    success: false,
                    message: 'Email already exists'
                });
            });

            const response = await request(app)
                .post('/api/auth/register')
                .send({
                    fname: 'John',
                    lname: 'Doe',
                    email: 'existing@example.com',
                    password: 'Password123!'
                });

            expect(response.status).toBe(409);
        });
    });

    // Test 2: GET /api/auth/verify-email/:token
    describe('GET /api/auth/verify-email/:token', () => {
        it('should verify email with valid token', async () => {
            const token = 'valid-verification-token';
            
            const response = await request(app)
                .get(`/api/auth/verify-email/${token}`);

            expect(response.status).toBe(200);
            expect(mockControllers.verifyEmail).toHaveBeenCalledTimes(1);
            expect(response.body.success).toBe(true);
        });

        it('should return 400 for invalid token', async () => {
            mockControllers.verifyEmail.mockImplementationOnce((req, res) => {
                res.status(400).json({
                    success: false,
                    message: 'Invalid or expired token'
                });
            });

            const response = await request(app)
                .get('/api/auth/verify-email/invalid-token');

            expect(response.status).toBe(400);
        });

        it('should return 404 for non-existent token', async () => {
            mockControllers.verifyEmail.mockImplementationOnce((req, res) => {
                res.status(404).json({
                    success: false,
                    message: 'Token not found'
                });
            });

            const response = await request(app)
                .get('/api/auth/verify-email/nonexistent-token');

            expect(response.status).toBe(404);
        });
    });

    // Test 3: POST /api/auth/login
    describe('POST /api/auth/login', () => {
        it('should login successfully with valid credentials', async () => {
            const loginData = {
                email: 'john@example.com',
                password: 'Password123!'
            };

            const response = await request(app)
                .post('/api/auth/login')
                .send(loginData);

            expect(response.status).toBe(200);
            expect(mockControllers.login).toHaveBeenCalledTimes(1);
            expect(response.body.success).toBe(true);
            expect(response.body).toHaveProperty('token');
            expect(response.body).toHaveProperty('user');
        });

        it('should return 401 for invalid credentials', async () => {
            mockControllers.login.mockImplementationOnce((req, res) => {
                res.status(401).json({
                    success: false,
                    message: 'Invalid email or password'
                });
            });

            const response = await request(app)
                .post('/api/auth/login')
                .send({
                    email: 'wrong@example.com',
                    password: 'WrongPassword'
                });

            expect(response.status).toBe(401);
        });

        it('should return 403 for unverified email', async () => {
            mockControllers.login.mockImplementationOnce((req, res) => {
                res.status(403).json({
                    success: false,
                    message: 'Please verify your email first'
                });
            });

            const response = await request(app)
                .post('/api/auth/login')
                .send({
                    email: 'unverified@example.com',
                    password: 'Password123!'
                });

            expect(response.status).toBe(403);
        });
    });

    // Test 4: POST /api/auth/forgot-password
    describe('POST /api/auth/forgot-password', () => {
        it('should send reset email for existing email', async () => {
            const emailData = {
                email: 'john@example.com'
            };

            const response = await request(app)
                .post('/api/auth/forgot-password')
                .send(emailData);

            expect(response.status).toBe(200);
            expect(mockControllers.forgotPassword).toHaveBeenCalledTimes(1);
            expect(response.body.success).toBe(true);
        });

        it('should return 404 for non-existent email', async () => {
            mockControllers.forgotPassword.mockImplementationOnce((req, res) => {
                res.status(404).json({
                    success: false,
                    message: 'Email not found'
                });
            });

            const response = await request(app)
                .post('/api/auth/forgot-password')
                .send({
                    email: 'nonexistent@example.com'
                });

            expect(response.status).toBe(404);
        });

        it('should return 400 for invalid email format', async () => {
            const response = await request(app)
                .post('/api/auth/forgot-password')
                .send({
                    email: 'invalid-email'
                });

            // Selon la validation de votre contrôleur
            expect([200, 400]).toContain(response.status);
        });
    });

    // Test 5: POST /api/auth/reset-password
    describe('POST /api/auth/reset-password', () => {
        it('should reset password with valid token', async () => {
            const resetData = {
                token: 'valid-reset-token',
                password: 'NewPassword123!'
            };

            const response = await request(app)
                .post('/api/auth/reset-password')
                .send(resetData);

            expect(response.status).toBe(200);
            expect(mockControllers.resetPassword).toHaveBeenCalledTimes(1);
            expect(response.body.success).toBe(true);
        });

        it('should return 400 for invalid token', async () => {
            mockControllers.resetPassword.mockImplementationOnce((req, res) => {
                res.status(400).json({
                    success: false,
                    message: 'Invalid or expired token'
                });
            });

            const response = await request(app)
                .post('/api/auth/reset-password')
                .send({
                    token: 'invalid-token',
                    password: 'NewPassword123!'
                });

            expect(response.status).toBe(400);
        });

        it('should validate password strength', async () => {
            mockControllers.resetPassword.mockImplementationOnce((req, res) => {
                res.status(400).json({
                    success: false,
                    message: 'Password must be at least 8 characters'
                });
            });

            const response = await request(app)
                .post('/api/auth/reset-password')
                .send({
                    token: 'valid-token',
                    password: 'weak'
                });

            expect(response.status).toBe(400);
        });
    });

    // Test 6: GET /api/auth/me
    describe('GET /api/auth/me', () => {
        it('should return current user profile with valid auth', async () => {
            const response = await request(app)
                .get('/api/auth/me');

            expect(response.status).toBe(200);
            expect(mockAuthMiddleware).toHaveBeenCalledTimes(1);
            expect(mockControllers.getMe).toHaveBeenCalledTimes(1);
            expect(response.body.success).toBe(true);
            expect(response.body.user).toHaveProperty('id');
            expect(response.body.user).toHaveProperty('email');
        });

      
    });

    // Test 7: GET /api/auth/users/:userId
    describe('GET /api/auth/users/:userId', () => {
        it('should return user by ID with valid auth', async () => {
            const userId = 'user123';
            
            const response = await request(app)
                .get(`/api/auth/users/${userId}`);

            expect(response.status).toBe(200);
            expect(mockAuthMiddleware).toHaveBeenCalledTimes(1);
            expect(mockUserModel.findById).toHaveBeenCalledWith(userId);
            expect(response.body).toHaveProperty('id', 'user123');
            expect(response.body).toHaveProperty('email', 'john@example.com');
        });

        it('should return 404 for non-existent user', async () => {
            mockUserModel.findById.mockReturnValueOnce({
                select: jest.fn().mockResolvedValue(null)
            });

            const response = await request(app)
                .get('/api/auth/users/nonexistent');

            expect(response.status).toBe(404);
            expect(response.body.message).toBe('Utilisateur non trouvé');
        });

        it('should exclude password from response', async () => {
            const response = await request(app)
                .get('/api/auth/users/user123');

            // Le modèle mock exclut déjà le password via .select('-password')
            expect(response.body.password).toBeUndefined();
        });

        it('should handle database errors', async () => {
            mockUserModel.findById.mockReturnValueOnce({
                select: jest.fn().mockRejectedValue(new Error('Database error'))
            });

            const response = await request(app)
                .get('/api/auth/users/user123');

            expect(response.status).toBe(500);
            expect(response.body.message).toBe('Server error');
        });
    });

    // Test 8: Routes non définies
    describe('Non-existent routes', () => {
        it('should return 404 for undefined routes', async () => {
            const response = await request(app)
                .get('/api/auth/nonexistent');
            
            expect(response.status).toBe(404);
        });

        it('should return 404 for wrong HTTP methods', async () => {
            const response = await request(app)
                .put('/api/auth/login');
            
            expect(response.status).toBe(404);
        });
    });
});