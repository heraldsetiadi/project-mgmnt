function renderProject(container, params) {
    const projectId = parseInt(params.id);
    const userId = Session.userId();
    const project = ProjectModel.find(projectId, userId);

    if (!project) {
        container.innerHTML = '<div class="alert">Project not found</div>';
        return;
    }

    const tasks = TaskModel.all(projectId);
    const expenses = ExpenseModel.all(projectId);
    const personnels = PersonnelModel.all(projectId);
    const backlogs = BacklogModel.all(projectId);
    const backlogsGrouped = BacklogModel.getBySprint(projectId);
    const totalExpense = ExpenseModel.totalByProject(projectId);
    const budget = parseFloat(project.budget || 0);
    const personnelCost = PersonnelModel.totalByProject(projectId);

    const completedBacklogCount = backlogs.filter(b => b.status === 'completed').length;
    const totalBacklogCount = backlogs.length;
    const backlogProgress = totalBacklogCount > 0 ? Math.round((completedBacklogCount / totalBacklogCount) * 100) : 0;

    const completedTaskCount = tasks.filter(t => t.status === 'completed').length;
    const totalTaskCount = tasks.length;
    let taskProgress = totalTaskCount > 0 ? Math.round((completedTaskCount / totalTaskCount) * 100) : 0;

    if (project.framework === 'Agile') {
        taskProgress = backlogProgress;
    }

    const effectiveBudget = budget > 0 ? budget : personnelCost;
    const realization = taskProgress;

    let totalBacklogDays = 0;
    if (project.framework === 'Agile') {
        Object.values(backlogsGrouped).forEach(items => {
            totalBacklogDays += items.length > 0 ? (items[0].estimation || 0) : 0;
        });
    }

    container.innerHTML = `
        <div class="card">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                <div>
                    <h2>${escapeHtml(project.name)}</h2>
                    <p>${escapeHtml(project.description || 'No description')}</p>
                    <span class="status ${project.status}">${project.status}</span>
                </div>
                <a href="#projects" class="btn">Back to Projects</a>
            </div>
        </div>

        ${project.framework === 'Agile' ? renderAgileSection(project, projectId, backlogs, backlogsGrouped, realization, totalBacklogDays) : ''}

        ${(budget > 0 || personnelCost > 0) ? `
            <div class="card">
                <h2>Budget & Realisasi</h2>
                <p><strong>Nilai Project:</strong> Rp ${formatNumber(effectiveBudget)}</p>
                <p><strong>Realisasi:</strong> ${realization}%</p>
            </div>
        ` : ''}

        ${renderPersonnelSection(project, projectId, personnels, totalBacklogDays)}

        ${renderExpenseSection(projectId, expenses, totalExpense, budget)}
    `;

    attachProjectEventListeners(projectId);
}

