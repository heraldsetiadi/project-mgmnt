function renderAdmin(container) {
    const totalStats = AdminModel.getTotalStats();
    const userStats = AdminModel.getUserStats();
    const projectStats = AdminModel.getProjectStats();
    const allPersonnel = AdminModel.getAllPersonnel();

    container.innerHTML = `
        <div class="card">
            <h2>Admin Panel - Statistics</h2>
        </div>

        <div class="stats">
            <div class="stat-card">
                <h3>${totalStats.total_users}</h3>
                <p>Total Users</p>
            </div>
            <div class="stat-card">
                <h3>${totalStats.total_projects}</h3>
                <p>Total Projects</p>
            </div>
            <div class="stat-card">
                <h3>${totalStats.active_projects}</h3>
                <p>Active Projects</p>
            </div>
            <div class="stat-card">
                <h3>${totalStats.total_tasks}</h3>
                <p>Total Tasks</p>
            </div>
            <div class="stat-card">
                <h3>${totalStats.completed_tasks}</h3>
                <p>Completed Tasks</p>
            </div>
        </div>

        <div class="card">
            <h2>Users & Their Projects</h2>
            <table class="expense-table">
                <thead>
                    <tr>
                        <th>User</th>
                        <th>Email</th>
                        <th>Projects</th>
                        <th>Tasks</th>
                        <th>Completed</th>
                        <th>Progress</th>
                    </tr>
                </thead>
                <tbody>
                    ${userStats.map(u => `
                        <tr>
                            <td><strong>${escapeHtml(u.username)}</strong></td>
                            <td>${escapeHtml(u.email)}</td>
                            <td>${u.project_count}</td>
                            <td>${u.task_count}</td>
                            <td>${u.completed_tasks}</td>
                            <td>${u.task_count > 0 ? Math.round((u.completed_tasks / u.task_count) * 100) : 0}%</td>
                        </tr>
                    `).join('')}
                    ${userStats.length === 0 ? '<tr><td colspan="6">No users found</td></tr>' : ''}
                </tbody>
            </table>
        </div>

        <div class="card">
            <h2>All Projects</h2>
            <table class="expense-table">
                <thead>
                    <tr>
                        <th>Project</th>
                        <th>Owner</th>
                        <th>Status</th>
                        <th>Deadline</th>
                        <th>Personnel</th>
                        <th>Budget (SDM)</th>
                        <th>Tasks</th>
                        <th>Completed</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${projectStats.map(p => {
                        const projectBudget = parseFloat(p.budget || 0) > 0 ? parseFloat(p.budget) : p.personnel_cost;
                        return `
                            <tr>
                                <td><strong>${escapeHtml(p.name)}</strong></td>
                                <td>${escapeHtml(p.owner)}</td>
                                <td><span class="status ${p.status}">${p.status}</span></td>
                                <td>${p.deadline}</td>
                                <td>${p.personnel_count}</td>
                                <td>Rp ${formatNumber(projectBudget)}</td>
                                <td>${p.task_count}</td>
                                <td>${p.completed_count}</td>
                                <td>
                                    <button class="btn btn-sm" onclick="showEditForm(${p.id})">Edit</button>
                                    <button class="btn btn-sm btn-danger" onclick="deleteProjectAdmin(${p.id})">Delete</button>
                                </td>
                            </tr>
                            <tr id="edit-form-${p.id}" style="display: none;">
                                <td colspan="9">
                                    <form onsubmit="saveProjectAdmin(event, ${p.id})" style="display: flex; gap: 10px; flex-wrap: wrap;">
                                        <input type="text" id="admin-name-${p.id}" value="${escapeHtml(p.name)}" placeholder="Name" style="flex: 1; padding: 8px;">
                                        <select id="admin-status-${p.id}" style="padding: 8px;">
                                            <option value="active" ${p.status === 'active' ? 'selected' : ''}>Active</option>
                                            <option value="completed" ${p.status === 'completed' ? 'selected' : ''}>Completed</option>
                                            <option value="cancelled" ${p.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                                        </select>
                                        <input type="date" id="admin-deadline-${p.id}" value="${p.deadline !== '-' ? p.deadline : ''}" style="padding: 8px;">
                                        <input type="number" id="admin-budget-${p.id}" value="${projectBudget}" placeholder="Budget" style="padding: 8px;">
                                        <input type="number" id="admin-margin-${p.id}" value="${parseFloat(p.profit_margin || 0)}" placeholder="Profit %" style="padding: 8px;">
                                        <button type="submit" class="btn btn-sm">Save</button>
                                        <button type="button" class="btn btn-sm btn-danger" onclick="hideEditForm(${p.id})">Cancel</button>
                                    </form>
                                </td>
                            </tr>
                        `;
                    }).join('')}
                    ${projectStats.length === 0 ? '<tr><td colspan="9">No projects found</td></tr>' : ''}
                </tbody>
            </table>
        </div>

        <div class="card">
            <h2>All Personnel SDM</h2>
            ${allPersonnel.length > 0 ? `
                <table class="expense-table">
                    <thead>
                        <tr>
                            <th>Project</th>
                            <th>Owner</th>
                            <th>Nama</th>
                            <th>Role</th>
                            <th>Satuan</th>
                            <th>Lama Kerja</th>
                            <th>Rate</th>
                            <th>Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${allPersonnel.map(p => `
                            <tr>
                                <td>${escapeHtml(p.project_name)}</td>
                                <td>${escapeHtml(p.owner)}</td>
                                <td>${escapeHtml(p.name)}</td>
                                <td>${escapeHtml(p.role)}</td>
                                <td>${p.rate_type === 'man_month' ? 'MM' : 'MD'}</td>
                                <td>${p.quantity}</td>
                                <td>Rp ${formatNumber(p.rate)}</td>
                                <td>Rp ${formatNumber(p.total)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            ` : '<p>No personnel found</p>'}
        </div>
    `;
}

function showEditForm(id) {
    document.getElementById('edit-form-' + id).style.display = 'table-row';
}

function hideEditForm(id) {
    document.getElementById('edit-form-' + id).style.display = 'none';
}

function saveProjectAdmin(e, id) {
    e.preventDefault();
    ProjectModel.update(id, 0, {
        name: document.getElementById('admin-name-' + id).value,
        status: document.getElementById('admin-status-' + id).value,
        finish_date: document.getElementById('admin-deadline-' + id).value,
        budget: parseFloat(document.getElementById('admin-budget-' + id).value) || 0,
        profit_margin: parseFloat(document.getElementById('admin-margin-' + id).value) || 0
    });
    Router.navigate('admin');
}

function deleteProjectAdmin(id) {
    if (confirm('Delete this project?')) {
        ProjectModel.delete(id, 0);
        Router.navigate('admin');
    }
}

Router.register('admin', renderAdmin);
