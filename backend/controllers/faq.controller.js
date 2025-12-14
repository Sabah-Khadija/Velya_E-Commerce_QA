
import FAQService from '../services/faq.service.js'; // Chemin correct vers votre service

export const createFAQ = async (req, res) => {
  try {


    const { id_user, question, answer } = req.body;
    if (!id_user || !question || !answer) {
      return res.status(400).json({ message: 'Les champs sont requis' });
    }

    const newFAQ = await FAQService.createFAQ(id_user, question, answer);
    res.status(201).json(newFAQ);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
  };
  
  export const getAllFAQs = async (req, res) => {
    try {
      const faqs = await FAQService.getAllFAQs();
      res.status(200).json(faqs);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  };

export const getFAQsByUserId = async (req, res) => {
  try {
    if (!req.params.id_user) {
      return res.status(400).json({ message: 'id_user est requis' });
    }
    const faq = await FAQService.getFAQsByUserId(req.params.id_user);
    res.json(faq);
  }
  catch (error) {
    res.status(500).json({ message: error.message });
  }
}

export const deleteFAQ = async (req, res, next) => {
    try {
      if (!req.params.id) {
        return res.status(400).json({ message: 'ID FAQ est requis' });
      }

      const result = await FAQService.deleteFAQ(req.params.id);
      if (!result) {
        return res.status(400).json({ message: 'FAQ non trouvée' });
      }

      res.status(204).end();
    } catch (err) {
      next(err);
    }
  };

export const updateFAQ = async (req, res, next) => {
  try {
    if (!req.params.id_user) {
      return res.status(400).json({ message: 'id_user est requis' });
    }
    if (!req.params.id) {
      return res.status(400).json({ message: 'id est requis' });
    }


    const { id, id_user } = req.params;
    const { question, answer } = req.body;


      const updated = await FAQService.updateFAQ(id_user, id, { question, answer });
      if (!updated) {
        return res.status(400).json({ message: 'FAQ non trouvée' });
      }

      res.status(200).json(updated);

  } catch (error) {
    // Handle unexpected errors
    res.status(500).json({ message: error.message });
  }
}  

