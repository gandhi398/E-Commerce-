import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { apiRequest, downloadFile } from '../api';

export default function AdminAnalytics() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
const [dateRange, setDateRange] = useState({ from: '', to: '' });
const [exporting, setExporting] = useState(false);

const handleExport = async (type) => {
  setExporting(true);
  try {
    const params = new URLSearchParams();
    if (dateRange.from) params.set('from', dateRange.from);
    if (dateRange.to) params.set('to', dateRange.to);

    const query = params.toString() ? `?${params.toString()}` : '';
    const today = new Date().toISOString().split('T')[0];

    await downloadFile(
      `/analytics/export/${type}${query}`,
      `${type}-report-${today}.csv`
    );
  } catch (err) {
    alert(err.message);
  } finally {
    setExporting(false);
  }
};
  useEffect(() => {
    apiRequest('/analytics')
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="empty">Loading analytics...</p>;

  const { summary, dailySales, topProducts } = data;

  return (
    <div className="analytics-container">
      {/* KPI Cards */}
      <div className="export-toolbar">
  <div className="date-inputs">
    <label>
      From
      <input
        type="date"
        value={dateRange.from}
        onChange={(e) => setDateRange({ ...dateRange, from: e.target.value })}
      />
    </label>
    <label>
      To
      <input
        type="date"
        value={dateRange.to}
        onChange={(e) => setDateRange({ ...dateRange, to: e.target.value })}
      />
    </label>
  </div>
  <div className="export-actions">
    <button disabled={exporting} onClick={() => handleExport('sales')}>
      {exporting ? 'Exporting...' : 'Export Sales CSV'}
    </button>
    <button disabled={exporting} onClick={() => handleExport('orders')}>
      {exporting ? 'Exporting...' : 'Export Orders CSV'}
    </button>
  </div>
</div>
      <div className="kpi-grid">
        <div className="kpi-card">
          <span>Total Revenue</span>
          <strong>${summary.totalRevenue.toLocaleString('en-IN')}</strong>
        </div>
        <div className="kpi-card">
          <span>Total Orders</span>
          <strong>{summary.totalOrders}</strong>
        </div>
        <div className="kpi-card">
          <span>Avg. Order Value</span>
          <strong>${summary.avgOrderValue.toLocaleString('en-IN')}</strong>
        </div>
        <div className="kpi-card">
          <span>Customers</span>
          <strong>{summary.totalCustomers}</strong>
        </div>
      </div>

      {/* Charts */}
      <div className="charts-grid">
        <div className="chart-card">
          <h3>Revenue (Last 30 Days)</h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={dailySales}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(val) => [`₹${val}`, 'Revenue']} />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#2563eb"
                fill="#bfdbfe"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3>Top 5 Products by Revenue</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={topProducts}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(val) => [`₹${val}`, 'Revenue']} />
              <Bar dataKey="revenue" fill="#16a34a" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}