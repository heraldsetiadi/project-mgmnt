function renderPersonnel(container) {
    const userId = Session.userId();
    const allPersonnels = PersonnelModel.allGlobal();
    const projects = ProjectModel.all(userId);
    const generalPersonnels = allPersonnels.filter(p => p.project_id == 0 || p.project_id == '0' || p.quantity == 0);

    container.innerHTML = `
        <div class="card">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                <h2>Kelola SDM Personnel (General)</h2>
                <button class="btn" onclick="document.getElementById('newPersonnelForm').style.display='block'">+ Tambah Personnel</button>
            </div>

            <div id="newPersonnelForm" style="display: none; margin-bottom: 20px; padding: 15px; background: #f8f9fa; border-radius: 4px;">
                <form id="addPersonnelForm">
                    <div class="form-group">
                        <label>Nama Personnel</label>
                        <input type="text" name="name" placeholder="Contoh: Budi" required>
                    </div>
                    <div class="form-group">
                        <label>Role</label>
                        <input type="text" name="role" placeholder="Contoh: Developer, Manager">
                    </div>
                    <div class="form-group">
                        <label>Rate (Rp)</label>
                        <input type="number" name="rate" placeholder="Contoh: 500000" required>
                    </div>
                    <div class="form-group">
                        <label>Satuan</label>
                        <select name="rate_type">
                            <option value="man_day">Man Day (MD)</option>
                            <option value="man_month">Man Month (MM)</option>
                        </select>
                    </div>
                    <button type="submit" class="btn">Simpan</button>
                    <button type="button" class="btn btn-danger" onclick="document.getElementById('newPersonnelForm').style.display='none'">Cancel</button>
                </form>
            </div>

            <h3>Daftar Personnel General</h3>
            <table style="width: 100%; border-collapse: collapse;">
                <thead>
                    <tr style="background: #f8f9fa;">
                        <th style="padding: 10px; text-align: left;">Nama</th>
                        <th style="padding: 10px; text-align: left;">Role</th>
                        <th style="padding: 10px; text-align: right;">Rate</th>
                        <th style="padding: 10px; text-align: center;">Assign ke Project</th>
                    </tr>
                </thead>
                <tbody>
                    ${generalPersonnels.map(p => `
                        <tr style="border-bottom: 1px solid #eee;">
                            <td style="padding: 10px;">${escapeHtml(p.name)}</td>
                            <td style="padding: 10px;">${escapeHtml(p.role)}</td>
                            <td style="padding: 10px; text-align: right;">Rp ${formatNumber(p.rate)} / ${p.rate_type === 'man_month' ? 'MM' : 'MD'}</td>
                            <td style="padding: 10px; text-align: center;">
                                <select onchange="assignPersonnel(${p.id}, this.value)" style="padding: 5px;">
                                    <option value="">-- Pilih Project --</option>
                                    ${projects.map(proj => `<option value="${proj.id}">${escapeHtml(proj.name)}</option>`).join('')}
                                </select>
                                <button onclick="deletePersonnelGlobal(${p.id})" style="background: #dc3545; color: white; padding: 5px 10px; border-radius: 4px; border: none; cursor: pointer; margin-left: 5px;">X</button>
                            </td>
                        </tr>
                    `).join('')}
                    ${generalPersonnels.length === 0 ? '<tr><td colspan="4" style="padding: 10px; color: #666;">Belum ada personnel general.</td></tr>' : ''}
                </tbody>
            </table>
        </div>

        <div class="card">
            <h2>All Personnel</h2>
            ${allPersonnels.length > 0 ? `
                <table class="expense-table">
                    <thead>
                        <tr>
                            <th>Nama</th>
                            <th>Role</th>
                            <th>Satuan</th>
                            <th>Lama Kerja</th>
                            <th>Rate</th>
                            <th>Total</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${allPersonnels.map(p => {
                            const unit = p.rate_type === 'man_month' ? 'MM' : 'MD';
                            return `
                                <tr>
                                    <td>${escapeHtml(p.name)}</td>
                                    <td>${escapeHtml(p.role)}</td>
                                    <td>${unit}</td>
                                    <td>${p.quantity}</td>
                                    <td>Rp ${formatNumber(p.rate)}</td>
                                    <td>Rp ${formatNumber(p.rate * p.quantity)}</td>
                                    <td>
                                        <button class="btn btn-sm btn-danger" onclick="deletePersonnelGlobal(${p.id})">X</button>
                                    </td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                    <tfoot>
                        <tr style="font-weight: bold;">
                            <td colspan="5">Total</td>
                            <td>Rp ${formatNumber(allPersonnels.reduce((sum, p) => sum + p.rate * p.quantity, 0))}</td>
                            <td></td>
                        </tr>
                    </tfoot>
                </table>
            ` : '<p>Belum ada personnel.</p>'}
        </div>
    `;

    document.getElementById('addPersonnelForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const form = e.target;
        PersonnelModel.create(0, form.name.value, form.role.value, form.rate.value, form.rate_type.value, 0);
        Router.navigate('personnel');
    });
}

function assignPersonnel(personnelId, projectId) {
    if (!projectId) return;
    const qty = prompt('Masukkan quantity (man day/man month):', '1');
    if (qty && qty > 0) {
        PersonnelModel.assign(personnelId, projectId, qty);
        Router.navigate('personnel');
    }
}

function deletePersonnelGlobal(personnelId) {
    if (confirm('Delete this personnel?')) {
        PersonnelModel.delete(personnelId, 0);
        Router.navigate('personnel');
    }
}

Router.register('personnel', renderPersonnel);
