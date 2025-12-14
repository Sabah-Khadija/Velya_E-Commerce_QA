import express from 'express';
import { createFAQ, getFAQsByUserId, updateFAQ, deleteFAQ } from '../controllers/faq.controller.js';

const router = express.Router();

router.post('/', createFAQ);
router.get('/:id_user', getFAQsByUserId);
router.delete('/:id', deleteFAQ);
router.put('/:id/:id_user', updateFAQ);

export default router;
