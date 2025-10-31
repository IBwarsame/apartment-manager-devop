import React, { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import "../styles/App.css";

function Dashboard() {
  const [stats, setStats] = useState({
    apartments: { total: 0, available: 0, occupied: 0, maintenance: 0 },
    payments: { pending: 0, paid: 0, overdue: 0, totalRevenue: 0 },
    maintenance: { reported: 0, scheduled: 0, inProgress: 0, completed: 0 },
    tenants: { active: 0, pending: 0, ended: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  async function fetchDashboardData() {
    try {
      const [apartments, payments, maintenance, tenants] = await Promise.all([
        fetch("http://localhost:8000/api/apartments").then((res) => res.json()),
        fetch("http://localhost:8000/api/payments").then((res) => res.json()),
        fetch("http://localhost:8000/api/maintenance").then((res) => res.json()),
        fetch("http://localhost:8000/api/tenants").then((res) => res.json()),
      ]);

      setStats({
        apartments: {
          total: apartments.length,
          available: apartments.filter((a) => a.status === "available").length,
          occupied: apartments.filter((a) => a.status === "occupied").length,
          maintenance: apartments.filter((a) => a.status === "maintenance").length,
        },
        payments: {
          pending: payments.filter((p) => p.status === "pending").length,
          paid: payments.filter((p) => p.status === "paid").length,
          overdue: payments.filter((p) => p.status === "overdue").length,
          totalRevenue: payments
            .filter((p) => p.status === "paid")
            .reduce((sum, p) => sum + p.amount, 0),
        },
        maintenance: {
          reported: maintenance.filter((m) => m.status === "reported").length,
          scheduled: maintenance.filter((m) => m.status === "scheduled").length,
          inProgress: maintenance.filter(
            (m) => m.status === "in-progress"
          ).length,
          completed: maintenance.filter((m) => m.status === "completed").length,
        },
        tenants: {
          active: tenants.filter((t) => t.status === "active").length,
          pending: tenants.filter((t) => t.status === "pending").length,
          ended: tenants.filter((t) => t.status === "ended").length,
        },
      });
      setOnline(true);
    } catch (err) {
      console.error("Backend offline or fetch failed:", err);
      setOnline(false);
    } finally {
      setLoading(false);
    }
  }

  if (loading)
    return (
      <div className="loading" style={{ textAlign: "center" }}>
        Loading Dashboard...
      </div>
    );

  const occupancyRate =
    stats.apartments.total > 0
      ? Math.round((stats.apartments.occupied / stats.apartments.total) * 100)
      : 0;
  
  const paymentData = [
    { name: "Paid", value: stats.payments.paid, color: "#BDA18C" },
    { name: "Pending", value: stats.payments.pending, color: "#E6DCD3" },
    { name: "Overdue", value: stats.payments.overdue, color: "#3F352C" },
  ];

  return (
    <div className="dashboard" style={{ maxWidth: 1000, margin: "0 auto" }}>
      <h2 className="dashboard-title">Property Overview</h2>

      {!online && (
        <div
          style={{
            background: "#fee",
            border: "1px solid #fcc",
            padding: "1rem",
            borderRadius: "8px",
            marginBottom: "2rem",
            textAlign: "center",
          }}
        >
          ⚠️ Backend offline or unreachable
        </div>
      )}

      <div className="stats-bar" style={{ marginBottom: "3rem" }}>
        <div className="stat-card">
          <div className="stat-number">{stats.apartments.total}</div>
          <div className="stat-label">Total Apartments</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">{occupancyRate}%</div>
          <div className="stat-label">Occupancy Rate</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">
            ${stats.payments.totalRevenue.toLocaleString()}
          </div>
          <div className="stat-label">Total Revenue</div>
        </div>
      </div>

      <div
        style={{
          background: "var(--white)",
          borderRadius: "16px",
          padding: "2rem",
          border: "1px solid var(--light-beige)",
          boxShadow: "0 4px 25px rgba(63,53,44,0.1)",
        }}
      >
        <h3 style={{ marginBottom: "1rem", color: "var(--dark-brown)" }}>
          Payment Status
        </h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart
            data={paymentData}
            layout="vertical"
            margin={{ top: 15, right: 30, left: 0, bottom: 15 }}
          >
            <XAxis type="number" />
            <YAxis dataKey="name" type="category" />
            <Tooltip />
            <Bar dataKey="value" radius={10}>
              {paymentData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default Dashboard;