/* AHRMS frontend - የApps Script Web App URL ን እዚህ ይለጥፉ */
const API = "https://script.google.com/macros/s/AKfycbyU84kzI_x8JAaagr3Ky1TtzFHEdj123CmKO2oWH2tIwQcfxIC5G69x9Y-XTslzFWJ7/exec";
const ORG_AM = "አወሊያ ዕርዳታና ልማት ድርጅት", ORG_EN = "Awolia Relief & Development Organization";
let T = localStorage.getItem('t'), ME = null, D = [], S = {}, charts = [];
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt = n => Math.round(n).toLocaleString('en-US');
const toast = m => { const t = $('#toast'); t.textContent = m; t.style.display = 'block'; setTimeout(() => t.style.display = 'none', 3000); };

async function call(action, data) {
  const r = await fetch(API, {method:'POST', body: JSON.stringify({action, token:T, data})});
  const j = await r.json();
  if (!j.ok) { if (j.auth) logout(); throw new Error(j.error); }
  return j;
}
function logout() { localStorage.removeItem('t'); T = null; $('#app').hidden = true; $('#login').hidden = false; }

// ---------- ቀንና ዕድሜ ----------
function toEth(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
  const jdn = d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  const r = (jdn - 1723856) % 1461, n = r % 365 + 365 * Math.floor(r / 1460);
  return (n % 30 + 1) + '/' + (Math.floor(n / 30) + 1) + '/' + (4 * Math.floor((jdn - 1723856) / 1461) + Math.floor(r / 365) - Math.floor(r / 1460));
}
const age = dob => { if (!dob) return ''; const b = new Date(dob), t = new Date(); let a = t.getFullYear() - b.getFullYear(); if (t < new Date(t.getFullYear(), b.getMonth(), b.getDate())) a--; return a; };
const expTxt = m => Math.floor(m / 12) + ' ዓመት ' + (m % 12) + ' ወር';

// ---------- መግቢያ ----------
$('#lb').onclick = async () => {
  try {
    $('#le').textContent = '';
    const r = await call('login', {u: $('#lu').value.trim(), p: $('#lp').value});
    T = r.token; localStorage.setItem('t', T); start();
  } catch (e) { $('#le').textContent = e.message; }
};
$('#lp').onkeydown = e => { if (e.key === 'Enter') $('#lb').click(); };
$('#out').onclick = logout;
document.querySelectorAll('nav a').forEach(a => a.onclick = () => {
  document.querySelectorAll('nav a').forEach(x => x.classList.toggle('on', x === a));
  document.querySelectorAll('.pg').forEach(p => p.hidden = p.id !== a.dataset.p);
  if (a.dataset.p === 'usr') loadAdmin();
});

async function start() {
  try {
    const r = await call('init');
    ME = r.me; S = r.settings; D = r.emps;
    $('#login').hidden = true; $('#app').hidden = false;
    $('#who').textContent = ME.u + ' (' + ME.role + ')';
    $('#navSet').hidden = $('#navUsr').hidden = ME.role !== 'HR_MANAGER';
    $('#add').hidden = $('#pids').hidden = !['HR_MANAGER', 'HR'].includes(ME.role);
    buildFilters(); buildSettings(); render();
  } catch (e) { if (T) toast(e.message); }
}
if (T) start();

