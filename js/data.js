const DB = {
    _tables: ['users', 'projects', 'tasks', 'expenses', 'personnels', 'notifications', 'backlogs', 'wbs', 'backlog_history'],

    init() {
        this._tables.forEach(table => {
            if (!localStorage.getItem(table)) {
                localStorage.setItem(table, JSON.stringify([]));
            }
        });
    },

    read(table) {
        try {
            return JSON.parse(localStorage.getItem(table)) || [];
        } catch {
            return [];
        }
    },

    write(table, data) {
        localStorage.setItem(table, JSON.stringify(data));
    },

    generateId(table) {
        const data = this.read(table);
        if (data.length === 0) return 1;
        return Math.max(...data.map(item => item.id)) + 1;
    }
};

DB.init();

// Session management
const Session = {
    _key: 'pm_session',

    get() {
        try {
            return JSON.parse(sessionStorage.getItem(this._key));
        } catch {
            return null;
        }
    },

    set(userId, username) {
        sessionStorage.setItem(this._key, JSON.stringify({ user_id: userId, username }));
    },

    clear() {
        sessionStorage.removeItem(this._key);
    },

    isLoggedIn() {
        return this.get() !== null;
    },

    isAdmin() {
        const s = this.get();
        return s && s.username === 'admin';
    },

    userId() {
        const s = this.get();
        return s ? s.user_id : null;
    },

    username() {
        const s = this.get();
        return s ? s.username : null;
    }
};

// Simple password hashing (matches PHP's password_hash default behavior conceptually)
const Auth = {
    _hashPassword(password) {
        // Simple hash for demo - in production use bcrypt via Web Crypto API
        let hash = 0;
        for (let i = 0; i < password.length; i++) {
            const char = password.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash |= 0;
        }
        return 'js_' + Math.abs(hash).toString(36) + '_' + password.length;
    },

    _verifyPassword(password, hash) {
        return this._hashPassword(password) === hash;
    },

    register(username, email, password) {
        const users = DB.read('users');
        if (users.find(u => u.username === username)) {
            return { error: 'Username already exists' };
        }
        if (users.find(u => u.email === email)) {
            return { error: 'Email already exists' };
        }
        const newUser = {
            id: DB.generateId('users'),
            username,
            email,
            password: this._hashPassword(password),
            created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
        };
        users.push(newUser);
        DB.write('users', users);
        return newUser;
    },

    login(username, password) {
        const users = DB.read('users');
        const user = users.find(u => u.username === username || u.email === username);
        if (user && this._verifyPassword(password, user.password)) {
            Session.set(user.id, user.username);
            return true;
        }
        // Fallback: plain text password match (for migrated data)
        if (user && user.password === password) {
            Session.set(user.id, user.username);
            return true;
        }
        return false;
    },

    logout() {
        Session.clear();
    }
};

// User model
const UserModel = {
    findById(id) {
        return DB.read('users').find(u => u.id == id) || null;
    },
    all() {
        return DB.read('users');
    }
};

