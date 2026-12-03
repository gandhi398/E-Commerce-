const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false, // true for port 465, false for 587
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

async function sendEmail({ to, subject, html }) {
  try {
    await transporter.sendMail({
      from: `"${process.env.STORE_NAME || 'ShopMERN'}" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
    });
  } catch (err) {
    // Log without crashing the API response if SMTP fails
    console.error('Email send error:', err.message);
  }
}

function buildOrderConfirmationEmail(userName, order) {
  const rows = order.items
    .map(
      (item) =>
        `<tr>
          <td style="padding:8px;border-bottom:1px solid #eee;">${item.name}</td>
          <td style="padding:8px;border-bottom:1px solid #eee;text-align:center;">${item.quantity}</td>
          <td style="padding:8px;border-bottom:1px solid #eee;text-align:right;">₹${(item.price * item.quantity).toFixed(2)}</td>
        </tr>`
    )
    .join('');

  return `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#1f2937;">
      <h2 style="color:#2563eb;">Order Confirmed!</h2>
      <p>Hi ${userName},</p>
      <p>Thank you for your order <strong>#${order._id.toString().slice(-6)}</strong>. We have received your payment and are preparing your items.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;">
        <thead>
          <tr style="background:#f3f4f6;">
            <th style="padding:8px;text-align:left;">Item</th>
            <th style="padding:8px;text-align:center;">Qty</th>
            <th style="padding:8px;text-align:right;">Subtotal</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <p><strong>Total Paid:</strong> ₹${order.totalAmount.toFixed(2)}</p>
      <p><strong>Shipping Address:</strong> ${order.shippingAddress}</p>
      <hr style="border:none;border-top:1px solid #e5e7eb;margin:20px 0;" />
      <p style="font-size:12px;color:#6b7280;">You will receive another email when your order status changes.</p>
    </div>
  `;
}

function buildStatusUpdateEmail(userName, order) {
  return `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#1f2937;">
      <h2 style="color:#2563eb;">Order Status Updated</h2>
      <p>Hi ${userName},</p>
      <p>Your order <strong>#${order._id.toString().slice(-6)}</strong> is now:</p>
      <p style="display:inline-block;padding:8px 16px;background:#dbeafe;color:#1e40af;border-radius:6px;font-weight:bold;">
        ${order.status}
      </p>
      <p style="margin-top:16px;"><strong>Shipping Address:</strong> ${order.shippingAddress}</p>
      <p><strong>Order Total:</strong> ₹${order.totalAmount.toFixed(2)}</p>
    </div>
  `;
}

module.exports = {
  sendEmail,
  buildOrderConfirmationEmail,
  buildStatusUpdateEmail,
};