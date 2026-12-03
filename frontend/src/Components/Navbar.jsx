import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar({ view, setView }) {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();

  return (
    <nav className="navbar">
      <h1 className="logo" onClick={() => setView('products')}>ShopMERN</h1>
      <div className="nav-links">
        <button className={view === 'products' ? 'active' : ''} onClick={() => setView('products')}>
          Products
        </button>
        <button className={view === 'cart' ? 'active' : ''} onClick={() => setView('cart')}>
          Cart ({itemCount})
        </button>
        {user ? (
          <>
          {user.role === 'admin' && (
            <button className={view === 'admin' ? 'active' : ''} onClick={() => setView('admin')}>
              Admin
              </button>
            )}
            <button className={view === 'orders' ? 'active' : ''} onClick={() => setView('orders')}>
              Orders
            </button>
            <span className="user-badge">{user.name}</span>
            <button onClick={logout}>Logout</button>
          </>
        ) : (
          <button className={view === 'auth' ? 'active' : ''} onClick={() => setView('auth')}>
            Login / Register
          </button>
        )}
      </div>
    </nav>
  );
}