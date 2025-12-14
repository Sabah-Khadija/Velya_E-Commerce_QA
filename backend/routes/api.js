import { Router } from 'express';
import { getClientStatus } from '../config/whatsappConfig.js';
import Chat from '../models/Chat.model.js';
import Confirmer from '../models/Confirmer.model.js';
import mongoose from 'mongoose';
import { console } from 'node:inspector';

const router = Router();



// Get chat history
router.get('/chats/:user', async (req, res) => {
  try {
    const chats = await Chat.find({ user: req.params.user })
      .sort({ timestamp: -1 })
      .limit(50);
    res.json(chats);
  } catch (error) {
    console.error('Erreur récupération chats:', error);
    res.status(500).json({ error: 'Erreur de base de données' });
  }
});

// Check status
router.get('/status', (req, res) => {
  res.json({ status: getClientStatus() });
});

// Admin migration endpoint: Add id_user to existing Confirmer records
router.post('/admin/migrate-confirmer-userid', async (req, res) => {
  try {
    // Find all Confirmer records without id_user
    const confirmersWithoutUserId = await Confirmer.find({ id_user: { $exists: false } });

    if (confirmersWithoutUserId.length === 0) {
      return res.json({
        success: true,
        message: 'Aucun enregistrement à migrer',
        updated: 0
      });
    }

    // Get first user to assign old records
    const User = mongoose.model('User');
    const firstUser = await User.findOne().select('_id');

    if (!firstUser) {
      return res.status(400).json({
        success: false,
        error: 'Aucun utilisateur trouvé dans la base de données'
      });
    }

    // Update all records without id_user
    const result = await Confirmer.updateMany(
      { id_user: { $exists: false } },
      { $set: { id_user: firstUser._id } }
    );

    res.json({
      success: true,
      message: 'Migration terminée',
      updated: result.modifiedCount
    });
  } catch (error) {
    console.error('Erreur migration:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

export default router;