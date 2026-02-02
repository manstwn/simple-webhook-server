// Basic routing check
const isLogin = document.body.classList.contains('login-page');
const isAdmin = document.body.classList.contains('admin-page');

// --- Login Page Logic ---
if (isLogin) {
    const form = document.getElementById('loginForm');
    const pinInput = document.getElementById('pinInput');
    const errorMsg = document.getElementById('errorMsg');
    const errorText = document.getElementById('errorText');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const pin = pinInput.value;
        try {
            const res = await fetch('/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ pin })
            });
            const data = await res.json();

            if (res.ok && data.success) {
                window.location.href = data.redirect;
            } else {
                errorText.textContent = data.error || 'Login failed';
                errorMsg.classList.remove('hidden');
            }
        } catch (err) {
            console.error(err);
            errorText.textContent = 'Server error';
            errorMsg.classList.remove('hidden');
        }
    });

    pinInput.addEventListener('input', () => {
        errorMsg.classList.add('hidden');
    });
}

// --- Admin Dashboard Logic ---
if (isAdmin) {
    const editModal = document.getElementById('editModal');
    const settingsModal = document.getElementById('settingsModal');
    const msgModal = document.getElementById('msgModal');
    const createForm = document.getElementById('createForm');
    const editForm = document.getElementById('editForm');

    // Initial Load
    loadData();

    // Global Helper
    window.closeModal = (id) => {
        document.getElementById(id).classList.add('hidden');
    };

    // Toast Helper
    window.showToast = (msg, type = 'success') => {
        const toast = document.getElementById('toast');
        const icon = document.getElementById('toastIcon');
        const text = document.getElementById('toastMsg');

        if (text) text.textContent = msg;
        if (icon) {
            icon.className = `material-icons-round ${type === 'success' ? 'text-green-400 dark:text-green-600' : 'text-red-400'}`;
            icon.textContent = type === 'success' ? 'check_circle' : 'error';
        }

        toast.classList.remove('hidden');
        setTimeout(() => toast.classList.remove('translate-y-2', 'opacity-0'), 10);
        setTimeout(() => {
            toast.classList.add('translate-y-2', 'opacity-0');
            setTimeout(() => toast.classList.add('hidden'), 300);
        }, 3000);
    };

    // Logout
    document.getElementById('logoutBtn').addEventListener('click', async () => {
        await fetch('/logout', { method: 'POST' });
        window.location.href = '/login';
    });

    // Settings Modal Open
    document.getElementById('openSettings').addEventListener('click', () => {
        // Load current settings from cache
        if (window.dbCache && window.dbCache.settings) {
            document.getElementById('globalRate').value = window.dbCache.settings.rateLimit || 10;
            document.getElementById('globalWindow').value = window.dbCache.settings.rateWindowMs || 1000;
            document.getElementById('allowedDomains').value = window.dbCache.settings.corsAllowedDomains || '*';
        }
        settingsModal.classList.remove('hidden');
    });

    // Settings Save
    document.getElementById('settingsForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const rateLimit = parseInt(document.getElementById('globalRate').value);
        const rateWindowMs = parseInt(document.getElementById('globalWindow').value);
        const corsAllowedDomains = document.getElementById('allowedDomains').value;

        const res = await fetch('/data', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                type: 'settings',
                update: { rateLimit, rateWindowMs, corsAllowedDomains }
            })
        });

        if (res.ok) {
            settingsModal.classList.add('hidden');
            loadData();
            showToast('Configuration updated');
        } else {
            showToast('Error updating configuration', 'error');
        }
    });

    // Create Submission
    if (createForm) {
        createForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const id = document.getElementById('newId').value;
            const name = document.getElementById('newName').value;
            const desc = document.getElementById('newDesc').value;

            const res = await fetch('/data', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    type: 'invitation',
                    data: { id, name, desc } // No rate limit per invite
                })
            });

            if (res.ok) {
                createForm.reset();
                loadData();
                showToast('Invitation created successfully');
            } else {
                showToast('Error creating invitation: ' + res.statusText, 'error');
            }
        });
    }

    // Edit Submission
    if (editForm) {
        editForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const id = document.getElementById('editId').value;
            const name = document.getElementById('editName').value;

            const res = await fetch('/data', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    type: 'invitation',
                    id: id,
                    update: { name } // No rate limit per invite
                })
            });

            if (res.ok) {
                editModal.classList.add('hidden');
                loadData();
                showToast('Changes saved');
            } else {
                showToast('Error updating invitation', 'error');
            }
        });
    }

    async function loadData() {
        try {
            const res = await fetch('/data');
            if (res.status === 401 || res.redirected) {
                window.location.href = '/login';
                return;
            }
            const db = await res.json();
            window.dbCache = db;
            renderTable(db.invitations);
        } catch (err) {
            console.error(err);
            showToast('Connection error', 'error');
        }
    }

    function renderTable(invitations) {
        const tbody = document.getElementById('invitationsBody');
        if (!tbody) return;
        tbody.innerHTML = '';

        const host = window.location.origin;

        invitations.forEach(inv => {
            const tr = document.createElement('tr');
            tr.className = 'hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors border-b border-slate-100 dark:border-slate-800';

            const msgCount = inv.messages.length;
            const statusClass = inv.is_active
                ? 'bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400 ring-green-600/20'
                : 'bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400 ring-red-600/20';

            const urlMsg = `${host}/webhook/message/${inv.id}`;
            const urlTrigger = `${host}/webhook/${inv.id}`;

            tr.innerHTML = `
                <td class="px-6 py-6" style="vertical-align: top;">
                    <div class="font-bold text-slate-900 dark:text-white">${inv.name}</div>
                    <div class="text-xs text-amber-500 dark:text-amber-400 font-medium mt-1">${inv.id}</div>
                    <div class="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 italic">${inv.desc || 'No description'}</div>
                </td>
                <td class="px-6 py-6 min-w-[300px]" style="vertical-align: top;">
                    <div class="space-y-2">
                        <div class="group relative cursor-pointer" onclick="copyToClip('${urlTrigger}')">
                            <div class="code-font text-xs bg-slate-100 dark:bg-slate-900 px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 flex items-center gap-2 group-hover:border-primary transition-colors">
                                <span class="text-primary font-bold">POST</span>
                                <span class="text-slate-600 dark:text-slate-400 truncate max-w-[200px]">/webhook/${inv.id}</span>
                                <span class="material-icons-round text-sm ml-auto text-slate-400 group-hover:text-primary">content_copy</span>
                            </div>
                        </div>
                        <div class="group relative cursor-pointer" onclick="copyToClip('${urlMsg}')">
                            <div class="code-font text-xs bg-slate-100 dark:bg-slate-900 px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 flex items-center gap-2 group-hover:border-primary transition-colors">
                                <span class="text-green-500 font-bold">GET</span>
                                <span class="text-slate-600 dark:text-slate-400 truncate max-w-[200px]">/webhook/message/${inv.id}</span>
                                <span class="material-icons-round text-sm ml-auto text-slate-400 group-hover:text-primary">content_copy</span>
                            </div>
                        </div>
                    </div>
                </td>
                <td class="px-6 py-6" style="vertical-align: top;">
                    <div class="flex flex-col">
                        <span class="text-primary font-semibold">${msgCount} msgs</span>
                    </div>
                </td>
                <td class="px-6 py-6 text-center" style="vertical-align: top;">
                    <button onclick="toggleStatus('${inv.id}', ${inv.is_active})" 
                        class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ring-1 ring-inset ${statusClass} cursor-pointer hover:opacity-80 transition-opacity">
                        ${inv.is_active ? 'ACTIVE' : 'STOPPED'}
                    </button>
                </td>
                <td class="px-6 py-6 text-right" style="vertical-align: top;">
                    <div class="flex justify-end gap-2">
                        <button onclick="openEdit('${inv.id}')"
                            class="p-2 text-slate-600 dark:text-slate-400 hover:text-primary dark:hover:text-primary hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-all"
                            title="Edit">
                            <span class="material-icons-round text-lg">edit</span>
                        </button>
                        <button onclick="deleteInvite('${inv.id}')"
                            class="p-2 text-slate-600 dark:text-slate-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all"
                            title="Delete">
                            <span class="material-icons-round text-lg">delete</span>
                        </button>
                         <button onclick="viewMessages('${inv.id}')"
                            class="p-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-all"
                            title="View Messages">
                            <span class="material-icons-round text-lg">chat</span>
                        </button>
                    </div>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    window.copyToClip = (text) => {
        navigator.clipboard.writeText(text).then(() => {
            showToast('URL copied to clipboard');
        }).catch(err => {
            prompt("Copy this:", text);
        });
    };

    window.openEdit = (id) => {
        const inv = window.dbCache.invitations.find(i => i.id === id);
        if (!inv) return;

        document.getElementById('editId').value = inv.id;
        document.getElementById('editName').value = inv.name;

        document.getElementById('editModal').classList.remove('hidden');
    };

    window.deleteInvite = async (id) => {
        if (!confirm(`Are you sure you want to delete "${id}"?`)) return;

        const res = await fetch('/data', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: 'invitation', id })
        });

        if (res.ok) {
            loadData();
            showToast('Invitation deleted');
        } else {
            showToast('Error deleting invitation', 'error');
        }
    };

    window.viewMessages = async (id) => {
        // Refresh data first to ensure indices are correct
        await loadData();
        const inv = window.dbCache.invitations.find(i => i.id === id);
        if (!inv) return;

        const msgList = document.getElementById('msgList');
        // Update title and clear list
        const titleEl = document.getElementById('msgTitle');
        if (titleEl) titleEl.textContent = `Messages: ${inv.name}`;
        msgList.innerHTML = inv.messages.length ? '' : '<p class="text-slate-500 dark:text-slate-400 italic">No messages yet.</p>';

        // Render messages (Newest first by reversing index)
        [...inv.messages].map((m, i) => ({ ...m, originalIndex: i })).reverse().forEach(m => {
            const item = document.createElement('div');
            item.className = 'bg-slate-50 dark:bg-slate-900 p-3 rounded-lg border border-slate-100 dark:border-slate-800 flex justify-between gap-4 group';

            // Handle timestamp: It might be ISO (old) or custom string (new)
            let timeDisplay = m.timestamp;
            // Try to make ISO dates look nicer if they exist, otherwise keep the custom string
            if (m.timestamp && m.timestamp.includes('T')) {
                try {
                    timeDisplay = new Date(m.timestamp).toLocaleString();
                } catch (e) { }
            }

            item.innerHTML = `
                <div class="flex-1">
                    <div class="flex justify-between items-start">
                        <strong class="text-slate-900 dark:text-white font-medium">${m.name || 'Anonymous'}</strong>
                        <span class="text-[10px] text-slate-400 font-mono">${timeDisplay}</span>
                    </div>
                    <div class="text-slate-600 dark:text-slate-300 text-sm mt-1 break-all">${m.message}</div>
                </div>
                <button onclick="deleteMessage('${inv.id}', ${m.originalIndex})" 
                    class="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 p-1 rounded transition-all self-start"
                    title="Delete Message">
                    <span class="material-icons-round text-lg">delete</span>
                </button>
            `;
            msgList.appendChild(item);
        });

        document.getElementById('msgModal').classList.remove('hidden');
    };

    window.deleteMessage = async (invId, msgIndex) => {
        if (!confirm('Delete this message?')) return;

        const res = await fetch('/data', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                type: 'message',
                invitationId: invId,
                messageIndex: msgIndex
            })
        });

        if (res.ok) {
            // Refresh the view
            await viewMessages(invId);
            showToast('Message deleted');
        } else {
            showToast('Error deleting message', 'error');
        }
    };

    window.toggleStatus = async (id, currentStatus) => {
        const res = await fetch('/data', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                type: 'invitation',
                id,
                update: { is_active: !currentStatus }
            })
        });

        if (res.ok) {
            loadData();
            showToast(currentStatus ? 'Invitation stopped' : 'Invitation activated');
        } else {
            showToast('Error updating status', 'error');
        }
    };
}
