// controllers/message.controller.js
import {
  createMessageService,
  getAllMessagesService,
  getMessageByIdService,
  deleteMessageService,
  updateMessageService,
  getMessagesByUserIdService
} from '../services/message.service.js';

// Create a new message
export const createMessage = async (req, res) => {
  try {
    const { id_user, title, content } = req.body || {};
    if (!id_user || !title || !content) {
      return res.status(400).json({ message: 'Tous les champs sont requis' });
    }

    const message = await createMessageService({ id_user, title, content });
    return res.status(201).json(message);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// Get all messages
export const getAllMessages = async (req, res) => {
  try {
    const messages = await getAllMessagesService();
    return res.status(200).json(messages);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getMessagesByUserId = async (req, res) => {
  try {
    if (!req.params?.id_user) {
      return res.status(400).json({ message: 'id_user est requis' });
    }
    const list = await getMessagesByUserIdService(req.params.id_user);
    return res.status(200).json(list);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// Get message by ID
export const getMessageById = async (req, res) => {
  try {
    if (!req.params?.id) {
      return res.status(400).json({ message: 'ID du message est requis' });
    }
    const message = await getMessageByIdService(req.params.id);
    return res.status(200).json(message);
  } catch (error) {

    return res.status(500).json({ message: error.message });
  }
};

// Delete a message
export const deleteMessage = async (req, res) => {
  try {
    if (!req.params?.id) {
      return res.status(400).json({ message: 'ID du message est requis' });
    }
    const result = await deleteMessageService(req.params.id);
    if (!result) return res.status(404).json({ message: 'Message non trouvé' });
    return res.status(204).end();
  } catch (error) {

    return res.status(500).json({ message: error.message });
  }
};

// Update a message
export const updateMessage = async (req, res) => {
  try {
    const { id, id_user } = req.params || {};
    const { title, content } = req.body || {};

    if (!id || !id_user || (!title && !content)) return res.status(400).json({ message: 'Tous les champs sont requis' });

    const updates = {};
    updates.title = title;
    updates.content = content;

    const updatedMessage = await updateMessageService(id, id_user, updates);
    return res.status(200).json(updatedMessage);
  } catch (error) {

    return res.status(400).json({ message: error.message });
  }
};
