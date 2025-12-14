import { useState, useEffect } from 'react';
import axios from 'axios';
import Chart from "react-apexcharts";
import Button from "../common/Button";
import authService from '../../services/authService';

export default GeographicStatsChart; function GeographicStatsChart({ token }) {
  const [stats, setStats] = useState({
    summary: {},
    countryStats: [],
    cityStats: [],
    timelineStats: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [id_user, setUser] = useState(null);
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

  useEffect(() => {
    if (!id_user) return;

    const fetchStats = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`http://localhost:5000/api/stats/geographic/${id_user}`);
        setStats(response.data.data);
        setError(null);
      } catch (err) {
        setError(err.response?.data?.message || err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [id_user]);

  // Filtrer les statistiques des villes par pays sélectionné
  const filteredCityStats = selectedCountry
    ? stats.cityStats.filter(city => city.country === selectedCountry)
    : [];

  // Options du graphique pour les données par pays
  const countryChartOptions = {
    colors: ["#64FF07"],

    chart: {
      fontFamily: "Outfit, sans-serif",
      height: 180,
      type: "bar",
      toolbar: {
        show: false,
      },
      events: {
        dataPointSelection: (event, chartContext, config) => {
          const country = stats.countryStats[config.dataPointIndex].country;
          setSelectedCountry(country);
        }
      }
    },
    plotOptions: {
      horizontal: false,
      columnWidth: "30%",
      borderRadius: 5,
      borderRadiusApplication: "end",
    },
    dataLabels: {
      enabled: false,
    },
    stroke: {
      show: true,
      width: 5,
      colors: ["transparent"],
    },
    xaxis: {
      categories: stats.countryStats?.map(stat => stat.country) || [],
    },
    yaxis: {
      title: {
        text: "Nombre de clients"
      },
    },
    tooltip: {
      y: {
        formatter: function (val) {
          return val + " clients";
        }
      }
    }
  };

  // Options du graphique pour les données par ville
  const cityChartOptions = {
    colors: ["#64FF07"],

    ...countryChartOptions,
    xaxis: {
      categories: filteredCityStats?.map(stat => stat.city) || [],
    },
    chart: {
      ...countryChartOptions.chart,
      events: {
        dataPointSelection: (event, chartContext, config) => {
          const city = filteredCityStats[config.dataPointIndex].city;
          setSelectedCountry(city);
        }
      }
    }
  };



  const countrySeries = [
    {
      name: "Clients",
      data: stats.countryStats?.map(stat => stat.totalClients) || []
    }
  ];

  const citySeries = [
    {
      name: "Clients",
      data: filteredCityStats?.map(stat => stat.clientCount) || []
    }
  ];

  const handleBackToCountries = () => {
    setSelectedCountry(null);
  };

  if (loading) return (
    <div className="rounded-2xl border border-gray-200 bg-white px-5 pb-5 pt-5 dark:border-gray-800 dark:bg-white/[0.03] sm:px-6 sm:pt-6">
      <div className="flex h-64 items-center justify-center">
        <div className="flex animate-pulse space-x-4">
          <div className="flex-1 space-y-4 py-1">
            <div className="h-4 w-3/4 rounded bg-gray-200 dark:bg-gray-700"></div>
            <div className="space-y-2">
              <div className="h-4 rounded bg-gray-200 dark:bg-gray-700"></div>
              <div className="h-4 w-5/6 rounded bg-gray-200 dark:bg-gray-700"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
  
  if (error) return (
    <div className="rounded-2xl border border-gray-200 bg-white px-5 pb-5 pt-5 dark:border-gray-800 dark:bg-white/[0.03] sm:px-6 sm:pt-6">
      <div className="rounded-lg bg-red-50 p-4 text-red-500 dark:bg-red-900/10">
        Erreur lors du chargement des statistiques géographiques: {error}
      </div>
    </div>
  );

  return (
    <div className="rounded-2xl border border-gray-200 bg-white px-5 pb-5 pt-5 dark:border-gray-800 dark:bg-white/[0.03] sm:px-6 sm:pt-6">
      <div className="mb-6 flex flex-col gap-5 sm:flex-row sm:justify-between">
        <div className="w-full">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            {selectedCountry ? `Villes en ${selectedCountry}` : 'Répartition géographique'}
          </h3>
          <p className="text-theme-sm mt-1 text-gray-500 dark:text-gray-400">
            {selectedCountry
              ? `Répartition des clients par ville en ${selectedCountry}`
              : 'Répartition des clients par pays'}
          </p>
        </div>
        {selectedCountry && (
          <Button
            onClick={handleBackToCountries}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Retour aux pays
          </Button>
        )}
      </div>
      <div className="custom-scrollbar max-w-full overflow-x-auto">
        <div className="-ml-5 min-w-[650px] pl-2 xl:min-w-full">
          {selectedCountry ? (
            <Chart
              options={cityChartOptions}
              series={citySeries}
              type="bar" height={360}
            />
          ) : (
            <Chart
              options={countryChartOptions}
              series={countrySeries}
                type="bar" height={200}
            />
          )}
        </div>
      </div>

      <div className="mt-6">
        <h3 className="mb-4 text-lg font-semibold text-gray-800 dark:text-white/90">
          {selectedCountry ? 'Statistiques par ville' : 'Statistiques par pays'}
        </h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>
                {selectedCountry ? (
                  <>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-300">Ville</th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-300">Clients</th>
                  </>
                ) : (
                  <>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-300">Pays</th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-300">Clients</th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-300">Villes</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white dark:divide-gray-700 dark:bg-gray-900">
              {selectedCountry ? (
                filteredCityStats?.map((stat, index) => (
                  <tr key={`city-${index}`}>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{stat.city}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{stat.clientCount}</td>
                  </tr>
                ))
              ) : (
                stats.countryStats?.map((stat, index) => (
                  <tr
                    key={`country-${index}`}
                    className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800"
                    onClick={() => setSelectedCountry(stat.country)}
                  >
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">{stat.country}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{stat.totalClients}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{stat.uniqueCitiesCount}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}