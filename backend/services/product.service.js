import Product from "../models/product.model.js";
import cloudinary from "../config/cloudinary.js";
import fs from "node:fs";

/* =========================================================
   UTILITAIRES FICHIERS
========================================================= */
const deleteFile = (file) => {
    try {
        if (file?.path && fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
        }
    } catch (err) {
        console.error("Error deleting file:", file?.path, err.message);
    }
};

const deleteTempFiles = (files) => {
    if (!files) return;
    (Array.isArray(files) ? files : [files]).forEach(deleteFile);
};

/* =========================================================
   UTILITAIRES CLOUDINARY
========================================================= */
const uploadImage = async (file, folder) => {
    if (!file) return null;
    const result = await cloudinary.uploader.upload(file.path, { folder });
    return result.secure_url;
};

const deleteCloudinaryImage = async (url, folder) => {
    if (!url) return;
    const publicId = url.split('/').pop().split('.')[0];
    await cloudinary.uploader.destroy(`${folder}/${publicId}`);
};

/* =========================================================
   CREATE PRODUCT
========================================================= */
export const createProductService = async (data, files) => {
    try {
        const {
            id_user, SKU, name, description, price,
            category, color, size, brand, isFeatured
        } = data;

        const imageProduct = await uploadImage(
            files?.imageProduct?.[0],
            "products"
        );

        const imageDescription = await uploadImage(
            files?.imageDescription?.[0],
            "products/descriptions"
        );

        const product = new Product({
            id_user,
            SKU,
            name,
            description,
            price,
          imageProduct,
          imageDescription,
          category,
          color,
          size,
          brand,
          isFeatured: Boolean(isFeatured),
      });

        return await product.save();
    } catch (error) {
        deleteTempFiles(files?.imageProduct);
        deleteTempFiles(files?.imageDescription);
        throw error;
    } finally {
        deleteTempFiles(files?.imageProduct);
        deleteTempFiles(files?.imageDescription);
    }
};

/* =========================================================
   READ
========================================================= */
export const getAllProductsService = async () =>
    Product.find().sort({ createdAt: -1 });

export const getProductByIdService = async (id) =>
    Product.findById(id);

export const getAllProductsByIdUserService = async (id_user) =>
    Product.find({ id_user }).sort({ createdAt: -1 });

export const getProductBySKUService = async (sku) =>
    Product.findOne({ SKU: sku.toUpperCase() });

/* =========================================================
   UPDATE PRODUCT
========================================================= */
export const updateProductService = async (sku, data, files) => {
    try {
        const product = await Product.findOne({ SKU: sku });
        if (!product) return null;

        const imageProduct =
            await uploadImage(files?.imageProduct?.[0], "products")
            ?? product.imageProduct;

        const imageDescription =
            await uploadImage(files?.imageDescription?.[0], "products/descriptions")
            ?? product.imageDescription;

        Object.keys(data).forEach(key => {
            if (!['imageProduct', 'imageDescription'].includes(key)) {
                product[key] = data[key];
            }
      });

        product.imageProduct = imageProduct;
        product.imageDescription = imageDescription;

        return await product.save();
    } catch (error) {
        deleteTempFiles(files?.imageProduct);
        deleteTempFiles(files?.imageDescription);
        throw error;
    } finally {
        deleteTempFiles(files?.imageProduct);
        deleteTempFiles(files?.imageDescription);
    }
};

/* =========================================================
   TOGGLE FEATURED
========================================================= */
export const toggleProductActiveService = async (id) => {
    const product = await Product.findById(id);
    if (!product) return null;

    product.isFeatured = !product.isFeatured;
    const updated = await product.save();

    return {
        ...updated._doc,
        message: `Produit ${updated.isFeatured ? 'activé' : 'désactivé'} avec succès`
    };
};

/* =========================================================
   DELETE PRODUCT
========================================================= */
export const deleteProductService = async (sku) => {
    const product = await Product.findOne({ SKU: sku });
    if (!product) return null;

    await deleteCloudinaryImage(product.imageProduct, "products");
    await deleteCloudinaryImage(product.imageDescription, "products/descriptions");

    await Product.deleteOne({ SKU: sku });
    return { message: "Product deleted successfully" };
};

/* =========================================================
   FEATURED PRODUCTS
========================================================= */
export const getFeaturedProductsService = async (limit = 8) =>
    Product.find({ isFeatured: true, isActive: true })
        .limit(limit)
        .sort({ createdAt: -1 });

/* =========================================================
   PRODUCTS BY CATEGORY (PAGINATION)
========================================================= */
export const getProductsByCategoryService = async (
    category,
    page = 1,
    limit = 10,
    sort
) => {
    const sortOptions = {};
    if (sort) {
        const [field, order] = sort.split(':');
        sortOptions[field] = order === 'desc' ? -1 : 1;
    }

    const query = { category, isActive: true };

    const products = await Product.find(query)
        .sort(sortOptions)
        .limit(Number(limit))
        .skip((page - 1) * limit);

    const total = await Product.countDocuments(query);

    return {
        products,
        total,
        page,
        pages: Math.ceil(total / limit)
    };
};