function renderAgileSection(project, projectId, backlogs, backlogsGrouped, realization, totalBacklogDays) {
    return `
        <div class="card">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                <h2>Product Backlog (${backlogs.length} items)</h2>
                <div>
                    <button class="btn" onclick="document.getElementById('newSprintForm').style.display='block'">+ Sprint Baru</button>
                    <button class="btn" onclick="document.getElementById('newBacklogForm').style.display='block'">+ Tambah Aktifitas</button>
                </div>
            </div>

            <div id="newSprintForm" style="display: none; margin-bottom: 20px; padding: 15px; background: #e3f2fd; border-radius: 4px;">
                <form id="addSprintForm">
                    <input type="hidden" name="project_id" value="${projectId}">
                    <div style="display: flex; gap: 10px; align-items: flex-end;">
                        <div style="flex: 2;">
                            <label>Nama Sprint</label>
                            <input type="text" name="sprint_name" placeholder="Contoh: Sprint 1" required style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
                        </div>
                        <div style="flex: 1;">
                            <label>Lama Sprint (Hari)</label>
                            <input type="number" name="sprint_days" placeholder="14" required style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
                        </div>
                    </div>
                    <label style="margin-top: 10px; display: block;">Aktifitas:</label>
                    <div id="newSprintBacklogContainer">
                        <div style="display: flex; gap: 10px; margin-bottom: 5px;">
                            <span style="width: 25px; padding-top: 8px;">1.</span>
                            <input type="text" name="backlog_items[]" placeholder="Nama Aktifitas" style="flex: 1; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
                        </div>
                    </div>
                    <button type="button" onclick="addNewSprintBacklogRow()" style="margin: 10px 0; padding: 5px 10px;">+ Tambah Aktifitas</button>
                    <div style="margin-top: 15px;">
                        <button type="submit" class="btn">Simpan</button>
                        <button type="button" class="btn btn-danger" onclick="document.getElementById('newSprintForm').style.display='none'">Cancel</button>
                    </div>
                </form>
            </div>

            <div id="newBacklogForm" style="display: none; margin-bottom: 20px; padding: 15px; background: #f8f9fa; border-radius: 4px;">
                <form id="addBacklogForm">
                    <input type="hidden" name="project_id" value="${projectId}">
                    <div class="form-group">
                        <label>Pilih Sprint</label>
                        <select name="sprint_id" required>
                            <option value="">-- Pilih Sprint --</option>
                            ${Object.keys(backlogsGrouped).map(key => {
                                const items = backlogsGrouped[key];
                                return `<option value="${items[0].id}">${escapeHtml(key)}</option>`;
                            }).join('')}
                        </select>
                    </div>
                    <label style="font-size: 14px; font-weight: bold; margin-bottom: 10px; display: block;">Aktifitas:</label>
                    <div id="backlogItemsContainer">
                        <div class="backlog-item-row" style="display: flex; gap: 10px; margin-bottom: 5px; align-items: center;">
                            <span style="width: 30px; text-align: center;">1.</span>
                            <input type="text" name="backlog_items[]" placeholder="Nama Aktifitas" style="flex: 1; padding: 8px; border: 1px solid #ddd; border-radius: 4px;" required>
                        </div>
                    </div>
                    <button type="button" onclick="addBacklogItemRow()" style="margin: 10px 0; padding: 5px 10px; cursor: pointer;">+ Tambah Aktifitas</button>
                    <div style="margin-top: 15px;">
                        <button type="submit" class="btn">Simpan</button>
                        <button type="button" class="btn btn-danger" onclick="document.getElementById('newBacklogForm').style.display='none'">Cancel</button>
                    </div>
                </form>
            </div>

            ${Object.keys(backlogsGrouped).length === 0 ? '<p style="color: #666; padding: 15px;">Belum ada sprint/backlog.</p>' :
                Object.keys(backlogsGrouped).map(key => {
                    const items = backlogsGrouped[key];
                    const itemDays = items.length > 0 ? items[0].estimation : 0;
                    const firstId = items.length > 0 ? items[0].id : 0;
                    return `
                        <div class="card" style="margin-bottom: 15px; border: 1px solid #007bff;">
                            <div style="background: #007bff; color: white; padding: 10px 15px; border-radius: 8px 8px 0 0; display: flex; justify-content: space-between; align-items: center;">
                                <div>
                                    <strong id="sprint_name_${firstId}">${escapeHtml(key)}</strong>
                                    <span style="margin-left: 10px;">(${itemDays} hari)</span>
                                    <span style="margin-left: 10px;">${items.length} items</span>
                                </div>
                                <div>
                                    <button onclick="editSprintName(${firstId}, ${projectId})" style="background: white; color: #007bff; border: none; padding: 5px 10px; border-radius: 4px; cursor: pointer; font-size: 12px;">Edit</button>
                                </div>
                            </div>
                            <div style="padding: 15px;">
                                <table style="width: 100%; border-collapse: collapse;">
                                    <thead>
                                        <tr style="border-bottom: 1px solid #ddd;">
                                            <th style="padding: 8px; text-align: left; width: 50px;">#</th>
                                            <th style="padding: 8px; text-align: left;">Aktifitas</th>
                                            <th style="padding: 8px; text-align: left; width: 120px;">Status</th>
                                            <th style="padding: 8px; text-align: left; width: 50px;"></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${items.map((b, i) => `
                                            <tr style="border-bottom: 1px solid #eee;">
                                                <td style="padding: 8px;">${i + 1}</td>
                                                <td style="padding: 8px;">${escapeHtml(b.item)}</td>
                                                <td style="padding: 8px;">
                                                    <select onchange="updateBacklogStatus(${b.id}, ${projectId}, this.value)" style="padding: 5px;">
                                                        <option value="pending" ${b.status === 'pending' ? 'selected' : ''}>Pending</option>
                                                        <option value="in_progress" ${b.status === 'in_progress' ? 'selected' : ''}>In Progress</option>
                                                        <option value="completed" ${b.status === 'completed' ? 'selected' : ''}>Completed</option>
                                                    </select>
                                                </td>
                                                <td style="padding: 8px;">
                                                    <button onclick="deleteBacklog(${b.id}, ${projectId})" style="background: #dc3545; color: white; border: none; padding: 5px 10px; border-radius: 4px; cursor: pointer;">X</button>
                                                </td>
                                            </tr>
                                        `).join('')}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    `;
                }).join('')
            }

            <div style="margin-top: 20px; padding: 15px; background: #e3f2fd; border-radius: 8px;">
                <h3>Progress: ${realization}%</h3>
                <div style="background: #fff; height: 20px; border-radius: 10px; overflow: hidden; margin-top: 10px;">
                    <div style="background: #007bff; height: 100%; width: ${Math.min(realization, 100)}%;"></div>
                </div>
            </div>

            ${renderBurndownMini(projectId, backlogs, backlogsGrouped)}

            ${renderGanttSprintTable(backlogsGrouped)}
        </div>
    `;
}