// Project model
const ProjectModel = {
    create(userId, name, description, budget, framework, startDate, finishDate) {
        const projects = DB.read('projects');
        const newProject = {
            id: DB.generateId('projects'),
            user_id: userId,
            name,
            description: description || '',
            status: 'active',
            budget: parseFloat(budget) || 0,
            framework: framework || '',
            wbs: '',
            backlog: '',
            start_date: startDate || null,
            finish_date: finishDate || null,
            profit_margin: 0,
            created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
        };
        projects.push(newProject);
        DB.write('projects', projects);
        return newProject;
    },

    all(userId) {
        return DB.read('projects').filter(p => p.user_id == userId);
    },

    allAdmin() {
        return DB.read('projects');
    },

    find(id, userId) {
        return DB.read('projects').find(p => {
            if (userId !== undefined && userId !== null) {
                return p.id == id && p.user_id == userId;
            }
            return p.id == id;
        }) || null;
    },

    update(id, userId, data) {
        const projects = DB.read('projects');
        const idx = projects.findIndex(p => p.id == id && (userId === 0 || p.user_id == userId));
        if (idx >= 0) {
            Object.assign(projects[idx], data);
            DB.write('projects', projects);
            return projects[idx];
        }
        return null;
    },

    delete(id, userId) {
        let projects = DB.read('projects');
        projects = projects.filter(p => !(p.id == id && (userId === 0 || p.user_id == userId)));
        DB.write('projects', projects);

        let tasks = DB.read('tasks');
        tasks = tasks.filter(t => t.project_id != id);
        DB.write('tasks', tasks);

        let expenses = DB.read('expenses');
        expenses = expenses.filter(e => e.project_id != id);
        DB.write('expenses', expenses);

        let backlogs = DB.read('backlogs');
        backlogs = backlogs.filter(b => b.project_id != id);
        DB.write('backlogs', backlogs);

        let personnels = DB.read('personnels');
        personnels = personnels.filter(p => p.project_id != id);
        DB.write('personnels', personnels);

        let notifications = DB.read('notifications');
        notifications = notifications.filter(n => n.project_id != id);
        DB.write('notifications', notifications);
    },

    count(userId) {
        return this.all(userId).length;
    }
};

// Task model
const TaskModel = {
    create(projectId, userId, title, description, dueDate) {
        const project = ProjectModel.find(projectId, userId);
        if (!project) return null;

        const tasks = DB.read('tasks');
        const newTask = {
            id: DB.generateId('tasks'),
            project_id: projectId,
            title,
            description: description || '',
            status: 'pending',
            due_date: dueDate || null,
            start_date: null,
            end_date: null,
            created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
        };
        tasks.push(newTask);
        DB.write('tasks', tasks);
        return newTask;
    },

    all(projectId) {
        return DB.read('tasks').filter(t => t.project_id == projectId);
    },

    update(id, projectId, data) {
        const tasks = DB.read('tasks');
        const idx = tasks.findIndex(t => t.id == id && t.project_id == projectId);
        if (idx >= 0) {
            Object.assign(tasks[idx], data);
            DB.write('tasks', tasks);
            return tasks[idx];
        }
        return null;
    },

    delete(id, projectId) {
        let tasks = DB.read('tasks');
        tasks = tasks.filter(t => !(t.id == id && t.project_id == projectId));
        DB.write('tasks', tasks);
    },

    countByProject(projectId) {
        return this.all(projectId).length;
    },

    completedByProject(projectId) {
        return this.all(projectId).filter(t => t.status === 'completed').length;
    }
};

// Expense model
const ExpenseModel = {
    create(projectId, description, amount, date) {
        const expenses = DB.read('expenses');
        const newExpense = {
            id: DB.generateId('expenses'),
            project_id: projectId,
            description,
            amount: parseFloat(amount) || 0,
            date: date || new Date().toISOString().split('T')[0],
            created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
        };
        expenses.push(newExpense);
        DB.write('expenses', expenses);
        return newExpense;
    },

    all(projectId) {
        return DB.read('expenses').filter(e => e.project_id == projectId);
    },

    totalByProject(projectId) {
        return this.all(projectId).reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);
    },

    delete(id, projectId) {
        let expenses = DB.read('expenses');
        expenses = expenses.filter(e => !(e.id == id && e.project_id == projectId));
        DB.write('expenses', expenses);
    },

    update(id, projectId, description, amount, date) {
        const expenses = DB.read('expenses');
        const idx = expenses.findIndex(e => e.id == id && e.project_id == projectId);
        if (idx >= 0) {
            expenses[idx].description = description;
            expenses[idx].amount = parseFloat(amount) || 0;
            if (date) expenses[idx].date = date;
            DB.write('expenses', expenses);
            return expenses[idx];
        }
        return null;
    },

    getMonthlyExpenses(userId) {
        const projects = ProjectModel.all(userId);
        const monthly = {};
        projects.forEach(p => {
            this.all(p.id).forEach(e => {
                const month = e.date.substring(0, 7);
                monthly[month] = (monthly[month] || 0) + (parseFloat(e.amount) || 0);
            });
        });
        return monthly;
    }
};

