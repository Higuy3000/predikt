// ============================================================
// GROUPS — Create, join, and manage trading groups
// localStorage-based, designed for future backend sync
// ============================================================

function initUser() {
    let user = JSON.parse(localStorage.getItem('ec_user') || 'null');
    if (!user) {
        user = {
            userId: 'u_' + Math.random().toString(36).slice(2, 10),
            displayName: 'Trader ' + Math.floor(Math.random() * 9000 + 1000),
        };
        localStorage.setItem('ec_user', JSON.stringify(user));
    }
    return user;
}

function getUser() {
    return JSON.parse(localStorage.getItem('ec_user') || 'null') || initUser();
}

function setDisplayName(name) {
    const user = getUser();
    user.displayName = name.trim() || user.displayName;
    localStorage.setItem('ec_user', JSON.stringify(user));
}

function getAllGroups() {
    return JSON.parse(localStorage.getItem('ec_groups') || '{}');
}

function saveGroups(groups) {
    localStorage.setItem('ec_groups', JSON.stringify(groups));
}

function getActiveGroupId() {
    return localStorage.getItem('ec_active_group') || null;
}

function setActiveGroup(groupId) {
    localStorage.setItem('ec_active_group', groupId || '');
}

function getActiveGroup() {
    const id = getActiveGroupId();
    if (!id) return null;
    const groups = getAllGroups();
    return groups[id] || null;
}

function generateGroupCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
}

function createGroup(name) {
    if (!name || !name.trim()) return null;
    const user = getUser();
    const groups = getAllGroups();
    const code = generateGroupCode();

    const group = {
        id: code,
        name: name.trim(),
        createdBy: user.userId,
        createdAt: Date.now(),
        members: [
            { userId: user.userId, displayName: user.displayName, joinedAt: Date.now() }
        ],
        settings: {
            startingBalance: 10000,
            duration: 30,        // days
            durationUnit: 'days',
            allowShorts: false,
            maxPositionSize: 500, // max shares per position
        },
    };

    groups[code] = group;
    saveGroups(groups);
    setActiveGroup(code);
    return group;
}

function joinGroup(code) {
    code = (code || '').trim().toUpperCase();
    const groups = getAllGroups();
    const group = groups[code];
    if (!group) return { error: 'Group not found' };

    const user = getUser();
    if (group.members.some(m => m.userId === user.userId)) {
        setActiveGroup(code);
        return { error: null, group, alreadyMember: true };
    }

    group.members.push({
        userId: user.userId,
        displayName: user.displayName,
        joinedAt: Date.now(),
    });
    saveGroups(groups);
    setActiveGroup(code);
    return { error: null, group };
}

function leaveGroup(groupId) {
    const groups = getAllGroups();
    const group = groups[groupId];
    if (!group) return;
    const user = getUser();
    group.members = group.members.filter(m => m.userId !== user.userId);
    if (group.members.length === 0) {
        delete groups[groupId];
    }
    saveGroups(groups);
    if (getActiveGroupId() === groupId) setActiveGroup(null);
}

function isGroupLeader(group) {
    if (!group) return false;
    return group.createdBy === getUser().userId;
}

function updateGroupSettings(groupId, newSettings) {
    const groups = getAllGroups();
    const group = groups[groupId];
    if (!group) return;
    if (!isGroupLeader(group)) return;
    group.settings = { ...group.settings, ...newSettings };
    saveGroups(groups);
}

function getUserGroups() {
    const user = getUser();
    const groups = getAllGroups();
    return Object.values(groups).filter(g => g.members.some(m => m.userId === user.userId));
}

// === RENDERING ===

let showingGroupSettings = false;

