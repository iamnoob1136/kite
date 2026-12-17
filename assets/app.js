/* Kite — app shell: router, helpers, events, reminders. */
var App = (function () {
  'use strict';

  var VERSION = '1.3.0';
  var BUILT = '18 Dec 2026';

  var Views = {};
  var actions = {};
  var forms = {};

  var route = 'dashboard';
  var ui = { taskFilter: 'today', moneyMonth: null, moneyFilterCat: 'All' };

  /* ---------------- helpers ---------------- */

  var U = {
    pad: function (n) { return String(n).padStart(2, '0'); },
    iso: function (d) { return d.getFullYear() + '-' + U.pad(d.getMonth() + 1) + '-' + U.pad(d.getDate()); },
    today: function () { return U.iso(new Date()); },
    parse: function (s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); },
    addDays: function (s, n) { var d = U.parse(s); d.setDate(d.getDate() + n); return U.iso(d); },
    monthKey: function (d) { return d.getFullYear() + '-' + U.pad(d.getMonth() + 1); },
    thisMonth: function () { return U.monthKey(new Date()); },
    monthLabel: function (key) {
      var p = key.split('-');
      var d = new Date(+p[0], +p[1] - 1, 1);
      return d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    },
    shortDate: function (s) {
      return U.parse(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    },
    longDate: function (s) {
      return U.parse(s).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    },
    dueLabel: function (s) {
      var t = U.today();
      if (s === t) return 'Today';
      if (s === U.addDays(t, 1)) return 'Tomorrow';
      if (s === U.addDays(t, -1)) return 'Yesterday';
      var d = U.parse(s);
      if (d.getFullYear() === new Date().getFullYear()) return U.shortDate(s);
      return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    },
    money: function (n) {
      var cur = Store.state.settings.currency || '₹';
      return cur + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
    },
    esc: function (s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    },
    sum: function (arr, fn) {
      return arr.reduce(function (a, x) { return a + (fn ? fn(x) : x); }, 0);
    },
    clamp: function (n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  };

  /* ---------------- charts ---------------- */

  var CAT_COLORS = ['#ff5c5c', '#ff8a3d', '#ffd23f', '#6b93ff', '#cbb6ff', '#4fd1a5', '#ff9ec7', '#a89e92'];

  /* Conic-gradient donut. segs: [{value, color}] */
  function donut(segs, label, sub, size) {
    var total = U.sum(segs, function (s) { return s.value; });
    if (!total) return '';
    var acc = 0;
    var stops = segs.map(function (s) {
      var from = (acc / total) * 100;
      acc += s.value;
      var to = (acc / total) * 100;
      return s.color + ' ' + from.toFixed(2) + '% ' + to.toFixed(2) + '%';
    });
    return '<div class="donut' + (size === 'sm' ? ' donut-sm' : '') + '" style="--seg: conic-gradient(' + stops.join(', ') + ')">' +
      '<div class="donut-hole"><div><b>' + label + '</b><span>' + sub + '</span></div></div>' +
    '</div>';
  }

  /* ---------------- icons ---------------- */

  var P = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
  var ICONS = {
    home: P('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>'),
    check: P('<path d="M4 12.5 9 17.5 20 6.5"/>'),
    flame: P('<path d="M12 3s5 4.5 5 9a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 1.5 0 1.5-4.5 1-7.5Z"/>'),
    wallet: P('<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H18a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3Z"/><path d="M16 12.5h3"/>'),
    book: P('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5Z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H19v3H6.5"/>'),
    gear: P('<circle cx="12" cy="12" r="3"/><path d="M12 2.5v2.2M12 19.3v2.2M4.2 7.4l1.9 1.1M17.9 15.5l1.9 1.1M4.2 16.6l1.9-1.1M17.9 8.5l1.9-1.1"/>'),
    plus: P('<path d="M12 5v14M5 12h14"/>'),
    trash: P('<path d="M4 7h16M9 7V4.5h6V7M6.5 7l.8 13h9.4l.8-13"/>'),
    edit: P('<path d="M4 20h4L20 8l-4-4L4 16Z"/>'),
    x: P('<path d="M6 6l12 12M18 6 6 18"/>'),
    bell: P('<path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6"/><path d="M10.5 20a1.8 1.8 0 0 0 3 0"/>'),
    down: P('<path d="M12 4v12m0 0-5-5m5 5 5-5M4 20h16"/>'),
    up: P('<path d="M12 20V8m0 0-5 5m5-5 5 5M4 4h16"/>')
  };

  var NAV = [
    { id: 'dashboard', label: 'Today', icon: 'home' },
    { id: 'tasks', label: 'Tasks', icon: 'check' },
    { id: 'habits', label: 'Habits', icon: 'flame' },
    { id: 'money', label: 'Money', icon: 'wallet' },
    { id: 'study', label: 'Study', icon: 'book' },
    { id: 'settings', label: 'Settings', icon: 'gear' }
  ];

  /* ---------------- derived data ---------------- */

  var Data = {
    openTasks: function () { return Store.state.tasks.filter(function (t) { return !t.done; }); },
    overdue: function () {
      var t = U.today();
      return Store.state.tasks.filter(function (x) { return !x.done && x.due && x.due < t; });
    },
    dueToday: function () {
      var t = U.today();
      return Store.state.tasks.filter(function (x) { return !x.done && x.due === t; });
    },
    habitStreak: function (h) {
      var n = 0, cur = U.today();
      if (!h.log[cur]) cur = U.addDays(cur, -1); // today still open
      while (h.log[cur]) { n++; cur = U.addDays(cur, -1); }
      return n;
    },
    habitBest: function (h) {
      var days = Object.keys(h.log).filter(function (k) { return h.log[k]; }).sort();
      var best = 0, run = 0, prev = null;
      days.forEach(function (d) {
        if (prev && U.addDays(prev, 1) === d) run++; else run = 1;
        prev = d;
        if (run > best) best = run;
      });
      return best;
    },
    habitsDoneToday: function () {
      var t = U.today();
      return Store.state.habits.filter(function (h) { return h.log[t]; }).length;
    },
    monthExpenses: function (key) {
      return Store.state.expenses.filter(function (e) { return String(e.date).slice(0, 7) === key; });
    },
    studyPct: function () {
      var total = 0, done = 0;
      Store.state.subjects.forEach(function (s) {
        s.topics.forEach(function (t) { total++; if (t.done) done++; });
      });
      return total ? Math.round((done / total) * 100) : 0;
    }
  };

  /* ---------------- shell ---------------- */

  function navHTML(mobile) {
    return NAV.map(function (n) {
      return '<button class="nav-item" data-action="nav.go" data-nav="' + n.id + '">' +
        (ICONS[n.icon] || '') +
        '<span>' + n.label + '</span>' +
        (n.id === 'tasks' ? '<span class="nav-badge" data-badge="tasks" hidden>0</span>' : '') +
        '</button>';
    }).join('');
  }

  function markNav() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-nav]'), function (b) {
      b.classList.toggle('active', b.dataset.nav === route);
    });
    var badges = document.querySelectorAll('[data-badge="tasks"]');
    var n = Data.overdue().length;
    Array.prototype.forEach.call(badges, function (b) {
      b.hidden = n === 0;
      b.textContent = n;
    });
  }

  function render() {
    var el = document.getElementById('view');
    var v = Views[route] || Views.dashboard;
    el.innerHTML = v.render();
    if (v.mount) v.mount(el);
    markNav();
    document.title = (NAV.filter(function (n) { return n.id === route; })[0] || { label: 'Kite' }).label + ' · Kite';
  }

  function go(next) {
    route = Views[next] ? next : 'dashboard';
    if (location.hash !== '#/' + route) {
      location.hash = '#/' + route;
      return; // hashchange re-renders
    }
    render();
  }

  function applyTheme() {
    var t = Store.state.settings.theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', t);
    var lbl = document.getElementById('theme-label');
    if (lbl) lbl.textContent = t === 'light' ? 'Light' : 'Dark';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'light' ? '#f3efe6' : '#14110f');
  }

  /* ---------------- toast / modal ---------------- */

  function toast(msg, kind) {
    var box = document.getElementById('toasts');
    while (box.children.length >= 3) box.removeChild(box.firstChild);
    var el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(function () {
      el.style.transition = 'opacity .3s';
      el.style.opacity = '0';
      setTimeout(function () { el.remove(); }, 320);
    }, 2600);
  }

  function modal(opts) {
    var root = document.getElementById('modal-root');
    root.innerHTML =
      '<div class="modal-back">' +
        '<form class="modal" id="kite-modal">' +
          '<h3>' + U.esc(opts.title) + '</h3>' +
          opts.body +
          '<div class="modal-actions">' +
            '<button type="button" class="btn btn-ghost" data-close>Cancel</button>' +
            '<button type="submit" class="btn btn-primary">' + U.esc(opts.submitLabel || 'Save') + '</button>' +
          '</div>' +
        '</form>' +
      '</div>';

    var back = root.querySelector('.modal-back');
    var form = root.querySelector('#kite-modal');

    function close() { root.innerHTML = ''; document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') close(); }

    back.addEventListener('click', function (e) { if (e.target === back) close(); });
    form.querySelector('[data-close]').addEventListener('click', close);
    document.addEventListener('keydown', onKey);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = {};
      Array.prototype.forEach.call(form.elements, function (f) {
        if (f.name) data[f.name] = f.value;
      });
      var keepOpen = opts.onSubmit(data, form);
      if (keepOpen !== true) close();
    });

    var first = form.querySelector('input, textarea, select');
    if (first) setTimeout(function () { first.focus(); }, 30);
    return { close: close, form: form };
  }

  /* ---------------- notifications ---------------- */

  function notify(title, body) {
    toast(title + (body ? ' · ' + body : ''));
    try {
      if (window.Notification && Notification.permission === 'granted') {
        new Notification(title, { body: body || '', tag: title });
      }
    } catch (e) { /* notifications unavailable — toast still showed */ }
  }

  function checkReminders() {
    var s = Store.state;
    var now = new Date();
    var today = U.today();
    var changed = false;

    s.tasks.forEach(function (t) {
      if (t.done || t.notified || !t.due || t.due !== today || !t.time) return;
      var bits = String(t.time).split(':');
      var due = new Date();
      due.setHours(+bits[0], +bits[1], 0, 0);
      if (now >= due) {
        t.notified = true;
        changed = true;
        notify('Reminder: ' + t.title, 'Due at ' + t.time);
      }
    });
    if (changed) Store.save();
  }

  function askNotifyPermission() {
    if (!('Notification' in window)) { toast('This browser has no notification support', 'bad'); return; }
    if (Notification.permission === 'granted') { toast('Notifications already on', 'ok'); return; }
    Notification.requestPermission().then(function (p) {
      if (p === 'granted') toast('Notifications on — reminders will pop up', 'ok');
      else toast('Notifications blocked — in-app alerts still work', 'bad');
    });
  }

  /* ---------------- events ---------------- */

  function bindEvents() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-action]');
      if (!t) return;
      var fn = actions[t.dataset.action];
      if (!fn) return;
      e.preventDefault();
      fn(t, e);
    });

    document.addEventListener('submit', function (e) {
      var f = e.target.closest('form[data-form]');
      if (!f) return;
      e.preventDefault();
      var fn = forms[f.dataset.form];
      if (fn) fn(new FormData(f), f, e);
    });

    document.addEventListener('change', function (e) {
      var el = e.target.closest('[data-change]');
      if (!el) return;
      var fn = actions[el.dataset.change];
      if (fn) fn(el, e);
    });

    window.addEventListener('hashchange', function () {
      var next = location.hash.replace('#/', '') || 'dashboard';
      route = Views[next] ? next : 'dashboard';
      render();
    });
  }

  /* ---------------- init ---------------- */

  function init() {
    if (location.hash) {
      var h = location.hash.replace('#/', '');
      route = Views[h] ? h : 'dashboard';
    }
    applyTheme();
    document.getElementById('nav').innerHTML = navHTML(false);
    document.getElementById('tabbar').innerHTML = navHTML(true);
    document.getElementById('stamp').textContent = 'v' + VERSION + ' · ' + BUILT;
    actions['nav.go'] = function (el) { go(el.dataset.nav); };
    bindEvents();
    render();
    checkReminders();
    setInterval(checkReminders, 30000);

    var due = Data.dueToday().length, late = Data.overdue().length;
    if (due || late) {
      setTimeout(function () {
        toast(due + ' due today' + (late ? ', ' + late + ' overdue' : ''), late ? 'bad' : '');
      }, 700);
    }
  }

  /* ---------------- exports ---------------- */

  return {
    version: VERSION,
    get route() { return route; },
    get ui() { return ui; },
    U: U, Data: Data, ICONS: ICONS, CAT_COLORS: CAT_COLORS, donut: donut,
    view: function (name, obj) { Views[name] = obj; },
    action: function (name, fn) { actions[name] = fn; },
    form: function (name, fn) { forms[name] = fn; },
    go: go, render: render, toast: toast, modal: modal, notify: notify,
    applyTheme: applyTheme, askNotifyPermission: askNotifyPermission,
    init: init
  };
})();
