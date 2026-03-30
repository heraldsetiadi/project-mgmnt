const App = {
    message: '',

    renderHeader() {
        const header = document.getElementById('app-header');
        if (!Session.isLoggedIn()) {
            header.innerHTML = '';
            header.style.display = 'none';
            return;
        }

        header.style.display = 'flex';
        const unreadCount = NotificationModel.unreadCount(Session.userId());
        const isAdmin = Session.isAdmin();

        header.innerHTML = `
            <h1>Project Management</h1>
            <nav>
                <a href="#dashboard">Dashboard</a>
                <a href="#projects">Projects</a>
                <a href="#personnel">SDM</a>
                <a href="#burndown">Burndown</a>
                <a href="#gantt">Gantt</a>
                ${isAdmin ? '<a href="#admin">Admin</a>' : ''}
                <a href="#notifications" class="notif-bell">Notif${unreadCount > 0 ? ` <span class="badge">${unreadCount}</span>` : ''}</a>
                <a href="#" onclick="App.doLogout(); return false;">Logout (${escapeHtml(Session.username())})</a>
            </nav>
        `;
    },

    showMessage(container, msg, type) {
        if (!msg) return '';
        const cls = type === 'success' ? 'alert-success' : '';
        return `<div class="alert ${cls}">${escapeHtml(msg)}</div>`;
    },

    doLogout() {
        Auth.logout();
        Router.navigate('login');
    },

    doLogin(username, password) {
        if (Auth.login(username, password)) {
            Router.navigate('dashboard');
        } else {
            this.message = 'Invalid username or password';
            Router.handle();
        }
    },

    doRegister(username, email, password) {
        const result = Auth.register(username, email, password);
        if (result.error) {
            this.message = result.error;
            Router.handle();
        } else {
            Router.navigate('login');
        }
    }
};
