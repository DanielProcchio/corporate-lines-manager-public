import React, { useState, useEffect } from "react";
import api from "../services/api";
import Loader from "../components/Loader";
import { Bar, Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from "chart.js";
import {
  RiPhoneLine,
  RiPhoneFindLine,
  RiPhoneLockLine,
  RiComputerLine,
  RiMoneyDollarCircleLine,
  RiErrorWarningLine,
} from "react-icons/ri";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
);

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const response = await api.get("/dashboard");
        setData(response.data);
      } catch (err) {
        console.error("Error al cargar dashboard", err);
        setError("No se pudieron cargar los datos del dashboard.");
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  if (loading) return <Loader />;
  if (error)
    return (
      <div className="alert alert-danger">
        <RiErrorWarningLine className="me-2" />
        {error}
      </div>
    );

  // Formateador de moneda boliviana o general BS/USD
  const formatCurrency = (val) => {
    return new Intl.NumberFormat("es-BO", {
      style: "currency",
      currency: "BOB",
    }).format(val);
  };

  // Configuración de gráficos
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom",
        labels: {
          color: "var(--text-primary)",
          font: { family: "var(--font-family)", size: 14 },
        },
      },
    },
  };

  // 1. Gráfico de Consumo por Ciudad
  const ciudadLabels = data.consumo_por_ciudad.map((c) => c.name);
  const ciudadValues = data.consumo_por_ciudad.map((c) => c.value);
  const ciudadData = {
    labels: ciudadLabels,
    datasets: [
      {
        data: ciudadValues,
        backgroundColor: [
          "#4f46e5",
          "#10b981",
          "#f59e0b",
          "#06b6d4",
          "#ec4899",
          "#8b5cf6",
        ],
        borderWidth: 0,
      },
    ],
  };

  // 3. Gráfico de Consumo por Área
  const areaLabels = data.consumo_por_area.map((a) => a.name);
  const areaValues = data.consumo_por_area.map((a) => a.value);
  const areaData = {
    labels: areaLabels,
    datasets: [
      {
        label: "Consumo Mensual",
        data: areaValues,
        backgroundColor: "rgba(79, 70, 229, 0.85)",
        borderRadius: 6,
      },
    ],
  };

  return (
    <div>
      <div className="mb-4">
        <h2 className="fw-bold m-0 text-primary-emphasis">
          Dashboard Corporativo
        </h2>
        <p className="text-secondary">
          Monitoreo en tiempo real de líneas móviles y activos de
          telecomunicación
        </p>
      </div>

      {/* Fila de Tarjetas Estadísticas */}
      <div className="row g-4 mb-5">
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card-premium p-4 d-flex align-items-center justify-content-between">
            <div>
              <span className="text-secondary small fw-semibold text-uppercase">
                Costo Mensual Total
              </span>
              <h3 className="fw-bold mt-1 mb-0">
                {formatCurrency(data.costo_mensual_total)}
              </h3>
            </div>
            <div className="bg-primary bg-opacity-10 text-primary rounded p-3">
              <RiMoneyDollarCircleLine size={28} />
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card-premium p-4 d-flex align-items-center justify-content-between">
            <div>
              <span className="text-secondary small fw-semibold text-uppercase">
                Total Líneas
              </span>
              <h3 className="fw-bold mt-1 mb-0">{data.total_lineas}</h3>
              <span className="text-success small fw-medium">
                {data.lineas_vigentes} vigentes
              </span>
            </div>
            <div className="bg-success bg-opacity-10 text-success rounded p-3">
              <RiPhoneLine size={28} />
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card-premium p-4 d-flex align-items-center justify-content-between">
            <div>
              <span className="text-secondary small fw-semibold text-uppercase">
                Corte Temporal
              </span>
              <h3 className="fw-bold mt-1 mb-0">{data.lineas_corte_temporal}</h3>
              <span className="text-danger small fw-medium">
                {data.lineas_retiradas} retiradas
              </span>
            </div>
            <div className="bg-warning bg-opacity-10 text-warning rounded p-3">
              <RiPhoneFindLine size={28} />
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card-premium p-4 d-flex align-items-center justify-content-between">
            <div>
              <span className="text-secondary small fw-semibold text-uppercase">
                Celulares
              </span>
              <h3 className="fw-bold mt-1 mb-0">{data.total_equipos}</h3>
              <span className="text-info small fw-medium">
                {data.equipos_asignados} asignados
              </span>
            </div>
            <div className="bg-info bg-opacity-10 text-info rounded p-3">
              <RiComputerLine size={28} />
            </div>
          </div>
        </div>
      </div>

      {/* Fila de Gráficos */}
      <div className="row g-4 mb-4">
        {/* Gráfico 1: Consumo por Ciudad */}
        <div className="col-12 col-lg-6">
          <div
            className="card-premium p-4 d-flex flex-column"
            style={{ height: "380px" }}
          >
            <h5 className="fw-bold mb-3 card-title text-primary-emphasis">
              Consumo por Ciudad
            </h5>
            <div className="flex-grow-1 position-relative">
              {ciudadValues.length > 0 ? (
                <Doughnut data={ciudadData} options={chartOptions} />
              ) : (
                <div className="d-flex align-items-center justify-content-center h-100 text-secondary">
                  Sin consumos registrados
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Gráfico 3: Consumo por Área */}
        <div className="col-12 col-lg-6">
          <div
            className="card-premium p-4 d-flex flex-column"
            style={{ height: "380px" }}
          >
            <h5 className="fw-bold mb-3 card-title text-primary-emphasis">
              Consumo por Área
            </h5>
            <div className="flex-grow-1 position-relative">
              {areaValues.length > 0 ? (
                <Bar
                  data={areaData}
                  options={{
                    ...chartOptions,
                    indexAxis: "y",
                    plugins: {
                      legend: { display: false },
                    },
                    scales: {
                      x: {
                        grid: { color: "var(--border-color)" },
                        ticks: { color: "var(--text-secondary)" },
                      },
                      y: {
                        grid: { display: false },
                        ticks: { color: "var(--text-secondary)" },
                      },
                    },
                  }}
                />
              ) : (
                <div className="d-flex align-items-center justify-content-center h-100 text-secondary">
                  Sin consumos registrados
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