// Personnel model
const PersonnelModel = {
    create(projectId, name, role, rate, rateType, quantity) {
        const personnels = DB.read('personnels');
        const newPersonnel = {
            id: DB.generateId('personnels'),
            project_id: projectId,
            name,
            role: role || '',
            rate: parseFloat(rate) || 0,
            rate_type: rateType || 'man_day',
            quantity: parseFloat(quantity) || 1,
            created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
        };
        personnels.push(newPersonnel);
        DB.write('personnels', personnels);
        return newPersonnel;
    },

    all(projectId) {
        return DB.read('personnels').filter(p => p.project_id == projectId || p.project_id == String(projectId));
    },

    allGlobal() {
        return DB.read('personnels');
    },

    totalByProject(projectId) {
        return this.all(projectId).reduce((sum, p) => sum + (parseFloat(p.rate) || 0) * (parseFloat(p.quantity) || 0), 0);
    },

    delete(id, projectId) {
        let personnels = DB.read('personnels');
        personnels = personnels.filter(p => !(p.id == id && p.project_id == projectId));
        DB.write('personnels', personnels);
    },

    update(id, projectId, data) {
        const personnels = DB.read('personnels');
        const idx = personnels.findIndex(p => p.id == id && p.project_id == projectId);
        if (idx >= 0) {
            Object.assign(personnels[idx], data);
            DB.write('personnels', personnels);
            return personnels[idx];
        }
        return null;
    },

    assign(personnelId, projectId, quantity) {
        const personnels = DB.read('personnels');
        const p = personnels.find(p => p.id == personnelId);
        if (p) {
            p.project_id = projectId;
            p.quantity = parseFloat(quantity) || 1;
            DB.write('personnels', personnels);
        }
    }
};

// Backlog model
const BacklogModel = {
    create(projectId, periode, sprint, tanggal, mingguKe, bulan, item, estimation) {
        const backlogs = DB.read('backlogs');
        const newBacklog = {
            id: DB.generateId('backlogs'),
            project_id: projectId,
            periode: periode || 'sprint',
            sprint: sprint || '',
            tanggal: tanggal || '',
            minggu_ke: mingguKe || '',
            bulan: bulan || '',
            item: item || '',
            estimation: parseFloat(estimation) || 0,
            status: 'pending',
            created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
        };
        backlogs.push(newBacklog);
        DB.write('backlogs', backlogs);
        return newBacklog;
    },

    all(projectId) {
        return DB.read('backlogs').filter(b => b.project_id == projectId || b.project_id == String(projectId));
    },

    delete(id, projectId) {
        let backlogs = DB.read('backlogs');
        backlogs = backlogs.filter(b => !(b.id == id && (b.project_id == projectId || b.project_id == String(projectId))));
        DB.write('backlogs', backlogs);
    },

    updateStatus(id, projectId, status) {
        const backlogs = DB.read('backlogs');
        const b = backlogs.find(b => b.id == id && (b.project_id == projectId || b.project_id == String(projectId)));
        if (b) {
            const oldStatus = b.status;
            b.status = status;
            DB.write('backlogs', backlogs);

            const history = DB.read('backlog_history');
            history.push({
                id: DB.generateId('backlog_history'),
                backlog_id: id,
                project_id: projectId,
                old_status: oldStatus,
                new_status: status,
                changed_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
            });
            DB.write('backlog_history', history);
            return b;
        }
        return null;
    },

    getHistory(projectId) {
        return DB.read('backlog_history').filter(h => h.project_id == projectId || h.project_id == String(projectId));
    },

    getBySprint(projectId) {
        const backlogs = this.all(projectId);
        const grouped = {};
        backlogs.forEach(b => {
            const sprint = b.sprint || 'No Sprint';
            if (!grouped[sprint]) grouped[sprint] = [];
            grouped[sprint].push(b);
        });

        const sorted = {};
        Object.keys(grouped).sort((a, b) => {
            const numA = parseInt(a.replace(/[^0-9]/g, '')) || 0;
            const numB = parseInt(b.replace(/[^0-9]/g, '')) || 0;
            return numA - numB;
        }).forEach(key => { sorted[key] = grouped[key]; });

        return sorted;
    }
};

