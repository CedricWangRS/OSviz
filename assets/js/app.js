/**
 * OSviz - Main Application Controller
 *
 * Manages: task set editing, simulation execution, Gantt chart rendering,
 * response time analysis display, and view orchestration.
 */

var App = {
  currentTaskSet: null,
  simResult: null,
  nextTaskId: 1,

  init: function () {
    // Load theme
    var theme = Store.getTheme();
    document.documentElement.setAttribute('data-theme', theme);
    this.updateThemeButton(theme);

    // Load first preset
    var presets = Presets.getAll();
    if (presets.length > 0) {
      this.currentTaskSet = JSON.parse(JSON.stringify(presets[0]));
    } else {
      this.currentTaskSet = { id: 'custom', name: 'Custom', duration: 100, tasks: [] };
    }

    this.renderSidebar();
    this.renderTopbar();
    this.renderView();
  },

  // ---- Sidebar ----
  renderSidebar: function () {
    var sidebar = document.getElementById('sidebar');
    if (!sidebar) return;

    var html = '';
    html += '<div class="sidebar-header">';
    html += '<div class="sidebar-logo">⚡</div>';
    html += '<div><div class="sidebar-title">OSviz</div>';
    html += '<div class="sidebar-subtitle">Schedule Visualizer</div></div>';
    html += '</div>';

    // Current tasks
    html += '<div class="sidebar-section">';
    html += '<div class="sidebar-section-title">Tasks (' + this.currentTaskSet.tasks.length + ')</div>';

    if (this.currentTaskSet.tasks.length === 0) {
      html += '<p class="sidebar-empty">No tasks. Add one below or load a preset.</p>';
    } else {
      this.currentTaskSet.tasks.forEach(function (task, i) {
        var color = Gantt.getColor(i);
        var rta = RTAnalysis.analyze([task])[0];
        var statusClass = rta.schedulable ? 'task-ok' : 'task-fail';
        html += '<div class="task-card ' + statusClass + '" data-task-id="' + task.id + '">';
        html += '<div class="task-card-header">';
        html += '<span class="task-card-dot" style="background:' + color + '"></span>';
        html += '<span class="task-card-name">' + App.escape(task.name) + '</span>';
        html += '<button class="btn sm danger task-delete" data-task-id="' + task.id + '" title="Remove">×</button>';
        html += '</div>';
        html += '<div class="task-card-grid">';
        html += '<label>Prio<input type="number" class="input sm" data-field="priority" data-task-id="' + task.id + '" value="' + task.priority + '" min="0" max="255"></label>';
        html += '<label>Period<input type="number" class="input sm" data-field="period" data-task-id="' + task.id + '" value="' + task.period + '" min="1" step="0.1"></label>';
        html += '<label>WCET<input type="number" class="input sm" data-field="wcet" data-task-id="' + task.id + '" value="' + task.wcet + '" min="0.1" step="0.1"></label>';
        html += '<label>Offset<input type="number" class="input sm" data-field="offset" data-task-id="' + task.id + '" value="' + task.offset + '" min="0" step="0.1"></label>';
        html += '<label>Deadline<input type="number" class="input sm" data-field="deadline" data-task-id="' + task.id + '" value="' + (task.deadline || task.period) + '" min="1" step="0.1"></label>';
        html += '<label>Name<input type="text" class="input sm" data-field="name" data-task-id="' + task.id + '" value="' + App.escape(task.name) + '"></label>';
        html += '</div>';
        html += '<div class="task-card-status">';
        if (rta.schedulable) {
          html += '<span class="badge badge-ok">✓ R=' + RTAnalysis.formatTime(rta.responseTime) + ' ≤ D=' + RTAnalysis.formatTime(rta.deadline) + '</span>';
        } else {
          html += '<span class="badge badge-fail">✗ R=' + RTAnalysis.formatTime(rta.responseTime) + ' > D=' + RTAnalysis.formatTime(rta.deadline) + '</span>';
        }
        html += '</div>';
        html += '</div>';
      });
    }

    html += '<button class="btn sm" id="addTaskBtn" style="width:100%;margin-top:8px">+ Add Task</button>';
    html += '</div>';

    // Presets
    html += '<div class="sidebar-section">';
    html += '<div class="sidebar-section-title">Presets</div>';
    Presets.getAll().forEach(function (ts) {
      var active = ts.id === App.currentTaskSet.id ? ' active' : '';
      html += '<div class="preset-item' + active + '" data-preset-id="' + ts.id + '">';
      html += '<div class="preset-item-name">' + App.escape(ts.name) + '</div>';
      html += '<div class="preset-item-desc">' + App.escape(ts.description) + '</div>';
      html += '<div class="preset-item-meta">' + ts.tasks.length + ' tasks · ' + ts.duration + 'ms sim</div>';
      html += '</div>';
    });
    html += '</div>';

    html += '<div class="sidebar-footer">';
    html += '<a href="https://cedric.wang/" target="_blank" rel="noopener">by Cedric.Wang</a>';
    html += '</div>';

    sidebar.innerHTML = html;

    // Bind events
    this.bindSidebarEvents();
  },

  bindSidebarEvents: function () {
    var self = this;

    // Add task
    var addBtn = document.getElementById('addTaskBtn');
    if (addBtn) addBtn.onclick = function () { self.addTask(); };

    // Delete task
    document.querySelectorAll('.task-delete').forEach(function (btn) {
      btn.onclick = function (e) {
        e.stopPropagation();
        self.deleteTask(this.dataset.taskId);
      };
    });

    // Task field edits
    document.querySelectorAll('.input[data-task-id]').forEach(function (input) {
      input.onchange = function () {
        var taskId = this.dataset.taskId;
        var field = this.dataset.field;
        var val = field === 'name' ? this.value : parseFloat(this.value);
        if (field === 'name') val = this.value;
        self.updateTaskField(taskId, field, val);
      };
    });

    // Preset click
    document.querySelectorAll('.preset-item').forEach(function (item) {
      item.onclick = function () {
        var presetId = this.dataset.presetId;
        self.loadPreset(presetId);
      };
    });
  },

  // ---- Topbar ----
  renderTopbar: function () {
    var topbar = document.getElementById('topbar');
    if (!topbar) return;

    var html = '';
    html += '<div>';
    html += '<span class="topbar-title">' + this.escape(this.currentTaskSet.name) + '</span>';
    html += '<span class="topbar-desc">' + this.currentTaskSet.tasks.length + ' tasks · ' + this.currentTaskSet.duration + 'ms simulation</span>';
    html += '</div>';
    html += '<div class="topbar-actions">';

    // Duration control
    html += '<label class="topbar-control">Duration: <input type="number" id="durationInput" value="' + this.currentTaskSet.duration + '" min="10" max="2000" step="10" class="input sm" style="width:80px"> ms</label>';

    // Simulate button
    html += '<button class="btn primary" id="simulateBtn">▶ Simulate</button>';

    // Theme toggle
    html += '<button class="theme-toggle" id="themeToggle" title="Toggle theme">' + (Store.getTheme() === 'dark' ? '☀️' : '🌙') + '</button>';

    html += '</div>';

    topbar.innerHTML = html;

    // Bind
    var simBtn = document.getElementById('simulateBtn');
    if (simBtn) simBtn.onclick = function () { App.runSimulation(); };

    var durInput = document.getElementById('durationInput');
    if (durInput) {
      durInput.onchange = function () {
        App.currentTaskSet.duration = parseInt(this.value) || 100;
        App.renderTopbar();
      };
    }

    var themeBtn = document.getElementById('themeToggle');
    if (themeBtn) themeBtn.onclick = function () { App.toggleTheme(); };
  },

  // ---- Main View ----
  renderView: function () {
    var main = document.getElementById('main');
    if (!main) return;

    // Run RTA
    var rtaResults = RTAnalysis.analyze(this.currentTaskSet.tasks);
    var cpuLoad = RTAnalysis.totalUtilization(this.currentTaskSet.tasks);
    var cpuPct = (cpuLoad * 100).toFixed(1);
    var allSchedulable = rtaResults.every(function (r) { return r.schedulable; });

    var html = '';

    // Summary bar
    html += '<div class="summary-bar';
    html += allSchedulable ? ' summary-ok' : ' summary-fail';
    html += '">';
    html += '<div class="summary-item">';
    html += '<div class="summary-label">CPU Load</div>';
    html += '<div class="summary-value">' + cpuPct + '%</div>';
    html += '<div class="summary-bar-mini"><div class="summary-bar-fill" style="width:' + Math.min(cpuPct, 100) + '%;background:' + (cpuPct > 80 ? 'var(--error)' : cpuPct > 60 ? 'var(--warning)' : 'var(--success)') + '"></div></div>';
    html += '</div>';
    html += '<div class="summary-item">';
    html += '<div class="summary-label">Schedulability</div>';
    html += '<div class="summary-value">' + (allSchedulable ? '✓ PASS' : '✗ FAIL') + '</div>';
    html += '<div class="summary-detail">' + rtaResults.filter(function (r) { return r.schedulable; }).length + '/' + rtaResults.length + ' tasks meet deadlines</div>';
    html += '</div>';
    html += '<div class="summary-item">';
    html += '<div class="summary-label">Tasks</div>';
    html += '<div class="summary-value">' + this.currentTaskSet.tasks.length + '</div>';
    html += '<div class="summary-detail">Priorities: ' + this.currentTaskSet.tasks.map(function (t) { return t.priority; }).sort(function (a, b) { return a - b; }).join(', ') + '</div>';
    html += '</div>';
    if (this.simResult) {
      html += '<div class="summary-item">';
      html += '<div class="summary-label">Simulation</div>';
      html += '<div class="summary-value">' + this.simResult.segments.length + ' segments</div>';
      if (this.simResult.overruns.length > 0) {
        html += '<div class="summary-detail summary-warn">⚠ ' + this.simResult.overruns.length + ' overrun(s)</div>';
      } else {
        html += '<div class="summary-detail">No overruns</div>';
      }
      html += '</div>';
    }
    html += '</div>';

    // Gantt chart
    html += '<div class="card" id="ganttCard" style="margin-bottom:var(--space-4)">';
    html += '<div class="card-header"><h3>📈 Schedule Timeline</h3></div>';
    if (this.simResult) {
      html += '<div id="ganttContainer"></div>';
    } else {
      html += '<div class="empty-state">';
      html += '<div style="font-size:48px;margin-bottom:var(--space-3)">📊</div>';
      html += '<p>Click <strong>▶ Simulate</strong> to run the scheduling simulation.</p>';
      html += '<p class="text-muted">The Gantt chart will show task execution, preemptions, and deadline markers.</p>';
      html += '</div>';
    }
    html += '</div>';

    // RTA table
    html += '<div class="card">';
    html += '<div class="card-header"><h3>🔬 Response Time Analysis</h3></div>';
    html += '<table class="rta-table">';
    html += '<thead><tr>';
    html += '<th>Task</th><th>Prio</th><th>Period</th><th>WCET</th><th>Deadline</th>';
    html += '<th>Response Time</th><th>Margin</th><th>Utilization</th><th>Status</th>';
    html += '</tr></thead><tbody>';
    rtaResults.forEach(function (r) {
      var task = r.task;
      var marginClass = r.margin < 0 ? 'text-error' : r.margin < 2 ? 'text-warning' : 'text-success';
      var statusClass = r.schedulable ? 'badge-ok' : 'badge-fail';
      var statusText = r.schedulable ? '✓ Schedulable' : '✗ Unschedulable';
      html += '<tr>';
      html += '<td><strong>' + App.escape(task.name) + '</strong></td>';
      html += '<td class="mono">' + task.priority + '</td>';
      html += '<td class="mono">' + task.period + 'ms</td>';
      html += '<td class="mono">' + task.wcet + 'ms</td>';
      html += '<td class="mono">' + RTAnalysis.formatTime(r.deadline) + '</td>';
      html += '<td class="mono">' + RTAnalysis.formatTime(r.responseTime) + '</td>';
      html += '<td class="mono ' + marginClass + '">' + (r.margin >= 0 ? '+' : '') + r.margin.toFixed(1) + 'ms</td>';
      html += '<td class="mono">' + (r.utilization * 100).toFixed(1) + '%</td>';
      html += '<td><span class="badge ' + statusClass + '">' + statusText + '</span></td>';
      html += '</tr>';
    });
    html += '</tbody></table>';
    html += '</div>';

    main.innerHTML = html;

    // Render Gantt chart if simulation result exists
    if (this.simResult) {
      var ganttContainer = document.getElementById('ganttContainer');
      if (ganttContainer) {
        Gantt.render(ganttContainer, this.simResult, this.currentTaskSet.tasks, this.currentTaskSet.duration);
      }
    }
  },

  // ---- Actions ----
  runSimulation: function () {
    if (this.currentTaskSet.tasks.length === 0) {
      this.toast('Add at least one task first', 'error');
      return;
    }

    this.simResult = Scheduler.simulate(this.currentTaskSet.tasks, this.currentTaskSet.duration);
    this.renderTopbar();
    this.renderView();
    this.renderSidebar();

    var overruns = this.simResult.overruns.length;
    if (overruns > 0) {
      this.toast('Simulation complete. ' + overruns + ' overrun(s) detected!', 'error');
    } else {
      this.toast('Simulation complete. ' + this.simResult.segments.length + ' segments rendered.');
    }
  },

  addTask: function () {
    var id = 't' + (this.nextTaskId++);
    var maxPrio = this.currentTaskSet.tasks.length > 0
      ? Math.max.apply(null, this.currentTaskSet.tasks.map(function (t) { return t.priority; })) + 1
      : 0;
    this.currentTaskSet.tasks.push({
      id: id,
      name: 'Task ' + (this.currentTaskSet.tasks.length + 1),
      priority: maxPrio,
      period: 20,
      wcet: 2,
      offset: 0,
      deadline: 20,
    });
    this.renderSidebar();
    this.renderTopbar();
    this.renderView();
  },

  deleteTask: function (taskId) {
    this.currentTaskSet.tasks = this.currentTaskSet.tasks.filter(function (t) { return t.id !== taskId; });
    this.simResult = null;
    this.renderSidebar();
    this.renderTopbar();
    this.renderView();
  },

  updateTaskField: function (taskId, field, value) {
    var task = this.currentTaskSet.tasks.find(function (t) { return t.id === taskId; });
    if (!task) return;
    task[field] = value;
    this.simResult = null;
    this.renderSidebar();
    this.renderTopbar();
    this.renderView();
  },

  loadPreset: function (presetId) {
    var preset = Presets.clone(presetId);
    if (!preset) return;
    this.currentTaskSet = preset;
    this.simResult = null;
    this.renderSidebar();
    this.renderTopbar();
    this.renderView();
  },

  toggleTheme: function () {
    var current = Store.getTheme();
    var newTheme = current === 'dark' ? 'light' : 'dark';
    Store.setTheme(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    this.updateThemeButton(newTheme);
    // Re-render Gantt if simulation exists
    if (this.simResult) this.renderView();
  },

  updateThemeButton: function (theme) {
    var btn = document.getElementById('themeToggle');
    if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
  },

  // ---- Utils ----
  toast: function (msg, type) {
    var t = document.createElement('div');
    t.className = 'toast';
    var icon = type === 'error' ? '⚠️' : '✅';
    t.innerHTML = '<span>' + icon + ' ' + this.escape(msg) + '</span>';
    document.body.appendChild(t);
    setTimeout(function () {
      t.style.opacity = '0';
      t.style.transition = '300ms';
      setTimeout(function () { t.remove(); }, 300);
    }, 3000);
  },

  escape: function (s) {
    var d = document.createElement('div');
    d.textContent = String(s != null ? s : '');
    return d.innerHTML;
  },
};

window.App = App;