// ---------- ዋና ገጽ ----------
const count = (arr, k) => arr.reduce((o, e) => (o[e[k] || '—'] = (o[e[k] || '—'] || 0) + 1, o), {});
function pie(id, obj) {
  const c = new Chart($(id), {type:'pie', data:{labels:Object.keys(obj), datasets:[{data:Object.values(obj), backgroundColor:['#14532d','#b8892b','#3b7a57','#8a6d3b','#6aa386','#d3b26a','#2f4f3e','#a3c9b1','#7a5c1e','#506b5a','#c9d8cf']}]}, options:{plugins:{legend:{position:'bottom'}}}});
  charts.push(c);
}
function renderHome() {
  charts.forEach(c => c.destroy()); charts = [];
  const sal = D.filter(e => e.sal), pay = sal.reduce((a, e) => a + e.sal.gross, 0);
  $('#stats').innerHTML = `<div><b>${D.length}</b><span>ጠቅላላ ሠራተኛ</span></div>` + (sal.length ? `<div><b>${fmt(pay)} ብር</b><span>ወርሃዊ የደመወዝ ወጪ</span></div><div><b>${fmt(pay / sal.length)} ብር</b><span>አማካይ ደመወዝ</span></div>` : '');
  pie('#c1', count(D, 'branch')); pie('#c2', count(D, 'gender')); pie('#c3', count(D, 'education'));
  const cats = S.categories || [], br = [...new Set(D.map(e => e.branch))];
  let h = '<tr><th>ቅርንጫፍ</th>' + cats.map(c => `<th>${esc(c)} ወ</th><th>${esc(c)} ሴ</th>`).join('') + '<th>ድምር</th></tr>';
  const tot = {};
  br.forEach(b => {
    const rs = D.filter(e => e.branch === b); h += `<tr><td>${esc(b)}</td>`;
    cats.forEach(c => ['ወንድ', 'ሴት'].forEach(g => { const n = rs.filter(e => e.category === c && e.gender === g).length; tot[c + g] = (tot[c + g] || 0) + n; h += `<td>${n}</td>`; }));
    h += `<td><b>${rs.length}</b></td></tr>`;
  });
  h += '<tr><th>ድምር</th>' + cats.map(c => `<th>${tot[c + 'ወንድ'] || 0}</th><th>${tot[c + 'ሴት'] || 0}</th>`).join('') + `<th>${D.length}</th></tr>`;
  $('#tot').innerHTML = h;
  const now = Date.now(), al = [];
  D.forEach(e => {
    if (e.expiryDate && (new Date(e.expiryDate) - now) / 864e5 <= 60) al.push(`የ${esc(e.nameEn)} (${esc(e.empNo)}) መታወቂያ ${e.expiryDate} ያበቃል`);
    if (e.dob && age(e.dob) >= S.retireAge - 2) al.push(`${esc(e.nameEn)} ለጡረታ ተቃርበዋል (ዕድሜ ${age(e.dob)})`);
  });
  $('#alerts').innerHTML = al.map(a => `<div class="al">${a}</div>`).join('') || '<p class="note">ምንም ማስጠንቀቂያ የለም።</p>';
}

