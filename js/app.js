// ============================================
// VENDORA PRO - app.js - MAIN BRAIN
// ============================================

let DB = {
  products: [],
  sales: [],
  customers: [],
  expenses: [],
  settings: {
    bizName: 'My Shop',
    bizPhone: '',
    bizAddress: '',
    receiptFooter: 'Thank you! Come again.',
    currency: 'UGX',
    vatRate: 0
  }
};

let currentPage = 'dashboard';
let payMethod = 'Cash';
let cart = [];

function fmt(n){ return Number(n||0).toLocaleString('en-US'); }
function money(n){ return (DB.settings.currency || 'UGX') + ' ' + fmt(n); }
function uid(){ return 'id_' + Date.now() + '_' + Math.floor(Math.random()*10000); }
function todayStr(){ return new Date().toISOString().slice(0,10); }
function genSaleNo(){ return 'INV-' + String(DB.sales.length + 1).padStart(4,'0'); }

function saveDB(){
  localStorage.setItem('vendora_products', JSON.stringify(DB.products));
  localStorage.setItem('vendora_sales', JSON.stringify(DB.sales));
  localStorage.setItem('vendora_customers', JSON.stringify(DB.customers));
  localStorage.setItem('vendora_expenses', JSON.stringify(DB.expenses));
  localStorage.setItem('vendora_settings', JSON.stringify(DB.settings));
}

function loadDB(){
  try{
    DB.products = JSON.parse(localStorage.getItem('vendora_products') || '[]');
    DB.sales = JSON.parse(localStorage.getItem('vendora_sales') || '[]');
    DB.customers = JSON.parse(localStorage.getItem('vendora_customers') || '[]');
    DB.expenses = JSON.parse(localStorage.getItem('vendora_expenses') || '[]');
    let s = JSON.parse(localStorage.getItem('vendora_settings') || 'null');
    if(s) DB.settings = Object.assign(DB.settings, s);
  }catch(e){ console.error('loadDB error', e); }
}

function syncSettingsInputs(){
  const s = DB.settings;
  const pairs = [
    ['bizName', s.bizName], ['setBizName', s.bizName],
    ['bizPhone', s.bizPhone], ['setBizPhone', s.bizPhone],
    ['setBizAddress', s.bizAddress || ''],
    ['setFooter', s.receiptFooter || 'Thank you! Come again.'],
    ['currency', s.currency], ['setCurrency', s.currency],
    ['vatRate', Number(s.vatRate ?? 0)], ['setVatRate', Number(s.vatRate ?? 0)]
  ];
  pairs.forEach(([id, val]) => { let el = document.getElementById(id); if(el) el.value = val; });
  let vl = document.getElementById('vatLabel');
  if(vl) vl.innerText = Number(s.vatRate ?? 0);
}

function saveSettings(showNotice = false){
  DB.settings.bizName = document.getElementById('bizName')?.value.trim() || 'My Shop';
  DB.settings.bizPhone = document.getElementById('bizPhone')?.value.trim() || '';
  DB.settings.currency = document.getElementById('currency')?.value || 'UGX';
  let rawVat = document.getElementById('vatRate')?.value;
  DB.settings.vatRate = rawVat === '' || rawVat === undefined ? 0 : Math.max(0, Number(rawVat));
  localStorage.setItem('vendora_settings', JSON.stringify(DB.settings));
  syncSettingsInputs();
  renderDashboard();
  if(typeof renderCart === 'function') renderCart();
  if(showNotice) alert('✅ Business settings saved!');
}

function saveSettingsFromPage(){
  DB.settings.bizName = document.getElementById('setBizName')?.value.trim() || 'My Shop';
  DB.settings.bizPhone = document.getElementById('setBizPhone')?.value.trim() || '';
  DB.settings.bizAddress = document.getElementById('setBizAddress')?.value.trim() || '';
  DB.settings.receiptFooter = document.getElementById('setFooter')?.value.trim() || 'Thank you! Come again.';
  DB.settings.currency = document.getElementById('setCurrency')?.value || 'UGX';
  let rawVat = document.getElementById('setVatRate')?.value;
  DB.settings.vatRate = rawVat === '' || rawVat === undefined ? 0 : Math.max(0, Number(rawVat));
  localStorage.setItem('vendora_settings', JSON.stringify(DB.settings));
  syncSettingsInputs();
  renderDashboard();
  if(typeof renderCart === 'function') renderCart();
  let msg = document.getElementById('settingsSavedMsg');
  if(msg){ msg.innerText = '✅ Settings Saved!'; setTimeout(()=> msg.innerText = '', 3000); }
}
const MENU_ITEMS = [
  { id:'dashboard', label:'📊 Dashboard' },
  { id:'pos', label:'🛒 POS - Sell' },
  { id:'products', label:'📦 Products & Variants' },
  { id:'stock', label:'📦 Stock Management' },
  { id:'sales', label:'🧾 Sales History' },
  { id:'customers', label:'👥 Customers & Credit' },
  { id:'expenses', label:'💸 Expenses' },
  { id:'accounting', label:'📒 Accounting' },
  { id:'settings', label:'⚙️ Settings & Backup' },
];

function renderMenu(){
  let el = document.getElementById('menu');
  if(!el) return;
  el.innerHTML = MENU_ITEMS.map(m => `
    <button onclick="showPage('${m.id}')" data-menu="${m.id}"
      class="w-full text-left px-3 py-2.5 rounded-lg text-xs font-bold flex gap-2 items-center ${currentPage===m.id ? 'bg-indigo-600 text-white' : 'hover:bg-slate-100 text-slate-700'}">
      ${m.label}
    </button>
  `).join('');
}

