/* Kite — tasks view. */
(function () {
  'use strict';

  var U = App.U, D = App.Data, I = App.ICONS;

  function taskForm(t) {
    t = t || {};
    var opts = ['low', 'med', 'high'].map(function (p) {
      var name = { low: 'Low', med: 'Medium', high: 'High' }[p];
      return '<option value="' + p + '"' + ((t.priority || 'med') === p ? ' selected' : '') + '>' + name + '</option>';
    }).join('');
    return '' +
      '<div class="field" style="margin-bottom:12px"><label for="m-title">Task</label>' +
        '<input id="m-title" name="title" type="text" required placeholder="What needs doing?" value="' + U.esc(t.title || '') + '"></div>' +
      '<div class="row" style="margin-bottom:12px">' +
        '<div class="field"><label for="m-due">Due date</label><input id="m-due" name="due" type="date" value="' + U.esc(t.due || U.today()) + '"></div>' +
        '<div class="field" style="flex:0 0 120px"><label for="m-time">Reminder</label><input id="m-time" name="time" type="time" value="' + U.esc(t.time || '') + '"></div>' +
      '</div>' +
      '<div class="row" style="margin-bottom:12px">' +
        '<div class="field"><label for="m-priority">Priority</label><select id="m-priority" name="priority">' + opts + '</select></div>' +
        '<div class="field"><label for="m-tags">Tags (comma separated)</label><input id="m-tags" name="tags" type="text" placeholder="college, money" value="' + U.esc((t.tags || []).join(', ')) + '"></div>' +
      '</div>' +
      '<div class="field"><label for="m-notes">Notes</label><textarea id="m-notes" name="notes" placeholder="Anything to remember">' + U.esc(t.notes || '') + '</textarea></div>';
  }

  function applyToTask(t, data) {
    t.title = String(data.title || '').trim();
    t.due = data.due || '';
    t.time = data.time || '';
    t.priority = data.priority || 'med';
    t.tags = String(data.tags || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    t.notes = String(data.notes || '').trim();
    t.notified = false;
    return t.title.length > 0;
  }

  function openEditor(task) {
    App.modal({
      title: task ? 'Edit task' : 'New task',
      submitLabel: task ? 'Save' : 'Add task',
      body: taskForm(task),
      onSubmit: function (data) {
        if (!String(data.title || '').trim()) { App.toast('Give it a title first', 'bad'); return true; }
        if (task) {
          applyToTask(task, data);
          App.toast('Task updated', 'ok');
        } else {
          var t = { id: Store.uid('t'), done: false, doneAt: null, createdAt: Date.now() };
          applyToTask(t, data);
          Store.state.tasks.unshift(t);
          App.toast('Task added', 'ok');
        }
        Store.save();
        App.render();
        return false;
      }
    });
  }

  function row(t) {
    var today = U.today();
    var late = !t.done && t.due && t.due < today;
    var meta = '';
    if (t.due) {
      var dcls = t.due === today ? 'due-today' : (late ? 'due-over' : '');
      meta += '<span class="chip ' + dcls + '">' + U.dueLabel(t.due) + (t.time ? ' · ' + t.time : '') + '</span>';
    }
    if (t.priority && t.priority !== 'med') {
      meta += '<span class="chip p-' + t.priority + '">' + (t.priority === 'high' ? 'High' : 'Low') + '</span>';
    }
    (t.tags || []).forEach(function (g) { meta += '<span class="chip tag">#' + U.esc(g) + '</span>'; });

    return '<div class="task' + (t.done ? ' done' : '') + (late ? ' overdue' : '') + '">' +
      '<button class="check' + (t.done ? ' on' : '') + '" data-action="task.toggle" data-id="' + t.id + '" aria-label="Mark done">' + I.check + '</button>' +
      '<div class="task-main">' +
        '<div class="task-title">' + U.esc(t.title) + '</div>' +
        (meta ? '<div class="task-meta">' + meta + '</div>' : '') +
        (t.notes ? '<div class="task-notes">' + U.esc(t.notes) + '</div>' : '') +
      '</div>' +
      '<div class="task-actions">' +
        '<button class="icon-btn" data-action="task.edit" data-id="' + t.id + '" aria-label="Edit">' + I.edit + '</button>' +
        '<button class="icon-btn danger" data-action="task.del" data-id="' + t.id + '" aria-label="Delete">' + I.trash + '</button>' +
      '</div>' +
    '</div>';
  }

  App.view('tasks', {
    render: function () {
      var s = Store.state;
      var today = U.today();
      var f = App.ui.taskFilter;
      var list;

      if (f === 'today') {
        list = s.tasks.filter(function (t) { return !t.done && t.due && t.due <= today; });
      } else if (f === 'upcoming') {
        list = s.tasks.filter(function (t) { return !t.done && (!t.due || t.due > today); });
      } else if (f === 'done') {
        list = s.tasks.filter(function (t) { return t.done; });
      } else {
        list = s.tasks.filter(function (t) { return !t.done; });
      }

      list = list.slice().sort(function (a, b) {
        if (a.done !== b.done) return a.done ? 1 : -1;
        if (!a.due && !b.due) return (b.createdAt || 0) - (a.createdAt || 0);
        if (!a.due) return 1;
        if (!b.due) return -1;
        if (a.due !== b.due) return a.due < b.due ? -1 : 1;
        return (a.time || '99:99') < (b.time || '99:99') ? -1 : 1;
      });

      var counts = {
        today: s.tasks.filter(function (t) { return !t.done && t.due && t.due <= today; }).length,
        upcoming: s.tasks.filter(function (t) { return !t.done && (!t.due || t.due > today); }).length,
        all: s.tasks.filter(function (t) { return !t.done; }).length,
        done: s.tasks.filter(function (t) { return t.done; }).length
      };

      var html = '<div class="page-head">' +
        '<div><h1 class="page-title">Tasks</h1><p class="page-sub">' + counts.all + ' open · ' + counts.today + ' due today or late</p></div>' +
        '<button class="btn btn-primary" data-action="task.new">' + I.plus + ' New task</button>' +
      '</div>';

      html += '<div class="card" style="padding:14px">' +
        '<form data-form="task.quick" class="row">' +
          '<div class="field" style="flex:3 1 200px"><input name="title" type="text" placeholder="Quick add a task and press Enter" autocomplete="off" required></div>' +
          '<div class="field" style="flex:0 0 150px"><input name="due" type="date" value="' + today + '"></div>' +
          '<button class="btn" type="submit">' + I.plus + ' Add</button>' +
        '</form>' +
      '</div>';

      html += '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin:18px 0 12px;flex-wrap:wrap">' +
        '<div class="tabs">' +
          ['today', 'upcoming', 'all', 'done'].map(function (k) {
            var label = { today: 'Today & late', upcoming: 'Upcoming', all: 'All open', done: 'Done' }[k];
            return '<button class="tab' + (f === k ? ' active' : '') + '" data-action="task.filter" data-filter="' + k + '">' + label + ' <span style="opacity:.55">' + counts[k] + '</span></button>';
          }).join('') +
        '</div>' +
        (f === 'done' && counts.done ? '<button class="btn btn-sm btn-danger" data-action="task.clearDone">Clear done</button>' : '') +
      '</div>';

      if (!list.length) {
        html += '<div class="card"><div class="empty"><strong>' +
          (f === 'done' ? 'Nothing finished yet' : 'All clear here') + '</strong>' +
          (f === 'done' ? 'Tick a task off and it lands here.' : 'Add a task above, or enjoy the quiet.') +
          '</div></div>';
      } else {
        html += '<div class="task-list">' + list.map(row).join('') + '</div>';
      }

      return html;
    }
  });

  /* ---- actions ---- */

  App.action('nav.go', function (el) { App.go(el.dataset.nav); });

  App.action('task.new', function () { openEditor(null); });

  App.action('task.edit', function (el) {
    var t = Store.state.tasks.filter(function (x) { return x.id === el.dataset.id; })[0];
    if (t) openEditor(t);
  });

  App.action('task.toggle', function (el) {
    var t = Store.state.tasks.filter(function (x) { return x.id === el.dataset.id; })[0];
    if (!t) return;
    t.done = !t.done;
    t.doneAt = t.done ? U.today() : null;
    Store.save();
    App.render();
    if (t.done) App.toast('Done: ' + t.title, 'ok');
  });

  App.action('task.del', function (el) {
    var id = el.dataset.id;
    Store.state.tasks = Store.state.tasks.filter(function (x) { return x.id !== id; });
    Store.save();
    App.render();
    App.toast('Task deleted');
  });

  App.action('task.filter', function (el) {
    App.ui.taskFilter = el.dataset.filter;
    App.render();
  });

  App.action('task.clearDone', function () {
    var n = Store.state.tasks.filter(function (t) { return t.done; }).length;
    Store.state.tasks = Store.state.tasks.filter(function (t) { return !t.done; });
    Store.save();
    App.render();
    App.toast(n + ' finished task' + (n === 1 ? '' : 's') + ' cleared');
  });

  App.form('task.quick', function (fd, form) {
    var title = String(fd.get('title') || '').trim();
    if (!title) return;
    Store.state.tasks.unshift({
      id: Store.uid('t'), title: title, notes: '',
      due: fd.get('due') || '', time: '', priority: 'med', tags: [],
      done: false, doneAt: null, createdAt: Date.now(), notified: false
    });
    Store.save();
    form.reset();
    form.querySelector('[name="title"]').focus();
    App.render();
    App.toast('Task added', 'ok');
  });
})();
