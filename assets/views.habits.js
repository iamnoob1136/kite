/* Kite — habits view. */
(function () {
  'use strict';

  var U = App.U, D = App.Data, I = App.ICONS;

  var COLORS = ['#7c8cff', '#3ddc97', '#f5b544', '#ff6b6b', '#5aa9ff', '#b18bff'];

  function swatches(selected) {
    return COLORS.map(function (c, i) {
      return '<label style="cursor:pointer;display:inline-flex;position:relative">' +
        '<input type="radio" name="color" value="' + c + '"' + ((selected || COLORS[0]) === c ? ' checked' : '') + ' style="position:absolute;opacity:0;pointer-events:none">' +
        '<span class="swatch" data-color="' + c + '" style="width:26px;height:26px;border-radius:8px;background:' + c + ';display:inline-block;border:2px solid ' + ((selected || COLORS[0]) === c ? 'var(--text)' : 'transparent') + '"></span>' +
      '</label>';
    }).join('');
  }

  function heat(h) {
    var cells = '';
    var today = U.today();
    for (var i = 13; i >= 0; i--) {
      var d = U.addDays(today, -i);
      cells += '<span data-action="habit.day" data-id="' + h.id + '" data-date="' + d + '"' +
        ' title="' + U.shortDate(d) + '" class="' + (h.log[d] ? 'on' : '') + (i === 0 ? ' today' : '') + '"' +
        ' style="cursor:pointer"></span>';
    }
    return '<div class="heat">' + cells + '</div>';
  }

  function habitRow(h) {
    var today = U.today();
    var on = !!h.log[today];
    var streak = D.habitStreak(h);
    var best = D.habitBest(h);
    var last14 = 0;
    for (var i = 0; i < 14; i++) if (h.log[U.addDays(today, -i)]) last14++;

    return '<div class="card" style="padding:15px">' +
      '<div class="habit" style="border:0;padding:0;background:none">' +
        '<span class="habit-dot" style="background:' + h.color + '"></span>' +
        '<div class="habit-main">' +
          '<div class="habit-name">' + U.esc(h.name) + '</div>' +
          '<div class="habit-sub">' + (best ? 'best ' + best + ' days · ' : '') + last14 + '/14 in the last two weeks</div>' +
        '</div>' +
        (streak ? '<div class="habit-streak">' + I.flame + streak + '</div>' : '') +
        '<button class="habit-toggle' + (on ? ' on' : '') + '" data-action="habit.toggle" data-id="' + h.id + '" aria-label="Toggle today">' + I.check + '</button>' +
        '<button class="icon-btn" data-action="habit.edit" data-id="' + h.id + '" aria-label="Edit">' + I.edit + '</button>' +
        '<button class="icon-btn danger" data-action="habit.del" data-id="' + h.id + '" aria-label="Delete">' + I.trash + '</button>' +
      '</div>' +
      heat(h) +
    '</div>';
  }

  function openEditor(h) {
    App.modal({
      title: h ? 'Edit habit' : 'New habit',
      submitLabel: h ? 'Save' : 'Add habit',
      body:
        '<div class="field" style="margin-bottom:14px"><label for="h-name">Habit</label>' +
        '<input id="h-name" name="name" type="text" required placeholder="Read 20 pages" value="' + U.esc(h ? h.name : '') + '"></div>' +
        '<div class="field"><label>Colour</label><div style="display:flex;gap:8px">' + swatches(h ? h.color : COLORS[0]) + '</div></div>',
      onSubmit: function (data, form) {
        var name = String(data.name || '').trim();
        if (!name) { App.toast('Give the habit a name', 'bad'); return true; }
        var color = data.color || COLORS[0];
        if (h) {
          h.name = name; h.color = color;
          App.toast('Habit updated', 'ok');
        } else {
          Store.state.habits.push({ id: Store.uid('h'), name: name, color: color, createdAt: Date.now(), log: {} });
          App.toast('Habit added', 'ok');
        }
        Store.save();
        App.render();
        return false;
      }
    });
  }

  App.view('habits', {
    render: function () {
      var s = Store.state;
      var today = U.today();
      var done = D.habitsDoneToday();
      var total = s.habits.length;
      var pct = total ? Math.round((done / total) * 100) : 0;

      var html = '<div class="page-head">' +
        '<div><h1 class="page-title">Habits</h1><p class="page-sub">' +
          (total ? done + ' of ' + total + ' done today' : 'Small things, every day') + '</p></div>' +
        '<button class="btn btn-primary" data-action="habit.new">' + I.plus + ' New habit</button>' +
      '</div>';

      if (total) {
        html += '<div class="card" style="margin-bottom:16px">' +
          '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:9px">' +
            '<span class="section-title" style="margin:0">Today · ' + U.shortDate(today) + '</span>' +
            '<span class="pct">' + pct + '%</span>' +
          '</div>' +
          '<div class="bar green"><i style="width:' + pct + '%"></i></div>' +
        '</div>';
      }

      if (!total) {
        html += '<div class="card"><div class="empty"><strong>No habits yet</strong>Start with two or three you can actually keep.</div></div>';
      } else {
        html += s.habits.map(habitRow).join('');
      }

      html += '<p class="page-sub" style="margin-top:18px">Tap any square in the strip to fix a day you forgot.</p>';
      return html;
    }
  });

  App.action('habit.new', function () { openEditor(null); });

  App.action('habit.edit', function (el) {
    var h = Store.state.habits.filter(function (x) { return x.id === el.dataset.id; })[0];
    if (h) openEditor(h);
  });

  App.action('habit.toggle', function (el) {
    var h = Store.state.habits.filter(function (x) { return x.id === el.dataset.id; })[0];
    if (!h) return;
    var today = U.today();
    if (h.log[today]) delete h.log[today]; else h.log[today] = 1;
    Store.save();
    App.render();
    if (h.log[today]) {
      var st = D.habitStreak(h);
      App.toast(st > 1 ? st + ' day streak' : 'Logged for today', 'ok');
    }
  });

  App.action('habit.day', function (el) {
    var h = Store.state.habits.filter(function (x) { return x.id === el.dataset.id; })[0];
    if (!h) return;
    var d = el.dataset.date;
    if (h.log[d]) delete h.log[d]; else h.log[d] = 1;
    Store.save();
    App.render();
  });

  App.action('habit.del', function (el) {
    var h = Store.state.habits.filter(function (x) { return x.id === el.dataset.id; })[0];
    if (!h) return;
    App.modal({
      title: 'Delete habit?',
      submitLabel: 'Delete',
      body: '<p class="page-sub">“' + U.esc(h.name) + '” and its history will be removed. This cannot be undone.</p>',
      onSubmit: function () {
        Store.state.habits = Store.state.habits.filter(function (x) { return x.id !== h.id; });
        Store.save();
        App.render();
        App.toast('Habit deleted');
        return false;
      }
    });
  });

  /* keep swatch ring in sync while the colour radio changes */
  document.addEventListener('change', function (e) {
    if (e.target.name !== 'color') return;
    var wrap = e.target.closest('div');
    if (!wrap) return;
    Array.prototype.forEach.call(wrap.querySelectorAll('.swatch'), function (sw) {
      sw.style.borderColor = sw.dataset.color === e.target.value ? 'var(--text)' : 'transparent';
    });
  });
})();