// ---------- ሠራተኞች ዝርዝርና ማጣሪያ ----------
const opt = (a, ph) => `<option value="">${ph}</option>` + a.map(x => `<option>${esc(x)}</option>`).join('');
function buildFilters() {
  $('#fb').innerHTML = opt((S.branches || []).map(b => b.n), 'ሁሉም ቅርንጫፍ');
  $('#fp').innerHTML = opt(Object.keys(S.pos || {}), 'ሁሉም መደብ');
  $('#fg').innerHTML = opt(['ወንድ', 'ሴት'], 'ሁለቱም ፆታ');
  $('#fe').innerHTML = opt(Object.keys(S.edu || {}), 'ሁሉም ትምህርት');
  document.querySelectorAll('.bar input,.bar select').forEach(i => i.oninput = renderList);
}
function filtered() {
  const v = id => $(id).value.trim(), q = v('#fq').toLowerCase(), n = id => v(id) === '' ? null : +v(id);
  return D.filter(e =>
    (!q || (e.nameAm + e.nameEn + e.empNo).toLowerCase().includes(q)) &&
    (!v('#fb') || e.branch === v('#fb')) && (!v('#fp') || e.position === v('#fp')) &&
    (!v('#fg') || e.gender === v('#fg')) && (!v('#fe') || e.education === v('#fe')) &&
    (!v('#ff') || (e.field || '').toLowerCase().includes(v('#ff').toLowerCase())) &&
    (n('#fa') === null || age(e.dob) >= n('#fa')) &&
    (n('#fh1') === null || +(e.hireDate || '0').slice(0, 4) >= n('#fh1')) && (n('#fh2') === null || +(e.hireDate || '9999').slice(0, 4) <= n('#fh2')) &&
    (n('#fs1') === null || (e.sal && e.sal.gross >= n('#fs1'))) && (n('#fs2') === null || (e.sal && e.sal.gross <= n('#fs2'))));
}
function renderList() {
  const r = filtered(), canEdit = ['HR_MANAGER', 'HR'].includes(ME.role), sal = D.some(e => e.sal);
  $('#cnt').textContent = r.length + ' ሠራተኛ';
  $('#tb').innerHTML = '<tr><th></th><th>ቁጥር</th><th>ስም</th><th>ፆታ</th><th>ዕድሜ</th><th>ቅርንጫፍ</th><th>መደብ</th><th>ልምድ</th>' + (sal ? '<th>ጠቅላላ ደመወዝ</th><th>የተጣራ</th>' : '') + '<th></th></tr>' +
    r.map(e => `<tr><td><input type="checkbox" class="sel" value="${e.id}"></td><td>${esc(e.empNo)}</td><td>${esc(e.nameAm || e.nameEn)}<br><small>${esc(e.nameEn)}</small></td><td>${esc(e.gender)}</td><td>${age(e.dob)}</td><td>${esc(e.branch)}</td><td>${esc(e.position)}</td><td>${expTxt(e.exp)}</td>` +
      (sal ? `<td>${fmt(e.sal.gross)}</td><td>${fmt(e.sal.net)}</td>` : '') +
      `<td><button class="a" onclick="showId('${e.id}')">ID</button>` + (canEdit ? `<button class="a" onclick="edit('${e.id}')">አርም</button><button class="a" onclick="del('${e.id}')">ሰርዝ</button>` : '') + '</td></tr>').join('');
}
function render() { renderHome(); renderList(); }
$('#csv').onclick = () => {
  const r = filtered(), cols = ['empNo', 'nameAm', 'nameEn', 'gender', 'dob', 'nationality', 'phone', 'subCity', 'woreda', 'houseNo', 'education', 'field', 'branch', 'category', 'position', 'hireDate'];
  const sal = r.some(e => e.sal), head = cols.concat(sal ? ['gross', 'pension', 'tax', 'net'] : []);
  const rows = r.map(e => cols.map(c => e[c]).concat(sal ? [e.sal.gross, e.sal.pension, e.sal.tax, e.sal.net] : []));
  const csv = '\ufeff' + [head, ...rows].map(x => x.map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], {type:'text/csv'})); a.download = 'employees.csv'; a.click();
};

// ---------- ምዝገባ / ማረም ----------
const FIELDS = [['nameAm', 'ስም (አማርኛ)'], ['nameEn', 'Name (English) *'], ['gender', 'ፆታ *', 'g'], ['dob', 'የትውልድ ቀን', 'date'], ['nationality', 'ዜግነት'], ['phone', 'ስልክ'], ['subCity', 'ክ/ከተማ'], ['woreda', 'ወረዳ'], ['houseNo', 'የቤት ቁጥር'], ['education', 'የትምህርት ደረጃ *', 'edu'], ['field', 'የሙያ መስክ'], ['branch', 'ቅርንጫፍ *', 'br'], ['category', 'ምድብ', 'cat'], ['position', 'የሥራ መደብ *', 'pos'], ['hireDate', 'የቅጥር ቀን *', 'date']];
function edit(id) {
  const e = D.find(x => x.id === id) || {};
  const lists = {g: ['ወንድ', 'ሴት'], edu: Object.keys(S.edu), br: S.branches.map(b => b.n), cat: S.categories};
  $('#df').innerHTML = `<h3>${id ? 'መረጃ ማረም' : 'አዲስ ሠራተኛ'}</h3><div class="g">` + FIELDS.map(([k, l, t]) => {
    const v = esc(e[k] || '');
    if (lists[t]) return `<label>${l}<select name="${k}">${opt(lists[t], '— ምረጥ —').replace(`<option>${v}</option>`, `<option selected>${v}</option>`)}</select></label>`;
    if (t === 'pos') return `<label>${l}<input name="${k}" list="pl" value="${v}"><datalist id="pl">${Object.keys(S.pos).map(p => `<option>${esc(p)}</option>`).join('')}</datalist></label>`;
    return `<label>${l}<input name="${k}" type="${t || 'text'}" value="${v}"></label>`;
  }).join('') + `<label>ፎቶ<input type="file" id="ph" accept="image/*"></label></div><div class="bar"><button type="button" class="pri" id="sv">አስቀምጥ</button><button type="button" id="cl">ሰርዝ</button></div><p class="err" id="de"></p>`;
  $('#dlg').showModal();
  $('#cl').onclick = () => $('#dlg').close();
  $('#sv').onclick = async () => {
    const d = {id: e.id || ''}; new FormData($('#df')).forEach((v, k) => { if (k !== 'ph') d[k] = String(v).trim(); });
    try {
      const f = $('#ph').files[0]; if (f) d.photoData = await shrink(f);
      $('#sv').disabled = true; await call('save', d); $('#dlg').close(); toast('ተቀምጧል'); start();
    } catch (er) { $('#de').textContent = er.message; $('#sv').disabled = false; }
  };
}
$('#add').onclick = () => edit('');
async function del(id) { if (!confirm('ይህ ሠራተኛ ይሰረዝ?')) return; try { await call('del', {id}); toast('ተሰርዟል'); start(); } catch (e) { toast(e.message); } }
function shrink(file) {
  return new Promise((res, rej) => {
    const img = new Image(); img.onerror = () => rej(new Error('ፎቶው አልተነበበም'));
    img.onload = () => { const s = Math.min(1, 400 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width * s; c.height = img.height * s; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .8)); };
    img.src = URL.createObjectURL(file);
  });
}

