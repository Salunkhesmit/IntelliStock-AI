/* IntelliStock AI – UI prototype logic. Everything here is front-end only: data comes from data.js, nothing is saved. */
const $ = s => document.querySelector(s);
const view = $('#view');
let charts = [];                       // keeps Chart.js instances so we can destroy them when changing page

/* ---------- small helpers ---------- */
const toast = msg => { $('#toast .toast-body').textContent = msg; bootstrap.Toast.getOrCreateInstance($('#toast')).show(); };
const money = n => '₹' + Number(n).toLocaleString('en-IN');
const uniq = (rows, k) => [...new Set(rows.map(r => r[k]))];
const COLORS = ['#1d5cff', '#198754', '#ffc107', '#7c3aed', '#6c757d'];

// Coloured status pill. mode picks the colour rule (p = priority, i = inverse priority, t = alert type, r = role)
function badge(v, mode) {
  let c = 'secondary';
  if (mode === 'p') c = { High: 'danger', Medium: 'warning', Low: 'success' }[v];
  else if (mode === 'i') c = { High: 'success', Medium: 'warning', Low: 'danger' }[v];
  else if (mode === 't') c = { 'Low Stock': 'warning', Forecast: 'info', Reorder: 'warning' }[v] || 'secondary';
  else if (mode === 'r') c = { Admin: 'primary', Manager: 'warning' }[v] || 'secondary';
  else if (['In Stock', 'Active', 'Completed', 'Read'].includes(v)) c = 'success';
  else if (['Low Stock', 'In Transit'].includes(v)) c = 'warning';
  else if (['Out of Stock', 'Inactive', 'Cancelled', 'Unread'].includes(v)) c = 'danger';
  return `<span class="badge bg-${c}-subtle text-${c}-emphasis border border-${c}-subtle">${v}</span>`;
}
const stockStatus = r => ({ ...r, status: r.stock === 0 ? 'Out of Stock' : r.stock < r.reorder ? 'Low Stock' : 'In Stock' });

const head = (title, sub, right = '') => `<div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
  <div><h4 class="mb-0 fw-bold">${title}</h4><p class="text-muted small mb-0">${sub}</p></div><div class="d-flex gap-2">${right}</div></div>`;
const demoBtn = (label, icon, cls = 'btn-outline-primary') => `<button class="btn ${cls}" data-demo="${label}"><i class="bi bi-${icon}"></i> ${label}</button>`;

// Row of summary cards: [label, value, change text, colour, icon]
const stats = arr => `<div class="row g-3 mb-3">${arr.map(([l, v, d, c, i]) => `<div class="col-6 col-lg-3"><div class="stat ${c}">
  <i class="bi bi-${i}"></i><div><small>${l}</small><div class="v">${v}</div><small class="${c}">${d || ''}</small></div></div></div>`).join('')}</div>`;
const card = (title, inner, col = 'col-lg-6') => `<div class="${col}"><div class="card p-3 h-100"><h6 class="fw-bold">${title}</h6>${inner}</div></div>`;
const canvas = id => `<div class="chartbox"><canvas id="${id}"></canvas></div>`;

// Chart.js shortcuts
const chart = (id, type, data, options = {}) => charts.push(new Chart($('#' + id), { type, data, options: { maintainAspectRatio: false, ...options } }));
const ds = (label, data, color, fill = true) => ({ label, data, borderColor: color, backgroundColor: color + '22', fill, tension: .35 });
const trendData = () => ({ labels: MONTHS, datasets: [ds('Stock In', DATA.stockIn, '#1d5cff'), ds('Stock Out', DATA.stockOut, '#dc3545')] });
const catData = () => ({ labels: DATA.catLabels, datasets: [{ data: DATA.catShare, backgroundColor: COLORS }] });

// Modal form used for every "Add" / "Edit" button. fields = [key, label, type or option array]
function openForm(title, fields, vals, onSave) {
  const m = $('#formModal');
  m.querySelector('.modal-title').textContent = title;
  m.querySelector('.modal-body').innerHTML = fields.map(([k, l, o]) => `<div class="col-md-6"><label class="form-label small">${l}</label>` +
    (Array.isArray(o)
      ? `<select class="form-select" data-k="${k}">${o.map(x => `<option ${vals[k] === x ? 'selected' : ''}>${x}</option>`).join('')}</select>`
      : `<input class="form-control" data-k="${k}" type="${o || 'text'}" value="${vals[k] ?? ''}">`) + '</div>').join('');
  $('#modalSave').onclick = () => {
    const v = {};
    m.querySelectorAll('[data-k]').forEach(e => v[e.dataset.k] = e.type === 'number' ? +e.value : e.value);
    onSave(v);
    bootstrap.Modal.getInstance(m).hide();
  };
  bootstrap.Modal.getOrCreateInstance(m).show();
}

