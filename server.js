const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DB_PATH = path.join(ROOT, "data", "db.json");

const mimeTypes = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".xml": "application/xml; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".jfif": "image/jpeg",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon"
};

function readDb() {
    ensureDb();
    return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
}

function writeDb(db) {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

function ensureDb() {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    if (!fs.existsSync(DB_PATH)) {
        writeDb(seedDb());
    }
}

function seedDb() {
    return {
        products: [
            { id: 1, name: "Parrot Beak Long-Tail", price: 12500, category: "Poultry", stock: 7, image: "https://images.unsplash.com/photo-1563281577-a7be47e20db9?auto=format&fit=crop&w=900&q=80", description: "Premium long-tail fighter bird." },
            { id: 2, name: "Black Skin Fighter", price: 8000, category: "Poultry", stock: 12, image: "https://images.unsplash.com/photo-1564473185935-58113cba1e80?auto=format&fit=crop&w=900&q=80", description: "Healthy breed with strong body shape." },
            { id: 3, name: "Country Chicken", price: 950, category: "Poultry", stock: 45, image: "https://images.unsplash.com/photo-1598965402089-897ce52e8355?auto=format&fit=crop&w=900&q=80", description: "Farm raised country chicken." },
            { id: 4, name: "Rohu Fish", price: 220, category: "Fish", stock: 80, image: "https://images.unsplash.com/photo-1510130387422-82bed34b37e9?auto=format&fit=crop&w=900&q=80", description: "Fresh farm Rohu, price per kg." },
            { id: 5, name: "Catla Fish", price: 260, category: "Fish", stock: 60, image: "https://images.unsplash.com/photo-1534043464124-3be32fe000c9?auto=format&fit=crop&w=900&q=80", description: "Fresh Catla fish, price per kg." },
            { id: 6, name: "Healthy Goat", price: 8500, category: "Goat", stock: 9, image: "https://images.unsplash.com/photo-1524024973431-2ad916746881?auto=format&fit=crop&w=900&q=80", description: "Naturally raised healthy goat." },
            { id: 7, name: "Premium Khasi Goat", price: 12500, category: "Goat", stock: 4, image: "https://images.unsplash.com/photo-1555696958-c5049b866f6f?auto=format&fit=crop&w=900&q=80", description: "Premium goat for serious buyers." },
            { id: 8, name: "Fresh Farm Milk", price: 60, category: "Dairy", stock: 120, image: "https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=900&q=80", description: "Fresh milk, price per litre." },
            { id: 9, name: "Organic Vegetable Basket", price: 180, category: "Vegetables", stock: 35, image: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=80", description: "Seasonal vegetable basket." },
            { id: 10, name: "Fresh Tomato", price: 45, category: "Vegetables", stock: 70, image: "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=900&q=80", description: "Fresh farm tomato, price per kg." }
        ],
        orders: []
    };
}

function sendJson(res, status, data) {
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(data));
}

function sendError(res, status, message) {
    sendJson(res, status, { error: message });
}

function readBody(req) {
    return new Promise((resolve, reject) => {
        let body = "";
        req.on("data", chunk => {
            body += chunk;
            if (body.length > 1_000_000) {
                reject(new Error("Request body is too large"));
                req.destroy();
            }
        });
        req.on("end", () => {
            if (!body) return resolve({});
            try {
                resolve(JSON.parse(body));
            } catch {
                reject(new Error("Invalid JSON body"));
            }
        });
    });
}

function cleanProduct(input, existingId) {
    const product = {
        id: existingId || Date.now(),
        name: String(input.name || "").trim(),
        price: Number(input.price),
        category: String(input.category || "").trim(),
        stock: Number(input.stock),
        image: String(input.image || "").trim(),
        description: String(input.description || "").trim()
    };

    const allowedCategories = ["Poultry", "Fish", "Goat", "Dairy", "Vegetables"];
    if (!product.name) throw new Error("Product name is required");
    if (!Number.isFinite(product.price) || product.price <= 0) throw new Error("Valid price is required");
    if (!allowedCategories.includes(product.category)) throw new Error("Valid category is required");
    if (!Number.isFinite(product.stock) || product.stock < 0) throw new Error("Valid stock is required");
    if (!product.image) throw new Error("Product image is required");
    if (!product.description) throw new Error("Product description is required");

    return product;
}

function filterProducts(products, url) {
    const category = url.searchParams.get("category");
    const q = (url.searchParams.get("q") || "").toLowerCase();

    return products.filter(product => {
        const categoryMatch = !category || product.category === category;
        const searchMatch = !q
            || product.name.toLowerCase().includes(q)
            || product.description.toLowerCase().includes(q)
            || product.category.toLowerCase().includes(q);
        return categoryMatch && searchMatch;
    });
}

async function handleApi(req, res, url) {
    const db = readDb();

    if (req.method === "GET" && url.pathname === "/api/health") {
        return sendJson(res, 200, { ok: true });
    }

    if (req.method === "GET" && url.pathname === "/api/products") {
        return sendJson(res, 200, filterProducts(db.products, url));
    }

    if (req.method === "POST" && url.pathname === "/api/products") {
        try {
            const product = cleanProduct(await readBody(req));
            db.products.push(product);
            writeDb(db);
            return sendJson(res, 201, product);
        } catch (error) {
            return sendError(res, 400, error.message);
        }
    }

    const productMatch = url.pathname.match(/^\/api\/products\/(\d+)$/);
    if (productMatch && req.method === "PUT") {
        const id = Number(productMatch[1]);
        const index = db.products.findIndex(product => Number(product.id) === id);
        if (index === -1) return sendError(res, 404, "Product not found");

        try {
            db.products[index] = cleanProduct(await readBody(req), id);
            writeDb(db);
            return sendJson(res, 200, db.products[index]);
        } catch (error) {
            return sendError(res, 400, error.message);
        }
    }

    if (productMatch && req.method === "DELETE") {
        const id = Number(productMatch[1]);
        const before = db.products.length;
        db.products = db.products.filter(product => Number(product.id) !== id);
        if (db.products.length === before) return sendError(res, 404, "Product not found");
        writeDb(db);
        return sendJson(res, 200, { ok: true });
    }

    if (req.method === "GET" && url.pathname === "/api/orders") {
        return sendJson(res, 200, [...db.orders].reverse());
    }

    if (req.method === "POST" && url.pathname === "/api/orders") {
        try {
            const body = await readBody(req);
            const items = Array.isArray(body.items) ? body.items : [];
            if (!items.length) throw new Error("Order items are required");
            if (!String(body.customerName || "").trim()) throw new Error("Customer name is required");
            if (!String(body.phone || "").trim()) throw new Error("Phone number is required");
            if (!String(body.address || "").trim()) throw new Error("Address is required");

            const total = items.reduce((sum, item) => sum + Number(item.price) * Number(item.qty), 0);
            const order = {
                id: Date.now(),
                customerName: String(body.customerName).trim(),
                phone: String(body.phone).trim(),
                address: String(body.address).trim(),
                notes: String(body.notes || "").trim(),
                items,
                total,
                status: "New",
                createdAt: new Date().toISOString()
            };

            db.orders.push(order);
            writeDb(db);
            return sendJson(res, 201, order);
        } catch (error) {
            return sendError(res, 400, error.message);
        }
    }

    if (req.method === "POST" && url.pathname === "/api/reset") {
        const fresh = seedDb();
        writeDb(fresh);
        return sendJson(res, 200, fresh);
    }

    sendError(res, 404, "API route not found");
}

function serveStatic(req, res, url) {
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === "/") pathname = "/index.html";

    const filePath = path.normalize(path.join(ROOT, pathname));
    if (!filePath.startsWith(ROOT)) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
    }

    fs.readFile(filePath, (error, content) => {
        if (error) {
            fs.readFile(path.join(ROOT, "index.html"), (fallbackError, fallback) => {
                if (fallbackError) {
                    res.writeHead(404);
                    res.end("Not found");
                    return;
                }
                res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
                res.end(fallback);
            });
            return;
        }

        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { "Content-Type": mimeTypes[ext] || "application/octet-stream" });
        res.end(content);
    });
}

const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);

    try {
        if (url.pathname.startsWith("/api/")) {
            await handleApi(req, res, url);
            return;
        }
        serveStatic(req, res, url);
    } catch (error) {
        sendError(res, 500, error.message || "Server error");
    }
});

ensureDb();
server.listen(PORT, () => {
    console.log(`Dash Organic server running at http://localhost:${PORT}`);
});
