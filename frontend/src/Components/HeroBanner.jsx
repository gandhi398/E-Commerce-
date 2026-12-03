export default function HeroBanner({ onCategorySelect }) {
  const scrollToCatalog = () => {
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="hero">
      <div className="hero-content">
        <span className="hero-badge">New Season Collection</span>
        <h1>Everyday Essentials, Crafted with Style.</h1>
        <p>
          Discover curated electronics, minimalist accessories, and signature
          footwear designed for quality and comfort.
        </p>
        <div className="hero-actions">
          <button className="hero-cta" onClick={scrollToCatalog}>
            Shop Collection
          </button>
          <button
            className="hero-secondary"
            onClick={() => {
              onCategorySelect('Mobiles & Accessories');
              scrollToCatalog();
            }}
          >
            Explore Mobiles & Accessories
          </button>
        </div>
        <div className="hero-trust">
          <span>✦ Free Delivery on Orders ₹999+</span>
          <span>✦ Secure Razorpay Checkout</span>
          <span>✦ Instant PDF Invoices</span>
        </div>
      </div>
    </section>
  );
}