function renderBurndownMini(projectId, backlogs, backlogsGrouped) {
    if (Object.keys(backlogsGrouped).length === 0) return '';

    return `
        <div class="card">
            <h2>Burndown Chart - Progress per Sprint</h2>
            <canvas id="burndownChart" width="600" height="250" style="max-width: 100%; margin-top: 15px;"></canvas>
        </div>
    `;
}

function renderGanttSprintTable(backlogsGrouped) {
    if (Object.keys(backlogsGrouped).length === 0) return '';

    return `
        <div class="card">
            <h2>Gantt Chart - Sprint</h2>
            <div style="overflow-x: auto;">
                <table style="width: 100%; border-collapse: collapse; min-width: 600px;">
                    <thead>
                        <tr style="background: #f8f9fa;">
                            <th style="padding: 10px; text-align: left; border: 1px solid #ddd;">Sprint</th>
                            <th style="padding: 10px; text-align: center; border: 1px solid #ddd;">Hari</th>
                            <th style="padding: 10px; text-align: center; border: 1px solid #ddd;">Progress</th>
                            <th style="padding: 10px; text-align: left; border: 1px solid #ddd;">Visual</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${Object.keys(backlogsGrouped).map(key => {
                            const items = backlogsGrouped[key];
                            const total = items.length;
                            const completed = items.filter(i => i.status === 'completed').length;
                            const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
                            const days = items.length > 0 ? items[0].estimation : 0;
                            return `
                                <tr>
                                    <td style="padding: 10px; border: 1px solid #ddd;">${escapeHtml(key)}</td>
                                    <td style="padding: 10px; text-align: center; border: 1px solid #ddd;">${days} hari</td>
                                    <td style="padding: 10px; text-align: center; border: 1px solid #ddd;">${completed}/${total} (${progress}%)</td>
                                    <td style="padding: 10px; border: 1px solid #ddd;">
                                        <div style="background: #e9ecef; height: 20px; border-radius: 4px; overflow: hidden; width: 200px;">
                                            <div style="background: ${progress === 100 ? '#28a745' : '#007bff'}; height: 100%; width: ${progress}%;"></div>
                                        </div>
                                    </td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function renderPersonnelSection(project, projectId, personnels, totalBacklogDays) {
    return `
        <div class="card">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                <h2>Personnel SDM</h2>
                <button class="btn" onclick="document.getElementById('newPersonnelForm').style.display='block'">+ Tambah Personnel</button>
            </div>

            <div id="newPersonnelForm" style="display: none; margin-bottom: 20px; padding: 15px; background: #f8f9fa; border-radius: 4px;">
                <form id="addPersonnelForm">
                    <input type="hidden" name="project_id" value="${projectId}">
                    <div class="form-group">
                        <label>Nama Personnel</label>
                        <input type="text" name="name" placeholder="Contoh: Budi" required>
                    </div>
                    <div class="form-group">
                        <label>Role</label>
                        <input type="text" name="role" placeholder="Contoh: Developer, Analyst, Manager">
                    </div>
                    <div class="form-group">
                        <label>Satuan</label>
                        <select name="rate_type">
                            <option value="man_day">Man Day (MD)</option>
                            <option value="man_month">Man Month (MM)</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Lama Kerja</label>
                        <input type="number" name="quantity" value="1" min="0.5" step="0.5">
                    </div>
                    <div class="form-group">
                        <label>Rate (Rp)</label>
                        <input type="number" name="rate" placeholder="Contoh: 500000" required>
                    </div>
                    <button type="submit" class="btn">Tambah</button>
                    <button type="button" class="btn btn-danger" onclick="document.getElementById('newPersonnelForm').style.display='none'">Cancel</button>
                </form>
            </div>

            ${personnels.length > 0 ? `
                <table style="width: 100%; border-collapse: collapse;">
                    <thead>
                        <tr style="border-bottom: 1px solid #ddd;">
                            <th style="padding: 8px; text-align: left;">Nama</th>
                            <th style="padding: 8px; text-align: left;">Role</th>
                            <th style="padding: 8px; text-align: right;">Rate</th>
                            <th style="padding: 8px; text-align: right;">Qty</th>
                            <th style="padding: 8px; text-align: right;">Cost (${totalBacklogDays} hari)</th>
                            <th style="padding: 8px; text-align: center; width: 50px;"></th>
                        </tr>
                    </thead>
                    <tbody>
                        ${personnels.map(p => {
                            const rateType = p.rate_type || 'man_day';
                            const qty = parseFloat(p.quantity || 1);
                            const rate = parseFloat(p.rate || 0);
                            let totalCost;
                            if (rateType === 'man_month') {
                                const costPerDay = rate / 30;
                                totalCost = costPerDay * totalBacklogDays * qty;
                            } else {
                                totalCost = rate * qty * totalBacklogDays;
                            }
                            return `
                                <tr style="border-bottom: 1px solid #eee;">
                                    <td style="padding: 8px;">${escapeHtml(p.name)}</td>
                                    <td style="padding: 8px;">${escapeHtml(p.role)}</td>
                                    <td style="padding: 8px; text-align: right;">${rateType === 'man_month' ? 'Rp ' + formatNumber(rate) + '/bln' : 'Rp ' + formatNumber(rate) + '/hari'}</td>
                                    <td style="padding: 8px; text-align: right;">${qty}</td>
                                    <td style="padding: 8px; text-align: right; font-weight: bold; color: #007bff;">Rp ${formatNumber(totalCost)}</td>
                                    <td style="padding: 8px; text-align: center;">
                                        <button onclick="deletePersonnelFromProject(${p.id}, ${projectId})" style="background: #dc3545; color: white; border: none; padding: 5px 10px; border-radius: 4px; cursor: pointer;">X</button>
                                    </td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            ` : '<p style="color: #666;">Belum ada personnel.</p>'}
        </div>
    `;
}

function renderExpenseSection(projectId, expenses, totalExpense, budget) {
    return `
        <div class="card">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                <h2>Expenses (Total: Rp ${formatNumber(totalExpense)})</h2>
                <button class="btn" onclick="document.getElementById('newExpenseForm').style.display='block'">+ Add Expense</button>
            </div>

            ${budget > 0 ? `
                <div class="${totalExpense > budget ? 'budget-exceeded' : 'budget-warning'}">
                    Budget: Rp ${formatNumber(budget)} | Terpakai: Rp ${formatNumber(totalExpense)} | Sisa: Rp ${formatNumber(budget - totalExpense)}
                </div>
            ` : ''}

            <div id="newExpenseForm" style="display: none; margin-bottom: 20px; padding: 15px; background: #f8f9fa; border-radius: 4px;">
                <form id="addExpenseForm">
                    <input type="hidden" name="project_id" value="${projectId}">
                    <div class="form-group">
                        <label>Description</label>
                        <input type="text" name="description" required>
                    </div>
                    <div class="form-group">
                        <label>Amount (Rp)</label>
                        <input type="number" name="amount" required>
                    </div>
                    <div class="form-group">
                        <label>Date</label>
                        <input type="date" name="date">
                    </div>
                    <button type="submit" class="btn">Add</button>
                    <button type="button" class="btn btn-danger" onclick="document.getElementById('newExpenseForm').style.display='none'">Cancel</button>
                </form>
            </div>

            ${expenses.length > 0 ? `
                <table class="expense-table">
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Description</th>
                            <th>Amount</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${expenses.map(e => `
                            <tr>
                                <td>${formatDate(e.date)}</td>
                                <td>${escapeHtml(e.description)}</td>
                                <td>Rp ${formatNumber(e.amount)}</td>
                                <td>
                                    <button class="btn btn-sm btn-danger" onclick="deleteExpense(${e.id}, ${projectId})">X</button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            ` : '<p style="color: #666;">No expenses yet.</p>'}
        </div>
    `;
}

function attachProjectEventListeners(projectId) {
    const addSprintForm = document.getElementById('addSprintForm');
    if (addSprintForm) {
        addSprintForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const form = e.target;
            const sprintName = form.sprint_name.value;
            const sprintDays = form.sprint_days.value;
            const items = form.querySelectorAll('[name="backlog_items[]"]');

            items.forEach(input => {
                if (input.value) {
                    BacklogModel.create(projectId, 'sprint', sprintName, '', '', '', input.value, sprintDays);
                }
            });
            Router.navigate('project?id=' + projectId);
        });
    }

    const addBacklogForm = document.getElementById('addBacklogForm');
    if (addBacklogForm) {
        addBacklogForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const form = e.target;
            const sprintId = form.sprint_id.value;
            const items = form.querySelectorAll('[name="backlog_items[]"]');

            const backlogs = DB.read('backlogs');
            const sprintBl = backlogs.find(b => b.id == sprintId);
            const sprintName = sprintBl ? sprintBl.sprint : '';
            const sprintDays = sprintBl ? sprintBl.estimation : 0;

            items.forEach(input => {
                if (input.value) {
                    BacklogModel.create(projectId, 'sprint', sprintName, '', '', '', input.value, sprintDays);
                }
            });
            Router.navigate('project?id=' + projectId);
        });
    }

    const addPersonnelForm = document.getElementById('addPersonnelForm');
    if (addPersonnelForm) {
        addPersonnelForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const form = e.target;
            PersonnelModel.create(
                projectId,
                form.name.value,
                form.role.value,
                form.rate.value,
                form.rate_type.value,
                form.quantity.value
            );
            Router.navigate('project?id=' + projectId);
        });
    }

    const addExpenseForm = document.getElementById('addExpenseForm');
    if (addExpenseForm) {
        addExpenseForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const form = e.target;
            ExpenseModel.create(projectId, form.description.value, form.amount.value, form.date.value);
            Router.navigate('project?id=' + projectId);
        });
    }

    // Draw burndown mini chart
    const canvas = document.getElementById('burndownChart');
    if (canvas) {
        drawBurndownMini(canvas, projectId);
    }
}

