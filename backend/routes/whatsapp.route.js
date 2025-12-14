import express from 'express';
import {
    getConnectionStatus,
    initConnection,
    logout,

    checkSession,
    getQRCode
} from '../controllers/whatsapp.controller.js';


import {

    sendMessage,
    sendOfferToAllClients,
    sendMessageToClient

} from '../controllers/send.controller.js';
const router = express.Router();

router.get('/status', getConnectionStatus);
router.post('/init', initConnection);
router.post('/logout', logout);
router.post('/send-message', sendMessage);
router.post('/send-offer', sendOfferToAllClients);
router.post('/send-to-clients', sendMessageToClient);
router.get('/check-session', checkSession);
router.get('/qr', getQRCode);



export default router;