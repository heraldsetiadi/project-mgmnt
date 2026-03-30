function renderBurndown(container, params) {
    const userId = Session.userId();
    const projects = ProjectModel.all(userId);
    const selectedProjectId = parseInt(params.project_id) || 0;

    const displayProjects = selectedProjectId > 0 ? projects.filter(p => p.id == selectedProjectId) : projects;
    const sprintDuration = 14;

    const chartData = [];
    displayProjects.forEach(p => {
        if (p.framework === 'Agile') {
            const backlogs = BacklogModel.all(p.id);
            const history = BacklogModel.getHistory(p.id);

            if (backlogs.length > 0) {
                const backlogsGrouped = BacklogModel.getBySprint(p.id);

                history.sort((a, b) => a.changed_at.localeCompare(b.changed_at));

                const totalBacklog = backlogs.length;
                const completedBacklog = backlogs.filter(b => b.status === 'completed').length;
                const remainingBacklog = totalBacklog - completedBacklog;
                const sprintCount = Object.keys(backlogsGrouped).length;
                const totalDays = sprintCount * sprintDuration;

                const ideal = [];
                for (let d = 1; d <= totalDays; d++) {
                    ideal.push({
                        day: d,
                        remaining: totalBacklog - ((d - 1) * (totalBacklog / Math.max(totalDays - 1, 1)))
                    });
                }

                const actual = [];
                let pointCounter = 0;
                let currentCompleted = backlogs.filter(b => b.status === 'completed').length;

                actual.push({
                    day: ++pointCounter,
                    remaining: totalBacklog - currentCompleted,
                    type: 'start'
                });

                history.forEach(h => {
                    if (h.new_status === 'completed') {
                        currentCompleted++;
                    } else if (h.old_status === 'completed') {
                        currentCompleted--;
                    }
                    actual.push({
                        day: ++pointCounter,
                        remaining: totalBacklog - currentCompleted,
                        type: h.new_status,
                        change: h.new_status === 'completed' ? 'down' : 'up'
                    });
                });

                actual.push({
                    day: ++pointCounter,
                    remaining: totalBacklog - currentCompleted,
                    type: 'end'
                });

                chartData.push({
                    project_name: p.name,
                    project_id: p.id,
                    total: totalBacklog,
                    completed: completedBacklog,
                    remaining: remainingBacklog,
                    sprints: sprintCount,
                    total_days: totalDays,
                    ideal,
                    actual
                });
            }
        }
    });

    container.innerHTML = `
        <div class="card">
            <h2>Burndown Chart - Time Series</h2>
            <form style="margin-bottom: 15px;">
                <label>Pilih Project:</label>
                <select onchange="Router.navigate('burndown?project_id=' + this.value)" style="padding: 8px; margin-left: 10px;">
                    <option value="">-- Semua Project Agile --</option>
                    ${projects.filter(p => p.framework === 'Agile').map(p =>
                        `<option value="${p.id}" ${selectedProjectId == p.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`
                    ).join('')}
                </select>
            </form>
        </div>

        ${chartData.length === 0 ? '<div class="card"><p style="color: #666;">Belum ada project Agile.</p></div>' :
            chartData.map(data => `
                <div class="card">
                    <h3>${escapeHtml(data.project_name)}</h3>
                    <p>Total: ${data.total} | Selesai: ${data.completed} | Sisa: ${data.remaining}</p>
                    <canvas id="burndown_${data.project_id}" width="900" height="300" style="max-width: 100%;"></canvas>
                </div>
            `).join('')
        }
    `;

    chartData.forEach(data => {
        const canvas = document.getElementById(`burndown_${data.project_id}`);
        if (canvas) drawBurndownChart(canvas, data);
    });
}

function drawBurndownChart(canvas, data) {
    const ctx = canvas.getContext('2d');
    const total = data.total;
    const maxPoints = data.actual.length;

    const padding = { top: 30, right: 30, bottom: 50, left: 50 };
    const w = canvas.width - padding.left - padding.right;
    const h = canvas.height - padding.top - padding.bottom;

    const x = (idx) => padding.left + idx / Math.max(maxPoints - 1, 1) * w;
    const y = (val) => padding.top + (total - val) / Math.max(total, 1) * h;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Grid
    ctx.strokeStyle = '#eee';
    for (let i = 0; i <= 5; i++) {
        const py = padding.top + (h / 5) * i;
        ctx.beginPath();
        ctx.moveTo(padding.left, py);
        ctx.lineTo(canvas.width - padding.right, py);
        ctx.stroke();
    }

    // X labels
    ctx.fillStyle = '#333';
    ctx.font = '10px Arial';
    ctx.textAlign = 'center';
    const xStep = Math.ceil(maxPoints / 8);
    for (let i = xStep; i < maxPoints; i += xStep) {
        ctx.fillText('T' + i, x(i), canvas.height - padding.bottom + 15);
    }
    ctx.fillText('Waktu (Update)', canvas.width / 2, canvas.height - 5);

    // Y labels
    ctx.textAlign = 'right';
    for (let i = 0; i <= 5; i++) {
        const val = Math.round(total - (total / 5) * i);
        ctx.fillText(val, padding.left - 8, padding.top + (h / 5) * i + 4);
    }

    // Y axis label
    ctx.save();
    ctx.translate(15, canvas.height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText('Sisa Backlog', 0, 0);
    ctx.restore();

    // Ideal line
    ctx.beginPath();
    ctx.strokeStyle = '#28a745';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    if (data.ideal.length > 0) {
        ctx.moveTo(x(0), y(data.ideal[0].remaining));
        for (let i = 1; i < data.ideal.length; i++) {
            ctx.lineTo(x(i * data.ideal.length / data.total_days), y(data.ideal[i].remaining));
        }
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Actual line
    if (data.actual.length > 0) {
        ctx.beginPath();
        ctx.strokeStyle = '#dc3545';
        ctx.lineWidth = 3;
        ctx.moveTo(x(0), y(data.actual[0].remaining));
        for (let i = 1; i < data.actual.length; i++) {
            ctx.lineTo(x(i), y(data.actual[i].remaining));
        }
        ctx.stroke();

        // Points
        data.actual.forEach((pt, idx) => {
            if (pt.change === 'down') {
                ctx.fillStyle = '#28a745';
            } else if (pt.change === 'up') {
                ctx.fillStyle = '#ffc107';
            } else {
                ctx.fillStyle = '#dc3545';
            }
            ctx.beginPath();
            ctx.arc(x(idx), y(pt.remaining), 4, 0, Math.PI * 2);
            ctx.fill();
        });

        // Last point label
        const lastPt = data.actual[data.actual.length - 1];
        ctx.fillStyle = '#333';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(lastPt.remaining, x(data.actual.length - 1), y(lastPt.remaining) - 10);
    }

    // Legend
    ctx.fillStyle = '#28a745';
    ctx.fillRect(canvas.width - 80, 10, 12, 10);
    ctx.fillStyle = '#333';
    ctx.textAlign = 'left';
    ctx.font = '11px Arial';
    ctx.fillText('Ideal', canvas.width - 64, 18);

    ctx.fillStyle = '#dc3545';
    ctx.fillRect(canvas.width - 80, 25, 12, 10);
    ctx.fillText('Actual', canvas.width - 64, 33);
}

Router.register('burndown', renderBurndown);
