/* ============================================================
   Arc Line Energy — shop UI
   Renders admin-added products, login/signup, cart and cart alerts.
   ============================================================ */
(function () {
    'use strict';

    var Store = window.ArcStore;
    if (!Store) return;

    var state = { filter: 'All', search: '', productId: null, qty: 1, authTab: 'login' };

    function esc(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, function (m) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
        });
    }

    function toast(html, type, ms) {
        var wrap = document.querySelector('.arc-toasts');
        if (!wrap) return;
        var el = document.createElement('div');
        el.className = 'arc-toast ' + (type || 'ok');
        el.innerHTML = '<span class="toast-icon">' + (type === 'warn' ? '⚠️' : '✅') + '</span><div>' + html + '</div>';
        wrap.appendChild(el);
        setTimeout(function () {
            el.style.opacity = '0';
            el.style.transform = 'translateX(20px)';
            setTimeout(function () { el.remove(); }, 250);
        }, ms || 4500);
    }

    function injectUI() {
        if (!document.querySelector('.arc-toasts')) {
            document.body.insertAdjacentHTML('beforeend', '<div class="arc-toasts" id="arc-toasts"></div>');
        }
        if (!document.getElementById('arc-modal')) {
            document.body.insertAdjacentHTML('beforeend', [
                '<div class="arc-modal" id="arc-modal" aria-hidden="true">',
                '  <div class="arc-modal-backdrop" data-close-modal></div>',
                '  <div class="arc-modal-card">',
                '    <button type="button" class="arc-modal-close" data-close-modal aria-label="Close">×</button>',
                '    <div id="arc-modal-body"></div>',
                '  </div>',
                '</div>'
            ].join(''));
        }
        if (!document.getElementById('arc-cart')) {
            document.body.insertAdjacentHTML('beforeend', [
                '<div class="arc-cart-backdrop" data-close-cart></div>',
                '<aside class="arc-cart" id="arc-cart" aria-label="Shopping cart">',
                '  <div class="cart-head"><h3>🛒 Your Cart</h3>',
                '    <button type="button" class="arc-modal-close" data-close-cart aria-label="Close" style="position:static">×</button></div>',
                '  <div class="cart-items" id="arc-cart-items"></div>',
                '  <div class="cart-foot">',
                '    <div class="cart-total-row"><span>Total</span><strong id="arc-cart-total">Rs 0</strong></div>',
                '    <button type="button" class="arc-btn arc-btn-primary" id="arc-checkout">Place Order</button>',
                '    <p style="font-size:11px;color:#8794b2;text-align:center">Every add-to-cart also alerts the admin instantly.</p>',
                '  </div>',
                '</aside>'
            ].join(''));
        }
    }

    // Simple line-art illustrations used as category images.
    var CATEGORY_ART = {
        all: '<rect x="86" y="52" width="26" height="26" rx="7"/><rect x="128" y="52" width="26" height="26" rx="7"/>' +
            '<rect x="86" y="94" width="26" height="26" rx="7"/><rect x="128" y="94" width="26" height="26" rx="7"/>',
        panels: '<circle cx="140" cy="58" r="11"/><path d="M140 40v-5M140 81v-5M159 58h5M116 58h5M153 45l4-4M123 75l4-4M153 71l4 4M123 41l4 4"/>' +
            '<rect x="78" y="82" width="76" height="42" rx="5"/><path d="M103 82v42M129 82v42M78 103h76"/>',
        inverters: '<rect x="84" y="48" width="72" height="68" rx="12"/><path d="M116 59l-13 24h12l-4 18 17-26h-12z"/>',
        batteries: '<rect x="84" y="58" width="62" height="48" rx="9"/><path d="M146 72v20"/><path d="M98 72v20M112 72v20M126 72v20"/>',
        accessories: '<path d="M104 50v16M136 50v16"/><path d="M94 66h52v12a26 26 0 0 1-52 0z"/><path d="M120 104v14"/>',
        services: '<circle cx="120" cy="80" r="16"/><path d="M120 48v9M120 103v9M88 80h9M143 80h9M97 57l6 6M137 97l6 6M143 57l-6 6M103 97l-6 6"/>',
        other: '<path d="M126 46l-26 42h20l-8 36 30-50h-20z"/>'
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
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="170" viewBox="0 0 240 170">' +
            '<rect width="240" height="170" fill="#eef1f4"/>' +
            '<circle cx="120" cy="82" r="56" fill="#ffffff"/>' +
            '<g fill="none" stroke="#374151" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">' +
            (CATEGORY_ART[categoryKey(name)] || CATEGORY_ART.other) + '</g>' +
            '</svg>';
        return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }

    function renderFilters() {
        var bar = document.getElementById('product-filters');
        if (!bar) return;
        var products = Store.getProducts();
        var categories = ['All'];
        products.forEach(function (p) {
            if (p.category && categories.indexOf(p.category) === -1) categories.push(p.category);
        });
        bar.innerHTML = categories.map(function (cat) {
            var count = cat === 'All' ? products.length : products.filter(function (p) {
                return p.category === cat;
            }).length;
            var label = cat === 'All' ? 'All Products' : cat;
            return '<button type="button" class="cat-card' + (state.filter === cat ? ' active' : '') +
                '" data-filter="' + esc(cat) + '" aria-pressed="' + (state.filter === cat) + '">' +
                '<span class="cat-card-media"><img src="' + categoryImage(cat) + '" alt="' + esc(label) + '"></span>' +
                '<span class="cat-card-body"><span class="cat-card-name">' + esc(label) + '</span>' +
                '<span class="cat-card-count">' + count + (count === 1 ? ' item' : ' items') + '</span></span>' +
                '</button>';
        }).join('');
    }

    function renderProducts() {
        var grid = document.getElementById('product-grid');
        if (!grid) return;
        renderFilters();

        var query = state.search.trim().toLowerCase();
        var list = Store.getProducts().filter(function (p) {
            var matchCat = state.filter === 'All' || p.category === state.filter;
            var matchText = !query || (p.name + ' ' + (p.description || '') + ' ' + (p.category || '')).toLowerCase().indexOf(query) !== -1;
            return matchCat && matchText;
        });

        if (!list.length) {
            grid.innerHTML = '<div class="shop-empty"><strong>No products here yet</strong>' +
                'Admin ne abhi koi product add nahi kiya hai. Admin panel se product add karein.</div>';
            return;
        }

        grid.innerHTML = list.map(function (p) {
            var soldOut = Number(p.stock) <= 0;
            return '<article class="product-card" data-product-id="' + esc(p.id) + '">' +
                '<div class="product-image"><img src="' + esc(p.image || '') + '" alt="' + esc(p.name) + '" loading="lazy">' +
                (p.badge ? '<span class="product-badge">' + esc(p.badge) + '</span>' : '') + '</div>' +
                '<div class="product-body">' +
                '<span class="product-category">' + esc(p.category || 'General') + '</span>' +
                '<h3 class="product-name">' + esc(p.name) + '</h3>' +
                '<p class="product-desc">' + esc(p.description || '') + '</p>' +
                '<div class="product-bottom"><span class="product-price"><small>Rs </small>' + Store.money(p.price) + '</span>' +
                '<span class="product-stock' + (soldOut ? ' out' : '') + '">' + (soldOut ? 'Out of stock' : 'In stock: ' + esc(p.stock)) + '</span></div>' +
                '</div></article>';
        }).join('');
    }

    function authHTML() {
        return '<div class="auth-intro"><div class="lock">🔒</div><h3>Login to continue</h3>' +
            '<p>Product details dekhne aur cart me add karne ke liye login ya sign up karein.</p></div>' +
            '<div class="auth-tabs">' +
            '<button type="button" class="auth-tab' + (state.authTab === 'login' ? ' active' : '') + '" data-auth-tab="login">Login</button>' +
            '<button type="button" class="auth-tab' + (state.authTab === 'signup' ? ' active' : '') + '" data-auth-tab="signup">Sign Up</button>' +
            '</div>' +
            '<form class="auth-form" id="arc-login-form"' + (state.authTab === 'login' ? '' : ' hidden') + '>' +
            '<div class="field"><label>Email</label><input type="email" name="email" aria-label="Email" placeholder="you@example.com" required></div>' +
            '<div class="field"><label>Password</label><input type="password" name="password" aria-label="Password" placeholder="••••••••" required></div>' +
            '<p class="form-error" data-auth-error></p>' +
            '<button type="submit" class="arc-btn arc-btn-primary">Login</button></form>' +
            '<form class="auth-form" id="arc-signup-form"' + (state.authTab === 'signup' ? '' : ' hidden') + '>' +
            '<div class="field"><label>Name</label><input type="text" name="name" aria-label="Name" placeholder="Your name" required></div>' +
            '<div class="field"><label>Email</label><input type="email" name="email" aria-label="Email" placeholder="you@example.com" required></div>' +
            '<div class="field"><label>Password</label><input type="password" name="password" aria-label="Password" placeholder="Min 6 characters" minlength="6" required></div>' +
            '<p class="form-error" data-auth-error></p>' +
            '<button type="submit" class="arc-btn arc-btn-primary">Create Account</button></form>' +
            '<p class="auth-foot">Demo accounts are saved in this browser only.</p>';
    }

    function renderModal() {
        var body = document.getElementById('arc-modal-body');
        if (!body || !state.productId) return;
        var p = Store.getProduct(state.productId);
        if (!p) { closeModal(); return; }
        var user = Store.getSession();
        var soldOut = Number(p.stock) <= 0;

        var html = '<img class="modal-product-img" src="' + esc(p.image || '') + '" alt="' + esc(p.name) + '">' +
            '<div class="modal-content"><span class="product-category">' + esc(p.category || 'General') + '</span>' +
            '<h3>' + esc(p.name) + '</h3>' +
            '<div class="modal-meta"><span class="modal-price">Rs ' + Store.money(p.price) + '</span>' +
            '<span class="product-stock' + (soldOut ? ' out' : '') + '">' + (soldOut ? 'Out of stock' : esc(p.stock) + ' in stock') + '</span></div>' +
            '<p class="modal-desc">' + esc(p.description || '') + '</p>';

        if (user) {
            html += '<div class="user-chip">👤 Logged in as <b>' + esc(user.name) + '</b> ' +
                '<button type="button" id="arc-logout" class="arc-btn arc-btn-sm arc-btn-ghost">Logout</button></div>' +
                '<div class="modal-qty" style="margin-top:18px"><button type="button" data-qty-change="-1">−</button>' +
                '<span data-qty-value>' + state.qty + '</span><button type="button" data-qty-change="1">+</button></div>' +
                '<div class="modal-actions"><button type="button" class="arc-btn arc-btn-primary" id="arc-add-to-cart"' + (soldOut ? ' disabled' : '') + '>🛒 Add to Cart</button>' +
                '<button type="button" class="arc-btn arc-btn-ghost" data-close-modal>Continue shopping</button></div>';
        } else {
            html += authHTML();
        }
        body.innerHTML = html + '</div>';
    }

    function openModal(id) {
        state.productId = id;
        state.qty = 1;
        renderModal();
        var modal = document.getElementById('arc-modal');
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
    }
    function closeModal() {
        var modal = document.getElementById('arc-modal');
        if (modal) { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); }
        state.productId = null;
    }
    function openCart() {
        renderCart();
        document.getElementById('arc-cart').classList.add('open');
        document.querySelector('.arc-cart-backdrop').classList.add('open');
    }
    function closeCart() {
        document.getElementById('arc-cart').classList.remove('open');
        document.querySelector('.arc-cart-backdrop').classList.remove('open');
    }

    function renderCart() {
        var box = document.getElementById('arc-cart-items');
        if (!box) return;
        var details = Store.cartDetails();
        document.querySelectorAll('.cart-count').forEach(function (el) { el.textContent = details.count; });
        var total = document.getElementById('arc-cart-total');
        if (total) total.textContent = 'Rs ' + Store.money(details.total);
        var checkout = document.getElementById('arc-checkout');
        if (checkout) checkout.disabled = !details.items.length;

        if (!details.items.length) {
            box.innerHTML = '<p class="cart-empty">Cart khali hai. Koi product choose karein.</p>';
            return;
        }
        box.innerHTML = details.items.map(function (item) {
            return '<div class="cart-item"><img src="' + esc(item.image || '') + '" alt="">' +
                '<div><h5>' + esc(item.name) + '</h5><p>Rs ' + Store.money(item.price * item.qty) + '</p>' +
                '<div class="cart-qty"><button type="button" data-cart-qty="' + esc(item.id) + '" data-delta="-1">−</button>' +
                '<span>' + item.qty + '</span>' +
                '<button type="button" data-cart-qty="' + esc(item.id) + '" data-delta="1">+</button></div></div>' +
                '<button type="button" class="cart-remove" data-cart-remove="' + esc(item.id) + '">Remove</button></div>';
        }).join('');
    }

    function addToCart() {
        var product = Store.getProduct(state.productId);
        if (!product) return;
        var inCart = Store.getCart().find(function (l) { return l.id === product.id; });
        if (Number(product.stock) <= (inCart ? inCart.qty : 0)) {
            toast('Stock limit reached for this product.', 'warn');
            return;
        }
        Store.addToCart(product.id, state.qty);
        var notice = Store.createNotification();
        closeModal();
        renderCart();
        openCart();

        var wa = notice ? Store.whatsappURL(Store.orderMessage(notice)) : '';
        var extra = wa ? ' <a href="' + esc(wa) + '" target="_blank" rel="noopener">Open WhatsApp →</a>' : '';
        toast('Cart me add ho gaya. Admin panel me notification aa gaya.' + extra, 'ok', 6500);
    }

    function handleSubmit(e) {
        var form = e.target;
        if (form.id !== 'arc-login-form' && form.id !== 'arc-signup-form') return;
        e.preventDefault();
        var data = new FormData(form);
        var result;
        if (form.id === 'arc-login-form') {
            result = Store.login(data.get('email'), data.get('password'));
        } else {
            result = Store.register(data.get('name'), data.get('email'), data.get('password'));
        }
        if (!result.ok) {
            var error = form.querySelector('[data-auth-error]');
            if (error) error.textContent = result.error;
            return;
        }
        renderModal();
        renderCart();
        toast('Welcome, ' + esc(result.user.name) + '! Ab aap cart me add kar sakte hain.', 'ok');
    }

    function handleClick(e) {
        var target = e.target;

        if (target.closest('[data-close-modal]')) { closeModal(); return; }
        if (target.closest('#cart-toggle')) { openCart(); return; }
        if (target.closest('[data-close-cart]')) { closeCart(); return; }

        var authTab = target.closest('[data-auth-tab]');
        if (authTab) {
            state.authTab = authTab.getAttribute('data-auth-tab');
            document.querySelectorAll('[data-auth-tab]').forEach(function (btn) {
                btn.classList.toggle('active', btn.getAttribute('data-auth-tab') === state.authTab);
            });
            var loginForm = document.getElementById('arc-login-form');
            var signupForm = document.getElementById('arc-signup-form');
            if (loginForm) loginForm.hidden = state.authTab !== 'login';
            if (signupForm) signupForm.hidden = state.authTab !== 'signup';
            return;
        }

        var qtyBtn = target.closest('[data-qty-change]');
        if (qtyBtn) {
            state.qty = Math.max(1, Math.min(99, state.qty + Number(qtyBtn.getAttribute('data-qty-change'))));
            var value = document.querySelector('[data-qty-value]');
            if (value) value.textContent = state.qty;
            return;
        }

        if (target.closest('#arc-add-to-cart')) { addToCart(); return; }
        if (target.closest('#arc-logout')) {
            Store.logout();
            renderModal();
            renderCart();
            toast('Logged out.', 'ok', 2500);
            return;
        }

        var cartQty = target.closest('[data-cart-qty]');
        if (cartQty) {
            var line = Store.getCart().find(function (l) { return l.id === cartQty.getAttribute('data-cart-qty'); });
            if (line) Store.setCartQty(line.id, line.qty + Number(cartQty.getAttribute('data-delta')));
            renderCart();
            return;
        }
        var remove = target.closest('[data-cart-remove]');
        if (remove) { Store.removeFromCart(remove.getAttribute('data-cart-remove')); renderCart(); return; }

        if (target.closest('#arc-checkout')) {
            var order = Store.createOrder();
            renderCart();
            if (order) {
                var link = Store.whatsappURL(Store.orderMessage(order));
                toast('Order placed! Admin notified.' + (link ? ' <a href="' + esc(link) + '" target="_blank" rel="noopener">WhatsApp →</a>' : ''), 'ok', 7000);
            }
            return;
        }

        var filter = target.closest('.cat-card');
        if (filter) {
            state.filter = filter.getAttribute('data-filter');
            renderProducts();
            return;
        }

        var card = target.closest('[data-product-id]');
        if (card) openModal(card.getAttribute('data-product-id'));
    }

    function init() {
        injectUI();
        renderProducts();
        renderCart();
        document.addEventListener('click', handleClick);
        document.addEventListener('submit', handleSubmit);
        var search = document.getElementById('product-search');
        if (search) search.addEventListener('input', function () { state.search = search.value; renderProducts(); });
        document.addEventListener('keydown', function (e) {
            if (e.key !== 'Escape') return;
            closeModal();
            closeCart();
        });
        Store.onChange(function () {
            renderProducts();
            renderCart();
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
