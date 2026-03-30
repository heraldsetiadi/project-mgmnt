function renderProjects(container) {
    const userId = Session.userId();
    const projects = ProjectModel.all(userId);

    container.innerHTML = `
        <div class="card">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                <h2>My Projects</h2>
                <button class="btn" onclick="document.getElementById('newProjectForm').style.display='block'">+ New Project</button>
            </div>

            <div id="newProjectForm" style="display: none; margin-bottom: 20px; padding: 15px; background: #f8f9fa; border-radius: 4px;">
                <form id="createProjectForm">
                    <div class="form-group">
                        <label>Project Name</label>
                        <input type="text" name="name" required>
                    </div>
                    <div class="form-group">
                        <label>Description</label>
                        <textarea name="description"></textarea>
                    </div>
                    <div style="display: flex; gap: 15px;">
                        <div class="form-group" style="flex: 1;">
                            <label>Start Project</label>
                            <input type="date" name="start_date">
                        </div>
                        <div class="form-group" style="flex: 1;">
                            <label>Finish Project</label>
                            <input type="date" name="finish_date">
                        </div>
                    </div>
                    <div class="form-group">
                        <label>Nilai Project (Rp)</label>
                        <input type="number" name="budget" placeholder="Contoh: 10000000" step="1000">
                    </div>
                    <div class="form-group">
                        <label>Framework Project</label>
                        <select name="framework" id="frameworkSelect" onchange="toggleSprintFields()">
                            <option value="">-- Pilih Framework --</option>
                            <option value="Agile">Agile</option>
                            <option value="Waterfall">Waterfall</option>
                            <option value="Hybrid">Hybrid</option>
                        </select>
                    </div>
                    <div class="form-group" id="sprintField" style="display: none;">
                        <label>Sprint & Backlog</label>
                        <div id="sprintFields">
                            <div class="sprint-row" style="border: 1px solid #ddd; border-radius: 8px; padding: 15px; margin-bottom: 15px; background: #fff;">
                                <div style="display: flex; gap: 10px; margin-bottom: 10px; align-items: flex-end;">
                                    <div style="flex: 2;">
                                        <label style="font-size: 12px; font-weight: bold;">Nama Sprint</label>
                                        <input type="text" name="sprint_name[]" placeholder="Contoh: Sprint 1" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
                                    </div>
                                    <div style="flex: 1;">
                                        <label style="font-size: 12px; font-weight: bold;">Hari</label>
                                        <input type="number" name="sprint_days[]" placeholder="Contoh: 14" min="1" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
                                    </div>
                                </div>
                                <label style="font-size: 12px; font-weight: bold;">Aktifitas:</label>
                                <div class="backlog-items-container">
                                    <div class="backlog-row" style="display: flex; gap: 10px; margin-bottom: 5px; align-items: center;">
                                        <span style="width: 25px; text-align: center;">1.</span>
                                        <input type="text" name="backlog_items_0[]" placeholder="Nama Aktifitas" style="flex: 1; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
                                    </div>
                                </div>
                                <button type="button" class="btn btn-sm" onclick="addBacklogRowToSprint(this)" style="margin-top: 5px;">+ Tambah Aktifitas</button>
                            </div>
                        </div>
                        <button type="button" class="btn btn-sm" onclick="addSprintRow()">+ Tambah Sprint</button>
                    </div>
                    <button type="submit" class="btn">Create Project</button>
                    <button type="button" class="btn btn-danger" onclick="document.getElementById('newProjectForm').style.display='none'">Cancel</button>
                </form>
            </div>

            ${projects.length === 0 ? '<p>No projects yet. Create your first project!</p>' : `
                <div class="project-grid">
                    ${projects.map(p => {
                        const taskCount = TaskModel.countByProject(p.id);
                        const completedCount = TaskModel.completedByProject(p.id);
                        const progress = taskCount > 0 ? Math.round((completedCount / taskCount) * 100) : 0;
                        const budget = parseFloat(p.budget || 0);
                        const expense = ExpenseModel.totalByProject(p.id);
                        const personnelCost = PersonnelModel.totalByProject(p.id);
                        const projectValue = budget > 0 ? budget : personnelCost;
                        const realization = projectValue > 0 ? Math.round((expense / projectValue) * 100) : 0;

                        return `
                            <div class="project-card">
                                <h3>${escapeHtml(p.name)}</h3>
                                <p>${escapeHtml(p.description || 'No description')}</p>
                                <span class="status ${p.status}">${p.status}</span>

                                ${(personnelCost > 0 || budget > 0) ? `
                                    <p style="margin-top: 10px; font-size: 12px;">
                                        ${budget > 0 ? `<strong>Budget:</strong> Rp ${formatNumber(budget)}<br>` :
                                            personnelCost > 0 ? `<strong>Budget (SDM):</strong> Rp ${formatNumber(personnelCost)}<br>` : ''}
                                        <strong>Expense:</strong> Rp ${formatNumber(expense)}<br>
                                        <strong>Realisasi:</strong> ${realization}%
                                        <div style="background: #e9ecef; height: 8px; border-radius: 4px; margin-top: 5px;">
                                            <div style="background: ${realization > 100 ? '#dc3545' : '#28a745'}; height: 100%; border-radius: 4px; width: ${Math.min(realization, 100)}%"></div>
                                        </div>
                                    </p>
                                ` : ''}

                                <p style="margin-top: 10px; font-size: 12px;">
                                    ${completedCount}/${taskCount} tasks (${progress}%)
                                </p>
                                ${personnelCost > 0 ? `
                                    <p style="margin-top: 5px; font-size: 12px; color: #007bff;">
                                        <strong>Personnel:</strong> Rp ${formatNumber(personnelCost)}
                                    </p>
                                ` : ''}
                                <div style="margin-top: 10px;">
                                    <a href="#project?id=${p.id}" class="btn btn-sm">View</a>
                                    <button class="btn btn-sm btn-danger" onclick="deleteProject(${p.id})">Delete</button>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            `}
        </div>
    `;

    document.getElementById('createProjectForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const form = e.target;
        const name = form.name.value;
        const description = form.description.value;
        const budget = form.budget.value;
        const framework = form.framework.value;
        const startDate = form.start_date.value;
        const finishDate = form.finish_date.value;

        const project = ProjectModel.create(Session.userId(), name, description, budget, framework, startDate, finishDate);

        if (framework === 'Agile') {
            const sprintNames = form.querySelectorAll('[name="sprint_name[]"]');
            const sprintDays = form.querySelectorAll('[name="sprint_days[]"]');

            sprintNames.forEach((sprintNameInput, i) => {
                const sprintName = sprintNameInput.value;
                if (sprintName) {
                    const days = sprintDays[i] ? sprintDays[i].value : 0;
                    const backlogInputs = form.querySelectorAll(`[name="backlog_items_${i}[]"]`);
                    backlogInputs.forEach(input => {
                        if (input.value) {
                            BacklogModel.create(project.id, 'sprint', sprintName, '', '', '', input.value, days);
                        }
                    });
                }
            });
        }

        Router.navigate('projects');
    });
}

function toggleSprintFields() {
    const framework = document.getElementById('frameworkSelect').value;
    document.getElementById('sprintField').style.display = framework === 'Agile' ? 'block' : 'none';
}

let sprintCount = 1;

function addSprintRow() {
    const container = document.getElementById('sprintFields');
    const div = document.createElement('div');
    div.className = 'sprint-row';
    div.style.cssText = 'border: 1px solid #ddd; border-radius: 8px; padding: 15px; margin-bottom: 15px; background: #fff;';
    div.innerHTML = `
        <div style="display: flex; gap: 10px; margin-bottom: 10px; align-items: flex-end;">
            <div style="flex: 2;">
                <label style="font-size: 12px; font-weight: bold;">Nama Sprint</label>
                <input type="text" name="sprint_name[]" placeholder="Nama Sprint" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
            </div>
            <div style="flex: 1;">
                <label style="font-size: 12px; font-weight: bold;">Hari</label>
                <input type="number" name="sprint_days[]" placeholder="Hari" min="1" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
            </div>
            <button type="button" class="btn btn-sm btn-danger" onclick="this.closest('.sprint-row').remove()">X</button>
        </div>
        <label style="font-size: 12px; font-weight: bold;">Aktifitas:</label>
        <div class="backlog-items-container">
            <div class="backlog-row" style="display: flex; gap: 10px; margin-bottom: 5px; align-items: center;">
                <span style="width: 25px; text-align: center;">1.</span>
                <input type="text" name="backlog_items_${sprintCount}[]" placeholder="Nama Aktifitas" style="flex: 1; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
            </div>
        </div>
        <button type="button" class="btn btn-sm" onclick="addBacklogRowToSprint(this)" style="margin-top: 5px;">+ Tambah Aktifitas</button>
    `;
    container.appendChild(div);
    sprintCount++;
}

function addBacklogRowToSprint(btn) {
    const container = btn.previousElementSibling;
    const rowCount = container.querySelectorAll('.backlog-row').length + 1;
    const inputName = container.querySelector('input').name;
    const div = document.createElement('div');
    div.className = 'backlog-row';
    div.style.cssText = 'display: flex; gap: 10px; margin-bottom: 5px; align-items: center;';
    div.innerHTML = `
        <span style="width: 25px; text-align: center;">${rowCount}.</span>
        <input type="text" name="${inputName}" placeholder="Nama Aktifitas" style="flex: 1; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
        <button type="button" onclick="this.parentElement.remove()" style="padding: 5px 10px; background: #dc3545; color: white; border: none; border-radius: 4px; cursor: pointer;">X</button>
    `;
    container.appendChild(div);
}

function deleteProject(id) {
    if (confirm('Delete this project and all its tasks?')) {
        ProjectModel.delete(id, Session.userId());
        Router.navigate('projects');
    }
}

Router.register('projects', renderProjects);
