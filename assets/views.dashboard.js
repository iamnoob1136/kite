/* Kite — Today / dashboard view. */
(function () {
  'use strict';

  var U = App.U, D = App.Data, I = App.ICONS;

  function taskRow(t, compact) {
    var today = U.today();
    var late = !t.done && t.due && t.due < today;
    var cls = 'task' + (t.done ? ' done' : '') + (late ? ' overdue' : '');
    var meta = '';
    if (t.due) {
      var dcls = t.due === today ? 'due-today' : (late ? 'due-over' : '');
      meta += '<span class="chip ' + dcls + '">' + U.dueLabel(t.due) + (t.time ? ' · ' + t.time : '') + '</span>';
    }
    if (t.priority === 'high') meta += '<span class="chip p-high">High</span>';
    return '<div class="' + cls + '">' +
      '<button class="check' + (t.done ? ' on' : '') + '" data-action="task.toggle" data-id="' + t.id + '" aria-label="Toggle done">' + I.check + '</button>' +
      '<div class="task-main">' +
        '<div class="task-title">' + U.esc(t.title) + '</div>' +
        (meta ? '<div class="task-meta">' + meta + '</div>' : '') +
        (!compact && t.notes ? '<div class="task-notes">' + U.esc(t.notes) + '</div>' : '') +
      '</div>' +
    '</div>';
  }

  App.view('dashboard', {
    render: function () {
      var s = Store.state;
      var today = U.today();
      var open = D.openTasks();
      var late = D.overdue();
      var due = D.dueToday();
      var focus = due.concat(late.filter(function (t) { return due.indexOf(t) === -1; }));
      var doneToday = s.tasks.filter(function (t) { return t.done && t.doneAt === today; }).length;

      var habitsTotal = s.habits.length;
      var habitsDone = D.habitsDoneToday();
      var habitPct = habitsTotal ? Math.round((habitsDone / habitsTotal) * 100) : 0;

      var mk = U.thisMonth();
      var spent = U.sum(D.monthExpenses(mk), function (e) { return +e.amount; });
      var budget = +s.settings.monthlyBudget || 0;
      var budgetPct = budget ? Math.round((spent / budget) * 100) : 0;

      var studyPct = D.studyPct();

      var soon = s.tasks.filter(function (t) {
        return !t.done && t.due && t.due > today && t.due <= U.addDays(today, 7);
      }).sort(function (a, b) { return a.due < b.due ? -1 : 1; });

      var greet = (function () {
        var h = new Date().getHours();
        if (h < 5) return 'Still up';
        if (h < 12) return 'Good morning';
        if (h < 17) return 'Good afternoon';
        return 'Good evening';
      })();

      var html = '';

      if (s.settings.sample) {
        html += '<div class="banner">' +
          '<p><strong>Sample data is loaded</strong> so you can see how everything works. Clear it whenever you want a blank slate.</p>' +
          '<button class="btn btn-sm" data-action="settings.clearSamples">Clear samples</button>' +
        '</div>';
      }

      html += '<div class="page-head">' +
        '<div><h1 class="page-title">' + greet + '</h1>' +
        '<p class="page-sub">' + new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '</p></div>' +
        '<button class="btn btn-primary" data-action="task.new">' + I.plus + ' New task</button>' +
      '</div>';

      html += '<div class="grid grid-4" style="margin-bottom:14px">' +
        '<div class="stat ' + (late.length ? 'red' : '') + '">' +
          '<div class="stat-label">Due today</div>' +
          '<div class="stat-value">' + due.length + (late.length ? ' <small>+' + late.length + ' late</small>' : '') + '</div>' +
          '<div class="stat-foot">' + open.length + ' open in total</div>' +
        '</div>' +
        '<div class="stat green">' +
          '<div class="stat-label">Habits today</div>' +
          '<div class="stat-value">' + habitsDone + '<small>/' + habitsTotal + '</small></div>' +
          '<div class="stat-foot">' + habitPct + '% of your day done</div>' +
        '</div>' +
        '<div class="stat ' + (budget && spent > budget ? 'red' : 'accent') + '">' +
          '<div class="stat-label">Spent this month</div>' +
          '<div class="stat-value">' + U.money(spent) + '</div>' +
          '<div class="stat-foot">' + (budget ? 'of ' + U.money(budget) + ' budget' : 'no budget set') + '</div>' +
        '</div>' +
        '<div class="stat">' +
          '<div class="stat-label">Study progress</div>' +
          '<div class="stat-value">' + studyPct + '<small>%</small></div>' +
          '<div class="stat-foot">' + s.subjects.length + ' subjects tracked</div>' +
        '</div>' +
      '</div>';

      html += '<div class="grid grid-2">';

      /* focus list */
      html += '<div class="card">' +
        '<div class="card-head"><h3>Needs you today</h3><button class="link" data-action="nav.go" data-nav="tasks">All tasks</button></div>';
      if (!focus.length) {
        html += '<div class="empty"><strong>Nothing due today</strong>Enjoy it, or plan ahead in Tasks.</div>';
      } else {
        html += '<div class="task-list">' + focus.slice(0, 6).map(function (t) { return taskRow(t, true); }).join('') + '</div>';
        if (focus.length > 6) html += '<p class="page-sub" style="margin-top:10px">+' + (focus.length - 6) + ' more in Tasks</p>';
      }
      html += '</div>';

      /* habits */
      html += '<div class="card">' +
        '<div class="card-head"><h3>Habits</h3><button class="link" data-action="nav.go" data-nav="habits">Open</button></div>';
      if (!s.habits.length) {
        html += '<div class="empty"><strong>No habits yet</strong>Add one in the Habits tab.</div>';
      } else {
        html += '<div class="task-list">';
        s.habits.slice(0, 5).forEach(function (h) {
          var on = !!h.log[today];
          var streak = D.habitStreak(h);
          html += '<div class="habit" style="padding:10px 12px">' +
            '<span class="habit-dot" style="background:' + h.color + '"></span>' +
            '<div class="habit-main"><div class="habit-name">' + U.esc(h.name) + '</div>' +
            '<div class="habit-sub">' + (streak > 0 ? streak + ' day streak' : 'not started yet') + '</div></div>' +
            '<button class="habit-toggle' + (on ? ' on' : '') + '" data-action="habit.toggle" data-id="' + h.id + '" aria-label="Toggle habit">' + I.check + '</button>' +
          '</div>';
        });
        html += '</div>';
      }
      html += '</div>';

      /* upcoming */
      html += '<div class="card">' +
        '<div class="card-head"><h3>Next 7 days</h3></div>';
      if (!soon.length) {
        html += '<div class="empty">Nothing scheduled this week.</div>';
      } else {
        html += '<div class="task-list">' + soon.slice(0, 5).map(function (t) { return taskRow(t, true); }).join('') + '</div>';
      }
      html += '</div>';

      /* money snapshot */
      html += '<div class="card">' +
        '<div class="card-head"><h3>This month</h3><button class="link" data-action="nav.go" data-nav="money">Details</button></div>';
      if (!spent) {
        html += '<div class="empty">No spending logged this month.</div>';
      } else {
        html += '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px">' +
          '<span class="stat-value" style="font-size:21px">' + U.money(spent) + '</span>' +
          '<span class="page-sub">' + (budget ? Math.round(budgetPct) + '% of budget' : '') + '</span></div>' +
          '<div class="bar ' + (budget && spent > budget ? 'red' : 'green') + '"><i style="width:' + U.clamp(budget ? budgetPct : 100, 2, 100) + '%"></i></div>';
        var cats = {};
        D.monthExpenses(mk).forEach(function (e) { cats[e.category] = (cats[e.category] || 0) + (+e.amount); });
        var top = Object.keys(cats).sort(function (a, b) { return cats[b] - cats[a]; }).slice(0, 3);
        html += '<div style="margin-top:14px">';
        top.forEach(function (c) {
          var w = Math.round((cats[c] / spent) * 100);
          html += '<div class="cat-row"><span class="cat-name">' + U.esc(c) + '</span><span class="cat-amt">' + U.money(cats[c]) + '</span>' +
            '<div class="bar" style="height:6px"><i style="width:' + w + '%"></i></div></div>';
        });
        html += '</div>';
      }
      html += '</div>';

      html += '</div>'; // grid

      html += '<p class="page-sub" style="text-align:center;margin-top:26px">Kite v' + App.version + ' · your data stays in this browser</p>';

      return html;
    }
  });
})();
