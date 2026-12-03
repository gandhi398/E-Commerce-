const express = require('express');
const Order = require('../models/Order');
const User = require('../models/User');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const { toCSV } = require('../utils/csvExport');
const router = express.Router();

// GET /api/analytics
router.get('/', auth, admin, async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [orderStats, totalCustomers] = await Promise.all([
      Order.aggregate([
        { $match: { status: { $ne: 'Cancelled' } } },
        {
          $facet: {
            summary: [
              {
                $group: {
                  _id: null,
                  totalRevenue: { $sum: '$totalAmount' },
                  totalOrders: { $sum: 1 },
                  avgOrderValue: { $avg: '$totalAmount' },
                },
              },
            ],
            dailySales: [
              { $match: { createdAt: { $gte: thirtyDaysAgo } } },
              {
                $group: {
                  _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                  revenue: { $sum: '$totalAmount' },
                  orders: { $sum: 1 },
                },
              },
              { $sort: { _id: 1 } },
              { $project: { _id: 0, date: '$_id', revenue: 1, orders: 1 } },
            ],
            topProducts: [
              { $unwind: '$items' },
              {
                $group: {
                  _id: '$items.name',
                  unitsSold: { $sum: '$items.quantity' },
                  revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
                },
              },
              { $sort: { revenue: -1 } },
              { $limit: 5 },
              { $project: { _id: 0, name: '$_id', unitsSold: 1, revenue: 1 } },
            ],
          },
        },
      ]),
      User.countDocuments({ role: 'customer' }),
    ]);

    const summary = orderStats[0]?.summary[0] || {
      totalRevenue: 0,
      totalOrders: 0,
      avgOrderValue: 0,
    };

    res.json({
      summary: {
        totalRevenue: Number(summary.totalRevenue.toFixed(2)),
        totalOrders: summary.totalOrders,
        avgOrderValue: Number(summary.avgOrderValue.toFixed(2)),
        totalCustomers,
      },
      dailySales: orderStats[0]?.dailySales || [],
      topProducts: orderStats[0]?.topProducts || [],
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Helper to build optional date range filter
function buildDateFilter(from, to) {
  if (!from && !to) return null;
  const range = {};
  if (from) range.$gte = new Date(from);
  if (to) {
    const end = new Date(to);
    end.setHours(23, 59, 59, 999);
    range.$lte = end;
  }
  return range;
}

// GET /api/analytics/export/orders?from=YYYY-MM-DD&to=YYYY-MM-DD&status=All
router.get('/export/orders', auth, admin, async (req, res) => {
  try {
    const { from, to, status } = req.query;
    const filter = {};

    const dateRange = buildDateFilter(from, to);
    if (dateRange) filter.createdAt = dateRange;
    if (status && status !== 'All') filter.status = status;

    const orders = await Order.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    const rows = orders.map((o) => ({
      orderId: o._id.toString(),
      date: new Date(o.createdAt).toISOString().split('T')[0],
      customerName: o.user?.name || 'N/A',
      customerEmail: o.user?.email || 'N/A',
      items: o.items.map((i) => `${i.name} (x${i.quantity})`).join('; '),
      couponCode: o.couponCode || '',
      discountAmount: (o.discountAmount || 0).toFixed(2),
      totalAmount: o.totalAmount.toFixed(2),
      paymentStatus: o.paymentStatus || 'Pending',
      status: o.status,
      shippingAddress: o.shippingAddress,
    }));

    const headers = [
      { key: 'orderId', label: 'Order ID' },
      { key: 'date', label: 'Date' },
      { key: 'customerName', label: 'Customer Name' },
      { key: 'customerEmail', label: 'Customer Email' },
      { key: 'items', label: 'Items' },
      { key: 'couponCode', label: 'Coupon' },
      { key: 'discountAmount', label: 'Discount (INR)' },
      { key: 'totalAmount', label: 'Total (INR)' },
      { key: 'paymentStatus', label: 'Payment Status' },
      { key: 'status', label: 'Order Status' },
      { key: 'shippingAddress', label: 'Shipping Address' },
    ];

    const csv = toCSV(headers, rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="orders-report-${Date.now()}.csv"`
    );
    res.send(csv);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/analytics/export/sales?from=YYYY-MM-DD&to=YYYY-MM-DD
router.get('/export/sales', auth, admin, async (req, res) => {
  try {
    const { from, to } = req.query;
    const match = { status: { $ne: 'Cancelled' } };

    const dateRange = buildDateFilter(from, to);
    if (dateRange) match.createdAt = dateRange;

    const dailyReport = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          ordersCount: { $sum: 1 },
          unitsSold: { $sum: { $sum: '$items.quantity' } },
          discountsGiven: { $sum: { $ifNull: ['$discountAmount', 0] } },
          netRevenue: { $sum: '$totalAmount' },
        },
      },
      { $sort: { _id: -1 } },
      {
        $project: {
          _id: 0,
          date: '$_id',
          ordersCount: 1,
          unitsSold: 1,
          discountsGiven: { $round: ['$discountsGiven', 2] },
          netRevenue: { $round: ['$netRevenue', 2] },
        },
      },
    ]);

    const headers = [
      { key: 'date', label: 'Date' },
      { key: 'ordersCount', label: 'Orders' },
      { key: 'unitsSold', label: 'Units Sold' },
      { key: 'discountsGiven', label: 'Discounts (INR)' },
      { key: 'netRevenue', label: 'Net Revenue (INR)' },
    ];

    const csv = toCSV(headers, dailyReport);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="sales-report-${Date.now()}.csv"`
    );
    res.send(csv);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;