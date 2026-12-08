/* =========================================================
   Rekod Jualan - Sistem Rekod Hasil Jualan
   Data disimpan dalam localStorage pelayar.
   ========================================================= */
(function () {
  'use strict';

  const STORAGE_KEY = 'rekodJualan.v1';

  const DEFAULT_SETTINGS = {
    name: 'Kedai Saya',
    address: '',
    phone: '',
    currency: 'RM',
    prefix: 'INV',
    lowStock: 5,
    footer: 'Terima kasih atas sokongan anda!',
    email: '',
    regNo: '',
    logo: '',
    bankName: '',
    bankAcc: '',
    bankHolder: '',
    terms: 14,
    invoiceNotes: 'Sila buat bayaran sebelum tarikh akhir. Terima kasih atas urusan anda.'
  };

  const EXPENSE_CATEGORIES = ['Bahan Mentah', 'Sewa', 'Utiliti', 'Gaji', 'Pengangkutan', 'Pemasaran', 'Peralatan', 'Lain-lain'];
  const PAGE_TITLES = {
    'dashboard': 'Papan Pemuka',
    'new-sale': 'Jualan Baru',
    'sales': 'Senarai Jualan',
    'products': 'Produk & Stok',
    'customers': 'Pelanggan',
    'expenses': 'Perbelanjaan',
    'reports': 'Laporan',
    'settings': 'Tetapan'
  };

  /* ---------------- Semakan storan ---------------- */
  // Sesetengah tempat (pratonton fail, app Files, Google Drive, mod Incognito) menyekat storan.
  // Dalam keadaan itu data akan hilang bila refresh, jadi pengguna mesti diberi amaran.
  const storageOK = (() => {
    try {
      const k = '__rj_test__';
      localStorage.setItem(k, '1');
      const ok = localStorage.getItem(k) === '1';
      localStorage.removeItem(k);
      return ok;
    } catch (e) { return false; }
  })();

  /* ---------------- State ---------------- */
  let state = load();

  function emptyState() {
    return { settings: { ...DEFAULT_SETTINGS }, products: [], customers: [], sales: [], expenses: [], counter: 0 };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return emptyState();
      const data = JSON.parse(raw);
      return normalize(data);
    } catch (e) {
      console.error(e);
      return emptyState();
    }
  }

  function normalize(data) {
    const s = emptyState();
    s.settings = { ...DEFAULT_SETTINGS, ...(data.settings || {}) };
    s.products = Array.isArray(data.products) ? data.products : [];
    s.customers = Array.isArray(data.customers) ? data.customers : [];
    s.sales = Array.isArray(data.sales) ? data.sales : [];
    s.expenses = Array.isArray(data.expenses) ? data.expenses : [];
    s.counter = Number(data.counter) || s.sales.length;
    return s;
  }

  function save() {
    if (!storageOK) { showStorageWarning(); return; }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      const full = e && (e.name === 'QuotaExceededError' || e.code === 22);
      toast(full ? 'Storan penuh! Muat turun sandaran dan buang logo besar.' : 'Gagal menyimpan data: ' + e.message, true);
    }
  }

  function showStorageWarning() {
    if (document.getElementById('storageWarn')) return;
    const div = document.createElement('div');
    div.id = 'storageWarn';
    div.className = 'storage-warn';
    div.innerHTML = `<b>⚠️ Data TIDAK disimpan di sini, dan akan hilang bila refresh.</b>
      <div>Apps ini dibuka dalam paparan pratonton (contohnya dari app Fail, Google Drive, WhatsApp atau GitHub) atau dalam mod Incognito/Peribadi, dan browser menyekat storan.</div>
      <div><b>Cara betulkan:</b> buka apps melalui pautan web dalam <b>Chrome</b> atau <b>Safari</b> biasa (bukan Incognito), kemudian pasang di skrin utama. Jika ada data penting sekarang, tekan <b>Tetapan → Muat Turun Sandaran</b> sebelum tutup.</div>`;
    document.querySelector('main').prepend(div);
  }

  /* ---------------- Helpers ---------------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const round2 = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  const num = v => { const n = parseFloat(v); return isFinite(n) ? n : 0; };

  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function fmt(n) {
    return Number(n || 0).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function money(n) {
    const v = Number(n || 0);
    return (v < 0 ? '-' : '') + state.settings.currency + ' ' + fmt(Math.abs(v));
  }

  function isoDate(d) {
    const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  function parseDate(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
  function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
  const MONTHS = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
  function prettyDate(s) { if (!s) return ''; const d = parseDate(s); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; }
  function nowTime() { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }

  function toast(msg, isError) {
    const t = $('#toast');
    t.textContent = msg;
    t.className = 'toast show' + (isError ? ' error' : '');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.className = 'toast', 2600);
  }

  function download(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function toCSV(rows) {
    return '﻿' + rows.map(r => r.map(v => {
      const s = String(v ?? '');
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join(',')).join('\r\n');
  }

  function productById(id) { return state.products.find(p => p.id === id); }

  function saleCost(sale) { return sale.items.reduce((a, it) => a + num(it.cost) * num(it.qty), 0); }
  function saleUnits(sale) { return sale.items.reduce((a, it) => a + num(it.qty), 0); }
  // Jualan bersih (tidak termasuk cukai) digunakan untuk kiraan untung
  function saleNet(sale) { return num(sale.total) - num(sale.tax); }

  function salesBetween(from, to) {
    return state.sales.filter(s => s.date >= from && s.date <= to);
  }
  function expensesBetween(from, to) {
    return state.expenses.filter(e => e.date >= from && e.date <= to);
  }

  /* ---------------- Modal ---------------- */
  function openModal(title, html, onMount, wide) {
    $('#modalBox').classList.toggle('wide', !!wide);
    $('#modalTitle').textContent = title;
    $('#modalBody').innerHTML = html;
    $('#modal').classList.add('open');
    if (onMount) onMount($('#modalBody'));
    const first = $('#modalBody input:not([type=hidden]), #modalBody select');
    if (first) setTimeout(() => first.focus(), 50);
  }
  function closeModal() { $('#modal').classList.remove('open'); }
  $('#modalClose').addEventListener('click', closeModal);
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  /* ---------------- Navigation ---------------- */
  let currentPage = 'dashboard';
  function showPage(page) {
    currentPage = page;
    $$('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.page === page));
    $$('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + page));
    $('#pageTitle').textContent = PAGE_TITLES[page] || '';
    $('.sidebar').classList.remove('open');
    renderPage(page);
    window.scrollTo(0, 0);
  }
  function renderPage(page) {
    switch (page) {
      case 'dashboard': renderDashboard(); break;
      case 'new-sale': if (!$('#saleId').value && !$('#itemsBody').children.length) resetSaleForm(); refreshProductOptions(); break;
      case 'sales': renderSales(); break;
      case 'products': renderProducts(); break;
      case 'customers': renderCustomers(); break;
      case 'expenses': renderExpenses(); break;
      case 'reports': renderReport(); break;
      case 'settings': renderSettings(); break;
    }
  }
  $$('.nav-btn').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.page === 'new-sale' && $('#saleId').value) resetSaleForm();
    showPage(b.dataset.page);
  }));
  $('#menuToggle').addEventListener('click', e => { e.stopPropagation(); $('.sidebar').classList.toggle('open'); });
  document.addEventListener('click', e => {
    if ($('.sidebar').classList.contains('open') && !e.target.closest('.sidebar')) $('.sidebar').classList.remove('open');
  });

  function refreshBrand() {
    $('#brandName').textContent = state.settings.name || 'Rekod Jualan';
    document.title = (state.settings.name || 'Rekod Jualan') + ' - Rekod Jualan';
  }

  /* ---------------- Charts (SVG) ---------------- */
  function barChart(container, labels, values, opts = {}) {
    const W = 800, H = 240, padL = 60, padR = 10, padT = 14, padB = 40;
    const max = Math.max(...values, 0) || 1;
    const nice = niceMax(max);
    const n = values.length || 1;
    const cw = (W - padL - padR) / n;
    const bw = Math.max(2, cw * 0.7);
    let svg = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img">`;
    for (let i = 0; i <= 4; i++) {
      const y = padT + (H - padT - padB) * (1 - i / 4);
      svg += `<line class="axis" x1="${padL}" x2="${W - padR}" y1="${y}" y2="${y}"/>`;
      svg += `<text x="${padL - 6}" y="${y + 3}" text-anchor="end">${shortNum(nice * i / 4)}</text>`;
    }
    const step = Math.ceil(n / 15);
    values.forEach((v, i) => {
      const h = (H - padT - padB) * (v / nice);
      const x = padL + cw * i + (cw - bw) / 2;
      const y = H - padB - h;
      svg += `<rect class="bar" x="${x}" y="${y}" width="${bw}" height="${Math.max(0, h)}" rx="2"><title>${esc(labels[i])}: ${esc(money(v))}</title></rect>`;
      if (i % step === 0) svg += `<text x="${x + bw / 2}" y="${H - padB + 14}" text-anchor="middle">${esc(labels[i])}</text>`;
    });
    svg += '</svg>';
    if (!values.some(v => v > 0)) svg = `<div class="empty">${opts.empty || 'Tiada data untuk dipaparkan'}</div>`;
    container.innerHTML = svg;
  }
  function niceMax(v) {
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    const f = v / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
  }
  function shortNum(n) {
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'J';
    if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'k';
    return Math.round(n).toString();
  }

  /* ---------------- Dashboard ---------------- */
  function renderDashboard() {
    const today = isoDate(new Date());
    const monthStart = today.slice(0, 8) + '01';
    const todaySales = salesBetween(today, today);
    const monthSales = salesBetween(monthStart, today);
    const monthRevenue = monthSales.reduce((a, s) => a + num(s.total), 0);
    const monthGross = monthSales.reduce((a, s) => a + saleNet(s) - saleCost(s), 0);
    const monthExp = expensesBetween(monthStart, today).reduce((a, e) => a + num(e.amount), 0);

    $('#dToday').textContent = money(todaySales.reduce((a, s) => a + num(s.total), 0));
    $('#dTodayCount').textContent = todaySales.length + ' transaksi';
    $('#dMonth').textContent = money(monthRevenue);
    $('#dMonthCount').textContent = monthSales.length + ' transaksi';
    $('#dProfit').textContent = money(monthGross);
    $('#dNet').textContent = money(monthGross - monthExp);
    $('#dNet').classList.toggle('neg', monthGross - monthExp < 0);

    // 30 day chart
    const labels = [], values = [];
    const now = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = addDays(now, -i), k = isoDate(d);
      labels.push(d.getDate() + '/' + (d.getMonth() + 1));
      values.push(state.sales.filter(s => s.date === k).reduce((a, s) => a + num(s.total), 0));
    }
    barChart($('#dChart'), labels, values, { empty: 'Belum ada jualan dalam 30 hari terakhir' });

    // Top products
    const top = aggregateProducts(monthSales).slice(0, 5);
    const maxRev = top[0] ? top[0].revenue : 1;
    $('#dTop').innerHTML = top.length ? top.map(p => `
      <div class="list-row" style="display:block">
        <div style="display:flex;justify-content:space-between"><span>${esc(p.name)} <span class="muted">× ${p.qty}</span></span><b>${money(p.revenue)}</b></div>
        <div class="bar-bg"><div class="bar-fg" style="width:${(p.revenue / maxRev * 100).toFixed(1)}%"></div></div>
      </div>`).join('') : '<div class="empty">Tiada jualan bulan ini</div>';

    // Recent
    const recent = sortedSales().slice(0, 6);
    $('#dRecent').innerHTML = recent.length ? recent.map(s => `
      <div class="list-row">
        <div><b>${esc(s.invoice)}</b> <span class="muted">· ${prettyDate(s.date)} ${esc(s.time || '')}</span><br><span class="muted">${esc(s.customer || 'Pelanggan tunai')}</span></div>
        <div class="num"><b>${money(s.total)}</b><br>${statusBadge(s.status)}</div>
      </div>`).join('') : '<div class="empty">Belum ada jualan. <a href="#" data-go="new-sale">Rekod jualan pertama</a></div>';

    // Low stock
    const low = state.products.filter(p => p.trackStock !== false && num(p.stock) <= num(state.settings.lowStock))
      .sort((a, b) => num(a.stock) - num(b.stock));
    $('#dLowStock').innerHTML = low.length ? low.map(p => `
      <div class="list-row"><span>${esc(p.name)}</span><span class="badge low">${num(p.stock)} unit</span></div>`).join('')
      : '<div class="empty">Semua stok mencukupi 👍</div>';
  }
  document.addEventListener('click', e => {
    const go = e.target.closest('[data-go]');
    if (go) { e.preventDefault(); showPage(go.dataset.go); }
  });

  function statusBadge(st) {
    return st === 'unpaid' ? '<span class="badge unpaid">Belum Dibayar</span>' : '<span class="badge paid">Dibayar</span>';
  }
  function sortedSales(list = state.sales) {
    return [...list].sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')) || (b.createdAt || 0) - (a.createdAt || 0));
  }

  /* ---------------- Sale Form ---------------- */
  function nextInvoice() {
    const n = state.counter + 1;
    return `${state.settings.prefix || 'INV'}-${String(n).padStart(5, '0')}`;
  }

  function resetSaleForm() {
    $('#saleForm').reset();
    $('#saleId').value = '';
    $('#saleInvoice').value = nextInvoice();
    $('#saleDate').value = isoDate(new Date());
    $('#saleTime').value = nowTime();
    $('#saleDiscount').value = 0;
    $('#saleTax').value = 0;
    setAutoDue();
    $('#itemsBody').innerHTML = '';
    $('#saleFormTitle').textContent = 'Rekod Jualan Baru';
    refreshCustomerList();
    addItemRow();
    calcTotals();
  }

  function productOptionsHtml(selectedId) {
    const opts = state.products.slice().sort((a, b) => a.name.localeCompare(b.name)).map(p => {
      const stockInfo = p.trackStock === false ? '' : ` (stok: ${num(p.stock)})`;
      return `<option value="${esc(p.id)}" ${p.id === selectedId ? 'selected' : ''}>${esc(p.name)}${stockInfo}</option>`;
    }).join('');
    return `<option value="">— Pilih produk / item manual —</option>${opts}`;
  }

  function refreshProductOptions() {
    $$('#itemsBody tr').forEach(tr => {
      const sel = $('.it-product', tr);
      const v = sel.value;
      sel.innerHTML = productOptionsHtml(v);
    });
  }

  function refreshCustomerList() {
    $('#customerList').innerHTML = state.customers.map(c => `<option value="${esc(c.name)}">`).join('');
  }

  function addItemRow(item) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>
        <select class="it-product">${productOptionsHtml(item && item.productId)}</select>
        <input type="text" class="it-name" placeholder="Nama item manual" style="margin-top:4px;${item && !item.productId ? '' : 'display:none'}" value="${esc(item && !item.productId ? item.name : '')}">
      </td>
      <td><input type="number" class="it-price" min="0" step="0.01" value="${item ? item.price : ''}" placeholder="0.00"></td>
      <td><input type="number" class="it-qty" min="0.01" step="any" value="${item ? item.qty : 1}"></td>
      <td class="num it-line">0.00</td>
      <td><button type="button" class="icon-btn it-del" title="Buang">🗑️</button></td>`;
    tr.dataset.cost = item ? num(item.cost) : 0;
    $('#itemsBody').appendChild(tr);

    const sel = $('.it-product', tr);
    sel.addEventListener('change', () => {
      const p = productById(sel.value);
      $('.it-name', tr).style.display = p ? 'none' : '';
      if (p) {
        $('.it-price', tr).value = num(p.price).toFixed(2);
        tr.dataset.cost = num(p.cost);
      } else {
        tr.dataset.cost = 0;
      }
      calcTotals();
    });
    $('.it-del', tr).addEventListener('click', () => { tr.remove(); if (!$('#itemsBody').children.length) addItemRow(); calcTotals(); });
    $$('input', tr).forEach(i => i.addEventListener('input', calcTotals));
    calcTotals();
  }
  function dueFrom(date) { return isoDate(addDays(parseDate(date), num(state.settings.terms))); }
  function setAutoDue() {
    if (!$('#saleDate').value) return;
    $('#saleDue').value = dueFrom($('#saleDate').value);
    $('#saleDue').dataset.auto = '1';
  }
  $('#saleDate').addEventListener('change', () => { if ($('#saleDue').dataset.auto === '1' || $('#saleDue').value < $('#saleDate').value) setAutoDue(); });
  $('#saleDue').addEventListener('input', () => { $('#saleDue').dataset.auto = ''; });
  $('#addItemBtn').addEventListener('click', () => addItemRow());
  $('#resetSaleBtn').addEventListener('click', resetSaleForm);
  ['#saleDiscount', '#saleTax'].forEach(s => $(s).addEventListener('input', calcTotals));

  function calcTotals() {
    let subtotal = 0;
    $$('#itemsBody tr').forEach(tr => {
      const line = num($('.it-price', tr).value) * num($('.it-qty', tr).value);
      $('.it-line', tr).textContent = fmt(line);
      subtotal += line;
    });
    const discount = Math.min(num($('#saleDiscount').value), subtotal);
    const tax = (subtotal - discount) * num($('#saleTax').value) / 100;
    const total = subtotal - discount + tax;
    $('#tSubtotal').textContent = money(subtotal);
    $('#tTotal').textContent = money(total);
    return { subtotal: round2(subtotal), discount: round2(discount), tax: round2(tax), total: round2(total) };
  }

  function adjustStock(items, sign) {
    items.forEach(it => {
      const p = it.productId && productById(it.productId);
      if (p && p.trackStock !== false) p.stock = round2(num(p.stock) + sign * num(it.qty));
    });
  }

  $('#saleForm').addEventListener('submit', e => {
    e.preventDefault();
    const items = [];
    let error = '';
    $$('#itemsBody tr').forEach(tr => {
      const pid = $('.it-product', tr).value;
      const p = productById(pid);
      const name = p ? p.name : $('.it-name', tr).value.trim();
      const price = num($('.it-price', tr).value);
      const qty = num($('.it-qty', tr).value);
      if (!pid && !name && !price) return; // baris kosong
      if (!name) error = 'Sila pilih produk atau isi nama item.';
      else if (qty <= 0) error = `Kuantiti untuk "${name}" mesti lebih dari 0.`;
      else if (price < 0) error = `Harga untuk "${name}" tidak sah.`;
      items.push({ productId: p ? p.id : null, name, category: p ? (p.category || '') : 'Lain-lain', price: round2(price), cost: num(tr.dataset.cost), qty });
    });
    if (error) return toast(error, true);
    if (!items.length) return toast('Sila tambah sekurang-kurangnya satu item.', true);

    const id = $('#saleId').value;
    const existing = id && state.sales.find(s => s.id === id);
    if (existing) adjustStock(existing.items, +1); // pulangkan stok lama

    // Semak stok
    const need = {};
    items.forEach(it => { if (it.productId) need[it.productId] = (need[it.productId] || 0) + it.qty; });
    const short = Object.entries(need).filter(([pid, q]) => {
      const p = productById(pid); return p && p.trackStock !== false && num(p.stock) < q;
    }).map(([pid]) => productById(pid).name);
    if (short.length && !confirm(`Stok tidak mencukupi untuk: ${short.join(', ')}.\nTeruskan juga? (stok akan menjadi negatif)`)) {
      if (existing) adjustStock(existing.items, -1);
      return;
    }

    const totals = calcTotals();
    const customerName = $('#saleCustomer').value.trim();
    if (customerName && !state.customers.some(c => c.name.toLowerCase() === customerName.toLowerCase())) {
      state.customers.push({ id: uid(), name: customerName, phone: '', email: '', notes: '' });
    }

    const sale = {
      id: existing ? existing.id : uid(),
      invoice: existing ? existing.invoice : nextInvoice(),
      date: $('#saleDate').value,
      time: $('#saleTime').value,
      customer: customerName,
      payment: $('#salePayment').value,
      status: $('#saleStatus').value,
      items,
      subtotal: totals.subtotal,
      discount: totals.discount,
      taxRate: num($('#saleTax').value),
      tax: totals.tax,
      total: totals.total,
      notes: $('#saleNotes').value.trim(),
      dueDate: $('#saleDue').value || dueFrom($('#saleDate').value),
      paidDate: $('#saleStatus').value === 'paid' ? ((existing && existing.paidDate) || $('#saleDate').value) : null,
      createdAt: existing ? existing.createdAt : Date.now(),
      updatedAt: Date.now()
    };
    adjustStock(items, -1);
    if (existing) {
      state.sales[state.sales.indexOf(existing)] = sale;
    } else {
      state.counter += 1;
      state.sales.push(sale);
    }
    save();
    toast(existing ? 'Jualan dikemas kini ✔' : `Jualan ${sale.invoice} disimpan ✔`);
    resetSaleForm();
    if (existing) showPage('sales');
    else viewSale(sale.id);
  });

  function editSale(id) {
    const s = state.sales.find(x => x.id === id);
    if (!s) return;
    showPage('new-sale');
    $('#saleId').value = s.id;
    $('#saleInvoice').value = s.invoice;
    $('#saleDate').value = s.date;
    $('#saleTime').value = s.time || '';
    $('#saleCustomer').value = s.customer || '';
    $('#salePayment').value = s.payment;
    $('#saleStatus').value = s.status || 'paid';
    $('#saleNotes').value = s.notes || '';
    $('#saleDiscount').value = s.discount || 0;
    $('#saleTax').value = s.taxRate || 0;
    $('#saleDue').value = s.dueDate || dueFrom(s.date);
    $('#saleDue').dataset.auto = '';
    $('#itemsBody').innerHTML = '';
    s.items.forEach(it => addItemRow(it));
    $('#saleFormTitle').textContent = 'Kemas Kini Jualan ' + s.invoice;
    calcTotals();
  }

  function deleteSale(id) {
    const s = state.sales.find(x => x.id === id);
    if (!s || !confirm(`Padam jualan ${s.invoice}? Stok akan dipulangkan.`)) return;
    adjustStock(s.items, +1);
    state.sales = state.sales.filter(x => x.id !== id);
    save();
    closeModal();
    toast('Jualan dipadam');
    renderPage(currentPage);
  }

  /* ---------------- Dokumen: Resit, Invois, Resit Rasmi ---------------- */
  const WORD_UNITS = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'lapan', 'sembilan'];
  function intWords(n) {
    n = Math.floor(n);
    if (n === 0) return 'kosong';
    const parts = [];
    const join = (head, rest) => rest ? head + ' ' + intWords(rest) : head;
    if (n >= 1e9) return join(intWords(Math.floor(n / 1e9)) + ' bilion', n % 1e9);
    if (n >= 1e6) return join(intWords(Math.floor(n / 1e6)) + ' juta', n % 1e6);
    if (n >= 1000) { const t = Math.floor(n / 1000); return join(t === 1 ? 'seribu' : intWords(t) + ' ribu', n % 1000); }
    if (n >= 100) { const h = Math.floor(n / 100); return join(h === 1 ? 'seratus' : WORD_UNITS[h] + ' ratus', n % 100); }
    if (n >= 20) { const t = Math.floor(n / 10); return join(WORD_UNITS[t] + ' puluh', n % 10); }
    if (n >= 12) return WORD_UNITS[n - 10] + ' belas';
    if (n === 11) return 'sebelas';
    if (n === 10) return 'sepuluh';
    parts.push(WORD_UNITS[n]);
    return parts.join(' ');
  }
  function amountWords(amount) {
    const v = round2(Math.abs(amount));
    const whole = Math.floor(v), cents = Math.round((v - whole) * 100);
    const cur = state.settings.currency === 'RM' ? 'Ringgit Malaysia' : state.settings.currency;
    let w = cur + ' ' + intWords(whole);
    if (cents) w += ' dan sen ' + intWords(cents);
    w += ' sahaja';
    return w.replace(/\b\w/g, c => c.toUpperCase()).replace(' Dan Sen ', ' dan Sen ');
  }

  function customerOf(s) {
    const n = (s.customer || '').toLowerCase();
    return n ? state.customers.find(c => c.name.toLowerCase() === n) : null;
  }
  function receiptNo(s) { return 'RES-' + String(s.invoice).split('-').pop(); }
  function bizBlock() {
    const st = state.settings;
    return `<div class="doc-biz">
      ${st.logo ? `<img src="${esc(st.logo)}" alt="Logo">` : ''}
      <div>
        <h2>${esc(st.name)}</h2>
        ${st.regNo ? `<div class="small">No. Pendaftaran: ${esc(st.regNo)}</div>` : ''}
        ${st.address ? `<div class="small">${esc(st.address).replace(/\n/g, '<br>')}</div>` : ''}
        <div class="small">${[st.phone && 'Tel: ' + esc(st.phone), st.email && esc(st.email)].filter(Boolean).join(' · ')}</div>
      </div>
    </div>`;
  }
  function customerBlock(s) {
    const c = customerOf(s);
    if (!s.customer) return '<b>Pelanggan Tunai</b>';
    return `<b>${esc(s.customer)}</b>
      ${c && c.address ? `<div>${esc(c.address).replace(/\n/g, '<br>')}</div>` : ''}
      ${c && c.phone ? `<div>Tel: ${esc(c.phone)}</div>` : ''}
      ${c && c.email ? `<div>${esc(c.email)}</div>` : ''}`;
  }
  function itemsTable(s) {
    return `<table class="doc-items">
      <thead><tr><th style="width:36px">No.</th><th>Perkara</th><th class="num" style="width:80px">Kuantiti</th><th class="num" style="width:110px">Harga Seunit</th><th class="num" style="width:120px">Jumlah (${esc(state.settings.currency)})</th></tr></thead>
      <tbody>${s.items.map((it, i) => `<tr><td>${i + 1}</td><td>${esc(it.name)}</td><td class="num">${Number(it.qty)}</td><td class="num">${fmt(it.price)}</td><td class="num">${fmt(it.qty * it.price)}</td></tr>`).join('')}</tbody>
    </table>`;
  }
  function totalsTable(s) {
    return `<table class="doc-totals">
      <tr><td>Subjumlah</td><td>${fmt(s.subtotal)}</td></tr>
      ${s.discount ? `<tr><td>Diskaun</td><td>-${fmt(s.discount)}</td></tr>` : ''}
      ${s.tax ? `<tr><td>Cukai / Caj (${s.taxRate}%)</td><td>${fmt(s.tax)}</td></tr>` : ''}
      <tr class="grand"><td>JUMLAH</td><td>${esc(state.settings.currency)} ${fmt(s.total)}</td></tr>
    </table>`;
  }

  // 1) Resit ringkas (gaya mesin resit 80mm)
  function receiptHtml(s) {
    const st = state.settings;
    return `<div class="receipt">
      ${st.logo ? `<div class="center"><img src="${esc(st.logo)}" alt="" style="max-width:120px;max-height:60px"></div>` : ''}
      <h2>${esc(st.name)}</h2>
      ${st.regNo ? `<div class="center">(${esc(st.regNo)})</div>` : ''}
      ${st.address ? `<div class="center">${esc(st.address)}</div>` : ''}
      ${st.phone ? `<div class="center">Tel: ${esc(st.phone)}</div>` : ''}
      <hr>
      <div>No: ${esc(s.invoice)}</div>
      <div>Tarikh: ${prettyDate(s.date)} ${esc(s.time || '')}</div>
      ${s.customer ? `<div>Pelanggan: ${esc(s.customer)}</div>` : ''}
      <hr>
      <table style="width:100%">
        ${s.items.map(it => `<tr><td colspan="2">${esc(it.name)}</td></tr>
          <tr><td>&nbsp;&nbsp;${it.qty} x ${fmt(it.price)}</td><td class="r">${fmt(it.qty * it.price)}</td></tr>`).join('')}
      </table>
      <hr>
      <table style="width:100%">
        <tr><td>Subjumlah</td><td class="r">${fmt(s.subtotal)}</td></tr>
        ${s.discount ? `<tr><td>Diskaun</td><td class="r">-${fmt(s.discount)}</td></tr>` : ''}
        ${s.tax ? `<tr><td>Cukai/Caj (${s.taxRate}%)</td><td class="r">${fmt(s.tax)}</td></tr>` : ''}
        <tr><td><b>JUMLAH</b></td><td class="r"><b>${esc(st.currency)} ${fmt(s.total)}</b></td></tr>
        <tr><td>Bayaran</td><td class="r">${esc(s.payment)}</td></tr>
        <tr><td>Status</td><td class="r">${s.status === 'unpaid' ? 'BELUM DIBAYAR' : 'DIBAYAR'}</td></tr>
      </table>
      ${s.notes ? `<hr><div>Nota: ${esc(s.notes)}</div>` : ''}
      <hr>
      <div class="center">${esc(st.footer || '')}</div>
    </div>`;
  }

  // 2) Invois A4
  function invoiceHtml(s) {
    const st = state.settings;
    const due = s.dueDate || isoDate(addDays(parseDate(s.date), num(st.terms)));
    const paid = s.status !== 'unpaid';
    const bank = st.bankName || st.bankAcc;
    return `<div class="doc">
      <div class="doc-head">
        ${bizBlock()}
        <div class="doc-title"><h1>INVOIS</h1><div class="docno">${esc(s.invoice)}</div><div class="stamp ${paid ? 'paid' : 'unpaid'}">${paid ? 'DIBAYAR' : 'BELUM BAYAR'}</div></div>
      </div>
      <div class="doc-meta">
        <div><h4>Bil Kepada</h4>${customerBlock(s)}</div>
        <div><table>
          <tr><td>No. Invois</td><td><b>${esc(s.invoice)}</b></td></tr>
          <tr><td>Tarikh Invois</td><td>${prettyDate(s.date)}</td></tr>
          <tr><td>Tarikh Akhir Bayaran</td><td>${paid ? '-' : prettyDate(due)}</td></tr>
          <tr><td>Kaedah Bayaran</td><td>${esc(s.payment)}</td></tr>
          ${paid && s.paidDate ? `<tr><td>Tarikh Dibayar</td><td>${prettyDate(s.paidDate)}</td></tr>` : ''}
        </table></div>
      </div>
      ${itemsTable(s)}
      <div class="doc-sum">
        <div class="left">
          ${bank ? `<div class="doc-box"><b>Maklumat Bayaran</b>
            ${st.bankName ? `Bank: ${esc(st.bankName)}<br>` : ''}
            ${st.bankAcc ? `No. Akaun: <b style="display:inline;font-size:12px;color:#111">${esc(st.bankAcc)}</b><br>` : ''}
            ${st.bankHolder ? `Nama Akaun: ${esc(st.bankHolder)}<br>` : ''}
            Rujukan: ${esc(s.invoice)}</div>` : ''}
          ${s.notes ? `<div class="doc-box"><b>Nota</b>${esc(s.notes)}</div>` : ''}
          ${st.invoiceNotes ? `<div class="doc-box"><b>Terma</b>${esc(st.invoiceNotes)}</div>` : ''}
        </div>
        ${totalsTable(s)}
      </div>
      <div class="small" style="margin-top:8px"><i>${esc(amountWords(s.total))}</i></div>
      <div class="doc-foot">Invois ini dijana oleh komputer dan tidak memerlukan tandatangan.${st.footer ? '<br>' + esc(st.footer) : ''}</div>
    </div>`;
  }

  // 3) Resit Rasmi A4 (hanya bila dibayar)
  function officialReceiptHtml(s) {
    const st = state.settings;
    return `<div class="doc">
      <div class="doc-head">
        ${bizBlock()}
        <div class="doc-title"><h1>RESIT RASMI</h1><div class="docno">${esc(receiptNo(s))}</div></div>
      </div>
      <div class="doc-meta">
        <div><h4>Diterima Daripada</h4>${customerBlock(s)}</div>
        <div><table>
          <tr><td>No. Resit</td><td><b>${esc(receiptNo(s))}</b></td></tr>
          <tr><td>Tarikh Bayaran</td><td>${prettyDate(s.paidDate || s.date)}</td></tr>
          <tr><td>Rujukan Invois</td><td>${esc(s.invoice)}</td></tr>
          <tr><td>Kaedah Bayaran</td><td>${esc(s.payment)}</td></tr>
        </table></div>
      </div>
      <div class="amount-box">
        <div class="amt">${esc(st.currency)} ${fmt(s.total)}</div>
        <div><div class="small">Jumlah dalam perkataan</div><b>${esc(amountWords(s.total))}</b></div>
      </div>
      <div class="rc-line"><span>Untuk bayaran</span><span>${esc(s.items.map(i => `${i.name} × ${i.qty}`).join(', '))}</span></div>
      <div class="rc-line"><span>Rujukan invois</span><span>${esc(s.invoice)} bertarikh ${prettyDate(s.date)}</span></div>
      ${s.notes ? `<div class="rc-line"><span>Nota</span><span>${esc(s.notes)}</span></div>` : ''}
      <div style="margin-top:18px">${itemsTable(s)}</div>
      <div class="doc-sum"><div class="left"></div>${totalsTable(s)}</div>
      <div class="doc-sign"><div>Diterima oleh<br><b>${esc(st.name)}</b></div></div>
      <div class="doc-foot">Terima kasih. Resit ini adalah bukti pembayaran yang sah.${st.footer ? '<br>' + esc(st.footer) : ''}</div>
    </div>`;
  }

  const DOC_TYPES = {
    receipt: { label: '🧾 Resit Ringkas', html: receiptHtml, page: '@page { size: 80mm auto; margin: 4mm; }' },
    invoice: { label: '📄 Invois (A4)', html: invoiceHtml, page: '@page { size: A4; margin: 12mm; }' },
    official: { label: '✅ Resit Rasmi (A4)', html: officialReceiptHtml, page: '@page { size: A4; margin: 12mm; }' }
  };

  function viewSale(id, docType) {
    const s = state.sales.find(x => x.id === id);
    if (!s) return;
    const paid = s.status !== 'unpaid';
    let type = docType || viewSale.lastType || 'receipt';
    if (type === 'official' && !paid) type = 'invoice';
    openModal('Jualan ' + s.invoice, `
      <div class="doc-tabs">
        ${Object.entries(DOC_TYPES).map(([k, d]) => `<button type="button" data-doc="${k}" class="${k === type ? 'active' : ''}" ${k === 'official' && !paid ? 'disabled title="Hanya untuk jualan yang telah dibayar"' : ''}>${d.label}</button>`).join('')}
      </div>
      <div class="doc-preview" id="docPreview"><div class="doc-fit"><div class="doc-scale"></div></div></div>
      <div class="doc-hint">
        <button type="button" class="btn ghost sm" data-act="expand">🔍 Lihat penuh</button>
        ${!paid ? '<div>Resit Rasmi boleh dijana selepas jualan ditanda sebagai dibayar.</div>' : ''}
      </div>
      <div class="doc-actions">
        <div class="doc-group">
          <span>Simpan ke peranti</span>
          <button class="btn primary" data-act="dl-pdf">⬇️ Muat Turun PDF</button>
          <button class="btn primary" data-act="dl-png">⬇️ Muat Turun Gambar</button>
        </div>
        <div class="doc-group">
          <span>Hantar kepada pelanggan</span>
          <button class="btn ghost" data-act="share-pdf">📤 Kongsi PDF</button>
          <button class="btn ghost" data-act="share-png">🖼️ Kongsi Gambar</button>
          <button class="btn ghost" data-act="wa">💬 WhatsApp (teks)</button>
        </div>
        <div class="doc-group">
          <span>Lain-lain</span>
          <button class="btn ghost" data-act="print">🖨️ Cetak</button>
          ${!paid ? '<button class="btn ghost" data-act="paid">✔ Tanda Dibayar</button>' : ''}
          <button class="btn ghost" data-act="edit">✏️ Edit</button>
          <button class="btn danger" data-act="del">🗑️ Padam</button>
        </div>
      </div>`, body => {
      const preview = $('#docPreview', body);
      const fit = $('.doc-fit', preview);
      const scaleBox = $('.doc-scale', preview);

      // Kecilkan dokumen supaya muat sepenuhnya dalam lebar skrin (telefon/tablet)
      const fitDoc = () => {
        const inner = scaleBox.firstElementChild;
        if (!inner) return;
        scaleBox.style.transform = 'none';
        const naturalW = type === 'receipt' ? Math.min(380, inner.scrollWidth) : 800;
        scaleBox.style.width = naturalW + 'px';
        const avail = preview.clientWidth - 28; // tolak padding
        const k = Math.min(1, avail / naturalW);
        scaleBox.style.transform = `scale(${k})`;
        fit.style.width = Math.floor(naturalW * k) + 'px';
        fit.style.height = Math.ceil(scaleBox.offsetHeight * k) + 'px';
      };
      const ro = new ResizeObserver(() => fitDoc());
      ro.observe(preview);

      // Fail disediakan awal supaya butang terus berfungsi bila diketik
      const files = {};
      const prepare = t => files[t] || (files[t] = makeDocFiles(s, t).catch(err => { delete files[t]; throw err; }));
      const show = t => {
        type = t; viewSale.lastType = t;
        $$('[data-doc]', body).forEach(b => b.classList.toggle('active', b.dataset.doc === t));
        scaleBox.innerHTML = DOC_TYPES[t].html(s);
        fitDoc();
        $$('img', scaleBox).forEach(img => { if (!img.complete) img.onload = fitDoc; });
        prepare(t).catch(err => console.warn('Gagal menyediakan fail', err));
      };
      show(type);

      const withFile = (fmt, action) => async ev => {
        const btn = ev.currentTarget, label = btn.textContent;
        btn.disabled = true; btn.textContent = '⏳ Menyediakan...';
        try {
          const f = (await prepare(type))[fmt];
          await action(f);
        } catch (err) {
          console.error(err);
          toast('Gagal: ' + (err && err.message ? err.message : 'tidak dapat menjana fail'), true);
        } finally {
          btn.disabled = false; btn.textContent = label;
        }
      };
      const doDownload = f => { downloadFile(f); toast('⬇️ Dimuat turun: ' + f.name); };
      const doShare = async f => {
        const text = `${state.settings.name} - ${docFileName(s, type).replace(/-/g, ' ')}`;
        const r = await shareFile(f, text);
        if (r === 'retry') toast('Fail sudah sedia. Ketik butang sekali lagi untuk kongsi.');
      };
      body.querySelector('[data-act=dl-pdf]').onclick = withFile('pdf', doDownload);
      body.querySelector('[data-act=dl-png]').onclick = withFile('png', doDownload);
      body.querySelector('[data-act=share-pdf]').onclick = withFile('pdf', doShare);
      body.querySelector('[data-act=share-png]').onclick = withFile('png', doShare);
      body.querySelector('[data-act=expand]').onclick = ev => {
        const on = preview.classList.toggle('expanded');
        ev.currentTarget.textContent = on ? '🔽 Kecilkan' : '🔍 Lihat penuh';
      };
      $$('[data-doc]', body).forEach(b => b.onclick = () => show(b.dataset.doc));
      body.querySelector('[data-act=print]').onclick = () => printDoc(s, type);
      body.querySelector('[data-act=wa]').onclick = () => shareWhatsApp(s, type);
      body.querySelector('[data-act=edit]').onclick = () => { closeModal(); editSale(s.id); };
      body.querySelector('[data-act=del]').onclick = () => deleteSale(s.id);
      const paidBtn = body.querySelector('[data-act=paid]');
      if (paidBtn) paidBtn.onclick = () => {
        s.status = 'paid'; s.paidDate = isoDate(new Date()); s.updatedAt = Date.now();
        save(); toast('Ditanda sebagai dibayar ✔'); viewSale(s.id, 'official'); renderPage(currentPage);
      };
    }, true);
  }

  // Cetak: tanda mod cetak TIDAK dibuang serta-merta, kerana di tablet/telefon window.print()
  // tidak menunggu dan kandungan akan hilang sebelum sempat dicetak (punca halaman kosong).
  // data-print hanya memberi kesan semasa cetak (@media print), jadi selamat dibiarkan.
  function printWith(mode, title) {
    document.body.dataset.print = mode;
    const oldTitle = document.title;
    if (title) document.title = title; // nama fail bila "Simpan sebagai PDF"
    let restored = false;
    const restoreTitle = () => { if (!restored) { restored = true; document.title = oldTitle; } };
    window.addEventListener('afterprint', restoreTitle, { once: true });
    setTimeout(restoreTitle, 60000);
    // beri masa pelayar melukis kandungan sebelum cetak
    requestAnimationFrame(() => setTimeout(() => window.print(), 50));
  }

  function docFileName(s, type) {
    return type === 'official' ? 'Resit-Rasmi-' + receiptNo(s) : (type === 'invoice' ? 'Invois-' + s.invoice : 'Resit-' + s.invoice);
  }

  function printDoc(s, type) {
    const d = DOC_TYPES[type] || DOC_TYPES.receipt;
    $('#printArea').innerHTML = `<style>${d.page}</style>` + d.html(s);
    printWith('doc', docFileName(s, type));
  }

  /* ---------- Jana PDF / Gambar untuk dikongsi ---------- */
  const VENDOR = { h2c: 'js/vendor/html2canvas.min.js', jspdf: 'js/vendor/jspdf.umd.min.js' };
  const scriptCache = {};
  function loadScript(src) {
    if (!scriptCache[src]) {
      scriptCache[src] = new Promise((resolve, reject) => {
        const el = document.createElement('script');
        el.src = src;
        el.onload = resolve;
        el.onerror = () => {
          delete scriptCache[src];
          el.parentNode && el.parentNode.removeChild(el);
          reject(new Error('Gagal memuatkan penjana dokumen. Semak sambungan internet dan cuba lagi.'));
        };
        document.head.appendChild(el);
      });
    }
    return scriptCache[src];
  }

  async function renderDocCanvas(s, type) {
    await loadScript(VENDOR.h2c);
    const width = type === 'receipt' ? 380 : 800;
    const host = document.createElement('div');
    host.className = 'render-host';
    host.style.width = width + 'px';
    host.innerHTML = DOC_TYPES[type].html(s);
    document.body.appendChild(host);
    try {
      await Promise.all($$('img', host).map(img => img.complete ? null : new Promise(r => { img.onload = img.onerror = r; })));
      return await window.html2canvas(host, { scale: 2, backgroundColor: '#ffffff', logging: false, windowWidth: width });
    } finally {
      host.parentNode && host.parentNode.removeChild(host);
    }
  }

  async function canvasToPdf(canvas, type) {
    await loadScript(VENDOR.jspdf);
    const { jsPDF } = window.jspdf;
    const jpg = c => c.toDataURL('image/jpeg', 0.92);
    if (type === 'receipt') {
      const w = 80, h = canvas.height * w / canvas.width;
      const pdf = new jsPDF({ unit: 'mm', format: [w, Math.max(h, 81)], orientation: 'portrait' });
      pdf.addImage(jpg(canvas), 'JPEG', 0, 0, w, h);
      return pdf.output('blob');
    }
    const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
    const m = 10, pw = 210 - 2 * m, ph = 297 - 2 * m;
    const slice = Math.floor(canvas.width * ph / pw); // tinggi satu halaman dalam piksel kanvas
    for (let y = 0; y < canvas.height; y += slice) {
      const c = document.createElement('canvas');
      c.width = canvas.width; c.height = Math.min(slice, canvas.height - y);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(canvas, 0, -y);
      if (y > 0) pdf.addPage();
      pdf.addImage(jpg(c), 'JPEG', m, m, pw, c.height * pw / c.width);
    }
    return pdf.output('blob');
  }

  async function makeDocFiles(s, type) {
    const canvas = await renderDocCanvas(s, type);
    const name = docFileName(s, type);
    const png = await new Promise(r => canvas.toBlob(r, 'image/png'));
    const pdf = await canvasToPdf(canvas, type);
    return {
      png: new File([png], name + '.png', { type: 'image/png' }),
      pdf: new File([pdf], name + '.pdf', { type: 'application/pdf' })
    };
  }

  function downloadFile(file) {
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url; a.download = file.name;
    document.body.appendChild(a); a.click(); a.parentNode.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  // Kongsi melalui menu kongsi peranti (WhatsApp, Telegram, emel...). Jika tidak disokong, muat turun.
  async function shareFile(file, text) {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: file.name, text });
        return 'shared';
      } catch (e) {
        if (e.name === 'AbortError') return 'cancelled';
        if (e.name === 'NotAllowedError') return 'retry';
        console.warn(e);
      }
    }
    downloadFile(file);
    toast('Fail dimuat turun: ' + file.name);
    return 'downloaded';
  }

  function shareWhatsApp(s, type) {
    const st = state.settings, cur = st.currency;
    const c = customerOf(s);
    const title = type === 'official' ? `*RESIT RASMI ${receiptNo(s)}*` : type === 'invoice' ? `*INVOIS ${s.invoice}*` : `*RESIT ${s.invoice}*`;
    const lines = [
      `*${st.name}*`, title, `Tarikh: ${prettyDate(s.date)}`,
      s.customer ? `Kepada: ${s.customer}` : '', '',
      ...s.items.map(it => `• ${it.name} × ${it.qty} = ${cur} ${fmt(it.qty * it.price)}`), '',
      s.discount ? `Diskaun: -${cur} ${fmt(s.discount)}` : '',
      s.tax ? `Cukai/Caj: ${cur} ${fmt(s.tax)}` : '',
      `*JUMLAH: ${cur} ${fmt(s.total)}*`,
      s.status === 'unpaid'
        ? `Status: BELUM DIBAYAR (sila bayar sebelum ${prettyDate(s.dueDate || s.date)})`
        : `Status: DIBAYAR (${s.payment})`,
      s.status === 'unpaid' && st.bankAcc ? `\nBayaran ke: ${st.bankName} ${st.bankAcc}${st.bankHolder ? ' (' + st.bankHolder + ')' : ''}\nRujukan: ${s.invoice}` : '',
      '', st.footer || ''
    ].filter((l, i, a) => l !== '' || (a[i - 1] !== '' && i > 0));
    let phone = (c && c.phone || '').replace(/\D/g, '');
    if (phone.startsWith('0')) phone = '6' + phone;
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n').trim())}`;
    const a = document.createElement('a');
    a.href = url; a.target = '_blank'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------------- Sales List ---------------- */
  function filteredSales() {
    const q = $('#salesSearch').value.trim().toLowerCase();
    const from = $('#salesFrom').value, to = $('#salesTo').value;
    const pay = $('#salesPayFilter').value, st = $('#salesStatusFilter').value;
    return sortedSales().filter(s => {
      if (from && s.date < from) return false;
      if (to && s.date > to) return false;
      if (pay && s.payment !== pay) return false;
      if (st && (s.status || 'paid') !== st) return false;
      if (q) {
        const hay = [s.invoice, s.customer, s.notes, s.payment, ...s.items.map(i => i.name)].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderSales() {
    const pays = [...new Set(state.sales.map(s => s.payment))].sort();
    const paySel = $('#salesPayFilter'), cur = paySel.value;
    paySel.innerHTML = '<option value="">Semua bayaran</option>' + pays.map(p => `<option ${p === cur ? 'selected' : ''}>${esc(p)}</option>`).join('');

    const list = filteredSales();
    $('#salesBody').innerHTML = list.length ? list.map(s => `
      <tr>
        <td><a href="#" data-view="${s.id}"><b>${esc(s.invoice)}</b></a></td>
        <td>${prettyDate(s.date)} <span class="muted">${esc(s.time || '')}</span></td>
        <td>${esc(s.customer || '-')}</td>
        <td>${esc(s.items.map(i => `${i.name} ×${i.qty}`).join(', ')).slice(0, 80)}</td>
        <td>${esc(s.payment)}</td>
        <td>${statusBadge(s.status)}</td>
        <td class="num"><b>${money(s.total)}</b></td>
        <td class="actions">
          <button class="btn ghost sm" data-view="${s.id}">🧾 Resit/Invois</button>
          <button class="btn ghost sm" data-edit="${s.id}">Edit</button>
          <button class="btn ghost sm" data-del="${s.id}">🗑️</button>
        </td>
      </tr>`).join('') : '<tr><td colspan="8" class="empty">Tiada rekod jualan</td></tr>';
    $('#salesCount').textContent = list.length + ' transaksi';
    $('#salesSum').textContent = money(list.reduce((a, s) => a + num(s.total), 0));
  }
  ['#salesSearch', '#salesFrom', '#salesTo', '#salesPayFilter', '#salesStatusFilter'].forEach(s =>
    $(s).addEventListener('input', renderSales));
  $('#salesBody').addEventListener('click', e => {
    const v = e.target.closest('[data-view]'), ed = e.target.closest('[data-edit]'), d = e.target.closest('[data-del]');
    if (v) { e.preventDefault(); viewSale(v.dataset.view); }
    if (ed) editSale(ed.dataset.edit);
    if (d) deleteSale(d.dataset.del);
  });
  $('#salesExportBtn').addEventListener('click', () => {
    const rows = [['Invois', 'Tarikh', 'Masa', 'Pelanggan', 'Item', 'Kuantiti', 'Harga Seunit', 'Jumlah Baris', 'Subjumlah', 'Diskaun', 'Cukai', 'Jumlah', 'Bayaran', 'Status', 'Nota']];
    filteredSales().forEach(s => s.items.forEach((it, i) => rows.push([
      s.invoice, s.date, s.time, s.customer, it.name, it.qty, it.price, round2(it.qty * it.price),
      i === 0 ? s.subtotal : '', i === 0 ? s.discount : '', i === 0 ? s.tax : '', i === 0 ? s.total : '',
      s.payment, s.status === 'unpaid' ? 'Belum Dibayar' : 'Dibayar', i === 0 ? s.notes : ''
    ])));
    download(`senarai-jualan-${isoDate(new Date())}.csv`, toCSV(rows), 'text/csv;charset=utf-8');
  });

  /* ---------------- Products ---------------- */
  function categories() {
    return [...new Set(state.products.map(p => p.category).filter(Boolean))].sort();
  }

  function renderProducts() {
    const cats = categories(), catSel = $('#productCatFilter'), cur = catSel.value;
    catSel.innerHTML = '<option value="">Semua kategori</option>' + cats.map(c => `<option ${c === cur ? 'selected' : ''}>${esc(c)}</option>`).join('');
    const q = $('#productSearch').value.trim().toLowerCase();
    const list = state.products.filter(p =>
      (!catSel.value || p.category === catSel.value) &&
      (!q || [p.name, p.sku, p.category].join(' ').toLowerCase().includes(q))
    ).sort((a, b) => a.name.localeCompare(b.name));
    const low = num(state.settings.lowStock);
    $('#productsBody').innerHTML = list.length ? list.map(p => {
      const margin = num(p.price) > 0 ? ((num(p.price) - num(p.cost)) / num(p.price) * 100).toFixed(0) + '%' : '-';
      const stock = p.trackStock === false ? '<span class="muted">∞</span>'
        : (num(p.stock) <= low ? `<span class="badge low">${num(p.stock)}</span>` : num(p.stock));
      return `<tr>
        <td class="muted">${esc(p.sku || '-')}</td>
        <td><b>${esc(p.name)}</b></td>
        <td>${esc(p.category || '-')}</td>
        <td class="num">${fmt(p.cost)}</td>
        <td class="num">${fmt(p.price)}</td>
        <td class="num">${margin}</td>
        <td class="num">${stock}</td>
        <td class="actions">
          ${p.trackStock === false ? '' : `<button class="btn ghost sm" data-restock="${p.id}">+ Stok</button>`}
          <button class="btn ghost sm" data-edit="${p.id}">Edit</button>
          <button class="btn ghost sm" data-del="${p.id}">🗑️</button>
        </td></tr>`;
    }).join('') : '<tr><td colspan="8" class="empty">Tiada produk. Klik "+ Produk Baru" untuk mula.</td></tr>';
  }
  $('#productSearch').addEventListener('input', renderProducts);
  $('#productCatFilter').addEventListener('change', renderProducts);
  $('#addProductBtn').addEventListener('click', () => productForm());
  $('#productsBody').addEventListener('click', e => {
    const ed = e.target.closest('[data-edit]'), d = e.target.closest('[data-del]'), r = e.target.closest('[data-restock]');
    if (ed) productForm(ed.dataset.edit);
    if (r) restockForm(r.dataset.restock);
    if (d) {
      const p = productById(d.dataset.del);
      if (p && confirm(`Padam produk "${p.name}"? Rekod jualan lama tidak terjejas.`)) {
        state.products = state.products.filter(x => x.id !== p.id);
        save(); renderProducts(); toast('Produk dipadam');
      }
    }
  });

  function productForm(id) {
    const p = id ? productById(id) : null;
    const cats = categories();
    openModal(p ? 'Edit Produk' : 'Produk Baru', `
      <form id="pForm">
        <label>Nama Produk *<input name="name" required value="${esc(p ? p.name : '')}"></label>
        <div class="form-row">
          <label>SKU / Kod<input name="sku" value="${esc(p ? p.sku : '')}"></label>
          <label>Kategori<input name="category" list="catList" value="${esc(p ? p.category : '')}"><datalist id="catList">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist></label>
        </div>
        <div class="form-row">
          <label>Harga Kos (${esc(state.settings.currency)})<input name="cost" type="number" min="0" step="0.01" value="${p ? p.cost : ''}"></label>
          <label>Harga Jual (${esc(state.settings.currency)}) *<input name="price" type="number" min="0" step="0.01" required value="${p ? p.price : ''}"></label>
        </div>
        <div class="form-row">
          <label>Stok Semasa<input name="stock" type="number" step="any" value="${p ? num(p.stock) : 0}"></label>
          <label style="flex-direction:row;align-items:center;gap:8px;margin-top:22px"><input type="checkbox" name="noTrack" ${p && p.trackStock === false ? 'checked' : ''}> Tidak jejak stok (perkhidmatan)</label>
        </div>
        <div class="form-actions"><button type="button" class="btn ghost" id="pCancel">Batal</button><button class="btn primary">Simpan</button></div>
      </form>`, body => {
      $('#pCancel', body).onclick = closeModal;
      $('#pForm', body).onsubmit = ev => {
        ev.preventDefault();
        const f = ev.target;
        const data = {
          name: f.name.value.trim(),
          sku: f.sku.value.trim(),
          category: f.category.value.trim(),
          cost: round2(num(f.cost.value)),
          price: round2(num(f.price.value)),
          stock: num(f.stock.value),
          trackStock: !f.noTrack.checked
        };
        if (!data.name) return toast('Nama produk diperlukan', true);
        if (data.sku && state.products.some(x => x.sku && x.sku.toLowerCase() === data.sku.toLowerCase() && x.id !== id))
          return toast('SKU telah digunakan', true);
        if (p) Object.assign(p, data); else state.products.push({ id: uid(), ...data });
        save(); closeModal(); renderProducts(); refreshProductOptions();
        toast('Produk disimpan ✔');
      };
    });
  }

  function restockForm(id) {
    const p = productById(id);
    openModal('Tambah Stok: ' + p.name, `
      <form id="rForm">
        <p class="muted">Stok semasa: <b>${num(p.stock)}</b></p>
        <div class="form-row">
          <label>Kuantiti Tambah<input name="qty" type="number" step="any" required></label>
          <label>Harga Kos Baru (pilihan)<input name="cost" type="number" min="0" step="0.01" placeholder="${fmt(p.cost)}"></label>
        </div>
        <label style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="asExpense"> Rekod sebagai perbelanjaan (Bahan Mentah)</label>
        <div class="form-actions"><button class="btn primary">Tambah</button></div>
      </form>`, body => {
      $('#rForm', body).onsubmit = ev => {
        ev.preventDefault();
        const qty = num(ev.target.qty.value);
        if (!qty) return toast('Kuantiti tidak sah', true);
        if (ev.target.cost.value !== '') p.cost = round2(num(ev.target.cost.value));
        p.stock = round2(num(p.stock) + qty);
        if (ev.target.asExpense.checked && qty > 0) {
          state.expenses.push({ id: uid(), date: isoDate(new Date()), category: 'Bahan Mentah', description: `Stok ${p.name} × ${qty}`, amount: round2(qty * num(p.cost)) });
        }
        save(); closeModal(); renderProducts(); toast('Stok dikemas kini ✔');
      };
    });
  }

  $('#productExportBtn').addEventListener('click', () => {
    const rows = [['SKU', 'Nama', 'Kategori', 'Harga Kos', 'Harga Jual', 'Stok', 'Nilai Stok (Kos)']];
    state.products.forEach(p => rows.push([p.sku, p.name, p.category, p.cost, p.price, p.trackStock === false ? '' : p.stock, p.trackStock === false ? '' : round2(num(p.stock) * num(p.cost))]));
    download(`produk-${isoDate(new Date())}.csv`, toCSV(rows), 'text/csv;charset=utf-8');
  });

  /* ---------------- Customers ---------------- */
  function customerStats(name) {
    const lower = name.toLowerCase();
    const list = state.sales.filter(s => (s.customer || '').toLowerCase() === lower);
    return {
      count: list.length,
      total: list.reduce((a, s) => a + num(s.total), 0),
      debt: list.filter(s => s.status === 'unpaid').reduce((a, s) => a + num(s.total), 0),
      list
    };
  }

  function renderCustomers() {
    const q = $('#customerSearch').value.trim().toLowerCase();
    const list = state.customers.filter(c => !q || [c.name, c.phone, c.email].join(' ').toLowerCase().includes(q))
      .map(c => ({ c, st: customerStats(c.name) }))
      .sort((a, b) => b.st.total - a.st.total);
    $('#customersBody').innerHTML = list.length ? list.map(({ c, st }) => `
      <tr>
        <td><a href="#" data-history="${c.id}"><b>${esc(c.name)}</b></a></td>
        <td>${esc(c.phone || '-')}</td>
        <td>${esc(c.email || '-')}</td>
        <td class="num">${st.count}</td>
        <td class="num">${money(st.total)}</td>
        <td class="num">${st.debt ? `<span class="badge unpaid">${money(st.debt)}</span>` : '-'}</td>
        <td class="actions">
          <button class="btn ghost sm" data-history="${c.id}">Sejarah</button>
          <button class="btn ghost sm" data-edit="${c.id}">Edit</button>
          <button class="btn ghost sm" data-del="${c.id}">🗑️</button>
        </td>
      </tr>`).join('') : '<tr><td colspan="7" class="empty">Tiada pelanggan</td></tr>';
  }
  $('#customerSearch').addEventListener('input', renderCustomers);
  $('#addCustomerBtn').addEventListener('click', () => customerForm());
  $('#customersBody').addEventListener('click', e => {
    const h = e.target.closest('[data-history]'), ed = e.target.closest('[data-edit]'), d = e.target.closest('[data-del]');
    if (h) { e.preventDefault(); customerHistory(h.dataset.history); }
    if (ed) customerForm(ed.dataset.edit);
    if (d) {
      const c = state.customers.find(x => x.id === d.dataset.del);
      if (c && confirm(`Padam pelanggan "${c.name}"? Rekod jualan tidak terjejas.`)) {
        state.customers = state.customers.filter(x => x.id !== c.id);
        save(); renderCustomers(); toast('Pelanggan dipadam');
      }
    }
  });

  function customerForm(id) {
    const c = id ? state.customers.find(x => x.id === id) : null;
    openModal(c ? 'Edit Pelanggan' : 'Pelanggan Baru', `
      <form id="cForm">
        <label>Nama *<input name="name" required value="${esc(c ? c.name : '')}"></label>
        <div class="form-row">
          <label>Telefon<input name="phone" value="${esc(c ? c.phone : '')}"></label>
          <label>Emel<input name="email" type="email" value="${esc(c ? c.email : '')}"></label>
        </div>
        <label>Alamat (untuk invois)<textarea name="address" rows="2">${esc(c ? c.address : '')}</textarea></label>
        <label>Nota<textarea name="notes" rows="2">${esc(c ? c.notes : '')}</textarea></label>
        <div class="form-actions"><button class="btn primary">Simpan</button></div>
      </form>`, body => {
      $('#cForm', body).onsubmit = ev => {
        ev.preventDefault();
        const f = ev.target;
        const name = f.name.value.trim();
        if (!name) return toast('Nama diperlukan', true);
        if (state.customers.some(x => x.name.toLowerCase() === name.toLowerCase() && x.id !== id)) return toast('Nama pelanggan sudah wujud', true);
        const data = { name, phone: f.phone.value.trim(), email: f.email.value.trim(), address: f.address.value.trim(), notes: f.notes.value.trim() };
        if (c) {
          // kemas kini nama dalam rekod jualan
          if (c.name !== name) state.sales.forEach(s => { if ((s.customer || '').toLowerCase() === c.name.toLowerCase()) s.customer = name; });
          Object.assign(c, data);
        } else state.customers.push({ id: uid(), ...data });
        save(); closeModal(); renderCustomers(); refreshCustomerList(); toast('Pelanggan disimpan ✔');
      };
    });
  }

  function customerHistory(id) {
    const c = state.customers.find(x => x.id === id);
    const st = customerStats(c.name);
    openModal('Sejarah: ' + c.name, `
      <p class="muted">${esc(c.phone || '')} ${esc(c.email || '')}</p>
      <p>Jumlah belian: <b>${money(st.total)}</b> (${st.count} transaksi) · Hutang: <b>${money(st.debt)}</b></p>
      <div class="table-wrap"><table class="data-table compact">
        <thead><tr><th>Invois</th><th>Tarikh</th><th>Status</th><th class="num">Jumlah</th></tr></thead>
        <tbody>${sortedSales(st.list).map(s => `<tr><td><a href="#" data-view="${s.id}">${esc(s.invoice)}</a></td><td>${prettyDate(s.date)}</td><td>${statusBadge(s.status)}</td><td class="num">${money(s.total)}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">Tiada transaksi</td></tr>'}</tbody>
      </table></div>`, body => {
      body.addEventListener('click', e => { const v = e.target.closest('[data-view]'); if (v) { e.preventDefault(); viewSale(v.dataset.view); } });
    });
  }

  /* ---------------- Expenses ---------------- */
  function renderExpenses() {
    const month = $('#expenseMonth').value;
    const q = $('#expenseSearch').value.trim().toLowerCase();
    const list = state.expenses.filter(e => (!month || e.date.startsWith(month)) &&
      (!q || [e.category, e.description].join(' ').toLowerCase().includes(q)))
      .sort((a, b) => b.date.localeCompare(a.date));
    $('#expensesBody').innerHTML = list.length ? list.map(e => `
      <tr>
        <td>${prettyDate(e.date)}</td>
        <td>${esc(e.category)}</td>
        <td>${esc(e.description || '-')}</td>
        <td class="num">${money(e.amount)}</td>
        <td class="actions"><button class="btn ghost sm" data-edit="${e.id}">Edit</button><button class="btn ghost sm" data-del="${e.id}">🗑️</button></td>
      </tr>`).join('') : '<tr><td colspan="5" class="empty">Tiada perbelanjaan</td></tr>';
    $('#expensesSum').textContent = money(list.reduce((a, e) => a + num(e.amount), 0));
  }
  $('#expenseMonth').addEventListener('input', renderExpenses);
  $('#expenseSearch').addEventListener('input', renderExpenses);
  $('#addExpenseBtn').addEventListener('click', () => expenseForm());
  $('#expensesBody').addEventListener('click', e => {
    const ed = e.target.closest('[data-edit]'), d = e.target.closest('[data-del]');
    if (ed) expenseForm(ed.dataset.edit);
    if (d && confirm('Padam perbelanjaan ini?')) {
      state.expenses = state.expenses.filter(x => x.id !== d.dataset.del);
      save(); renderExpenses(); toast('Perbelanjaan dipadam');
    }
  });

  function expenseForm(id) {
    const x = id ? state.expenses.find(e => e.id === id) : null;
    const cats = [...new Set([...EXPENSE_CATEGORIES, ...state.expenses.map(e => e.category)])];
    openModal(x ? 'Edit Perbelanjaan' : 'Perbelanjaan Baru', `
      <form id="eForm">
        <div class="form-row">
          <label>Tarikh<input name="date" type="date" required value="${x ? x.date : isoDate(new Date())}"></label>
          <label>Amaun (${esc(state.settings.currency)}) *<input name="amount" type="number" min="0" step="0.01" required value="${x ? x.amount : ''}"></label>
        </div>
        <label>Kategori<input name="category" list="expCats" required value="${esc(x ? x.category : 'Lain-lain')}"><datalist id="expCats">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist></label>
        <label>Keterangan<input name="description" value="${esc(x ? x.description : '')}"></label>
        <div class="form-actions"><button class="btn primary">Simpan</button></div>
      </form>`, body => {
      $('#eForm', body).onsubmit = ev => {
        ev.preventDefault();
        const f = ev.target;
        const data = { date: f.date.value, amount: round2(num(f.amount.value)), category: f.category.value.trim() || 'Lain-lain', description: f.description.value.trim() };
        if (data.amount <= 0) return toast('Amaun tidak sah', true);
        if (x) Object.assign(x, data); else state.expenses.push({ id: uid(), ...data });
        save(); closeModal(); renderExpenses(); toast('Perbelanjaan disimpan ✔');
      };
    });
  }

  /* ---------------- Reports ---------------- */
  function aggregateProducts(sales) {
    const map = {};
    sales.forEach(s => s.items.forEach(it => {
      const key = it.productId || ('manual:' + it.name.toLowerCase());
      const r = map[key] || (map[key] = { name: it.name, category: it.category || 'Lain-lain', qty: 0, revenue: 0, cost: 0 });
      r.qty += num(it.qty);
      r.revenue += num(it.qty) * num(it.price);
      r.cost += num(it.qty) * num(it.cost);
    }));
    return Object.values(map).sort((a, b) => b.revenue - a.revenue);
  }

  function groupBy(list, keyFn, valFn) {
    const map = {};
    list.forEach(x => {
      const k = keyFn(x);
      const r = map[k] || (map[k] = { key: k, count: 0, total: 0 });
      r.count += 1; r.total += valFn(x);
    });
    return Object.values(map).sort((a, b) => b.total - a.total);
  }

  function reportRange() {
    const sel = $('#reportRange').value;
    const t = new Date();
    let from, to = isoDate(t);
    switch (sel) {
      case 'today': from = to; break;
      case 'yesterday': from = to = isoDate(addDays(t, -1)); break;
      case 'week': { const dow = (t.getDay() + 6) % 7; from = isoDate(addDays(t, -dow)); break; }
      case 'month': from = isoDate(new Date(t.getFullYear(), t.getMonth(), 1)); break;
      case 'lastmonth': from = isoDate(new Date(t.getFullYear(), t.getMonth() - 1, 1)); to = isoDate(new Date(t.getFullYear(), t.getMonth(), 0)); break;
      case 'year': from = t.getFullYear() + '-01-01'; break;
      case 'custom':
        from = $('#reportFrom').value || to;
        to = $('#reportTo').value || to;
        if (from > to) [from, to] = [to, from];
        break;
    }
    return { from, to };
  }

  function periodKey(dateStr, group) {
    const d = parseDate(dateStr);
    if (group === 'month') return dateStr.slice(0, 7);
    if (group === 'week') { const dow = (d.getDay() + 6) % 7; return isoDate(addDays(d, -dow)); }
    return dateStr;
  }
  function periodLabel(key, group) {
    if (group === 'month') { const [y, m] = key.split('-'); return MONTHS[Number(m) - 1] + ' ' + y; }
    if (group === 'week') return 'Mgg ' + prettyDate(key);
    return prettyDate(key);
  }
  function periodKeys(from, to, group) {
    const keys = [];
    let d = parseDate(from);
    const end = parseDate(to);
    while (d <= end) {
      const k = periodKey(isoDate(d), group);
      if (keys[keys.length - 1] !== k) keys.push(k);
      d = addDays(d, 1);
    }
    return keys;
  }

  let lastReport = null;

  function buildReport() {
    const { from, to } = reportRange();
    const group = $('#reportGroup').value;
    const sales = sortedSales(salesBetween(from, to));
    const expenses = expensesBetween(from, to);
    const revenue = sales.reduce((a, s) => a + num(s.total), 0);
    const tax = sales.reduce((a, s) => a + num(s.tax), 0);
    const discount = sales.reduce((a, s) => a + num(s.discount), 0);
    const cost = sales.reduce((a, s) => a + saleCost(s), 0);
    const units = sales.reduce((a, s) => a + saleUnits(s), 0);
    const exp = expenses.reduce((a, e) => a + num(e.amount), 0);
    const gross = revenue - tax - cost;
    const unpaid = sales.filter(s => s.status === 'unpaid').reduce((a, s) => a + num(s.total), 0);

    const keys = periodKeys(from, to, group);
    const periods = keys.map(k => {
      const ps = sales.filter(s => periodKey(s.date, group) === k);
      const pe = expenses.filter(e => periodKey(e.date, group) === k);
      const rev = ps.reduce((a, s) => a + num(s.total), 0);
      const g = ps.reduce((a, s) => a + saleNet(s) - saleCost(s), 0);
      const ex = pe.reduce((a, e) => a + num(e.amount), 0);
      return { key: k, label: periodLabel(k, group), count: ps.length, revenue: rev, gross: g, expenses: ex, net: g - ex };
    });

    const products = aggregateProducts(sales);
    const catMap = {};
    products.forEach(p => {
      const r = catMap[p.category] || (catMap[p.category] = { key: p.category, qty: 0, revenue: 0, cost: 0 });
      r.qty += p.qty; r.revenue += p.revenue; r.cost += p.cost;
    });

    return {
      from, to, group, sales, expenses,
      summary: { revenue, tax, discount, cost, units, exp, gross, net: gross - exp, count: sales.length, avg: sales.length ? revenue / sales.length : 0, unpaid },
      periods,
      products,
      categoriesAgg: Object.values(catMap).sort((a, b) => b.revenue - a.revenue),
      payments: groupBy(sales, s => s.payment, s => num(s.total)),
      customers: groupBy(sales, s => s.customer || 'Pelanggan tunai', s => num(s.total)).slice(0, 10),
      expenseCats: groupBy(expenses, e => e.category, e => num(e.amount))
    };
  }

  function pct(part, whole) { return whole ? (part / whole * 100).toFixed(1) + '%' : '-'; }

  function renderReport() {
    const sel = $('#reportRange').value;
    $('#reportFrom').style.display = $('#reportTo').style.display = sel === 'custom' ? '' : 'none';
    if (sel !== 'custom') { const r = reportRange(); $('#reportFrom').value = r.from; $('#reportTo').value = r.to; }

    const R = lastReport = buildReport();
    const S = R.summary;
    const st = state.settings;
    $('#rShopName').textContent = st.name;
    $('#rShopAddr').textContent = [st.address, st.phone].filter(Boolean).join(' · ');
    $('#rPeriod').textContent = R.from === R.to ? prettyDate(R.from) : `${prettyDate(R.from)} – ${prettyDate(R.to)}`;
    $('#rGenerated').textContent = 'Dijana: ' + new Date().toLocaleString('ms-MY');

    $('#rSales').textContent = money(S.revenue);
    $('#rCount').textContent = S.count;
    $('#rAvg').textContent = money(S.avg);
    $('#rUnits').textContent = Number(S.units.toFixed(2));
    $('#rCost').textContent = money(S.cost);
    $('#rGross').textContent = money(S.gross);
    $('#rExp').textContent = money(S.exp);
    $('#rNet').textContent = money(S.net);
    $('#rNet').classList.toggle('neg', S.net < 0);

    barChart($('#rChart'), R.periods.map(p => R.group === 'day' ? (parseDate(p.key).getDate() + '/' + (parseDate(p.key).getMonth() + 1)) : p.label), R.periods.map(p => p.revenue));

    const none = cols => `<tbody><tr><td colspan="${cols}" class="empty">Tiada data</td></tr></tbody>`;

    $('#rByProduct').innerHTML = `<thead><tr><th>#</th><th>Produk</th><th class="num">Unit</th><th class="num">Jualan</th><th class="num">Untung</th><th class="num">%</th></tr></thead>` +
      (R.products.length ? '<tbody>' + R.products.map((p, i) => `<tr><td>${i + 1}</td><td>${esc(p.name)}</td><td class="num">${Number(p.qty.toFixed(2))}</td><td class="num">${fmt(p.revenue)}</td><td class="num">${fmt(p.revenue - p.cost)}</td><td class="num">${pct(p.revenue, R.products.reduce((a, x) => a + x.revenue, 0))}</td></tr>`).join('') + '</tbody>' : none(6));

    $('#rByCategory').innerHTML = `<thead><tr><th>Kategori</th><th class="num">Unit</th><th class="num">Jualan</th><th class="num">Untung</th></tr></thead>` +
      (R.categoriesAgg.length ? '<tbody>' + R.categoriesAgg.map(c => `<tr><td>${esc(c.key)}</td><td class="num">${Number(c.qty.toFixed(2))}</td><td class="num">${fmt(c.revenue)}</td><td class="num">${fmt(c.revenue - c.cost)}</td></tr>`).join('') + '</tbody>' : none(4));

    $('#rByPayment').innerHTML = `<thead><tr><th>Kaedah</th><th class="num">Bil.</th><th class="num">Jumlah</th><th class="num">%</th></tr></thead>` +
      (R.payments.length ? '<tbody>' + R.payments.map(p => `<tr><td>${esc(p.key)}</td><td class="num">${p.count}</td><td class="num">${fmt(p.total)}</td><td class="num">${pct(p.total, S.revenue)}</td></tr>`).join('') + '</tbody>' : none(4));

    $('#rByCustomer').innerHTML = `<thead><tr><th>Pelanggan</th><th class="num">Bil.</th><th class="num">Jumlah</th></tr></thead>` +
      (R.customers.length ? '<tbody>' + R.customers.map(c => `<tr><td>${esc(c.key)}</td><td class="num">${c.count}</td><td class="num">${fmt(c.total)}</td></tr>`).join('') + '</tbody>' : none(3));

    $('#rByExpense').innerHTML = `<thead><tr><th>Kategori</th><th class="num">Bil.</th><th class="num">Jumlah</th></tr></thead>` +
      (R.expenseCats.length ? '<tbody>' + R.expenseCats.map(c => `<tr><td>${esc(c.key)}</td><td class="num">${c.count}</td><td class="num">${fmt(c.total)}</td></tr>`).join('') + `</tbody><tfoot><tr><td><b>Jumlah</b></td><td></td><td class="num"><b>${fmt(S.exp)}</b></td></tr></tfoot>` : none(3));

    const activePeriods = R.periods.filter(p => p.count || p.expenses);
    $('#rByPeriod').innerHTML = `<thead><tr><th>Tempoh</th><th class="num">Transaksi</th><th class="num">Jualan</th><th class="num">Untung Kasar</th><th class="num">Perbelanjaan</th><th class="num">Untung Bersih</th></tr></thead>` +
      (activePeriods.length ? '<tbody>' + activePeriods.map(p => `<tr><td>${esc(p.label)}</td><td class="num">${p.count}</td><td class="num">${fmt(p.revenue)}</td><td class="num">${fmt(p.gross)}</td><td class="num">${fmt(p.expenses)}</td><td class="num">${fmt(p.net)}</td></tr>`).join('') + '</tbody>' +
        `<tfoot><tr><td><b>Jumlah</b></td><td class="num"><b>${S.count}</b></td><td class="num"><b>${fmt(S.revenue)}</b></td><td class="num"><b>${fmt(S.gross)}</b></td><td class="num"><b>${fmt(S.exp)}</b></td><td class="num"><b>${fmt(S.net)}</b></td></tr></tfoot>` : none(6));

    $('#rTransactions').innerHTML = `<thead><tr><th>Invois</th><th>Tarikh</th><th>Pelanggan</th><th>Bayaran</th><th>Status</th><th class="num">Diskaun</th><th class="num">Jumlah</th></tr></thead>` +
      (R.sales.length ? '<tbody>' + R.sales.map(s => `<tr><td>${esc(s.invoice)}</td><td>${prettyDate(s.date)} ${esc(s.time || '')}</td><td>${esc(s.customer || '-')}</td><td>${esc(s.payment)}</td><td>${s.status === 'unpaid' ? 'Belum Dibayar' : 'Dibayar'}</td><td class="num">${fmt(s.discount)}</td><td class="num">${fmt(s.total)}</td></tr>`).join('') + '</tbody>' +
        `<tfoot><tr><td colspan="5"><b>Jumlah</b>${S.unpaid ? ` <span class="muted">(belum dibayar: ${money(S.unpaid)})</span>` : ''}</td><td class="num"><b>${fmt(S.discount)}</b></td><td class="num"><b>${fmt(S.revenue)}</b></td></tr></tfoot>` : none(7));
  }
  ['#reportRange', '#reportFrom', '#reportTo', '#reportGroup'].forEach(s => $(s).addEventListener('change', () => {
    if (s === '#reportFrom' || s === '#reportTo') $('#reportRange').value = 'custom';
    renderReport();
  }));

  $('#reportPrintBtn').addEventListener('click', () => {
    renderReport();
    $('#printArea').innerHTML = '';
    printWith('report', `Laporan-Jualan-${lastReport.from}_${lastReport.to}`);
  });

  function reportRows() {
    const R = lastReport || buildReport(), S = R.summary;
    const rows = [];
    rows.push(['LAPORAN JUALAN - ' + state.settings.name]);
    rows.push(['Tempoh', R.from, R.to]);
    rows.push(['Dijana', new Date().toLocaleString('ms-MY')]);
    rows.push([]);
    rows.push(['RINGKASAN']);
    [['Jumlah Jualan', S.revenue], ['Bilangan Transaksi', S.count], ['Purata Setiap Transaksi', round2(S.avg)], ['Unit Terjual', S.units],
      ['Jumlah Diskaun', S.discount], ['Cukai/Caj', S.tax], ['Kos Barang', S.cost], ['Untung Kasar', S.gross],
      ['Perbelanjaan', S.exp], ['Untung Bersih', S.net], ['Belum Dibayar', S.unpaid]]
      .forEach(([k, v]) => rows.push([k, typeof v === 'number' ? round2(v) : v]));
    rows.push([]);
    rows.push(['IKUT TEMPOH']);
    rows.push(['Tempoh', 'Transaksi', 'Jualan', 'Untung Kasar', 'Perbelanjaan', 'Untung Bersih']);
    R.periods.forEach(p => rows.push([p.label, p.count, round2(p.revenue), round2(p.gross), round2(p.expenses), round2(p.net)]));
    rows.push([]);
    rows.push(['IKUT PRODUK']);
    rows.push(['Produk', 'Kategori', 'Unit', 'Jualan', 'Kos', 'Untung']);
    R.products.forEach(p => rows.push([p.name, p.category, p.qty, round2(p.revenue), round2(p.cost), round2(p.revenue - p.cost)]));
    rows.push([]);
    rows.push(['IKUT KATEGORI']);
    rows.push(['Kategori', 'Unit', 'Jualan', 'Untung']);
    R.categoriesAgg.forEach(c => rows.push([c.key, c.qty, round2(c.revenue), round2(c.revenue - c.cost)]));
    rows.push([]);
    rows.push(['IKUT KAEDAH BAYARAN']);
    rows.push(['Kaedah', 'Bilangan', 'Jumlah']);
    R.payments.forEach(p => rows.push([p.key, p.count, round2(p.total)]));
    rows.push([]);
    rows.push(['PERBELANJAAN']);
    rows.push(['Tarikh', 'Kategori', 'Keterangan', 'Amaun']);
    R.expenses.forEach(e => rows.push([e.date, e.category, e.description, e.amount]));
    rows.push([]);
    rows.push(['SENARAI TRANSAKSI']);
    rows.push(['Invois', 'Tarikh', 'Masa', 'Pelanggan', 'Bayaran', 'Status', 'Subjumlah', 'Diskaun', 'Cukai', 'Jumlah']);
    R.sales.forEach(s => rows.push([s.invoice, s.date, s.time, s.customer, s.payment, s.status === 'unpaid' ? 'Belum Dibayar' : 'Dibayar', s.subtotal, s.discount, s.tax, s.total]));
    return rows;
  }

  $('#reportCsvBtn').addEventListener('click', () => {
    const R = lastReport || buildReport();
    download(`laporan-jualan-${R.from}_${R.to}.csv`, toCSV(reportRows()), 'text/csv;charset=utf-8');
  });

  $('#reportXlsBtn').addEventListener('click', () => {
    const R = lastReport || buildReport();
    const rows = reportRows();
    const sectionTitles = new Set(['RINGKASAN', 'IKUT TEMPOH', 'IKUT PRODUK', 'IKUT KATEGORI', 'IKUT KAEDAH BAYARAN', 'PERBELANJAAN', 'SENARAI TRANSAKSI']);
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="UTF-8">
      <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Laporan</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
      </head><body><table border="1">${rows.map((r, i) => {
        const bold = i === 0 || sectionTitles.has(r[0]);
        return '<tr>' + (r.length ? r.map(v => `<td${typeof v === 'number' ? ' style="mso-number-format:\'0.00\'"' : ''}>${bold ? '<b>' : ''}${esc(v)}${bold ? '</b>' : ''}</td>`).join('') : '<td></td>') + '</tr>';
      }).join('')}</table></body></html>`;
    download(`laporan-jualan-${R.from}_${R.to}.xls`, html, 'application/vnd.ms-excel');
  });

  /* ---------------- Settings ---------------- */
  function renderSettings() {
    const st = state.settings;
    $('#setName').value = st.name;
    $('#setAddr').value = st.address;
    $('#setPhone').value = st.phone;
    $('#setCurrency').value = st.currency;
    $('#setPrefix').value = st.prefix;
    $('#setLowStock').value = st.lowStock;
    $('#setFooter').value = st.footer;
    $('#setEmail').value = st.email;
    $('#setRegNo').value = st.regNo;
    $('#setBankName').value = st.bankName;
    $('#setBankAcc').value = st.bankAcc;
    $('#setBankHolder').value = st.bankHolder;
    $('#setTerms').value = st.terms;
    $('#setInvoiceNotes').value = st.invoiceNotes;
    renderLogo();
    const size = new Blob([localStorage.getItem(STORAGE_KEY) || '']).size;
    $('#storageInfo').textContent = (storageOK ? '✅ Storan aktif · ' : '⚠️ Storan DISEKAT, data tidak disimpan · ') + `${state.sales.length} jualan · ${state.products.length} produk · ${state.customers.length} pelanggan · ${state.expenses.length} perbelanjaan · ${(size / 1024).toFixed(1)} KB digunakan`;
  }
  $('#settingsForm').addEventListener('submit', e => {
    e.preventDefault();
    Object.assign(state.settings, {
      name: $('#setName').value.trim() || DEFAULT_SETTINGS.name,
      address: $('#setAddr').value.trim(),
      phone: $('#setPhone').value.trim(),
      currency: $('#setCurrency').value.trim() || 'RM',
      prefix: $('#setPrefix').value.trim() || 'INV',
      lowStock: num($('#setLowStock').value),
      footer: $('#setFooter').value.trim(),
      email: $('#setEmail').value.trim(),
      regNo: $('#setRegNo').value.trim(),
      bankName: $('#setBankName').value.trim(),
      bankAcc: $('#setBankAcc').value.trim(),
      bankHolder: $('#setBankHolder').value.trim(),
      terms: Math.max(0, num($('#setTerms').value)),
      invoiceNotes: $('#setInvoiceNotes').value.trim()
    });
    save(); refreshBrand(); toast('Tetapan disimpan ✔');
  });

  function renderLogo() {
    const box = $('#logoPreview');
    if (state.settings.logo) {
      box.innerHTML = '';
      const img = new Image(); img.src = state.settings.logo; img.alt = 'Logo';
      box.appendChild(img);
    } else box.textContent = 'Tiada logo';
  }
  $('#setLogo').addEventListener('change', e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\//.test(file.type)) return toast('Sila pilih fail gambar', true);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // kecilkan logo supaya storan tidak penuh
        const max = 300, k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        state.settings.logo = c.toDataURL('image/png');
        save(); renderLogo(); toast('Logo disimpan ✔');
      };
      img.onerror = () => toast('Gambar tidak dapat dibaca', true);
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
  $('#removeLogoBtn').addEventListener('click', () => { state.settings.logo = ''; save(); renderLogo(); toast('Logo dibuang'); });

  function backupFile() {
    const json = JSON.stringify({ app: 'rekod-jualan', version: 1, exportedAt: new Date().toISOString(), ...state }, null, 2);
    return new File([json], `sandaran-rekod-jualan-${isoDate(new Date())}.json`, { type: 'application/json' });
  }
  $('#backupBtn').addEventListener('click', () => {
    const f = backupFile();
    downloadFile(f);
    toast('Sandaran dimuat turun: ' + f.name);
  });
  // Kongsi sandaran (AirDrop, WhatsApp, emel...) untuk pindah data ke peranti lain
  $('#shareBackupBtn').addEventListener('click', async () => {
    const f = backupFile();
    const r = await shareFile(f, 'Sandaran data Rekod Jualan');
    if (r === 'retry') toast('Ketik butang sekali lagi untuk kongsi.');
  });

  $('#restoreFile').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!data || !Array.isArray(data.sales)) throw new Error('Format fail tidak sah');
        if (!confirm(`Pulihkan sandaran ini? (${data.sales.length} jualan)\nData semasa akan digantikan.`)) return;
        state = normalize(data);
        save(); refreshBrand(); renderSettings(); resetSaleForm();
        toast('Data berjaya dipulihkan ✔');
      } catch (err) {
        toast('Gagal memulihkan: ' + err.message, true);
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  });

  $('#wipeBtn').addEventListener('click', () => {
    if (!confirm('Padam SEMUA data? Tindakan ini tidak boleh diundur.\nDisyorkan muat turun sandaran dahulu.')) return;
    if (prompt('Taip PADAM untuk sahkan') !== 'PADAM') return toast('Dibatalkan');
    state = emptyState();
    save(); refreshBrand(); renderSettings(); resetSaleForm();
    toast('Semua data dipadam');
  });

  $('#sampleBtn').addEventListener('click', () => {
    if (state.sales.length && !confirm('Data contoh akan ditambah kepada data sedia ada. Teruskan?')) return;
    addSampleData();
    save(); refreshBrand(); renderSettings(); resetSaleForm();
    toast('Data contoh ditambah ✔');
  });

  function addSampleData() {
    const prods = [
      ['NL01', 'Nasi Lemak Biasa', 'Makanan', 1.8, 3.5, 200],
      ['NL02', 'Nasi Lemak Ayam', 'Makanan', 4.5, 8, 150],
      ['MG01', 'Mee Goreng', 'Makanan', 2.5, 6, 120],
      ['RC01', 'Roti Canai', 'Makanan', 0.6, 1.5, 300],
      ['TT01', 'Teh Tarik', 'Minuman', 0.8, 2.5, 400],
      ['KO01', 'Kopi O', 'Minuman', 0.5, 2, 400],
      ['ML01', 'Milo Ais', 'Minuman', 1.2, 3.5, 250],
      ['KE01', 'Kek Coklat (potong)', 'Pencuci Mulut', 2, 5, 4],
      ['KU01', 'Kuih Muih (3 biji)', 'Pencuci Mulut', 0.9, 2, 80]
    ].map(([sku, name, category, cost, price, stock]) => {
      let p = state.products.find(x => x.sku === sku);
      if (!p) { p = { id: uid(), sku, name, category, cost, price, stock, trackStock: true }; state.products.push(p); }
      return p;
    });
    ['Ahmad Faizal', 'Siti Nurhaliza', 'Kumar Raj', 'Lim Wei Ming', 'Nur Aisyah'].forEach(name => {
      if (!state.customers.some(c => c.name === name)) state.customers.push({ id: uid(), name, phone: '01' + Math.floor(10000000 + Math.random() * 89999999), email: '', notes: '' });
    });
    const pays = ['Tunai', 'Tunai', 'Tunai', 'QR Pay', 'E-Wallet', 'Kad Debit/Kredit', 'Pindahan Bank'];
    const today = new Date();
    for (let d = 59; d >= 0; d--) {
      const date = isoDate(addDays(today, -d));
      const n = 2 + Math.floor(Math.random() * 6);
      for (let k = 0; k < n; k++) {
        const items = [];
        const cnt = 1 + Math.floor(Math.random() * 3);
        for (let j = 0; j < cnt; j++) {
          const p = prods[Math.floor(Math.random() * prods.length)];
          if (items.some(i => i.productId === p.id)) continue;
          items.push({ productId: p.id, name: p.name, category: p.category, price: p.price, cost: p.cost, qty: 1 + Math.floor(Math.random() * 4) });
        }
        const subtotal = round2(items.reduce((a, i) => a + i.price * i.qty, 0));
        const discount = Math.random() < 0.1 ? 1 : 0;
        const customer = Math.random() < 0.35 ? state.customers[Math.floor(Math.random() * state.customers.length)].name : '';
        const payment = pays[Math.floor(Math.random() * pays.length)];
        state.counter += 1;
        state.sales.push({
          id: uid(), invoice: `${state.settings.prefix}-${String(state.counter).padStart(5, '0')}`,
          date, time: String(7 + Math.floor(Math.random() * 13)).padStart(2, '0') + ':' + String(Math.floor(Math.random() * 60)).padStart(2, '0'),
          customer, payment, status: customer && Math.random() < 0.1 ? 'unpaid' : 'paid', items,
          subtotal, discount, taxRate: 0, tax: 0, total: round2(subtotal - discount), notes: '', createdAt: Date.now(), updatedAt: Date.now()
        });
      }
      if (d % 7 === 0) state.expenses.push({ id: uid(), date, category: 'Bahan Mentah', description: 'Beli bahan mingguan', amount: round2(150 + Math.random() * 100) });
      if (d === 30 || d === 0) state.expenses.push({ id: uid(), date, category: 'Sewa', description: 'Sewa kedai', amount: 800 });
      if (d === 25) state.expenses.push({ id: uid(), date, category: 'Utiliti', description: 'Bil elektrik & air', amount: 210.5 });
    }
  }

  /* ---------------- Init ---------------- */
  function init() {
    $('#todayLabel').textContent = new Date().toLocaleDateString('ms-MY', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    $('#expenseMonth').value = isoDate(new Date()).slice(0, 7);
    refreshBrand();
    resetSaleForm();
    showPage('dashboard');
    if (!storageOK) showStorageWarning();
    // Minta browser jangan padam data secara automatik (cth. bila ruang storan peranti rendah)
    if (storageOK && navigator.storage && navigator.storage.persist) {
      navigator.storage.persisted().then(p => p || navigator.storage.persist()).catch(() => {});
    }
  }
  init();

  // Daftar service worker (untuk pasang di skrin utama & guna tanpa internet)
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(err => console.warn('SW gagal', err));
  }

  // Ekspot untuk ujian
  window.RekodJualan = { get state() { return state; } };
})();
