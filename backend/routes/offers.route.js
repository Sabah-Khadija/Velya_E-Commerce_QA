import express from "express";  
import { upload } from '../middlewares/upload.js';
import {
    getAllOffers, createOffer, getOfferByIdUser,
    updateOffer, deleteOffer, getOfferById
} from '../controllers/offer.controller.js';


const router = express.Router();

router.get('/', getAllOffers);
router.get('/:id_user', getOfferByIdUser);
router.post('/', upload.fields([{ name: 'image' }]), createOffer);
router.put('/:id/:id_user', upload.fields([{ name: 'image' }]), updateOffer);
router.delete('/:id', deleteOffer);
router.get('/single/:id', getOfferById);



export default router;
