const state = {
  token: localStorage.getItem('pulse_token') || sessionStorage.getItem('pulse_token') || '',
  user: null,
  users: [],
  chats: [],
  messagesByChat: {},
  allMessages: [],
  activeChatId: null,
  activeSection: 'dashboard',
  onlineUserIds: new Set(),
  unreadByChat: {},
  pinnedChats: new Set(JSON.parse(localStorage.getItem('pulse_pinned') || '[]')),
  archivedChats: new Set(JSON.parse(localStorage.getItem('pulse_archived') || '[]')),
  notifications: JSON.parse(localStorage.getItem('pulse_notifs') || '[]'),
  rightPanelOpen: true,
  typingUsers: {},
  replyTo: null,
  editingMsg: null,
  pendingAttachment: null,
  msgSearch: '',
  socket: null,
  theme: localStorage.getItem('pulse_theme') || 'dark',
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function esc(str) {
  const d = document.createElement('div');
  d.textContent = str ?? '';
  return d.innerHTML;
}

function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  $('#toast-container').appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('pulse_theme', theme);
  const label = theme === 'dark' ? '☀️ Light' : '🌙 Dark';
  if ($('#theme-toggle-landing')) $('#theme-toggle-landing').textContent = label;
  if ($('#theme-toggle-app')) $('#theme-toggle-app').textContent = label;
}

async function api(path, method = 'GET', body = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (state.token) headers['Authorization'] = `Bearer ${state.token}`;
  const res = await fetch(path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : null,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(data.message) ? data.message.join(', ') : data.message || `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data;
}

function showView(viewId) {
  ['view-landing', 'view-auth', 'view-app'].forEach((id) => {
    $(`#${id}`).classList.toggle('hidden', id !== viewId);
  });
}

function switchAuthTab(tab) {
  $$('.auth-tab').forEach((btn) => btn.setAttribute('aria-selected', String(btn.dataset.authTab === tab)));
  $('#form-signin').classList.toggle('hidden', tab !== 'signin');
  $('#form-register').classList.toggle('hidden', tab !== 'register');
  $('#form-forgot').classList.toggle('hidden', tab !== 'forgot');
  $('#auth-feedback').textContent = '';
}

function addNotification(text) {
  state.notifications.unshift({ id: Date.now(), text, read: false, time: new Date().toLocaleTimeString() });
  state.notifications = state.notifications.slice(0, 30);
  localStorage.setItem('pulse_notifs', JSON.stringify(state.notifications));
  updateBadges();
}

function updateBadges() {
  const unreadMsgs = Object.values(state.unreadByChat).reduce((a, b) => a + b, 0);
  const unreadNotif = state.notifications.filter((n) => !n.read).length;
  const bm = $('#badge-messages');
  const bn = $('#badge-notif');
  if (bm) { bm.textContent = unreadMsgs; bm.classList.toggle('hidden', unreadMsgs === 0); }
  if (bn) { bn.textContent = unreadNotif; bn.classList.toggle('hidden', unreadNotif === 0); }
}

function connectSocket() {
  if (state.socket) state.socket.disconnect();
  if (typeof io === 'undefined' || !state.token) return;
  const socket = io({ auth: { token: state.token } });
  state.socket = socket;

  socket.on('online-users', (ids) => {
    state.onlineUserIds = new Set((ids || []).map(Number));
    if (['dashboard', 'messages', 'contacts'].includes(state.activeSection)) renderSection();
  });

  socket.on('user-typing', ({ chatId, userId, username }) => {
    if (Number(userId) === Number(state.user?.id)) return;
    state.typingUsers[chatId] = username || 'Typing...';
    if (state.activeSection === 'messages' && Number(state.activeChatId) === Number(chatId)) {
      const el = $('#typing-indicator');
      if (el) el.textContent = `${state.typingUsers[chatId]} is typing...`;
    }
  });

  socket.on('user-stop-typing', ({ chatId }) => {
    delete state.typingUsers[chatId];
    if (state.activeSection === 'messages' && Number(state.activeChatId) === Number(chatId)) {
      const el = $('#typing-indicator');
      if (el) el.textContent = '';
    }
  });

  socket.on('new-message', (msg) => {
    const cid = msg.chat?.id || state.activeChatId;
    if (!cid) return;
    state.messagesByChat[cid] = state.messagesByChat[cid] || [];
    if (!state.messagesByChat[cid].some((m) => m.id === msg.id)) {
      state.messagesByChat[cid].push(msg);
      state.allMessages.push(msg);
    }
    if (Number(msg.sender?.id) !== Number(state.user?.id)) {
      if (state.activeSection === 'messages' && Number(state.activeChatId) === Number(cid)) {
        state.socket?.emit('mark-read', { chatId: cid });
      } else {
        state.unreadByChat[cid] = (state.unreadByChat[cid] || 0) + 1;
      }
      addNotification(`New message from ${msg.sender?.username || 'User'}: "${msg.content.slice(0, 40)}"`);
      updateBadges();
    }
    if (state.activeSection === 'messages') renderMessagesPanel();
    else if (state.activeSection === 'dashboard') renderSection();
  });

  socket.on('message-updated', (updated) => {
    const cid = updated.chat?.id;
    if (cid && state.messagesByChat[cid]) {
      const idx = state.messagesByChat[cid].findIndex((m) => m.id === updated.id);
      if (idx !== -1) state.messagesByChat[cid][idx] = updated;
    }
    const gIdx = state.allMessages.findIndex((m) => m.id === updated.id);
    if (gIdx !== -1) state.allMessages[gIdx] = updated;
    if (state.activeSection === 'messages') renderMessagesPanel();
  });

  socket.on('message-deleted', ({ id, chatId }) => {
    if (chatId && state.messagesByChat[chatId]) {
      state.messagesByChat[chatId] = state.messagesByChat[chatId].filter((m) => m.id !== id);
    }
    state.allMessages = state.allMessages.filter((m) => m.id !== id);
    if (state.activeSection === 'messages') renderMessagesPanel();
  });

  socket.on('messages-read', ({ chatId }) => {
    (state.messagesByChat[chatId] || []).forEach((m) => {
      if (Number(m.sender?.id) === Number(state.user?.id)) m.isRead = true;
    });
    if (state.activeSection === 'messages' && Number(state.activeChatId) === Number(chatId)) {
      renderMessagesPanel();
    }
  });
}