/* ---------- generic list page (products, inventory, reorder, warehouses, alerts, users, suppliers, reports, analysis) ----------
   One function draws header, stat cards, filters, search box and a table from a small config object. */
function listPage(c) {
  let tab = 'All', sel = null;
  const all = () => DATA[c.data].map(c.prep || (r => r));
  const top = c.top ?? (c.btn ? `<button class="btn btn-primary" id="addBtn"><i class="bi bi-plus-lg"></i> ${c.btn}</button>` : '');
  const tabsHtml = () => c.tabs ? `<div class="mb-3 d-flex flex-wrap gap-2">${c.tabs.map(t => {
    const n = t === 'All' ? all().length : all().filter(r => r.type === t).length;
    return `<button class="btn btn-sm ${t === tab ? 'btn-primary' : 'btn-outline-primary'}" data-tab="${t}">${t} (${n})</button>`; }).join('')}</div>` : '';
  const filters = (c.filters || []).map(([k, label]) => `<select class="form-select form-select-sm flt" data-k="${k}" style="width:auto">
    <option value="All">${label}</option>${uniq(all(), k).map(v => `<option>${v}</option>`).join('')}</select>`).join('');
  const table = `<div class="card p-3"><div class="d-flex flex-wrap gap-2 mb-3">${filters}
      <input id="q" class="form-control form-control-sm" style="max-width:240px" placeholder="Search..."></div>
    <div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead class="table-light"><tr>
      ${c.cols.map(k => `<th>${k[1]}</th>`).join('')}${c.act ? '<th>Action</th>' : ''}</tr></thead><tbody></tbody></table></div></div>`;

  view.innerHTML = head(c.title, c.sub, top) + (c.stats ? stats(c.stats) : '') + (c.pre || '') + tabsHtml() +
    (c.side ? `<div class="row g-3"><div class="col-xl-8">${table}</div><div class="col-xl-4"><div class="card p-3" id="side"></div></div></div>` : table) + (c.after || '');

  const cell = (r, [k, , f]) => f === 'm' ? money(r[k]) : f === '%' ? r[k] + '%' : f && 'bpitr'.includes(f) ? badge(r[k], f === 'b' ? '' : f) : r[k];
  const actions = r => (c.act || []).map(a => ({
    edit: `<i class="bi bi-pencil text-primary me-2" role="button" data-a="edit"></i>`,
    del: `<i class="bi bi-trash text-danger" role="button" data-a="del"></i>`,
    cart: `<button class="btn btn-primary btn-sm" data-a="cart"><i class="bi bi-cart"></i></button>`,
    dl: `<button class="btn btn-primary btn-sm" data-a="dl">Download</button>`,
    view: `<button class="btn btn-primary btn-sm" data-a="view">View</button>`,
    eye: `<i class="bi bi-eye text-primary" role="button" data-a="eye"></i>`
  }[a])).join('');

  const drawSide = () => {
    const r = all().find(x => x.id === sel) || all()[0]; if (!r || !c.side) return;
    sel = r.id; $('#side').dataset.id = r.id; $('#side').innerHTML = c.side(r);
  };
  const draw = () => {
    const q = $('#q').value.toLowerCase(), f = [...view.querySelectorAll('.flt')];
    const rows = all().filter(r => (tab === 'All' || r.type === tab) && (!q || Object.values(r).join(' ').toLowerCase().includes(q)) &&
      f.every(s => s.value === 'All' || String(r[s.dataset.k]) === s.value));
    view.querySelector('tbody').innerHTML = rows.length ? rows.map(r => `<tr data-id="${r.id}">${c.cols.map(k => `<td>${cell(r, k)}</td>`).join('')}${c.act ? `<td>${actions(r)}</td>` : ''}</tr>`).join('')
      : `<tr><td colspan="9" class="text-center text-muted py-4">No results. Try clearing the search or filters.</td></tr>`;
    drawSide(); updateNotif();
  };

  // One click handler for the whole page (event delegation)
  view.onclick = e => {
    const t = e.target.closest('[data-tab],[data-a]'); if (!t) { const tr = e.target.closest('tr[data-id]'); if (tr && c.side) { sel = tr.dataset.id; drawSide(); } return; }
    if (t.dataset.tab) { tab = t.dataset.tab; view.querySelector('[data-tab]').parentNode.innerHTML = tabsHtml().replace(/^<div[^>]*>|<\/div>$/g, ''); return draw(); }
    const id = t.closest('[data-id]').dataset.id, row = DATA[c.data].find(r => r.id === id), a = t.dataset.a;
    if (a === 'edit') openForm('Edit ' + row.name, c.form, row, v => { Object.assign(row, v); draw(); toast('Updated (demo only, not saved)'); });
    if (a === 'del' && confirm('Delete ' + row.name + '? (demo: only removed until you refresh)')) { DATA[c.data].splice(DATA[c.data].indexOf(row), 1); draw(); toast('Deleted (demo)'); }
    if (a === 'cart') toast(`Demo: purchase order for ${row.qty} × ${row.name} drafted. Nothing was sent.`);
    if (a === 'dl') toast('Demo: no file is generated.');
    if (a === 'view') toast('Demo: detail view for ' + row.name);
    if (a === 'eye') { row.status = 'Read'; draw(); }
  };
  view.querySelectorAll('.flt').forEach(s => s.onchange = draw);
  $('#q').oninput = draw;
  if ($('#addBtn')) $('#addBtn').onclick = () => openForm(c.btn, c.form, {}, v => {
    DATA[c.data].push({ ...c.def, ...v, id: c.idp + String(DATA[c.data].length + 1).padStart(3, '0') }); draw(); toast('Added (demo only)'); });
  if (c.post) c.post(draw);
  draw();
}

