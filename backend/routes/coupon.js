const express = require('express');
const Coupon = require('../models/Coupon');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

const router = express.Router();

// Admin: Create a coupon
router.post('/', auth, admin, async (req, res) => {
  try {
    const coupon = await Coupon.create(req.body);
    res.status(201).json(coupon);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Admin: List all coupons
router.get('/', auth, admin, async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json(coupons);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Admin: Delete a coupon
router.delete('/:id', auth, admin, async (req, res) => {
  try {
    await Coupon.findByIdAndDelete(req.params.id);
    res.json({ message: 'Coupon deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Customer: Validate a coupon against cart subtotal
router.post('/validate', auth, async (req, res) => {
  try {
    const { code, cartTotal } = req.body;
    const coupon = await Coupon.findOne({ code: code?.toUpperCase(), isActive: true });

    if (!coupon) return res.status(404).json({ message: 'Invalid promo code' });
    if (new Date(coupon.expiresAt) < new Date()) {
      return res.status(400).json({ message: 'This promo code has expired' });
    }
    if (cartTotal < coupon.minOrderAmount) {
      return res
        .status(400)
        .json({ message: `Minimum order of ₹${coupon.minOrderAmount} required` });
    }

    const discountAmount = Number(((cartTotal * coupon.discountPercent) / 100).toFixed(2));
    const finalTotal = Number((cartTotal - discountAmount).toFixed(2));

    res.json({
      code: coupon.code,
      discountPercent: coupon.discountPercent,
      discountAmount,
      finalTotal,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;