async function hydrateData() {
  state.user = await api('/auth/me');
  state.users = await api('/users');
  state.chats = await api('/chat');
  state.allMessages = await api('/messages');
  state.messagesByChat = {};
  state.allMessages.forEach((m) => {
    const cid = m.chat?.id;
    if (cid) {
      state.messagesByChat[cid] = state.messagesByChat[cid] || [];
      state.messagesByChat[cid].push(m);
    }
  });
  $('#topbar-username').textContent = state.user.username;
  $('#topbar-avatar').innerHTML = `${esc((state.user.avatar || state.user.username[0] || 'U').slice(0, 2).toUpperCase())}<span class="status-dot online"></span>`;
  if (state.socket) {
    state.chats.forEach((c) => state.socket.emit('join-chat', c.id));
  }
}

async function enterApp() {
  try {
    await hydrateData();
    showView('view-app');
    connectSocket();
    state.chats.forEach((c) => state.socket?.emit('join-chat', c.id));
    navigate('messages');
  } catch (err) {
    state.token = '';
    localStorage.removeItem('pulse_token');
    sessionStorage.removeItem('pulse_token');
    showView('view-auth');
    toast(err.message);
  }
}

function navigate(section) {
  state.activeSection = section;
  $$('.nav-btn[data-nav]').forEach((b) => {
    if (b.dataset.nav === section) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  const titles = {
    dashboard: 'Dashboard', messages: 'Messages', contacts: 'Contacts',
    groups: 'Groups', notifications: 'Notifications', starred: 'Starred Messages',
    archived: 'Archived Chats', profile: 'Profile', settings: 'Settings', support: 'Help & Support',
  };
  $('#page-title').textContent = titles[section] || 'Dashboard';
  $('#sidebar').classList.remove('open');
  renderSection();
}

function getChatDisplay(chat) {
  if (chat.isGroup) return { title: chat.name, isOnline: false, otherUser: null };
  const other = (chat.participants || []).map((p) => p.user).find((u) => u && u.id !== state.user?.id);
  return {
    title: other?.username || chat.name,
    isOnline: other ? state.onlineUserIds.has(other.id) : false,
    otherUser: other || null,
  };
}

function renderSection() {
  const body = $('#workspace-body');
  body.className = 'workspace-body fade-in';
  switch (state.activeSection) {
    case 'dashboard': return renderDashboard(body);
    case 'messages': return renderMessagesView(body);
    case 'contacts': return renderContacts(body);
    case 'groups': return renderGroups(body);
    case 'notifications': return renderNotifications(body);
    case 'starred': return renderStarred(body);
    case 'archived': return renderArchived(body);
    case 'profile': return renderProfile(body);
    case 'settings': return renderSettings(body);
    case 'support': return renderSupport(body);
  }
}

function renderDashboard(body) {
  const totalContacts = state.users.filter((u) => u.id !== state.user?.id).length;
  const totalConvs = state.chats.length;
  const totalMsgs = state.allMessages.length;
  const unreadTotal = Object.values(state.unreadByChat).reduce((a, b) => a + b, 0);
  const onlineCount = state.users.filter((u) => u.id !== state.user?.id && state.onlineUserIds.has(u.id)).length;
  const recentChats = state.chats.slice(0, 6);

  body.innerHTML = `
    <div class="card" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem; margin-bottom:1.5rem; background:linear-gradient(135deg, rgba(59,130,246,0.18), rgba(139,92,246,0.18));">
      <div>
        <h1 style="margin:0 0 0.25rem; font-size:1.6rem;">Welcome back, ${esc(state.user?.username)} 👋</h1>
        <p style="margin:0; color:var(--text-muted);">Online • ${esc(state.user?.email)}</p>
      </div>
      <button type="button" class="btn btn-primary" id="dash-quickstart">+ Start Conversation</button>
    </div>

    <div class="stats-grid">
      <div class="stat-card"><span style="color:var(--text-muted); font-size:0.85rem;">Total Contacts</span><span class="stat-val">${totalContacts}</span></div>
      <div class="stat-card"><span style="color:var(--text-muted); font-size:0.85rem;">Total Conversations</span><span class="stat-val">${totalConvs}</span></div>
      <div class="stat-card"><span style="color:var(--text-muted); font-size:0.85rem;">Total Messages</span><span class="stat-val">${totalMsgs}</span></div>
      <div class="stat-card"><span style="color:var(--text-muted); font-size:0.85rem;">Unread Messages</span><span class="stat-val">${unreadTotal}</span></div>
      <div class="stat-card"><span style="color:var(--text-muted); font-size:0.85rem;">Online Contacts</span><span class="stat-val">${onlineCount}</span></div>
    </div>

    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:1rem;">
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.75rem;">
          <h3 style="margin:0;">Recent Conversations</h3>
          <input type="search" id="dash-search" class="control" placeholder="Search..." style="max-width:170px; min-height:36px; padding:0.3rem 0.6rem;">
        </div>
        <div id="dash-recent-list" style="display:flex; flex-direction:column; gap:0.5rem;"></div>
      </div>

      <div class="card">
        <h3 style="margin:0 0 0.75rem;">Recent Activity</h3>
        ${state.notifications.slice(0, 5).map((n) => `<div style="padding:0.5rem 0; border-bottom:1px solid var(--border); font-size:0.88rem;">${esc(n.text)} <span style="color:var(--text-muted); font-size:0.75rem;">(${esc(n.time)})</span></div>`).join('') || '<p style="color:var(--text-muted);">No recent activity yet.</p>'}
      </div>
    </div>
  `;

  const drawRecent = (q = '') => {
    const listEl = $('#dash-recent-list');
    const filtered = recentChats.filter((c) => getChatDisplay(c).title.toLowerCase().includes(q.toLowerCase()));
    listEl.innerHTML = filtered.length ? filtered.map((c) => {
      const info = getChatDisplay(c);
      const msgs = state.messagesByChat[c.id] || [];
      const last = msgs[msgs.length - 1];
      return `<button type="button" class="conv-item" data-open-chat="${c.id}">
        <div class="avatar">${esc(info.title[0]?.toUpperCase() || 'C')}<span class="status-dot ${info.isOnline ? 'online' : ''}"></span></div>
        <div style="min-width:0; flex:1;">
          <div style="font-weight:600;">${esc(info.title)}</div>
          <div style="font-size:0.82rem; color:var(--text-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(last?.content || 'No messages yet')}</div>
        </div>
      </button>`;
    }).join('') : '<div style="padding:1rem; color:var(--text-muted);"><p>No conversations yet. Start chatting with someone!</p><button type="button" class="btn btn-secondary btn-sm" id="dash-empty-find">Find Contacts</button></div>';

    $$('[data-open-chat]').forEach((b) => b.addEventListener('click', () => {
      state.activeChatId = Number(b.dataset.openChat);
      navigate('messages');
    }));
    $('#dash-empty-find')?.addEventListener('click', () => navigate('contacts'));
  };

  drawRecent();
  $('#dash-search').addEventListener('input', (e) => drawRecent(e.target.value));
  $('#dash-quickstart').addEventListener('click', () => navigate('contacts'));
}

function renderMessagesView(body) {
  if (!state.activeChatId && state.chats.length) {
    const firstActive = state.chats.find((c) => !state.archivedChats.has(c.id));
    if (firstActive) state.activeChatId = firstActive.id;
  }
  body.innerHTML = `
    <div class="chat-layout ${state.rightPanelOpen ? '' : 'right-collapsed'}" id="chat-layout">
      <div class="chat-panel">
        <div class="panel-header">
          <strong>Conversations</strong>
          <button type="button" class="btn btn-secondary btn-sm" id="msg-new-btn">+</button>
        </div>
        <div style="padding:0.5rem;">
          <input type="search" id="conv-search" class="control" placeholder="Search chats..." style="min-height:38px;">
        </div>
        <div class="conv-list" id="conv-list"></div>
      </div>

      <div class="chat-panel" style="position:relative;" id="chat-center"></div>

      <div class="chat-panel chat-right ${state.rightPanelOpen ? '' : 'hidden'}" id="chat-right"></div>
    </div>
  `;
  $('#msg-new-btn').addEventListener('click', () => navigate('contacts'));
  $('#conv-search').addEventListener('input', () => renderConvList($('#conv-search').value));
  renderMessagesPanel();
}

function renderConvList(filter = '') {
  const list = $('#conv-list');
  if (!list) return;
  const q = filter.toLowerCase();
  const visible = state.chats
    .filter((c) => !state.archivedChats.has(c.id))
    .filter((c) => getChatDisplay(c).title.toLowerCase().includes(q))
    .sort((a, b) => (state.pinnedChats.has(b.id) ? 1 : 0) - (state.pinnedChats.has(a.id) ? 1 : 0));

  list.innerHTML = visible.length ? visible.map((c) => {
    const info = getChatDisplay(c);
    const msgs = state.messagesByChat[c.id] || [];
    const last = msgs[msgs.length - 1];
    const unread = state.unreadByChat[c.id] || 0;
    const pinned = state.pinnedChats.has(c.id);
    return `<button type="button" class="conv-item ${Number(state.activeChatId) === c.id ? 'active' : ''}" data-cid="${c.id}">
      <div class="avatar">${esc(info.title[0]?.toUpperCase() || 'C')}<span class="status-dot ${info.isOnline ? 'online' : ''}"></span></div>
      <div style="min-width:0; flex:1;">
        <div style="display:flex; justify-content:space-between; font-weight:600; font-size:0.9rem;">
          <span>${pinned ? '📌 ' : ''}${esc(info.title)}</span>
          ${unread ? `<span class="nav-badge">${unread}</span>` : ''}
        </div>
        <div style="font-size:0.8rem; color:var(--text-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(last?.content || 'Start chatting...')}</div>
      </div>
    </button>`;
  }).join('') : '<p style="padding:1rem; color:var(--text-muted); font-size:0.88rem;">No conversations found.</p>';

  $$('[data-cid]').forEach((b) => b.addEventListener('click', async () => {
    state.activeChatId = Number(b.dataset.cid);
    state.unreadByChat[state.activeChatId] = 0;
    state.replyTo = null;
    state.editingMsg = null;
    state.msgSearch = '';
    updateBadges();
    state.socket?.emit('join-chat', state.activeChatId);
    try {
      state.messagesByChat[state.activeChatId] = await api(`/messages/chat/${state.activeChatId}`);
      state.socket?.emit('mark-read', { chatId: state.activeChatId });
    } catch (err) { toast(err.message); }
    renderMessagesPanel();
  }));
}

function formatDateSep(dateVal) {
  if (!dateVal) return 'Today';
  const d = new Date(dateVal);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return 'Today';
  const yest = new Date(today);
  yest.setDate(today.getDate() - 1);
  if (d.toDateString() === yest.toDateString()) return 'Yesterday';
  return d.toLocaleDateString();
}

function renderMessagesPanel() {
  renderConvList($('#conv-search')?.value || '');
  const center = $('#chat-center');
  const right = $('#chat-right');
  if (!center) return;

  const chat = state.chats.find((c) => c.id === Number(state.activeChatId));
  if (!chat) {
    center.innerHTML = `<div style="margin:auto; text-align:center; padding:2.5rem; max-width:380px; color:var(--text-muted);">
      <div style="font-size:3rem; margin-bottom:0.75rem;">💬</div>
      <h3 style="margin:0 0 0.5rem; color:var(--text);">Select a conversation</h3>
      <p style="margin:0 0 1.25rem; font-size:0.9rem;">Choose a contact on the left or start a new conversation to chat in real time.</p>
      <button type="button" class="btn btn-primary btn-sm" id="empty-new-chat">Find Contacts</button>
    </div>`;
    $('#empty-new-chat')?.addEventListener('click', () => navigate('contacts'));
    if (right) right.innerHTML = '';
    return;
  }

  const info = getChatDisplay(chat);
  const allChatMsgs = state.messagesByChat[chat.id] || [];
  const q = (state.msgSearch || '').toLowerCase();
  const msgs = q ? allChatMsgs.filter((m) => (m.content || '').toLowerCase().includes(q)) : allChatMsgs;
  let lastDate = '';

  center.innerHTML = `
    <div class="panel-header">
      <div style="display:flex; align-items:center; gap:0.65rem;">
        <div class="avatar" style="width:38px; height:38px;">${esc(info.title[0]?.toUpperCase() || 'C')}<span class="status-dot ${info.isOnline ? 'online' : ''}"></span></div>
        <div>
          <div style="font-weight:700;">${esc(info.title)}</div>
          <div style="font-size:0.76rem; color:var(--text-muted);" id="typing-indicator">${state.typingUsers[chat.id] ? `${esc(state.typingUsers[chat.id])} is typing...` : (chat.isGroup ? `${chat.participants.length} members` : (info.isOnline ? 'Online' : 'Offline'))}</div>
        </div>
      </div>
      <div style="display:flex; gap:0.4rem; align-items:center;">
        <input type="search" id="chat-msg-search" class="control" placeholder="Search messages..." value="${esc(state.msgSearch)}" style="max-width:160px; min-height:34px; padding:0.25rem 0.6rem; font-size:0.82rem;">
        <button type="button" class="btn btn-secondary btn-sm" id="btn-pin-chat">${state.pinnedChats.has(chat.id) ? 'Unpin' : '📌'}</button>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-toggle-right">${state.rightPanelOpen ? 'Hide Info' : 'Info'}</button>
      </div>
    </div>

    <div class="messages-stream" id="messages-stream">
      ${msgs.map((m) => {
        const dStr = formatDateSep(m.createdAt);
        const sep = dStr !== lastDate ? `<div class="date-sep">${esc(dStr)}</div>` : '';
        lastDate = dStr;
        const isMe = Number(m.sender?.id) === Number(state.user?.id);
        const tStr = m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
        const quoteHtml = m.replyPreview ? `<div class="reply-quote">${esc(m.replyPreview)}</div>` : '';
        let attachHtml = '';
        if (m.attachmentData && m.attachmentType?.startsWith('image/')) {
          attachHtml = `<div style="margin-bottom:0.4rem;"><img src="${m.attachmentData}" alt="${esc(m.attachmentName || 'image')}" style="max-width:220px; border-radius:0.5rem; display:block;"></div>`;
        } else if (m.attachmentName) {
          attachHtml = `<div style="margin-bottom:0.35rem; font-size:0.82rem; padding:0.35rem 0.55rem; background:rgba(0,0,0,0.2); border-radius:0.45rem;">📄 ${m.attachmentData ? `<a href="${m.attachmentData}" download="${esc(m.attachmentName)}" style="color:inherit;">${esc(m.attachmentName)}</a>` : esc(m.attachmentName)}</div>`;
        }
        let reactHtml = '';
        try {
          const rMap = JSON.parse(m.reactions || '{}');
          const entries = Object.entries(rMap).filter(([, arr]) => Array.isArray(arr) && arr.length > 0);
          if (entries.length) {
            reactHtml = `<div style="display:flex; gap:0.25rem; margin-top:0.2rem;">${entries.map(([em, arr]) => `<span style="font-size:0.75rem; background:var(--surface-hover); border:1px solid var(--border); padding:0.05rem 0.4rem; border-radius:999px;">${em} ${arr.length}</span>`).join('')}</div>`;
          }
        } catch {}
        return `${sep}<div class="bubble-row ${isMe ? 'me' : 'them'}">
          <div class="bubble">${!isMe && chat.isGroup ? `<div style="font-size:0.75rem; font-weight:700; color:var(--electric); margin-bottom:0.2rem;">${esc(m.sender?.username || 'Member')}</div>` : ''}${quoteHtml}${attachHtml}${esc(m.content)}</div>
          ${reactHtml}
          <div class="bubble-meta">
            <span>${esc(tStr)}</span>
            ${m.isEdited ? '<span>(edited)</span>' : ''}
            ${m.isPinned ? '<span>📌</span>' : ''}
            ${isMe ? `<span class="read-tick ${m.isRead ? 'read' : ''}">${m.isRead ? '✓✓' : '✓'}</span>` : ''}
            <span>${m.isStarred ? '⭐' : ''}</span>
          </div>
          <div class="bubble-actions">
            <button type="button" class="bubble-act-btn" data-react-msg="${m.id}" data-react-emoji="👍">👍</button>
            <button type="button" class="bubble-act-btn" data-react-msg="${m.id}" data-react-emoji="❤️">❤️</button>
            <button type="button" class="bubble-act-btn" data-reply-msg="${m.id}">Reply</button>
            <button type="button" class="bubble-act-btn" data-copy-msg="${m.id}">Copy</button>
            <button type="button" class="bubble-act-btn" data-star-msg="${m.id}">${m.isStarred ? 'Unstar' : 'Star'}</button>
            <button type="button" class="bubble-act-btn" data-pin-msg="${m.id}">${m.isPinned ? 'Unpin' : 'Pin'}</button>
            ${isMe ? `<button type="button" class="bubble-act-btn" data-edit-msg="${m.id}">Edit</button><button type="button" class="bubble-act-btn" data-del-msg="${m.id}">Delete</button>` : ''}
          </div>
        </div>`;
      }).join('') || '<p style="margin:auto; color:var(--text-muted);">No messages yet. Say hello!</p>'}
    </div>

    <div class="emoji-pop hidden" id="emoji-pop">
      ${['👍', '❤️', '🚀', '🎉', '😊', '🔥', '👏', '😂'].map((em) => `<button type="button" class="btn btn-ghost btn-sm" data-emoji="${em}">${em}</button>`).join('')}
    </div>

    <div class="composer-wrap">
      ${state.replyTo ? `<div class="composer-banner"><span>Replying to: <strong>${esc(state.replyTo.preview)}</strong></span><button type="button" class="btn-ghost btn-sm" id="cancel-reply">✕</button></div>` : ''}
      ${state.editingMsg ? `<div class="composer-banner"><span>Editing message</span><button type="button" class="btn-ghost btn-sm" id="cancel-edit">✕</button></div>` : ''}
      ${state.pendingAttachment ? `<div class="composer-banner"><span>📎 ${esc(state.pendingAttachment.name)}</span><button type="button" class="btn-ghost btn-sm" id="cancel-attach">✕</button></div>` : ''}
      <form class="composer" id="composer-form">
        <button type="button" class="btn btn-secondary btn-sm" id="emoji-btn" title="Emoji">😊</button>
        <label class="btn btn-secondary btn-sm" title="Attach image or document" style="margin:0;">📎<input type="file" id="attach-input" class="hidden" accept="image/*,.pdf,.doc,.docx,.txt"></label>
        <textarea id="msg-input" rows="1" placeholder="Type a message...">${esc(state.editingMsg ? state.editingMsg.content : '')}</textarea>
        <button type="submit" class="btn btn-primary btn-sm">${state.editingMsg ? 'Save' : 'Send'}</button>
      </form>
    </div>
  `;

  const stream = $('#messages-stream');
  if (stream && !q) stream.scrollTop = stream.scrollHeight;

  if (right) {
    const sharedFiles = allChatMsgs.filter((m) => m.attachmentName);
    right.innerHTML = `
      <div class="panel-header"><strong>Conversation Info</strong></div>
      <div style="padding:1rem; display:flex; flex-direction:column; gap:1rem; overflow-y:auto;">
        <div style="text-align:center;">
          <div class="avatar" style="width:64px; height:64px; font-size:1.5rem; margin:0 auto 0.5rem;">${esc(info.title[0]?.toUpperCase() || 'C')}</div>
          <h3 style="margin:0;">${esc(info.title)}</h3>
          <p style="margin:0.25rem 0; font-size:0.85rem; color:var(--text-muted);">${esc(info.otherUser?.email || `${chat.participants.length} participants`)}</p>
        </div>
        <div>
          <strong style="font-size:0.85rem;">Participants</strong>
          ${(chat.participants || []).map((p) => `<div style="font-size:0.85rem; padding:0.3rem 0; color:var(--text-muted);">• ${esc(p.user?.username || 'User')}</div>`).join('')}
        </div>
        <div>
          <strong style="font-size:0.85rem;">Shared Files (${sharedFiles.length})</strong>
          ${sharedFiles.map((f) => `<div style="font-size:0.82rem; padding:0.25rem 0; color:var(--text-muted);">📄 ${esc(f.attachmentName)}</div>`).join('') || '<div style="font-size:0.82rem; color:var(--text-muted);">No shared files yet.</div>'}
        </div>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-archive-chat">🗄️ Archive Chat</button>
      </div>
    `;
    $('#btn-archive-chat')?.addEventListener('click', () => {
      state.archivedChats.add(chat.id);
      localStorage.setItem('pulse_archived', JSON.stringify([...state.archivedChats]));
      state.activeChatId = null;
      toast('Conversation archived');
      renderMessagesView($('#workspace-body'));
    });
  }

  $('#chat-msg-search')?.addEventListener('input', (e) => {
    state.msgSearch = e.target.value;
    renderMessagesPanel();
    $('#chat-msg-search')?.focus();
  });

  $('#btn-toggle-right')?.addEventListener('click', () => {
    state.rightPanelOpen = !state.rightPanelOpen;
    renderMessagesView($('#workspace-body'));
  });

  $('#btn-pin-chat')?.addEventListener('click', () => {
    if (state.pinnedChats.has(chat.id)) state.pinnedChats.delete(chat.id);
    else state.pinnedChats.add(chat.id);
    localStorage.setItem('pulse_pinned', JSON.stringify([...state.pinnedChats]));
    renderMessagesPanel();
  });

  $('#emoji-btn')?.addEventListener('click', () => $('#emoji-pop').classList.toggle('hidden'));
  $$('[data-emoji]').forEach((b) => b.addEventListener('click', () => {
    $('#msg-input').value += b.dataset.emoji;
    $('#emoji-pop').classList.add('hidden');
    $('#msg-input').focus();
  }));

  $('#attach-input')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast('File must be under 2 MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      state.pendingAttachment = { name: file.name, type: file.type, data: reader.result };
      renderMessagesPanel();
    };
    reader.readAsDataURL(file);
  });

  $('#cancel-reply')?.addEventListener('click', () => { state.replyTo = null; renderMessagesPanel(); });
  $('#cancel-edit')?.addEventListener('click', () => { state.editingMsg = null; renderMessagesPanel(); });
  $('#cancel-attach')?.addEventListener('click', () => { state.pendingAttachment = null; renderMessagesPanel(); });

  $$('[data-reply-msg]').forEach((btn) => btn.addEventListener('click', () => {
    const m = allChatMsgs.find((x) => x.id === Number(btn.dataset.replyMsg));
    if (m) {
      state.replyTo = { id: m.id, preview: `${m.sender?.username || 'User'}: ${m.content.slice(0, 60)}` };
      state.editingMsg = null;
      renderMessagesPanel();
      $('#msg-input')?.focus();
    }
  }));

  $$('[data-copy-msg]').forEach((btn) => btn.addEventListener('click', async () => {
    const m = allChatMsgs.find((x) => x.id === Number(btn.dataset.copyMsg));
    if (m) {
      await navigator.clipboard?.writeText(m.content);
      toast('Copied to clipboard');
    }
  }));

  $$('[data-edit-msg]').forEach((btn) => btn.addEventListener('click', () => {
    const m = allChatMsgs.find((x) => x.id === Number(btn.dataset.editMsg));
    if (m) {
      state.editingMsg = { id: m.id, content: m.content };
      state.replyTo = null;
      renderMessagesPanel();
      $('#msg-input')?.focus();
    }
  }));

  $$('[data-del-msg]').forEach((btn) => btn.addEventListener('click', async () => {
    const id = Number(btn.dataset.delMsg);
    try {
      if (state.socket?.connected) state.socket.emit('delete-message', { messageId: id });
      else {
        await api(`/messages/${id}`, 'DELETE');
        state.messagesByChat[chat.id] = allChatMsgs.filter((x) => x.id !== id);
        renderMessagesPanel();
      }
      toast('Message deleted');
    } catch (err) { toast(err.message); }
  }));

  $$('[data-star-msg]').forEach((btn) => btn.addEventListener('click', async () => {
    try {
      const updated = await api(`/messages/${btn.dataset.starMsg}/star`, 'PATCH');
      const m = allChatMsgs.find((x) => x.id === Number(btn.dataset.starMsg));
      if (m && updated) m.isStarred = updated.isStarred;
      renderMessagesPanel();
    } catch (err) { toast(err.message); }
  }));

  $$('[data-pin-msg]').forEach((btn) => btn.addEventListener('click', async () => {
    try {
      const updated = await api(`/messages/${btn.dataset.pinMsg}/pin`, 'PATCH');
      const m = allChatMsgs.find((x) => x.id === Number(btn.dataset.pinMsg));
      if (m && updated) m.isPinned = updated.isPinned;
      renderMessagesPanel();
    } catch (err) { toast(err.message); }
  }));

  $$('[data-react-msg]').forEach((btn) => btn.addEventListener('click', async () => {
    try {
      const updated = await api(`/messages/${btn.dataset.reactMsg}/react`, 'PATCH', { emoji: btn.dataset.reactEmoji });
      const m = allChatMsgs.find((x) => x.id === Number(btn.dataset.reactMsg));
      if (m && updated) m.reactions = updated.reactions;
      renderMessagesPanel();
    } catch (err) { toast(err.message); }
  }));

  const msgInput = $('#msg-input');
  let typingTimer;
  msgInput?.addEventListener('input', () => {
    state.socket?.emit('typing', { chatId: chat.id, username: state.user?.username });
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => state.socket?.emit('stop-typing', { chatId: chat.id }), 1200);
  });

  msgInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      $('#composer-form')?.requestSubmit();
    }
  });

  $('#composer-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const content = $('#msg-input').value.trim();
    if (!content && !state.pendingAttachment) {
      toast('Message cannot be empty');
      return;
    }

    if (state.editingMsg) {
      const editId = state.editingMsg.id;
      state.editingMsg = null;
      try {
        if (state.socket?.connected) state.socket.emit('edit-message', { messageId: editId, content });
        else {
          const upd = await api(`/messages/${editId}`, 'PATCH', { content });
          const idx = allChatMsgs.findIndex((x) => x.id === editId);
          if (idx !== -1) allChatMsgs[idx] = upd;
          renderMessagesPanel();
        }
      } catch (err) { toast(err.message); }
      return;
    }

    const payload = {
      chatId: chat.id,
      content: content || (state.pendingAttachment ? `Sent ${state.pendingAttachment.name}` : ''),
      replyToId: state.replyTo?.id,
      replyPreview: state.replyTo?.preview,
      attachmentName: state.pendingAttachment?.name,
      attachmentType: state.pendingAttachment?.type,
      attachmentData: state.pendingAttachment?.data,
    };
    state.replyTo = null;
    state.pendingAttachment = null;
    $('#msg-input').value = '';
    state.socket?.emit('stop-typing', { chatId: chat.id });

    if (state.socket?.connected) {
      state.socket.emit('send-message', payload);
    } else {
      try {
        const msg = await api('/messages', 'POST', payload);
        state.messagesByChat[chat.id] = state.messagesByChat[chat.id] || [];
        state.messagesByChat[chat.id].push(msg);
        state.allMessages.push(msg);
        renderMessagesPanel();
      } catch (err) { toast(err.message); }
    }
  });
}

