/* Hanzala Musa demo: booking rules + SYNTHETIC sample data.
   Session types are Samir's (24 Nov 2026). Hours, durations, class days and capacity are
   PLACEHOLDERS for Hanzala to confirm. Every client below is invented; the dashboard says so.
   Weekday numbers follow JS: 0 = Sunday ... 5 = Friday, 6 = Saturday. */
(function () {
  var HM = window.HM = {};

  HM.config = {
    bookingWindowDays: 14,
    minNoticeHours: 3,
    weekStartsOn: 6,                         // Saturday, as in Bangladesh
    inPersonDays: [6, 0, 1, 2, 3, 4],        // Sat-Thu (placeholder; Friday off)
    inPersonTimes: ['06:30', '07:30', '08:30', '17:00', '18:00', '19:00', '20:00'],
    onlineDays: [6, 0, 1, 2, 3, 4, 5],
    onlineTimes: ['21:00', '21:30', '22:00'],
    onlineFridayTimes: ['11:00', '11:30', '12:00'],
    classes: [                                // kickboxing class (placeholder: from an Aug 2024 post)
      { day: 5, time: '10:00', place: 'Uttara (Sector 3)', capacity: 8 },
      { day: 6, time: '16:00', place: 'Uttara (Sector 3)', capacity: 8 }
    ],
    gym: '[Gym name], Dhaka'
  };

  HM.sessions = {
    trial:  { name: 'Free trial session', short: 'Trial', mins: 45, where: 'gym', icon: 'spark',
              blurb: 'New here? Movement check, a workout at your level, and a plan conversation.', badge: 'Free' },
    pt:     { name: '1:1 training session', short: '1:1', mins: 60, where: 'gym', icon: 'dumbbell',
              blurb: 'Fat loss, muscle or mobility, coached one-to-one.' },
    fight:  { name: 'Kickboxing / Muay Thai', short: 'Fight', mins: 60, where: 'gym', icon: 'glove',
              blurb: 'One-to-one pad work, or a place in the weekend class.' },
    online: { name: 'Online program consult', short: 'Online', mins: 30, where: 'video', icon: 'video',
              blurb: 'A video call to set up a plan you can follow anywhere.' }
  };

  HM.goals = [
    { key: 'fat', label: 'Lose fat', hint: 'Round 1' },
    { key: 'muscle', label: 'Build muscle', hint: 'Round 2' },
    { key: 'mobility', label: 'Move without pain', hint: 'Round 3' },
    { key: 'fight', label: 'Learn to fight', hint: 'Kickboxing, Muay Thai, self-defence' },
    { key: 'fitness', label: 'Get fitter overall', hint: 'Energy, stamina, health' },
    { key: 'unsure', label: 'Not sure yet', hint: 'Hanzala will help you choose' }
  ];

  HM.levels = [
    { key: 'new', label: 'New to training' },
    { key: 'back', label: 'Coming back after a break' },
    { key: 'regular', label: 'Training regularly' }
  ];

  HM.areas = ['Uttara', 'Gulshan', 'Banani', 'Baridhara', 'Bashundhara', 'Badda', 'Dhanmondi', 'Mohammadpur', 'Mirpur', 'Old Dhaka', 'Outside Dhaka'];
  HM.sources = ['TikTok', 'Facebook', 'Instagram', 'YouTube', 'A friend', 'Google', 'Other'];

  HM.status = {
    booked:    { label: 'New', tone: 'new' },
    confirmed: { label: 'Confirmed', tone: 'ok' },
    done:      { label: 'Attended', tone: 'done' },
    noshow:    { label: 'No-show', tone: 'bad' },
    cancelled: { label: 'Cancelled', tone: 'muted' }
  };
  HM.outcomes = { joined: 'Joined', thinking: 'Thinking', notfit: 'Not a fit' };

  /* ---------- date helpers (local time) ---------- */
  HM.pad = function (n) { return (n < 10 ? '0' : '') + n; };
  HM.iso = function (d) { return d.getFullYear() + '-' + HM.pad(d.getMonth() + 1) + '-' + HM.pad(d.getDate()); };
  HM.today = function () { var d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  HM.addDays = function (d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; };
  HM.parse = function (s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
  HM.dayName = function (d, long) { return d.toLocaleDateString('en-GB', { weekday: long ? 'long' : 'short' }); };
  HM.dateLabel = function (s) { var d = HM.parse(s); return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); };
  HM.time12 = function (t) { var h = +t.slice(0, 2), m = t.slice(3); return ((h % 12) || 12) + ':' + m + (h < 12 ? ' am' : ' pm'); };

  /* ---------- synthetic sample bookings, built around today so the demo always looks current ---------- */
  var names = ['Sample: Nadia R.', 'Sample: Arif H.', 'Sample: Tanvir A.', 'Sample: Mehrin K.', 'Sample: Sabbir M.', 'Sample: Farhan I.',
    'Sample: Raisa C.', 'Sample: Imran S.', 'Sample: Lamia T.', 'Sample: Rafi Z.', 'Sample: Nabila F.', 'Sample: Ayan D.',
    'Sample: Sadia P.', 'Sample: Omar Q.'];
  // [dayOffset, time, session, goal, status, source, area, flag, outcome, format]
  var rows = [
    [-6, '18:00', 'trial', 'fat', 'done', 'TikTok', 'Uttara', 0, 'joined'],
    [-5, '07:30', 'trial', 'muscle', 'done', 'Instagram', 'Banani', 0, 'thinking'],
    [-4, '19:00', 'trial', 'fight', 'noshow', 'TikTok', 'Uttara', 0],
    [-3, '21:00', 'online', 'fat', 'done', 'Facebook', 'Outside Dhaka', 0, 'joined'],
    [-2, '17:00', 'trial', 'mobility', 'done', 'A friend', 'Gulshan', 1, 'joined'],
    [-1, '20:00', 'trial', 'fat', 'done', 'TikTok', 'Badda', 0, 'notfit'],
    [0, '07:30', 'pt', 'muscle', 'confirmed', 'Instagram', 'Banani', 0],
    [0, '18:00', 'trial', 'fat', 'confirmed', 'TikTok', 'Uttara', 0],
    [0, '19:00', 'fight', 'fight', 'booked', 'Facebook', 'Uttara', 0, null, '1to1'],
    [0, '21:30', 'online', 'muscle', 'booked', 'YouTube', 'Outside Dhaka', 0],
    [1, '08:30', 'trial', 'mobility', 'booked', 'Facebook', 'Dhanmondi', 1],
    [1, '18:00', 'pt', 'fat', 'confirmed', 'TikTok', 'Uttara', 0],
    [2, '17:00', 'trial', 'unsure', 'booked', 'TikTok', 'Bashundhara', 0],
    [3, '20:00', 'trial', 'fat', 'confirmed', 'Instagram', 'Gulshan', 0]
  ];

  HM.sample = function () {
    var t = HM.today(), list = [];
    rows.forEach(function (r, i) {
      var d = HM.addDays(t, r[0]);
      // keep in-person sample sessions off Friday
      if (d.getDay() === 5 && r[2] !== 'online') d = HM.addDays(d, r[0] <= 0 ? -1 : 1);
      list.push({
        id: 's' + i, sample: true, created: HM.iso(HM.addDays(d, -2)),
        session: r[2], format: r[9] || (r[2] === 'fight' ? '1to1' : ''), goal: r[3], level: i % 3 === 0 ? 'new' : (i % 3 === 1 ? 'back' : 'regular'),
        date: HM.iso(d), time: r[1], name: names[i], phone: '01700-0000' + HM.pad(i), area: r[6], source: r[5],
        flags: { heart: false, injury: !!r[7] }, healthNote: r[7] ? 'Lower back pain since last year (sample)' : '',
        status: r[4], outcome: r[8] || '', notes: ''
      });
    });
    // weekend class places already taken (sample)
    HM.config.classes.forEach(function (c, k) {
      var d = t; for (var j = 0; j < 7; j++) { if (HM.addDays(t, j).getDay() === c.day) { d = HM.addDays(t, j); break; } }
      for (var n = 0; n < 5 + k; n++) list.push({ id: 'c' + k + n, sample: true, created: HM.iso(t), session: 'fight', format: 'class', goal: 'fight', level: 'new',
        date: HM.iso(d), time: c.time, name: 'Sample: class member ' + (n + 1), phone: '', area: 'Uttara', source: n % 2 ? 'TikTok' : 'Facebook',
        flags: {}, healthNote: '', status: 'confirmed', outcome: '', notes: '' });
    });
    return list;
  };

  /* Existing clients for the pipeline view (synthetic) */
  HM.clients = [
    { name: 'Sample: Karim B.', program: 'Round 2 · Muscle', mode: 'In person', since: 'Aug 2026', stage: 'active' },
    { name: 'Sample: Ishrat N.', program: 'Round 1 · Fat loss', mode: 'Online', since: 'Sep 2026', stage: 'active' },
    { name: 'Sample: Zubair H.', program: 'Fight · 1:1', mode: 'In person', since: 'Oct 2026', stage: 'active' },
    { name: 'Sample: Mahira S.', program: 'Round 3 · Mobility', mode: 'In person', since: 'Jul 2026', stage: 'paused' },
    { name: 'Sample: Tahsin R.', program: 'Round 1 · Fat loss', mode: 'In person', since: 'Oct 2026', stage: 'active' },
    { name: 'Sample: Anika L.', program: 'Fight · Class', mode: 'Class', since: 'Sep 2026', stage: 'active' }
  ];

  /* ---------- the coach's own schedule changes (set in the dashboard's Hours tab) ----------
     open: weekdays with 1:1 sessions · extra: one-off in-person times · blocked: a whole day (no time) or one time */
  HM.sched = { open: HM.config.inPersonDays.slice(), extra: [], blocked: [] };
  HM.setSched = function (s) { s = s || {}; HM.sched = { open: s.open || HM.config.inPersonDays.slice(), extra: s.extra || [], blocked: s.blocked || [] }; };
  HM.dayBlocked = function (date) { return HM.sched.blocked.some(function (b) { return b.date === date && !b.time; }); };
  /* every time that can be offered on a date, before taken slots and notice are removed */
  HM.slotTimes = function (session, format, date) {
    var C = HM.config, wd = HM.parse(date).getDay(), t;
    if (HM.dayBlocked(date)) return [];
    if (format === 'class') t = C.classes.filter(function (c) { return c.day === wd; }).map(function (c) { return c.time; });
    else if (session === 'online') t = C.onlineDays.indexOf(wd) < 0 ? [] : (wd === 5 ? C.onlineFridayTimes : C.onlineTimes);
    else {
      t = HM.sched.open.indexOf(wd) < 0 ? [] : C.inPersonTimes.slice();
      HM.sched.extra.forEach(function (x) { if (x.date === date && t.indexOf(x.time) < 0) t.push(x.time); });
      t.sort();
    }
    return t.filter(function (tm) { return !HM.sched.blocked.some(function (b) { return b.date === date && b.time === tm; }); });
  };
})();
