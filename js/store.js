/* ============================================================
   Arc Line Energy — shared store (localStorage)
   Products, users, cart, notifications & WhatsApp helper.
   Demo-only: data is stored in this browser, not on a server.
   ============================================================ */
(function () {
    'use strict';

    var KEYS = {
        products: 'arc_products',
        users: 'arc_users',
        session: 'arc_session',
        admin: 'arc_admin_session',
        cart: 'arc_cart',
        orders: 'arc_orders',
        settings: 'arc_settings',
        brands: 'arc_brands'
    };

    var DEFAULTS = {
        adminPassword: 'admin123',
        whatsappNumber: '923001234567',
        whatsappWebhook: ''
    };

    function read(key, fallback) {
        try {
            var raw = localStorage.getItem(key);
            return raw === null ? fallback : JSON.parse(raw);
        } catch (e) {
            return fallback;
        }
    }

    function write(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
        emit(key.replace('arc_', ''));
    }

    function emit(part) {
        window.dispatchEvent(new CustomEvent('arc:change', { detail: { key: part } }));
    }

    function uid() {
        return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    }

    function hash(str) {
        var h = 0;
        for (var i = 0; i < str.length; i++) {
            h = ((h << 5) - h + str.charCodeAt(i)) | 0;
        }
        return (h >>> 0).toString(16);
    }

    function placeholder(emoji, label) {
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="420" viewBox="0 0 600 420">' +
            '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0" stop-color="#eef1f4"/><stop offset="1" stop-color="#dfe5ea"/>' +
            '</linearGradient></defs>' +
            '<rect width="600" height="420" fill="url(#g)"/>' +
            '<circle cx="300" cy="170" r="88" fill="rgba(31,143,106,.10)"/>' +
            '<text x="300" y="215" font-size="110" text-anchor="middle">' + emoji + '</text>' +
            '<text x="300" y="350" font-size="26" font-family="sans-serif" fill="#4b5563" text-anchor="middle">' + label + '</text>' +
            '</svg>';
        return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }

    function seedProducts() {
        if (localStorage.getItem(KEYS.products) !== null) return;
        write(KEYS.products, [
            {
                id: uid(),
                name: '550W Mono Solar Panel',
                category: 'Panels',
                price: 28500,
                stock: 20,
                description: 'High efficiency monocrystalline panel with 25-year performance warranty. Ideal for homes and small businesses.',
                image: placeholder('☀️', 'Solar Panel'),
                badge: 'Best Seller',
                createdAt: Date.now()
            },
            {
                id: uid(),
                name: '5kW Hybrid Inverter',
                category: 'Inverters',
                price: 145000,
                stock: 8,
                description: 'Smart hybrid inverter with battery support, remote monitoring and silent operation.',
                image: placeholder('🔌', 'Hybrid Inverter'),
                badge: '',
                createdAt: Date.now()
            },
            {
                id: uid(),
                name: '100Ah Lithium Battery',
                category: 'Batteries',
                price: 89000,
                stock: 12,
                description: 'Deep-cycle lithium battery with long life, fast charging and built-in protection.',
                image: placeholder('🔋', 'Lithium Battery'),
                badge: 'New',
                createdAt: Date.now()
            }
        ]);
    }

    // ---------- Settings ----------
    function getSettings() {
        return Object.assign({}, DEFAULTS, read(KEYS.settings, {}));
    }
    function saveSettings(patch) {
        var next = Object.assign(getSettings(), patch || {});
        write(KEYS.settings, next);
        return next;
    }

    // ---------- Products ----------
    function getProducts() {
        seedProducts();
        return read(KEYS.products, []);
    }
    function saveProducts(list) {
        write(KEYS.products, list);
    }
    function addProduct(product) {
        var list = getProducts();
        var item = Object.assign({ id: uid(), createdAt: Date.now() }, product);
        list.unshift(item);
        saveProducts(list);
        return item;
    }
    function updateProduct(id, patch) {
        var list = getProducts();
        var index = list.findIndex(function (p) { return p.id === id; });
        if (index === -1) return null;
        list[index] = Object.assign({}, list[index], patch, { updatedAt: Date.now() });
        saveProducts(list);
        return list[index];
    }
    function deleteProduct(id) {
        var list = getProducts().filter(function (p) { return p.id !== id; });
        saveProducts(list);
        removeFromCart(id);
    }
    function getProduct(id) {
        return getProducts().find(function (p) { return p.id === id; }) || null;
    }

    // ---------- Brands (partner logos) ----------
    function getBrands() {
        return read(KEYS.brands, []);
    }
    function saveBrands(list) {
        write(KEYS.brands, list);
    }
    function addBrand(brand) {
        var list = getBrands();
        var item = Object.assign({ id: uid(), createdAt: Date.now() }, brand);
        list.push(item);
        saveBrands(list);
        return item;
    }
    function updateBrand(id, patch) {
        var list = getBrands();
        var index = list.findIndex(function (b) { return b.id === id; });
        if (index === -1) return null;
        list[index] = Object.assign({}, list[index], patch, { updatedAt: Date.now() });
        saveBrands(list);
        return list[index];
    }
    function deleteBrand(id) {
        saveBrands(getBrands().filter(function (b) { return b.id !== id; }));
    }
    function getBrand(id) {
        return getBrands().find(function (b) { return b.id === id; }) || null;
    }

    // ---------- Users / auth ----------
    function getUsers() {
        return read(KEYS.users, []);
    }
    function register(name, email, password) {
        var users = getUsers();
        email = String(email || '').trim().toLowerCase();
        if (users.some(function (u) { return u.email === email; })) {
            return { ok: false, error: 'Email already registered. Please login.' };
        }
        var user = { id: uid(), name: name.trim(), email: email, password: hash(password), createdAt: Date.now() };
        users.push(user);
        write(KEYS.users, users);
        write(KEYS.session, user.id);
        return { ok: true, user: publicUser(user) };
    }
    function login(email, password) {
        email = String(email || '').trim().toLowerCase();
        var user = getUsers().find(function (u) {
            return u.email === email && u.password === hash(password || '');
        });
        if (!user) return { ok: false, error: 'Incorrect email or password.' };
        write(KEYS.session, user.id);
        return { ok: true, user: publicUser(user) };
    }
    function publicUser(user) {
        return { id: user.id, name: user.name, email: user.email };
    }
    function getSession() {
        var id = read(KEYS.session, null);
        if (!id) return null;
        var user = getUsers().find(function (u) { return u.id === id; });
        return user ? publicUser(user) : null;
    }
    function logout() {
        write(KEYS.session, null);
    }

    // ---------- Admin ----------
    function isAdmin() {
        return sessionStorage.getItem(KEYS.admin) === '1';
    }
    function adminLogin(password) {
        if (String(password || '') === getSettings().adminPassword) {
            sessionStorage.setItem(KEYS.admin, '1');
            emit('admin');
            return true;
        }
        return false;
    }
    function adminLogout() {
        sessionStorage.removeItem(KEYS.admin);
        emit('admin');
    }

    // ---------- Cart ----------
    function getCart() {
        return read(KEYS.cart, []);
    }
    function addToCart(productId, qty) {
        var product = getProduct(productId);
        if (!product) return false;
        qty = Math.max(1, parseInt(qty, 10) || 1);
        var cart = getCart();
        var line = cart.find(function (item) { return item.id === productId; });
        if (line) line.qty += qty;
        else cart.push({ id: productId, qty: qty });
        write(KEYS.cart, cart);
        return true;
    }
    function setCartQty(productId, qty) {
        var cart = getCart();
        qty = parseInt(qty, 10) || 0;
        if (qty <= 0) return removeFromCart(productId);
        var line = cart.find(function (item) { return item.id === productId; });
        if (line) line.qty = Math.min(qty, 99);
        write(KEYS.cart, cart);
    }
    function removeFromCart(productId) {
        write(KEYS.cart, getCart().filter(function (item) { return item.id !== productId; }));
    }
    function clearCart() {
        write(KEYS.cart, []);
    }
    function cartDetails() {
        var details = getCart().map(function (line) {
            var product = getProduct(line.id);
            if (!product) return null;
            return { id: product.id, name: product.name, price: Number(product.price) || 0, qty: line.qty, image: product.image };
        }).filter(Boolean);
        return {
            items: details,
            count: details.reduce(function (sum, item) { return sum + item.qty; }, 0),
            total: details.reduce(function (sum, item) { return sum + item.price * item.qty; }, 0)
        };
    }

    // ---------- Orders / notifications ----------
    function getOrders() {
        return read(KEYS.orders, []);
    }
    function markOrderRead(id) {
        var orders = getOrders();
        var order = orders.find(function (o) { return o.id === id; });
        if (order) { order.read = true; write(KEYS.orders, orders); }
    }
    function markAllRead() {
        write(KEYS.orders, getOrders().map(function (o) { return Object.assign({}, o, { read: true }); }));
    }
    function clearOrders() {
        write(KEYS.orders, []);
    }
    function orderMessage(order) {
        var lines = ['🛒 *New Cart Notification — Arc Line Energy*', '', 'Order ID: #' + order.id.slice(-6).toUpperCase()];
        lines.push('Customer: ' + order.customer.name + ' (' + order.customer.email + ')');
        lines.push('');
        order.items.forEach(function (item) {
            lines.push('• ' + item.qty + 'x ' + item.name + ' — Rs ' + money(item.price * item.qty));
        });
        lines.push('');
        lines.push('*Total: Rs ' + money(order.total) + '*');
        lines.push('Time: ' + new Date(order.createdAt).toLocaleString('en-PK'));
        return lines.join('\n');
    }
    function whatsappURL(text) {
        var number = String(getSettings().whatsappNumber || '').replace(/[^0-9]/g, '');
        if (!number) return '';
        return 'https://wa.me/' + number + '?text=' + encodeURIComponent(text);
    }
    function sendWebhook(order) {
        var url = String(getSettings().whatsappWebhook || '').trim();
        if (!url) return Promise.resolve(false);
        return fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                type: 'new_cart',
                source: 'Arc Line Energy',
                order: {
                    id: order.id,
                    customer: order.customer,
                    items: order.items,
                    total: order.total,
                    createdAt: order.createdAt
                },
                message: orderMessage(order)
            })
        }).then(function (res) { return res.ok; }).catch(function () { return false; });
    }
    // Records the current cart as an admin notification. Keeps the cart intact
    // so it can be called on every "Add to cart" click.
    function createNotification() {
        var cart = cartDetails();
        if (!cart.items.length) return null;
        var user = getSession();
        var notice = {
            id: uid(),
            customer: user ? { name: user.name, email: user.email } : { name: 'Guest', email: '-' },
            items: cart.items,
            total: cart.total,
            createdAt: Date.now(),
            read: false,
            whatsappSent: false
        };
        var orders = getOrders();
        orders.unshift(notice);
        write(KEYS.orders, orders.slice(0, 100));
        sendWebhook(notice).then(function (sent) {
            if (!sent) return;
            var latest = getOrders();
            var target = latest.find(function (o) { return o.id === notice.id; });
            if (target) { target.whatsappSent = true; write(KEYS.orders, latest); }
        });
        return notice;
    }
    function createOrder() {
        var notice = createNotification();
        if (notice) clearCart();
        return notice;
    }

    // ---------- Helpers ----------
    function money(value) {
        return (Number(value) || 0).toLocaleString('en-PK');
    }

    // Sync changes made in other tabs / windows.
    window.addEventListener('storage', function (e) {
        if (e.key && e.key.indexOf('arc_') === 0) emit('sync');
    });

    seedProducts();

    window.ArcStore = {
        keys: KEYS,
        getSettings: getSettings,
        saveSettings: saveSettings,
        getProducts: getProducts,
        getProduct: getProduct,
        addProduct: addProduct,
        updateProduct: updateProduct,
        deleteProduct: deleteProduct,
        getBrands: getBrands,
        getBrand: getBrand,
        addBrand: addBrand,
        updateBrand: updateBrand,
        deleteBrand: deleteBrand,
        getUsers: getUsers,
        register: register,
        login: login,
        getSession: getSession,
        logout: logout,
        isAdmin: isAdmin,
        adminLogin: adminLogin,
        adminLogout: adminLogout,
        getCart: getCart,
        cartDetails: cartDetails,
        addToCart: addToCart,
        setCartQty: setCartQty,
        removeFromCart: removeFromCart,
        clearCart: clearCart,
        getOrders: getOrders,
        createNotification: createNotification,
        createOrder: createOrder,
        markOrderRead: markOrderRead,
        markAllRead: markAllRead,
        clearOrders: clearOrders,
        orderMessage: orderMessage,
        whatsappURL: whatsappURL,
        sendWebhook: sendWebhook,
        money: money,
        onChange: function (fn) { window.addEventListener('arc:change', fn); }
    };
})();
