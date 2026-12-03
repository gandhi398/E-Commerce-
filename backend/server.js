require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const app = express();
connectDB();
app.get('/', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'ShopMERN API is running' });
});
// 1. Middleware (always BEFORE routes)
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());

// 2. Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/coupons', require('./routes/coupon')); // Make sure your file is named coupon.js (or change to ./routes/coupons)
app.use('/api/analytics', require('./routes/analytics'));

// 3. Global JSON Error Handler (stops Express/Multer from returning HTML)
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
});

// 4. Start Server (always LAST)
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));