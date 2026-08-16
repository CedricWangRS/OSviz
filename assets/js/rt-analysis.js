/**
 * OSviz - Response Time Analysis (RTA)
 *
 * Calculates worst-case response time using the exact RTA formula
 * for fixed-priority preemptive scheduling:
 *
 *   R_i = C_i + B_i + Σ_j( ⌈R_i / T_j⌉ × C_j )
 *
 * where:
 *   R_i = response time of task i
 *   C_i = WCET of task i
 *   B_i = blocking time (0 for basic tasks)
 *   T_j = period of any higher-priority task j
 *   C_j = WCET of task j
 *
 * Iteration continues until R converges or exceeds deadline (unschedulable).
 */

var RTAnalysis = {

  /**
   * Analyze all tasks using exact RTA.
   * @param {Object[]} tasks - Array of task configs
   * @returns {Object[]} Array of analysis results per task
   */
  analyze: function (tasks) {
    var self = this;
    var results = [];

    // Sort by priority (0 = highest)
    var sorted = tasks.slice().sort(function (a, b) {
      return a.priority - b.priority;
    });

    for (var i = 0; i < sorted.length; i++) {
      var task = sorted[i];
      var higher = sorted.slice(0, i);
      var blocking = 0;

      var R = task.wcet;
      var converged = false;
      var iterations = 0;

      for (var iter = 0; iter < 1000; iter++) {
        iterations++;
        var interference = 0;

        higher.forEach(function (h) {
          interference += Math.ceil(R / h.period) * h.wcet;
        });

        var R_new = task.wcet + blocking + interference;

        if (R_new === R) {
          converged = true;
          break;
        }

        R = R_new;

        // If R exceeds a reasonable bound, stop
        if (R > task.period * 10 + task.wcet * 100) {
          break;
        }
      }

      var deadline = task.deadline || task.period;
      var schedulable = converged && R <= deadline;
      var utilization = task.wcet / task.period;

      results.push({
        task: task,
        responseTime: R,
        deadline: deadline,
        schedulable: schedulable,
        converged: converged,
        iterations: iterations,
        utilization: utilization,
        margin: deadline - R,
      });
    }

    return results;
  },

  /**
   * Calculate total CPU utilization.
   * @param {Object[]} tasks
   * @returns {number} 0 to 1+ (1+ means overloaded)
   */
  totalUtilization: function (tasks) {
    var u = 0;
    tasks.forEach(function (t) { u += t.wcet / t.period; });
    return u;
  },

  /**
   * Check if the task set is schedulable using utilization bound test.
   * (Necessary but not sufficient — exact RTA is the real test.)
   * @param {Object[]} tasks
   * @returns {boolean}
   */
  utilizationBoundTest: function (tasks) {
    var n = tasks.length;
    var bound = n * (Math.pow(2, 1 / n) - 1);
    var u = this.totalUtilization(tasks);
    return u <= bound;
  },

  /**
   * Format a response time value for display.
   */
  formatTime: function (ms) {
    if (ms > 1000) return (ms / 1000).toFixed(2) + 's';
    return ms + 'ms';
  },
};

window.RTAnalysis = RTAnalysis;