/* ---------- page definitions ---------- */
const R = {};
const prodForm = [['name', 'Product Name'], ['category', 'Category', CATS], ['sku', 'SKU'], ['price', 'Price (₹)', 'number'], ['stock', 'Current Stock', 'number'], ['reorder', 'Reorder Level', 'number'], ['warehouse', 'Warehouse', WH]];

R.dashboard = () => {
  view.innerHTML = head('Dashboard', 'Overview of your inventory and AI insights (demo data)', `<select class="form-select"><option>Last 6 Months</option><option>Last 3 Months</option></select>`) +
    stats([['Total Products', '1,245', '↑ 12%', 'green', 'box-seam'], ['Total Stock', '25,680', '↑ 8%', 'blue', 'boxes'], ['Low Stock Items', '320', '↑ 15%', 'orange', 'exclamation-triangle'], ['Out of Stock', '85', '↓ 5%', 'red', 'x-circle']]) +
    `<div class="row g-3">${card('Stock Trend', canvas('c1'), 'col-lg-7')}${card('Category Distribution', canvas('c2'), 'col-lg-5')}
     ${card('AI Insights (sample text)', DATA.insights.map(i => `<p class="small mb-2"><i class="bi bi-${i[0] === 'up' ? 'arrow-up-circle' : i[0]} text-${i[2]}"></i> ${i[1]}</p>`).join(''))}
     ${card('Recent Activities', DATA.activity.map(a => `<p class="small mb-2 d-flex justify-content-between"><span><i class="bi bi-${a[0]} text-${a[3]}"></i> ${a[1]}</span><span class="text-muted">${a[2]}</span></p>`).join(''))}</div>`;
  chart('c1', 'line', trendData()); chart('c2', 'doughnut', catData(), { cutout: '65%' });
};

R.products = () => listPage({
  title: 'Product Management', sub: 'Add, edit and manage your product catalog', data: 'products', idp: 'P', btn: 'Add Product', prep: stockStatus, form: prodForm,
  top: demoBtn('Import', 'download') + demoBtn('Export', 'upload') + `<button class="btn btn-primary" id="addBtn"><i class="bi bi-plus-lg"></i> Add Product</button>`,
  filters: [['category', 'All Categories'], ['warehouse', 'All Warehouses'], ['status', 'All Status']], act: ['edit', 'del'],
  cols: [['id', 'ID'], ['name', 'Product Name'], ['category', 'Category'], ['sku', 'SKU'], ['price', 'Price (₹)', 'm'], ['stock', 'Current Stock'], ['reorder', 'Reorder Level'], ['status', 'Status', 'b']],
  side: r => `<h6 class="fw-bold">Product Details</h6><div class="text-center fs-1 text-primary"><i class="bi bi-box-seam"></i></div>
    <h5>${r.name}</h5><span class="badge text-bg-light">${r.category}</span>
    <dl class="row small mt-2 mb-3"><dt class="col-5">SKU</dt><dd class="col-7">${r.sku}</dd><dt class="col-5">Price</dt><dd class="col-7">${money(r.price)}</dd>
    <dt class="col-5">Current Stock</dt><dd class="col-7">${r.stock} units</dd><dt class="col-5">Reorder Level</dt><dd class="col-7">${r.reorder} units</dd><dt class="col-5">Status</dt><dd class="col-7">${badge(r.status)}</dd></dl>
    <div class="d-flex gap-2"><button class="btn btn-primary flex-fill" data-a="edit"><i class="bi bi-pencil-square"></i> Edit</button><button class="btn btn-outline-danger flex-fill" data-a="del"><i class="bi bi-trash"></i> Delete</button></div>`
});

