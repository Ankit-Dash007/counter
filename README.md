# Dash Organic & Livestock Market

Complete farm marketplace website with:

- Customer pages for Poultry, Fish, Goat, Dairy, and Vegetables
- Cart with product images
- Checkout/order submission
- Admin product add/edit/delete
- Admin order viewing
- Node.js backend API
- Persistent JSON database at `data/db.json`
- SEO metadata, sitemap, robots file, and animations

## Run Locally

Install Node.js, then run:

```bash
npm start
```

Open:

```text
http://localhost:3000
```

Admin page:

```text
http://localhost:3000/admin.html
```

## Backend API

```text
GET    /api/products
GET    /api/products?category=Poultry
GET    /api/products?q=goat
POST   /api/products
PUT    /api/products/:id
DELETE /api/products/:id
GET    /api/orders
POST   /api/orders
POST   /api/reset
```

## Push To Git

From this folder:

```bash
git init
git add .
git commit -m "Add livestock market website with backend"
git branch -M main
git remote add origin YOUR_GITHUB_REPO_URL
git push -u origin main
```

## Important

This version uses a JSON file database so it is simple to run and push to Git. For a production public website with many users, upgrade the database to MongoDB, PostgreSQL, or MySQL, and add admin login authentication before publishing.
