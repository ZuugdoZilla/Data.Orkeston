// JSON Engine API Documentation - Frontend App
console.log('[App] Iniciando aplicación...');

class ApiDocumentation {
  constructor() {
    this.baseUrl = document.getElementById('baseUrl').value;
    this.databases = [];
    this.totalCollections = 0;
    console.log('[App] Base URL:', this.baseUrl);
    this.init();
  }

  async init() {
    this.setupEventListeners();
    await this.loadDatabases();
    this.renderEndpoints();
    this.checkServerStatus();
  }

  setupEventListeners() {
    document.getElementById('baseUrl').addEventListener('change', (e) => {
      this.baseUrl = e.target.value;
      this.loadDatabases();
      this.checkServerStatus();
    });

    document.getElementById('searchCollections').addEventListener('input', (e) => {
      this.filterCollections(e.target.value);
    });

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        this.switchTab(e.target.dataset.tab);
      });
    });

    document.getElementById('requestMethod').addEventListener('change', (e) => {
      e.target.style.color = this.getMethodColor(e.target.value);
    });
  }

  async checkServerStatus() {
    const statusDot = document.querySelector('.status-dot');
    const statusText = document.querySelector('.status-text');
    
    try {
      const start = Date.now();
      const res = await fetch(this.baseUrl + '/api/databases');
      const latency = Date.now() - start;
      
      if (res.ok) {
        statusDot.className = 'status-dot connected';
        statusText.textContent = 'Conectado';
        document.getElementById('latency').textContent = latency + 'ms';
      } else {
        throw new Error('Server error');
      }
    } catch (e) {
      statusDot.className = 'status-dot error';
      statusText.textContent = 'Desconectado';
      document.getElementById('latency').textContent = '-';
    }
  }

  async loadDatabases() {
    const container = document.getElementById('collectionsTree');
    container.innerHTML = '<div class="loading">Cargando...</div>';
    
    try {
      console.log('[App] Cargando databases de:', this.baseUrl + '/api/databases');
      const res = await fetch(this.baseUrl + '/api/databases');
      const data = await res.json();
      console.log('[App] Respuesta:', data);
      
      this.databases = data.databases || [];
      document.getElementById('dbCount').textContent = this.databases.length;
      
      this.totalCollections = 0;
      for (let i = 0; i < this.databases.length; i++) {
        const db = this.databases[i];
        if (db.collections && Array.isArray(db.collections)) {
          this.totalCollections += db.collections.length;
        }
      }
      
      document.getElementById('collectionCount').textContent = this.totalCollections;
      this.renderCollectionsTree();
      
    } catch (e) {
      console.error('[App] Error:', e);
      container.innerHTML = '<div class="loading">Error: ' + e.message + '</div>';
    }
  }

  renderCollectionsTree() {
    console.log('[App] Renderizando árbol con', this.databases.length, 'databases');
    const container = document.getElementById('collectionsTree');
    container.innerHTML = '';
    
    for (let dbIdx = 0; dbIdx < this.databases.length; dbIdx++) {
      const db = this.databases[dbIdx];
      const dbName = db.name !== undefined ? String(db.name) : '';
      const rawDisplayName = db.displayName || dbName;
      const displayName = this.formatDbName(rawDisplayName) || 'db (default)';
      const collections = db.collections || [];
      
      console.log('[App] DB:', dbIdx, displayName, 'collections:', collections.length);
      
      // Crear grupo
      const dbGroup = document.createElement('div');
      dbGroup.className = 'db-group';
      dbGroup.setAttribute('data-idx', String(dbIdx));
      
      // Header
      const header = document.createElement('div');
      header.className = 'db-header expanded';
      header.innerHTML = '<span class="icon">📦</span><span class="name">' + displayName + '</span><span class="arrow">▶</span>';
      
      const that = this;
      header.addEventListener('click', function() {
        const list = dbGroup.querySelector('.collection-list');
        header.classList.toggle('expanded');
        list.classList.toggle('visible');
      });
      
      // Lista
      const list = document.createElement('div');
      list.className = 'collection-list visible';
      
      if (collections.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'collection-item';
        empty.style.cssText = 'color: var(--text-muted); cursor: default;';
        empty.textContent = 'Sin colecciones';
        list.appendChild(empty);
      } else {
        for (let colIdx = 0; colIdx < collections.length; colIdx++) {
          const col = collections[colIdx];
          const colName = col.name !== undefined ? String(col.name) : String(col);
          const colDisplayName = this.formatName(colName);
          const count = col.count !== undefined ? col.count : '?';
          
          const item = document.createElement('div');
          item.className = 'collection-item';
          item.innerHTML = '<span class="col-name">' + colDisplayName + '</span><span class="count">' + count + '</span>';
          
          // Closure para capturar los índices
          (function(di, ci) {
            item.addEventListener('click', function(e) {
              e.stopPropagation();
              that.onCollectionClick(di, ci);
            });
          })(dbIdx, colIdx);
          
          list.appendChild(item);
        }
      }
      
      dbGroup.appendChild(header);
      dbGroup.appendChild(list);
      container.appendChild(dbGroup);
    }
  }
  
  onCollectionClick(dbIdx, colIdx) {
    console.log('[App] Click en colección:', dbIdx, colIdx);
    
    // Quitar activo previo
    document.querySelectorAll('.collection-item').forEach(function(el) {
      el.classList.remove('active');
    });
    
    // Obtener datos
    const db = this.databases[dbIdx];
    const col = db.collections[colIdx];
    const dbName = db.name !== undefined ? String(db.name) : '';
    const colName = col.name !== undefined ? String(col.name) : String(col);
    
    console.log('[App] DB:', dbName, 'Collection:', colName);
    
    // Marcar activo
    const group = document.querySelector('.db-group[data-idx="' + dbIdx + '"]');
    if (group) {
      const items = group.querySelectorAll('.collection-item');
      if (items[colIdx]) {
        items[colIdx].classList.add('active');
      }
    }
    
    // Construir URL
    var url;
    if (dbName === '') {
      url = '/api/' + colName;
    } else {
      url = '/api/db/' + dbName + '/' + colName;
    }
    
    console.log('[App] URL:', url);
    document.getElementById('requestUrl').value = url;
    document.getElementById('requestMethod').value = 'GET';
    
    // Mostrar nombre de colección formateado
    const formattedDbName = this.formatDbName(dbName);
    const formattedColName = this.formatName(colName);
    const displayText = formattedDbName ? (formattedDbName + ' / ' + formattedColName) : formattedColName;
    document.getElementById('selectedCollectionName').textContent = displayText;
    document.getElementById('selectedCollection').style.display = 'flex';
    
    // Ejecutar request
    sendRequest();
    
    // Scroll
    document.getElementById('requestTester').scrollIntoView({ behavior: 'smooth' });
  }

  filterCollections(query) {
    query = query.toLowerCase().trim();
    const dbGroups = document.querySelectorAll('.db-group');
    
    dbGroups.forEach(function(group) {
      const header = group.querySelector('.db-header');
      const list = group.querySelector('.collection-list');
      const items = group.querySelectorAll('.collection-item');
      let hasVisibleItems = false;
      
      items.forEach(function(item) {
        const text = item.textContent.toLowerCase();
        const matches = query === '' || text.indexOf(query) >= 0;
        item.style.display = matches ? 'flex' : 'none';
        if (matches) hasVisibleItems = true;
      });
      
      // Mostrar/ocultar el grupo completo
      group.style.display = hasVisibleItems ? 'block' : 'none';
      
      // Si hay búsqueda activa y coincidencias, expandir el grupo
      if (query !== '' && hasVisibleItems) {
        header.classList.add('expanded');
        list.classList.add('visible');
      }
    });
  }

  renderEndpoints() {
    const container = document.getElementById('endpointsList');
    
    const endpoints = [
      { method: 'GET', path: '/api/databases', description: 'Listar bases de datos' },
      { method: 'GET', path: '/api/{collection}', description: 'Obtener todos los items', params: [
        { name: '_page', type: 'number', desc: 'Página' },
        { name: '_limit', type: 'number', desc: 'Items por página' },
        { name: '_sort', type: 'string', desc: 'Campo para ordenar' },
        { name: '_order', type: 'string', desc: 'asc | desc' }
      ]},
      { method: 'GET', path: '/api/{collection}/:id', description: 'Obtener por ID' },
      { method: 'POST', path: '/api/{collection}', description: 'Crear item' },
      { method: 'PUT', path: '/api/{collection}/:id', description: 'Reemplazar item' },
      { method: 'PATCH', path: '/api/{collection}/:id', description: 'Actualizar parcial' },
      { method: 'DELETE', path: '/api/{collection}/:id', description: 'Eliminar item' },
      { method: 'GET', path: '/api/db/{dbName}/{collection}', description: 'Acceder a DB específica' }
    ];

    let html = '';
    for (let i = 0; i < endpoints.length; i++) {
      const ep = endpoints[i];
      const pathHtml = ep.path.replace(/\{(\w+)\}/g, '<span class="param">{$1}</span>').replace(/:(\w+)/g, '<span class="param">:$1</span>');
      
      let paramsHtml = '';
      if (ep.params) {
        paramsHtml = '<div class="endpoint-section"><h4>Parámetros</h4><table class="params-table"><thead><tr><th>Nombre</th><th>Tipo</th><th>Descripción</th></tr></thead><tbody>';
        for (let j = 0; j < ep.params.length; j++) {
          const p = ep.params[j];
          paramsHtml += '<tr><td><span class="param-name">' + p.name + '</span></td><td><span class="param-type">' + p.type + '</span></td><td>' + p.desc + '</td></tr>';
        }
        paramsHtml += '</tbody></table></div>';
      }
      
      html += '<div class="endpoint-card">' +
        '<div class="endpoint-header" onclick="app.toggleEndpoint(' + i + ')">' +
        '<span class="method-badge ' + ep.method.toLowerCase() + '">' + ep.method + '</span>' +
        '<span class="endpoint-path">' + pathHtml + '</span>' +
        '<span class="endpoint-desc">' + ep.description + '</span>' +
        '<span class="endpoint-arrow">▶</span>' +
        '</div>' +
        '<div class="endpoint-body" id="endpoint-' + i + '">' +
        paramsHtml +
        '<button class="btn btn-primary try-btn" onclick="app.tryEndpoint(\'' + ep.method + '\', \'' + ep.path + '\')">Probar</button>' +
        '</div></div>';
    }
    
    container.innerHTML = html;
  }

  toggleEndpoint(index) {
    const body = document.getElementById('endpoint-' + index);
    body.classList.toggle('visible');
  }

  tryEndpoint(method, path) {
    document.getElementById('requestMethod').value = method;
    document.getElementById('requestUrl').value = path;
    document.getElementById('requestTester').scrollIntoView({ behavior: 'smooth' });
  }

  switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(function(btn) {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    
    document.querySelectorAll('.tab-content').forEach(function(content) {
      content.classList.add('hidden');
    });
    
    var tabId = 'tab' + tabName.charAt(0).toUpperCase() + tabName.slice(1);
    document.getElementById(tabId).classList.remove('hidden');
  }

  getMethodColor(method) {
    var colors = { GET: '#3fb950', POST: '#58a6ff', PUT: '#d29922', PATCH: '#a371f7', DELETE: '#f85149' };
    return colors[method] || '#e6edf3';
  }

  /**
   * Formatea el nombre de la base de datos para mostrar en el menú
   * Quita el prefijo "db_" o "db" y reemplaza "_" con espacios
   */
  formatDbName(name) {
    if (!name) return '';
    
    // Quitar prefijo db_ o db
    var formatted = name.replace(/^db_/i, '').replace(/^db/i, '');
    
    // Reemplazar _ con espacios
    formatted = formatted.replace(/_/g, ' ');
    
    // Capitalizar primera letra de cada palabra
    formatted = formatted.replace(/\b\w/g, function(char) {
      return char.toUpperCase();
    });
    
    return formatted.trim();
  }

  /**
   * Formatea el nombre para mostrar (reemplaza _ con espacios y capitaliza)
   */
  formatName(name) {
    if (!name) return '';
    
    // Reemplazar _ con espacios
    var formatted = name.replace(/_/g, ' ');
    
    // Capitalizar primera letra de cada palabra
    formatted = formatted.replace(/\b\w/g, function(char) {
      return char.toUpperCase();
    });
    
    return formatted.trim();
  }
}

