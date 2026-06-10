const storageKeys = {
    cart: "dashCart"
};

const categoryPages = {
    Poultry: "poultry.html",
    Fish: "fish.html",
    Goat: "goat.html",
    Dairy: "dairy.html",
    Vegetables: "vegetables.html"
};

const categories = [
    {
        name: "Poultry",
        title: "Poultry Breeds",
        image: "https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?auto=format&fit=crop&w=900&q=80",
        description: "Live fighter breeds, country chicken and farm birds."
    },
    {
        name: "Fish",
        title: "Fish Farming",
        image: "https://images.unsplash.com/photo-1524704796725-9fc3044a58b2?auto=format&fit=crop&w=900&q=80",
        description: "Fresh Rohu, Catla and other farm fish varieties."
    },
    {
        name: "Goat",
        title: "Goat Farming",
        image: "https://images.unsplash.com/photo-1524024973431-2ad916746881?auto=format&fit=crop&w=900&q=80",
        description: "Healthy goats raised naturally with farm care."
    },
    {
        name: "Dairy",
        title: "Dairy Products",
        image: "https://images.unsplash.com/photo-1523473827533-2a64d0d36748?auto=format&fit=crop&w=900&q=80",
        description: "Fresh milk and dairy products from the farm."
    },
    {
        name: "Vegetables",
        title: "Organic Vegetables",
        image: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=80",
        description: "Seasonal vegetables grown using organic practices."
    }
];

async function api(path, options = {}) {
    const response = await fetch(path, {
        headers: { "Content-Type": "application/json", ...(options.headers || {}) },
        ...options
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.error || "Something went wrong");
    }
    return data;
}

async function getProducts(params = {}) {
    const query = new URLSearchParams();
    if (params.category) query.set("category", params.category);
    if (params.search) query.set("q", params.search);
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return api(`/api/products${suffix}`);
}

function getCart() {
    return JSON.parse(localStorage.getItem(storageKeys.cart)) || [];
}

function saveCart(cart) {
    localStorage.setItem(storageKeys.cart, JSON.stringify(cart));
}

function money(amount) {
    return "Rs." + Number(amount).toLocaleString("en-IN");
}

function updateCartCount() {
    const total = getCart().reduce((sum, item) => sum + item.qty, 0);
    document.querySelectorAll(".cart-btn").forEach(btn => btn.textContent = `Cart (${total})`);
    const mini = document.getElementById("cartMiniCount");
    if (mini) mini.textContent = total;
}

function showNotice(message, type = "success") {
    const existing = document.querySelector(".page-notice");
    if (existing) existing.remove();

    const notice = document.createElement("div");
    notice.className = `page-notice alert alert-${type}`;
    notice.textContent = message;
    document.body.appendChild(notice);
    setTimeout(() => notice.remove(), 2600);
}

function productCard(product) {
    const disabled = product.stock <= 0 ? "disabled" : "";
    const stockText = product.stock <= 0 ? "Out of stock" : `${product.stock} available`;

    return `
        <div class="col-md-6 col-lg-3">
            <div class="product-card reveal">
                <img src="${product.image}" alt="${product.name}">
                <div class="p-3">
                    <span class="stock-badge">${stockText}</span>
                    <h5 class="product-name">${product.name}</h5>
                    <p>${product.description}</p>
                    <h6>${money(product.price)}</h6>
                    <button class="btn btn-success w-100 add-cart" data-id="${product.id}" ${disabled}>Add To Cart</button>
                </div>
            </div>
        </div>`;
}

async function addToCart(id) {
    const products = await getProducts();
    const product = products.find(item => String(item.id) === String(id));
    if (!product || product.stock <= 0) return;

    const cart = getCart();
    const existing = cart.find(item => String(item.id) === String(product.id));

    if (existing) {
        existing.qty += 1;
    } else {
        cart.push({ id: product.id, name: product.name, price: product.price, image: product.image, qty: 1 });
    }

    saveCart(cart);
    updateCartCount();
    showNotice(`${product.name} added to cart`);
}

function bindCartButtons() {
    document.addEventListener("click", event => {
        const button = event.target.closest(".add-cart");
        if (button) addToCart(button.dataset.id);
    });
}

