import { useState } from 'react';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';

export default function ProductReviewsModal({ product, onClose, onReviewAdded }) {
  const { user } = useAuth();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const updated = await apiRequest(`/products/${product._id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating, comment }),
      });
      setComment('');
      onReviewAdded(updated);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{product.name} — Reviews</h3>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="reviews-list">
          {product.reviews?.length === 0 ? (
            <p className="desc">No reviews yet. Be the first to review!</p>
          ) : (
            product.reviews.map((r) => (
              <div key={r._id} className="review-item">
                <div className="review-meta">
                  <strong>{r.name}</strong>
                  <span className="stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
                </div>
                <p>{r.comment}</p>
              </div>
            ))
          )}
        </div>

        {user ? (
          <form className="review-form" onSubmit={handleSubmit}>
            <h4>Write a Review</h4>
            <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{n} Star{n > 1 ? 's' : ''}</option>
              ))}
            </select>
            <textarea
              rows="3"
              placeholder="Share your thoughts..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              required
            />
            {error && <p className="error">{error}</p>}
            <button type="submit">Submit Review</button>
          </form>
        ) : (
          <p className="desc">Log in to write a review.</p>
        )}
      </div>
    </div>
  );
}