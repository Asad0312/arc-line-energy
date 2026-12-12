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
        brands: 'arc_brands',
        projects: 'arc_projects'
    };

    var FILE_DB = 'arc_line_energy_files';
    var FILE_STORE = 'files';
    var dbPromise = null;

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

    // Category photos (used for filter tiles and default product images).
    var CATEGORY_IMAGES = {
        all: 'assets/img/cat-all.webp',
        panels: 'assets/img/cat-panels.jpg',
        inverters: 'assets/img/cat-inverters.jpg',
        batteries: 'assets/img/cat-batteries.jpg',
        accessories: 'assets/img/cat-accessories.jpg',
        services: 'assets/img/cat-services.jpg',
        other: 'assets/img/cat-all.webp'
    };

    function categoryKey(name) {
        var n = String(name || '').toLowerCase();
        if (n === 'all') return 'all';
        if (/panel|solar|plate/.test(n)) return 'panels';
        if (/invert|hybrid|converter/.test(n)) return 'inverters';
        if (/batter|cell|accumulator/.test(n)) return 'batteries';
        if (/cable|wire|access|mount|tool/.test(n)) return 'accessories';
        if (/service|install|repair/.test(n)) return 'services';
        return 'other';
    }

    function categoryImage(name) {
        return CATEGORY_IMAGES[categoryKey(name)] || CATEGORY_IMAGES.other;
    }

    // ---------- IndexedDB helpers (project PDF files) ----------
    function openFileDB() {
        if (dbPromise) return dbPromise;
        dbPromise = new Promise(function (resolve, reject) {
            if (!window.indexedDB) { reject(new Error('IndexedDB is not available')); return; }
            var req = indexedDB.open(FILE_DB, 1);
            req.onupgradeneeded = function () {
                var db = req.result;
                if (!db.objectStoreNames.contains(FILE_STORE)) db.createObjectStore(FILE_STORE);
            };
            req.onsuccess = function () { resolve(req.result); };
            req.onerror = function () { reject(req.error); };
        });
        return dbPromise;
    }

    function idbPut(key, value) {
        return openFileDB().then(function (db) {
            return new Promise(function (resolve, reject) {
                var tx = db.transaction(FILE_STORE, 'readwrite');
                tx.objectStore(FILE_STORE).put(value, key);
                tx.oncomplete = function () { resolve(true); };
                tx.onerror = function () { reject(tx.error); };
                tx.onabort = function () { reject(tx.error); };
            });
        });
    }

    function idbGet(key) {
        return openFileDB().then(function (db) {
            return new Promise(function (resolve, reject) {
                var tx = db.transaction(FILE_STORE, 'readonly');
                var req = tx.objectStore(FILE_STORE).get(key);
                req.onsuccess = function () { resolve(req.result || null); };
                req.onerror = function () { reject(req.error); };
            });
        });
    }

    function idbDelete(key) {
        return openFileDB().then(function (db) {
            return new Promise(function (resolve, reject) {
                var tx = db.transaction(FILE_STORE, 'readwrite');
                tx.objectStore(FILE_STORE).delete(key);
                tx.oncomplete = function () { resolve(true); };
                tx.onerror = function () { reject(tx.error); };
                tx.onabort = function () { reject(tx.error); };
            });
        });
    }

    function idbClear() {
        return openFileDB().then(function (db) {
            return new Promise(function (resolve, reject) {
                var tx = db.transaction(FILE_STORE, 'readwrite');
                tx.objectStore(FILE_STORE).clear();
                tx.oncomplete = function () { resolve(true); };
                tx.onerror = function () { reject(tx.error); };
                tx.onabort = function () { reject(tx.error); };
            });
        });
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
                image: categoryImage('Panels'),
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
                image: categoryImage('Inverters'),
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
                image: categoryImage('Batteries'),
                badge: 'New',
                createdAt: Date.now()
            }
        ]);
    }

    // Older demo seeds used SVG icon images. Swap those for real photos
    // without touching images uploaded from the admin panel.
    function upgradeLegacyImages() {
        var list = read(KEYS.products, null);
        if (!Array.isArray(list) || !list.length) return;
        var changed = false;
        list = list.map(function (p) {
            if (p && typeof p.image === 'string' && p.image.indexOf('data:image/svg+xml') === 0) {
                changed = true;
                return Object.assign({}, p, { image: categoryImage(p.category) });
            }
            return p;
        });
        if (changed) write(KEYS.products, list);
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
        upgradeLegacyImages();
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

    // ---------- Projects (About section, PDF files) ----------
    function getProjects() {
        return read(KEYS.projects, []);
    }
    function saveProjects(list) {
        write(KEYS.projects, list);
    }
    function getProject(id) {
        return getProjects().find(function (p) { return p.id === id; }) || null;
    }
    function addProject(data, file) {
        var item = Object.assign({ id: uid(), createdAt: Date.now() }, data || {});
        item.fileName = file ? file.name : '';
        item.fileSize = file ? file.size : 0;
        var list = getProjects();
        list.unshift(item);
        saveProjects(list);
        if (!file) return Promise.resolve(item);
        return idbPut(item.id, file).then(function () { return item; }).catch(function (err) {
            saveProjects(getProjects().filter(function (p) { return p.id !== item.id; }));
            throw err;
        });
    }
    function updateProject(id, data, file) {
        var list = getProjects();
        var index = list.findIndex(function (p) { return p.id === id; });
        if (index === -1) return Promise.reject(new Error('Project not found'));
        var patch = Object.assign({}, data || {}, { updatedAt: Date.now() });
        if (file) {
            patch.fileName = file.name;
            patch.fileSize = file.size;
        }
        list[index] = Object.assign({}, list[index], patch);
        saveProjects(list);
        if (!file) return Promise.resolve(list[index]);
        return idbPut(id, file).then(function () { return list[index]; });
    }
    function deleteProject(id) {
        saveProjects(getProjects().filter(function (p) { return p.id !== id; }));
        return idbDelete(id).catch(function () { return false; });
    }
    function getProjectFile(id) {
        return idbGet(id);
    }
    function getProjectFileURL(id) {
        return idbGet(id).then(function (blob) {
            return blob ? URL.createObjectURL(blob) : '';
        });
    }
    function clearProjectFiles() {
        return idbClear().catch(function () { return false; });
    }

    // ---------- Users / auth ----------
    function getUsers() {
        return read(KEYS.users, []);
    }
    function register(name, email, password, phone) {
        var users = getUsers();
        email = String(email || '').trim().toLowerCase();
        if (users.some(function (u) { return u.email === email; })) {
            return { ok: false, error: 'Email already registered. Please login.' };
        }
        var user = {
            id: uid(),
            name: name.trim(),
            email: email,
            phone: String(phone || '').trim(),
            password: hash(password),
            createdAt: Date.now()
        };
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
        return { id: user.id, name: user.name, email: user.email, phone: user.phone || '' };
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
        var lines;
        if (order.type === 'service') {
            lines = ['🛠️ *New Service Booking — Arc Line Energy*', '', 'Booking ID: #' + order.id.slice(-6).toUpperCase()];
            lines.push('Service: ' + (order.service && order.service.title ? order.service.title : 'Service'));
            lines.push('Customer: ' + order.customer.name + ' (' + order.customer.email + ')');
            if (order.customer.phone) lines.push('Phone: ' + order.customer.phone);
            if (order.customer.address) lines.push('Address: ' + order.customer.address);
            if (order.customer.date) lines.push('Preferred date: ' + order.customer.date + (order.customer.time ? ' (' + order.customer.time + ')' : ''));
            if (order.customer.notes) lines.push('Notes: ' + order.customer.notes);
            lines.push('Time: ' + new Date(order.createdAt).toLocaleString('en-PK'));
            return lines.join('\n');
        }
        lines = ['🛒 *New Cart Notification — Arc Line Energy*', '', 'Order ID: #' + order.id.slice(-6).toUpperCase()];
        lines.push('Customer: ' + order.customer.name + ' (' + order.customer.email + ')');
        if (order.customer.phone) lines.push('Phone: ' + order.customer.phone);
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
                type: order.type === 'service' ? 'service_booking' : 'new_cart',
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
            customer: user ? { name: user.name, email: user.email, phone: user.phone || '' } : { name: 'Guest', email: '-', phone: '' },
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

    // ---------- Service bookings ----------
    function createServiceBooking(payload) {
        var data = payload || {};
        var user = getSession();
        var service = data.service || {};
        var booking = {
            id: uid(),
            type: 'service',
            service: {
                id: service.id || '',
                title: service.title || 'Service'
            },
            customer: {
                name: String(data.name || (user ? user.name : 'Guest')).trim(),
                email: String(data.email || (user ? user.email : '-')).trim(),
                phone: String(data.phone || '').trim(),
                address: String(data.address || '').trim(),
                date: String(data.date || '').trim(),
                time: String(data.time || '').trim(),
                notes: String(data.notes || '').trim()
            },
            total: 0,
            createdAt: Date.now(),
            read: false,
            whatsappSent: false
        };
        var orders = getOrders();
        orders.unshift(booking);
        write(KEYS.orders, orders.slice(0, 100));
        sendWebhook(booking).then(function (sent) {
            if (!sent) return;
            var latest = getOrders();
            var target = latest.find(function (o) { return o.id === booking.id; });
            if (target) { target.whatsappSent = true; write(KEYS.orders, latest); }
        });
        return booking;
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
        categoryImage: categoryImage,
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
        getProjects: getProjects,
        getProject: getProject,
        addProject: addProject,
        updateProject: updateProject,
        deleteProject: deleteProject,
        getProjectFile: getProjectFile,
        getProjectFileURL: getProjectFileURL,
        clearProjectFiles: clearProjectFiles,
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
        createServiceBooking: createServiceBooking,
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