function renderGroupCard() {
    const group = getActiveGroup();
    if (!group) {
        return `
        <div class="home-section group-section empty-group">
            <div class="empty-group-icon">
                <svg viewBox="0 0 48 48" width="48" height="48">
                    <circle cx="24" cy="16" r="8" fill="none" stroke="var(--accent)" stroke-width="2.5"/>
                    <circle cx="12" cy="20" r="5" fill="none" stroke="var(--text-muted)" stroke-width="2" opacity="0.5"/>
                    <circle cx="36" cy="20" r="5" fill="none" stroke="var(--text-muted)" stroke-width="2" opacity="0.5"/>
                    <path d="M8 38c0-6 4-10 8-11M40 38c0-6-4-10-8-11M14 38c0-8 5-13 10-13s10 5 10 13" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round"/>
                </svg>
            </div>
            <h3>Compete With Friends</h3>
            <p class="section-desc">Create a group, invite your crew, and see who makes the best predictions. Set your own rules and compete on the leaderboard.</p>
        </div>`;
    }

    const leader = isGroupLeader(group);
    const s = group.settings || { startingBalance: 10000, duration: 30, durationUnit: 'days', allowShorts: false, maxPositionSize: 500 };
    const endTime = group.createdAt + s.duration * (s.durationUnit === 'weeks' ? 7 * 86400000 : s.durationUnit === 'hours' ? 3600000 : 86400000);
    const remaining = Math.max(0, endTime - Date.now());
    const daysLeft = Math.ceil(remaining / 86400000);
    const totalDays = s.duration * (s.durationUnit === 'weeks' ? 7 : s.durationUnit === 'hours' ? 1/24 : 1);
    const progressPct = Math.min(100, ((totalDays - daysLeft) / totalDays) * 100);

    return `
    <div class="home-section group-section active-group">
        <div class="group-header-bar">
            <div class="group-title-row">
                <div class="group-icon-circle">${group.name[0].toUpperCase()}</div>
                <div>
                    <div class="group-name-big">${group.name}</div>
                    <div class="group-code-row">
                        <span class="group-code-badge">${group.id}</span>
                        <button class="group-copy-btn" onclick="event.stopPropagation();copyGroupCode('${group.id}')" title="Copy invite code">
                            <svg viewBox="0 0 24 24" width="14" height="14"><rect x="9" y="9" width="13" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" fill="none" stroke="currentColor" stroke-width="2"/></svg>
                        </button>
                    </div>
                </div>
            </div>
            ${leader ? `<button class="group-settings-btn" onclick="showingGroupSettings=!showingGroupSettings;renderHome()" title="Group Settings">
                <svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 15a3 3 0 100-6 3 3 0 000 6z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>
            </button>` : ''}
        </div>

        <div class="group-timer">
            <div class="group-timer-bar">
                <div class="group-timer-fill" style="width:${progressPct}%"></div>
            </div>
            <div class="group-timer-labels">
                <span>${daysLeft > 0 ? daysLeft + ' days remaining' : 'Competition ended'}</span>
                <span>$${s.startingBalance.toLocaleString()} start</span>
            </div>
        </div>

        <div class="group-stats-row">
            <div class="group-stat">
                <span class="group-stat-val">${group.members.length}</span>
                <span class="group-stat-label">Members</span>
            </div>
            <div class="group-stat">
                <span class="group-stat-val">${s.duration}${s.durationUnit[0]}</span>
                <span class="group-stat-label">Duration</span>
            </div>
            <div class="group-stat">
                <span class="group-stat-val">${s.maxPositionSize === 9999 ? '\u221E' : s.maxPositionSize}</span>
                <span class="group-stat-label">Max Shares</span>
            </div>
        </div>

        <div class="group-leaderboard">
            <div class="group-lb-title">Leaderboard</div>
            ${group.members.map((m, i) => `
                <div class="group-lb-row">
                    <span class="group-lb-rank">${i === 0 ? '\u{1F947}' : i === 1 ? '\u{1F948}' : i === 2 ? '\u{1F949}' : '#' + (i+1)}</span>
                    <span class="group-lb-avatar">${m.displayName[0].toUpperCase()}</span>
                    <span class="group-lb-name">${m.displayName}${m.userId === group.createdBy ? ' <span class="leader-tag">Host</span>' : ''}</span>
                    <span class="group-lb-pnl">$${s.startingBalance.toLocaleString()}</span>
                </div>
            `).join('')}
        </div>

        ${showingGroupSettings ? renderGroupSettings(group, s) : ''}

        <div class="group-actions">
            <button class="btn-sm btn-danger-outline" onclick="leaveGroup('${group.id}');renderHome()">Leave Group</button>
        </div>
    </div>`;
}

function renderGroupSettings(group, s) {
    return `
    <div class="group-settings">
        <h4>Group Settings</h4>
        <div class="gs-row">
            <label>Starting Balance</label>
            <select id="gsBalance" class="gs-select">
                <option value="1000" ${s.startingBalance === 1000 ? 'selected' : ''}>$1,000</option>
                <option value="5000" ${s.startingBalance === 5000 ? 'selected' : ''}>$5,000</option>
                <option value="10000" ${s.startingBalance === 10000 ? 'selected' : ''}>$10,000</option>
                <option value="25000" ${s.startingBalance === 25000 ? 'selected' : ''}>$25,000</option>
                <option value="50000" ${s.startingBalance === 50000 ? 'selected' : ''}>$50,000</option>
                <option value="100000" ${s.startingBalance === 100000 ? 'selected' : ''}>$100,000</option>
            </select>
        </div>
        <div class="gs-row">
            <label>Duration</label>
            <div class="gs-inline">
                <input type="number" id="gsDuration" class="gs-input" value="${s.duration}" min="1" max="365">
                <select id="gsDurationUnit" class="gs-select">
                    <option value="hours" ${s.durationUnit === 'hours' ? 'selected' : ''}>Hours</option>
                    <option value="days" ${s.durationUnit === 'days' ? 'selected' : ''}>Days</option>
                    <option value="weeks" ${s.durationUnit === 'weeks' ? 'selected' : ''}>Weeks</option>
                </select>
            </div>
        </div>
        <div class="gs-row">
            <label>Max Position Size</label>
            <select id="gsMaxPos" class="gs-select">
                <option value="100" ${s.maxPositionSize === 100 ? 'selected' : ''}>100 shares</option>
                <option value="250" ${s.maxPositionSize === 250 ? 'selected' : ''}>250 shares</option>
                <option value="500" ${s.maxPositionSize === 500 ? 'selected' : ''}>500 shares</option>
                <option value="1000" ${s.maxPositionSize === 1000 ? 'selected' : ''}>1,000 shares</option>
                <option value="9999" ${s.maxPositionSize === 9999 ? 'selected' : ''}>Unlimited</option>
            </select>
        </div>
        <div class="gs-row">
            <label>Allow Short Selling</label>
            <div class="gs-toggle">
                <button class="toggle-btn ${!s.allowShorts ? 'active' : ''}" onclick="document.getElementById('gsShorts').value='false'">No</button>
                <button class="toggle-btn ${s.allowShorts ? 'active' : ''}" onclick="document.getElementById('gsShorts').value='true'">Yes</button>
                <input type="hidden" id="gsShorts" value="${s.allowShorts}">
            </div>
        </div>
        <button class="btn-sm btn-primary" onclick="saveGroupSettings('${group.id}')">Save Settings</button>
    </div>`;
}

