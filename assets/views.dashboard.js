/* Kite — Today / dashboard view (bento layout). */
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

      var habitsTotal = s.habits.length;
      var habitsDone = D.habitsDoneToday();
      var habitPct = habitsTotal ? Math.round((habitsDone / habitsTotal) * 100) : 0;

      var mk = U.thisMonth();
      var monthExp = D.monthExpenses(mk);
      var spent = U.sum(monthExp, function (e) { return +e.amount; });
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

      html += '<div class="bento">';

      /* hero */
      html += '<div class="tile tile-hero tile-ink">' +
        '<p class="hero-eyebrow">' + new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }) + '</p>' +
        '<h1 class="hero-title">' + greet + '</h1>' +
        '<p class="page-sub">' + (due.length || late.length
          ? due.length + ' due today' + (late.length ? ' · ' + late.length + ' overdue' : '') + ' · ' + open.length + ' open in total'
          : 'Nothing due today. ' + open.length + ' open in total.') + '</p>' +
      '</div>';

      /* cta */
      html += '<div class="tile tile-cta">' +
        '<button class="btn btn-primary btn-block" data-action="task.new">' + I.plus + ' New task</button>' +
        '<p class="page-sub" style="text-align:center">' + (habitsTotal ? habitsDone + '/' + habitsTotal + ' habits done' : 'Add your first habit') + '</p>' +
      '</div>';

      /* stats */
      html += '<div class="tile tile-stat tile-yellow">' +
        '<div class="stat-label">Due today</div>' +
        '<div class="stat-value">' + due.length + (late.length ? ' <small>+' + late.length + '</small>' : '') + '</div>' +
        '<div class="stat-foot">' + (late.length ? late.length + ' running late' : 'all on time') + '</div>' +
      '</div>';

      html += '<div class="tile tile-stat tile-mint">' +
        '<div class="stat-label">Habits</div>' +
        '<div class="stat-value">' + habitsDone + '<small>/' + habitsTotal + '</small></div>' +
        '<div class="stat-foot">' + habitPct + '% of today</div>' +
      '</div>';

      html += '<div class="tile tile-stat tile-orange">' +
        '<div class="stat-label">Spent this month</div>' +
        '<div class="stat-value">' + U.money(spent) + '</div>' +
        '<div class="stat-foot">' + (budget ? 'of ' + U.money(budget) : 'no budget set') + '</div>' +
      '</div>';

      html += '<div class="tile tile-stat tile-coral">' +
        '<div class="stat-label">Study</div>' +
        '<div class="stat-value">' + studyPct + '<small>%</small></div>' +
        '<div class="stat-foot">' + s.subjects.length + ' subjects tracked</div>' +
      '</div>';

      /* focus */
      html += '<div class="tile tile-wide">' +
        '<div class="card-head"><h3>Needs you today</h3><button class="link" data-action="nav.go" data-nav="tasks">All tasks</button></div>';
      if (!focus.length) {
        html += '<div class="empty"><strong>Nothing due today</strong>Enjoy it, or plan ahead in Tasks.</div>';
      } else {
        html += '<div class="task-list">' + focus.slice(0, 6).map(function (t) { return taskRow(t, true); }).join('') + '</div>';
        if (focus.length > 6) html += '<p class="page-sub" style="margin-top:12px">+' + (focus.length - 6) + ' more in Tasks</p>';
      }
      html += '</div>';

      /* habits */
      html += '<div class="tile tile-side tile-lilac">' +
        '<div class="card-head"><h3>Habits</h3><button class="link" data-action="nav.go" data-nav="habits">Open</button></div>';
      if (!s.habits.length) {
        html += '<div class="empty"><strong>No habits yet</strong>Add one in the Habits tab.</div>';
      } else {
        html += '<div class="task-list">';
        s.habits.slice(0, 4).forEach(function (h) {
          var on = !!h.log[today];
          var streak = D.habitStreak(h);
          html += '<div class="habit habit-sm">' +
            '<span class="habit-dot" style="background:' + h.color + '"></span>' +
            '<div class="habit-main"><div class="habit-name" style="font-size:14px">' + U.esc(h.name) + '</div>' +
            '<div class="habit-sub">' + (streak > 0 ? streak + ' day streak' : 'not started yet') + '</div></div>' +
            '<button class="habit-toggle' + (on ? ' on' : '') + '" data-action="habit.toggle" data-id="' + h.id + '" aria-label="Toggle habit">' + I.check + '</button>' +
          '</div>';
        });
        html += '</div>';
      }
      html += '</div>';

      /* upcoming */
      html += '<div class="tile tile-half">' +
        '<div class="card-head"><h3>Next 7 days</h3></div>';
      if (!soon.length) {
        html += '<div class="empty">Nothing scheduled this week.</div>';
      } else {
        html += '<div class="task-list">' + soon.slice(0, 4).map(function (t) { return taskRow(t, true); }).join('') + '</div>';
      }
      html += '</div>';

      /* money */
      html += '<div class="tile tile-half">' +
        '<div class="card-head"><h3>This month</h3><button class="link" data-action="nav.go" data-nav="money">Details</button></div>';
      if (!spent) {
        html += '<div class="empty">No spending logged this month.</div>';
      } else {
        var cats = {};
        monthExp.forEach(function (e) { cats[e.category] = (cats[e.category] || 0) + (+e.amount); });
        var catKeys = Object.keys(cats).sort(function (a, b) { return cats[b] - cats[a]; });
        var segs = catKeys.map(function (c, i) {
          return { value: cats[c], color: App.CAT_COLORS[i % App.CAT_COLORS.length] };
        });

        html += '<div style="display:flex;gap:20px;align-items:center;flex-wrap:wrap">' +
          '<div style="flex:0 0 128px;max-width:128px">' + App.donut(segs, U.money(spent), 'spent', 'sm') + '</div>' +
          '<div class="legend" style="flex:1 1 130px">';
        catKeys.slice(0, 4).forEach(function (c, i) {
          html += '<div class="legend-row">' +
            '<i style="background:' + App.CAT_COLORS[i % App.CAT_COLORS.length] + '"></i>' +
            U.esc(c) + '<b>' + U.money(cats[c]) + '</b></div>';
        });
        html += '</div></div>';

        if (budget) {
          html += '<div style="margin-top:18px">' +
            '<div style="display:flex;justify-content:space-between;margin-bottom:8px">' +
              '<span class="page-sub">' + budgetPct + '% of ' + U.money(budget) + ' budget</span>' +
              '<span class="page-sub">' + (budget > spent ? U.money(budget - spent) + ' left' : U.money(spent - budget) + ' over') + '</span>' +
            '</div>' +
            '<div class="bar ' + (spent > budget ? 'red' : 'green') + '"><i style="width:' + U.clamp(budgetPct, 2, 100) + '%"></i></div>' +
          '</div>';
        }
      }
      html += '</div>';

      html += '</div>'; // bento

      html += '<p class="page-sub" style="text-align:center;margin-top:28px">Kite v' + App.version + ' · your data stays in this browser</p>';

      return html;
    }
  });
})();
