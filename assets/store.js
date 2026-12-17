/* Kite — data layer. Everything lives in localStorage under one key. */
(function () {
  'use strict';

  var KEY = 'kite.tracker.v1';

  var uid = function (prefix) {
    return (prefix || 'id') + '_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
  };

  function defaults() {
    return {
      version: 2,
      settings: { theme: 'light', currency: '₹', monthlyBudget: 8000, sample: false },
      tasks: [],
      habits: [],
      expenses: [],
      subjects: []
    };
  }

  /* ---- sample data, only on first visit ---- */
  function iso(d) {
    var p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function shift(n) {
    var d = new Date();
    d.setDate(d.getDate() + n);
    return iso(d);
  }

  function seed() {
    var s = defaults();
    s.settings.sample = true;

    s.tasks = [
      { id: uid('t'), title: 'Submit the DBMS assignment', notes: 'Unit 4 — normalisation problems', due: shift(0), time: '18:00', priority: 'high', tags: ['college'], done: false, createdAt: Date.now(), notified: false },
      { id: uid('t'), title: 'Renew gym membership', notes: '', due: shift(0), time: '', priority: 'med', tags: [], done: false, createdAt: Date.now(), notified: false },
      { id: uid('t'), title: 'Call the bank about the debit card', notes: '', due: shift(-1), time: '', priority: 'high', tags: ['money'], done: false, createdAt: Date.now(), notified: false },
      { id: uid('t'), title: 'Buy notebooks', notes: '', due: shift(2), time: '', priority: 'low', tags: ['shopping'], done: false, createdAt: Date.now(), notified: false },
      { id: uid('t'), title: 'Pay electricity bill', notes: '', due: shift(4), time: '10:00', priority: 'med', tags: ['money'], done: false, createdAt: Date.now(), notified: false },
      { id: uid('t'), title: 'Morning walk', notes: '', due: shift(0), time: '', priority: 'low', tags: ['health'], done: true, createdAt: Date.now(), notified: true }
    ];

    s.habits = [
      { id: uid('h'), name: 'Read 20 pages', color: '#7c8cff', createdAt: Date.now(), log: (function () { var o = {}; [-1, -2, -3, -5, -6, -8, -9, -11].forEach(function (d) { o[shift(d)] = 1; }); return o; })() },
      { id: uid('h'), name: 'Workout', color: '#3ddc97', createdAt: Date.now(), log: (function () { var o = {}; [-1, -2, -4, -5, -7].forEach(function (d) { o[shift(d)] = 1; }); return o; })() },
      { id: uid('h'), name: 'No phone after 11pm', color: '#f5b544', createdAt: Date.now(), log: (function () { var o = {}; [-2, -3, -6].forEach(function (d) { o[shift(d)] = 1; }); return o; })() }
    ];

    s.expenses = [
      { id: uid('e'), amount: 240, category: 'Food', note: 'Mess + chai', date: shift(0) },
      { id: uid('e'), amount: 1299, category: 'Shopping', note: 'Headphones case', date: shift(-2) },
      { id: uid('e'), amount: 450, category: 'Travel', note: 'Auto + metro', date: shift(-3) },
      { id: uid('e'), amount: 3200, category: 'Bills', note: 'Wifi + recharge', date: shift(-6) },
      { id: uid('e'), amount: 150, category: 'Food', note: 'Swiggy', date: shift(-8) },
      { id: uid('e'), amount: 600, category: 'Books', note: 'DSA workbook', date: shift(-11) }
    ];

    s.subjects = [
      {
        id: uid('s'), name: 'Operating Systems', color: '#7c8cff',
        topics: [
          { id: uid('p'), name: 'Processes & threads', done: true },
          { id: uid('p'), name: 'Scheduling', done: true },
          { id: uid('p'), name: 'Deadlocks', done: false },
          { id: uid('p'), name: 'Memory management', done: false },
          { id: uid('p'), name: 'File systems', done: false }
        ]
      },
      {
        id: uid('s'), name: 'DBMS', color: '#3ddc97',
        topics: [
          { id: uid('p'), name: 'ER model', done: true },
          { id: uid('p'), name: 'Normalisation', done: true },
          { id: uid('p'), name: 'SQL joins', done: true },
          { id: uid('p'), name: 'Transactions & ACID', done: false },
          { id: uid('p'), name: 'Indexing', done: false }
        ]
      }
    ];

    return s;
  }

  function load() {
    var raw;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (!raw) return seed();
    try {
      var saved = JSON.parse(raw);
      var base = defaults();
      var out = {
        version: base.version,
        settings: Object.assign({}, base.settings, saved.settings || {}),
        tasks: Array.isArray(saved.tasks) ? saved.tasks : [],
        habits: Array.isArray(saved.habits) ? saved.habits : [],
        expenses: Array.isArray(saved.expenses) ? saved.expenses : [],
        subjects: Array.isArray(saved.subjects) ? saved.subjects : []
      };
      // v2: the app moved to the light neomorphic look — start existing users there once
      if ((saved.version || 1) < 2) out.settings.theme = 'light';
      return out;
    } catch (e) {
      console.error('Kite: could not parse saved data', e);
      return defaults();
    }
  }

  var state = load();

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      console.error('Kite: save failed', e);
      return false;
    }
  }

  window.Store = {
    KEY: KEY,
    get state() { return state; },
    save: save,
    uid: uid,
    defaults: defaults,
    reset: function () { state = defaults(); save(); },
    loadSamples: function () { state = seed(); save(); },
    toJSON: function () { return JSON.stringify(state, null, 2); },
    importJSON: function (text) {
      var parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object') throw new Error('Not a Kite backup');
      var base = defaults();
      state = {
        version: base.version,
        settings: Object.assign({}, base.settings, parsed.settings || {}),
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
        habits: Array.isArray(parsed.habits) ? parsed.habits : [],
        expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
        subjects: Array.isArray(parsed.subjects) ? parsed.subjects : []
      };
      save();
      return state;
    }
  };
})();
