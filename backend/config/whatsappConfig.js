
import pkg from "whatsapp-web.js";
const { Client, LocalAuth } = pkg;
import * as qrcode from "qrcode";
import OpenRouterService from "../services/openrouter.service.js";
import Chat from "../models/Chat.model.js";

const connectionState = {
  qrCode: "",
  status: "disconnected",
  lastError: null,
  userInfo: null
};

// Configuration client optimisée
const client = new Client({
  authStrategy: new LocalAuth({
    dataPath: "./sessions",
    clientId: "whatsapp-bot"
  }),
  puppeteer: {
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-accelerated-2d-canvas",
      "--no-first-run",
      "--no-zygote",
      "--disable-gpu",
      "--single-process"
    ],
    executablePath: process.env.CHROME_PATH || undefined
  },
  webVersionCache: {
    type: "remote",
    remotePath: "https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.2412.54.html"
  },
  takeoverOnConflict: false,
  takeoverTimeoutMs: 0,
  userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
});

// Événement QR Code
client.on("qr", async (qr) => {
  console.log("📌 QR Code généré - Scan nécessaire");
  connectionState.status = "connecting";
  connectionState.lastError = null;

  try {
    const url = await qrcode.toDataURL(qr);
    connectionState.qrCode = url;
    console.log("✅ QR Code converti en Data URL");
  } catch (err) {
    console.error("❌ QR Code error:", err);
    connectionState.lastError = "QR generation error";
  }
});

// Authentification réussie
client.on("authenticated", (session) => {
  console.log("🔐 AUTHENTICATED - Session sauvegardée");
  connectionState.status = "authenticated";
  connectionState.lastError = null;
});

// Prêt à envoyer des messages
client.on("ready", () => {
  console.log("✅ WHATSAPP READY - Client opérationnel");

  connectionState.status = "connected";
  connectionState.qrCode = "";
  connectionState.lastError = null;

  if (client.info) {
    connectionState.userInfo = {
      wid: client.info.wid,
      pushname: client.info.pushname,
      platform: client.info.platform,
      phone: client.info.wid.user
    };
    console.log("👤 Info utilisateur:", connectionState.userInfo);
  }
});

// Échec d'authentification
client.on("auth_failure", (msg) => {
  console.error("❌ AUTH FAILURE:", msg);
  connectionState.status = "disconnected";
  connectionState.lastError = "Authentication failed: " + msg;
  connectionState.qrCode = "";
});

// Déconnexion
client.on("disconnected", (reason) => {
  console.log("⚠️ Client disconnected:", reason);
  connectionState.status = "disconnected";
  connectionState.lastError = reason;
  connectionState.qrCode = "";
  connectionState.userInfo = null;

  // Reconnexion automatique après 10 secondes
  setTimeout(() => {
    if (connectionState.status === "disconnected") {
      console.log("🔄 Tentative de reconnexion automatique...");
      initializeClient();
    }
  }, 10000);
});

// Changement d'état
client.on("change_state", (state) => {
  console.log("🔄 State changed:", state);
});

// Initialisation client
const initializeClient = () => {
  try {
    console.log("🚀 Initialisation WhatsApp...");

    // Reset state
    connectionState.status = "connecting";
    connectionState.lastError = null;

    client.initialize().catch(err => {
      console.error("❌ Initialize error:", err);
      connectionState.status = "failed";
      connectionState.lastError = err.message;
    });

  } catch (err) {
    console.error("❌ Init error:", err);
    connectionState.status = "failed";
    connectionState.lastError = err.message;
  }
};

// Déconnexion client
const logoutClient = async () => {
  try {
    console.log("🚪 Déconnexion WhatsApp...");
    await client.logout();
    await client.destroy();

    connectionState.status = "disconnected";
    connectionState.qrCode = "";
    connectionState.userInfo = null;
    connectionState.lastError = null;

    console.log("✅ Déconnexion réussie");
    return true;
  } catch (err) {
    console.error("❌ Logout error:", err);
    connectionState.lastError = err.message;
    return false;
  }
};

// Vérification d'état
const getClientStatus = () => {
  if (client?.info) {
    return "connected";
  }
  return connectionState.status;
};

// Actualisation de l'état de connexion
const refreshConnectionState = () => {
  if (client.info && connectionState.status !== "connected") {
    console.log("🔄 Mise à jour de l'état de connexion");
    connectionState.status = "connected";
    connectionState.userInfo = {
      wid: client.info.wid,
      pushname: client.info.pushname,
      platform: client.info.platform,
      phone: client.info.wid.user
    };
  }
  return connectionState;
};

// Gestion des messages entrants
client.on("message", async (msg) => {
  if (msg.fromMe || msg.isStatus) return;

  try {
    console.log(`📩 Message reçu de ${msg.from}: ${msg.body}`);

    const response = await OpenRouterService.generateResponse(msg.body, msg.from);
    await msg.reply(response);

    await Chat.create({
      user: msg.from,
      message: msg.body,
      response,
      timestamp: new Date()
    });

    console.log(`✅ Réponse envoyée à ${msg.from}`);
  } catch (err) {
    console.error("❌ Message error:", err);
    await msg.reply("⚠️ Une erreur est survenue, veuillez réessayer plus tard.");
  }
});

// Gestion des erreurs globales
client.on("error", (error) => {
  console.error("❌ Client error:", error);
  connectionState.lastError = error.message;
});

export {
  client,
  connectionState,
  initializeClient,
  logoutClient, 
  getClientStatus,
  refreshConnectionState
};