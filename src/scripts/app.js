let notes = JSON.parse(localStorage.getItem('notes')) || [];
let editIndex = null;
let notificationInterval = null;

const notificationSound = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYIG2m98OScTgwOUarm7blmGgU7k9n1unEiBC13yO/eizEIHWq+8+OWT');

function saveNotes() {
    localStorage.setItem('notes', JSON.stringify(notes));
}

function formatDateTime(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

function calculateTimeRemaining(deadline) {
    if (!deadline) return null;
    const now = new Date();
    const end = new Date(deadline);
    const diff = end - now;
    
    if (diff <= 0) return { total: 0, hours: 0, minutes: 0, seconds: 0 };
    
    return {
        total: diff,
        hours: Math.floor(diff / (1000 * 60 * 60)),
        minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((diff % (1000 * 60)) / 1000)
    };
}

function isUrgent(deadline) {
    if (!deadline) return false;
    const remaining = calculateTimeRemaining(deadline);
    return remaining && remaining.total <= 10 * 60 * 1000;
}

function isToday(dateString) {
    if (!dateString) return false;
    const date = new Date(dateString);
    const today = new Date();
    return date.toDateString() === today.toDateString();
}

function highlightText(text, keyword) {
    if (!keyword) return text;
    const regex = new RegExp(`(${keyword})`, 'gi');
    return text.replace(regex, '<span class="highlight">$1</span>');
}

function showNotification(note) {
    if (!('Notification' in window)) {
        alert('您的浏览器不支持通知功能');
        return;
    }

    if (Notification.permission === 'granted') {
        const notification = new Notification('任务提醒', {
            body: `任务 "${note.title}" 即将到期！`,
            icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%236366f1"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
            badge: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23ec4899"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>'
        });

        notification.onclick = function() {
            window.focus();
        };

        if (document.getElementById('soundToggle').checked) {
            notificationSound.play().catch(e => console.log('音频播放失败:', e));
        }
    } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then(permission => {
            if (permission === 'granted') {
                showNotification(note);
            }
        });
    }
}

function checkNotifications() {
    notes.forEach(note => {
        if (!note.completed && note.deadline) {
            const remaining = calculateTimeRemaining(note.deadline);
            if (remaining && remaining.total > 0 && remaining.total <= 10 * 60 * 1000) {
                const lastNotified = localStorage.getItem(`notified_${note.id}`);
                if (!lastNotified || Date.now() - parseInt(lastNotified) > 5 * 60 * 1000) {
                    showNotification(note);
                    localStorage.setItem(`notified_${note.id}`, Date.now().toString());
                }
            }
        }
    });
}

function updateStats() {
    const today = new Date().toDateString();
    const todayCompleted = notes.filter(note => 
        note.completed && isToday(note.completedAt)
    ).length;
    
    const totalTasks = notes.length;
    const completedTasks = notes.filter(note => note.completed).length;
    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    document.getElementById('todayCompleted').textContent = todayCompleted;
    document.getElementById('totalTasks').textContent = totalTasks;
    document.getElementById('completionRate').textContent = completionRate + '%';
    document.getElementById('progressPercentage').textContent = completionRate + '%';

    const circle = document.querySelector('.progress-ring-fill');
    const circumference = 2 * Math.PI * 52;
    const offset = circumference - (completionRate / 100) * circumference;
    circle.style.strokeDashoffset = offset;
}