function renderContacts(body) {
  const others = state.users.filter((u) => u.id !== state.user?.id);
  body.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; flex-wrap:wrap; gap:0.75rem;">
      <input type="search" id="contact-search" class="control" placeholder="Search registered users..." style="max-width:320px;">
      <span style="color:var(--text-muted); font-size:0.9rem;">${others.length} contacts</span>
    </div>
    <div class="grid-cards" id="contacts-grid"></div>
  `;
  const draw = (q = '') => {
    const filtered = others.filter((u) => u.username.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
    $('#contacts-grid').innerHTML = filtered.length ? filtered.map((u) => {
      const on = state.onlineUserIds.has(u.id);
      return `<div class="card" style="display:flex; flex-direction:column; gap:0.75rem;">
        <div style="display:flex; align-items:center; gap:0.75rem;">
          <div class="avatar">${esc(u.username[0]?.toUpperCase() || 'U')}<span class="status-dot ${on ? 'online' : ''}"></span></div>
          <div><strong>${esc(u.username)}</strong><div style="font-size:0.8rem; color:var(--text-muted);">${esc(u.email)}</div></div>
        </div>
        <div style="font-size:0.85rem; color:var(--text-muted);">${esc(u.bio || 'Available on PulseChat')}</div>
        <button type="button" class="btn btn-primary btn-sm" data-start-dm="${u.id}" data-start-name="${esc(u.username)}">Message</button>
      </div>`;
    }).join('') : '<p style="color:var(--text-muted);">No matching contacts.</p>';

    $$('[data-start-dm]').forEach((btn) => btn.addEventListener('click', async () => {
      const targetId = Number(btn.dataset.startDm);
      const existing = state.chats.find((c) => !c.isGroup && c.participants.some((p) => p.user?.id === targetId));
      if (existing) {
        state.activeChatId = existing.id;
        navigate('messages');
        return;
      }
      try {
        const created = await api('/chat', 'POST', { name: btn.dataset.startName, user1Id: state.user.id, user2Id: targetId });
        state.chats = await api('/chat');
        state.activeChatId = created.id;
        state.socket?.emit('join-chat', created.id);
        navigate('messages');
      } catch (err) { toast(err.message); }
    }));
  };
  draw();
  $('#contact-search').addEventListener('input', (e) => draw(e.target.value.toLowerCase()));
}

function renderGroups(body) {
  const groups = state.chats.filter((c) => c.isGroup);
  const others = state.users.filter((u) => u.id !== state.user?.id);
  body.innerHTML = `
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:1.25rem;">
      <div class="card">
        <h3 style="margin-top:0;">Create New Group</h3>
        <form id="group-form">
          <div class="field">
            <label for="grp-name">Group Name</label>
            <input type="text" id="grp-name" class="control" required placeholder="e.g., Product Launch Team">
          </div>
          <div class="field">
            <label>Select Members</label>
            <div style="max-height:180px; overflow-y:auto; display:flex; flex-direction:column; gap:0.4rem; padding:0.5rem; border:1px solid var(--border); border-radius:0.6rem;">
              ${others.map((u) => `<label style="display:flex; align-items:center; gap:0.5rem; cursor:pointer;"><input type="checkbox" name="grp-member" value="${u.id}"> ${esc(u.username)} (${esc(u.email)})</label>`).join('') || '<span style="color:var(--text-muted);">Register another user first to add members.</span>'}
            </div>
          </div>
          <button type="submit" class="btn btn-primary">Create Group</button>
        </form>
      </div>
      <div class="card">
        <h3 style="margin-top:0;">Your Groups (${groups.length})</h3>
        <div style="display:flex; flex-direction:column; gap:0.65rem;">
          ${groups.map((g) => `<div style="display:flex; justify-content:space-between; align-items:center; padding:0.7rem; border:1px solid var(--border); border-radius:0.7rem;">
            <div><strong>${esc(g.name)}</strong><div style="font-size:0.8rem; color:var(--text-muted);">${g.participants.length} members</div></div>
            <button type="button" class="btn btn-secondary btn-sm" data-open-grp="${g.id}">Open</button>
          </div>`).join('') || '<p style="color:var(--text-muted);">No groups created yet.</p>'}
        </div>
      </div>
    </div>
  `;
  $('#group-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const ids = $$('input[name="grp-member"]:checked').map((c) => Number(c.value));
    if (ids.length < 1) return toast('Select at least 1 other member');
    try {
      const created = await api('/chat', 'POST', { name: $('#grp-name').value.trim(), participantIds: ids, isGroup: true });
      state.chats = await api('/chat');
      state.activeChatId = created.id;
      state.socket?.emit('join-chat', created.id);
      toast('Group created!');
      navigate('messages');
    } catch (err) { toast(err.message); }
  });
  $$('[data-open-grp]').forEach((b) => b.addEventListener('click', () => {
    state.activeChatId = Number(b.dataset.openGrp);
    navigate('messages');
  }));
}

function renderNotifications(body) {
  body.innerHTML = `
    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
        <h3 style="margin:0;">Notification Center</h3>
        <button type="button" class="btn btn-secondary btn-sm" id="mark-all-read">Mark all as read</button>
      </div>
      ${state.notifications.length ? state.notifications.map((n) => `<div style="padding:0.75rem; border-bottom:1px solid var(--border); display:flex; justify-content:space-between; align-items:center; opacity:${n.read ? 0.6 : 1};">
        <span>${n.read ? '' : '🔵 '}${esc(n.text)}</span>
        <span style="font-size:0.78rem; color:var(--text-muted);">${esc(n.time)}</span>
      </div>`).join('') : '<p style="color:var(--text-muted);">You are all caught up!</p>'}
    </div>
  `;
  $('#mark-all-read').addEventListener('click', () => {
    state.notifications.forEach((n) => (n.read = true));
    localStorage.setItem('pulse_notifs', JSON.stringify(state.notifications));
    updateBadges();
    renderNotifications(body);
  });
}

function renderStarred(body) {
  const starred = state.allMessages.filter((m) => m.isStarred);
  body.innerHTML = `
    <div class="card">
      <h3 style="margin-top:0;">Starred Messages (${starred.length})</h3>
      ${starred.length ? starred.map((m) => `<div style="padding:0.75rem; border-bottom:1px solid var(--border); display:flex; justify-content:space-between; align-items:center;">
        <div><strong>${esc(m.sender?.username || 'User')}:</strong> ${esc(m.content)}</div>
        <button type="button" class="btn btn-secondary btn-sm" data-jump-chat="${m.chat?.id}">Open Chat</button>
      </div>`).join('') : '<p style="color:var(--text-muted);">No starred messages yet. Click ☆ on any message in a chat to star it.</p>'}
    </div>
  `;
  $$('[data-jump-chat]').forEach((b) => b.addEventListener('click', () => {
    state.activeChatId = Number(b.dataset.jumpChat);
    navigate('messages');
  }));
}

function renderArchived(body) {
  const archived = state.chats.filter((c) => state.archivedChats.has(c.id));
  body.innerHTML = `
    <div class="card">
      <h3 style="margin-top:0;">Archived Chats (${archived.length})</h3>
      ${archived.length ? archived.map((c) => `<div style="padding:0.75rem; border-bottom:1px solid var(--border); display:flex; justify-content:space-between; align-items:center;">
        <strong>${esc(getChatDisplay(c).title)}</strong>
        <button type="button" class="btn btn-secondary btn-sm" data-unarchive="${c.id}">Unarchive</button>
      </div>`).join('') : '<p style="color:var(--text-muted);">No archived conversations.</p>'}
    </div>
  `;
  $$('[data-unarchive]').forEach((b) => b.addEventListener('click', () => {
    state.archivedChats.delete(Number(b.dataset.unarchive));
    localStorage.setItem('pulse_archived', JSON.stringify([...state.archivedChats]));
    toast('Chat restored');
    renderArchived(body);
  }));
}

function renderProfile(body) {
  body.innerHTML = `
    <div class="card" style="max-width:560px;">
      <h3 style="margin-top:0;">Your Profile</h3>
      <form id="profile-form">
        <div class="field"><label for="prof-name">Username / Full Name</label><input type="text" id="prof-name" class="control" value="${esc(state.user?.username)}" required></div>
        <div class="field"><label for="prof-email">Email</label><input type="email" id="prof-email" class="control" value="${esc(state.user?.email)}" disabled></div>
        <div class="field"><label for="prof-avatar">Avatar Initials / Emoji</label><input type="text" id="prof-avatar" class="control" maxlength="4" value="${esc(state.user?.avatar || '')}" placeholder="e.g., SR or 🚀"></div>
        <div class="field"><label for="prof-bio">About / Bio</label><textarea id="prof-bio" class="control" rows="3" placeholder="Tell teammates about yourself...">${esc(state.user?.bio || '')}</textarea></div>
        <button type="submit" class="btn btn-primary">Save Changes</button>
      </form>
    </div>
  `;
  $('#profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const updated = await api('/users/me', 'PATCH', {
        username: $('#prof-name').value.trim(),
        avatar: $('#prof-avatar').value.trim(),
        bio: $('#prof-bio').value.trim(),
      });
      state.user = updated;
      $('#topbar-username').textContent = updated.username;
      toast('Profile updated!');
    } catch (err) { toast(err.message); }
  });
}

function renderSettings(body) {
  body.innerHTML = `
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:1.25rem;">
      <div class="card">
        <h3 style="margin-top:0;">Appearance &amp; Preferences</h3>
        <div style="display:flex; justify-content:space-between; align-items:center; padding:0.75rem 0; border-bottom:1px solid var(--border);">
          <span>Color Theme</span>
          <button type="button" class="btn btn-secondary btn-sm" id="set-theme-btn">${state.theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}</button>
        </div>
        <div style="padding:0.75rem 0; color:var(--text-muted); font-size:0.88rem;">
          <strong>Active Session:</strong> JWT Bearer authenticated as ${esc(state.user?.email)}.
        </div>
      </div>

      <div class="card">
        <h3 style="margin-top:0;">Change Password</h3>
        <form id="change-pw-form">
          <div class="field"><label for="cp-cur">Current Password</label><input type="password" id="cp-cur" class="control" required></div>
          <div class="field"><label for="cp-new">New Password</label><input type="password" id="cp-new" class="control" minlength="6" required></div>
          <button type="submit" class="btn btn-primary">Update Password</button>
        </form>
      </div>
    </div>
  `;
  $('#set-theme-btn').addEventListener('click', () => {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    renderSettings(body);
  });
  $('#change-pw-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await api('/auth/change-password', 'POST', {
        currentPassword: $('#cp-cur').value,
        newPassword: $('#cp-new').value,
      });
      toast(res.message || 'Password updated');
      e.target.reset();
    } catch (err) { toast(err.message); }
  });
}

function renderSupport(body) {
  body.innerHTML = `
    <div class="card" style="max-width:700px;">
      <h3 style="margin-top:0;">Help &amp; Support</h3>
      <p style="color:var(--text-muted);">Need help with PulseChat or want to inspect the REST endpoints?</p>
      <ul style="line-height:1.8;">
        <li><strong>Real-Time Messaging:</strong> Open two browser windows with different accounts to see instant Socket.IO delivery and typing indicators.</li>
        <li><strong>Groups:</strong> Use the Groups tab to create multi-member rooms.</li>
        <li><strong>API Documentation:</strong> <a href="/api" target="_blank" rel="noopener" style="color:var(--electric);">Open Swagger UI (/api) ↗</a></li>
      </ul>
    </div>
  `;
}

// ==================== EVENT WIRING ====================
applyTheme(state.theme);

$$('[data-action="go-auth"]').forEach((b) => b.addEventListener('click', () => {
  showView('view-auth');
  switchAuthTab('signin');
}));
$('#back-to-landing').addEventListener('click', () => showView('view-landing'));
$('#theme-toggle-landing').addEventListener('click', () => applyTheme(state.theme === 'dark' ? 'light' : 'dark'));
$('#theme-toggle-app').addEventListener('click', () => applyTheme(state.theme === 'dark' ? 'light' : 'dark'));
$('#mobile-menu-btn').addEventListener('click', () => $('#sidebar').classList.toggle('open'));

$$('.auth-tab').forEach((b) => b.addEventListener('click', () => switchAuthTab(b.dataset.authTab)));
$$('[data-switch-auth]').forEach((b) => b.addEventListener('click', () => switchAuthTab(b.dataset.switchAuth)));
$$('[data-toggle-pw]').forEach((b) => b.addEventListener('click', () => {
  const inp = $(`#${b.dataset.togglePw}`);
  const isPw = inp.type === 'password';
  inp.type = isPw ? 'text' : 'password';
  b.textContent = isPw ? 'Hide' : 'Show';
}));

