// Data Orkeston API Client
console.log('[App] Iniciando Data Orkeston API Client...');

// State
const state = {
  baseUrl: 'http://localhost:3000',
  databases: [],
  tabs: [],
  activeTabId: null,
  history: [],
  wsConnection: null,
  wsConnected: false
};

let tabCounter = 0;

// Initialize
document.addEventListener('DOMContentLoaded', function() {
  console.log('[App] DOM ready');
  state.baseUrl = document.getElementById('baseUrl').value;
  
  setupEventListeners();
  loadDatabases();
  checkServerStatus();
});

function setupEventListeners() {
  document.getElementById('baseUrl').addEventListener('change', function(e) {
    state.baseUrl = e.target.value;
    loadDatabases();
    checkServerStatus();
  });
  
  document.getElementById('searchCollections').addEventListener('input', function(e) {
    filterCollections(e.target.value);
  });
}

// Server Status
async function checkServerStatus() {
  const statusDot = document.querySelector('.status-dot');
  const statusText = document.querySelector('.status-text');
  
  try {
    const start = Date.now();
    const res = await fetch(state.baseUrl + '/api/databases');
    const latency = Date.now() - start;
    
    if (res.ok) {
      statusDot.className = 'status-dot connected';
      statusText.textContent = 'Conectado';
      document.getElementById('latencyBadge').innerHTML = 'Latencia: <strong>' + latency + 'ms</strong>';
    } else {
      throw new Error('Server error');
    }
  } catch (e) {
    statusDot.className = 'status-dot error';
    statusText.textContent = 'Desconectado';
    document.getElementById('latencyBadge').innerHTML = 'Latencia: <strong>-</strong>';
  }
}

// Load Databases
async function loadDatabases() {
  const container = document.getElementById('collectionsTree');
  container.innerHTML = '<div class="loading">Cargando...</div>';
  
  try {
    const res = await fetch(state.baseUrl + '/api/databases');
    const data = await res.json();
    
    state.databases = data.databases || [];
    
    let totalCollections = 0;
    state.databases.forEach(db => {
      if (db.collections) totalCollections += db.collections.length;
    });
    
    document.getElementById('dbBadge').innerHTML = 'DB: <strong>' + state.databases.length + '</strong>';
    
    renderCollectionsTree();
  } catch (e) {
    console.error('[App] Error:', e);
    container.innerHTML = '<div class="loading">Error: ' + e.message + '</div>';
  }
}

function renderCollectionsTree() {
  const container = document.getElementById('collectionsTree');
  container.innerHTML = '';
  
  state.databases.forEach((db, dbIdx) => {
    const dbName = db.name || '';
    const displayName = formatDbName(db.displayName || dbName) || 'Default';
    const collections = db.collections || [];
    
    const dbGroup = document.createElement('div');
    dbGroup.className = 'db-group';
    dbGroup.dataset.idx = dbIdx;
    
    const header = document.createElement('button');
    header.className = 'db-header expanded';
    header.innerHTML = `
      <span class="arrow">▸</span>
      <span class="db-icon">▣</span>
      <span class="name">${displayName}</span>
      <span class="count" style="font-size:10px;color:#9aa0ab;font-family:'IBM Plex Mono',monospace">${collections.length}</span>
    `;
    
    header.addEventListener('click', function() {
      header.classList.toggle('expanded');
      const list = dbGroup.querySelector('.collection-list');
      list.classList.toggle('visible');
    });
    
    const list = document.createElement('div');
    list.className = 'collection-list visible';
    
    if (collections.length === 0) {
      list.innerHTML = '<div class="collection-item" style="color:#9aa0ab;cursor:default;">Sin colecciones</div>';
    } else {
      collections.forEach((col, colIdx) => {
        const colName = col.name || String(col);
        const colDisplayName = formatName(colName);
        const count = col.count !== undefined ? col.count : '?';
        
        const item = document.createElement('div');
        item.className = 'collection-item';
        item.innerHTML = `
          <span class="col-name">${colDisplayName}</span>
          <span class="count">${count}</span>
        `;
        
        item.addEventListener('click', function(e) {
          // Build URL
          const url = dbName === '' ? '/api/' + colName : '/api/db/' + dbName + '/' + colName;
          const displayText = formatDbName(dbName) ? formatDbName(dbName) + ' / ' + colDisplayName : colDisplayName;
          
          // Open in new tab
          openCollectionTab(url, displayText, 'GET');
        });
        
        list.appendChild(item);
      });
    }
    
    dbGroup.appendChild(header);
    dbGroup.appendChild(list);
    container.appendChild(dbGroup);
  });
}

