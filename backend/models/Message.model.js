// models/Message.js
import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({

  id_user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  title: {
    type: String,
    trim: true
  },
  content: {
    type: String,
    required: true,
    trim: true
  },


  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  statusSend: {
    type: Boolean,
    default: false
  },
});


// Index pour améliorer les performances de recherche
messageSchema.index({ title: 'text', content: 'text' });




const Message = mongoose.model('Message', messageSchema, 'messages');

export default Message;