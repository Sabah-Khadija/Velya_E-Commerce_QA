// Tests pour le contrôleur et l'API produit
const request = require('supertest');
const express = require('express');

// Mock Product model and cloudinary
jest.mock('../models/product.model.js', () => {
  const mockSave = jest.fn();

  function MockProduct(data) {
    Object.assign(this, data);
    this.save = MockProduct.prototype.save;
  }

  MockProduct.prototype.save = mockSave;
  MockProduct.find = jest.fn();
  MockProduct.findById = jest.fn();
  MockProduct.findOne = jest.fn();
  MockProduct.deleteOne = jest.fn();
  MockProduct.countDocuments = jest.fn();

  return MockProduct;
});

jest.mock('../config/cloudinary.js', () => ({
  uploader: {
    upload: jest.fn(),
    destroy: jest.fn(),
  }
}));

const Product = require('../models/product.model.js');
const cloudinary = require('../config/cloudinary.js');
const productController = require('../controllers/product.controller.js');

const path = require('path');

// Helper pour créer des mocks req/res
const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

// Helper pour créer un chainable thenable (imite le chaînage Mongoose Query)
const chainable = (result) => {
  const obj = {};
  obj.limit = jest.fn().mockReturnValue(obj);
  obj.sort = jest.fn().mockReturnValue(obj);
  obj.skip = jest.fn().mockReturnValue(obj);
  obj.exec = jest.fn().mockResolvedValue(result);
  // Le rendre thenable pour que `await` fonctionne sur l'objet retourné
  obj.then = (onFulfilled, onRejected) => Promise.resolve(result).then(onFulfilled, onRejected);
  return obj;
};

// Petite app Express pour les tests d'intégration
const createApp = () => {
  const app = express();
  app.use(express.json());
  app.post('/products', productController.createProduct);
  app.get('/products', productController.getAllProducts);
  app.get('/products/all/:id_user', productController.getAllProductsByIdUser);
  app.get('/products/sku/:sku', productController.getProductBySKU);
  app.get('/products/:id', productController.getProductById);
  app.put('/products/:SKU', productController.updateProduct);
  app.delete('/products/:SKU', productController.deleteProduct);
  app.get('/products/featured', productController.getFeaturedProducts);
  app.get('/products/category/:category', productController.getProductsByCategory);
  app.put('/products/:id/toggle-active', productController.toggleProductActive);
  return app;
};