function filterCollections(query) {
  query = query.toLowerCase().trim();
  const groups = document.querySelectorAll('.db-group');
  
  groups.forEach(group => {
    const items = group.querySelectorAll('.collection-item');
    let hasVisible = false;
    
    items.forEach(item => {
      const text = item.textContent.toLowerCase();
      const matches = !query || text.includes(query);
      item.style.display = matches ? 'flex' : 'none';
      if (matches) hasVisible = true;
    });
    
    group.style.display = hasVisible ? 'block' : 'none';
    
    if (query && hasVisible) {
      group.querySelector('.db-header').classList.add('expanded');
      group.querySelector('.collection-list').classList.add('visible');
    }
  });
}

// Tab Management
function openCollectionTab(url, name, method) {
  const tabId = 'tab-' + (++tabCounter);
  
  const tab = {
    id: tabId,
    name: name,
    method: method,
    url: url,
    params: [],
    headers: [{ enabled: true, key: 'Content-Type', value: 'application/json' }],
    body: '',
    response: null
  };
  
  state.tabs.push(tab);
  renderTabs();
  activateTab(tabId);
  
  // Auto-send GET request
  if (method === 'GET') {
    setTimeout(() => sendTabRequest(document.querySelector('.tab-panel.active .send-btn')), 100);
  }
}

function addNewTab() {
  const tabId = 'tab-' + (++tabCounter);
  
  const tab = {
    id: tabId,
    name: 'New Request',
    method: 'GET',
    url: '',
    params: [],
    headers: [{ enabled: true, key: 'Content-Type', value: 'application/json' }],
    body: '',
    response: null
  };
  
  state.tabs.push(tab);
  renderTabs();
  activateTab(tabId);
}

function closeTab(tabId, e) {
  if (e) e.stopPropagation();
  
  const idx = state.tabs.findIndex(t => t.id === tabId);
  if (idx === -1) return;
  
  state.tabs.splice(idx, 1);
  
  if (state.activeTabId === tabId) {
    if (state.tabs.length > 0) {
      const newIdx = Math.min(idx, state.tabs.length - 1);
      state.activeTabId = state.tabs[newIdx].id;
    } else {
      state.activeTabId = null;
    }
  }
  
  renderTabs();
  renderActiveTabContent();
}

function renderTabs() {
  const container = document.getElementById('tabsContainer');
  container.innerHTML = '';
  
  state.tabs.forEach(tab => {
    const tabEl = document.createElement('div');
    tabEl.className = 'request-tab' + (tab.id === state.activeTabId ? ' active' : '');
    tabEl.innerHTML = `
      <span class="tab-method method-${tab.method.toLowerCase()}">${tab.method}</span>
      <span class="tab-name">${tab.name}</span>
      <button class="tab-close" onclick="closeTab('${tab.id}', event)">×</button>
    `;
    tabEl.addEventListener('click', () => activateTab(tab.id));
    container.appendChild(tabEl);
  });
}

function activateTab(tabId) {
  state.activeTabId = tabId;
  renderTabs();
  renderActiveTabContent();
}