// Funciones globales
var app;

function sendRequest() {
  var method = document.getElementById('requestMethod').value;
  var urlPath = document.getElementById('requestUrl').value;
  var body = document.getElementById('requestBody').value;
  var baseUrl = document.getElementById('baseUrl').value;
  
  // Query params
  var paramsEditor = document.getElementById('paramsEditor');
  var params = new URLSearchParams();
  paramsEditor.querySelectorAll('.kv-row').forEach(function(row) {
    var inputs = row.querySelectorAll('input');
    if (inputs[0].value && inputs[1].value) {
      params.append(inputs[0].value, inputs[1].value);
    }
  });
  
  var queryString = params.toString();
  var fullUrl = baseUrl + urlPath + (queryString ? '?' + queryString : '');
  
  // Headers
  var headersEditor = document.getElementById('headersEditor');
  var headers = {};
  headersEditor.querySelectorAll('.kv-row').forEach(function(row) {
    var inputs = row.querySelectorAll('input');
    if (inputs[0].value && inputs[1].value) {
      headers[inputs[0].value] = inputs[1].value;
    }
  });
  
  var options = { method: method, headers: headers };
  
  if ((method === 'POST' || method === 'PUT' || method === 'PATCH') && body.trim()) {
    options.body = body;
  }
  
  var startTime = Date.now();
  var responseBody = document.getElementById('responseBody');
  var responseMeta = document.getElementById('responseMeta');
  
  responseBody.textContent = 'Enviando...';
  
  fetch(fullUrl, options)
    .then(function(res) {
      var time = Date.now() - startTime;
      var contentType = res.headers.get('content-type') || '';
      
      return res.text().then(function(text) {
        var statusClass = res.ok ? 'success' : 'error';
        responseMeta.innerHTML = '<span class="status ' + statusClass + '">' + res.status + ' ' + res.statusText + '</span><span class="time">' + time + 'ms</span>';
        
        try {
          var data = JSON.parse(text);
          responseBody.innerHTML = syntaxHighlight(JSON.stringify(data, null, 2));
        } catch (e) {
          responseBody.textContent = text || '(Sin contenido)';
        }
      });
    })
    .catch(function(err) {
      var time = Date.now() - startTime;
      responseMeta.innerHTML = '<span class="status error">Error</span><span class="time">' + time + 'ms</span>';
      responseBody.textContent = 'Error: ' + err.message;
    });
}

function clearTester() {
  document.getElementById('requestUrl').value = '/api/';
  document.getElementById('requestBody').value = '';
  document.getElementById('responseBody').textContent = '// La respuesta aparecerá aquí';
  document.getElementById('responseMeta').innerHTML = '';
  document.getElementById('selectedCollection').style.display = 'none';
}

function addKvRow(editorId) {
  var editor = document.getElementById(editorId);
  var row = document.createElement('div');
  row.className = 'kv-row';
  row.innerHTML = '<input type="text" placeholder="' + (editorId === 'headersEditor' ? 'Header' : 'Parámetro') + '"><input type="text" placeholder="Valor"><button class="btn-icon" onclick="removeKvRow(this)">×</button>';
  editor.appendChild(row);
}

function removeKvRow(btn) {
  var row = btn.parentElement;
  var editor = row.parentElement;
  if (editor.querySelectorAll('.kv-row').length > 1) {
    row.remove();
  }
}

function syntaxHighlight(json) {
  return json.replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, function(match) {
    var cls = 'json-number';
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

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', function() {
  console.log('[App] DOM ready, inicializando...');
  app = new ApiDocumentation();
});