// WBS model
const WbsModel = {
    create(projectId, fase, item, estimation) {
        const wbsList = DB.read('wbs');
        const newWbs = {
            id: DB.generateId('wbs'),
            project_id: projectId,
            fase: fase || '',
            item: item || '',
            estimation: parseFloat(estimation) || 0,
            status: 'pending',
            created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
        };
        wbsList.push(newWbs);
        DB.write('wbs', wbsList);
        return newWbs;
    },

    all(projectId) {
        return DB.read('wbs').filter(w => w.project_id == projectId);
    },

    delete(id, projectId) {
        let wbsList = DB.read('wbs');
        wbsList = wbsList.filter(w => !(w.id == id && w.project_id == projectId));
        DB.write('wbs', wbsList);
    },

    updateStatus(id, projectId, status) {
        const wbsList = DB.read('wbs');
        const w = wbsList.find(w => w.id == id && w.project_id == projectId);
        if (w) {
            w.status = status;
            DB.write('wbs', wbsList);
            return w;
        }
        return null;
    },

    getByFase(projectId) {
        const wbsList = this.all(projectId);
        const grouped = {};
        wbsList.forEach(w => {
            const fase = w.fase || 'No Fase';
            if (!grouped[fase]) grouped[fase] = [];
            grouped[fase].push(w);
        });
        return grouped;
    }
};

// Notification model
const NotificationModel = {
    create(userId, type, title, message, projectId) {
        const notifications = DB.read('notifications');
        const newNotif = {
            id: DB.generateId('notifications'),
            user_id: userId,
            type: type || 'info',
            title,
            message,
            project_id: projectId || null,
            is_read: 0,
            created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
        };
        notifications.push(newNotif);
        DB.write('notifications', notifications);
        return newNotif;
    },

    all(userId) {
        return DB.read('notifications')
            .filter(n => n.user_id == userId)
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    },

    unread(userId) {
        return this.all(userId).filter(n => n.is_read == 0);
    },

    unreadCount(userId) {
        return this.unread(userId).length;
    },

    markAsRead(id, userId) {
        const notifications = DB.read('notifications');
        const n = notifications.find(n => n.id == id && n.user_id == userId);
        if (n) {
            n.is_read = 1;
            DB.write('notifications', notifications);
            return true;
        }
        return false;
    },

    markAllAsRead(userId) {
        const notifications = DB.read('notifications');
        notifications.forEach(n => {
            if (n.user_id == userId) n.is_read = 1;
        });
        DB.write('notifications', notifications);
    },

    checkDelayedProjects(userId) {
        const projects = ProjectModel.all(userId);
        const today = new Date().toISOString().split('T')[0];
        const notifications = DB.read('notifications');

        projects.filter(p => p.status === 'active' && p.finish_date && p.finish_date < today).forEach(p => {
            const exists = notifications.some(n =>
                n.user_id == userId && n.type === 'delay' && n.project_id == p.id && n.is_read == 0
            );
            if (!exists) {
                const daysLate = Math.floor((new Date(today) - new Date(p.finish_date)) / (1000 * 60 * 60 * 24));
                this.create(userId, 'delay', 'Project Terlambat!',
                    `Project '${p.name}' sudah terlambat ${daysLate} hari dari deadline (${p.finish_date})`, p.id);
            }
        });
    },

    checkBudgetExceeded(userId) {
        const projects = ProjectModel.all(userId);
        projects.filter(p => p.status === 'active' && parseFloat(p.budget) > 0).forEach(p => {
            const expense = ExpenseModel.totalByProject(p.id);
            if (expense > parseFloat(p.budget)) {
                const notifications = DB.read('notifications');
                const exists = notifications.some(n =>
                    n.user_id == userId && n.type === 'budget' && n.project_id == p.id && n.is_read == 0
                );
                if (!exists) {
                    const excess = expense - parseFloat(p.budget);
                    this.create(userId, 'budget', 'Budget Melebihi Limit!',
                        `Pengeluaran project '${p.name}' exceeds budget Rp ${formatNumber(excess)}`, p.id);
                }
            }
        });
    },

    generateForUser(userId) {
        this.checkDelayedProjects(userId);
        this.checkBudgetExceeded(userId);
    }
};

