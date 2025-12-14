import { useState, useEffect } from "react";
import Button from "../../components/common/Button";
import { TiLocationArrow } from "react-icons/ti";
import axios from "axios";
import { FiEdit, FiTrash2 } from 'react-icons/fi';
import { FaSearch } from "react-icons/fa";
import authService from '../../services/authService';

const FaqManager = ({ token }) => {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [faqs, setFaqs] = useState([]);
  const [message, setMessage] = useState({ text: "", variant: "" });
  const [isLoading, setIsLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [id_user, setUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  // PAGINATION
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  // ===========================
  // 1️⃣ RÉCUPÉRER L'UTILISATEUR
  // ===========================
  useEffect(() => {
    const fetchUser = async () => {
      if (!token) return;

      try {
        const response = await authService.getMe(token);
        const userId =
          response?._id ||
          response?.user?._id ||
          response?.data?.user?._id ||
          response?.data?._id;

        if (userId) {
          setUser(userId);
        } else {
          console.error("User ID not found:", response);
        }
      } catch (err) {
        console.error("Failed to fetch user:", err);
      }
    };

    fetchUser();
  }, [token]);

  // ===========================
  // 2️⃣ CHARGER LES FAQ APRÈS userId
  // ===========================
  useEffect(() => {
    if (id_user) fetchFaqs();
  }, [id_user]);

  const fetchFaqs = async () => {
    if (!id_user) return;

    setIsLoading(true);
    try {
      const { data } = await axios.get(`http://localhost:5000/api/faqs/${id_user}`);
      setFaqs(data);
    } catch (err) {
      console.error("Fetch FAQs error:", err);
      setMessage({
        text: err.response?.data?.message || "Erreur de chargement des FAQs",
        variant: "error",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // ===========================
  // 3️⃣ AJOUT OU MISE À JOUR FAQ
  // ===========================
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!question.trim() || !answer.trim()) {
      setMessage({ text: "Veuillez remplir tous les champs.", variant: "error" });
      return;
    }

    if (!id_user) {
      setMessage({ text: "Utilisateur introuvable", variant: "error" });
      return;
    }

    setIsLoading(true);

    try {
      if (editingId) {
        await axios.put(
          `http://localhost:5000/api/faqs/${editingId}/${id_user}`,
          { question, answer }
        );
        setMessage({ text: "FAQ mise à jour avec succès", variant: "success" });

      } else {
        await axios.post("http://localhost:5000/api/faqs/", {
          question,
          answer,
          id_user,
        });
        setMessage({ text: "FAQ ajoutée avec succès", variant: "success" });
      }

      setQuestion("");
      setAnswer("");
      setEditingId(null);
      fetchFaqs();

    } catch (err) {
      console.error("FAQ error:", err);
      setMessage({
        text: err.response?.data?.message || "Erreur lors de l'opération",
        variant: "error",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // ===========================
  // 4️⃣ ÉDITER
  // ===========================
  const handleEdit = (faq) => {
    if (faq.question.length > 500 || faq.answer.length > 2000) {
      setMessage({ text: "La question ou la réponse dépasse la longueur autorisée.", variant: "error" });
      return;
    }
    setQuestion(faq.question);
    setAnswer(faq.answer);
    setEditingId(faq._id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ===========================
  // 5️⃣ SUPPRIMER
  // ===========================
  const handleDelete = async (id) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer cette FAQ ?")) return;

    try {
      await axios.delete(`http://localhost:5000/api/faqs/${id}`);

      setMessage({ text: "FAQ supprimée", variant: "success" });

      if (editingId === id) {
        setQuestion("");
        setAnswer("");
        setEditingId(null);
      }

      fetchFaqs();

    } catch (err) {
      console.error("Delete FAQ error:", err);
      setMessage({
        text: err.response?.data?.message || "Erreur de suppression",
        variant: "error",
      });
    }
  };

  // ===========================
  // 6️⃣ ANNULER L'ÉDITION
  // ===========================
  const handleCancelEdit = () => {
    setQuestion("");
    setAnswer("");
    setEditingId(null);
  };

  // ===========================
  // 7️⃣ MESSAGE AUTO-DISPARITION
  // ===========================
  useEffect(() => {
    if (message.text) {
      const timer = setTimeout(() => {
        setMessage({ text: "", variant: "" });
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  // ===========================
  // 8️⃣ SEARCH + PAGINATION
  // ===========================
  const searchedFaqs = faqs.filter(faq => {
    const lower = searchTerm.toLowerCase();
    return (
      lower === "" ||
      faq.question.toLowerCase().includes(lower) ||
      faq.answer.toLowerCase().includes(lower)
    );
  });

  const totalItems = searchedFaqs.length;
  const totalPages = Math.ceil(totalItems / pageSize);

  const startIndex = (currentPage - 1) * pageSize;
  const paginatedFaqs = searchedFaqs.slice(startIndex, startIndex + pageSize);

  const renderPagination = () => {
    if (totalPages <= 1) return null;

    const pages = [];
    let start = Math.max(1, currentPage - 2);
    let end = Math.min(totalPages, currentPage + 2);

    if (start > 1) pages.push("...");
    for (let i = start; i <= end; i++) pages.push(i);
    if (end < totalPages) pages.push("...");

    return (
      <div className="flex justify-center items-center gap-2 mt-6">

        <button
          disabled={currentPage === 1}
          onClick={() => setCurrentPage(1)}
          className="px-3 py-1 bg-gray-200 dark:bg-gray-700 rounded disabled:opacity-50"
        >
          « First
        </button>

        <button
          disabled={currentPage === 1}
          onClick={() => setCurrentPage(prev => prev - 1)}
          className="px-3 py-1 bg-gray-200 dark:bg-gray-700 rounded disabled:opacity-50"
        >
          ‹ Prev
        </button>

        {pages.map((p, index) => (
          <button
            key={index}
            onClick={() => typeof p === "number" && setCurrentPage(p)}
            disabled={p === "..."}
            className={`px-3 py-1 rounded 
              ${p === currentPage
                ? "bg-[#64FF07] text-black font-bold"
                : "bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200"
              }
            `}
          >
            {p}
          </button>
        ))}

        <button
          disabled={currentPage === totalPages}
          onClick={() => setCurrentPage(prev => prev + 1)}
          className="px-3 py-1 bg-gray-200 dark:bg-gray-700 rounded disabled:opacity-50"
        >
          Next ›
        </button>

        <button
          disabled={currentPage === totalPages}
          onClick={() => setCurrentPage(totalPages)}
          className="px-3 py-1 bg-gray-200 dark:bg-gray-700 rounded disabled:opacity-50"
        >
          Last »
        </button>

      </div>
    );
  };

  // ===========================
  // 9️⃣ RENDER UI
  // ===========================
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="bg-white dark:bg-black p-6 border-[#64FF07] border-2 rounded-lg shadow-lg">

        <h2 className="special-font text-5xl text-center mb-6 text-black dark:text-gray-100">
          <b>Gerer les FAQs</b>
        </h2>

        {/* SEARCH */}
        <div className="relative mb-6">
          <input
            type="text"
            placeholder="Rechercher une FAQ..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-10 pr-4 text-black focus:ring-2 focus:ring-[#64FF07] dark:border-gray-600 dark:bg-gray-800 dark:text-white"
          />
          <FaSearch className="absolute left-3 top-3 text-gray-400" />
        </div>

        {/* FORMULAIRE */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-black dark:text-gray-100 mb-1">
              Question
            </label>
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="w-full p-2 rounded-lg border dark:bg-gray-800 dark:text-white"
              placeholder="Saisir une question fréquente..."
            />
          </div>

          <div>
            <label className="block text-sm text-black dark:text-gray-100 mb-1">
              Réponse
            </label>
            <textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              rows={3}
              className="w-full p-2 rounded-lg border dark:bg-gray-800 dark:text-white"
              placeholder="Saisir la réponse associée..."
            />
          </div>

          <div className="flex gap-2">
            <Button
              type="submit"
              title={editingId ? "Mettre à jour" : "Ajouter la FAQ"}
              leftIcon={<TiLocationArrow />}
              containerClass="flex-center gap-2"
              className="text-black bg-gray-200 hover:bg-gray-300" disabled={isLoading}
            />

            {editingId && (
              <Button
                type="button"
                title="Annuler"
                onClick={handleCancelEdit}
                containerClass="flex-center gap-2"
                className="text-black bg-gray-200 hover:bg-gray-300" disabled={isLoading}
              />
            )}
          </div>
        </form>

        {/* MESSAGE */}
        {message.text && (
          <div
            className={`mt-4 px-4 py-3 rounded-lg text-sm font-medium ${
              message.variant === "success"
                ? "bg-green-100 text-green-800 dark:bg-green-700 dark:text-green-100"
                : "bg-red-100 text-red-800 dark:bg-red-700 dark:text-red-100"
              }`}
          >
            {message.text}
          </div>
        )}

        {/* PAGE SIZE SELECTOR */}
        <div className="flex justify-end mt-6">
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setCurrentPage(1);
            }}
            className="p-2 border rounded bg-white dark:bg-gray-700 dark:text-white"
          >
            <option value={5}>5 par page</option>
            <option value={10}>10 par page</option>
            <option value={20}>20 par page</option>
          </select>
        </div>

        {/* LISTE PAGINÉE */}
        <div className="mt-8">
          <h3 className="text-2xl font-bold text-black dark:text-white mb-4">
            {paginatedFaqs.length > 0 ? "Toutes les FAQs :" : "Aucune FAQ trouvée"}
          </h3>

          {paginatedFaqs.map((faq) => (
            <div
              key={faq._id}
              className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg mb-3 shadow-sm"
            >
              <p className="text-black dark:text-white">
                <b>Q :</b> {faq.question}
              </p>
              <p className="text-gray-800 dark:text-gray-300">
                <b>R :</b> {faq.answer}
              </p>

              <div className="flex gap-2 mt-2">
                <Button
                  onClick={() => handleEdit(faq)}
                  title="Modifier"
                  leftIcon={<FiEdit />}
                  containerClass="flex-center gap-2"
                  className="text-black bg-gray-200 hover:bg-gray-300" />
                <Button
                  onClick={() => handleDelete(faq._id)}
                  title="Supprimer"
                  leftIcon={<FiTrash2 />}
                  containerClass="flex-center gap-2"
                  className="text-black bg-gray-200 hover:bg-gray-300" />
              </div>
            </div>
          ))}

          {/* PAGINATION */}
          {renderPagination()}
        </div>

      </div>
    </div>
  );
};

export default FaqManager;
