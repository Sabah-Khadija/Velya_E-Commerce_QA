import axiosPkg from 'axios';
const { default: axios } = axiosPkg;

import FAQ from '../models/faq.model.js';
import Client from '../models/Client.model.js';
import Confirmer from '../models/Confirmer.model.js';

class OpenRouterService {


  static async generateResponse(prompt, userNmb) {
    try {
      const userNumber = userNmb.replace('@c.us', '');

      const handlers = [
        () => this.checkGreetings(prompt, userNumber),
        () => this.checkFAQ(prompt),
        () => this.checkOrderInfo(prompt, userNumber),
        () => this.generateAIResponse(prompt)
      ];

      for (const handler of handlers) {
        const result = await handler();
        if (result) return result;
      }

      return this.getFallbackResponse();
    } catch (error) {
      console.error('Error in generateResponse:', error);
      return this.getFallbackResponse();
    }
  }


  static isGreeting(prompt) {
    const lower = prompt.toLowerCase();
    return {
      arabic: ['salam', 'سلام', 'مرحبا', 'marhaba'].some(g => lower.includes(g)),
      french: ['bonjour', 'salut', 'coucou', 'hello', 'hi'].some(g => lower.includes(g))
    };
  }

  static async getClientName(userNumber) {
    if (!userNumber) return null;
    const client = await Client.findOne({ customerPhone: userNumber }).lean();
    return client?.customerName || null;
  }

  static async checkGreetings(prompt, userNumber) {
    const { arabic, french } = this.isGreeting(prompt);
    if (!arabic && !french) return null;

    const base = arabic ? "السلام عليكم" : "Bonjour";
    const name = await this.getClientName(userNumber);

    return `${base}${name ? ' ' + name : ''}\n\nComment puis-je vous aider aujourd'hui ?`;
  }

  static async checkFAQ(prompt) {
    return (
      await this.findExactFAQ(prompt) ||
      await this.findSimilarFAQ(prompt)
    );
  }

  static async findExactFAQ(prompt) {
    const faq = await FAQ.findOne({ question: prompt }).lean();
    return faq?.answer || null;
  }

  static async findSimilarFAQ(prompt) {
    const faqs = await FAQ.find().lean();
    const match = faqs.find(f =>
      this.isSimilarQuestion(prompt, f.question)
    );
    return match?.answer || null;
  }

  static isOrderRelated(prompt) {
    const keywords = ['commande', 'livraison', 'colis', 'commamd', 'طلب', 'تتبع'];
    return keywords.some(k => prompt.toLowerCase().includes(k));
  }

  static async getClientOrders(userNumber) {
    return Confirmer.find()
      .populate({ path: 'clientId', match: { customerPhone: userNumber } })
      .populate('commandeId')
      .populate('produitId')
      .lean();
  }

  static formatOrders(confirmations) {
    let response = "Voici vos commandes :\n\n";

    for (const conf of confirmations.filter(c => c.clientId)) {
      response += `🔹 Référence: ${conf.reference}\n`;
      response += `📦 Produit: ${conf.produitId?.productName ?? 'Non spécifié'}\n`;
      response += `🔄 Statut: ${conf.commandeId?.status ?? 'Inconnu'}\n`;

      if (conf.commandeId?.shippedAt)
        response += `🚚 Expédié le: ${new Date(conf.commandeId.shippedAt).toLocaleDateString()}\n`;

      if (conf.commandeId?.deliveredAt)
        response += `✅ Livré le: ${new Date(conf.commandeId.deliveredAt).toLocaleDateString()}\n`;

      response += '\n';
    }

    return response;
  }

  static async checkOrderInfo(prompt, userNumber) {
    if (!this.isOrderRelated(prompt) || !userNumber) return null;

    const orders = await this.getClientOrders(userNumber);
    if (!orders.length) {
      return "Je n'ai pas trouvé de commande associée à votre numéro.";
    }
    return (
      this.formatOrders(orders) +
      "Pour plus d'informations sur une commande spécifique, donnez-moi sa référence."
    );
  }
  static async generateAIResponse(prompt) {
    try {
      const response = await axios.post(
        'https://openrouter.ai/api/v1/chat/completions',
        {
          model: "openrouter/auto",
          messages: [
            {
              role: 'system',
              content: `
  Tu es Velya, un assistant virtuel intelligent, spécialisé dans le service client en e-commerce.
  Tu es amical(e), professionnel(le), et toujours prêt(e) à aider.
  Tu parles en français, arabe et anglais et tu réponds de manière concise et utile.

  Règles:
  1. Réponses concises et soit en arabe, français ou en anglais
  2. Pour questions techniques, demander plus de détails
  3. Pour suivis de commande, demander la référence
  5. Transférer à un humain si besoin

  Spécialités:
  - Informations produits
  - Suivi commandes
  - Politique retours
  - Questions fréquentes
              `.trim()
            },
            {
              role: 'user',
              content: `Question: ${prompt}\n\nRéponds en français sauf si la question est en arabe.`
            }
          ],
          temperature: 0.7,
          max_tokens: 150
        },
        {
          headers: {
            'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
            'HTTP-Referer': process.env.OPENROUTER_REFERER,
            'Content-Type': 'application/json',
            'X-Title': 'Velya Assistant'
          },
          timeout: 10000
        }
      );

      const content = response?.data?.choices?.[0]?.message?.content;
      if (!content) throw new Error("Réponse vide");

      return this.postProcessResponse(content);
    } catch (error) {
      console.error('OpenRouter API Error:', error.message);
      throw new Error(
        'Désolé, je rencontre des difficultés techniques. Veuillez réessayer plus tard.'
      );
    }
  }

  static postProcessResponse(response) {
    let cleaned = response.replaceAll(/<[^>]*>?/gm, '');
    if (cleaned.length > 300)
      cleaned = cleaned.substring(0, 300) + '...';

    if (!/[.!?]$/.test(cleaned))
      cleaned += '.';
    return cleaned;
  }

  static isSimilarQuestion(q1, q2, threshold = 0.7) {
    const w1 = new Set(q1.toLowerCase().split(/\s+/));
    const w2 = new Set(q2.toLowerCase().split(/\s+/));
    const intersection = [...w1].filter(w => w2.has(w)).length;
    const union = new Set([...w1, ...w2]).size;
    return intersection / union > threshold;
  }

  static getFallbackResponse() {
    const fallbacks = [
      "Désolé, je n'ai pas pu traiter votre demande. Pouvez-vous reformuler ?",
      "Je rencontre quelques difficultés techniques. Pourriez-vous répéter votre question ?",
      "Un problème est survenu. Veuillez essayer à nouveau.",
      "عفوا، لم أتمكن من معالجة طلبك. هل يمكنك إعادة الصياغة؟"
    ];

    return fallbacks[Math.floor(Math.random() * fallbacks.length)];
  }
}

export default OpenRouterService; 