function drawBurndownMini(canvas, projectId) {
    const ctx = canvas.getContext('2d');
    const backlogsGrouped = BacklogModel.getBySprint(projectId);
    const backlogs = BacklogModel.all(projectId);
    const sprintNames = Object.keys(backlogsGrouped);

    const remainingData = [];
    const completedData = [];
    const labels = [];
    let cumCompleted = 0;

    sprintNames.forEach(key => {
        const items = backlogsGrouped[key];
        const completed = items.filter(i => i.status === 'completed').length;
        cumCompleted += completed;
        remainingData.push(backlogs.length - cumCompleted);
        completedData.push(cumCompleted);
        labels.push(key);
    });

    const maxVal = backlogs.length;
    const padding = 40;
    const chartWidth = canvas.width - padding * 2;
    const chartHeight = canvas.height - padding * 2;
    const barWidth = labels.length > 0 ? chartWidth / labels.length - 10 : chartWidth;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    labels.forEach((label, i) => {
        const x = padding + i * (barWidth + 10);
        const y = canvas.height - padding;
        const remHeight = maxVal > 0 ? (remainingData[i] / maxVal) * chartHeight : 0;
        const compHeight = maxVal > 0 ? (completedData[i] / maxVal) * chartHeight : 0;

        ctx.fillStyle = '#007bff';
        ctx.fillRect(x, y - remHeight, barWidth, remHeight);

        ctx.fillStyle = '#28a745';
        ctx.fillRect(x, y - compHeight, barWidth, compHeight);

        ctx.fillStyle = '#333';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(label.substring(0, 8), x + barWidth / 2, y + 20);
        ctx.fillText(remainingData[i], x + barWidth / 2, y - remHeight - 5);
    });

    ctx.fillStyle = '#666';
    ctx.font = '10px Arial';
    ctx.fillText('■ Sisa', canvas.width - 60, 20);
    ctx.fillText('■ Selesai', canvas.width - 60, 35);
}

