function renderNotifications(container) {
    const userId = Session.userId();
    NotificationModel.generateForUser(userId);
    const notifications = NotificationModel.all(userId);
    const unreadCount = NotificationModel.unreadCount(userId);

    container.innerHTML = `
        <div class="card">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                <h2>Notifications</h2>
                ${unreadCount > 0 ? `<button class="btn btn-sm" onclick="markAllRead()">Mark all as read</button>` : ''}
            </div>

            ${notifications.length === 0 ? '<p>No notifications</p>' :
                notifications.map(n => `
                    <div class="notif-item ${n.type} ${n.is_read ? '' : 'unread'}">
                        <div class="notif-content">
                            <div class="notif-title">${escapeHtml(n.title)}</div>
                            <div class="notif-message">${escapeHtml(n.message)}</div>
                            <div class="notif-time">${n.created_at}</div>
                        </div>
                        ${!n.is_read ? `<button class="btn btn-sm" onclick="markRead(${n.id})">Mark read</button>` : ''}
                    </div>
                `).join('')
            }
        </div>
    `;
}

function markRead(id) {
    NotificationModel.markAsRead(id, Session.userId());
    Router.handle();
}

function markAllRead() {
    NotificationModel.markAllAsRead(Session.userId());
    Router.navigate('notifications');
}

Router.register('notifications', renderNotifications);
