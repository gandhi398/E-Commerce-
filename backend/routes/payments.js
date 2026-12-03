
const express = require('express');
const crypto = require('crypto');
const Razorpay = require('razorpay');
const auth = require('../middleware/auth');
const Order = require('../models/Order');
const Product = require('../models/Product');
const router = express.Router();
const { sendEmail, buildOrderConfirmationEmail } = require('../utils/sendEmail');
const Coupon = require('../models/Coupon');
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// 1. Create a Razorpay order
router.post('/create-order', auth, async (req, res) => {
  try {
    const { amount, couponCode } = req.body;
    let finalAmount = amount;

    if (couponCode) {
      const coupon = await Coupon.findOne({
        code: couponCode.toUpperCase(),
        isActive: true,
        expiresAt: { $gt: new Date() },
      });

      if (coupon && amount >= coupon.minOrderAmount) {
        const discount = (amount * coupon.discountPercent) / 100;
        finalAmount = Math.max(1, Number((amount - discount).toFixed(2)));
      }
    }

    const rpOrder = await razorpay.orders.create({
      amount: Math.round(finalAmount * 100), // paise
      currency: 'INR',
      receipt: `rcpt_${Date.now()}`,
    });

    res.json({
      orderId: rpOrder.id,
      amount: rpOrder.amount,
      currency: rpOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
 } catch (err) {
    console.error('Razorpay create-order error:', err);
    res.status(500).json({
      message: err.error?.description || err.message || 'Failed to create payment order',
    });
  }
});

router.post('/verify', auth, async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      items,
      totalAmount,
      shippingAddress,
      couponCode,      // <-- Added
      discountAmount,  // <-- Added
    } = req.body;

    // 1. Verify Razorpay signature
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ message: 'Invalid payment signature' });
    }

    // 2. Atomically deduct stock for each item
    const deductedItems = [];
    for (const item of items) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.product, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );

      if (!updated) {
        for (const prev of deductedItems) {
          await Product.findByIdAndUpdate(prev.product, { $inc: { stock: prev.quantity } });
        }
        return res.status(400).json({ message: `Insufficient stock for ${item.name}` });
      }

      deductedItems.push(item);
    }

    // 3. Save the order with coupon details
    const order = await Order.create({
      user: req.user.id,
      items,
      totalAmount,
      shippingAddress,
      couponCode: couponCode || undefined,     // <-- Added
      discountAmount: discountAmount || 0,     // <-- Added
      paymentStatus: 'Paid',
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
    });

    // 4. Send confirmation email
    sendEmail({
      to: req.user.email,
      subject: `Order Confirmed — #${order._id.toString().slice(-6)}`,
      html: buildOrderConfirmationEmail(req.user.name, order),
    });

    res.status(201).json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;