R.inventory = () => listPage({
  title: 'Inventory Management', sub: 'Track and manage inventory across all warehouses', data: 'products', idp: 'P', btn: 'Add Stock', prep: stockStatus,
  form: prodForm.filter(f => ['name', 'category', 'warehouse', 'stock', 'reorder'].includes(f[0])), def: { sku: 'NEW', price: 0 },
  stats: [['Total Items', '1,245', '↑ 12%', 'green', 'box-seam'], ['In Stock', '892', '↑ 8%', 'blue', 'boxes'], ['Low Stock', '210', '↑ 5%', 'orange', 'exclamation-triangle'], ['Out of Stock', '143', '↓ 3%', 'red', 'x-circle']],
  filters: [['warehouse', 'Warehouse: All'], ['category', 'Category: All'], ['status', 'Status: All']], act: ['edit', 'del'],
  cols: [['id', 'ID'], ['name', 'Product Name'], ['category', 'Category'], ['warehouse', 'Warehouse'], ['stock', 'Current Stock'], ['reorder', 'Reorder Level'], ['status', 'Status', 'b']]
});

R.reorder = () => listPage({
  title: 'Reorder Recommendations', sub: 'Sample suggestions based on demo demand, stock levels and forecasts', data: 'reorder',
  top: `<button class="btn btn-primary" data-demo="Generate Recommendations"><i class="bi bi-plus-lg"></i> Generate Recommendations</button>`,
  stats: [['High Priority', 15, '', 'red', 'exclamation-triangle'], ['Medium Priority', 8, '', 'orange', 'exclamation-triangle'], ['Low Priority', 5, '', 'green', 'shield-check'], ['Total Products', 28, '', 'blue', 'box-seam']],
  filters: [['category', 'Category: All'], ['priority', 'Priority: All']], act: ['cart'],
  cols: [['id', 'ID'], ['name', 'Product Name'], ['category', 'Category'], ['stock', 'Current Stock'], ['demand', 'Predicted Demand (Next 6 Months)'], ['qty', 'Recommended Qty'], ['priority', 'Priority', 'p']]
});

R.warehouse = () => listPage({
  title: 'Warehouse Management', sub: 'Manage warehouses, locations and stock distribution', data: 'warehouses', idp: 'W', btn: 'Add Warehouse', def: { x: 50, y: 50 },
  form: [['name', 'Warehouse Name'], ['location', 'Location'], ['stock', 'Total Stock', 'number'], ['used', 'Used Space (%)', 'number'], ['status', 'Status', ['Active', 'Inactive']]],
  stats: [['Total Warehouses', 4, '', 'blue', 'building'], ['Total Stock Units', '25,680', '', 'green', 'boxes'], ['Used Locations', 120, '', 'orange', 'geo-alt'], ['Available Locations', 35, '', 'purple', 'grid']],
  act: ['edit', 'del'], cols: [['id', 'ID'], ['name', 'Warehouse Name'], ['location', 'Location'], ['stock', 'Total Stock'], ['used', 'Used Space', '%'], ['status', 'Status', 'b']],
  after: `<div class="row g-3 mt-1">${card('Warehouse Capacity', '<div class="progress mb-2" style="height:14px"><div class="progress-bar" style="width:70%"></div></div><small class="text-muted">Used space 70% · Available 30% (sample figure)</small>')}
    ${card('Location Map (illustration, not a real map)', '<div class="map" id="map"></div>')}</div>`,
  post: () => { $('#map').innerHTML = DATA.warehouses.map(w => `<span class="pin" style="left:${w.x}%;top:${w.y}%"><i class="bi bi-geo-alt-fill text-danger"></i> ${w.name}<br>${w.stock.toLocaleString()} units</span>`).join(''); }
});