function renderNotes(filteredNotes = notes) {
    const notesGrid = document.getElementById('notesGrid');
    
    if (filteredNotes.length === 0) {
        notesGrid.innerHTML = '<p style="text-align: center; color: var(--text-secondary); grid-column: 1 / -1;">暂无便签</p>';
        return;
    }

    notesGrid.innerHTML = filteredNotes.map((note, index) => {
        const originalIndex = notes.findIndex(n => n.id === note.id);
        const isUrgentNote = isUrgent(note.deadline);
        const remaining = calculateTimeRemaining(note.deadline);
        const searchQuery = document.getElementById('searchInput').value.trim();
        
        let deadlineText = '';
        if (note.deadline) {
            if (remaining && remaining.total > 0) {
                deadlineText = `${remaining.hours}:${String(remaining.minutes).padStart(2, '0')}:${String(remaining.seconds).padStart(2, '0')}`;
            } else {
                deadlineText = '已过期';
            }
        }

        return `
            <div class="note-card ${isUrgentNote ? 'urgent' : ''} ${note.completed ? 'completed' : ''}">
                <div class="note-header">
                    <div class="note-title" onclick="toggleEdit(${originalIndex})">
                        ${highlightText(note.title, searchQuery)}
                    </div>
                    <div class="note-actions">
                        <button onclick="toggleEdit(${originalIndex})" title="编辑">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button onclick="toggleComplete(${originalIndex})" title="${note.completed ? '标记为进行中' : '标记为已完成'}">
                            <i class="fas fa-${note.completed ? 'undo' : 'check'}"></i>
                        </button>
                        <button onclick="deleteNote(${originalIndex})" title="删除">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
                <div class="note-content">
                    ${highlightText(note.content, searchQuery)}
                </div>
                <div class="note-meta">
                    ${note.deadline ? `
                        <div class="note-deadline ${isUrgentNote ? 'urgent' : ''} ${note.completed ? 'completed' : ''}">
                            <i class="fas fa-clock"></i>
                            <span>${deadlineText}</span>
                        </div>
                    ` : ''}
                    <div class="note-status">
                        <span class="status-badge ${note.completed ? 'completed' : 'in-progress'}">
                            ${note.completed ? '已完成' : '进行中'}
                        </span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function addNote() {
    const title = document.getElementById('noteTitle').value.trim();
    const content = document.getElementById('noteContent').value.trim();
    const deadline = document.getElementById('noteDeadline').value;

    if (!title) {
        alert('请输入便签标题');
        return;
    }

    if (editIndex !== null) {
        notes[editIndex] = {
            ...notes[editIndex],
            title,
            content,
            deadline,
            updatedAt: new Date().toISOString()
        };
        editIndex = null;
    } else {
        notes.push({
            id: Date.now(),
            title,
            content,
            deadline,
            completed: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            completedAt: null
        });
    }

    document.getElementById('noteTitle').value = '';
    document.getElementById('noteContent').value = '';
    document.getElementById('noteDeadline').value = '';

    saveNotes();
    updateStats();
    renderNotes();
}

function toggleEdit(index) {
    const note = notes[index];
    document.getElementById('noteTitle').value = note.title;
    document.getElementById('noteContent').value = note.content;
    document.getElementById('noteDeadline').value = note.deadline;
    editIndex = index;
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function toggleComplete(index) {
    notes[index].completed = !notes[index].completed;
    notes[index].completedAt = notes[index].completed ? new Date().toISOString() : null;
    notes[index].updatedAt = new Date().toISOString();
    saveNotes();
    updateStats();
    renderNotes();
}

function deleteNote(index) {
    if (confirm('确定要删除这条便签吗？')) {
        notes.splice(index, 1);
        saveNotes();
        updateStats();
        renderNotes();
    }
}

function searchNotes() {
    const query = document.getElementById('searchInput').value.trim().toLowerCase();
    
    if (!query) {
        renderNotes();
        return;
    }

    const filtered = notes.filter(note => 
        note.title.toLowerCase().includes(query) || 
        note.content.toLowerCase().includes(query)
    );

    renderNotes(filtered);
}

function init() {
    document.getElementById('searchInput').addEventListener('input', searchNotes);
    
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }

    notificationInterval = setInterval(checkNotifications, 60000);
    
    setInterval(() => {
        updateStats();
        renderNotes();
    }, 1000);

    updateStats();
    renderNotes();
}

init();