function addNewSprintBacklogRow() {
    const container = document.getElementById('newSprintBacklogContainer');
    const rowCount = container.children.length + 1;
    const div = document.createElement('div');
    div.style.cssText = 'display: flex; gap: 10px; margin-bottom: 5px;';
    div.innerHTML = `
        <span style="width: 25px; padding-top: 8px;">${rowCount}.</span>
        <input type="text" name="backlog_items[]" placeholder="Nama Aktifitas" style="flex: 1; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
        <button type="button" onclick="this.parentElement.remove()" style="padding: 5px 10px; background: #dc3545; color: white; border: none; border-radius: 4px; cursor: pointer;">X</button>
    `;
    container.appendChild(div);
}

function addBacklogItemRow() {
    const container = document.getElementById('backlogItemsContainer');
    const rowCount = container.querySelectorAll('.backlog-item-row').length + 1;
    const div = document.createElement('div');
    div.className = 'backlog-item-row';
    div.style.cssText = 'display: flex; gap: 10px; margin-bottom: 5px; align-items: center;';
    div.innerHTML = `
        <span style="width: 30px; text-align: center;">${rowCount}.</span>
        <input type="text" name="backlog_items[]" placeholder="Nama Aktifitas" style="flex: 1; padding: 8px; border: 1px solid #ddd; border-radius: 4px;" required>
        <button type="button" onclick="this.parentElement.remove()" style="padding: 5px 10px; background: #dc3545; color: white; border: none; border-radius: 4px; cursor: pointer;">X</button>
    `;
    container.appendChild(div);
}