R.alerts = () => listPage({
  title: 'Alerts & Notifications', sub: 'Get real-time style alerts for stock, forecasts and system updates (demo)', data: 'alerts', tabs: ['All', 'Low Stock', 'Reorder', 'Forecast', 'System'],
  top: `<button class="btn btn-outline-primary" id="markAll"><i class="bi bi-check2-all"></i> Mark All as Read</button>`, act: ['eye'],
  stats: [['Low Stock Alerts', 12, '↑ 3 new', 'red', 'exclamation-triangle'], ['Reorder Alerts', 8, '↑ 2 new', 'orange', 'cart'], ['Forecast Alerts', 5, '↑ 1 new', 'blue', 'graph-up'], ['System Notifications', 6, '0 new', 'green', 'bell']],
  cols: [['id', 'ID'], ['message', 'Message'], ['type', 'Type', 't'], ['product', 'Product'], ['date', 'Date & Time'], ['status', 'Status', 'b']],
  post: draw => { $('#markAll').onclick = () => { DATA.alerts.forEach(a => a.status = 'Read'); draw(); toast('All alerts marked as read'); }; }
});

R.users = () => listPage({
  title: 'User Management', sub: 'Manage system users, roles and permissions (no real accounts)', data: 'users', idp: 'U', btn: 'Add User', def: { login: '-' },
  form: [['name', 'Name'], ['email', 'Email', 'email'], ['role', 'Role', ['Admin', 'Manager', 'Staff', 'Viewer']], ['warehouse', 'Warehouse', ['All', ...WH]], ['status', 'Status', ['Active', 'Inactive']]],
  stats: [['Total Users', 12, '↑ 0', 'blue', 'people'], ['Active Users', 10, '↑ 2', 'green', 'person-check'], ['Inactive Users', 2, '↓ 1', 'red', 'person-x'], ['Admin Users', 3, '↑ 0', 'purple', 'person-gear']],
  filters: [['role', 'Role: All'], ['status', 'Status: All']], act: ['edit', 'del'],
  cols: [['id', 'ID'], ['name', 'Name'], ['email', 'Email'], ['role', 'Role', 'r'], ['warehouse', 'Warehouse'], ['status', 'Status', 'b'], ['login', 'Last Login']]
});

R.suppliers = () => listPage({
  title: 'Supplier Management', sub: 'Manage suppliers and purchase information', data: 'suppliers', idp: 'S', btn: 'Add Supplier',
  form: [['name', 'Supplier Name'], ['contact', 'Contact Person'], ['email', 'Email', 'email'], ['phone', 'Phone'], ['category', 'Category', CATS], ['status', 'Status', ['Active', 'Inactive']]],
  stats: [['Total Suppliers', 24, '↑ 4', 'blue', 'people'], ['Active Suppliers', 20, '↑ 2', 'green', 'shield-check'], ['Pending Orders', 6, '↓ 2', 'red', 'hourglass-split'], ['Total Purchase Value', '₹18.6L', '↑ 12%', 'purple', 'journal-text']],
  filters: [['category', 'Category: All'], ['status', 'Status: All']], act: ['edit', 'del'],
  cols: [['id', 'ID'], ['name', 'Supplier Name'], ['contact', 'Contact Person'], ['email', 'Email'], ['phone', 'Phone'], ['category', 'Category'], ['status', 'Status', 'b']]
});

R.analysis = () => listPage({
  title: 'Inventory Analysis', sub: 'Analyze inventory performance and identify trends (demo data)', data: 'perf', act: ['view'],
  top: demoBtn('Generate Report', 'plus-lg', 'btn-primary') + demoBtn('Export Report', 'download'),
  stats: [['Stock Turnover Rate', 4.8, '↑ 12%', 'blue', 'box-seam'], ['Avg Holding Time', '36 Days', '↓ 8%', 'green', 'clock'], ['Dead Stock Items', 28, '↑ 15%', 'red', 'x-circle'], ['Slow Moving Items', 45, '↓ 10%', 'purple', 'hourglass-split']],
  pre: `<div class="row g-3 mb-3">${card('Inventory Trend', canvas('a1'), 'col-lg-5')}${card('Category Distribution', canvas('a2'), 'col-lg-3')}${card('Warehouse Analysis', canvas('a3'), 'col-lg-4')}</div>`,
  filters: [['warehouse', 'Warehouse: All'], ['category', 'Category: All']],
  cols: [['id', 'ID'], ['name', 'Product Name'], ['category', 'Category'], ['warehouse', 'Warehouse'], ['stock', 'Current Stock'], ['demand', 'Average Demand'], ['turnover', 'Turnover Rate'], ['status', 'Status', 'i']],
  post: () => { chart('a1', 'line', trendData()); chart('a2', 'doughnut', catData(), { cutout: '60%' });
    chart('a3', 'bar', { labels: ['Mumbai', 'Delhi', 'Bangalore', 'Chennai'], datasets: [{ label: 'Current Stock', data: [8420, 6580, 5320, 5360], backgroundColor: '#1d5cff' }, { label: 'Reorder Level', data: [3000, 3500, 2800, 2600], backgroundColor: '#fd7e14' }] }); }
});

