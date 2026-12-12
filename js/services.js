/* ============================================================
   Arc Line Energy — services page
   Service list + booking modal. Booking requires a customer
   account; new users can sign up right inside the modal.
   ============================================================ */
(function () {
    'use strict';

    var Store = window.ArcStore;
    if (!Store) return;

    var state = { serviceId: null, authTab: 'login', booking: null };

    var SERVICES = [
        {
            id: 'installation',
            title: 'Solar System Installation',
            tag: 'Installation',
            description: 'Complete on-grid, off-grid ya hybrid solar system ki installation — panels, inverter, wiring aur net metering support ke saath.',
            image: 'assets/img/cat-panels.jpg',
            meta: 'Site survey included'
        },
        {
            id: 'inverter-repair',
            title: 'Inverter Repair & Service',
            tag: 'Repair',
            description: 'Inverter fault diagnosis, board repair aur preventive maintenance. Har brand ke inverters ke liye service available hai.',
            image: 'assets/img/cat-inverters.jpg',
            meta: 'Same-day diagnosis'
        },
        {
            id: 'battery',
            title: 'Battery Replacement',
            tag: 'Batteries',
            description: 'Purani battery ki testing, replacement aur lithium battery upgrade. Backup capacity aap ki zaroorat ke mutabiq set ki jati hai.',
            image: 'assets/img/cat-batteries.jpg',
            meta: 'Free battery health check'
        },
        {
            id: 'wiring',
            title: 'Electrical Wiring',
            tag: 'Electrical',
            description: 'Ghar, dukaan ya office ki solar-friendly wiring, DB board upgrade aur safety breaker installation.',
            image: 'assets/img/cat-accessories.jpg',
            meta: 'Certified electricians'
        },
        {
            id: 'maintenance',
            title: 'Annual Maintenance',
            tag: 'Maintenance',
            description: 'Saalana cleaning, panel inspection, connection check aur performance report — system ko efficient rakhne ke liye.',
            image: 'assets/img/cat-services.jpg',
            meta: 'Scheduled visits'
        }
    ];

    function esc(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, function (m) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
        });
    }

    function toast(html, type, ms) {
        var wrap = document.getElementById('service-toasts');
        if (!wrap) return;
        var el = document.createElement('div');
        el.className = 'arc-toast ' + (type || 'ok');
        el.innerHTML = '<span class="toast-icon">' + (type === 'warn' ? '⚠️' : '✅') + '</span><div>' + html + '</div>';
        wrap.appendChild(el);
        setTimeout(function () { el.remove(); }, ms || 4500);
    }

    function getService(id) {
        return SERVICES.find(function (s) { return s.id === id; }) || null;
    }

    function renderServices() {
        var grid = document.getElementById('services-grid');
        if (!grid) return;
        grid.innerHTML = SERVICES.map(function (s) {
            return '<article class="service-card">' +
                '<div class="service-card-media"><img src="' + esc(s.image) + '" alt="' + esc(s.title) + '" loading="lazy"></div>' +
                '<div class="service-card-body">' +
                '<span class="service-tag">' + esc(s.tag) + '</span>' +
                '<h3>' + esc(s.title) + '</h3>' +
                '<p>' + esc(s.description) + '</p>' +
                '<button type="button" class="service-book-btn" data-book-service="' + esc(s.id) + '">Book This Service</button>' +
                '</div></article>';
        }).join('');
    }

    function authHTML() {
        return '<div class="auth-intro"><div class="lock">🔒</div><h3>Login to book</h3>' +
            '<p>Service book karne se pehle login karein. Account nahi hai? Sign up kar lein — 1 minute ka kaam hai.</p></div>' +
            '<div class="auth-tabs">' +
            '<button type="button" class="auth-tab' + (state.authTab === 'login' ? ' active' : '') + '" data-service-auth-tab="login">Login</button>' +
            '<button type="button" class="auth-tab' + (state.authTab === 'signup' ? ' active' : '') + '" data-service-auth-tab="signup">Sign Up</button>' +
            '</div>' +
            '<form class="auth-form" id="service-login-form"' + (state.authTab === 'login' ? '' : ' hidden') + '>' +
            '<div class="field"><label>Email</label><input type="email" name="email" aria-label="Email" placeholder="you@example.com" required></div>' +
            '<div class="field"><label>Password</label><input type="password" name="password" aria-label="Password" placeholder="••••••••" required></div>' +
            '<p class="form-error" data-auth-error></p>' +
            '<button type="submit" class="arc-btn arc-btn-primary">Login &amp; Continue</button></form>' +
            '<form class="auth-form" id="service-signup-form"' + (state.authTab === 'signup' ? '' : ' hidden') + '>' +
            '<div class="field"><label>Name</label><input type="text" name="name" aria-label="Name" placeholder="Your name" required></div>' +
            '<div class="field"><label>Phone Number</label><input type="tel" name="phone" aria-label="Phone Number" placeholder="03xx xxxxxxx" required></div>' +
            '<div class="field"><label>Email</label><input type="email" name="email" aria-label="Email" placeholder="you@example.com" required></div>' +
            '<div class="field"><label>Password</label><input type="password" name="password" aria-label="Password" placeholder="Min 6 characters" minlength="6" required></div>' +
            '<p class="form-error" data-auth-error></p>' +
            '<button type="submit" class="arc-btn arc-btn-primary">Create Account &amp; Continue</button></form>' +
            '<p class="auth-foot">Accounts isi browser me save hote hain (demo).</p>';
    }

    function localDate() {
        var d = new Date();
        var month = String(d.getMonth() + 1).padStart(2, '0');
        var day = String(d.getDate()).padStart(2, '0');
        return d.getFullYear() + '-' + month + '-' + day;
    }

    function bookingHTML(service) {
        var user = Store.getSession() || {};
        var today = localDate();
        return '<form class="booking-form" id="service-booking-form">' +
            '<div class="booking-user"><span>Booking as <b>' + esc(user.name || 'Customer') + '</b><br>' + esc(user.email || '') + '</span>' +
            '<button type="button" class="arc-btn arc-btn-sm arc-btn-ghost" id="service-logout">Logout</button></div>' +
            '<div class="booking-row">' +
            '<div class="field"><label>Full Name</label><input type="text" name="name" value="' + esc(user.name || '') + '" required></div>' +
            '<div class="field"><label>Phone</label><input type="tel" name="phone" value="' + esc(user.phone || '') + '" placeholder="03xx xxxxxxx" required></div>' +
            '</div>' +
            '<div class="field"><label>Email</label><input type="email" name="email" value="' + esc(user.email || '') + '" required></div>' +
            '<div class="field"><label>Address</label><input type="text" name="address" placeholder="House, area, city" required></div>' +
            '<div class="booking-row">' +
            '<div class="field"><label>Preferred Date</label><input type="date" name="date" min="' + today + '" value="' + today + '" required></div>' +
            '<div class="field"><label>Preferred Time</label><select name="time">' +
            '<option value="Morning (9am - 12pm)">Morning (9am - 12pm)</option>' +
            '<option value="Afternoon (12pm - 4pm)">Afternoon (12pm - 4pm)</option>' +
            '<option value="Evening (4pm - 7pm)">Evening (4pm - 7pm)</option>' +
            '</select></div></div>' +
            '<div class="field"><label>Notes (optional)</label><textarea name="notes" rows="3" placeholder="System details ya koi khaas requirement..."></textarea></div>' +
            '<p class="form-error" data-booking-error></p>' +
            '<div class="modal-actions"><button type="submit" class="arc-btn arc-btn-primary">Send Booking Request</button>' +
            '<button type="button" class="arc-btn arc-btn-ghost" data-close-service-modal>Cancel</button></div>' +
            '</form>';
    }

    function successHTML(booking, service) {
        var customer = booking.customer || {};
        return '<div class="booking-success">' +
            '<div class="success-mark">✓</div>' +
            '<h3>Booking Request Sent</h3>' +
            '<p>Shukriya, ' + esc(customer.name || 'customer') + '! Hamari team jald hi aap se raabta karegi.</p>' +
            '<div class="booking-summary">' +
            '<span>Booking ID: <b>#' + esc(String(booking.id).slice(-6).toUpperCase()) + '</b></span>' +
            '<span>Service: <b>' + esc(service ? service.title : 'Service') + '</b></span>' +
            '<span>Phone: <b>' + esc(customer.phone || '-') + '</b></span>' +
            '<span>Address: <b>' + esc(customer.address || '-') + '</b></span>' +
            '<span>Preferred: <b>' + esc(customer.date || '-') + (customer.time ? ' · ' + esc(customer.time) : '') + '</b></span>' +
            '</div>' +
            '<div class="modal-actions">' +
            (function () {
                var url = Store.whatsappURL(Store.orderMessage(booking));
                return url ? '<a class="arc-btn arc-btn-primary" href="' + esc(url) + '" target="_blank" rel="noopener">WhatsApp par confirm karein</a>' : '';
            })() +
            '<button type="button" class="arc-btn arc-btn-ghost" data-close-service-modal>Close</button>' +
            '</div></div>';
    }

    function renderModal() {
        var body = document.getElementById('service-modal-body');
        var service = getService(state.serviceId);
        if (!body || !service) return;

        var head = '<div class="booking-service-head"><span class="service-tag">' + esc(service.tag) + '</span>' +
            '<h3>' + esc(service.title) + '</h3></div>';

        if (state.booking) {
            body.innerHTML = successHTML(state.booking, service);
        } else if (Store.getSession()) {
            body.innerHTML = head + bookingHTML(service);
        } else {
            body.innerHTML = head + authHTML();
        }
    }

    function openBooking(id) {
        state.serviceId = id;
        state.booking = null;
        if (!Store.getSession()) state.authTab = 'login';
        renderModal();
        var modal = document.getElementById('service-modal');
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
    }

    function closeBooking() {
        var modal = document.getElementById('service-modal');
        if (modal) { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); }
        state.serviceId = null;
        state.booking = null;
    }

    function handleAuthSubmit(form) {
        var data = new FormData(form);
        var result = form.id === 'service-login-form'
            ? Store.login(data.get('email'), data.get('password'))
            : Store.register(data.get('name'), data.get('email'), data.get('password'), data.get('phone'));

        if (!result.ok) {
            var error = form.querySelector('[data-auth-error]');
            if (error) error.textContent = result.error;
            return;
        }
        renderModal();
        toast('Welcome, ' + esc(result.user.name) + '! Ab booking form bhar dein.', 'ok');
    }

    function handleBookingSubmit(form) {
        var data = new FormData(form);
        var service = getService(state.serviceId);
        if (!service) return;
        var phone = String(data.get('phone') || '').trim();
        var error = form.querySelector('[data-booking-error]');
        if (phone.length < 7) {
            if (error) error.textContent = 'Sahi phone number likhein.';
            return;
        }
        var booking = Store.createServiceBooking({
            service: { id: service.id, title: service.title },
            name: data.get('name'),
            email: data.get('email'),
            phone: phone,
            address: data.get('address'),
            date: data.get('date'),
            time: data.get('time'),
            notes: data.get('notes')
        });
        state.booking = booking;
        renderModal();
        toast('Booking request send ho gayi. Admin panel me notification aa gayi.', 'ok', 6000);
    }

    function handleSubmit(e) {
        var form = e.target;
        if (form.id === 'service-login-form' || form.id === 'service-signup-form') {
            e.preventDefault();
            handleAuthSubmit(form);
        } else if (form.id === 'service-booking-form') {
            e.preventDefault();
            handleBookingSubmit(form);
        }
    }

    function handleClick(e) {
        var target = e.target;

        var book = target.closest('[data-book-service]');
        if (book) { openBooking(book.getAttribute('data-book-service')); return; }

        if (target.closest('[data-close-service-modal]')) { closeBooking(); return; }

        var authTab = target.closest('[data-service-auth-tab]');
        if (authTab) {
            state.authTab = authTab.getAttribute('data-service-auth-tab');
            document.querySelectorAll('[data-service-auth-tab]').forEach(function (btn) {
                btn.classList.toggle('active', btn.getAttribute('data-service-auth-tab') === state.authTab);
            });
            var loginForm = document.getElementById('service-login-form');
            var signupForm = document.getElementById('service-signup-form');
            if (loginForm) loginForm.hidden = state.authTab !== 'login';
            if (signupForm) signupForm.hidden = state.authTab !== 'signup';
            return;
        }

        if (target.closest('#service-logout')) {
            Store.logout();
            renderModal();
            toast('Logged out.', 'ok', 2500);
            return;
        }
    }

    function syncNavLinks() {
        var aboutLink = document.getElementById('about-link');
        if (aboutLink) aboutLink.hidden = !Store.getProjects().length;
        var brandsLink = document.getElementById('brands-link');
        if (brandsLink) brandsLink.hidden = !Store.getBrands().length;
    }

    function init() {
        renderServices();
        syncNavLinks();
        document.addEventListener('click', handleClick);
        document.addEventListener('submit', handleSubmit);
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') closeBooking();
        });
        Store.onChange(syncNavLinks);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
