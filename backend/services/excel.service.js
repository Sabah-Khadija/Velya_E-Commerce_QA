import XLSX from 'xlsx';
import mongoose from 'mongoose';

import Client from '../models/Client.model.js';
import Commande from '../models/Commande.model.js';
import Produit from '../models/productExel.model.js';
import Confirmer from '../models/Confirmer.model.js';

import { cleanUpFile } from '../utils/fileUtils.js';

/* =========================================================
   SERVICE PRINCIPAL
========================================================= */
export const importDataFromExcel = async (file, id_user) => {
    const filePath = file.path;

    let processed = 0;
    let skipped = 0;
    const errors = [];

    try {
        const rows = readExcelFile(filePath);

        for (const [index, row] of rows.entries()) {
            try {
                await processRow(row, id_user);
                processed++;
            } catch (error) {
                skipped++;
                errors.push(`Ligne ${index + 2} - ${error.message}`);
            }
        }

        return buildSuccessResponse(rows.length, processed, skipped, errors);
    } catch (error) {
        return buildFailureResponse(error);
    } finally {
        cleanUpFile(filePath);
    }
};

/* =========================================================
   LECTURE EXCEL
========================================================= */
const readExcelFile = (filePath) => {
    const workbook = XLSX.readFile(filePath);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    return XLSX.utils.sheet_to_json(sheet);
};

/* =========================================================
   TRAITEMENT D’UNE LIGNE (ORCHESTRATION)
========================================================= */
const processRow = async (row, id_user) => {
    validateRow(row);

    const client = await processClient(row);
    const commande = await processCommande(row);
    const produit = await processProduit(row);

    await processConfirmer(
        row,
        client._id,
        commande._id,
        produit._id,
        normalizeUserId(id_user)
    );
};

/* =========================================================
   VALIDATION
========================================================= */
const validateRow = (row) => {
    if (!row['Lead ID'] || !row['Reference'] || !row['Customer Phone']) {
        throw new Error(
            'Données manquantes (Lead ID, Reference ou Customer Phone)'
        );
    }
};

/* =========================================================
   CLIENT
========================================================= */
const processClient = async (row) =>
    Client.findOneAndUpdate(
        { customerPhone: row['Customer Phone'] },
        {
            customerName: row['Customer Name'] || '',
            customerPhone: row['Customer Phone'],
            customerCity: row['Customer City'] || '',
            customerCountry: row['Customer Country'] || ''
        },
        { upsert: true, new: true, runValidators: true }
    );

/* =========================================================
   COMMANDE
========================================================= */
const processCommande = async (row) =>
    Commande.findOneAndUpdate(
        { leadID: row['Lead ID'] },
        {
            status: row['Status'] || 'pending',
            shippedAt: parseDate(row['Shipped at']),
            deliveredAt: parseDate(row['Delivered at']),
            returnedAt: parseDate(row['Returned at'])
        },
        { upsert: true, new: true, runValidators: true }
    );

/* =========================================================
   PRODUIT
========================================================= */
const processProduit = async (row) =>
    Produit.findOneAndUpdate(
        {
            $or: [
                { sku: row['SKU'] },
                { productName: row['Products'] }
            ]
        },
        {
            sku: row['SKU'] || '',
            productName: row['Products'] || '',
            quantity: Number.parseInt(row['Quantity']) || 0,
            total: Number.parseFloat(row['Total']) || 0
        },
        { upsert: true, new: true, runValidators: true }
    );

/* =========================================================
   CONFIRMATION
========================================================= */
const processConfirmer = async (
    row,
    clientId,
    commandeId,
    produitId,
    userId
) =>
    Confirmer.findOneAndUpdate(
        { reference: row['Reference'], id_user: userId },
        {
            reference: row['Reference'],
            clientId,
            commandeId,
            produitId,
            id_user: userId
        },
        { upsert: true, new: true, runValidators: true }
    );

/* =========================================================
   UTILITAIRES
========================================================= */
const normalizeUserId = (id) =>
    typeof id === 'string' ? new mongoose.Types.ObjectId(id) : id;

const parseDate = (value) =>
    value ? new Date(value) : null;

const buildSuccessResponse = (total, processed, skipped, errors) => ({
    success: true,
    message: `Importation terminée : ${processed} traitées, ${skipped} ignorées`,
    stats: { total, processed, skipped },
    errors: errors.length ? errors : undefined
});

const buildFailureResponse = (error) => ({
    success: false,
    message: 'Erreur lors de la lecture du fichier',
    error: error.message
});