R.reports = () => listPage({
  title: 'Reports & Analytics', sub: 'Generate sample reports and view performance charts', data: 'reports', act: ['dl'],
  top: `<button class="btn btn-primary" id="genRep"><i class="bi bi-plus-lg"></i> Generate Report</button>`,
  stats: [['Total Products', '1,245', '↑ 12%', 'green', 'box-seam'], ['Total Stock Value', '₹25.4L', '↑ 8%', 'blue', 'boxes'], ['Stock Movement', '3,420', '↑ 15%', 'orange', 'arrow-left-right'], ['Average Turnover', 4.8, '↑ 10%', 'purple', 'speedometer']],
  pre: `<div class="row g-3 mb-3">${card('Stock Movement Trend', canvas('r1'), 'col-lg-7')}${card('Category Wise Stock Value', canvas('r2'), 'col-lg-5')}</div>`,
  cols: [['id', 'ID'], ['name', 'Report Name'], ['type', 'Type'], ['period', 'Period'], ['date', 'Generated On'], ['status', 'Status', 'b']],
  post: draw => { chart('r1', 'line', trendData()); chart('r2', 'doughnut', catData(), { cutout: '60%' });
    $('#genRep').onclick = () => { DATA.reports.unshift({ id: 'R00' + (DATA.reports.length + 1), name: 'Inventory Summary', type: 'Inventory', period: 'Last 6 Months', date: new Date().toISOString().slice(0, 16).replace('T', ' '), status: 'Completed' }); draw(); toast('Demo entry added. No real report file is created.'); }; }
});

/* AI Demand Forecasting: the "prediction" is just pre-written numbers (with a small random wobble when you click Generate). */
R.forecast = (p = 'Laptop') => {
  charts.forEach(c => c.destroy()); charts = [];
  const f = DATA.forecast[p];
  view.innerHTML = head('AI Demand Forecasting', 'Sample forecast screen. Numbers are made up and no machine-learning model runs.',
    `<select class="form-select" id="fp">${Object.keys(DATA.forecast).map(k => `<option ${k === p ? 'selected' : ''}>${k}</option>`).join('')}</select>
     <button class="btn btn-primary text-nowrap" id="gen"><i class="bi bi-plus-lg"></i> Generate Forecast</button>`) +
    `<div class="row g-3 mb-3">${card('Demand Forecast for ' + p, canvas('f1'), 'col-lg-8')}
     ${card('Forecast Details', `<table class="table table-sm small mb-0"><tr><td>Product</td><td>${p}</td></tr><tr><td>Category</td><td>${f.cat}</td></tr><tr><td>Current Stock</td><td>${f.stock} units</td></tr>
       <tr><td>Predicted Demand (Next 6 Months)</td><td>${f.total.toLocaleString()} units</td></tr><tr><td>Trend</td><td class="text-success"><i class="bi bi-graph-up-arrow"></i> Increasing</td></tr>
       <tr><td>Confidence Level</td><td>${f.conf}% (demo)</td></tr><tr><td>Recommendation</td><td>${badge('Active').replace('Active', 'Increase Stock')}</td></tr></table>`, 'col-lg-4')}</div>
     <div class="card p-3"><h6 class="fw-bold">Top Forecasted Products</h6><div class="table-responsive"><table class="table align-middle mb-0"><thead class="table-light"><tr><th>Product</th><th>Category</th><th>Current Stock</th><th>Predicted Demand</th><th>Trend</th><th>Action</th></tr></thead><tbody>
     ${Object.entries(DATA.forecast).map(([k, v]) => `<tr><td>${k}</td><td>${v.cat}</td><td>${v.stock}</td><td>${v.total.toLocaleString()}</td><td class="text-success">↗ Increasing</td><td><button class="btn btn-primary btn-sm" data-p="${k}">View</button></td></tr>`).join('')}</tbody></table></div></div>`;
  chart('f1', 'line', { labels: MONTHS, datasets: [{ ...ds('Actual Demand', [...f.actual, null, null], '#1d5cff', false) }, { ...ds('Predicted Demand', f.pred, '#dc3545', false), borderDash: [6, 4] }] });
  $('#fp').onchange = e => R.forecast(e.target.value);
  $('#gen').onclick = () => { f.pred = f.pred.map(v => Math.round(v * (0.95 + Math.random() * 0.1))); R.forecast(p); toast('Demo forecast refreshed from sample numbers. No AI model was used.'); };
  view.onclick = e => { const b = e.target.closest('[data-p]'); if (b) R.forecast(b.dataset.p); };
};

