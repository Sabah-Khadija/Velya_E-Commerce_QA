// routes/messageRoutes.js
import express from "express"; 
import {
    getAllMessages, createMessage,
    deleteMessage, updateMessage, getMessagesByUserId
} from '../controllers/message.controller.js';



const router = express.Router();
// Create a new message
router.post('/', createMessage);
// Get all messages
router.get('/', getAllMessages);
router.get('/:id_user', getMessagesByUserId);
// Delete a message
router.delete('/:id', deleteMessage);
router.put('/:id/:id_user', updateMessage);


export default router;
