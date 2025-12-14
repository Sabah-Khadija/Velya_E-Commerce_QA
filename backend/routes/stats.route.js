import express from 'express';
import {
  getDashboardStats,
  getGeographicStats,
  getOfferStats
} from '../controllers/stats.controller.js';

const router = express.Router();

// Routes avec id_user (priorité haute pour éviter les conflits)
router.get('/dashboard/:id_user', getDashboardStats);
router.get('/geographic/:id_user', getGeographicStats);
router.get('/offers/:id_user', getOfferStats);

// Routes de fallback sans id_user (pour backward compatibility)
router.get('/dashboard', getDashboardStats);
router.get('/geographic', getGeographicStats);
router.get('/offers', getOfferStats);

export default router;