// ---------- መታወቂያ (Visa card size: 85.6 x 54 mm) ----------
const ph = e => e.photo ? `https://drive.google.com/thumbnail?id=${e.photo}&sz=w300` : 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 5"><rect width="4" height="5" fill="#ddd"/></svg>');
function cardHTML(e) {
  return `<div class="card"><div class="hd"><img src="logo.png" alt="" onerror="this.remove()"><div><b>${ORG_AM}</b><small>${ORG_EN}</small></div></div>
  <div class="bd"><img class="ph" src="${ph(e)}" alt=""><div><div class="nm">${esc(e.nameAm || '')}</div><div class="en">${esc(e.nameEn)}</div>
  <p><b>መደብ/Position:</b> ${esc(e.position)}</p><p><b>ቅርንጫፍ/Branch:</b> ${esc(e.branch)}</p><p><b>ID No:</b> ${esc(e.empNo)}</p></div></div>
  <div class="ft">EMPLOYEE ID CARD · የሠራተኛ መታወቂያ</div></div>
  <div class="card bk"><div class="hd"><div><b>${ORG_AM}</b><small>${ORG_EN}</small></div></div>
  <div class="bd"><div style="flex:1"><p><b>ዜግነት:</b> ${esc(e.nationality || '')}</p><p><b>አድራሻ:</b> ${esc([e.subCity, e.woreda && 'ወረዳ ' + e.woreda, e.houseNo && 'የቤት ቁ. ' + e.houseNo].filter(Boolean).join(', '))}</p><p><b>ስልክ:</b> ${esc(e.phone || '')}</p>
  <p><b>የተሰጠ:</b> ${toEth(e.issueDate)} (${esc(e.issueDate)})</p><p><b>የሚያበቃ:</b> ${toEth(e.expiryDate)} (${esc(e.expiryDate)})</p></div>
  <div class="qr" data-q="AHRMS|${esc(e.empNo)}|${esc(e.nameEn)}"></div></div>
  <div class="ft">ይህ መታወቂያ ሲገኝ ለድርጅቱ ይመለስ / If found, please return</div></div>`;
}
function qrs(root) { root.querySelectorAll('.qr').forEach(q => new QRCode(q, {text: q.dataset.q, width: 128, height: 128, correctLevel: QRCode.CorrectLevel.M})); }
function showId(id) { const e = D.find(x => x.id === id); $('#idv').innerHTML = `<div class="cards">${cardHTML(e)}</div>`; qrs($('#idv')); $('#idd').dataset.id = id; $('#idd').showModal(); }
$('#idc').onclick = () => $('#idd').close();
function printCards(list) { $('#printArea').innerHTML = list.map(cardHTML).join(''); qrs($('#printArea')); setTimeout(() => window.print(), 600); }
$('#idp').onclick = () => { $('#idd').close(); printCards([D.find(x => x.id === $('#idd').dataset.id)]); };
$('#pids').onclick = () => { const ids = [...document.querySelectorAll('.sel:checked')].map(c => c.value); if (!ids.length) return toast('ሠራተኞችን ይምረጡ'); printCards(D.filter(e => ids.includes(e.id))); };

