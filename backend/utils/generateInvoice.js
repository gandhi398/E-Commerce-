const PDFDocument = require('pdfkit');

function streamInvoicePDF(order, user, res) {
  const doc = new PDFDocument({ margin: 50 });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="invoice-${order._id.toString().slice(-6)}.pdf"`
  );

  doc.pipe(res);

  // Header
  doc.fontSize(20).fillColor('#2563eb').text(process.env.STORE_NAME || 'ShopMERN', { align: 'left' });
  doc.fontSize(10).fillColor('#6b7280').text('Tax Invoice / Order Receipt', { align: 'left' });
  doc.moveDown();

  // Order & Customer Info
  doc.fillColor('#1f2937').fontSize(11);
  doc.text(`Invoice #: INV-${order._id.toString().slice(-6).toUpperCase()}`);
  doc.text(`Date: ${new Date(order.createdAt).toLocaleDateString('en-IN')}`);
  doc.text(`Status: ${order.status} | Payment: ${order.paymentStatus || 'Paid'}`);
  doc.moveDown(0.5);
  doc.text(`Billed To: ${user.name} (${user.email})`);
  doc.text(`Shipping Address: ${order.shippingAddress}`);
  doc.moveDown();

  // Table Header
  const tableTop = doc.y;
  doc.font('Helvetica-Bold');
  doc.text('Item', 50, tableTop);
  doc.text('Qty', 310, tableTop, { width: 50, align: 'right' });
  doc.text('Price', 370, tableTop, { width: 80, align: 'right' });
  doc.text('Subtotal', 460, tableTop, { width: 80, align: 'right' });

  doc
    .moveTo(50, tableTop + 16)
    .lineTo(540, tableTop + 16)
    .strokeColor('#d1d5db')
    .stroke();

  // Table Rows
  doc.font('Helvetica');
  let y = tableTop + 26;

  order.items.forEach((item) => {
    const subtotal = item.price * item.quantity;
    doc.text(item.name, 50, y, { width: 250 });
    doc.text(String(item.quantity), 310, y, { width: 50, align: 'right' });
    doc.text(`Rs. ${item.price.toFixed(2)}`, 370, y, { width: 80, align: 'right' });
    doc.text(`Rs. ${subtotal.toFixed(2)}`, 460, y, { width: 80, align: 'right' });
    y += 24;
  });

  // Total
  doc
    .moveTo(50, y)
    .lineTo(540, y)
    .strokeColor('#d1d5db')
    .stroke();

  doc.font('Helvetica-Bold').fontSize(12);
  doc.text(`Total: Rs. ${order.totalAmount.toFixed(2)}`, 370, y + 12, {
    width: 170,
    align: 'right',
  });

  // Footer
  doc
    .font('Helvetica')
    .fontSize(9)
    .fillColor('#6b7280')
    .text('Thank you for shopping with us!', 50, 720, { align: 'center', width: 490 });

  doc.end();
}

module.exports = streamInvoicePDF;