function saveGroupSettings(groupId) {
    const balance = parseInt(document.getElementById('gsBalance').value) || 10000;
    const duration = parseInt(document.getElementById('gsDuration').value) || 30;
    const durationUnit = document.getElementById('gsDurationUnit').value || 'days';
    const maxPositionSize = parseInt(document.getElementById('gsMaxPos').value) || 500;
    const allowShorts = document.getElementById('gsShorts').value === 'true';

    updateGroupSettings(groupId, { startingBalance: balance, duration, durationUnit, maxPositionSize, allowShorts });
    showingGroupSettings = false;
    showToast('Group settings saved!', 'success');
    renderHome();
}

function renderGroupManagement() {
    const myGroups = getUserGroups();
    return `
    <div class="home-section group-mgmt">
        <div class="section-header">
            <h3>Start a Competition</h3>
        </div>

        <div class="group-create-card">
            <div class="group-create-form">
                <input type="text" id="createGroupName" class="form-input-lg" placeholder="Name your group..." maxlength="30">
                <button class="btn-create" onclick="handleCreateGroup()">Create Group</button>
            </div>
        </div>

        <div class="group-join-card">
            <div class="group-join-icon">
                <svg viewBox="0 0 24 24" width="20" height="20"><path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M13.8 12H3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </div>
            <div class="group-join-form">
                <input type="text" id="joinGroupCode" class="form-input-code" placeholder="INVITE CODE" maxlength="6">
                <button class="btn-join" onclick="handleJoinGroup()">Join</button>
            </div>
        </div>

        <div id="groupMsg" class="group-msg"></div>

        ${myGroups.length > 0 ? `
            <div class="my-groups-list">
                <div class="my-groups-title">Your Groups</div>
                ${myGroups.map(g => {
                    const isActive = getActiveGroupId() === g.id;
                    return `
                    <div class="my-group-card ${isActive ? 'active' : ''}" onclick="setActiveGroup('${g.id}');renderHome()">
                        <div class="my-group-avatar">${g.name[0].toUpperCase()}</div>
                        <div class="my-group-info">
                            <span class="my-group-name">${g.name}</span>
                            <span class="my-group-meta">${g.members.length} member${g.members.length !== 1 ? 's' : ''}</span>
                        </div>
                        <span class="my-group-code">${g.id}</span>
                        ${isActive ? '<span class="my-group-active-dot"></span>' : ''}
                    </div>`;
                }).join('')}
            </div>` : ''}
    </div>`;
}

function handleCreateGroup() {
    const input = document.getElementById('createGroupName');
    const name = input ? input.value : '';
    if (!name.trim()) { showGroupMsg('Enter a group name', 'error'); return; }
    const group = createGroup(name);
    if (group) {
        showGroupMsg(`Created "${group.name}" — code: ${group.id}`, 'success');
        renderHome();
    }
}

function handleJoinGroup() {
    const input = document.getElementById('joinGroupCode');
    const code = input ? input.value : '';
    if (!code.trim()) { showGroupMsg('Enter a group code', 'error'); return; }
    const result = joinGroup(code);
    if (result.error) {
        showGroupMsg(result.error, 'error');
    } else {
        showGroupMsg(result.alreadyMember ? 'Already a member!' : `Joined "${result.group.name}"!`, 'success');
        renderHome();
    }
}

function showGroupMsg(msg, type) {
    const el = document.getElementById('groupMsg');
    if (el) {
        el.textContent = msg;
        el.className = 'group-msg ' + type;
        setTimeout(() => { el.textContent = ''; el.className = 'group-msg'; }, 3000);
    }
}

function copyGroupCode(code) {
    navigator.clipboard.writeText(code).then(() => {
        showToast('Code copied: ' + code, 'success');
    }).catch(() => {
        showToast('Code: ' + code, 'success');
    });
}