// ---------- Settings ----------
const toLines = (o, f) => Object.entries(o).map(f).join('\n');
function buildSettings() {
  if (ME.role !== 'HR_MANAGER') return;
  const n = (k, l) => `<label>${l}<input id="s_${k}" type="number" value="${S[k]}"></label>`;
  $('#sf').innerHTML = n('perYear', 'ለአንድ ዓመት ልምድ ጭማሪ (ብር)') + n('maxYears', 'ከፍተኛ የልምድ ዓመት') + n('housing', 'የቤት አበል') + n('transport', 'የትራንስፖርት አበል') + n('pension', 'ጡረታ %') + n('tax', 'ታክስ %') + n('idYears', 'የመታወቂያ ቆይታ (ዓመት)') + n('retireAge', 'የጡረታ ዕድሜ') +
    `<label>መነሻ ደመወዝ በትምህርት (ስም=ብር)<textarea id="s_edu">${toLines(S.edu, ([k, v]) => k + '=' + v)}</textarea></label>
     <label>ተጨማሪ በሥራ መደብ (ስም=ብር)<textarea id="s_pos">${toLines(S.pos, ([k, v]) => k + '=' + v)}</textarea></label>
     <label>ቅርንጫፎች (ኮድ=ስም)<textarea id="s_br">${S.branches.map(b => b.c + '=' + b.n).join('\n')}</textarea></label>
     <label>ምድቦች (በመስመር)<textarea id="s_cat">${S.categories.join('\n')}</textarea></label>`;
}
const kv = t => t.split('\n').map(l => l.split('=')).filter(a => a.length > 1 && a[0].trim());
$('#ss').onclick = async () => {
  const o = {}; ['perYear', 'maxYears', 'housing', 'transport', 'pension', 'tax', 'idYears', 'retireAge'].forEach(k => o[k] = +$('#s_' + k).value || 0);
  o.edu = Object.fromEntries(kv($('#s_edu').value).map(([k, v]) => [k.trim(), +v || 0]));
  o.pos = Object.fromEntries(kv($('#s_pos').value).map(([k, v]) => [k.trim(), +v || 0]));
  o.branches = kv($('#s_br').value).map(([c, n]) => ({c: c.trim(), n: n.trim()}));
  o.categories = $('#s_cat').value.split('\n').map(x => x.trim()).filter(Boolean);
  try { await call('saveSettings', o); toast('ተቀምጧል'); start(); } catch (e) { toast(e.message); }
};

// ---------- PDF ሪፖርት (የተጣራውን ዝርዝር ያትማል) ----------
$('#prt').onclick = () => {
  const r = filtered(), sal = r.some(e => e.sal), t = new Date(), iso = t.toISOString().slice(0, 10);
  const sum = k => r.reduce((a, e) => a + (e.sal ? e.sal[k] : 0), 0);
  $('#printArea').className = 'rpt';
  $('#printArea').innerHTML = `<h2>${ORG_AM} - የሠራተኞች ሪፖርት</h2><p>ቀን: ${toEth(iso)} (${iso}) · ጠቅላላ: ${r.length} ሠራተኛ</p><table><tr><th>#</th><th>ቁጥር</th><th>ስም</th><th>ፆታ</th><th>ዕድሜ</th><th>ቅርንጫፍ</th><th>መደብ</th><th>ትምህርት</th><th>ልምድ</th>${sal ? '<th>ጠቅላላ</th><th>ጡረታ</th><th>ታክስ</th><th>የተጣራ</th>' : ''}</tr>` +
    r.map((e, i) => `<tr><td>${i + 1}</td><td>${esc(e.empNo)}</td><td>${esc(e.nameAm || e.nameEn)} ${e.nameAm ? '/ ' + esc(e.nameEn) : ''}</td><td>${esc(e.gender)}</td><td>${age(e.dob)}</td><td>${esc(e.branch)}</td><td>${esc(e.position)}</td><td>${esc(e.education)}</td><td>${expTxt(e.exp)}</td>` + (sal ? `<td>${fmt(e.sal.gross)}</td><td>${fmt(e.sal.pension)}</td><td>${fmt(e.sal.tax)}</td><td>${fmt(e.sal.net)}</td>` : '') + '</tr>').join('') +
    (sal ? `<tr><th colspan="9">ድምር</th><th>${fmt(sum('gross'))}</th><th>${fmt(sum('pension'))}</th><th>${fmt(sum('tax'))}</th><th>${fmt(sum('net'))}</th></tr>` : '') +
    `</table><div class="sg"><span>አዘጋጅ: ${esc(ME.u)} ፊርማ: ________</span><span>አጽዳቂ: ____________ ፊርማ: ________</span></div>`;
  const st = document.createElement('style'); st.textContent = '@page{size:A4 landscape;margin:10mm}'; document.head.appendChild(st);
  window.addEventListener('afterprint', () => { st.remove(); $('#printArea').className = ''; }, {once: true});
  setTimeout(() => window.print(), 300);
};
// card printing must reset report layout
const _pc = printCards; printCards = l => { $('#printArea').className = ''; _pc(l); };