$('#form-signin').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const res = await api('/auth/login', 'POST', {
      email: $('#si-email').value.trim(),
      password: $('#si-password').value,
    });
    state.token = res.access_token;
    if ($('#si-remember').checked) localStorage.setItem('pulse_token', state.token);
    else sessionStorage.setItem('pulse_token', state.token);
    await enterApp();
  } catch (err) { $('#auth-feedback').textContent = err.message; }
});

$('#form-register').addEventListener('submit', async (e) => {
  e.preventDefault();
  const pw = $('#reg-password').value;
  if (pw !== $('#reg-confirm').value) {
    $('#auth-feedback').textContent = 'Passwords do not match.';
    return;
  }
  try {
    await api('/users', 'POST', {
      username: $('#reg-username').value.trim(),
      email: $('#reg-email').value.trim(),
      password: pw,
    });
    toast('Account created! Please sign in.');
    $('#si-email').value = $('#reg-email').value.trim();
    switchAuthTab('signin');
    $('#auth-feedback').textContent = 'Account created! Sign in with your new credentials.';
  } catch (err) { $('#auth-feedback').textContent = err.message; }
});

$('#form-forgot').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const res = await api('/auth/forgot-password', 'POST', { email: $('#fp-email').value.trim() });
    $('#auth-feedback').textContent = res.message;
    $('#fp-token').value = res.resetToken;
    $('#fp-reset-box').classList.remove('hidden');
  } catch (err) { $('#auth-feedback').textContent = err.message; }
});

$('#fp-confirm-reset').addEventListener('click', async () => {
  try {
    const res = await api('/auth/reset-password', 'POST', {
      token: $('#fp-token').value.trim(),
      newPassword: $('#fp-new-pw').value,
    });
    toast(res.message);
    $('#fp-reset-box').classList.add('hidden');
    switchAuthTab('signin');
    $('#auth-feedback').textContent = res.message;
  } catch (err) { $('#auth-feedback').textContent = err.message; }
});

$$('.nav-btn[data-nav]').forEach((b) => b.addEventListener('click', () => navigate(b.dataset.nav)));
$('#btn-logout').addEventListener('click', () => {
  state.token = '';
  state.user = null;
  state.socket?.disconnect();
  localStorage.removeItem('pulse_token');
  sessionStorage.removeItem('pulse_token');
  showView('view-landing');
  toast('Signed out');
});

if (state.token) {
  enterApp();
}