// Admin model
const AdminModel = {
    getTotalStats() {
        const users = DB.read('users');
        const projects = DB.read('projects');
        const tasks = DB.read('tasks');
        return {
            total_users: users.length,
            total_projects: projects.length,
            total_tasks: tasks.length,
            active_projects: projects.filter(p => p.status === 'active').length,
            completed_tasks: tasks.filter(t => t.status === 'completed').length
        };
    },

    getUserStats() {
        const users = DB.read('users');
        const projects = DB.read('projects');
        const tasks = DB.read('tasks');

        return users.map(user => {
            const userProjects = projects.filter(p => p.user_id == user.id);
            const projectIds = userProjects.map(p => p.id);
            const userTasks = tasks.filter(t => projectIds.includes(t.project_id));
            const completedTasks = userTasks.filter(t => t.status === 'completed');

            return {
                id: user.id,
                username: user.username,
                email: user.email,
                project_count: userProjects.length,
                task_count: userTasks.length,
                completed_tasks: completedTasks.length,
                created_at: user.created_at
            };
        });
    },

    getProjectStats() {
        const projects = DB.read('projects');
        const tasks = DB.read('tasks');
        const users = DB.read('users');
        const userMap = {};
        users.forEach(u => { userMap[u.id] = u.username; });

        return projects.map(p => {
            const projectTasks = tasks.filter(t => t.project_id == p.id);
            const personnels = PersonnelModel.all(p.id);
            const personnelCost = PersonnelModel.totalByProject(p.id);

            return {
                id: p.id,
                name: p.name,
                owner: userMap[p.user_id] || 'Unknown',
                status: p.status,
                deadline: p.finish_date || '-',
                budget: p.budget || 0,
                profit_margin: p.profit_margin || 0,
                task_count: projectTasks.length,
                completed_count: projectTasks.filter(t => t.status === 'completed').length,
                personnel_count: personnels.length,
                personnel_cost: personnelCost,
                personnels: personnels
            };
        });
    },

    getAllPersonnel() {
        const projects = DB.read('projects');
        const users = DB.read('users');
        const userMap = {};
        users.forEach(u => { userMap[u.id] = u.username; });

        const allPersonnel = [];
        projects.forEach(p => {
            PersonnelModel.all(p.id).forEach(person => {
                allPersonnel.push({
                    project_name: p.name,
                    owner: userMap[p.user_id] || 'Unknown',
                    name: person.name,
                    role: person.role,
                    rate_type: person.rate_type,
                    quantity: person.quantity,
                    rate: person.rate,
                    total: person.rate * person.quantity
                });
            });
        });
        return allPersonnel;
    }
};

// Utility functions
function formatNumber(num) {
    return new Intl.NumberFormat('id-ID').format(num);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text || '';
    return div.innerHTML;
}

function formatDate(dateStr) {
    if (!dateStr) return '-';
    return dateStr;
}
