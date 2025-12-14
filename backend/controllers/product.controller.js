import {
  createProductService,
  getAllProductsService,
  getProductByIdService,
  getAllProductsByIdUserService,
  getProductBySKUService,
  updateProductService,
  toggleProductActiveService,
  deleteProductService,
  getFeaturedProductsService,
  getProductsByCategoryService,
} from '../services/product.service.js';

export const createProduct = async (req, res) => {
  try {
    const { id_user, SKU, name, description, price, category, color, size, brand, isFeatured } = req.body;

    const savedProduct = await createProductService(
      { id_user, SKU, name, description, price, category, color, size, brand, isFeatured },
      req.files
    );

    res.status(201).json(savedProduct);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getAllProducts = async (req, res) => {
  try {
    const result = await getAllProductsService();
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getProductById = async (req, res) => {
  try {
    const product = await getProductByIdService(req.params.id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getAllProductsByIdUser = async (req, res) => {
  try {
    const id_user = req.params.id_user;
    const product = await getAllProductsByIdUserService(id_user);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getProductBySKU = async (req, res) => {
  try {
    const product = await getProductBySKUService(req.params.sku);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const updatedProduct = await updateProductService(req.params.SKU, req.body, req.files);
    res.status(200).json(updatedProduct);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const toggleProductActive = async (req, res) => {
  try {
    const result = await toggleProductActiveService(req.params.id);
    res.json(result);
  } catch (error) {
    res.status(400).json({
      message: error.message,
      error: true
    });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const result = await deleteProductService(req.params.SKU);
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getFeaturedProducts = async (req, res) => {
  try {
    const limit = NumberparseInt(req.query.limit) || 8;
    const products = await getFeaturedProductsService(limit);
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getProductsByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    const { page = 1, limit = 10, sort } = req.query;
    
    const result = await getProductsByCategoryService(category, page, limit, sort);
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

