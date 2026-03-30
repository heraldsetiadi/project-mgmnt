function renderAuth(container, params) {
    const isRegister = Router.parse().page === 'register';
    const msg = App.message;
    App.message = '';

    if (isRegister) {
        container.innerHTML = `
            ${msg ? `<div class="alert">${escapeHtml(msg)}</div>` : ''}
            <div class="auth-container">
                <div class="card">
                    <h2>Register</h2>
                    <form id="registerForm">
                        <div class="form-group">
                            <label>Username</label>
                            <input type="text" name="username" required>
                        </div>
                        <div class="form-group">
                            <label>Email</label>
                            <input type="email" name="email" required>
                        </div>
                        <div class="form-group">
                            <label>Password</label>
                            <input type="password" name="password" required>
                        </div>
                        <button type="submit" class="btn">Register</button>
                    </form>
                    <p style="margin-top: 15px;">Sudah punya akun? <a href="#login">Login</a></p>
                </div>
            </div>
        `;

        document.getElementById('registerForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const form = e.target;
            App.doRegister(form.username.value, form.email.value, form.password.value);
        });
    } else {
        container.innerHTML = `
            ${msg ? `<div class="alert">${escapeHtml(msg)}</div>` : ''}
            <div class="auth-container">
                <div class="card">
                    <h2>Login</h2>
                    <form id="loginForm">
                        <div class="form-group">
                            <label>Username / Email</label>
                            <input type="text" name="username" required>
                        </div>
                        <div class="form-group">
                            <label>Password</label>
                            <input type="password" name="password" required>
                        </div>
                        <button type="submit" class="btn">Login</button>
                    </form>
                    <p style="margin-top: 15px;">Belum punya akun? <a href="#register">Register</a></p>
                </div>
            </div>
        `;

        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const form = e.target;
            App.doLogin(form.username.value, form.password.value);
        });
    }
}

Router.register('login', renderAuth);
Router.register('register', renderAuth);