function showPage(page){
  currentPage = page;
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  let target = document.getElementById('page-' + page);
  if(target) target.classList.remove('hidden');
  renderMenu();
  if(page==='dashboard') renderDashboard();
  if(page==='pos'){ if(typeof renderPOSProducts==='function') renderPOSProducts(); if(typeof renderCart==='function') renderCart(); }
  if(page==='products' && typeof renderProducts==='function') renderProducts();
  if(page==='stock' && typeof renderStock==='function') renderStock();
  if(page==='sales' && typeof renderSales==='function') renderSales();
  if(page==='customers' && typeof renderCustomers==='function') renderCustomers();
  if(page==='expenses' && typeof renderExpenses==='function') renderExpenses();
  if(page==='accounting' && typeof renderAccounting==='function') renderAccounting();
  if(page==='settings') syncSettingsInputs();
}

function renderDashboard(){
  let today = todayStr();
  let realSales = DB.sales.filter(s => s.payMethod !== 'Debt Payment');
  let todaySales = realSales.filter(s => (s.date||'').slice(0,10) === today);
  let todayTotal = todaySales.reduce((a,s)=>a+Number(s.total||0),0);
  let totalSales = realSales.reduce((a,s)=>a+Number(s.total||0),0);
  let totalExp = DB.expenses.reduce((a,e)=>a+Number(e.amount||0),0);
  let totalStock = 0;
  DB.products.forEach(p => (p.variants||[]).forEach(v => totalStock += Number(v.stock||0)));

  let statsEl = document.getElementById('dashStats');
  if(statsEl){
    statsEl.innerHTML = `
      <div class="bg-white p-4 rounded-2xl shadow-sm"><p class="text-[11px] text-slate-500">Today Sales</p><b class="text-lg text-emerald-600">${money(todayTotal)}</b><p class="text-[10px] text-slate-400">${todaySales.length} sales today</p></div>
      <div class="bg-white p-4 rounded-2xl shadow-sm"><p class="text-[11px] text-slate-500">Total Sales</p><b class="text-lg">${money(totalSales)}</b><p class="text-[10px] text-slate-400">${realSales.length} total sales</p></div>
      <div class="bg-white p-4 rounded-2xl shadow-sm"><p class="text-[11px] text-slate-500">Total Expenses</p><b class="text-lg text-red-600">${money(totalExp)}</b><p class="text-[10px] text-slate-400">${DB.expenses.length} expenses</p></div>
      <div class="bg-white p-4 rounded-2xl shadow-sm"><p class="text-[11px] text-slate-500">Stock Items</p><b class="text-lg">${fmt(totalStock)} units</b><p class="text-[10px] text-slate-400">${DB.products.length} products</p></div>
    `;
  }

  let lowEl = document.getElementById('lowStockList');
  if(lowEl){
    let lows = [];
    DB.products.forEach(p => (p.variants||[]).forEach(v => { if(Number(v.stock||0) <= Number(v.lowAlert || 5)) lows.push({p, v}); }));
    lowEl.innerHTML = lows.length ? lows.map(({p,v}) => `<div class="flex justify-between bg-red-50 p-2 rounded-lg"><span>${p.name} - ${v.name}</span><b class="text-red-600">${v.stock} left</b></div>`).join('') : '<p class="text-slate-400">✅ No low stock. All good.</p>';
  }

  let recEl = document.getElementById('recentSales');
  if(recEl){
    let recent = [...realSales].reverse().slice(0,5);
    recEl.innerHTML = recent.length ? recent.map(s => `<div class="flex justify-between bg-slate-50 p-2 rounded-lg"><span>${s.no} • ${s.customer||'Walk-in'} • ${s.payMethod||''}</span><b>${money(s.total)}</b></div>`).join('') : '<p class="text-slate-400">No sales yet. Go to POS to sell.</p>';
  }

  let plEl = document.getElementById('plView');
  if(plEl){
    let cogs = 0;
    realSales.forEach(s => (s.items||[]).forEach(it => cogs += Number(it.cost||0) * Number(it.qty||0)));
    let gross = totalSales - cogs;
    let net = gross - totalExp;
    plEl.innerHTML = `
      <div class="grid grid-cols-2 md:grid-cols-4 gap-2 text-center">
        <div class="bg-slate-50 p-2 rounded-lg"><p class="text-slate-500">Revenue</p><b>${money(totalSales)}</b></div>
        <div class="bg-slate-50 p-2 rounded-lg"><p class="text-slate-500">Cost (COGS)</p><b>${money(cogs)}</b></div>
        <div class="bg-slate-50 p-2 rounded-lg"><p class="text-slate-500">Gross Profit</p><b class="text-emerald-600">${money(gross)}</b></div>
        <div class="bg-slate-50 p-2 rounded-lg"><p class="text-slate-500">Net Profit</p><b class="${net>=0?'text-emerald-600':'text-red-600'}">${money(net)}</b></div>
      </div>
    `;
  }
}

function init(){
  loadDB();
  if(DB.products.length===0 && typeof seedData==='function'){ seedData(); loadDB(); }
  syncSettingsInputs();
  let sn = document.getElementById('saleNo'); if(sn) sn.innerText = genSaleNo();
  renderMenu();
  renderDashboard();
  showPage(currentPage || 'dashboard');
  if(typeof fillCustomerDropdown==='function') fillCustomerDropdown();
  if(typeof fillStockDropdowns==='function') fillStockDropdowns();
  if(typeof renderPOSProducts==='function') renderPOSProducts();
  if(typeof renderCart==='function') renderCart();
}

document.addEventListener('DOMContentLoaded', init);
