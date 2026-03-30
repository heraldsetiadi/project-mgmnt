function renderGantt(container, params) {
    const userId = Session.userId();
    const projects = ProjectModel.all(userId);
    const selectedProjectId = parseInt(params.project_id) || 0;

    let displayProjects = selectedProjectId > 0 ? projects.filter(p => p.id == selectedProjectId) : projects;

    const allTasks = [];
    let minDate = new Date().toISOString().split('T')[0];
    let maxDate = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    displayProjects.forEach(p => {
        const tasks = TaskModel.all(p.id);
        tasks.forEach(t => {
            const startDate = t.start_date || p.created_at.split(' ')[0];
            const endDate = t.end_date || t.due_date || new Date(new Date(startDate).getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

            if (startDate < minDate) minDate = startDate;
            if (endDate > maxDate) maxDate = endDate;

            allTasks.push({
                id: t.id,
                project_id: p.id,
                project_name: p.name,
                title: t.title,
                start_date: startDate,
                end_date: endDate,
                status: t.status
            });
        });
    });

    const days = [];
    const current = new Date(minDate);
    const end = new Date(maxDate);
    while (current <= end) {
        days.push(current.toISOString().split('T')[0]);
        current.setDate(current.getDate() + 1);
    }

    const dayWidth = 30;
    const totalWidth = days.length * dayWidth;
    const today = new Date().toISOString().split('T')[0];

    container.innerHTML = `
        <div class="card">
            <h2>Gantt Chart</h2>
            <form id="ganttFilterForm" style="margin-bottom: 15px;">
                <label>Pilih Project:</label>
                <select name="project_id" onchange="Router.navigate('gantt?project_id=' + this.value)" style="padding: 8px; margin-left: 10px;">
                    <option value="">-- Semua Project --</option>
                    ${projects.map(p => `<option value="${p.id}" ${selectedProjectId == p.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
                </select>
            </form>
            ${selectedProjectId > 0 ? '<p>Menampilkan Gantt Chart untuk project yang dipilih</p>' : '<p>Drag bars to move / Click to edit date</p>'}
        </div>

        <div style="overflow-x: auto; background: #fff; padding: 20px; border-radius: 8px;">
            <div style="display:flex;align-items:center;margin-bottom:10px;height:25px;">
                <div style="width:120px;font-size:12px;font-weight:bold;">Task</div>
                <div style="width:${totalWidth}px;display:flex;">
                    ${days.map(day => `<div style="width:${dayWidth}px;font-size:8px;text-align:center;border-left:1px solid #ddd;">${new Date(day).getDate()}</div>`).join('')}
                </div>
            </div>
            ${allTasks.map(task => {
                const startDiff = (new Date(task.start_date) - new Date(minDate)) / (1000 * 60 * 60 * 24);
                const duration = (new Date(task.end_date) - new Date(task.start_date)) / (1000 * 60 * 60 * 24) + 1;
                const left = startDiff * dayWidth;
                const width = Math.max(duration * dayWidth, dayWidth);
                const bgColor = task.status === 'completed' ? '#28a745' : (task.status === 'pending' ? '#6c757d' : '#007bff');
                return `
                    <div style="display:flex;align-items:center;margin-bottom:5px;height:25px;">
                        <div style="width:120px;font-size:12px;">${escapeHtml(task.title)}</div>
                        <div class="gantt-track" style="width:${totalWidth}px;height:25px;background:#eee;position:relative;cursor:default;">
                            <div class="gantt-bar"
                                 data-id="${task.id}"
                                 data-project="${task.project_id}"
                                 data-start="${task.start_date}"
                                 data-end="${task.end_date}"
                                 onclick="editTaskGantt(${task.id}, ${task.project_id}, '${task.start_date}', '${task.end_date}')"
                                 style="position:absolute;left:${left}px;width:${width}px;height:23px;background:${bgColor};border-radius:3px;color:#fff;font-size:10px;padding:2px 5px;cursor:pointer;user-select:none;">
                                  ${escapeHtml(task.title)}
                            </div>
                        </div>
                    </div>
                `;
            }).join('')}
            ${allTasks.length === 0 ? '<p style="color: #666; padding: 20px;">No tasks found. Create tasks in your projects first.</p>' : ''}
        </div>

        <div id="editTaskModal" style="display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.5); z-index:9999;">
            <div style="background:white; margin:10% auto; padding:20px; max-width:400px; border-radius:8px;">
                <h3>Edit Task</h3>
                <form id="editTaskForm">
                    <input type="hidden" id="editTaskId">
                    <input type="hidden" id="editTaskProjectId">
                    <p style="margin:10px 0">
                        <label>Start Date:</label><br>
                        <input type="date" id="editTaskStart" style="width:100%; padding:8px;">
                    </p>
                    <p style="margin:10px 0">
                        <label>End Date:</label><br>
                        <input type="date" id="editTaskEnd" style="width:100%; padding:8px;">
                    </p>
                    <button type="submit" class="btn">Simpan</button>
                    <button type="button" onclick="document.getElementById('editTaskModal').style.display='none'" class="btn btn-danger">Batal</button>
                </form>
            </div>
        </div>
    `;

    initGanttDrag(days, dayWidth, minDate);

    document.getElementById('editTaskForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const taskId = parseInt(document.getElementById('editTaskId').value);
        const projectId = parseInt(document.getElementById('editTaskProjectId').value);
        const startDate = document.getElementById('editTaskStart').value;
        const endDate = document.getElementById('editTaskEnd').value;
        TaskModel.update(taskId, projectId, { start_date: startDate, end_date: endDate });
        document.getElementById('editTaskModal').style.display = 'none';
        Router.navigate('gantt');
    });
}

function editTaskGantt(taskId, projectId, startDate, endDate) {
    document.getElementById('editTaskId').value = taskId;
    document.getElementById('editTaskProjectId').value = projectId;
    document.getElementById('editTaskStart').value = startDate;
    document.getElementById('editTaskEnd').value = endDate;
    document.getElementById('editTaskModal').style.display = 'block';
}

function initGanttDrag(days, dayWidth, minDate) {
    let dragging = null;
    let offsetX = 0;

    document.addEventListener('mousedown', function(e) {
        if (e.target.classList.contains('gantt-bar')) {
            dragging = e.target;
            const rect = dragging.getBoundingClientRect();
            offsetX = e.clientX - rect.left;
            dragging.style.cursor = 'grabbing';
            e.preventDefault();
        }
    });

    document.addEventListener('mousemove', function(e) {
        if (!dragging) return;
        const track = dragging.parentElement;
        const trackRect = track.getBoundingClientRect();
        let x = e.clientX - trackRect.left - offsetX;
        if (x < 0) x = 0;
        dragging.style.left = x + 'px';
    });

    document.addEventListener('mouseup', function(e) {
        if (!dragging) return;

        const x = parseInt(dragging.style.left);
        const dayIndex = Math.round(x / dayWidth);

        if (dayIndex >= 0 && dayIndex < days.length) {
            const oldStart = dragging.getAttribute('data-start');
            const oldEnd = dragging.getAttribute('data-end');
            const duration = (new Date(oldEnd) - new Date(oldStart)) / (1000 * 60 * 60 * 24);

            const newStart = days[dayIndex];
            const newEnd = new Date(newStart);
            newEnd.setDate(newEnd.getDate() + duration);
            const newEndStr = newEnd.toISOString().split('T')[0];

            TaskModel.update(
                parseInt(dragging.getAttribute('data-id')),
                parseInt(dragging.getAttribute('data-project')),
                { start_date: newStart, end_date: newEndStr }
            );
        }

        dragging.style.cursor = 'move';
        dragging = null;
    });
}

Router.register('gantt', renderGantt);
