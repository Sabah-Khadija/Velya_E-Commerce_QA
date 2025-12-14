import express from 'express';
import { getData } from '../controllers/data.controller.js';

const router = express.Router();

router.get('/afficher/:id_user', getData);

export default router;