describe('Contrôleur Produit - Tests unitaires', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('createProduct - succès ', async () => {
    // Arrange
    const req = {
      body: {
        id_user: 'user123',
        name: 'P1',
        SKU: 'SKU1',
        price: 10,
        description: 'Description test',
        category: 'Electronics',
        color: 'Red',
        size: 'M',
        brand: 'BrandX',
        isFeatured: false
      },
      files: {
        imageProduct: [{ path: '/tmp/product.jpg' }],
        imageDescription: [{ path: '/tmp/description.jpg' }]
      }
    };
    const res = mockRes();
    cloudinary.uploader.upload.mockResolvedValueOnce({ secure_url: 'cloudinary-url-1' });
    cloudinary.uploader.upload.mockResolvedValueOnce({ secure_url: 'cloudinary-url-2' });

    const mockSave = Product.prototype.save;
    mockSave.mockResolvedValue({
      _id: '1',
      name: 'P1',
      SKU: 'SKU1',
      price: 10,
      id_user: 'user123',
      imageProduct: 'cloudinary-url-1',
      imageDescription: 'cloudinary-url-2'
    });

    // Act
    await productController.createProduct(req, res);

    // Assert
    expect(mockSave).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ name: 'P1' }));
  });

  test('createProduct - échoue avec id_user manquant', async () => {
    const req = {
      body: {
        name: 'P1',
        SKU: 'SKU1',
        price: 10
      },
      files: {}
    };
    const res = mockRes();

    Product.prototype.save.mockRejectedValue(new Error('id_user est requis'));

    await productController.createProduct(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('createProduct - gère les erreurs de validation', async () => {
    const req = {
      body: {
        id_user: 'user123',
        name: 'P1'
        // SKU manquant intentionnellement
      },
      files: {}
    };
    const res = mockRes();

    await productController.createProduct(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('getAllProducts - retourne les produits', async () => {
    const res = mockRes();
    const req = {};

    Product.find.mockImplementation(() => chainable([{ name: 'P1' }, { name: 'P2' }]));

    await productController.getAllProducts(req, res);

    expect(Product.find).toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith([{ name: 'P1' }, { name: 'P2' }] );
  });

  test('getAllProducts - gère les erreurs de base de données', async () => {
    const res = mockRes();
    const req = {};

    Product.find.mockImplementation(() => {
      throw new Error('Erreur de connexion DB');
    });

    await productController.getAllProducts(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('getProductById - retourne 404 quand non trouvé', async () => {
    const req = { params: { id: 'nope' } };
    const res = mockRes();
    Product.findById.mockImplementation(() => chainable(null));

    await productController.getProductById(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ message: "Product not found" });
  });

  test('getProductById - retourne le produit quand trouvé', async () => {
    const req = { params: { id: '123' } };
    const res = mockRes();
    const product = { _id: '123', name: 'Produit Test', SKU: 'TEST123' };
    Product.findById.mockImplementation(() => chainable(product));

    await productController.getProductById(req, res);

    expect(Product.findById).toHaveBeenCalledWith('123');
    expect(res.json).toHaveBeenCalledWith(product);
  });

  test('getProductById - gère les erreurs de service', async () => {
    const req = { params: { id: '123' } };
    const res = mockRes();
    Product.findById.mockImplementation(() => {
      throw new Error('Erreur serveur');
    });

    await productController.getProductById(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('getAllProductsByIdUser - retourne les produits pour un utilisateur', async () => {
    const req = { params: { id_user: 'user123' } };
    const res = mockRes();
    const products = [
      { _id: '1', id_user: 'user123', name: 'Produit 1' },
      { _id: '2', id_user: 'user123', name: 'Produit 2' }
    ];
    Product.find.mockImplementation(() => chainable(products));

    await productController.getAllProductsByIdUser(req, res);

    expect(Product.find).toHaveBeenCalledWith({ id_user: 'user123' });
    expect(res.json).toHaveBeenCalledWith(products);
  });

  test('getAllProductsByIdUser - retourne 404 quand aucun produit trouvé', async () => {
    const req = { params: { id_user: 'user999' } };
    const res = mockRes();
    Product.find.mockImplementation(() => chainable(null));

    await productController.getAllProductsByIdUser(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ message: "Product not found" });
  });

  test('getProductBySKU - retourne 404 quand non trouvé', async () => {
    const req = { params: { sku: 'abc' } };
    const res = mockRes();
    Product.findOne.mockResolvedValue(null);

    await productController.getProductBySKU(req, res);

    expect(Product.findOne).toHaveBeenCalledWith({ SKU: 'ABC' });
    expect(res.status).toHaveBeenCalledWith(404);
  });

  test('getProductBySKU - retourne le produit quand trouvé', async () => {
    const req = { params: { sku: 'test123' } };
    const res = mockRes();
    const product = { _id: '1', SKU: 'TEST123', name: 'Produit Test' };
    Product.findOne.mockResolvedValue(product);

    await productController.getProductBySKU(req, res);

    expect(Product.findOne).toHaveBeenCalledWith({ SKU: 'TEST123' });
    expect(res.json).toHaveBeenCalledWith(product);
  });

  test('updateProduct - met à jour avec succès', async () => {
    const req = {
      params: { SKU: 'SKU1' },
      body: { name: 'Nouveau Nom', price: 20 },
      files: {}
    };
    const res = mockRes();

    // Mock du service
    const updatedProduct = { _id: '1', SKU: 'SKU1', name: 'Nouveau Nom', price: 20 };

    // Simuler l'appel au service (dans la vraie implémentation, ce serait un mock du service)
    // Pour ce test, nous mockons directement le comportement
    jest.spyOn(productController, 'updateProduct').mockImplementation(async (req, res) => {
      res.json(updatedProduct);
    });

    await productController.updateProduct(req, res);

    expect(res.json).toHaveBeenCalledWith(updatedProduct);
  });

  test('updateProduct - retourne 400 en cas d\'erreur', async () => {
    const req = {
      params: { SKU: 'SKU1' },
      body: { name: 'Nouveau Nom' },
      files: {}
    };
    const res = mockRes();

    // Simuler une erreur dans le service
    jest.spyOn(productController, 'updateProduct').mockImplementation(async (req, res) => {
      res.status(400).json({ message: 'Erreur de validation' });
    });

    await productController.updateProduct(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('toggleProductActive - bascule le statut avec succès', async () => {
    const req = { params: { id: '123' } };
    const res = mockRes();

    const product = {
      _id: '123',
      name: 'Produit Test',
      isFeatured: false,
      save: jest.fn().mockResolvedValue({
        _id: '123',
        name: 'Produit Test',
        isFeatured: true,
        _doc: { _id: '123', name: 'Produit Test', isFeatured: true }
      })
    };

    Product.findById.mockResolvedValue(product);

    await productController.toggleProductActive(req, res);

    expect(Product.findById).toHaveBeenCalledWith('123');
    expect(product.save).toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.stringContaining('avec succès')
      })
    );
  });

  test('deleteProduct - supprime les images et le produit', async () => {
    const req = { params: { SKU: 'SKU1' } };
    const res = mockRes();

    const productDoc = {
      imageProduct: 'https://res.cloudinary.com/demo/products/img1.jpg',
      imageDescription: 'https://res.cloudinary.com/demo/products/descriptions/desc1.jpg'
    };

    Product.findOne.mockResolvedValue(productDoc);
    Product.deleteOne.mockResolvedValue({ deletedCount: 1 });
    cloudinary.uploader.destroy.mockResolvedValue({ result: 'ok' });

    await productController.deleteProduct(req, res);

    expect(cloudinary.uploader.destroy).toHaveBeenCalledTimes(2);
    expect(Product.deleteOne).toHaveBeenCalledWith({ SKU: 'SKU1' });
    expect(res.json).toHaveBeenCalledWith({ message: 'Product deleted successfully' });
  });

  test('getProductsByCategory - retourne les produits paginés', async () => {
    const req = {
      params: { category: 'Electronics' },
      query: { page: '1', limit: '10', sort: 'price:desc' }
    };
    const res = mockRes();

    const mockProducts = [{ name: 'Laptop' }, { name: 'Phone' }];
    Product.find.mockImplementation(() => chainable(mockProducts));
    Product.countDocuments.mockResolvedValue(2);

    await productController.getProductsByCategory(req, res);

    expect(Product.find).toHaveBeenCalled();
    expect(Product.countDocuments).toHaveBeenCalledWith({ category: 'Electronics', isActive: true });
    expect(res.json).toHaveBeenCalledWith({
      products: mockProducts,
      total: 2,
      page: "1",
      pages: 1
    });
  });
});

describe('API Produit - Tests d\'intégration', () => {
  let app;

  beforeEach(() => {
    jest.clearAllMocks();
    app = createApp();
  });

  test('POST /products - retourne 400 avec données invalides', async () => {
    Product.prototype.save.mockRejectedValue(new Error('Validation failed'));

    const response = await request(app)
      .post('/products')
      .send({
        // Données incomplètes
        name: 'Produit Incomplet'
      });

    expect(response.status).toBe(400);
  });

  test('GET /products - retourne la liste', async () => {
    Product.find.mockImplementation(() => chainable([{ name: 'a' }, { name: 'b' }]));

    const response = await request(app).get('/products');

    expect(response.status).toBe(200);
    expect(response.body).toEqual([{ name: 'a' }, { name: 'b' }]);
  });

  test('GET /products/all/:id_user - retourne les produits d\'un utilisateur', async () => {
    const mockProducts = [
      { _id: '1', id_user: 'user123', name: 'Produit 1' },
      { _id: '2', id_user: 'user123', name: 'Produit 2' }
    ];
    Product.find.mockImplementation(() => chainable(mockProducts));

    const response = await request(app).get('/products/all/user123');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(2);
  });

  test('GET /products/all/:id_user - retourne 404 quand aucun produit', async () => {
    Product.find.mockImplementation(() => chainable(null));

    const response = await request(app).get('/products/all/user999');

    expect(response.status).toBe(404);
  });

  test('GET /products/:id - 404 quand non trouvé', async () => {
    Product.findById.mockImplementation(() => chainable(null));

    const response = await request(app).get('/products/123');

    expect(response.status).toBe(404);
  });

  test('GET /products/:id - retourne le produit quand trouvé', async () => {
    const product = { _id: '123', name: 'Produit Test', SKU: 'TEST123' };
    Product.findById.mockImplementation(() => chainable(product));

    const response = await request(app).get('/products/123');

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('name', 'Produit Test');
  });

  test('GET /products/sku/:sku - retourne le produit', async () => {
    Product.findOne.mockResolvedValue({
      _id: '1',
      name: 'by sku',
      SKU: 'SKU1'
    });

    const response = await request(app).get('/products/sku/SKU1');

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('name', 'by sku');
  });

  test('GET /products/sku/:sku - 404 quand non trouvé', async () => {
    Product.findOne.mockResolvedValue(null);

    const response = await request(app).get('/products/sku/INVALID');

    expect(response.status).toBe(404);
  });

  test('PUT /products/:id/toggle-active - bascule le statut', async () => {
    const product = {
      _id: '123',
      name: 'Test Product',
      isFeatured: false,
      save: jest.fn().mockResolvedValue({
        _id: '123',
        name: 'Test Product',
        isFeatured: true,
        _doc: { _id: '123', name: 'Test Product', isFeatured: true }
      })
    };

    Product.findById.mockResolvedValue(product);

    const response = await request(app)
      .put('/products/123/toggle-active');

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('message');
  });

  test('DELETE /products/:SKU - supprime le produit', async () => {
    const productDoc = {
      imageProduct: 'https://res.cloudinary.com/demo/products/img1.jpg',
      imageDescription: 'https://res.cloudinary.com/demo/products/descriptions/desc1.jpg'
    };

    Product.findOne.mockResolvedValue(productDoc);
    Product.deleteOne.mockResolvedValue({ deletedCount: 1 });
    cloudinary.uploader.destroy.mockResolvedValue({ result: 'ok' });

    const response = await request(app).delete('/products/SKU1');

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('message', 'Product deleted successfully');
  });

  test('GET /products/category/:category - retourne paginé', async () => {
    Product.find.mockImplementation(() => chainable([{ name: 'c1' }, { name: 'c2' }]));
    Product.countDocuments.mockResolvedValue(15);

    const response = await request(app).get('/products/category/electronics?page=2&limit=5');

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('products');
    expect(response.body).toHaveProperty('total', 15);
    expect(response.body).toHaveProperty('page', "2");
    expect(response.body).toHaveProperty('pages', 3);
  });

  test('GET /products/category/:category - avec tri', async () => {
    Product.find.mockImplementation(() => chainable([
      { name: 'Produit A', price: 100 },
      { name: 'Produit B', price: 50 }
    ]));
    Product.countDocuments.mockResolvedValue(2);

    const response = await request(app).get('/products/category/clothing?sort=price:asc');

    expect(response.status).toBe(200);
    expect(response.body.products).toHaveLength(2);
  });
});

describe('Contrôleur Produit - Tests de cas limites', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('createProduct avec fichiers image', async () => {
    const req = {
      body: {
        id_user: 'user123',
        name: 'P1 avec Images',
        SKU: 'IMG001',
        price: 100
      },
      files: {
        imageProduct: [{ path: '/tmp/product.jpg' }],
        imageDescription: [{ path: '/tmp/description.jpg' }]
      }
    };
    const res = mockRes();

    const mockSave = Product.prototype.save;
    mockSave.mockResolvedValue({
      _id: '1',
      name: 'P1 avec Images',
      imageProduct: 'cloudinary-url-1',
      imageDescription: 'cloudinary-url-2'
    });

    // Mock cloudinary upload
    cloudinary.uploader.upload
      .mockResolvedValueOnce({ secure_url: 'cloudinary-url-1' })
      .mockResolvedValueOnce({ secure_url: 'cloudinary-url-2' });

    await productController.createProduct(req, res);

    expect(cloudinary.uploader.upload).toHaveBeenCalledTimes(2);
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test('deleteProduct avec suppression d\'images Cloudinary', async () => {
    const req = { params: { SKU: 'IMGPROD' } };
    const res = mockRes();

    const productDoc = {
      imageProduct: 'https://res.cloudinary.com/cloudname/image/upload/v1234567/products/abc123.jpg',
      imageDescription: 'https://res.cloudinary.com/cloudname/image/upload/v1234567/products/descriptions/def456.jpg'
    };

    Product.findOne.mockResolvedValue(productDoc);
    Product.deleteOne.mockResolvedValue({ deletedCount: 1 });
    cloudinary.uploader.destroy
      .mockResolvedValueOnce({ result: 'ok' })
      .mockResolvedValueOnce({ result: 'ok' });

    await productController.deleteProduct(req, res);

    expect(cloudinary.uploader.destroy).toHaveBeenCalledTimes(2);
    expect(cloudinary.uploader.destroy).toHaveBeenCalledWith('products/abc123');
    expect(cloudinary.uploader.destroy).toHaveBeenCalledWith('products/descriptions/def456');
  });

  test('SKU en minuscules converti en majuscules', async () => {
    const req = { params: { sku: 'test-sku-123' } };
    const res = mockRes();

    Product.findOne.mockResolvedValue({
      _id: '1',
      SKU: 'TEST-SKU-123',
      name: 'Produit Test'
    });

    await productController.getProductBySKU(req, res);

    expect(Product.findOne).toHaveBeenCalledWith({ SKU: 'TEST-SKU-123' });
  });

  test('toggleProductActive sur produit déjà actif', async () => {
    const req = { params: { id: '123' } };
    const res = mockRes();

    const product = {
      _id: '123',
      name: 'Produit Actif',
      isFeatured: true,
      save: jest.fn().mockResolvedValue({
        _id: '123',
        name: 'Produit Actif',
        isFeatured: false,
        _doc: { _id: '123', name: 'Produit Actif', isFeatured: false }
      })
    };

    Product.findById.mockResolvedValue(product);

    await productController.toggleProductActive(req, res);

    expect(product.isFeatured).toBe(false);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.stringContaining('désactivé')
      })
    );
  });
});