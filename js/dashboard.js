/* Coach dashboard (demo). Data = synthetic sample + bookings made on the demo site, merged with changes made here. */
(function () {
  var S = HM.sessions, C = HM.config;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var all = [], changes = {};
  var today = HM.iso(HM.today());
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var goalLabel = function (k) { var g = HM.goals.filter(function (x) { return x.key === k; })[0]; return g ? g.label : '—'; };
  var flagged = function (b) { return b.flags && (b.flags.heart || b.flags.injury); };
  var isClass = function (b) { return b.format === 'class'; };

  $('#today-label').textContent = HM.today().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

  function load() {
    return hmStore.load().then(function (d) {
      changes = d.changes || {};
      HM.setSched(changes._schedule);
      all = HM.sample().concat(d.enquiries || []).map(function (b) { return Object.assign({}, b, changes[b.id] || {}); });
      render();
    });
  }
  function clash(b) {   // a booking that now sits in time the coach has closed
    return b.status !== 'cancelled' && b.date >= today && HM.slotTimes(b.session, b.format, b.date).indexOf(b.time) < 0;
  }
  function sortByTime(a, b) { return (a.date + a.time).localeCompare(b.date + b.time); }

  function card(b) {
    var s = S[b.session];
    var label = isClass(b) ? 'Class' : s.short;
    var st = HM.status[b.status] || HM.status.booked;
    var pills = '<span class="pill ' + st.tone + '">' + st.label + '</span>';
    if (flagged(b)) pills = '<span class="pill flag" title="Health answer needs a call">Call first</span> ' + pills;
    if (b.outcome) pills = '<span class="pill ok">' + HM.outcomes[b.outcome] + '</span>';
    if (clash(b)) pills = '<span class="pill bad" title="You closed this time. Move or cancel this booking.">Time closed</span> ' + pills;
    return '<button class="bk' + (b.sample ? '' : ' fresh') + '" data-id="' + b.id + '">' +
      '<span class="t">' + HM.time12(b.time).replace(' ', '<small>') + ' · ' + s.mins + 'm</small></span>' +
      '<span class="who"><b>' + esc(b.name) + '</b><span>' + label + ' · ' + goalLabel(b.goal) + ' · ' + esc(b.area) + '</span></span>' +
      '<span class="pills">' + pills + '</span><span class="chev" aria-hidden="true">›</span></button>';
  }

  function classRows(date) {
    return C.classes.filter(function (c) { return c.day === HM.parse(date).getDay(); }).map(function (c) {
      var n = all.filter(function (b) { return isClass(b) && b.date === date && b.time === c.time && b.status !== 'cancelled'; }).length;
      return '<div class="class-row"><div><span class="pill cls">Kickboxing class</span> <b style="margin-left:6px">' + HM.time12(c.time) + '</b><div class="muted small">' + c.place + '</div></div>' +
        '<div style="text-align:right"><b>' + n + ' / ' + c.capacity + '</b><div class="cap"><i style="width:' + Math.round(100 * n / c.capacity) + '%"></i></div></div></div>';
    }).join('');
  }

  function render() {
    var live = all.filter(function (b) { return b.status !== 'cancelled'; });
    var notClass = live.filter(function (b) { return !isClass(b); });
    var tdy = notClass.filter(function (b) { return b.date === today; }).sort(sortByTime);
    var reqs = notClass.filter(function (b) { return b.status === 'booked' && b.date >= today; }).sort(sortByTime);
    var weekEnd = HM.iso(HM.addDays(HM.today(), 7));
    var week = notClass.filter(function (b) { return b.date >= today && b.date < weekEnd; }).sort(sortByTime);
    var trialsThisWeek = week.filter(function (b) { return b.session === 'trial'; }).length;

    $('#req-count').textContent = reqs.length || '';
    $('#kpis').innerHTML =
      '<div class="kpi"><b>' + tdy.length + '</b><span>Sessions today</span></div>' +
      '<div class="kpi"><b>' + reqs.length + '</b><span>To confirm</span></div>' +
      '<div class="kpi"><b>' + trialsThisWeek + '</b><span>Trials next 7 days</span></div>' +
      '<div class="kpi"><b>' + live.filter(function (b) { return flagged(b) && b.date >= today; }).length + '</b><span>Calls to make</span></div>';

    $('#today').innerHTML = (tdy.length ? tdy.map(card).join('') : '<p class="empty">No sessions today.</p>') + classRows(today);
    $('#requests').innerHTML = reqs.length ? reqs.map(function (b) { return '<p class="day-h">' + HM.dateLabel(b.date) + '</p>' + card(b); }).join('') : '<p class="empty">All caught up. New bookings will appear here.</p>';

    var html = '', d;
    for (var i = 0; i < 7; i++) {
      d = HM.iso(HM.addDays(HM.today(), i));
      var items = week.filter(function (b) { return b.date === d; });
      var cls = classRows(d);
      html += '<p class="day-h">' + (i === 0 ? 'Today · ' : '') + HM.dateLabel(d) + '</p>' + (items.length || cls ? items.map(card).join('') + cls : '<p class="muted small" style="margin:0 0 6px">Nothing booked</p>');
    }
    $('#week').innerHTML = html;

    // Trials funnel (last 30 days, sample + demo)
    var past = live.filter(function (b) { return b.session !== 'pt' && !isClass(b) && b.date <= today && b.date >= HM.iso(HM.addDays(HM.today(), -30)); });
    var trials = all.filter(function (b) { return (b.session === 'trial' || b.session === 'online' || (b.session === 'fight' && !isClass(b))) && b.date >= HM.iso(HM.addDays(HM.today(), -30)); });
    var attended = trials.filter(function (b) { return b.status === 'done'; });
    var joined = trials.filter(function (b) { return b.outcome === 'joined'; });
    $('#funnel').innerHTML = '<div><b>' + trials.length + '</b><span>Trials and consults</span></div><div><b>' + attended.length + '</b><span>Showed up</span></div>' +
      '<div><b>' + joined.length + '</b><span>Became clients</span></div><div><b>' + trials.filter(function (b) { return b.status === 'noshow'; }).length + '</b><span>No-shows</span></div>';
    var src = {}; trials.forEach(function (b) { src[b.source] = (src[b.source] || 0) + 1; });
    var max = Math.max.apply(null, Object.keys(src).map(function (k) { return src[k]; }).concat(1));
    $('#sources').innerHTML = Object.keys(src).sort(function (a, b) { return src[b] - src[a]; }).map(function (k) {
      var j = trials.filter(function (b) { return b.source === k && b.outcome === 'joined'; }).length;
      return '<div class="row"><span>' + esc(k) + '</span><span class="track"><i style="width:' + (100 * src[k] / max) + '%"></i></span><span class="n">' + src[k] + ' · ' + j + ' joined</span></div>';
    }).join('');
    $('#clients').innerHTML = HM.clients.map(function (c) {
      return '<div class="cl"><div><b>' + c.name + '</b><span>' + c.program + ' · ' + c.mode + ' · since ' + c.since + '</span></div><span class="pill ' + (c.stage === 'active' ? 'ok' : 'muted') + '">' + c.stage + '</span></div>';
    }).join('');

    renderHours();
  }

  /* ---------- booking panel: every action is always available ---------- */
  var STEPS = [['booked', 'New'], ['confirmed', 'Confirmed'], ['done', 'Attended'], ['noshow', 'No-show'], ['cancelled', 'Cancelled']];
  function byId(id) { return all.filter(function (x) { return x.id === id; })[0]; }
  function seg(name, items, cur) {
    return '<div class="segbar" role="radiogroup" aria-label="' + name + '">' + items.map(function (it) {
      return '<button type="button" role="radio" aria-checked="' + (it[0] === cur) + '" data-' + name + '="' + it[0] + '">' + it[1] + '</button>'; }).join('') + '</div>';
  }
  function freeTimes(session, format, date, exceptId) {
    var t = HM.slotTimes(session, format, date);
    if (date === today) { var now = new Date(), hm = HM.pad(now.getHours()) + ':' + HM.pad(now.getMinutes()); t = t.filter(function (tm) { return tm > hm; }); }   // no times that have already passed
    if (format === 'class') return t;
    return t.filter(function (tm) { return !all.some(function (b) { return b.id !== exceptId && b.status !== 'cancelled' && b.format !== 'class' && b.date === date && b.time === tm; }); });
  }
  function dayOptions(sel, session, format, exceptId) {   // only days that still have a free time for this kind of session
    var o = ''; for (var i = 0; i < C.bookingWindowDays; i++) { var iso = HM.iso(HM.addDays(HM.today(), i)); if (!freeTimes(session, format, iso, exceptId).length && iso !== sel) continue; o += '<option value="' + iso + '"' + (iso === sel ? ' selected' : '') + '>' + (i === 0 ? 'Today, ' : '') + HM.dateLabel(iso) + '</option>'; }
    return o;
  }
  function timeOptions(list, sel) { return list.length ? list.map(function (t) { return '<option value="' + t + '"' + (t === sel ? ' selected' : '') + '>' + HM.time12(t) + '</option>'; }).join('') : '<option value="">No free times that day</option>'; }

  function open(id) {
    var b = byId(id); if (!b) return;
    var s = S[b.session], first = b.name.replace('Sample: ', '').split(' ')[0];
    var lvl = HM.levels.filter(function (l) { return l.key === b.level; })[0];
    var h = '<button type="button" class="x" data-act="close" aria-label="Close">×</button>';
    h += '<h2 id="sheet-h">' + esc(b.name) + '</h2><p class="muted" style="margin:0">' + s.name + (b.format ? ' (' + (b.format === 'class' ? 'class' : 'one-to-one') + ')' : '') + ' · ' + HM.dateLabel(b.date) + ', ' + HM.time12(b.time) + '</p>';
    if (flagged(b)) h += '<div class="flagbox"><b>Call before the session.</b> ' + (b.flags.heart ? 'Answered yes to the heart / medical supervision question. ' : '') + (b.flags.injury ? 'Injury, surgery or pain in the last 12 months. ' : '') + (b.healthNote ? '<br>"' + esc(b.healthNote) + '"' : '') + '</div>';
    h += '<div class="reachrow"><button type="button" class="btn sm" data-act="wa">WhatsApp ' + esc(first) + '</button><button type="button" class="btn ghost sm" data-act="call">Call</button></div>';
    h += '<p class="lbl">Status</p>' + seg('status', STEPS, b.status);
    if (b.status === 'done' && b.session !== 'pt' && b.format !== 'class') h += '<p class="lbl">After the trial</p>' + seg('outcome', [['joined', 'Joined'], ['thinking', 'Thinking'], ['notfit', 'Not a fit']], b.outcome);
    if (b.format !== 'class') h += '<p class="lbl">Move to another time</p><div class="moverow"><select id="mv-day" aria-label="New day">' + dayOptions(b.date, b.session, b.format, b.id) + '</select><select id="mv-time" aria-label="New time">' + timeOptions(freeTimes(b.session, b.format, b.date, b.id), b.time) + '</select><button type="button" class="btn ghost sm" data-act="move">Move</button></div>';
    h += '<dl><dt>Goal</dt><dd>' + goalLabel(b.goal) + '</dd><dt>Experience</dt><dd>' + (lvl ? lvl.label : '—') + '</dd><dt>Area</dt><dd>' + esc(b.area || '—') + '</dd>' +
      '<dt>WhatsApp</dt><dd>' + esc(b.phone || '—') + '</dd><dt>Found you via</dt><dd>' + esc(b.source) + '</dd><dt>Booked on</dt><dd>' + HM.dateLabel(b.created) + '</dd></dl>';
    h += '<label for="note" class="lbl">Your notes</label><textarea id="note" placeholder="After the trial: what you saw, what you suggested">' + esc(b.notes) + '</textarea>';
    h += '<div class="acts"><button type="button" class="btn" data-act="savenote">Save note</button><button type="button" class="btn ghost" data-act="close">Close</button></div>';
    $('#sheet-card').innerHTML = h; $('#sheet').hidden = false; $('#sheet').dataset.id = id; $('#sheet').dataset.first = first; $('#sheet').dataset.mode = 'booking';
    $('#sheet-card .segbar [aria-checked=true]') ? $('#sheet-card .segbar [aria-checked=true]').focus() : $('#sheet-card .btn').focus();
  }
  function close() { var id = $('#sheet').dataset.id; $('#sheet').hidden = true; var t = document.querySelector('.bk[data-id="' + id + '"]'); if (t) t.focus(); }
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('show'); }, 2800); }
  function patch(id, p, msg) { return hmStore.change(id, p).then(function () { toast(msg); return load(); }).then(function () { if (!$('#sheet').hidden) open(id); }); }

  var STATUS_MSG = { booked: 'Set back to New.', confirmed: 'Confirmed. A WhatsApp confirmation would go out now (demo: not sent).', done: 'Marked attended.', noshow: 'Marked no-show. A friendly rebook message would go out.', cancelled: 'Cancelled. The time is free again on the booking page.' };
  $('#sheet').addEventListener('change', function (e) {
    if (e.target.id === 'mv-day') { var b = byId($('#sheet').dataset.id); $('#mv-time').innerHTML = timeOptions(freeTimes(b.session, b.format, e.target.value, b.id), ''); }
    if (e.target.id === 'ad-session') addDays(); if (e.target.id === 'ad-day' || e.target.id === 'ad-session') addTimes();
  });
  $('#sheet').addEventListener('click', function (e) {
    if (e.target === $('#sheet')) return close();
    if ($('#sheet').dataset.mode === 'add') return addClick(e);
    var id = $('#sheet').dataset.id, first = $('#sheet').dataset.first, b = byId(id);
    var st = e.target.closest('[data-status]'); if (st) return patch(id, { status: st.dataset.status }, STATUS_MSG[st.dataset.status]);
    var oc = e.target.closest('[data-outcome]'); if (oc) return patch(id, { outcome: oc.dataset.outcome }, 'Saved: ' + HM.outcomes[oc.dataset.outcome] + '.');
    var a = e.target.closest('[data-act]'); if (!a) return;
    var act = a.dataset.act;
    if (act === 'close') { var n = $('#note') ? $('#note').value : ''; if (b && n !== (b.notes || '')) hmStore.change(id, { notes: n }).then(load); return close(); }
    if (act === 'savenote') return patch(id, { notes: $('#note').value }, 'Note saved.');
    if (act === 'move') { var d = $('#mv-day').value, t = $('#mv-time').value; if (!t) return toast('No free time that day. Pick another day.'); return patch(id, { date: d, time: t }, 'Moved to ' + HM.dateLabel(d) + ', ' + HM.time12(t) + '. ' + first + ' would get the new time on WhatsApp (demo: not sent).'); }
    if (act === 'wa' || act === 'call') return toast('In the real system this opens ' + (act === 'wa' ? 'WhatsApp' : 'your phone') + ' with ' + first + "'s number (demo: nothing is sent).");
  });

  /* ---------- add a booking that came in by WhatsApp, phone or in person ---------- */
  function addDays() { var v = $('#ad-day').value; $('#ad-day').innerHTML = dayOptions('', $('#ad-session').value, '', ''); if (v && $('#ad-day').querySelector('option[value="' + v + '"]')) $('#ad-day').value = v; }
  function addTimes() { $('#ad-time').innerHTML = timeOptions(freeTimes($('#ad-session').value, '', $('#ad-day').value, ''), ''); }
  function openAdd() {
    var opt = function (arr) { return arr.map(function (x) { return '<option value="' + x[0] + '">' + x[1] + '</option>'; }).join(''); };
    var h = '<button type="button" class="x" data-act="close" aria-label="Close">×</button><h2 id="sheet-h">Add a booking</h2><p class="muted" style="margin:0">For bookings that came in by WhatsApp, a call or in person.</p><div class="addform">' +
      '<label>Name<input id="ad-name" autocomplete="off"></label><label>WhatsApp number<input id="ad-phone" inputmode="tel" placeholder="01XXXXXXXXX"></label>' +
      '<label>Session<select id="ad-session">' + opt(Object.keys(S).filter(function (k) { return k !== 'fight'; }).map(function (k) { return [k, S[k].name]; }).concat([['fight', 'Kickboxing / Muay Thai (1:1)']])) + '</select></label>' +
      '<label>Goal<select id="ad-goal">' + opt(HM.goals.map(function (g) { return [g.key, g.label]; })) + '</select></label>' +
      '<label>Day<select id="ad-day"></select></label><label>Time<select id="ad-time"></select></label>' +
      '<label>Came in via<select id="ad-src">' + opt([['WhatsApp', 'WhatsApp'], ['Phone call', 'Phone call'], ['In person', 'In person'], ['Facebook', 'Facebook message'], ['Instagram', 'Instagram message'], ['TikTok', 'TikTok message']]) + '</select></label>' +
      '<label>Area<select id="ad-area"><option value="">Not asked</option>' + HM.areas.map(function (a) { return '<option>' + a + '</option>'; }).join('') + '</select></label></div>' +
      '<p class="err" id="ad-err" hidden></p><div class="acts"><button type="button" class="btn" data-act="add">Add and confirm</button><button type="button" class="btn ghost" data-act="close">Cancel</button></div>';
    $('#sheet-card').innerHTML = h; $('#sheet').hidden = false; $('#sheet').dataset.mode = 'add'; $('#sheet').dataset.id = ''; addDays(); addTimes(); $('#ad-name').focus();
  }
  function addClick(e) {
    var a = e.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'close') { $('#sheet').hidden = true; return; }
    var name = $('#ad-name').value.trim(), phone = $('#ad-phone').value.replace(/[\s-]/g, '').replace(/^\+?88/, ''), t = $('#ad-time').value, err = '';
    if (name.length < 2) err = 'Add their name.'; else if (!/^01[3-9]\d{8}$/.test(phone)) err = 'Add an 11-digit WhatsApp number starting with 01.'; else if (!t) err = 'No free time that day. Pick another day.';
    $('#ad-err').hidden = !err; $('#ad-err').textContent = err; if (err) return;
    var sess = $('#ad-session').value;
    var b = { id: 'm' + Date.now().toString(36), sample: false, created: HM.iso(new Date()), session: sess, format: sess === 'fight' ? '1to1' : '', goal: $('#ad-goal').value, level: '',
      date: $('#ad-day').value, time: t, name: name, phone: phone, area: $('#ad-area').value || '—', source: $('#ad-src').value, flags: {}, healthNote: '', status: 'confirmed', outcome: '', notes: '' };
    hmStore.addEnquiry(b).then(load).then(function () { $('#sheet').hidden = true; toast('Added for ' + HM.dateLabel(b.date) + ', ' + HM.time12(t) + '. The time is now taken on the booking page.'); });
  }
  $('#add').addEventListener('click', openAdd);

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#sheet').hidden) { $('#sheet').hidden = true; } });
  document.addEventListener('click', function (e) { var b = e.target.closest('.bk'); if (b) open(b.dataset.id); });


  /* ---------- Hours: weekly days, extra one-off times, blocked days and times ---------- */
  function saveSched(msg) { return hmStore.change('_schedule', HM.sched).then(function () { toast(msg); return load(); }); }
  function nextDays(withLabel) { var o = ''; for (var i = 0; i < C.bookingWindowDays; i++) { var iso = HM.iso(HM.addDays(HM.today(), i)); o += '<option value="' + iso + '">' + (i === 0 ? 'Today, ' : '') + HM.dateLabel(iso) + '</option>'; } return o; }
  function renderHours() {
    var names = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'], nums = [6, 0, 1, 2, 3, 4, 5], keepBlockDay = $('#bl-day') ? $('#bl-day').value : '';
    var h = '<h2 class="d-h">Your week</h2><p class="hint">Days you take one-to-one sessions. Turning a day off closes it on the booking page. Online calls and the kickboxing class are not affected.</p><div class="hrs">' + nums.map(function (wd, k) {
      var on = HM.sched.open.indexOf(wd) >= 0;
      var cls = C.classes.filter(function (c) { return c.day === wd; }).map(function (c) { return ' · class ' + HM.time12(c.time); }).join('');
      return '<div class="hr"><b>' + names[k] + '</b><span class="slots-l">' + (on ? 'One-to-one: ' + C.inPersonTimes.map(HM.time12).join(', ') : 'No one-to-one sessions') + cls + '</span>' +
        '<button class="switch" role="switch" aria-checked="' + on + '" aria-label="' + names[k] + ' open for one-to-one sessions" data-wd="' + wd + '"></button></div>';
    }).join('') + '</div><p class="hint small">Sample hours until you confirm yours.</p>';
    var up = function (x) { return x.date >= today; };
    var extra = HM.sched.extra.filter(up).sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); });
    h += '<h2 class="d-h">Extra times</h2><p class="hint">Open a one-off time for one-to-one sessions, for example an early Friday or a late weekday slot.</p>' +
      '<div class="hform"><select id="ex-day" aria-label="Day for the extra time">' + nextDays() + '</select><input id="ex-time" type="time" step="1800" value="07:00" aria-label="Extra time"><button type="button" class="btn sm" data-h="addextra">Add time</button></div>' +
      (extra.length ? '<ul class="hlist">' + extra.map(function (x) { return '<li><span><b>' + HM.dateLabel(x.date) + ', ' + HM.time12(x.time) + '</b> · extra 1:1 time</span><button type="button" class="linkish" data-h="rmextra" data-d="' + x.date + '" data-t="' + x.time + '">Remove</button></li>'; }).join('') + '</ul>' : '<p class="empty small">No extra times yet.</p>');
    var bl = HM.sched.blocked.filter(up).sort(function (a, b) { return (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')); });
    h += '<h2 class="d-h">Time off</h2><p class="hint">Block a whole day (travel, a fight night) or a single time. Nobody can book it, including online calls and the class.</p>' +
      '<div class="hform"><select id="bl-day" aria-label="Day to block">' + nextDays() + '</select><select id="bl-time" aria-label="Time to block"></select><button type="button" class="btn sm ghost" data-h="block">Block</button></div>' +
      (bl.length ? '<ul class="hlist">' + bl.map(function (x) { return '<li><span><b>' + HM.dateLabel(x.date) + (x.time ? ', ' + HM.time12(x.time) : ', whole day') + '</b> · blocked</span><button type="button" class="linkish" data-h="rmblock" data-d="' + x.date + '" data-t="' + (x.time || '') + '">Unblock</button></li>'; }).join('') + '</ul>' : '<p class="empty small">No time off yet.</p>');
    var hit = all.filter(function (b) { return !isClass(b) && clash(b); }).sort(sortByTime);
    if (hit.length) h += '<div class="flagbox" style="margin-top:22px"><b>' + hit.length + (hit.length === 1 ? ' booking sits' : ' bookings sit') + ' in time you closed.</b> Tap to move or cancel.</div>' + hit.map(card).join('');
    $('#hours').innerHTML = h;
    if (keepBlockDay) $('#bl-day').value = keepBlockDay;
    blockTimes();
  }
  function blockTimes() {   // every time that day could be booked, in person or online
    var d = $('#bl-day').value, opts = {};
    ['trial', 'online'].forEach(function (k) { HM.slotTimes(k, '', d).forEach(function (t) { opts[t] = 1; }); });
    C.classes.forEach(function (c) { if (c.day === HM.parse(d).getDay()) opts[c.time] = 1; });
    $('#bl-time').innerHTML = '<option value="">Whole day</option>' + Object.keys(opts).sort().map(function (t) { return '<option value="' + t + '">' + HM.time12(t) + '</option>'; }).join('');
  }
  $('#hours').addEventListener('change', function (e) { if (e.target.id === 'bl-day') blockTimes(); });
  $('#hours').addEventListener('click', function (e) {
    var sw = e.target.closest('.switch');
    if (sw) {
      var wd = +sw.dataset.wd, i = HM.sched.open.indexOf(wd), name = sw.getAttribute('aria-label').split(' ')[0];
      if (i >= 0) HM.sched.open.splice(i, 1); else HM.sched.open.push(wd);
      return saveSched(name + (i >= 0 ? ' is now closed for one-to-one sessions.' : ' is now open for one-to-one sessions.'));
    }
    var a = e.target.closest('[data-h]'); if (!a) return;
    var act = a.dataset.h;
    if (act === 'addextra') {
      var d = $('#ex-day').value, t = $('#ex-time').value;
      if (!/^\d\d:\d\d$/.test(t)) return toast('Pick a time first.');
      if (HM.slotTimes('pt', '', d).indexOf(t) >= 0) return toast(HM.time12(t) + ' on ' + HM.dateLabel(d) + ' is already open.');
      HM.sched.extra.push({ date: d, time: t }); return saveSched('Added ' + HM.dateLabel(d) + ', ' + HM.time12(t) + '. It is now on the booking page.');
    }
    if (act === 'rmextra') { HM.sched.extra = HM.sched.extra.filter(function (x) { return !(x.date === a.dataset.d && x.time === a.dataset.t); }); return saveSched('Extra time removed.'); }
    if (act === 'block') {
      var bd = $('#bl-day').value, bt = $('#bl-time').value;
      if (HM.sched.blocked.some(function (x) { return x.date === bd && (!x.time || x.time === bt); })) return toast('That time is already blocked.');
      if (!bt) HM.sched.blocked = HM.sched.blocked.filter(function (x) { return x.date !== bd; });
      HM.sched.blocked.push(bt ? { date: bd, time: bt } : { date: bd });
      return saveSched('Blocked ' + HM.dateLabel(bd) + (bt ? ', ' + HM.time12(bt) : ', whole day') + '.');
    }
    if (act === 'rmblock') { HM.sched.blocked = HM.sched.blocked.filter(function (x) { return !(x.date === a.dataset.d && (x.time || '') === a.dataset.t); }); return saveSched('Unblocked. Those times are bookable again.'); }
  });

  /* tabs */
  document.querySelectorAll('.tabs [role=tab]').forEach(function (t) {
    t.addEventListener('click', function () {
      document.querySelectorAll('.tabs [role=tab]').forEach(function (x) { x.setAttribute('aria-selected', x === t ? 'true' : 'false'); });
      document.querySelectorAll('.tab').forEach(function (s) { s.hidden = s.dataset.tab !== t.dataset.tab; });
    });
  });
  $('#reset').addEventListener('click', function () { hmStore.reset().then(function () { toast('Demo reset to sample data.'); load(); }); });

  load();
  setInterval(load, 8000); // a booking made on a phone shows up here a moment later
})();
