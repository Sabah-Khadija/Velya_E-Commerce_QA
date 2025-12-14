import Commande from "../models/Commande.model.js";
import Message from "../models/Message.model.js";
import ClientModel from "../models/Client.model.js";
import OfferModel from "../models/Offer.model.js";
import pkg from "whatsapp-web.js";
const { MessageMedia } = pkg;

import { client as whatsappClient } from "../config/whatsappConfig.js";

/* =========================
   HELPERS
========================= */

const normalizePhone = (number) => {
    if (!number) return null;
    const formatted = number.startsWith("+") ? number : `+${number}`;
    return `${formatted.replace(/\D/g, "")}@c.us`;
};

const sendWhatsAppMessage = async (chatId, content) => {
    await whatsappClient.sendMessage(chatId, content);
};

const loadMediaFromUrl = async (url) => {
    if (!url) return null;
    try {
        const fullUrl = url.startsWith("http")
            ? url
            : `http://localhost:5000${url}`;
        return await MessageMedia.fromUrl(fullUrl);
    } catch {
        return null;
    }
};

const sendToClients = async (clients, content) => {
    for (const client of clients) {
        const chatId = normalizePhone(client.customerPhone);
        if (!chatId) continue;

        try {
            await sendWhatsAppMessage(chatId, content);
            await new Promise((r) => setTimeout(r, 1000));
        } catch (error) {
            console.error(`❌ WhatsApp send failed: ${client.customerPhone}`, error);
        }
    }
};

/* =========================
   ORDER MESSAGE
========================= */

const processOrderMessage = async ({ number, message, orderId }) => {


    const chatId = normalizePhone(number);
    if (!chatId) {
        return { success: false, error: "Invalid phone number" };
    }

    const commande = await Commande.findById(orderId);
    if (!commande) {
        return { success: false, error: "Order not found" };
    }

    if (commande.statusMsg) {
        return { success: true, message: "Already sent" };
    }

    await sendWhatsAppMessage(chatId, message);

    commande.statusMsg = true;
    await commande.save();

    return { success: true };
};

/* =========================
   CONTROLLERS
========================= */

// Envoi message commande
export const sendMessage = async (req, res) => {
    const payload = Array.isArray(req.body) ? req.body : [req.body];
    const results = [];

    for (const item of payload) {
        try {
            results.push(await processOrderMessage(item));
        } catch (error) {
            results.push({ success: false, error: error.message });
        }
    }

    return res.status(200).json({ results });
};

// Envoi offre à tous les clients
export const sendOfferToAllClients = async (req, res) => {
    try {
        const { offerId } = req.body;

        const offer = await OfferModel.findById(offerId);
        if (!offer) {
            return res.status(404).json({ message: "Offer not found" });
        }

        if (offer.statusSend) {
            return res.status(400).json({ message: "Offer already sent" });
        }

        const clients = await ClientModel.find();

        const textMessage =
            `🔥 عرض جديد لك!\n\n${offer.text}\n🛒 رابط المتجر: ${offer.storeUrl}`;

        await sendToClients(clients, textMessage);

        const media = await loadMediaFromUrl(offer.image);
        if (media) {
            await sendToClients(clients, media);
        }

        offer.statusSend = true;
        await offer.save();

        return res.json({
            message: `✅ تم إرسال الرسائل إلى ${clients.length} عملاء`,
            sentCount: clients.length
        });

    } catch (error) {
        console.error("❌ sendOfferToAllClients:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
};

// Envoi message enregistré
export const sendMessageToClient = async (req, res) => {
    try {
        const { messageId } = req.body;


        const message = await Message.findById(messageId);
        if (!message) {
            return res.status(404).json({ error: "Message not found" });
        }

        if (message.statusSend) {
            return res.status(400).json({ error: "Message already sent" });
        }

        const clients = await ClientModel.find();
        const content = `${message.title}\n${message.content}`;

        await sendToClients(clients, content);

        message.statusSend = true;
        await message.save();

        return res.json({
            success: true,
            message: `Messages sent to ${clients.length} clients`
        });

    } catch (error) {
        console.error("❌ sendMessageToClient:", error);
        return res.status(500).json({ error: "Failed to send messages" });
    }
};