async function renderHome() {
    const products = await getProducts();
    const categoryGrid = document.getElementById("categoryGrid");
    const featuredGrid = document.getElementById("featuredGrid");
    document.getElementById("liveCount").textContent = products.length;

    categoryGrid.innerHTML = categories.map(category => {
        const count = products.filter(product => product.category === category.name).length;
        return `
            <div class="col-lg-4 col-md-6">
                <div class="category-card reveal">
                    <img src="${category.image}" alt="${category.title}">
                    <div class="category-content">
                        <h4>${category.title}</h4>
                        <p>${category.description}</p>
                        <a href="${categoryPages[category.name]}">View ${count} Live Products</a>
                    </div>
                </div>
            </div>`;
    }).join("");

    renderProductGrid(featuredGrid, products.slice(0, 8));
    setupSearch(featuredGrid, null, products.slice(0, 8));
}

async function renderCategory() {
    const category = document.body.dataset.category;
    const grid = document.getElementById("categoryProducts");
    const products = await getProducts({ category });

    renderProductGrid(grid, products, category);
    setupSearch(grid, category, products);

    document.querySelectorAll(".nav-link").forEach(link => {
        if (link.textContent.trim() === category) link.classList.add("active");
    });
}

function renderProductGrid(grid, products, category = "products") {
    grid.innerHTML = products.length
        ? products.map(productCard).join("")
        : `<div class="col-12"><div class="alert alert-warning text-center">No live products available in ${category} right now.</div></div>`;
    observeReveals();
}

function setupSearch(grid, category, sourceProducts) {
    const input = document.getElementById("searchInput");
    if (!input) return;

    input.addEventListener("input", async () => {
        const search = input.value.trim();
        const products = search
            ? await getProducts({ category, search })
            : sourceProducts;
        renderProductGrid(grid, products, category || "products");
    });
}

function renderCart() {
    const grid = document.getElementById("cartItems");
    const totalEl = document.getElementById("cartTotal");
    const orderForm = document.getElementById("orderForm");
    let cart = getCart();

    function draw() {
        let total = 0;
        if (!cart.length) {
            grid.innerHTML = `<div class="col-12"><div class="alert alert-warning text-center">Your cart is empty</div></div>`;
            totalEl.textContent = "Total : Rs.0";
            if (orderForm) orderForm.classList.add("d-none");
            return;
        }

        if (orderForm) orderForm.classList.remove("d-none");
        grid.innerHTML = cart.map((item, index) => {
            const itemTotal = item.price * item.qty;
            total += itemTotal;
            return `
                <div class="col-md-4">
                    <div class="card shadow-sm border-0 h-100 position-relative overflow-hidden">
                        <button class="close-btn delete-cart" data-index="${index}">&times;</button>
                        <img src="${item.image}" class="cart-img" alt="${item.name}">
                        <div class="card-body text-center">
                            <h5 class="fw-bold mb-2">${item.name}</h5>
                            <p class="mb-2">Qty: <b>${item.qty}</b></p>
                            <h6 class="text-primary mb-3">${money(item.price)} x ${item.qty} = ${money(itemTotal)}</h6>
                            <button class="btn btn-outline-danger decrease-cart" data-index="${index}">Remove 1</button>
                        </div>
                    </div>
                </div>`;
        }).join("");
        totalEl.textContent = "Total : " + money(total);
    }

    document.addEventListener("click", event => {
        const deleteBtn = event.target.closest(".delete-cart");
        const decreaseBtn = event.target.closest(".decrease-cart");
        if (deleteBtn) cart.splice(Number(deleteBtn.dataset.index), 1);
        if (decreaseBtn) {
            const index = Number(decreaseBtn.dataset.index);
            cart[index].qty > 1 ? cart[index].qty -= 1 : cart.splice(index, 1);
        }
        if (deleteBtn || decreaseBtn) {
            saveCart(cart);
            updateCartCount();
            draw();
        }
    });

    document.getElementById("clearCartBtn").addEventListener("click", () => {
        cart = [];
        saveCart(cart);
        updateCartCount();
        draw();
    });

    if (orderForm) {
        orderForm.addEventListener("submit", async event => {
            event.preventDefault();
            const formData = new FormData(orderForm);
            const payload = {
                customerName: formData.get("customerName"),
                phone: formData.get("phone"),
                address: formData.get("address"),
                notes: formData.get("notes"),
                items: cart
            };

            const order = await api("/api/orders", {
                method: "POST",
                body: JSON.stringify(payload)
            });

            cart = [];
            saveCart(cart);
            updateCartCount();
            orderForm.reset();
            draw();
            showNotice(`Order #${order.id} placed successfully`);
        });
    }

    draw();
}

