import {
  getAllOffersService,
  getOfferByIdService,
  createOfferService,
  updateOfferService,
  deleteOfferService,
  getOfferByIdUserService,
} from '../services/offer.service.js'

export const getAllOffers = async (req, res) => {
  try {
    const offers = await getAllOffersService()
    res.json(offers)
  } catch (err) {
    console.error('Error fetching offers:', err);
    res.status(500).json({ error: 'Failed to fetch offers' })
  }
}

export const getOfferById = async (req, res) => {
  try {
    const offer = await getOfferByIdService(req.params.id)
    res.json(offer)
  } catch (err) {
    console.error('Error fetching offer:', err);
    res.status(500).json({ error: 'Failed to fetch offer' })
  }
}

export const getOfferByIdUser = async (req, res) => {
  try {
    if (!req.params.id_user) {
      return res.status(400).json({ error: 'id_user est requis' })
    }
    const offer = await getOfferByIdUserService(req.params.id_user)
    res.json(offer)
  } catch (err) {
    console.error('Error fetching offer by user ID:', err);
    res.status(500).json({ error: 'Failed to fetch offer' })
  }
}



export const createOffer = async (req, res) => {
  try {
    if (!req.body.id_user) {
      return res.status(400).json({ error: 'id_user est requis' })
    }

    const file = req.files?.image?.[0]
    const offer = await createOfferService(req.body, file)
    res.status(201).json(offer)
  } catch (err) {
    console.error('Error creating offer:', err);
    res.status(500).json({ error: 'Failed to create offer' })
  }
}

export const updateOffer = async (req, res) => {
  try {
    const { id, id_user } = req.params;

    const file = req.files?.image?.[0]
    const offer = await updateOfferService(id_user, id, req.body, file)
    res.json(offer)
  } catch (err) {
    console.error('Error updating offer:', err);
    res.status(500).json({ error: 'Failed to update offer' })
  }
}

export const deleteOffer = async (req, res) => {
  try {
    await deleteOfferService(req.params.id)
    res.json({ message: 'Offer deleted successfully' })
  } catch (err) {
    console.error('Error deleting offer:', err);
    res.status(500).json({ error: 'Failed to delete offer' })
  }
}