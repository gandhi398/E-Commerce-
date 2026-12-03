require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('./models/Product');

const CATEGORY_MAP = {
  smartphones: 'Mobiles & Accessories',
  tablets: 'Mobiles & Accessories',
  'mobile-accessories': 'Mobiles & Accessories',
  laptops: 'Laptops & Computers',
  'mens-shirts': 'Fashion & Footwear',
  tops: 'Fashion & Footwear',
  'womens-dresses': 'Fashion & Footwear',
  'mens-shoes': 'Fashion & Footwear',
  'womens-shoes': 'Fashion & Footwear',
  'mens-watches': 'Watches & Accessories',
  'womens-watches': 'Watches & Accessories',
  sunglasses: 'Watches & Accessories',
  'womens-bags': 'Watches & Accessories',
  'womens-jewellery': 'Watches & Accessories',
  'home-decoration': 'Home & Kitchen',
  furniture: 'Home & Kitchen',
  'kitchen-accessories': 'Home & Kitchen',
  'sports-accessories': 'Sports & Fitness',
  beauty: 'Beauty & Grooming',
  fragrances: 'Beauty & Grooming',
  'skin-care': 'Beauty & Grooming',
};

async function seedRealProducts() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected');

    const res = await fetch('https://dummyjson.com/products?limit=200');
    const data = await res.json();

    const realProducts = data.products
      .filter((item) => CATEGORY_MAP[item.category] && item.thumbnail)
      .map((item) => {
        // Convert USD price to realistic Indian retail pricing ending in 9 (e.g., ₹1,499)
        const inrPrice = Math.max(149, Math.round((item.price * 85) / 10) * 10 - 1);

        return {
          name: item.brand ? `${item.brand} ${item.title}` : item.title,
          description: item.description,
          price: inrPrice,
          category: CATEGORY_MAP[item.category],
          stock: item.stock > 0 ? item.stock : 25,
          image: item.thumbnail,
          rating: Number((item.rating || 4.2).toFixed(1)),
        };
      });

    await Product.deleteMany({});
    console.log('Removed old placeholder products');

    const inserted = await Product.insertMany(realProducts);
    console.log(`Successfully inserted ${inserted.length} real products with matching images!`);
  } catch (err) {
    console.error('Seeding error:', err.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

seedRealProducts();