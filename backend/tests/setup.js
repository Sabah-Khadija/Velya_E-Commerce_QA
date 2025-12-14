// Global test setup 
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-do-not-use-in-production';
process.env.MONGO_URI = `mongodb+srv://<userName>:<password>@cluster0.ngxuamo.mongodb.net/?appName=Cluster0`;
process.env.BACKEND_URL = 'http://localhost:5000';
process.env.FRONTEND_URL = 'http://localhost:3000';

process.env.CLOUDINARY_NAME = 'test-cloudinary';
process.env.CLOUDINARY_API_KEY = 'test-key';
process.env.CLOUDINARY_API_SECRET = 'test-secret';
process.env.REDIS_URL = 'redis://localhost:6379';
process.env.EMAIL_SERVICE='gmail';
process.env.EMAIL_USER='ssihammousaadia@gmail.com';
process.env.EMAIL_PASS='xriz ekzc fkfh agds';
process.env.EMAIL_FROM='ssihammousaadia@gmail.com';

// Configuration globale pour les tests
process.env.OPENROUTER_API_KEY = 'test-api-key';
process.env.OPENROUTER_REFERER = 'http://localhost:5001';

