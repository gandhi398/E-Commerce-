import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../api';
import { useCart } from '../context/CartContext';
import ProductReviewsModal from './ProductReviewsModal';
import HeroBanner from './HeroBanner';

const CATEGORIES = [
  'Mobiles & Accessories',
  'Laptops & Computers',
  'Fashion & Footwear',
  'Watches & Accessories',
  'Home & Kitchen',
  'Sports & Fitness',
  'Beauty & Grooming',
];

const ITEMS_PER_PAGE = 12;

export default function ProductList() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [sortBy, setSortBy] = useState('default');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [addedId, setAddedId] = useState(null);
  const { addToCart } = useCart();

  useEffect(() => {
    const query = new URLSearchParams({ search, category }).toString();
    apiRequest(`/products?${query}`).then(setProducts).catch(console.error);
  }, [search, category]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, category, sortBy]);

  const sortedProducts = useMemo(() => {
    const copy = [...products];
    if (sortBy === 'price-asc') return copy.sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return copy.sort((a, b) => b.price - a.price);
    if (sortBy === 'rating-desc') return copy.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    return copy;
  }, [products, sortBy]);

  const totalPages = Math.max(1, Math.ceil(sortedProducts.length / ITEMS_PER_PAGE));
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedProducts = sortedProducts.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const goToPage = (page) => {
    setCurrentPage(Math.min(Math.max(1, page), totalPages));
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAddToCart = (product) => {
    addToCart(product);
    setAddedId(product._id);
    setTimeout(() => setAddedId(null), 900);
  };

  const handleReviewAdded = (updatedProduct) => {
    setProducts((prev) =>
      prev.map((p) => (p._id === updatedProduct._id ? updatedProduct : p))
    );
    setSelectedProduct(updatedProduct);
  };

  return (
    <section>
      <HeroBanner onCategorySelect={setCategory} />

      <div id="catalog" className="filters">
        <input
          type="text"
          placeholder="Search 100+ products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="All">All Categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="default">Sort: Featured</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
          <option value="rating-desc">Top Rated</option>
        </select>
      </div>

      <div className="results-bar">
        <span>
          Showing {sortedProducts.length === 0 ? 0 : startIndex + 1}–
          {Math.min(startIndex + ITEMS_PER_PAGE, sortedProducts.length)} of{' '}
          <strong>{sortedProducts.length}</strong> products
        </span>
        {(search || category !== 'All' || sortBy !== 'default') && (
          <button
            type="button"
            className="reset-btn"
            onClick={() => {
              setSearch('');
              setCategory('All');
              setSortBy('default');
            }}
          >
            Reset Filters
          </button>
        )}
      </div>

      <div className="product-grid">
        {paginatedProducts.map((p) => (
          <div key={p._id} className="card">
            <img
              src={p.image}
              alt={p.name}
              loading="lazy"
              onError={(e) => {
                e.currentTarget.src = 'https://via.placeholder.com/400x400?text=ShopMERN';
              }}
            />
            <h3>{p.name}</h3>
            <div className="rating-row" onClick={() => setSelectedProduct(p)}>
              <span className="stars">
                {'★'.repeat(Math.round(p.rating || 0))}
                {'☆'.repeat(5 - Math.round(p.rating || 0))}
              </span>
              <span className="review-count">
                {(p.rating || 0).toFixed(1)} ({p.numReviews || 0} reviews)
              </span>
            </div>
            <p className="desc">{p.description}</p>
            <p className={`stock-label ${p.stock === 0 ? 'out' : ''}`}>
              {p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}
            </p>
            <div className="card-footer">
              <strong>${p.price.toFixed(2)}</strong>
              <button disabled={p.stock === 0} onClick={() => handleAddToCart(p)}>
                {p.stock === 0 ? 'Sold Out' : addedId === p._id ? 'Added ✓' : 'Add to Cart'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="pagination">
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() => goToPage(currentPage - 1)}
          >
            ← Prev
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              type="button"
              className={currentPage === page ? 'active' : ''}
              onClick={() => goToPage(page)}
            >
              {page}
            </button>
          ))}

          <button
            type="button"
            disabled={currentPage === totalPages}
            onClick={() => goToPage(currentPage + 1)}
          >
            Next →
          </button>
        </div>
      )}

      {selectedProduct && (
        <ProductReviewsModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onReviewAdded={handleReviewAdded}
        />
      )}
    </section>
  );
}