function renderActiveTabContent() {
  const contentArea = document.getElementById('tabContentArea');
  const emptyState = document.getElementById('workspaceEmpty');
  
  // Remove existing panels
  contentArea.querySelectorAll('.tab-panel').forEach(el => el.remove());
  
  if (!state.activeTabId || state.tabs.length === 0) {
    if (emptyState) emptyState.classList.remove('hidden');
    return;
  }
  
  if (emptyState) emptyState.classList.add('hidden');
  
  const tab = state.tabs.find(t => t.id === state.activeTabId);
  if (!tab) return;
  
  const template = document.getElementById('tabContentTemplate');
  const panel = template.content.cloneNode(true).querySelector('.tab-panel');
  panel.dataset.tabId = tab.id;
  panel.classList.add('active');
  
  // Set values
  panel.querySelector('.method-text').textContent = tab.method;
  panel.querySelector('.method-text').className = 'method-text method-' + tab.method.toLowerCase();
  panel.querySelector('.url-input').value = state.baseUrl + tab.url;
  
  // Set body
  panel.querySelector('.body-editor').value = tab.body;
  
  // Render params
  renderParamRows(panel.querySelector('.param-rows'), tab.params, 'param');
  
  // Render headers
  renderParamRows(panel.querySelector('.header-rows'), tab.headers, 'header');
  
  // Render response if exists
  if (tab.response) {
    renderResponse(panel, tab.response);
  }
  
  contentArea.appendChild(panel);
}

function renderParamRows(container, items, type) {
  container.innerHTML = '';
  items.forEach((item, idx) => {
    const row = document.createElement('div');
    row.className = 'param-row';
    row.innerHTML = `
      <input type="checkbox" ${item.enabled ? 'checked' : ''}>
      <input type="text" class="param-key" value="${item.key || ''}" placeholder="${type}">
      <input type="text" class="param-value" value="${item.value || ''}" placeholder="value">
      <button class="remove-btn" onclick="removeParamRow(this)">×</button>
    `;
    container.appendChild(row);
  });
}

function addParamRow(btn) {
  const panel = btn.closest('.tab-panel');
  const container = panel.querySelector('.param-rows');
  
  const row = document.createElement('div');
  row.className = 'param-row';
  row.innerHTML = `
    <input type="checkbox" checked>
    <input type="text" class="param-key" value="" placeholder="key">
    <input type="text" class="param-value" value="" placeholder="value">
    <button class="remove-btn" onclick="removeParamRow(this)">×</button>
  `;
  container.appendChild(row);
}

function addHeaderRow(btn) {
  const panel = btn.closest('.tab-panel');
  const container = panel.querySelector('.header-rows');
  
  const row = document.createElement('div');
  row.className = 'param-row';
  row.innerHTML = `
    <input type="checkbox" checked>
    <input type="text" class="param-key" value="" placeholder="header">
    <input type="text" class="param-value" value="" placeholder="value">
    <button class="remove-btn" onclick="removeParamRow(this)">×</button>
  `;
  container.appendChild(row);
}

function removeParamRow(btn) {
  btn.closest('.param-row').remove();
}

