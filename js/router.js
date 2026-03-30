const Router = {
    routes: {},

    register(name, handler) {
        this.routes[name] = handler;
    },

    navigate(hash) {
        window.location.hash = hash;
    },

    parse() {
        const hash = window.location.hash.slice(1) || 'login';
        const parts = hash.split('?');
        const page = parts[0];
        const params = {};

        if (parts[1]) {
            parts[1].split('&').forEach(pair => {
                const [key, value] = pair.split('=');
                params[decodeURIComponent(key)] = decodeURIComponent(value || '');
            });
        }

        return { page, params };
    },

    handle() {
        const { page, params } = this.parse();
        const container = document.getElementById('app-container');

        if (!Session.isLoggedIn() && page !== 'register') {
            this.navigate('login');
            return;
        }

        if (Session.isLoggedIn() && (page === 'login' || page === 'register')) {
            this.navigate('dashboard');
            return;
        }

        const handler = this.routes[page];
        if (handler) {
            App.renderHeader();
            handler(container, params);
        } else {
            if (Session.isLoggedIn()) {
                this.navigate('dashboard');
            } else {
                this.navigate('login');
            }
        }
    },

    init() {
        window.addEventListener('hashchange', () => this.handle());
        this.handle();
    }
};