R.transfer = () => {
  const short = s => s.replace(' WH', '');
  const opts = (arr, id) => `<select class="form-select mb-2" id="${id}">${arr.map(x => `<option>${x}</option>`).join('')}</select>`;
  const tbl = () => DATA.transfers.map(t => `<tr><td>${t.id}</td><td>${t.product}</td><td>${t.from}</td><td>${t.to}</td><td>${t.qty}</td><td>${t.date}</td><td>${badge(t.status)}</td></tr>`).join('');
  view.innerHTML = head('Stock Transfer', 'Transfer stock between warehouses (demo form)') +
    `<div class="row g-3"><div class="col-lg-5"><div class="card p-3"><h6 class="fw-bold">Create Stock Transfer</h6>
      <label class="small">From Warehouse</label>${opts(WH, 'tf')}<label class="small">To Warehouse</label>${opts(WH.slice().reverse(), 'tt')}
      <label class="small">Product</label>${opts(DATA.products.map(p => p.name), 'tp')}<label class="small">Quantity <span class="text-muted" id="avail"></span></label>
      <input id="tq" type="number" min="1" value="50" class="form-control mb-2"><label class="small">Expected Date</label><input id="td" type="date" value="2026-10-20" class="form-control mb-2">
      <label class="small">Remarks (Optional)</label><input id="tr" class="form-control mb-3" placeholder="Transfer for high demand in Delhi">
      <button class="btn btn-primary" id="mk"><i class="bi bi-arrow-left-right"></i> Create Transfer</button></div></div>
     <div class="col-lg-7"><div class="card p-3 mb-3"><h6 class="fw-bold">Recent Transfers</h6><div class="table-responsive"><table class="table table-sm align-middle mb-0"><thead class="table-light"><tr><th>ID</th><th>Product</th><th>From</th><th>To</th><th>Qty</th><th>Date</th><th>Status</th></tr></thead><tbody id="tb">${tbl()}</tbody></table></div></div>
      <div class="card p-3"><h6 class="fw-bold">Transfer History Chart</h6>${canvas('t1')}</div></div></div>`;
  chart('t1', 'bar', { labels: MONTHS, datasets: [{ label: 'Inbound', data: [40, 120, 60, 30, 110, 90], backgroundColor: '#1d5cff' }, { label: 'Outbound', data: [50, 70, 50, 40, 70, 60], backgroundColor: '#fd7e14' }] });
  const avail = () => $('#avail').textContent = '(Available: ' + DATA.products.find(p => p.name === $('#tp').value).stock + ')';
  $('#tp').onchange = avail; avail();
  $('#mk').onclick = () => {
    if ($('#tf').value === $('#tt').value) return toast('Pick two different warehouses.');
    if (!($('#tq').value > 0)) return toast('Enter a quantity above 0.');
    DATA.transfers.unshift({ id: 'T00' + (DATA.transfers.length + 1), product: $('#tp').value, from: short($('#tf').value), to: short($('#tt').value), qty: +$('#tq').value, date: $('#td').value, status: 'In Transit' });
    $('#tb').innerHTML = tbl(); toast('Transfer added to the demo list. No stock was actually moved.');
  };
};

