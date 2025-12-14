import { useState, useEffect } from "react";
import Button from "../../components/common/Button";
import { FaQrcode, FaSyncAlt, FaTimes, FaExternalLinkAlt } from "react-icons/fa";

const WhatsAppConnection = () => {
  const [connection, setConnection] = useState({
    status: "disconnected",
    qrCode: null,
    error: null,
    sessionInfo: null
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isOpeningWhatsApp, setIsOpeningWhatsApp] = useState(false);

  const fetchStatus = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/whatsapp/status");
      const data = await response.json();

      setConnection({
        status: data.status,
        qrCode: data.qrCode,
        error: data.error,
        sessionInfo: data.sessionInfo || null
      });


    } catch (err) {
      console.error("Error fetching status:", err);
      setConnection(prev => ({
        ...prev,
        error: "Failed to fetch status"
      }));
    }
  };

  const initConnection = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("http://localhost:5000/api/whatsapp/init", {
        method: "POST"
      });
      const data = await response.json();

      if (data.error) {
        setConnection(prev => ({
          ...prev,
          error: data.error
        }));
      } 
    } catch (err) {
      console.error("Error initializing connection:", err);
      setConnection(prev => ({
        ...prev,
        error: "Failed to initialize connection"
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const disconnect = async () => {
    setIsLoading(true);
    try {
      await fetch("http://localhost:5000/api/whatsapp/logout", { method: "POST" });
      await fetchStatus();
    } catch (err) {
      console.error("Error disconnecting:", err);
      setConnection(prev => ({
        ...prev,
        error: "Failed to disconnect"
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const openWhatsAppWeb = async () => {
    setIsOpeningWhatsApp(true);
    try {
      const sessionCheck = await fetch("http://localhost:5000/api/whatsapp/check-session");
      const sessionData = await sessionCheck.json();

      if (sessionData.valid) {
        window.open("https://web.whatsapp.com", "_blank", "noopener,noreferrer");
      } else {
        setConnection(prev => ({
          ...prev,
          error: "Session invalide, veuillez vous reconnecter"
        }));
      }
    } catch (err) {
      console.error("Error checking session:", err);
      setConnection(prev => ({
        ...prev,
        error: "Erreur lors de l'ouverture de WhatsApp"
      }));
    } finally {
      setIsOpeningWhatsApp(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  const renderStatus = () => {
    switch (connection.status) {
      case "connected":
        return (
          <div className="container mx-auto px-4 py-8">

            <div className="rounded-lg border-2 border-[#64FF07] bg-white p-6 shadow-lg dark:bg-black">
              <h2 className="special-font mb-6 text-center text-5xl text-black dark:text-gray-100">
                <b>Connecté à WhatsApp</b>
              </h2>

              <p className="mt-2 bg-white text-lg dark:bg-black dark:text-green-400">
              Prêt à envoyer des messages
            </p>
            {connection.sessionInfo && (
                <div className="mt-4 text-sm text-gray-600 dark:text-gray-300 bg-white dark:bg-black p-4 rounded-lg">
                <p><strong>Nom:</strong> {connection.sessionInfo.pushname}</p>
                <p><strong>Numéro:</strong> {connection.sessionInfo.phone}</p>
                <p><strong>Plateforme:</strong> {connection.sessionInfo.platform}</p>
              </div>
            )}
          </div>
          </div>
        );
      case "connecting":
      case "authenticated":
        return (
          <div className=" bg-white dark:bg-black flex flex-col items-center">
            <h5 className="text-lg text-black dark:text-gray-100 mb-4 font-medium">
              {connection.status === "authenticated" ? "Authentification réussie - Finalisation..." : "Scannez le QR Code avec WhatsApp"}
            </h5>
            {connection.qrCode ? (
              <div className="flex flex-col items-center">
                <div className="p-4 bg-white rounded-lg border-2 border-green-500 shadow-lg">
                  <img
                    src={connection.qrCode}
                    alt="QR Code"
                    className="w-64 h-64"
                  />
                </div>
                <p className="mt-4 text-sm text-gray-500 dark:text-gray-400 text-center max-w-md">
                  {connection.status === "authenticated"
                    ? "📱 Vérifiez votre téléphone pour confirmer la connexion..."
                    : "Ouvrez WhatsApp sur votre téléphone > Paramètres > Appareils connectés > Connecter un appareil"
                  }
                </p>
              </div>
            ) : (
                <div className="flex flex-col items-center my-6">
                  <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500 mb-4"></div>
                  <p className="text-gray-500 dark:text-gray-400">
                    Génération du QR Code...
                  </p>
              </div>
            )}
          </div>
        );
      default:
        return (
          <div className="bg-white dark:bg-black flex flex-col items-center p-6 rounded-lg">
            <FaTimes className="text-red-500 text-6xl mb-4" />
            <h3 className="text-2xl text-black dark:text-gray-100 font-semibold">Déconnecté</h3>
            <p className="text-gray-500 dark:text-gray-400 mt-2">
              {connection.error || "Non connecté à WhatsApp"}
            </p>
          </div>
        );
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="bg-white dark:bg-black p-8 border-2 border-green-500 rounded-xl shadow-2xl">
        <h2 className="special-font text-5xl text-center mb-6 text-black dark:text-gray-100">
          <b>   Connexion WhatsApp
          </b>
        </h2>

        {connection.error && (
          <div className={`mb-6 px-4 py-3 rounded-lg text-sm font-medium ${connection.status === "connected"
            ? "bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100"
            : "bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100"
            }`}>
            {connection.error}
          </div>
        )}

        <div className="text-center my-8">
          {renderStatus()}
        </div>

        <div className="flex flex-col sm:flex-row justify-center gap-4 mt-8">
          {connection.status !== "connected" ? (
            <Button
              onClick={initConnection}
              leftIcon={isLoading ? <FaSyncAlt className="animate-spin" /> : <FaQrcode />}
              title={isLoading ? "Connexion..." : "Connecter WhatsApp"}
              className="bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
              disabled={isLoading || connection.status === "connecting" || connection.status === "authenticated"}
            />
          ) : (
              <>
                <Button
                  onClick={disconnect}
                leftIcon={<FaTimes />}
                  title="Déconnecter"
                  className="bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
                disabled={isLoading}
                />
                <Button
                  onClick={openWhatsAppWeb}
                  leftIcon={isOpeningWhatsApp ? <FaSyncAlt className="animate-spin" /> : <FaExternalLinkAlt />}
                  title={isOpeningWhatsApp ? "Ouverture..." : "Ouvrir WhatsApp Web"}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
                  disabled={isOpeningWhatsApp}
                />
              </>
          )}

          <Button
            onClick={fetchStatus}
            leftIcon={<FaSyncAlt />}
            title="Actualiser"
            className="bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-black dark:text-white font-semibold py-3 px-6 rounded-lg transition-colors"
            disabled={isLoading || isOpeningWhatsApp}
          />
        </div>

        <div className="text-center text-sm text-gray-500 dark:text-gray-400 mt-8 p-4 bg-white dark:bg-black rounded-lg">
          {connection.status === "connected" 
            ? "✅ WhatsApp est connecté. Les messages seront envoyés automatiquement lors du traitement des commandes."
            : connection.status === "authenticated"
              ? "🔐 Authentification réussie! Vérifiez votre téléphone pour finaliser la connexion."
              : "📱 Assurez-vous que votre téléphone est connecté à Internet pendant la configuration."
          }
        </div>
      </div>
    </div>
  );
};

export default WhatsAppConnection;