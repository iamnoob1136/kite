/* Kite — study / syllabus view. */
(function () {
  'use strict';

  var U = App.U, D = App.Data, I = App.ICONS;

  var COLORS = ['#7c8cff', '#3ddc97', '#f5b544', '#ff6b6b', '#5aa9ff', '#b18bff'];

  function findSubject(id) {
    return Store.state.subjects.filter(function (s) { return s.id === id; })[0];
  }

  function pctOf(s) {
    if (!s.topics.length) return 0;
    var done = s.topics.filter(function (t) { return t.done; }).length;
    return Math.round((done / s.topics.length) * 100);
  }

  function newSubject() {
    App.modal({
      title: 'New subject',
      submitLabel: 'Add subject',
      body: '<div class="field"><label for="s-name">Subject</label>' +
        '<input id="s-name" name="name" type="text" required placeholder="Operating Systems"></div>',
      onSubmit: function (data) {
        var name = String(data.name || '').trim();
        if (!name) { App.toast('Name the subject first', 'bad'); return true; }
        var color = COLORS[Store.state.subjects.length % COLORS.length];
        Store.state.subjects.push({ id: Store.uid('s'), name: name, color: color, topics: [] });
        Store.save();
        App.render();
        App.toast('Subject added', 'ok');
        return false;
      }
    });
  }

  function addTopic(subject) {
    App.modal({
      title: 'Add topic to ' + subject.name,
      submitLabel: 'Add topic',
      body: '<div class="field"><label for="t-name">Topic or chapter</label>' +
        '<input id="t-name" name="name" type="text" required placeholder="Deadlocks"></div>' +
        '<p class="page-sub" style="margin-top:10px">Add several at once by separating them with commas.</p>',
      onSubmit: function (data) {
        var raw = String(data.name || '').trim();
        if (!raw) { App.toast('Type a topic first', 'bad'); return true; }
        raw.split(',').map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (n) {
          subject.topics.push({ id: Store.uid('p'), name: n, done: false });
        });
        Store.save();
        App.render();
        App.toast('Topic added', 'ok');
        return false;
      }
    });
  }

  App.view('study', {
    render: function () {
      var s = Store.state;
      var total = 0, done = 0;
      s.subjects.forEach(function (x) { x.topics.forEach(function (t) { total++; if (t.done) done++; }); });
      var overall = total ? Math.round((done / total) * 100) : 0;

      var html = '<div class="page-head">' +
        '<div><h1 class="page-title">Study</h1><p class="page-sub">' +
          (total ? done + ' of ' + total + ' topics done' : 'Track syllabus progress subject by subject') + '</p></div>' +
        '<button class="btn btn-primary" data-action="study.subject.new">' + I.plus + ' New subject</button>' +
      '</div>';

      if (total) {
        html += '<div class="card" style="margin-bottom:16px">' +
          '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:9px">' +
            '<span class="section-title" style="margin:0">Overall</span><span class="pct">' + overall + '%</span></div>' +
          '<div class="bar"><i style="width:' + overall + '%"></i></div>' +
        '</div>';
      }

      if (!s.subjects.length) {
        html += '<div class="card"><div class="empty"><strong>No subjects yet</strong>Add a subject, then list its chapters or topics.</div></div>';
      }

      s.subjects.forEach(function (sub) {
        var pct = pctOf(sub);
        var doneN = sub.topics.filter(function (t) { return t.done; }).length;
        html += '<div class="subject">' +
          '<div class="subject-head">' +
            '<span class="habit-dot" style="background:' + sub.color + '"></span>' +
            '<h3>' + U.esc(sub.name) + '</h3>' +
            '<span class="pct">' + doneN + '/' + sub.topics.length + ' · ' + pct + '%</span>' +
            '<button class="icon-btn" data-action="study.topic.add" data-id="' + sub.id + '" aria-label="Add topic">' + I.plus + '</button>' +
            '<button class="icon-btn danger" data-action="study.subject.del" data-id="' + sub.id + '" aria-label="Delete subject">' + I.trash + '</button>' +
          '</div>' +
          '<div class="bar" style="margin-bottom:10px"><i style="width:' + pct + '%"></i></div>';

        if (!sub.topics.length) {
          html += '<p class="page-sub" style="padding:6px 0">No topics yet — hit + to add chapters.</p>';
        } else {
          sub.topics.forEach(function (t) {
            html += '<div class="topic' + (t.done ? ' done' : '') + '">' +
              '<button class="check' + (t.done ? ' on' : '') + '" data-action="study.topic.toggle" data-id="' + sub.id + '" data-topic="' + t.id + '" aria-label="Toggle topic">' + I.check + '</button>' +
              '<span class="topic-name">' + U.esc(t.name) + '</span>' +
              '<button class="icon-btn danger" data-action="study.topic.del" data-id="' + sub.id + '" data-topic="' + t.id + '" aria-label="Delete topic">' + I.x + '</button>' +
            '</div>';
          });
        }
        html += '</div>';
      });

      return html;
    }
  });

  App.action('study.subject.new', newSubject);

  App.action('study.subject.del', function (el) {
    var sub = findSubject(el.dataset.id);
    if (!sub) return;
    App.modal({
      title: 'Delete subject?',
      submitLabel: 'Delete',
      body: '<p class="page-sub">“' + U.esc(sub.name) + '” and all its topics will be removed.</p>',
      onSubmit: function () {
        Store.state.subjects = Store.state.subjects.filter(function (x) { return x.id !== sub.id; });
        Store.save();
        App.render();
        App.toast('Subject deleted');
        return false;
      }
    });
  });

  App.action('study.topic.add', function (el) {
    var sub = findSubject(el.dataset.id);
    if (sub) addTopic(sub);
  });

  App.action('study.topic.toggle', function (el) {
    var sub = findSubject(el.dataset.id);
    if (!sub) return;
    var t = sub.topics.filter(function (x) { return x.id === el.dataset.topic; })[0];
    if (!t) return;
    t.done = !t.done;
    Store.save();
    App.render();
  });

  App.action('study.topic.del', function (el) {
    var sub = findSubject(el.dataset.id);
    if (!sub) return;
    sub.topics = sub.topics.filter(function (x) { return x.id !== el.dataset.topic; });
    Store.save();
    App.render();
  });
})();