// ---------- ተጠቃሚዎችና የለውጥ ታሪክ ----------
async function loadAdmin() {
  try {
    const [u, l] = await Promise.all([call('users'), call('logs')]);
    $('#ut').innerHTML = '<tr><th>ተጠቃሚ</th><th>ሚና</th><th>ቅርንጫፍ</th><th></th></tr>' + u.users.map(x =>
      `<tr><td>${esc(x.u)}</td><td>${esc(x.role)}</td><td>${esc(x.branch)}</td><td><button class="a" onclick='userForm(${JSON.stringify(x)})'>አርም</button><button class="a" onclick="delUser('${esc(x.u)}')">ሰርዝ</button></td></tr>`).join('');
    $('#lt').innerHTML = '<tr><th>ጊዜ</th><th>ተጠቃሚ</th><th>ድርጊት</th><th>ዝርዝር</th></tr>' + l.logs.map(x => '<tr>' + x.map(c => `<td style="white-space:normal;max-width:480px;word-break:break-word">${esc(c)}</td>`).join('') + '</tr>').join('');
  } catch (e) { toast(e.message); }
}
function userForm(x) {
  x = x || {}; const isNew = !x.u;
  $('#df').innerHTML = `<h3>${isNew ? 'አዲስ ተጠቃሚ' : 'ተጠቃሚ ማረም'}</h3><div class="g">
    <label>የተጠቃሚ ስም<input name="u" value="${esc(x.u || '')}" ${isNew ? '' : 'readonly'}></label>
    <label>የይለፍ ቃል${isNew ? '' : ' (ባዶ ከተተወ አይቀየርም)'}<input name="p" type="password" autocomplete="new-password"></label>
    <label>ሚና<select name="role">${['HR_MANAGER', 'HR', 'FINANCE', 'BRANCH'].map(r => `<option ${r === x.role ? 'selected' : ''}>${r}</option>`).join('')}</select></label>
    <label>ቅርንጫፍ (ለBRANCH ብቻ)<select name="branch">${opt(S.branches.map(b => b.n), '—').replace(`<option>${esc(x.branch || '')}</option>`, `<option selected>${esc(x.branch || '')}</option>`)}</select></label></div>
    <div class="bar"><button type="button" class="pri" id="usv">አስቀምጥ</button><button type="button" id="ucl">ሰርዝ</button></div><p class="err" id="de"></p>`;
  $('#dlg').showModal(); $('#ucl').onclick = () => $('#dlg').close();
  $('#usv').onclick = async () => {
    const f = new FormData($('#df'));
    try { await call('saveUser', {u: f.get('u'), p: f.get('p'), role: f.get('role'), branch: f.get('branch')}); $('#dlg').close(); toast('ተቀምጧል'); loadAdmin(); }
    catch (e) { $('#de').textContent = e.message; }
  };
}
$('#uadd').onclick = () => userForm();
async function delUser(u) { if (!confirm(u + ' ይሰረዝ?')) return; try { await call('delUser', {u}); toast('ተሰርዟል'); loadAdmin(); } catch (e) { toast(e.message); } }