R.settings = () => {
  const sel = (l, o) => `<label class="small mt-2">${l}</label><select class="form-select form-select-sm">${o.map(x => `<option>${x}</option>`).join('')}</select>`;
  const sw = (l, on = true) => `<div class="form-check form-switch d-flex justify-content-between ps-0 mb-2"><label class="form-check-label small">${l}</label><input class="form-check-input" type="checkbox" ${on ? 'checked' : ''}></div>`;
  const tabs = ['General', 'Notifications', 'AI Model', 'User Management', 'Backup & Security'];
  const note = t => `<div class="card p-3"><p class="mb-0 text-muted">${t} (demo: this tab has no working options in the prototype.)</p></div>`;
  view.innerHTML = head('Settings', 'Manage system preferences and configurations (nothing is saved)') +
    `<ul class="nav nav-tabs mb-3" id="stabs">${tabs.map((t, i) => `<li class="nav-item"><button class="nav-link ${i ? '' : 'active'}" data-bs-toggle="tab" data-bs-target="#s${i}">${t}</button></li>`).join('')}</ul>
     <div class="tab-content"><div class="tab-pane fade show active" id="s0"><div class="row g-3">
       ${card('System Settings', `<label class="small">System Name</label><input class="form-control form-control-sm" value="IntelliStock AI">${sel('Default Warehouse', WH)}${sel('Time Zone', ['(GMT+05:30) India'])}${sel('Date Format', ['DD-MM-YYYY', 'YYYY-MM-DD'])}${sel('Language', ['English'])}`)}
       ${card('AI & Forecasting Settings (display only)', `${sel('Forecast Model', ['LSTM (Default)', 'ARIMA', 'Prophet'])}${sel('Forecast Period', ['6 Months', '3 Months', '12 Months'])}<label class="small mt-2">Low Stock Threshold</label><input class="form-control form-control-sm mb-3" value="50 units">${sw('Enable AI Forecasting')}${sw('Auto Reorder Suggestions')}`)}
       ${card('Notification Settings', `<div class="row"><div class="col-6">${sw('Low Stock Alerts')}${sw('Reorder Alerts')}${sw('Stock Transfer Updates')}</div><div class="col-6">${sw('Forecast Reports')}${sw('Email Notifications')}${sw('Push Notifications', false)}</div></div>`)}
       ${card('Data Management', `<div class="d-flex gap-2 mb-3">${demoBtn('Export Data', 'download').replace('btn ', 'btn flex-fill ')}${demoBtn('Backup Now', 'cloud-arrow-up').replace('btn ', 'btn flex-fill ')}</div><button class="btn btn-primary w-100" data-demo="Save Settings"><i class="bi bi-save"></i> Save Settings</button>`)}
     </div></div>
     <div class="tab-pane fade" id="s1">${note('Notification channels and schedules would be configured here')}</div>
     <div class="tab-pane fade" id="s2">${note('Model selection and tuning would appear here')}</div>
     <div class="tab-pane fade" id="s3"><div class="card p-3"><a href="#users">Open the User Management page</a></div></div>
     <div class="tab-pane fade" id="s4">${note('Backup schedule and security options would be shown here')}</div></div>`;
};

/* ---------- navigation ---------- */
const PAGES = [['dashboard', 'Dashboard', 'box-seam'], ['products', 'Products', 'boxes'], ['inventory', 'Inventory', 'archive'], ['forecast', 'AI Forecasting', 'graph-up-arrow'],
  ['analysis', 'Analysis', 'bar-chart'], ['reorder', 'Reorder', 'cart-check'], ['warehouse', 'Warehouse', 'building'], ['transfer', 'Stock Transfer', 'arrow-left-right'],
  ['alerts', 'Alerts', 'bell'], ['reports', 'Reports', 'file-earmark-text'], ['suppliers', 'Suppliers', 'truck'], ['users', 'Users', 'people'], ['settings', 'Settings', 'gear']];
$('#sidebar').innerHTML = `<div class="brand"><i class="bi bi-box-seam-fill text-primary"></i> IntelliStock AI</div>` +
  PAGES.map(([id, l, i]) => `<a href="#${id}" data-page="${id}"><i class="bi bi-${i}"></i> ${l}</a>`).join('');

const updateNotif = () => $('#notifCount').textContent = DATA.alerts.filter(a => a.status === 'Unread').length;
function route() {
  const id = (location.hash || '#dashboard').slice(1), page = R[id] ? id : 'dashboard';
  charts.forEach(c => c.destroy()); charts = []; view.onclick = null;
  document.querySelectorAll('#sidebar a').forEach(a => a.classList.toggle('active', a.dataset.page === page));
  $('#sidebar').classList.remove('open'); $('#globalSearch').value = '';
  R[page](); updateNotif(); window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);

/* ---------- login (fake: any input works) + global listeners ---------- */
const showApp = on => { $('#login').classList.toggle('d-none', on); $('#app').classList.toggle('d-none', !on); };
$('#loginBtn').onclick = () => { showApp(true); route(); };
$('#logoutBtn').onclick = e => { e.preventDefault(); showApp(false); };
$('#togglePass').onclick = () => { const p = $('#loginPass'); p.type = p.type === 'password' ? 'text' : 'password'; };
$('#menuBtn').onclick = () => $('#sidebar').classList.toggle('open');
$('#globalSearch').oninput = e => { const q = $('#q'); if (q) { q.value = e.target.value; q.dispatchEvent(new Event('input')); } };
document.addEventListener('click', e => {
  if (e.target.closest('.demo-link')) { e.preventDefault(); toast('Demo only: this action is not connected to anything.'); }
  const d = e.target.closest('[data-demo]'); if (d) toast(`Demo: "${d.dataset.demo}" does nothing in this prototype. No data is saved or sent.`);
});