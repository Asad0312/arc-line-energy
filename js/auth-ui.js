/* ============================================================
   Arc Line Energy — public login / sign up
   Header + footer auth link opens a small account modal.
   The admin panel is not linked publicly; open admin.html directly.
   ============================================================ */
(function () {
    'use strict';

    var Store = window.ArcStore;
    if (!Store) return;

    var state = { tab: 'login' };

    function esc(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, function (m) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
        });
    }

    function inject() {
        if (document.getElementById('site-auth-modal')) return;
        document.body.insertAdjacentHTML('beforeend', [
            '<div class="arc-modal" id="site-auth-modal" aria-hidden="true">',
            '  <div class="arc-modal-backdrop" data-close-site-auth></div>',
            '  <div class="arc-modal-card site-auth-card">',
            '    <button type="button" class="arc-modal-close" data-close-site-auth aria-label="Close">×</button>',
            '    <div id="site-auth-body"></div>',
            '  </div>',
            '</div>'
        ].join(''));
    }

    function authHTML() {
        return '<div class="auth-intro"><div class="lock">🔒</div><h3>Login to continue</h3>' +
            '<p>Cart aur service booking ke liye account zaroori hai. Naya account 1 minute me ban jayega.</p></div>' +
            '<div class="auth-tabs">' +
            '<button type="button" class="auth-tab' + (state.tab === 'login' ? ' active' : '') + '" data-site-auth-tab="login">Login</button>' +
            '<button type="button" class="auth-tab' + (state.tab === 'signup' ? ' active' : '') + '" data-site-auth-tab="signup">Sign Up</button>' +
            '</div>' +
            '<form class="auth-form" id="site-login-form"' + (state.tab === 'login' ? '' : ' hidden') + '>' +
            '<div class="field"><label>Email</label><input type="email" name="email" aria-label="Email" placeholder="you@example.com" required></div>' +
            '<div class="field"><label>Password</label><input type="password" name="password" aria-label="Password" placeholder="••••••••" required></div>' +
            '<p class="form-error" data-auth-error></p>' +
            '<button type="submit" class="arc-btn arc-btn-primary">Login</button></form>' +
            '<form class="auth-form" id="site-signup-form"' + (state.tab === 'signup' ? '' : ' hidden') + '>' +
            '<div class="field"><label>Name</label><input type="text" name="name" aria-label="Name" placeholder="Your name" required></div>' +
            '<div class="field"><label>Phone Number</label><input type="tel" name="phone" aria-label="Phone Number" placeholder="03xx xxxxxxx" required></div>' +
            '<div class="field"><label>Email</label><input type="email" name="email" aria-label="Email" placeholder="you@example.com" required></div>' +
            '<div class="field"><label>Password</label><input type="password" name="password" aria-label="Password" placeholder="Min 6 characters" minlength="6" required></div>' +
            '<p class="form-error" data-auth-error></p>' +
            '<button type="submit" class="arc-btn arc-btn-primary">Create Account</button></form>' +
            '<p class="auth-foot">Accounts isi browser me save hote hain (demo).</p>';
    }

    function accountHTML(user) {
        return '<div class="auth-intro"><div class="lock">✓</div><h3>Hi, ' + esc(user.name) + '</h3>' +
            '<p>' + esc(user.email) + '</p></div>' +
            '<div class="auth-account-actions">' +
            '<button type="button" class="arc-btn arc-btn-primary" data-close-site-auth>Continue</button>' +
            '<button type="button" class="arc-btn arc-btn-ghost" id="site-auth-logout">Logout</button>' +
            '</div>';
    }

    function render() {
        var body = document.getElementById('site-auth-body');
        if (!body) return;
        var user = Store.getSession();
        body.innerHTML = user ? accountHTML(user) : authHTML();
        updateHeader();
    }

    function updateHeader() {
        var user = Store.getSession();
        document.querySelectorAll('[data-auth-link]').forEach(function (link) {
            link.textContent = user ? 'Hi, ' + String(user.name || 'Account').split(' ')[0] : 'Login / Sign Up';
        });
    }

    function open(tab) {
        state.tab = tab || 'login';
        render();
        var modal = document.getElementById('site-auth-modal');
        if (!modal) return;
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
    }

    function close() {
        var modal = document.getElementById('site-auth-modal');
        if (!modal) return;
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
    }

    function handleSubmit(e) {
        var form = e.target;
        if (form.id !== 'site-login-form' && form.id !== 'site-signup-form') return;
        e.preventDefault();
        var data = new FormData(form);
        var result = form.id === 'site-login-form'
            ? Store.login(data.get('email'), data.get('password'))
            : Store.register(data.get('name'), data.get('email'), data.get('password'), data.get('phone'));

        if (!result.ok) {
            var error = form.querySelector('[data-auth-error]');
            if (error) error.textContent = result.error;
            return;
        }
        render();
    }

    function handleClick(e) {
        var target = e.target;

        var authLink = target.closest('[data-auth-link]');
        if (authLink) {
            e.preventDefault();
            open('login');
            return;
        }

        if (target.closest('[data-close-site-auth]')) { close(); return; }

        var tab = target.closest('[data-site-auth-tab]');
        if (tab) {
            state.tab = tab.getAttribute('data-site-auth-tab');
            document.querySelectorAll('[data-site-auth-tab]').forEach(function (btn) {
                btn.classList.toggle('active', btn.getAttribute('data-site-auth-tab') === state.tab);
            });
            var loginForm = document.getElementById('site-login-form');
            var signupForm = document.getElementById('site-signup-form');
            if (loginForm) loginForm.hidden = state.tab !== 'login';
            if (signupForm) signupForm.hidden = state.tab !== 'signup';
            return;
        }

        if (target.closest('#site-auth-logout')) {
            Store.logout();
            render();
            return;
        }
    }

    function init() {
        inject();
        updateHeader();
        document.addEventListener('click', handleClick);
        document.addEventListener('submit', handleSubmit);
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') close();
        });
        Store.onChange(updateHeader);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
