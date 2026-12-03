import { useState } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa',
  'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab',
  'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'Uttarakhand',
  'West Bengal',
];

const INITIAL_ADDRESS = {
  fullName: '',
  phone: '',
  pincode: '',
  houseNo: '',
  street: '',
  landmark: '',
  city: '',
  state: 'Tamil Nadu',
  addressType: 'Home',
};

export default function Cart({ onOrderSuccess }) {
  const { cart, updateQty, clearCart, total } = useCart();
  const { user } = useAuth();
  const [address, setAddress] = useState(INITIAL_ADDRESS);
  const [message, setMessage] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);

  const finalTotal = appliedCoupon ? appliedCoupon.finalTotal : total;

  const updateAddress = (field, value) => {
    setAddress((prev) => ({ ...prev, [field]: value }));
  };

  const formattedShippingAddress = [
    `${address.fullName.trim()} (${address.addressType})`,
    `Ph: ${address.phone.trim()}`,
    `${address.houseNo.trim()}, ${address.street.trim()}`,
    address.landmark.trim() ? `Near ${address.landmark.trim()}` : '',
    `${address.city.trim()}, ${address.state} - ${address.pincode.trim()}`,
  ]
    .filter(Boolean)
    .join(', ');

  const handleQtyChange = (id, delta) => {
    updateQty(id, delta);
    if (appliedCoupon) {
      setAppliedCoupon(null);
      setMessage('Cart updated — please re-apply your promo code.');
    }
  };

  const applyPromo = async () => {
    setMessage('');
    if (!user) return setMessage('Please log in to apply a promo code.');
    try {
      const data = await apiRequest('/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: promoInput, cartTotal: total }),
      });
      setAppliedCoupon(data);
    } catch (err) {
      setAppliedCoupon(null);
      setMessage(err.message);
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setMessage('');

    if (!user) return setMessage('Please log in to place an order.');
    if (
      !address.fullName.trim() ||
      address.phone.trim().length !== 10 ||
      address.pincode.trim().length !== 6 ||
      !address.houseNo.trim() ||
      !address.street.trim() ||
      !address.city.trim()
    ) {
      return setMessage('Please complete all required delivery address fields.');
    }

    try {
      const paymentData = await apiRequest('/payments/create-order', {
        method: 'POST',
        body: JSON.stringify({
          amount: total,
          couponCode: appliedCoupon?.code || null,
        }),
      });

      const options = {
        key: paymentData.keyId,
        amount: paymentData.amount,
        currency: paymentData.currency,
        name: 'ShopMERN',
        description: 'Order Payment',
        order_id: paymentData.orderId,
        prefill: {
          name: address.fullName.trim() || user.name,
          email: user.email,
          contact: address.phone.trim(),
        },
        handler: async (response) => {
          await apiRequest('/payments/verify', {
            method: 'POST',
            body: JSON.stringify({
              ...response,
              items: cart.map((item) => ({
                product: item._id,
                name: item.name,
                price: item.price,
                quantity: item.quantity,
              })),
              totalAmount: finalTotal,
              couponCode: appliedCoupon?.code || null,
              discountAmount: appliedCoupon?.discountAmount || 0,
              shippingAddress: formattedShippingAddress,
            }),
          });
          clearCart();
          setAddress(INITIAL_ADDRESS);
          setPromoInput('');
          setAppliedCoupon(null);
          onOrderSuccess();
        },
        theme: { color: '#0f3d3e' },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (res) => setMessage(res.error.description));
      rzp.open();
    } catch (err) {
      setMessage(err.message);
    }
  };

  if (cart.length === 0) return <p className="empty">Your cart is empty.</p>;

  return (
    <section className="cart-section">
      <h2>Shopping Cart</h2>
      {cart.map((item) => (
        <div key={item._id} className="cart-item">
          <div>
            <strong>{item.name}</strong>
            <p>${item.price.toFixed(2)} each</p>
          </div>
          <div className="qty-controls">
            <button type="button" onClick={() => handleQtyChange(item._id, -1)}>-</button>
            <span>{item.quantity}</span>
            <button type="button" onClick={() => handleQtyChange(item._id, 1)}>+</button>
          </div>
        </div>
      ))}

      <form className="checkout-form" onSubmit={handleCheckout}>
        <div className="promo-row">
          <input
            type="text"
            placeholder="Promo code (e.g. SAVE20)"
            value={promoInput}
            onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
          />
          <button type="button" onClick={applyPromo}>Apply</button>
        </div>

        <div className="price-summary">
          <p>Subtotal: ${total.toFixed(2)}</p>
          {appliedCoupon && (
            <p className="discount-text">
              Discount ({appliedCoupon.code} — {appliedCoupon.discountPercent}%): -${appliedCoupon.discountAmount.toFixed(2)}
            </p>
          )}
          <h3>Total: ${finalTotal.toFixed(2)}</h3>
        </div>

        <div className="address-card">
          <div className="address-card-header">
            <span className="step-badge">1</span>
            <h3>Delivery Address</h3>
          </div>

          <div className="address-grid">
            <div className="field">
              <label>Full Name *</label>
              <input
                type="text"
                placeholder="e.g. Arun Kumar"
                value={address.fullName}
                onChange={(e) => updateAddress('fullName', e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label>10-Digit Mobile Number *</label>
              <input
                type="tel"
                pattern="[0-9]{10}"
                maxLength={10}
                placeholder="10-digit mobile number"
                value={address.phone}
                onChange={(e) => updateAddress('phone', e.target.value.replace(/\D/g, ''))}
                required
              />
            </div>

            <div className="field">
              <label>Pincode *</label>
              <input
                type="text"
                pattern="[0-9]{6}"
                maxLength={6}
                placeholder="6-digit pincode"
                value={address.pincode}
                onChange={(e) => updateAddress('pincode', e.target.value.replace(/\D/g, ''))}
                required
              />
            </div>

            <div className="field">
              <label>City / District / Town *</label>
              <input
                type="text"
                placeholder="e.g. Chennai"
                value={address.city}
                onChange={(e) => updateAddress('city', e.target.value)}
                required
              />
            </div>

            <div className="field full-width">
              <label>Flat, House No., Building, Apartment *</label>
              <input
                type="text"
                placeholder="Door No., Floor, Building Name"
                value={address.houseNo}
                onChange={(e) => updateAddress('houseNo', e.target.value)}
                required
              />
            </div>

            <div className="field full-width">
              <label>Area, Street, Sector, Village *</label>
              <input
                type="text"
                placeholder="Street name, Locality"
                value={address.street}
                onChange={(e) => updateAddress('street', e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label>Landmark (Optional)</label>
              <input
                type="text"
                placeholder="e.g. Near Bus Stand"
                value={address.landmark}
                onChange={(e) => updateAddress('landmark', e.target.value)}
              />
            </div>

            <div className="field">
              <label>State *</label>
              <select
                value={address.state}
                onChange={(e) => updateAddress('state', e.target.value)}
                required
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="address-type-section">
            <span className="address-type-label">Address Type</span>
            <div className="address-type-pills">
              {['Home', 'Work'].map((type) => (
                <button
                  key={type}
                  type="button"
                  className={`type-pill ${address.addressType === type ? 'active' : ''}`}
                  onClick={() => updateAddress('addressType', type)}
                >
                  {type === 'Home' ? '🏠 Home (All day delivery)' : '🏢 Work (10 AM – 5 PM)'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button type="submit">Place Order</button>
        {message && <p className="error">{message}</p>}
      </form>
    </section>
  );
}