function updateBacklogStatus(backlogId, projectId, status) {
    BacklogModel.updateStatus(backlogId, projectId, status);
    Router.navigate('project?id=' + projectId);
}

function deleteBacklog(backlogId, projectId) {
    if (confirm('Hapus backlog ini?')) {
        BacklogModel.delete(backlogId, projectId);
        Router.navigate('project?id=' + projectId);
    }
}

function editSprintName(backlogId, projectId) {
    const el = document.getElementById('sprint_name_' + backlogId);
    const currentName = el.innerText;
    const newName = prompt('Edit Nama Sprint:', currentName);
    if (newName && newName !== currentName) {
        const backlogs = DB.read('backlogs');
        const bl = backlogs.find(b => b.id == backlogId);
        if (bl) {
            const oldSprintName = bl.sprint;
            const oldEstimation = bl.estimation;
            backlogs.forEach(b => {
                if (b.sprint === oldSprintName && b.estimation === oldEstimation) {
                    b.sprint = newName;
                }
            });
            DB.write('backlogs', backlogs);
        }
        Router.navigate('project?id=' + projectId);
    }
}

function deletePersonnelFromProject(personnelId, projectId) {
    if (confirm('Delete this personnel?')) {
        PersonnelModel.delete(personnelId, projectId);
        Router.navigate('project?id=' + projectId);
    }
}

function deleteExpense(expenseId, projectId) {
    if (confirm('Delete this expense?')) {
        ExpenseModel.delete(expenseId, projectId);
        Router.navigate('project?id=' + projectId);
    }
}

Router.register('project', renderProject);
