/* Booking flow: session -> goal -> time -> details -> done.
   Taken slots = sample bookings + anything booked in this demo (shared store). */
(function () {
  var C = HM.config, S = HM.sessions;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var params = new URLSearchParams(location.search);
  var state = { step: 1, session: params.get('session') || '', format: params.get('format') || '', goal: params.get('goal') || '', level: '', date: '', time: '' };
  if (state.session && !S[state.session]) state.session = '';
  var booked = HM.sample();

  var ICON = {
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/></svg>',
    dumbbell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11"/></svg>',
    glove: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 21h9v-4l2-2.5V8a4 4 0 0 0-4-4H9a3 3 0 0 0-3 3v2.5A2.5 2.5 0 0 0 4 12v1a4 4 0 0 0 3 3.9z"/><path d="M8 13h6"/></svg>',
    video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/></svg>',
    pin: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>'
  };

  /* ---------- build options ---------- */
  function radioBtn(cls, attrs, html) {
    var b = document.createElement('button'); b.type = 'button'; b.className = cls; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false');
    Object.keys(attrs).forEach(function (k) { b.dataset[k] = attrs[k]; }); b.innerHTML = html; return b;
  }
  Object.keys(S).forEach(function (k) {
    var s = S[k];
    var meta = s.where === 'video' ? s.mins + ' min · video call' : s.mins + ' min · in person';
    $('#opt-session').appendChild(radioBtn('opt', { v: k },
      '<span class="ic">' + ICON[s.icon] + '</span><span><b>' + s.name + '</b><span class="d">' + s.blurb + '</span><span class="meta">' + meta + '</span></span>' + (s.badge ? '<span class="badge">' + s.badge + '</span>' : '')));
  });
  $('#opt-session').setAttribute('role', 'radiogroup');
  HM.goals.forEach(function (g) { $('#opt-goal').appendChild(radioBtn('opt', { v: g.key }, '<span><b>' + g.label + '</b><span class="d">' + g.hint + '</span></span>')); });
  $('#opt-goal').setAttribute('role', 'radiogroup');
  HM.levels.forEach(function (l) {
    var lab = document.createElement('label'); lab.innerHTML = '<input type="radio" name="level" value="' + l.key + '"><span>' + l.label + '</span>'; $('#opt-level').appendChild(lab);
  });
  HM.areas.forEach(function (a) { var o = document.createElement('option'); o.textContent = a; $('#f-area').appendChild(o); });
  HM.sources.forEach(function (a) { var o = document.createElement('option'); o.textContent = a; $('#f-source').appendChild(o); });

  function pick(group, v) { $$('[role=radio]', group).forEach(function (b) { b.setAttribute('aria-checked', b.dataset.v === v ? 'true' : 'false'); }); }
  function wireGroup(group, key, after) {
    group.addEventListener('click', function (e) {
      var b = e.target.closest('[role=radio]'); if (!b || b.disabled) return;
      state[key] = b.dataset.v; pick(group, b.dataset.v); if (after) after(); refresh();
    });
  }
  wireGroup($('#opt-session'), 'session', function () {
    if (state.session === 'fight' && !state.goal) state.goal = 'fight';
    state.date = ''; state.time = '';
  });
  wireGroup($('#opt-goal'), 'goal');
  $$('input[name=format]').forEach(function (r) { r.addEventListener('change', function () { state.format = r.value; state.date = ''; state.time = ''; refresh(); }); });
  $$('input[name=level]').forEach(function (r) { r.addEventListener('change', function () { state.level = r.value; refresh(); }); });
  $$('input[name=heart],input[name=injury]').forEach(function (r) { r.addEventListener('change', function () {
    var yes = $$('input[name=heart]:checked,input[name=injury]:checked').some(function (x) { return x.value === 'yes'; });
    $('#health-more').hidden = !yes; $('#err-health').hidden = true;
  }); });

  /* ---------- availability ---------- */
  function isClass() { return state.session === 'fight' && state.format === 'class'; }
  function inPerson() { return S[state.session] && S[state.session].where === 'gym'; }
  function timesFor(d) { return HM.slotTimes(state.session, isClass() ? 'class' : '', HM.iso(d)); }
  function active(b) { return b.status !== 'cancelled'; }
  function classCount(date, time) { return booked.filter(function (b) { return active(b) && b.format === 'class' && b.date === date && b.time === time; }).length; }
  function classCap(d, time) { var c = C.classes.filter(function (x) { return x.day === d.getDay() && x.time === time; })[0]; return c ? c.capacity : 0; }
  function taken(date, time) {
    // Hanzala can't be in two places: any 1:1 or online booking at that time blocks the slot
    return booked.some(function (b) { return active(b) && b.format !== 'class' && b.date === date && b.time === time; });
  }
  function tooSoon(d, time) {
    var t = new Date(d); t.setHours(+time.slice(0, 2), +time.slice(3), 0, 0);
    return t.getTime() - Date.now() < C.minNoticeHours * 3600e3;
  }
  function slotState(d, time) {
    var iso = HM.iso(d);
    if (tooSoon(d, time)) return { ok: false };
    if (isClass()) { var left = classCap(d, time) - classCount(iso, time); return { ok: left > 0, note: left > 0 ? left + ' left' : 'Full' }; }
    return { ok: !taken(iso, time) };
  }
  function freeCount(d) { return timesFor(d).filter(function (t) { return slotState(d, t).ok; }).length; }

  function renderDays() {
    var box = $('#days'); box.innerHTML = '';
    var t = HM.today();
    for (var i = 0; i < C.bookingWindowDays; i++) {
      var d = HM.addDays(t, i), n = freeCount(d), iso = HM.iso(d);
      var b = radioBtn('day', { v: iso }, '<small>' + (i === 0 ? 'Today' : HM.dayName(d)) + '</small><b>' + d.getDate() + '</b><i>' + (n ? n + (isClass() ? ' class' : ' free') : (timesFor(d).length ? 'Full' : 'Closed')) + '</i>');
      b.setAttribute('aria-label', d.toDateString() + (n ? '' : ', unavailable'));
      if (!n) b.disabled = true;
      if (iso === state.date) b.setAttribute('aria-checked', 'true');
      box.appendChild(b);
    }
    if (!state.date) { var first = $('.day:not(:disabled)', box); if (first) { state.date = first.dataset.v; first.setAttribute('aria-checked', 'true'); } }
  }
  function renderSlots() {
    var box = $('#slots'); box.innerHTML = '';
    if (!state.date) { $('#slot-note').textContent = 'No free times in the next two weeks. Message Hanzala on WhatsApp.'; return; }
    var d = HM.parse(state.date);
    timesFor(d).forEach(function (t) {
      var st = slotState(d, t);
      var b = radioBtn('slot', { v: t }, HM.time12(t) + (st.note ? '<small>' + st.note + '</small>' : ''));
      if (!st.ok) { b.disabled = true; b.setAttribute('aria-label', HM.time12(t) + ', taken'); }
      if (t === state.time) b.setAttribute('aria-checked', 'true');
      box.appendChild(b);
    });
    $('#slot-note').textContent = isClass() ? 'Kickboxing class · places shown per class. Times are sample times for the demo.' : 'Greyed-out times are already booked. Times are sample hours for the demo.';
  }
  $('#days').addEventListener('click', function (e) { var b = e.target.closest('.day'); if (!b || b.disabled) return; state.date = b.dataset.v; state.time = ''; pick($('#days'), state.date); renderSlots(); refresh(); });
  $('#slots').addEventListener('click', function (e) { var b = e.target.closest('.slot'); if (!b || b.disabled) return; state.time = b.dataset.v; pick($('#slots'), state.time); refresh(); });

  function whereText() {
    if (state.session === 'online') return 'Video call · link sent on WhatsApp';
    if (isClass()) return 'Kickboxing class · ' + C.classes[0].place;
    return C.gym;
  }

  /* ---------- steps ---------- */
  function canNext() {
    if (state.step === 1) return !!state.session && (state.session !== 'fight' || !!state.format);
    if (state.step === 2) return !!state.goal && !!state.level;
    if (state.step === 3) return !!state.date && !!state.time;
    return true;
  }
  function refresh() {
    $$('.progress li').forEach(function (li) { var n = +li.dataset.step; li.className = n === state.step ? 'on' : (n < state.step ? 'done' : ''); });
    $$('.step-panel').forEach(function (p) { p.hidden = +p.dataset.panel !== state.step; });
    $('#fight-format').hidden = state.session !== 'fight';
    $('#back').style.visibility = state.step === 1 ? 'hidden' : 'visible';
    $('#next').textContent = state.step === 4 ? 'Confirm booking' : 'Continue';
    $('#next').disabled = !canNext();
    var s = S[state.session], parts = [];
    if (s) parts.push('<b>' + s.name + '</b>' + (state.session === 'fight' && state.format ? ' (' + (state.format === 'class' ? 'class' : 'one-to-one') + ')' : ''));
    if (state.goal && state.step > 2) parts.push(HM.goals.filter(function (g) { return g.key === state.goal; })[0].label);
    if (state.time && state.step > 3) parts.push('<b>' + HM.dateLabel(state.date) + ', ' + HM.time12(state.time) + '</b>');
    $('#summary').hidden = state.step < 2 || !parts.length;
    $('#summary').innerHTML = parts.join(' · ');
  }
  function go(n) {
    state.step = n;
    if (n === 2 && state.goal) pick($('#opt-goal'), state.goal);
    if (n === 3) { $('#where').innerHTML = ICON.pin + '<span>' + whereText() + '</span>'; renderDays(); renderSlots(); }
    refresh();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    var first = $('.step-panel[data-panel="' + n + '"] .q'); if (first) { first.setAttribute('tabindex', '-1'); first.focus({ preventScroll: true }); }
  }
  $('#back').addEventListener('click', function () { if (state.step > 1) go(state.step - 1); });
  $('#next').addEventListener('click', function () { if (state.step < 4) { if (canNext()) go(state.step + 1); } else submit(); });

  /* ---------- validation + submit ---------- */
  function fieldErr(input, bad) { var f = input.closest('.f'); f.classList.toggle('invalid', bad); var e = $('.err', f); if (e) e.hidden = !bad; input.setAttribute('aria-invalid', bad ? 'true' : 'false'); return bad; }
  function normPhone(v) { v = v.replace(/[\s-]/g, '').replace(/^\+?88/, ''); return v; }
  function submit() {
    var bad = false, firstBad = null;
    var name = $('#f-name'), phone = $('#f-phone'), area = $('#f-area');
    if (fieldErr(name, name.value.trim().length < 2)) { bad = true; firstBad = firstBad || name; }
    if (fieldErr(phone, !/^01[3-9]\d{8}$/.test(normPhone(phone.value)))) { bad = true; firstBad = firstBad || phone; }
    if (fieldErr(area, !area.value)) { bad = true; firstBad = firstBad || area; }
    var heart = $('input[name=heart]:checked'), injury = $('input[name=injury]:checked');
    $('#err-health').hidden = !!(heart && injury); if (!heart || !injury) { bad = true; firstBad = firstBad || $('input[name=heart]'); }
    var consent = $('#f-consent'); $('#err-consent').hidden = consent.checked; if (!consent.checked) { bad = true; firstBad = firstBad || consent; }
    if (bad) { firstBad.focus(); return; }

    var b = {
      id: 'd' + Date.now().toString(36), sample: false, created: HM.iso(new Date()),
      session: state.session, format: state.session === 'fight' ? state.format : '', goal: state.goal, level: state.level,
      date: state.date, time: state.time, name: name.value.trim(), phone: normPhone(phone.value), email: $('#f-email').value.trim(),
      area: area.value, source: $('#f-source').value || 'Not given',
      flags: { heart: heart.value === 'yes', injury: injury.value === 'yes' }, healthNote: $('#f-health').value.trim(),
      status: 'booked', outcome: '', notes: ''
    };
    $('#next').disabled = true;
    hmStore.addEnquiry(b).then(function () { done(b); });
  }

  function done(b) {
    var s = S[b.session], first = b.name.split(' ')[0];
    var flagged = b.flags.heart || b.flags.injury;
    $('#book').hidden = true; $('.book-head').hidden = true; $('#done').hidden = false;
    $('#done-line').textContent = flagged
      ? 'Thanks, ' + first + '. Because of your health answers, Hanzala will call you before the session to make sure it is safe.'
      : 'Thanks, ' + first + '. Hanzala has your goal and will see you at your session.';
    $('#done-card').innerHTML = '<dl><dt>Session</dt><dd>' + s.name + (b.format ? ' (' + (b.format === 'class' ? 'class' : 'one-to-one') + ')' : '') + '</dd>' +
      '<dt>When</dt><dd>' + HM.dateLabel(b.date) + ', ' + HM.time12(b.time) + '</dd><dt>Length</dt><dd>' + s.mins + ' minutes</dd>' +
      '<dt>Where</dt><dd>' + whereText() + '</dd><dt>Bring</dt><dd>' + (b.session === 'online' ? 'A quiet spot and your phone' : 'Comfortable clothes, water, a towel') + '</dd></dl>';
    $('#wa-msg').textContent = 'Hi ' + first + ', this is Hanzala. Your ' + s.name.toLowerCase() + ' is booked for ' + HM.dateLabel(b.date) + ' at ' + HM.time12(b.time) + '.\n\n' +
      (b.session === 'online' ? 'I\'ll send the video link here 15 minutes before.' : 'Place: ' + whereText() + '.') + '\n\nNeed to change it? Reply here or use this link: hanzalamusa.com/b/' + b.id;
    window.scrollTo({ top: 0, behavior: 'instant' }); $('#done').focus({ preventScroll: true });
    $('#ics').onclick = function () { ics(b, s); };
  }

  function ics(b, s) {
    var st = HM.parse(b.date); st.setHours(+b.time.slice(0, 2), +b.time.slice(3));
    var en = new Date(st.getTime() + s.mins * 60000);
    var f = function (d) { return d.getFullYear() + HM.pad(d.getMonth() + 1) + HM.pad(d.getDate()) + 'T' + HM.pad(d.getHours()) + HM.pad(d.getMinutes()) + '00'; };
    var txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Hanzala Musa demo//EN', 'BEGIN:VEVENT', 'UID:' + b.id + '@hanzalamusa.com', 'DTSTAMP:' + f(new Date()),
      'DTSTART:' + f(st), 'DTEND:' + f(en), 'SUMMARY:' + s.name + ' with Hanzala Musa', 'LOCATION:' + whereText(), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); a.download = 'session-hanzala-musa.ics'; a.click();
  }

  /* ---------- start ---------- */
  hmStore.load().then(function (d) {
    var changes = d.changes || {};
    HM.setSched(changes._schedule);
    booked = HM.sample().concat(d.enquiries || []).map(function (b) { return Object.assign({}, b, changes[b.id] || {}); });
    if (state.session) { pick($('#opt-session'), state.session); if (state.session === 'fight') { $('#fight-format').hidden = false; var r = $('input[name=format][value="' + state.format + '"]'); if (r) r.checked = true; } }
    if (state.goal) pick($('#opt-goal'), state.goal);
    refresh();
  });
})();
