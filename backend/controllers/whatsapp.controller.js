
import {
    client as whatsappClient,
    connectionState,
    initializeClient,
    logoutClient,
    refreshConnectionState
} from "../config/whatsappConfig.js";

// Route pour l'état de connexion
export const getConnectionStatus = async (req, res) => {
    try {
        refreshConnectionState();

        return res.json({
            status: connectionState.status,
            qrCode: connectionState.qrCode,
            error: connectionState.lastError,
            sessionInfo: connectionState.userInfo,
            isConnected: connectionState.status === "connected"
        });
    } catch (error) {
        console.error("Status check error:", error);
        return res.status(500).json({ error: "Failed to check status" });
    }
};

// Route pour initialiser la connexion
export const initConnection = async (req, res) => {
    try {
        if (connectionState.status === "connected" || connectionState.status === "connecting") {
            return res.json({
                message: "Connection already in progress",
                status: connectionState.status
            });
        }

        console.log("🔄 Initializing WhatsApp connection...");
        initializeClient();

        return res.json({
            message: "Initialization started",
            status: "initializing"
        });
    } catch (error) {
        console.error("❌ Init error:", error);
        return res.status(500).json({ error: error.message });
    }
};

// Route pour déconnexion
export const logout = async (req, res) => {
    try {
        const success = await logoutClient();
        if (success) {
            return res.json({ message: "Successfully disconnected" });
        }
        return res.status(500).json({ error: "Failed to disconnect" });
    } catch (error) {
        console.error("❌ Logout error:", error);
        return res.status(500).json({ error: error.message });
    }
};


// Vérification de session
export const checkSession = async (req, res) => {
    try {
        refreshConnectionState();

        const state = whatsappClient.getState ? whatsappClient.getState() : 'UNKNOWN';
        const isAuthenticated = connectionState.status === "connected";

        console.log("🔍 Session check - State:", state, "ConnectionState:", connectionState.status);

        return res.json({
            valid: isAuthenticated,
            authenticated: isAuthenticated,
            connected: isAuthenticated,
            connecting: connectionState.status === "connecting",
            authenticatedState: connectionState.status === "authenticated",
            disconnected: connectionState.status === "disconnected",
            userInfo: connectionState.userInfo,
            qrCode: connectionState.qrCode,
            clientState: state,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error("❌ Erreur vérification session:", error);
        return res.status(500).json({
            valid: false,
            error: error.message || "Erreur serveur lors de la vérification"
        });
    }
};

// Récupération du QR Code
export const getQRCode = (req, res) => {
    try {

        return res.json({ qr: connectionState.qrCode });
    } catch (error) {
        console.error("❌ Erreur QR Code:", error);
        return res.status(500).json({ error: "Erreur serveur" });
    }
};