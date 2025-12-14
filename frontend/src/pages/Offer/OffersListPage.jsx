import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../../components/common/Button";
import { FaPlus, FaEdit, FaTrash, FaShare, FaSearch, FaFilter, FaCalendarAlt } from "react-icons/fa";
import offerApi from "../../services/offerApi"; 
import authService from '../../services/authService';


const OffersListPage = ({ token }) => {
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [messageInfo, setMessageInfo] = useState({ text: "", variant: "" });
  const navigate = useNavigate();
  const [id_user, setUser] = useState('');

  useEffect(() => {
    const loadUser = async () => {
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
          console.error("User ID not found in getMe() response:", response);
        }

      } catch (err) {
        console.error("Failed to load user:", err);
      }
    };

    loadUser();
  }, [token]);


  useEffect(() => {
    if (!id_user) return;
    const fetchOffers = async () => {
      try {
        const data = await offerApi.getOfferByIdUser(id_user);
        setOffers(data);
      } catch (error) {
        console.error('Error loading offers:', error);
        setMessageInfo({
          text: 'Failed to load offers',
          variant: 'error'
        });
      } finally {
        setLoading(false);
      }
    };
    fetchOffers();
  }, [id_user]);

  const fetchOffers = async () => {
    try {
      const data = await offerApi.getOfferByIdUser(id_user);
      setOffers(data);
    } catch (error) {
      console.error('Error loading offers:', error);
      setMessageInfo({
        text: 'Failed to load offers',
        variant: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const deleteOffer = async (offerId) => {
    if (!window.confirm('Are you sure you want to delete this offer?')) return;
    try {
      await offerApi.deleteOffer(offerId);
      setMessageInfo({
        text: 'Offer deleted successfully',
        variant: 'success'
      });
      fetchOffers();
    } catch (error) {
      console.error('Error deleting offer:', error);
      setMessageInfo({
        text: 'Failed to delete offer',
        variant: 'error'
      });
    }
  };

  const shareOffer = async (offerId, id_user) => {
    try {
      const result = await offerApi.shareOfferViaWhatsApp(offerId, id_user);
      setMessageInfo({
        text: result.message || 'Offer shared successfully',
        variant: 'success'
      });
      // Update the status in local state
      setOffers(offers.map(offer =>
        offer._id === offerId ? { ...offer, statusSend: true } : offer
      ));
    } catch (error) {
      console.error('Error sharing offer:', error);
      setMessageInfo({
        text: 'Failed to share offer',
        variant: 'error'
      });
    }
  };

  const filteredOffers = offers.filter(offer => {
    // Filter by search term
    const matchesSearch = searchTerm === "" ||
      offer.text.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (offer.storeUrl && offer.storeUrl.toLowerCase().includes(searchTerm.toLowerCase()));

    // Filter by date
    const matchesDate = dateFilter === "" ||
      new Date(offer.createdAt).toLocaleDateString() === new Date(dateFilter).toLocaleDateString();

    // Filter by status
    const matchesStatus = statusFilter === "all" ||
      (statusFilter === "sent" && offer.statusSend) ||
      (statusFilter === "unsent" && !offer.statusSend);

    return matchesSearch && matchesDate && matchesStatus;
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="rounded-lg border-2 border-[#64FF07] bg-white p-6 shadow-lg dark:bg-black">
        <div className="mb-8 flex items-center justify-between">
          <h2 className="special-font text-5xl text-black dark:text-gray-100">
            <b>Offers List</b>
          </h2>
          <Button
            title="New Offer"
            leftIcon={<FaPlus />}
            containerClass="flex-center gap-2"
            className="bg-black text-white"
            onClick={() => navigate('/createOffer')}
          />
        </div>

        {messageInfo.text && (
          <div
            className={`mb-6 rounded-lg px-4 py-3 text-sm font-medium ${messageInfo.variant === "success"
              ? "bg-green-100 text-green-800 dark:bg-green-700 dark:text-green-100"
              : "bg-red-100 text-red-800 dark:bg-red-700 dark:text-red-100"
              }`}
          >
            {messageInfo.text}
          </div>
        )}

        <div className="mb-8 flex flex-col gap-4">
          <div className="relative">
            <input
              type="text"
              placeholder="Search offers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-10 pr-4 text-black focus:border-transparent focus:ring-2 focus:ring-[#64FF07] dark:border-gray-600 dark:bg-gray-800 dark:text-white"
            />
            <FaSearch className="absolute left-3 top-3 text-gray-400" />
          </div>

          <div className="flex flex-col gap-4 md:flex-row">
            <div className="relative flex-1">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full appearance-none rounded-lg border border-gray-300 bg-white py-2 pl-10 pr-4 text-black focus:border-transparent focus:ring-2 focus:ring-[#64FF07] dark:border-gray-600 dark:bg-gray-800 dark:text-white"
              >
                <option value="all">All Statuses</option>
                <option value="sent">Sent</option>
                <option value="unsent">Unsent</option>
              </select>
              <FaFilter className="absolute left-3 top-3 text-gray-400" />
            </div>

            <div className="relative flex-1">
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-10 pr-4 text-black focus:border-transparent focus:ring-2 focus:ring-[#64FF07] dark:border-gray-600 dark:bg-gray-800 dark:text-white"
              />
              <FaCalendarAlt className="absolute left-3 top-3 text-gray-400" />
            </div>
          </div>
        </div>

        {loading ? (

          <div className="my-12 text-center">
            <div className="inline-block size-12 animate-spin rounded-full border-y-2 border-[#64FF07]"></div>
            <p className="mt-4 text-black dark:text-gray-100">Chargement des offers...</p>
          </div>

        ) : filteredOffers.length === 0 ? (
            <div className="py-12 text-center text-black dark:text-gray-300">
              <p className="text-xl">No offers match your criteria</p>
            <Button
                title="Create New Offer"
              containerClass="flex-center gap-2 mt-4 mx-auto"
                className="bg-black text-white"
              onClick={() => navigate('/createOffer')}
            />
          </div>
        ) : (
              <div className="grid grid-cols-1 gap-6  md:grid-cols-2">
                {filteredOffers.map(offer => (
                  <div
                    key={offer._id}
                    className={`overflow-hidden rounded-lg border transition-all hover:shadow-lg ${offer.statusSend
                      ? "border-green-500 bg-green-50 dark:bg-green-900/30"
                      : "border-gray-200 dark:border-gray-700"
                      }`}
                  >
                {offer.image && (
                  <img
                    src={offer.image}
                    alt="Offer"
                        className="h-48 w-full object-cover"
                  />
                )}
                <div className="p-4">
                      <p className="mb-3 text-black dark:text-gray-100">{offer.text}</p>
                  {offer.storeUrl && (
                    <a
                      href={offer.storeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                          className="mb-4 inline-block text-blue-500 hover:underline"
                    >
                      Visit Store
                    </a>
                  )}
                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          {new Date(offer.createdAt).toLocaleDateString()}
                        </span>
                        {offer.statusSend && (
                          <span className="rounded-full bg-green-100 px-2 py-1 text-xs text-green-800 dark:bg-green-800 dark:text-green-100">
                            Sent
                          </span>
                        )}
                      </div>
                      <div className="mt-5 flex items-center justify-between">
                    <Button
                      title="Edit"
                      leftIcon={<FaEdit />}
                      containerClass="flex-center gap-1"
                          className="bg-gray-200 text-black hover:bg-gray-300"
                          onClick={() => navigate(`/offers/edit/${offer._id}/${offer.id_user}`)}
                    />
                    <Button
                      title="Share"
                      leftIcon={<FaShare />}
                      containerClass="flex-center gap-1"
                          className="bg-black text-white"
                      onClick={() => shareOffer(offer._id)}
                    />
                    <Button
                      title="Delete"
                      leftIcon={<FaTrash />}
                      containerClass="flex-center gap-1"
                          className="bg-red-600 text-white hover:bg-red-700"
                      onClick={() => deleteOffer(offer._id)}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default OffersListPage;