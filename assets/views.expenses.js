/* Kite — money view. */
(function () {
  'use strict';

  var U = App.U, D = App.Data, I = App.ICONS;

  var CATEGORIES = ['Food', 'Travel', 'Shopping', 'Bills', 'Books', 'Health', 'Fun', 'Other'];

  function monthOf(e) { return String(e.date).slice(0, 7); }

  function openBudget() {
    var s = Store.state;
    App.modal({
      title: 'Monthly budget',
      submitLabel: 'Save',
      body: '<div class="field"><label for="b-amt">Budget per month</label>' +
        '<input id="b-amt" name="budget" type="number" min="0" step="100" value="' + (+s.settings.monthlyBudget || 0) + '"></div>' +
        '<p class="page-sub" style="margin-top:10px">Set 0 to turn the budget bar off.</p>',
      onSubmit: function (data) {
        s.settings.monthlyBudget = Math.max(0, +data.budget || 0);
        Store.save();
        App.render();
        App.toast('Budget saved', 'ok');
        return false;
      }
    });
  }

  App.view('money', {
    render: function () {
      var s = Store.state;
      var mk = App.ui.moneyMonth || U.thisMonth();
      var monthExp = D.monthExpenses(mk).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
      var spent = U.sum(monthExp, function (e) { return +e.amount; });
      var budget = +s.settings.monthlyBudget || 0;
      var pct = budget ? Math.round((spent / budget) * 100) : 0;
      var left = budget - spent;

      var prevDate = U.parse(mk + '-01');
      prevDate.setMonth(prevDate.getMonth() - 1);
      var prevKey = U.monthKey(prevDate);
      var prevSpent = U.sum(D.monthExpenses(prevKey), function (e) { return +e.amount; });
      var delta = prevSpent ? Math.round(((spent - prevSpent) / prevSpent) * 100) : null;

      var daysInMonth = new Date(+mk.slice(0, 4), +mk.slice(5, 7), 0).getDate();
      var isThisMonth = mk === U.thisMonth();
      var perDay = isThisMonth ? spent / new Date().getDate() : spent / daysInMonth;

      var cats = {};
      monthExp.forEach(function (e) { cats[e.category] = (cats[e.category] || 0) + (+e.amount); });
      var catKeys = Object.keys(cats).sort(function (a, b) { return cats[b] - cats[a]; });

      var html = '<div class="page-head">' +
        '<div><h1 class="page-title">Money</h1><p class="page-sub">Every rupee in one place</p></div>' +
        '<div class="row shrink">' +
          '<div class="field" style="flex:0 0 auto"><input type="month" value="' + mk + '" data-change="money.month" aria-label="Month"></div>' +
          '<button class="btn btn-sm" data-action="money.budget">Budget</button>' +
        '</div>' +
      '</div>';

      /* summary */
      html += '<div class="grid grid-4" style="margin-bottom:14px">' +
        '<div class="stat ' + (budget && spent > budget ? 'red' : 'accent') + '">' +
          '<div class="stat-label">' + (isThisMonth ? 'Spent this month' : 'Spent in ' + U.monthLabel(mk)) + '</div>' +
          '<div class="stat-value">' + U.money(spent) + '</div>' +
          '<div class="stat-foot">' + (delta === null ? 'no last-month data' : (delta > 0 ? '+' + delta + '% vs last month' : delta + '% vs last month')) + '</div>' +
        '</div>' +
        '<div class="stat">' +
          '<div class="stat-label">Budget</div>' +
          '<div class="stat-value">' + (budget ? U.money(budget) : '—') + '</div>' +
          '<div class="stat-foot">' + (budget ? pct + '% used' : 'tap Budget to set one') + '</div>' +
        '</div>' +
        '<div class="stat ' + (left < 0 ? 'red' : 'green') + '">' +
          '<div class="stat-label">' + (left < 0 ? 'Over budget' : 'Left to spend') + '</div>' +
          '<div class="stat-value">' + (budget ? U.money(Math.abs(left)) : '—') + '</div>' +
          '<div class="stat-foot">' + (budget && left > 0 ? 'about ' + U.money(Math.round(left / Math.max(1, daysInMonth - new Date().getDate() + 1))) + '/day to month end' : '') + '</div>' +
        '</div>' +
        '<div class="stat">' +
          '<div class="stat-label">Average per day</div>' +
          '<div class="stat-value">' + U.money(Math.round(perDay)) + '</div>' +
          '<div class="stat-foot">' + monthExp.length + ' entries logged</div>' +
        '</div>' +
      '</div>';

      if (budget) {
        html += '<div class="card" style="margin-bottom:14px;padding:14px 18px">' +
          '<div class="bar ' + (spent > budget ? 'red' : pct > 80 ? '' : 'green') + '"><i style="width:' + U.clamp(pct, 1, 100) + '%"></i></div>' +
        '</div>';
      }

      /* add form */
      html += '<div class="card" style="margin-bottom:14px">' +
        '<div class="card-head"><h3>Add an expense</h3></div>' +
        '<form data-form="money.add" class="row">' +
          '<div class="field" style="flex:0 0 130px"><label for="x-amt">Amount</label>' +
            '<input id="x-amt" name="amount" type="number" min="0" step="0.01" placeholder="0" required></div>' +
          '<div class="field" style="flex:0 0 140px"><label for="x-cat">Category</label>' +
            '<select id="x-cat" name="category">' + CATEGORIES.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label for="x-note">Note</label>' +
            '<input id="x-note" name="note" type="text" placeholder="What was it for?"></div>' +
          '<div class="field" style="flex:0 0 150px"><label for="x-date">Date</label>' +
            '<input id="x-date" name="date" type="date" value="' + U.today() + '"></div>' +
          '<button class="btn btn-primary" type="submit">' + I.plus + ' Add</button>' +
        '</form>' +
      '</div>';

      html += '<div class="grid grid-2" style="align-items:start">';

      /* categories */
      html += '<div class="card">' +
        '<div class="card-head"><h3>Where it went</h3></div>';
      if (!catKeys.length) {
        html += '<div class="empty">Nothing logged for this month.</div>';
      } else {
        var segs = catKeys.map(function (c, i) {
          return { value: cats[c], color: App.CAT_COLORS[i % App.CAT_COLORS.length] };
        });
        html += '<div class="donut-wrap">' +
          App.donut(segs, U.money(spent), U.monthLabel(mk).split(' ')[0]) +
          '<div class="legend">';
        catKeys.forEach(function (c, i) {
          var w = spent ? Math.round((cats[c] / spent) * 100) : 0;
          html += '<div class="legend-row">' +
            '<i style="background:' + App.CAT_COLORS[i % App.CAT_COLORS.length] + '"></i>' +
            U.esc(c) + '<b>' + U.money(cats[c]) + '</b><span>' + w + '%</span>' +
          '</div>';
        });
        html += '</div></div>';
      }
      html += '</div>';

      /* list */
      html += '<div class="card">' +
        '<div class="card-head"><h3>' + U.monthLabel(mk) + '</h3>' +
          '<span class="page-sub">' + monthExp.length + ' entries</span></div>';
      if (!monthExp.length) {
        html += '<div class="empty"><strong>No expenses yet</strong>Add your first one above.</div>';
      } else {
        monthExp.forEach(function (e) {
          html += '<div class="expense">' +
            '<div class="expense-main">' +
              '<div class="expense-note">' + U.esc(e.note || e.category) + '</div>' +
              '<div class="expense-cat">' + U.esc(e.category) + ' · ' + U.shortDate(e.date) + '</div>' +
            '</div>' +
            '<div class="expense-amt">' + U.money(e.amount) + '</div>' +
            '<button class="icon-btn danger" data-action="money.del" data-id="' + e.id + '" aria-label="Delete">' + I.trash + '</button>' +
          '</div>';
        });
      }
      html += '</div>';

      html += '</div>'; // grid
      return html;
    }
  });

  App.action('money.budget', openBudget);

  App.action('money.month', function (el) {
    App.ui.moneyMonth = el.value || U.thisMonth();
    App.render();
  });

  App.action('money.del', function (el) {
    var id = el.dataset.id;
    Store.state.expenses = Store.state.expenses.filter(function (x) { return x.id !== id; });
    Store.save();
    App.render();
    App.toast('Entry removed');
  });

  App.form('money.add', function (fd, form) {
    var amount = +fd.get('amount');
    if (!(amount > 0)) { App.toast('Enter an amount above zero', 'bad'); return; }
    var date = fd.get('date') || U.today();
    Store.state.expenses.push({
      id: Store.uid('e'),
      amount: Math.round(amount * 100) / 100,
      category: fd.get('category') || 'Other',
      note: String(fd.get('note') || '').trim(),
      date: date
    });
    App.ui.moneyMonth = date.slice(0, 7);
    Store.save();
    App.render();
    App.toast('Added ' + U.money(amount), 'ok');
  });
})();
