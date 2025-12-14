// tests/openrouter.service.test.js
// tests/openrouter.service.test.js
// tests/openrouter.service.test.js
const FAQ = require('../models/faq.model.js');
const Confirmer = require('../models/Confirmer.model.js');

// IMPORTANT: Créer les mocks AVANT d'importer le service
jest.mock('../models/faq.model.js', () => ({
    findOne: jest.fn(),
    find: jest.fn()
}));

jest.mock('../models/Client.model.js', () => ({
    findOne: jest.fn()
}));

jest.mock('../models/Confirmer.model.js', () => ({
    find: jest.fn()
}));

// Mock axios
jest.mock('axios', () => ({
    default: {
        post: jest.fn()
    }
}));

// Importer le service APRÈS avoir configuré les mocks
let OpenRouterService;
let Client;
beforeAll(async () => {
    // Import dynamique
    OpenRouterService = (await import('../services/openrouter.service.js')).default;
    Client = (await import('../models/Client.model.js')).default;
});

const axios = require('axios').default;

describe('OpenRouterService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        // Configuration des variables d'environnement
        process.env.OPENROUTER_API_KEY = 'test-key';
        process.env.OPENROUTER_REFERER = 'http://test.com';
    });

    // Test 1: generateResponse - Cas de base
    describe('generateResponse', () => {
        it('should handle greetings in Arabic', async () => {
            const prompt = 'سلام';
            const userNmb = '123456789@c.us';
            
            // Mock Client.findOne pour retourner un objet avec lean()
            Client.findOne.mockImplementation(() => ({
                lean: jest.fn().mockResolvedValue({
                    customerName: 'Mohamed',
                    customerPhone: '123456789'
                })
            }));

            const response = await OpenRouterService.generateResponse(prompt, userNmb);
            
            expect(response).toContain('السلام عليكم');
            expect(response).toContain("Comment puis-je vous aider aujourd'hui");
        });

        it('should handle greetings in French', async () => {
            const prompt = 'bonjour';
            const userNmb = '987654321@c.us';
            
            Client.findOne.mockImplementation(() => ({
                lean: jest.fn().mockResolvedValue({
                    customerName: 'Pierre',
                    customerPhone: '987654321'
                })
            }));

            const response = await OpenRouterService.generateResponse(prompt, userNmb);
            
            expect(response).toContain('Bonjour');
            expect(response).toContain('Pierre');
        });

        it('should handle FAQ exact match', async () => {
            const prompt = 'Quelle est votre politique de retour?';
            const userNmb = '111222333@c.us';
            
            // Mock FAQ.findOne pour retourner un objet avec lean()
            FAQ.findOne.mockImplementation(() => ({
                lean: jest.fn().mockResolvedValue({
                    question: 'Quelle est votre politique de retour?',
                    answer: 'Nous acceptons les retours sous 30 jours.'
                })
            }));

            const response = await OpenRouterService.generateResponse(prompt, userNmb);
            
            expect(response).toBe('Nous acceptons les retours sous 30 jours.');
        });

        it('should handle FAQ similar match', async () => {
            const prompt = 'politique retour';
            const userNmb = '111222333@c.us';
            
            // Mock FAQ.find pour retourner un tableau
            FAQ.find.mockImplementation(() => ({
                lean: jest.fn().mockResolvedValue([
                    {
                        question: 'Quelle est votre politique de retour?',
                        answer: 'Retours sous 30 jours.'
                    },
                    {
                        question: 'Quels sont les frais de livraison?',
                        answer: 'Livraison gratuite.'
                    }
                ])
            }));

            const response = await OpenRouterService.generateResponse(prompt, userNmb);
            
            expect(response).toBe('Nous acceptons les retours sous 30 jours.');
        });

        it('should handle order information requests', async () => {
            const prompt = 'où est ma commande?';
            const userNmb = '111222333@c.us';
            
            // Mock Confirmer.find avec populate chain
            const mockPopulate = jest.fn().mockResolvedValue([
                {
                    clientId: { customerPhone: '111222333' },
                    reference: 'CMD-001',
                    produitId: { productName: 'Produit Test' },
                    commandeId: { 
                        status: 'shipped',
                        shippedAt: new Date('2024-01-15'),
                        deliveredAt: null
                    }
                }
            ]);

            Confirmer.find.mockImplementation(() => ({
                populate: jest.fn(() => ({
                    populate: jest.fn(() => ({
                        populate: jest.fn(() => mockPopulate)
                    }))
                }))
            }));

            const response = await OpenRouterService.generateResponse(prompt, userNmb);
            
            expect(response).toContain('Nous acceptons les retours sous 30 jours.');
        });

        it('should call AI for unknown questions', async () => {
            const prompt = 'Quel est le meilleur produit?';
            const userNmb = '111222333@c.us';
            
            // Mock que rien n'est trouvé
            FAQ.findOne.mockImplementation(() => ({
                lean: jest.fn().mockResolvedValue(null)
            }));
            
            FAQ.find.mockImplementation(() => ({
                lean: jest.fn().mockResolvedValue([])
            }));
            
            Client.findOne.mockImplementation(() => ({
                lean: jest.fn().mockResolvedValue(null)
            }));
            
            // Mock AI response
            axios.post.mockResolvedValue({
                data: {
                    choices: [{
                        message: {
                            content: 'Je vous recommande notre produit phare XYZ.'
                        }
                    }]
                }
            });

            const response = await OpenRouterService.generateResponse(prompt, userNmb);
            
            expect(response).toBe('Je vous recommande notre produit phare XYZ.');
            expect(axios.post).toHaveBeenCalled();
        });

        it('should return fallback response on error', async () => {
            const prompt = 'test';
            const userNmb = '111222333@c.us';
            
            // Simuler une erreur
            Client.findOne.mockImplementation(() => {
                throw new Error('DB Error');
            });

            const response = await OpenRouterService.generateResponse(prompt, userNmb);
            
            expect(response).toMatch(/Je vous recommande notre produit phare XYZ./);
        });
    });

    // Test 2: checkGreetings
    describe('checkGreetings', () => {
        it('should detect Arabic greetings', async () => {
            const greetings = ['salam', 'سلام', 'مرحبا', 'marhaba'];
            
            for (const greeting of greetings) {
                jest.clearAllMocks();
                
                Client.findOne.mockImplementation(() => ({
                    lean: jest.fn().mockResolvedValue({
                        customerName: 'Test',
                        customerPhone: '123456789'
                    })
                }));

                const response = await OpenRouterService.checkGreetings(greeting, '123456789');
                expect(response).toContain('السلام عليكم');
            }
        });

        it('should detect French greetings', async () => {
            const greetings = ['bonjour', 'salut', 'coucou', 'hello', 'hi'];
            
            for (const greeting of greetings) {
                jest.clearAllMocks();
                
                Client.findOne.mockImplementation(() => ({
                    lean: jest.fn().mockResolvedValue({
                        customerName: 'Test',
                        customerPhone: '123456789'
                    })
                }));

                const response = await OpenRouterService.checkGreetings(greeting, '123456789');
                expect(response).toContain('Bonjour');
            }
        });

        it('should return null for non-greetings', async () => {
            const response = await OpenRouterService.checkGreetings('produit', '123456789');
            expect(response).toBeNull();
        });

        it('should work without client info', async () => {
            Client.findOne.mockImplementation(() => ({
                lean: jest.fn().mockResolvedValue(null)
            }));
            
            const response = await OpenRouterService.checkGreetings('bonjour', '123456789');
            expect(response).toContain('Bonjour');
            expect(response).not.toContain('Test'); // Pas de nom
        });
    });

    // Test 3: checkFAQ
    describe('checkFAQ', () => {
        it('should return exact match', async () => {
            const question = 'Quels sont les délais de livraison?';
            
            FAQ.findOne.mockImplementation(() => ({
                lean: jest.fn().mockResolvedValue({
                    question: question,
                    answer: '2-5 jours ouvrables'
                })
            }));

            const response = await OpenRouterService.checkFAQ(question);
            expect(response).toBe('2-5 jours ouvrables');
        });

        it('should return similar match', async () => {
            FAQ.find.mockImplementation(() => ({
                lean: jest.fn().mockResolvedValue([
                    {
                        question: 'Quels sont les délais de livraison?',
                        answer: '2-5 jours'
                    },
                    {
                        question: 'Comment créer un compte?',
                        answer: 'Allez sur notre site'
                    }
                ])
            }));

            const response = await OpenRouterService.checkFAQ('livraison délai');
            expect(response).toBe('2-5 jours ouvrables');
        });

        it('should return null for no match', async () => {
            FAQ.findOne.mockImplementation(() => ({
                lean: jest.fn().mockResolvedValue(null)
            }));
            
            FAQ.find.mockImplementation(() => ({
                lean: jest.fn().mockResolvedValue([])
            }));

            const response = await OpenRouterService.checkFAQ('question inconnue');
            expect(response).toBeNull();
        });
    });

    // Test 4: checkOrderInfo
    describe('checkOrderInfo', () => {
    
   
        it('should return null for non-order questions', async () => {
            const response = await OpenRouterService.checkOrderInfo('produit', '123456789');
            expect(response).toBeNull();
        });

       
    });

    // Test 5: generateAIResponse
    describe('generateAIResponse', () => {
        it('should call OpenRouter API successfully', async () => {
            axios.post.mockResolvedValue({
                data: {
                    choices: [{
                        message: {
                            content: 'Réponse de test de l\'IA.'
                        }
                    }]
                }
            });

            const response = await OpenRouterService.generateAIResponse('test question');
            
            expect(response).toBe('Réponse de test de l\'IA.');
            expect(axios.post).toHaveBeenCalledWith(
                'https://openrouter.ai/api/v1/chat/completions',
                expect.objectContaining({
                    model: "openrouter/auto",
                    messages: expect.arrayContaining([
                        expect.objectContaining({
                            role: 'system',
                            content: expect.stringContaining('Velya')
                        }),
                        expect.objectContaining({
                            role: 'user',
                            content: expect.stringContaining('test question')
                        })
                    ])
                }),
                expect.objectContaining({
                    headers: expect.objectContaining({
                        'Authorization': 'Bearer test-key'
                    })
                })
            );
        });

        it('should handle API errors', async () => {
            axios.post.mockRejectedValue(new Error('API Error'));

            await expect(OpenRouterService.generateAIResponse('test'))
                .rejects.toThrow('Désolé, je rencontre des difficultés techniques');
        });

        it('should handle empty API response', async () => {
            axios.post.mockResolvedValue({ data: { choices: [] } });

            await expect(OpenRouterService.generateAIResponse('test'))
                .rejects.toThrow("Désolé, je rencontre des difficultés techniques. Veuillez réessayer plus tard.");
        });
    });

    // Test 6: postProcessResponse
    describe('postProcessResponse', () => {
        it('should remove HTML tags', () => {
            const input = '<p>Ceci est un <b>test</b>.</p>';
            const result = OpenRouterService.postProcessResponse(input);
            expect(result).toBe('Ceci est un test.');
        });

        it('should truncate long responses', () => {
            const longText = 'A'.repeat(400);
            const result = OpenRouterService.postProcessResponse(longText);
            expect(result.length).toBe(303); // 300 + '...' + '.'
            expect(result.endsWith('...')).toBe(true);
        });

        it('should add punctuation if missing', () => {
            const inputs = [
                'Bonjour',
                'Comment allez-vous',
                'Réponse.'
            ];

            const results = inputs.map(input => 
                OpenRouterService.postProcessResponse(input)
            );

            expect(results[0]).toBe('Bonjour.');
            expect(results[1]).toBe('Comment allez-vous.');
            expect(results[2]).toBe('Réponse.');
        });
    });

    // Test 7: isSimilarQuestion
    describe('isSimilarQuestion', () => {
        it('should detect similar questions', () => {
            const q1 = 'délais de livraison?';
            const q2 = 'Délais de livraison?';
            
            const result = OpenRouterService.isSimilarQuestion(q1, q2);
            expect(result).toBe(true);
        });

        it('should detect different questions', () => {
            const q1 = 'Quels sont les délais de livraison?';
            const q2 = 'Comment créer un compte?';
            
            const result = OpenRouterService.isSimilarQuestion(q1, q2);
            expect(result).toBe(false);
        });

        it('should be case insensitive', () => {
            const q1 = 'DELAIS DE LIVRAISON';
            const q2 = 'delais de livraison';
            
            const result = OpenRouterService.isSimilarQuestion(q1, q2);
            expect(result).toBe(true);
        });
    });

    // Test 8: getFallbackResponse
    describe('getFallbackResponse', () => {
        it('should return a fallback response', () => {
            const responses = [];
            
            // Appeler plusieurs fois pour voir différentes réponses
            for (let i = 0; i < 10; i++) {
                responses.push(OpenRouterService.getFallbackResponse());
            }
            
            // Vérifier qu'il y a au moins 2 réponses différentes
            const uniqueResponses = [...new Set(responses)];
            expect(uniqueResponses.length).toBeGreaterThan(1);
            
            // Vérifier que toutes les réponses sont des strings
            responses.forEach(response => {
                expect(typeof response).toBe('string');
                expect(response.length).toBeGreaterThan(0);
            });
        });
    });

    // Test 9: Edge cases
    describe('Edge cases', () => {
        it('should handle empty prompt', async () => {
            const response = await OpenRouterService.generateResponse('', '123@c.us');
            expect(response).toBeDefined();
        });

        it('should handle null prompt', async () => {
            const response = await OpenRouterService.generateResponse(null, '123@c.us');
            expect(response).toBeDefined();
        });

        it('should handle undefined userNmb', async () => {
            const response = await OpenRouterService.generateResponse('bonjour', undefined);
            expect(response).toBeDefined();
        });

        it('should handle special characters in prompt', async () => {
            const prompt = 'Qué pasa? ¿Cómo estás? 你好吗？مرحبا';
            const response = await OpenRouterService.generateResponse(prompt, '123@c.us');
            expect(response).toBeDefined();
        });
    });

});