async function renderAdmin() {
    const form = document.getElementById("productForm");
    const list = document.getElementById("adminList");
    const orderList = document.getElementById("orderList");
    const count = document.getElementById("adminCount");
    const idEl = document.getElementById("productId");
    const fields = {
        name: document.getElementById("productName"),
        price: document.getElementById("productPrice"),
        category: document.getElementById("productCategory"),
        stock: document.getElementById("productStock"),
        image: document.getElementById("productImage"),
        description: document.getElementById("productDescription")
    };

    function resetForm() {
        form.reset();
        idEl.value = "";
        document.getElementById("saveProductBtn").textContent = "Add Product";
    }

    async function draw() {
        const products = await getProducts();
        count.textContent = `${products.length} live products`;
        list.innerHTML = products.map(product => `
            <div class="admin-row reveal">
                <img src="${product.image}" alt="${product.name}">
                <div>
                    <strong>${product.name}</strong>
                    <div class="text-muted">${product.category} - ${money(product.price)} - Stock: ${product.stock}</div>
                    <small>${product.description}</small>
                </div>
                <div class="actions d-flex gap-2">
                    <button class="btn btn-sm btn-outline-primary edit-product" data-id="${product.id}">Edit</button>
                    <button class="btn btn-sm btn-outline-danger delete-product" data-id="${product.id}">Delete</button>
                </div>
            </div>`).join("");
        observeReveals();
    }

    async function drawOrders() {
        if (!orderList) return;
        const orders = await api("/api/orders");
        orderList.innerHTML = orders.length ? orders.map(order => `
            <div class="admin-row reveal">
                <div class="order-id">#${order.id}</div>
                <div>
                    <strong>${order.customerName}</strong>
                    <div class="text-muted">${order.phone} - ${money(order.total)} - ${order.status}</div>
                    <small>${order.items.map(item => `${item.name} x ${item.qty}`).join(", ")}</small>
                </div>
                <div class="actions">
                    <small>${new Date(order.createdAt).toLocaleString()}</small>
                </div>
            </div>`).join("") : `<div class="alert alert-warning">No orders yet.</div>`;
        observeReveals();
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();
        const product = {
            name: fields.name.value.trim(),
            price: Number(fields.price.value),
            category: fields.category.value,
            stock: Number(fields.stock.value),
            image: fields.image.value.trim(),
            description: fields.description.value.trim()
        };

        if (idEl.value) {
            await api(`/api/products/${idEl.value}`, {
                method: "PUT",
                body: JSON.stringify(product)
            });
        } else {
            await api("/api/products", {
                method: "POST",
                body: JSON.stringify(product)
            });
        }

        resetForm();
        await draw();
        showNotice("Product saved");
    });

    document.addEventListener("click", async event => {
        const editBtn = event.target.closest(".edit-product");
        const deleteBtn = event.target.closest(".delete-product");

        if (editBtn) {
            const products = await getProducts();
            const product = products.find(item => String(item.id) === String(editBtn.dataset.id));
            if (!product) return;
            idEl.value = product.id;
            fields.name.value = product.name;
            fields.price.value = product.price;
            fields.category.value = product.category;
            fields.stock.value = product.stock;
            fields.image.value = product.image;
            fields.description.value = product.description;
            document.getElementById("saveProductBtn").textContent = "Update Product";
            form.scrollIntoView({ behavior: "smooth" });
        }

        if (deleteBtn) {
            await api(`/api/products/${deleteBtn.dataset.id}`, { method: "DELETE" });
            await draw();
            showNotice("Product deleted", "warning");
        }
    });

    document.getElementById("cancelEditBtn").addEventListener("click", resetForm);
    document.getElementById("resetDataBtn").addEventListener("click", async () => {
        await api("/api/reset", { method: "POST" });
        resetForm();
        await draw();
        await drawOrders();
        showNotice("Demo data restored");
    });

    await draw();
    await drawOrders();
}

function observeReveals() {
    const reveals = document.querySelectorAll(".reveal:not(.is-visible)");
    if (!reveals.length) return;

    if (!("IntersectionObserver" in window)) {
        reveals.forEach(item => item.classList.add("is-visible"));
        return;
    }

    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("is-visible");
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12 });

    reveals.forEach(item => observer.observe(item));
}

async function boot() {
    try {
        updateCartCount();
        bindCartButtons();
        const page = document.body.dataset.page;
        if (page === "home") await renderHome();
        if (page === "category") await renderCategory();
        if (page === "cart") renderCart();
        if (page === "admin") await renderAdmin();
    } catch (error) {
        showNotice(error.message || "Website failed to load", "danger");
        console.error(error);
    }
}

boot();
