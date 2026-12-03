import { useEffect, useState } from 'react';
import { apiRequest, downloadFile } from '../api';
import AdminAnalytics from './AdminAnalytics';

const CATEGORIES = [
 'Mobiles & Accessories',
  'Laptops & Computers',
  'Fashion & Footwear',
  'Watches & Accessories',
  'Home & Kitchen',
  'Sports & Fitness',
  'Beauty & Grooming',
];

const EMPTY_PRODUCT = {
  name: '',
  description: '',
  price: '',
  category: 'Mobiles & Accessories',
  stock: 10,
  image: '',
};

const EMPTY_COUPON = {
  code: '',
  discountPercent: 10,
  minOrderAmount: 0,
  expiresAt: '',
};

export default function AdminDashboard() {
  const [tab, setTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [couponForm, setCouponForm] = useState(EMPTY_COUPON);
  const [uploading, setUploading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [productSearch, setProductSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const loadData = () => {
    apiRequest('/orders').then(setOrders).catch(console.error);
    apiRequest('/products').then(setProducts).catch(console.error);
    apiRequest('/coupons').then(setCoupons).catch(console.error);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('image', file);

    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/upload`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
          body: formData,
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setForm((prev) => ({ ...prev, image: data.imageUrl }));
    } catch (err) {
      alert(err.message);
    } finally {
      setUploading(false);
    }
  };

  const addCoupon = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/coupons', {
        method: 'POST',
        body: JSON.stringify({
          ...couponForm,
          discountPercent: Number(couponForm.discountPercent),
          minOrderAmount: Number(couponForm.minOrderAmount),
        }),
      });
      setCouponForm(EMPTY_COUPON);
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const deleteCoupon = async (id) => {
    try {
      await apiRequest(`/coupons/${id}`, { method: 'DELETE' });
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const updateOrderStatus = async (id, status) => {
    try {
      await apiRequest(`/orders/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const startEdit = (product) => {
    setEditingId(product._id);
    setForm({
      name: product.name,
      description: product.description,
      price: product.price,
      category: product.category,
      stock: product.stock,
      image: product.image,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY_PRODUCT);
  };

  const saveProduct = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      price: Number(form.price),
      stock: Number(form.stock),
    };

    try {
      if (editingId) {
        await apiRequest(`/products/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      cancelEdit();
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const deleteProduct = async (id) => {
    try {
      await apiRequest(`/products/${id}`, { method: 'DELETE' });
      if (editingId === id) cancelEdit();
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchesCategory = categoryFilter === 'All' || p.category === categoryFilter;
    const matchesSearch = p.name.toLowerCase().includes(productSearch.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <section className="admin-panel">
      <div className="admin-tabs">
        <button className={tab === 'analytics' ? 'active' : ''} onClick={() => setTab('analytics')}>
          Analytics
        </button>
        <button className={tab === 'coupons' ? 'active' : ''} onClick={() => setTab('coupons')}>
          Manage Coupons ({coupons.length})
        </button>
        <button className={tab === 'orders' ? 'active' : ''} onClick={() => setTab('orders')}>
          Manage Orders ({orders.length})
        </button>
        <button className={tab === 'products' ? 'active' : ''} onClick={() => setTab('products')}>
          Manage Products ({products.length})
        </button>
      </div>

      {tab === 'analytics' && <AdminAnalytics />}

      {tab === 'coupons' && (
        <div>
          <form className="admin-form" onSubmit={addCoupon}>
            <h3>Create Promo Code</h3>
            <input
              placeholder="Code (e.g. SAVE20)"
              value={couponForm.code}
              onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
              required
            />
            <input
              type="number"
              min="1"
              max="90"
              placeholder="Discount %"
              value={couponForm.discountPercent}
              onChange={(e) => setCouponForm({ ...couponForm, discountPercent: e.target.value })}
              required
            />
            <input
              type="number"
              min="0"
              placeholder="Min Order ₹"
              value={couponForm.minOrderAmount}
              onChange={(e) => setCouponForm({ ...couponForm, minOrderAmount: e.target.value })}
            />
            <input
              type="date"
              value={couponForm.expiresAt}
              onChange={(e) => setCouponForm({ ...couponForm, expiresAt: e.target.value })}
              required
            />
            <button type="submit">Create Coupon</button>
          </form>

          <table className="admin-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Discount</th>
                <th>Min Order</th>
                <th>Expires</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c._id}>
                  <td><strong>{c.code}</strong></td>
                  <td>{c.discountPercent}%</td>
                  <td>${c.minOrderAmount}</td>
                  <td>{new Date(c.expiresAt).toLocaleDateString('en-IN')}</td>
                  <td>
                    <button className="danger" onClick={() => deleteCoupon(c._id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'orders' && (
        <div>
          <div className="table-header-bar">
            <h3>All Orders</h3>
            <button onClick={() => downloadFile('/analytics/export/orders', 'orders-report.csv')}>
              Download Orders CSV
            </button>
          </div>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o._id}>
                  <td>#{o._id.slice(-6)}</td>
                  <td>{o.user?.name || 'N/A'}</td>
                  <td>${o.totalAmount.toFixed(2)}</td>
                  <td>{o.paymentStatus}</td>
                  <td>
                    <select
                      value={o.status}
                      onChange={(e) => updateOrderStatus(o._id, e.target.value)}
                    >
                      {['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'products' && (
        <div>
          <form className="admin-form" onSubmit={saveProduct}>
            <h3>{editingId ? 'Edit Product' : 'Add New Product'}</h3>
            <input
              placeholder="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <input
              placeholder="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              required
            />
            <input
              type="number"
              placeholder="Price"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              required
            />
            <input
              type="number"
              placeholder="Stock"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              required
            />
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <input
              placeholder="Image URL"
              value={form.image}
              onChange={(e) => setForm({ ...form, image: e.target.value })}
              required
            />
            <input type="file" accept="image/*" onChange={handleImageUpload} />
            {uploading && <span>Uploading image...</span>}
            {form.image && (
              <img
                src={form.image}
                alt="Preview"
                style={{ width: 60, height: 60, objectFit: 'cover', borderRadius: 6 }}
              />
            )}
            <button type="submit">{editingId ? 'Update Product' : 'Add Product'}</button>
            {editingId && (
              <button type="button" onClick={cancelEdit} style={{ background: '#6b7280' }}>
                Cancel
              </button>
            )}
          </form>

          <div className="table-header-bar" style={{ gap: '0.75rem', marginBottom: '1rem' }}>
            <input
              type="text"
              placeholder="Search products by name..."
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              style={{ flex: 1 }}
            />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="All">All Categories ({products.length})</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <table className="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((p) => (
                <tr key={p._id}>
                  <td>{p.name}</td>
                  <td>{p.category}</td>
                  <td>${p.price.toFixed(2)}</td>
                  <td>{p.stock}</td>
                  <td style={{ display: 'flex', gap: '0.5rem' }}>
                    <button onClick={() => startEdit(p)}>Edit</button>
                    <button className="danger" onClick={() => deleteProduct(p._id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}