// Panel switching
function switchPanelTab(btn, panelName) {
  const panelContent = btn.closest('.tab-panel').querySelector('.panel-content');
  
  // Update tab buttons
  btn.closest('.panel-tabs').querySelectorAll('.panel-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  
  // Show correct panel
  panelContent.querySelectorAll('.panel').forEach(p => p.classList.add('hidden'));
  panelContent.querySelector('.' + panelName + '-panel').classList.remove('hidden');
}

// Method selection
function toggleMethodMenu(btn) {
  const menu = btn.closest('.method-dropdown').querySelector('.method-menu');
  menu.classList.toggle('hidden');
  
  // Close on outside click
  setTimeout(() => {
    document.addEventListener('click', function closeMenu(e) {
      if (!btn.contains(e.target)) {
        menu.classList.add('hidden');
        document.removeEventListener('click', closeMenu);
      }
    });
  }, 0);
}

function selectMethod(btn, method) {
  const dropdown = btn.closest('.method-dropdown');
  const methodText = dropdown.querySelector('.method-text');
  methodText.textContent = method;
  methodText.className = 'method-text method-' + method.toLowerCase();
  dropdown.querySelector('.method-menu').classList.add('hidden');
  
  // Update tab state
  const panel = btn.closest('.tab-panel');
  const tabId = panel.dataset.tabId;
  const tab = state.tabs.find(t => t.id === tabId);
  if (tab) {
    tab.method = method;
    renderTabs();
  }
}

// Send Request
async function sendTabRequest(btn) {
  const panel = btn.closest('.tab-panel');
  const tabId = panel.dataset.tabId;
  const tab = state.tabs.find(t => t.id === tabId);
  if (!tab) return;
  
  const method = panel.querySelector('.method-text').textContent;
  const url = panel.querySelector('.url-input').value;
  const body = panel.querySelector('.body-editor').value;
  
  // Collect params
  const params = new URLSearchParams();
  panel.querySelectorAll('.params-panel .param-row').forEach(row => {
    const checkbox = row.querySelector('input[type="checkbox"]');
    const key = row.querySelector('.param-key').value;
    const value = row.querySelector('.param-value').value;
    if (checkbox.checked && key) {
      params.append(key, value);
    }
  });
  
  // Collect headers
  const headers = {};
  panel.querySelectorAll('.headers-panel .param-row').forEach(row => {
    const checkbox = row.querySelector('input[type="checkbox"]');
    const key = row.querySelector('.param-key').value;
    const value = row.querySelector('.param-value').value;
    if (checkbox.checked && key) {
      headers[key] = value;
    }
  });
  
  // Add auth headers
  const authType = panel.querySelector('.auth-type-btn.active')?.dataset?.auth;
  if (authType === 'bearer') {
    const token = panel.querySelector('.auth-token')?.value;
    if (token) headers['Authorization'] = 'Bearer ' + token;
  } else if (authType === 'basic') {
    const username = panel.querySelector('.auth-username')?.value || '';
    const password = panel.querySelector('.auth-password')?.value || '';
    if (username || password) {
      headers['Authorization'] = 'Basic ' + btoa(username + ':' + password);
    }
  } else if (authType === 'apikey') {
    const keyName = panel.querySelector('.auth-apikey-name')?.value || 'X-API-Key';
    const keyValue = panel.querySelector('.auth-apikey-value')?.value;
    if (keyValue) headers[keyName] = keyValue;
  }
  
  const queryString = params.toString();
  const fullUrl = url + (queryString ? '?' + queryString : '');
  
  const options = { method, headers };
  if (['POST', 'PUT', 'PATCH'].includes(method) && body.trim()) {
    options.body = body;
  }
  
  const startTime = Date.now();
  
  // Show loading
  const responseBody = panel.querySelector('.response-body');
  responseBody.textContent = 'Sending request...';
  
  try {
    const res = await fetch(fullUrl, options);
    const time = Date.now() - startTime;
    const text = await res.text();
    
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
    
    const response = {
      status: res.status,
      statusText: res.statusText,
      ok: res.ok,
      time,
      size: text.length,
      body: data,
      headers: Object.fromEntries(res.headers.entries())
    };
    
    tab.response = response;
    renderResponse(panel, response);
    
    // Add to history
    addToHistory(method, url, response);
    
  } catch (e) {
    const response = {
      status: 0,
      statusText: 'Error',
      ok: false,
      time: Date.now() - startTime,
      size: 0,
      body: 'Error: ' + e.message,
      headers: {}
    };
    tab.response = response;
    renderResponse(panel, response);
  }
}

function renderResponse(panel, response) {
  const statusEl = panel.querySelector('.response-status');
  const timeEl = panel.querySelector('.response-time');
  const sizeEl = panel.querySelector('.response-size');
  const bodyEl = panel.querySelector('.response-body');
  
  statusEl.className = 'response-status ' + (response.ok ? 'success' : 'error');
  statusEl.innerHTML = '<span class="status-indicator"></span>' + response.status + ' ' + response.statusText;
  
  timeEl.innerHTML = 'Time <strong>' + response.time + 'ms</strong>';
  sizeEl.innerHTML = 'Size <strong>' + formatBytes(response.size) + '</strong>';
  
  if (typeof response.body === 'object') {
    bodyEl.innerHTML = syntaxHighlight(JSON.stringify(response.body, null, 2));
  } else {
    bodyEl.textContent = response.body;
  }
  
  // Render headers
  const headersList = panel.querySelector('.response-headers-list');
  headersList.innerHTML = '';
  Object.entries(response.headers).forEach(([key, value]) => {
    const row = document.createElement('div');
    row.className = 'response-header-row';
    row.innerHTML = `<span class="header-key">${key}</span><span class="header-value">${value}</span>`;
    headersList.appendChild(row);
  });
}

function switchResponseTab(btn, tabName) {
  const responseSection = btn.closest('.response-section');
  
  responseSection.querySelectorAll('.response-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  
  responseSection.querySelector('.response-body-panel').classList.toggle('hidden', tabName !== 'body');
  responseSection.querySelector('.response-headers-panel').classList.toggle('hidden', tabName !== 'headers');
}

// History
function addToHistory(method, url, response) {
  // Extract relative URL by removing baseUrl prefix
  let relativeUrl = url;
  if (url.startsWith(state.baseUrl)) {
    relativeUrl = url.substring(state.baseUrl.length);
  }
  
  state.history.unshift({
    method,
    url: relativeUrl,
    status: response.status,
    time: new Date().toLocaleTimeString()
  });
  
  // Keep only last 20
  if (state.history.length > 20) state.history.pop();
  
  renderHistory();
}

function renderHistory() {
  const container = document.getElementById('historyList');
  
  if (state.history.length === 0) {
    container.innerHTML = '<div class="empty-state"><span class="icon">⏱</span><span class="text">Sin historial</span></div>';
    return;
  }
  
  container.innerHTML = '';
  state.history.forEach((item, idx) => {
    const el = document.createElement('div');
    el.className = 'collection-item';
    el.innerHTML = `
      <span class="method-badge bg-method-${item.method.toLowerCase()} method-${item.method.toLowerCase()}">${item.method}</span>
      <span class="col-name">${item.url}</span>
      <span class="count">${item.time}</span>
    `;
    el.addEventListener('click', () => {
      openCollectionTab(item.url, item.url, item.method);
    });
    container.appendChild(el);
  });
}

// Sidebar tabs
function switchSidebarTab(tabName) {
  document.querySelectorAll('.sidebar-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.tab === tabName);
  });
  
  document.getElementById('collectionsTree').classList.toggle('hidden', tabName !== 'collections');
  document.getElementById('historyList').classList.toggle('hidden', tabName !== 'history');
}

// View switching (REST/WSS)
function switchView(view) {
  document.getElementById('railRest').classList.toggle('active', view === 'rest');
  document.getElementById('railWss').classList.toggle('active', view === 'wss');
  document.getElementById('restView').classList.toggle('hidden', view !== 'rest');
  document.getElementById('wssView').classList.toggle('hidden', view !== 'wss');
}

// WebSocket
function toggleWsConnection() {
  if (state.wsConnected) {
    disconnectWs();
  } else {
    connectWs();
  }
}

function connectWs() {
  const url = document.getElementById('wssUrl').value;
  if (!url) return;
  
  try {
    state.wsConnection = new WebSocket(url);
    
    state.wsConnection.onopen = function() {
      state.wsConnected = true;
      updateWsStatus(true);
      addWsLog('system', 'Connected to ' + url);
    };
    
    state.wsConnection.onmessage = function(e) {
      addWsLog('received', e.data);
    };
    
    state.wsConnection.onclose = function() {
      state.wsConnected = false;
      updateWsStatus(false);
      addWsLog('system', 'Connection closed');
    };
    
    state.wsConnection.onerror = function(e) {
      addWsLog('error', 'Connection error');
    };
  } catch (e) {
    addWsLog('error', 'Failed to connect: ' + e.message);
  }
}

function disconnectWs() {
  if (state.wsConnection) {
    state.wsConnection.close();
    state.wsConnection = null;
  }
}

function updateWsStatus(connected) {
  const statusEl = document.getElementById('wssStatus');
  const btnEl = document.getElementById('wssConnectBtn');
  
  statusEl.className = 'wss-status ' + (connected ? 'connected' : 'disconnected');
  statusEl.innerHTML = '<span class="status-indicator"></span>' + (connected ? 'Conectado' : 'Desconectado');
  btnEl.textContent = connected ? 'Desconectar' : 'Conectar';
}

function sendWsMessage() {
  const input = document.getElementById('wssMessage');
  const message = input.value.trim();
  if (!message || !state.wsConnection) return;
  
  state.wsConnection.send(message);
  addWsLog('sent', message);
  input.value = '';
}

function addWsLog(type, text) {
  const container = document.getElementById('wssLog');
  const time = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  
  // Remove empty state if present
  const empty = container.querySelector('.empty-state');
  if (empty) empty.remove();
  
  const msg = document.createElement('div');
  msg.className = 'wss-message';
  
  let badgeClass = type === 'sent' ? 'sent' : type === 'received' ? 'received' : '';
  let badgeText = type === 'sent' ? '↑ Sent' : type === 'received' ? '↓ Recv' : '• Info';
  
  msg.innerHTML = `
    <span class="msg-time">${time}</span>
    <span class="msg-badge ${badgeClass}">${badgeText}</span>
    <span class="msg-text">${escapeHtml(text)}</span>
  `;
  
  container.appendChild(msg);
  container.scrollTop = container.scrollHeight;
}

function clearWsLog() {
  document.getElementById('wssLog').innerHTML = `
    <div class="empty-state">
      <span class="icon">≈</span>
      <span class="text">Sin mensajes</span>
      <span class="hint">Conecta y envía un mensaje para iniciar</span>
    </div>
  `;
}

// Utilities
function formatDbName(name) {
  if (!name) return '';
  return name.replace(/^db_/i, '').replace(/^db/i, '').replace(/_/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase()).trim();
}

function formatName(name) {
  if (!name) return '';
  return name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()).trim();
}

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function syntaxHighlight(json) {
  return json.replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, function(match) {
    let cls = 'json-number';
    if (/^"/.test(match)) {
      cls = /:$/.test(match) ? 'json-key' : 'json-string';
    } else if (/true|false/.test(match)) {
      cls = 'json-boolean';
    } else if (/null/.test(match)) {
      cls = 'json-null';
    }
    return '<span class="' + cls + '">' + match + '</span>';
  });
}

