import api from './api';

const DataApi = {
  /**
   * Récupère toutes les commandes
   * @returns {Promise} Liste des commandes
   */
  getAllOrders(id_user) {
    // If no user id is provided yet, return an empty structure so the UI
    // can render without triggering a 404 from the backend.
    if (!id_user) {
      return Promise.resolve({ confirmer: [] });
    }

    return api.get(`/data/afficher/${id_user}`)
      .then(response => response.data)
      .catch(error => {
        console.error('Error fetching orders:', error);
        throw error;
      });
  },


  sendWhatsAppMessages(messages) {
    console.log(messages);
    return api.post('/whatsapp/send-message', messages)
      .then(response => response.data)
      .catch(error => {
        console.error('Error sending WhatsApp messages:', error);
        throw error;
      });
  },

};

export default DataApi;