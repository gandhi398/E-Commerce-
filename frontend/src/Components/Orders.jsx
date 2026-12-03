import { useEffect, useState } from 'react';
import { apiRequest } from '../api';

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const downloadInvoice = async (orderId) => {
  try {
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    const res = await fetch(`${baseUrl}/orders/${orderId}/invoice`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    });

    if (!res.ok) throw new Error('Failed to download invoice');

    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `invoice-${orderId.slice(-6)}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (err) {
    alert(err.message);
  }
};

  const fetchOrders = () => {
    apiRequest('/orders/my-orders').then(setOrders).catch(console.error);
  };

  useEffect(fetchOrders, []);

  const cancelOrder = async (id) => {
    await apiRequest(`/orders/${id}/cancel`, { method: 'PATCH' });
    fetchOrders();
  };

  if (orders.length === 0) return <p className="empty">No orders found.</p>;

  return (
    <section>
      <h2>My Orders</h2>
      {orders.map((order) => (
        <div key={order._id} className="order-card">
          <div className="order-header">
            <span>Order #{order._id.slice(-6)}</span>
            <span className={`status ${order.status.toLowerCase()}`}>{order.status}</span>
          </div>
          <p><strong>Address:</strong> {order.shippingAddress}</p>
          <ul>
            {order.items.map((item, idx) => (
              <li key={idx}>
                {item.name} × {item.quantity} — ${(item.price * item.quantity).toFixed(2)}
              </li>
            ))}
          </ul>
          <div className="order-footer">
            <strong>Total: ${order.totalAmount.toFixed(2)}</strong>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button onClick={() => downloadInvoice(order._id)}>Download Invoice</button>
              {order.status === 'Pending' && (
                <button className="danger" onClick={() => cancelOrder(order._id)}>
                   Cancel Order
                   </button>
                   )}
                   </div>
           </div>
        </div>
      ))}
    </section>
  );
}