// Auth Type Selection
function selectAuthType(btn, type) {
  const authPanel = btn.closest('.auth-panel');
  
  // Update buttons
  authPanel.querySelectorAll('.auth-type-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  
  // Update content
  const content = authPanel.querySelector('.auth-content');
  if (type === 'none') {
    content.innerHTML = '<div class="auth-empty">No authorization for this request.</div>';
  } else if (type === 'bearer') {
    content.innerHTML = `
      <div class="auth-bearer">
        <div class="auth-field">
          <label>Token</label>
          <input type="text" class="auth-token" placeholder="Enter token...">
        </div>
      </div>
    `;
  } else if (type === 'basic') {
    content.innerHTML = `
      <div class="auth-basic">
        <div class="auth-field" style="margin-bottom:10px">
          <label>Username</label>
          <input type="text" class="auth-username" placeholder="Username">
        </div>
        <div class="auth-field">
          <label>Password</label>
          <input type="password" class="auth-password" placeholder="Password">
        </div>
      </div>
    `;
  } else if (type === 'apikey') {
    content.innerHTML = `
      <div class="auth-apikey">
        <div class="auth-field" style="margin-bottom:10px">
          <label>Key</label>
          <input type="text" class="auth-apikey-name" placeholder="X-API-Key" value="X-API-Key">
        </div>
        <div class="auth-field">
          <label>Value</label>
          <input type="text" class="auth-apikey-value" placeholder="Enter API key...">
        </div>
      </div>
    `;
  }
  
  // Update badge
  updatePanelBadges(btn.closest('.tab-panel'));
}

// Update panel badges
function updatePanelBadges(panel) {
  // Params count
  const paramsCount = panel.querySelectorAll('.params-panel .param-row').length;
  const paramsBadge = panel.querySelector('.params-count');
  if (paramsBadge) {
    paramsBadge.textContent = paramsCount;
    paramsBadge.classList.toggle('hidden', paramsCount === 0);
  }
  
  // Headers count
  const headersCount = panel.querySelectorAll('.headers-panel .param-row').length;
  const headersBadge = panel.querySelector('.headers-count');
  if (headersBadge) {
    headersBadge.textContent = headersCount;
    headersBadge.classList.toggle('hidden', headersCount === 0);
  }
  
  // Body count (1 if has content)
  const bodyContent = panel.querySelector('.body-editor')?.value?.trim() || '';
  const bodyBadge = panel.querySelector('.body-count');
  if (bodyBadge) {
    bodyBadge.textContent = bodyContent ? '1' : '0';
    bodyBadge.classList.toggle('hidden', !bodyContent);
  }
  
  // Auth count
  const authType = panel.querySelector('.auth-type-btn.active')?.dataset?.auth || 'none';
  const authBadge = panel.querySelector('.auth-count');
  if (authBadge) {
    authBadge.textContent = authType !== 'none' ? '1' : '0';
    authBadge.classList.toggle('hidden', authType === 'none');
  }
}

// Settings
const settings = {
  accentColor: localStorage.getItem('accentColor') || '#6b4ef0',
  autoSend: localStorage.getItem('autoSend') !== 'false',
  saveHistory: localStorage.getItem('saveHistory') !== 'false',
  formatJson: localStorage.getItem('formatJson') !== 'false',
  timeout: parseInt(localStorage.getItem('timeout') || '30000')
};

// Initialize settings on load
function initSettings() {
  setAccentColor(settings.accentColor, false);
  document.getElementById('autoSendToggle')?.classList.toggle('active', settings.autoSend);
  document.getElementById('saveHistoryToggle')?.classList.toggle('active', settings.saveHistory);
  document.getElementById('formatJsonToggle')?.classList.toggle('active', settings.formatJson);
  const timeoutInput = document.getElementById('timeoutInput');
  if (timeoutInput) timeoutInput.value = settings.timeout;
}

// Call on DOM ready
document.addEventListener('DOMContentLoaded', initSettings);

function openSettings() {
  document.getElementById('settingsModal').classList.remove('hidden');
}

function closeSettings() {
  document.getElementById('settingsModal').classList.add('hidden');
}

function closeSettingsOnBackdrop(e) {
  if (e.target.classList.contains('settings-modal')) {
    closeSettings();
  }
}

function setAccentColor(color, save = true) {
  settings.accentColor = color;
  if (save) localStorage.setItem('accentColor', color);
  
  // Update CSS variable
  document.documentElement.style.setProperty('--accent', color);
  
  // Update header swatches
  document.querySelectorAll('.accent-swatch').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.color === color);
  });
  
  // Update settings grid
  document.querySelectorAll('.settings-accent-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.color === color);
  });
  
  // Update logo background
  const logo = document.querySelector('.logo');
  if (logo) {
    logo.style.setProperty('--accent', color);
  }
}

function toggleAutoSend() {
  settings.autoSend = !settings.autoSend;
  localStorage.setItem('autoSend', settings.autoSend);
  document.getElementById('autoSendToggle').classList.toggle('active', settings.autoSend);
}

function toggleSaveHistory() {
  settings.saveHistory = !settings.saveHistory;
  localStorage.setItem('saveHistory', settings.saveHistory);
  document.getElementById('saveHistoryToggle').classList.toggle('active', settings.saveHistory);
}

function toggleFormatJson() {
  settings.formatJson = !settings.formatJson;
  localStorage.setItem('formatJson', settings.formatJson);
  document.getElementById('formatJsonToggle').classList.toggle('active', settings.formatJson);
}

// Header accent swatch click handlers
document.addEventListener('DOMContentLoaded', function() {
  document.querySelectorAll('.accent-swatch').forEach(btn => {
    btn.addEventListener('click', () => setAccentColor(btn.dataset.color));
  });
});
