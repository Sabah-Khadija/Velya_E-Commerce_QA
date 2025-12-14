import mongoose from 'mongoose';
import Client from '../models/Client.model.js';
import Commande from '../models/Commande.model.js';
import Produit from '../models/productExel.model.js';
import Confirmer from '../models/Confirmer.model.js';

export const getAllDataByUserId = async (iduser) => {
    try {



        let id_user = iduser;
        if (mongoose.Types.ObjectId.isValid(iduser)) {
            id_user = new mongoose.Types.ObjectId(iduser);
        }


        const total = await Confirmer.countDocuments();

        const testDoc = await Confirmer.findOne();

        const confirmer = await Confirmer.find({ id_user })
            .populate('produitId')
            .populate('clientId')
            .populate('commandeId');


        return {
            success: true,
            clients: await Client.find(),
            commandes: await Commande.find(),
            produits: await Produit.find(),
            confirmer
        };

    } catch (error) {
        return {
            success: false,
            error: error.message,
            clients: [],
            commandes: [],
            produits: [],
            confirmer: []
        };
    }
};
