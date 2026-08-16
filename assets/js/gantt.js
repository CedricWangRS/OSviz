/**
 * OSviz - Gantt Chart Renderer
 *
 * Renders the scheduling simulation as an SVG timeline.
 * Each task gets a row; execution segments are colored bars.
 * Includes: time grid, deadline markers, task labels, hover tooltips.
 */

var Gantt = {

  ROW_HEIGHT: 38,
  BAR_HEIGHT: 26,
  BAR_OFFSET: 6,
  PIXEL_PER_MS: 3,
  LABEL_WIDTH: 150,
  HEADER_HEIGHT: 20,
  FOOTER_HEIGHT: 24,
  TOP_MARGIN: 8,

  TASK_COLORS: [
    '#10b981', '#3b82f6', '#f59e0b', '#ef4444',
    '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16',
    '#f97316', '#6366f1',
  ],

  getColor: function (index) {
    return this.TASK_COLORS[index % this.TASK_COLORS.length];
  },

  /**
   * Render the Gantt chart.
   * @param {HTMLElement} container
   * @param {Object} result - Simulation result from Scheduler.simulate()
   * @param {Object[]} tasks - Task configs
   * @param {number} duration - Simulation duration (ms)
   */
  render: function (container, result, tasks, duration) {
    var self = this;
    if (!container) return;

    // Auto-scale pixel per ms for very long simulations
    var containerWidth = container.clientWidth || 800;
    var availableWidth = containerWidth - this.LABEL_WIDTH - 40;
    this.PIXEL_PER_MS = Math.max(1, Math.min(3, availableWidth / duration));

    var svgWidth = this.LABEL_WIDTH + duration * this.PIXEL_PER_MS + 20;
    var svgHeight = tasks.length * this.ROW_HEIGHT + this.HEADER_HEIGHT + this.FOOTER_HEIGHT + this.TOP_MARGIN;
    var gridStep = this.getGridStep(duration);

    var parts = [];
    parts.push('<svg width="100%" viewBox="0 0 ' + svgWidth + ' ' + svgHeight + '" xmlns="http://www.w3.org/2000/svg" style="max-width:' + svgWidth + 'px;font-family:var(--font-sans)">');

    // Background
    parts.push('<rect width="' + svgWidth + '" height="' + svgHeight + '" fill="var(--bg-card)" rx="8"/>');

    // Vertical grid lines + time labels
    for (var t = 0; t <= duration; t += gridStep) {
      var gx = this.LABEL_WIDTH + t * this.PIXEL_PER_MS;
      parts.push('<line x1="' + gx + '" y1="' + this.TOP_MARGIN + '" x2="' + gx + '" y2="' + (svgHeight - this.FOOTER_HEIGHT) + '" stroke="var(--border)" stroke-width="0.5" opacity="0.5"/>');
      parts.push('<text x="' + gx + '" y="' + (svgHeight - 8) + '" fill="var(--text-muted)" font-size="9" text-anchor="middle" font-family="var(--font-mono)">' + t + 'ms</text>');
    }

    // Task rows
    tasks.forEach(function (task, i) {
      var y = self.TOP_MARGIN + self.HEADER_HEIGHT + i * self.ROW_HEIGHT;
      var color = self.getColor(i);

      // Row background (alternating)
      if (i % 2 === 1) {
        parts.push('<rect x="0" y="' + y + '" width="' + svgWidth + '" height="' + self.ROW_HEIGHT + '" fill="var(--bg-elevated)" opacity="0.3"/>');
      }

      // Task label
      parts.push('<text x="12" y="' + (y + 22) + '" fill="var(--text)" font-size="12" font-weight="600">' + self.escape(task.name) + '</text>');

      // Priority badge
      parts.push('<text x="' + (self.LABEL_WIDTH - 12) + '" y="' + (y + 22) + '" fill="var(--text-muted)" font-size="10" text-anchor="end" font-family="var(--font-mono)">P' + task.priority + '</text>');

      // Separator line
      parts.push('<line x1="0" y1="' + (y + self.ROW_HEIGHT) + '" x2="' + svgWidth + '" y2="' + (y + self.ROW_HEIGHT) + '" stroke="var(--border-light)" stroke-width="0.5"/>');

      // Deadline markers for this task
      var deadline = task.deadline || task.period;
      var numActivations = Math.floor((duration - task.offset) / task.period) + 1;
      for (var a = 0; a < numActivations; a++) {
        var actTime = task.offset + a * task.period;
        if (actTime > duration) break;
        var dlTime = actTime + deadline;
        if (dlTime > duration) continue;
        var dlX = self.LABEL_WIDTH + dlTime * self.PIXEL_PER_MS;
        parts.push('<line x1="' + dlX + '" y1="' + (y + 2) + '" x2="' + dlX + '" y2="' + (y + self.ROW_HEIGHT - 2) + '" stroke="var(--error)" stroke-width="1" stroke-dasharray="2,2" opacity="0.4"/>');
      }
    });

    // Execution segments
    result.segments.forEach(function (seg) {
      var taskIdx = tasks.findIndex(function (t) { return t.id === seg.taskId; });
      if (taskIdx < 0) return;
      var y = self.TOP_MARGIN + self.HEADER_HEIGHT + taskIdx * self.ROW_HEIGHT + self.BAR_OFFSET;
      var x = self.LABEL_WIDTH + seg.start * self.PIXEL_PER_MS;
      var w = (seg.end - seg.start) * self.PIXEL_PER_MS;
      var color = self.getColor(taskIdx);

      parts.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + self.BAR_HEIGHT + '" fill="' + color + '" rx="3" opacity="0.85" class="gantt-bar" data-task="' + self.escape(tasks[taskIdx].name) + '" data-start="' + seg.start + '" data-end="' + seg.end + '"/>');

      // Duration label if wide enough
      if (w > 30) {
        var durLabel = (seg.end - seg.start) + 'ms';
        parts.push('<text x="' + (x + w / 2) + '" y="' + (y + 17) + '" fill="#fff" font-size="10" text-anchor="middle" font-weight="600" pointer-events="none">' + durLabel + '</text>');
      }
    });

    // Overrun markers
    result.overruns.forEach(function (ov) {
      var taskIdx = tasks.findIndex(function (t) { return t.id === ov.taskId; });
      if (taskIdx < 0) return;
      var y = self.TOP_MARGIN + self.HEADER_HEIGHT + taskIdx * self.ROW_HEIGHT;
      var x = self.LABEL_WIDTH + ov.time * self.PIXEL_PER_MS;
      parts.push('<text x="' + x + '" y="' + (y + 14) + '" fill="var(--error)" font-size="14" text-anchor="middle" font-weight="700">⚠</text>');
    });

    // Label separator
    parts.push('<line x1="' + this.LABEL_WIDTH + '" y1="0" x2="' + this.LABEL_WIDTH + '" y2="' + svgHeight + '" stroke="var(--border)" stroke-width="1"/>');

    parts.push('</svg>');

    // Legend
    var legend = '<div class="gantt-legend">';
    tasks.forEach(function (task, i) {
      var color = self.getColor(i);
      var deadline = task.deadline || task.period;
      legend += '<span class="legend-item"><span class="legend-swatch" style="background:' + color + '"></span>' + self.escape(task.name) + ' (P' + task.priority + ', T=' + task.period + 'ms, C=' + task.wcet + 'ms, D=' + deadline + 'ms)</span>';
    });
    legend += '<span class="legend-item"><span class="legend-dash"></span>Deadline</span>';
    if (result.overruns.length > 0) {
      legend += '<span class="legend-item legend-warn">⚠ Overrun (' + result.overruns.length + ')</span>';
    }
    legend += '</div>';

    container.innerHTML = legend + '<div class="gantt-scroll">' + parts.join('') + '</div>';

    // Bind hover tooltips
    this.bindTooltips(container);
  },

  /**
   * Choose a sensible grid step based on simulation duration.
   */
  getGridStep: function (duration) {
    if (duration <= 50) return 5;
    if (duration <= 100) return 10;
    if (duration <= 200) return 20;
    if (duration <= 500) return 50;
    return 100;
  },

  /**
   * Bind hover tooltips to Gantt bars.
   */
  bindTooltips: function (container) {
    var tooltip = document.createElement('div');
    tooltip.className = 'gantt-tooltip';
    tooltip.style.display = 'none';
    container.appendChild(tooltip);

    container.querySelectorAll('.gantt-bar').forEach(function (bar) {
      bar.addEventListener('mouseenter', function (e) {
        var task = bar.getAttribute('data-task');
        var start = bar.getAttribute('data-start');
        var end = bar.getAttribute('data-end');
        var dur = parseInt(end) - parseInt(start);

        tooltip.innerHTML =
          '<strong>' + task + '</strong><br>' +
          'Start: ' + start + 'ms<br>' +
          'End: ' + end + 'ms<br>' +
          'Duration: ' + dur + 'ms';

        tooltip.style.display = 'block';
        var rect = container.getBoundingClientRect();
        tooltip.style.left = (e.clientX - rect.left + 12) + 'px';
        tooltip.style.top = (e.clientY - rect.top + 12) + 'px';
      });
      bar.addEventListener('mouseleave', function () {
        tooltip.style.display = 'none';
      });
      bar.addEventListener('mousemove', function (e) {
        var rect = container.getBoundingClientRect();
        tooltip.style.left = (e.clientX - rect.left + 12) + 'px';
        tooltip.style.top = (e.clientY - rect.top + 12) + 'px';
      });
    });
  },

  escape: function (s) {
    var d = document.createElement('div');
    d.textContent = String(s != null ? s : '');
    return d.innerHTML;
  },
};

window.Gantt = Gantt;
