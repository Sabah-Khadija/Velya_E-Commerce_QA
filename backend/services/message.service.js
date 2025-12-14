// services/message.service.js
import Message from "../models/Message.model.js";

// Create a new message
export const createMessageService = async (messageData) => {
  const message = new Message(messageData);
  await message.save();
  return message;
};

// Get all messages
export const getAllMessagesService = async () => {
  return await Message.find().sort({ createdAt: -1 });
};

// Get message by id user
export const getMessagesByUserIdService = async (id_user) => {
  const messages = await Message.find({ id_user }).sort({ createdAt: -1 });

  return messages;
}
// Get message by ID
export const getMessageByIdService = async (id) => {
  const message = await Message.findById(id);
  return message;
};

// Delete a message
export const deleteMessageService = async (id) => {
  const message = await Message.findByIdAndDelete(id);

  return message;
};

// Update a message
export const updateMessageService = async (id, id_user, updateData) => {

  // 1. Vérifier que le message appartient à l'utilisateur
  await Message.findOne({ _id: id, id_user });



  // 2. Mettre à jour le message
  const updatedMessage = await Message.findByIdAndUpdate(
    id,
    {
      ...updateData,
      updatedAt: Date.now(),
    },
    { new: true, runValidators: true }
  );

  return updatedMessage;
};

