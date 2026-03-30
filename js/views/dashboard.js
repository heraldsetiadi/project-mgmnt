function renderDashboard(container) {
    const userId = Session.userId();
    const projects = ProjectModel.all(userId);
    let totalTasks = 0, completedTasks = 0, totalPersonnelCost = 0;

    projects.forEach(p => {
        const tasks = TaskModel.all(p.id);
        totalTasks += tasks.length;
        completedTasks += tasks.filter(t => t.status === 'completed').length;
        totalPersonnelCost += PersonnelModel.totalByProject(p.id);
    });

    const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    container.innerHTML = `
        <div class="stats">
            <div class="stat-card">
                <h3>${projects.length}</h3>
                <p>Total Projects</p>
            </div>
            <div class="stat-card">
                <h3>${totalTasks}</h3>
                <p>Total Tasks</p>
            </div>
            <div class="stat-card">
                <h3>${completedTasks}</h3>
                <p>Completed Tasks</p>
            </div>
            <div class="stat-card">
                <h3>${progress}%</h3>
                <p>Progress</p>
            </div>
            <div class="stat-card">
                <h3>Rp ${formatNumber(totalPersonnelCost)}</h3>
                <p>Total Cost SDM</p>
            </div>
        </div>

        <div class="card">
            <h2>Recent Projects</h2>
            ${projects.length === 0 ? '<p>No projects yet. <a href="#projects">Create your first project!</a></p>' : `
                <div class="project-grid">
                    ${projects.slice(0, 6).map(p => {
                        const taskCount = TaskModel.countByProject(p.id);
                        const completedCount = TaskModel.completedByProject(p.id);
                        const personnelCost = PersonnelModel.totalByProject(p.id);
                        const personnels = PersonnelModel.all(p.id);
                        return `
                            <div class="project-card">
                                <h3>${escapeHtml(p.name)}</h3>
                                <p>${escapeHtml(p.description || 'No description')}</p>
                                <span class="status ${p.status}">${p.status}</span>
                                <p style="margin-top: 10px;">${completedCount}/${taskCount} tasks completed</p>
                                ${personnelCost > 0 ? `
                                    <p style="margin-top: 5px; font-size: 12px; color: #007bff;">
                                        <strong>SDM:</strong> ${personnels.length} orang | Rp ${formatNumber(personnelCost)}
                                    </p>
                                ` : ''}
                                <a href="#project?id=${p.id}" class="btn btn-sm" style="margin-top: 10px;">View Project</a>
                            </div>
                        `;
                    }).join('')}
                </div>
            `}
        </div>
    `;
}

Router.register('dashboard', renderDashboard);
