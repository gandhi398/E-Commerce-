// src/App.jsx
import { useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import Navbar from './Components/Navbar';
import ProductList from './Components/ProductList';
import Cart from './Components/Cart';
import Auth from './Components/Auth';
import Orders from './Components/Orders';
import AdminDashboard from './Components/AdminDashboard';
export default function App() {
  const [view, setView] = useState('products');

  return (
    <AuthProvider>
      <CartProvider>
        <Navbar view={view} setView={setView} />
        <main className="container">
          {view === 'admin' && <AdminDashboard />}
          {view === 'products' && <ProductList />}
          {view === 'cart' && <Cart onOrderSuccess={() => setView('orders')} />}
          {view === 'auth' && <Auth onAuthSuccess={() => setView('products')} />}
          {view === 'orders' && <Orders />}
        </main>
      </CartProvider>
    </AuthProvider>
  );
}