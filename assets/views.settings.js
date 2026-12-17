/* Kite — settings view. */
(function () {
  'use strict';

  var U = App.U, I = App.ICONS;

  function bytes() {
    try { return (localStorage.getItem(Store.KEY || 'kite.tracker.v1') || '').length; } catch (e) { return 0; }
  }

  function exportFile() {
    var data = Store.toJSON();
    var blob = new Blob([data], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'kite-backup-' + U.today() + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    App.toast('Backup downloaded', 'ok');
  }

  function confirmReset(title, text, onYes) {
    App.modal({
      title: title,
      submitLabel: 'Yes, do it',
      body: '<p class="page-sub">' + text + '</p>',
      onSubmit: function () { onYes(); return false; }
    });
  }

  App.view('settings', {
    render: function () {
      var s = Store.state;
      var size = (bytes() / 1024).toFixed(1);
      var taskCount = s.tasks.length;
      var habitCount = s.habits.length;
      var expenseCount = s.expenses.length;
      var topicCount = U.sum(s.subjects, function (x) { return x.topics.length; });
      var notifState = ('Notification' in window) ? Notification.permission : 'unsupported';

      var html = '<div class="page-head"><div><h1 class="page-title">Settings</h1>' +
        '<p class="page-sub">Everything here is stored on this device only</p></div></div>';

      html += '<div class="grid grid-2" style="align-items:start">';
      html += '<div class="card">' +
        '<div class="card-head"><h3>Look</h3></div>' +
        '<div class="row" style="margin-bottom:12px">' +
          '<div class="field"><label>Theme</label>' +
            '<div class="tabs" style="width:100%">' +
              '<button class="tab' + (s.settings.theme !== 'light' ? ' active' : '') + '" data-action="settings.theme.set" data-theme="dark">Dark</button>' +
              '<button class="tab' + (s.settings.theme === 'light' ? ' active' : '') + '" data-action="settings.theme.set" data-theme="light">Light</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="row">' +
          '<div class="field"><label>Currency symbol</label>' +
            '<select data-change="settings.currency">' +
              ['₹', '$', '€', '£', 'AED '].map(function (c) {
                return '<option value="' + c + '"' + (s.settings.currency === c ? ' selected' : '') + '>' + c + '</option>';
              }).join('') +
            '</select></div>' +
          '<div class="field"><label>Monthly budget</label>' +
            '<button class="btn" style="justify-content:flex-start" data-action="money.budget">' +
              (s.settings.monthlyBudget ? U.money(s.settings.monthlyBudget) : 'Not set') + '</button></div>' +
        '</div>' +
      '</div>';

      /* reminders */
      html += '<div class="card">' +
        '<div class="card-head"><h3>Reminders</h3></div>' +
        '<p class="page-sub" style="margin-bottom:12px">Tasks with a reminder time pop a notification while Kite is open in a tab. Status: <strong>' + notifState + '</strong>.</p>' +
        '<button class="btn btn-block" data-action="settings.notify">' + I.bell + ' ' +
          (notifState === 'granted' ? 'Send a test notification' : 'Enable notifications') + '</button>' +
        '<p class="page-sub" style="margin-top:10px">On iPhone, notifications only work after you add Kite to your Home Screen.</p>' +
      '</div>';

      /* data */
      html += '<div class="card">' +
        '<div class="card-head"><h3>Your data</h3></div>' +
        '<p class="page-sub" style="margin-bottom:12px">' + taskCount + ' tasks · ' + habitCount + ' habits · ' +
          expenseCount + ' expenses · ' + topicCount + ' topics · ' + size + ' KB used</p>' +
        '<div class="row">' +
          '<button class="btn" data-action="settings.export">' + I.down + ' Export backup</button>' +
          '<button class="btn" data-action="settings.import">' + I.up + ' Import backup</button>' +
        '</div>' +
        '<input type="file" id="import-file" accept="application/json,.json" style="display:none">' +
        '<p class="page-sub" style="margin-top:10px">Export before switching browsers or phones, then import on the other device.</p>' +
      '</div>';

      /* danger */
      html += '<div class="card">' +
        '<div class="card-head"><h3>Start over</h3></div>' +
        '<div class="row">' +
          '<button class="btn" data-action="settings.samples">Load sample data</button>' +
          '<button class="btn btn-danger" data-action="settings.reset">Erase everything</button>' +
        '</div>' +
        '<p class="page-sub" style="margin-top:10px">Erasing clears this browser only. Export first if you want a copy.</p>' +
      '</div>';

      html += '</div>';

      html += '<p class="page-sub" style="text-align:center;margin-top:24px">Kite v' + App.version + ' · built 18 Dec 2026</p>';
      return html;
    }
  });

  /* ---- actions ---- */

  App.action('settings.theme', function () {
    Store.state.settings.theme = Store.state.settings.theme === 'light' ? 'dark' : 'light';
    Store.save();
    App.applyTheme();
    App.render();
  });

  App.action('settings.theme.set', function (el) {
    Store.state.settings.theme = el.dataset.theme;
    Store.save();
    App.applyTheme();
    App.render();
  });

  App.action('settings.currency', function (el) {
    Store.state.settings.currency = el.value;
    Store.save();
    App.render();
  });

  App.action('settings.notify', function () {
    if (!('Notification' in window)) { App.toast('This browser cannot show notifications', 'bad'); return; }
    if (Notification.permission === 'granted') { App.notify('Kite test', 'Notifications are working'); return; }
    Notification.requestPermission().then(function (p) {
      App.toast(p === 'granted' ? 'Notifications on' : 'Permission not granted', p === 'granted' ? 'ok' : 'bad');
      App.render();
    });
  });

  App.action('settings.export', exportFile);

  App.action('settings.import', function () {
    var input = document.getElementById('import-file');
    if (!input) return;
    input.value = '';
    input.click();
  });

  document.addEventListener('change', function (e) {
    if (e.target.id !== 'import-file' || !e.target.files || !e.target.files[0]) return;
    var file = e.target.files[0];
    var reader = new FileReader();
    reader.onload = function () {
      try {
        Store.importJSON(String(reader.result));
        App.applyTheme();
        App.render();
        App.toast('Backup restored', 'ok');
      } catch (err) {
        console.error(err);
        App.toast('That file is not a Kite backup', 'bad');
      }
    };
    reader.onerror = function () { App.toast('Could not read that file', 'bad'); };
    reader.readAsText(file);
  });

  App.action('settings.samples', function () {
    confirmReset('Load sample data?', 'This replaces everything currently saved with the demo data.', function () {
      Store.loadSamples();
      App.applyTheme();
      App.go('dashboard');
      App.render();
      App.toast('Sample data loaded', 'ok');
    });
  });

  App.action('settings.reset', function () {
    confirmReset('Erase all data?', 'Tasks, habits, expenses and study progress on this device will be deleted. This cannot be undone.', function () {
      Store.reset();
      App.applyTheme();
      App.go('dashboard');
      App.render();
      App.toast('Everything cleared');
    });
  });

  App.action('settings.clearSamples', function () {
    Store.reset();
    App.applyTheme();
    App.go('dashboard');
    App.render();
    App.toast('Sample data cleared — start fresh', 'ok');
  });
})();
