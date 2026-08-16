/**
 * OSviz - Scheduler Simulation Engine
 *
 * Simulates fixed-priority preemptive scheduling (FPS),
 * the standard scheduling policy in AUTOSAR OS.
 *
 * Priority convention: 0 = highest (matches AUTOSAR OS).
 * Tasks are activated periodically with optional offset.
 * Basic tasks (non-extended) have a single instance — if a task
 * is re-activated while still running, it's flagged as an overrun.
 *
 * Simulation runs tick-by-tick (1ms resolution).
 */

var Scheduler = {

  /**
   * Run a scheduling simulation.
   * @param {Object[]} tasks - Array of task configs
   * @param {number} duration - Simulation duration in ms
   * @returns {Object} { segments, responseTimes, overruns, idleTicks, activations }
   */
  simulate: function (tasks, duration) {
    var self = this;
    var segments = [];       // { taskId, taskName, start, end }
    var responseTimes = {};  // taskId -> [ { activation, completion, response, deadlineMet } ]
    var overruns = [];       // { taskId, taskName, time }
    var activations = [];    // { taskId, taskName, time } — all activation events
    var idleTicks = 0;

    // Initialize response time tracking
    tasks.forEach(function (t) {
      responseTimes[t.id] = [];
    });

    // Active jobs: tasks that have been activated but not yet completed
    // { taskId, activationTime, remaining, deadline }
    var activeJobs = [];
    var prevRunningId = null;
    var segStart = 0;

    for (var t = 0; t <= duration; t++) {
      var shouldBreak = false;

      // Check for new task activations (at the beginning of each tick)
      if (t < duration) {
        tasks.forEach(function (task) {
          if (t >= task.offset && (t - task.offset) % task.period === 0) {
            activations.push({ taskId: task.id, taskName: task.name, time: t });

            // Check if task already has an active (incomplete) job
            var existing = activeJobs.find(function (j) { return j.taskId === task.id; });
            if (existing) {
              overruns.push({ taskId: task.id, taskName: task.name, time: t });
            } else {
              activeJobs.push({
                taskId: task.id,
                activationTime: t,
                remaining: task.wcet,
                deadline: t + (task.deadline || task.period),
              });
            }
          }
        });
      }

      // Sort active jobs by priority (0 = highest)
      activeJobs.sort(function (a, b) {
        var pa = self.getTaskPriority(tasks, a.taskId);
        var pb = self.getTaskPriority(tasks, b.taskId);
        return pa - pb;
      });

      // Find the highest-priority job with remaining time
      var running = null;
      for (var i = 0; i < activeJobs.length; i++) {
        if (activeJobs[i].remaining > 0) {
          running = activeJobs[i];
          break;
        }
      }

      var runningId = running ? running.taskId : null;

      // Handle context switch
      if (runningId !== prevRunningId) {
        // Close previous segment
        if (prevRunningId !== null) {
          segments.push({
            taskId: prevRunningId,
            start: segStart,
            end: t,
          });
        }
        if (runningId !== null) {
          segStart = t;
        }
        prevRunningId = runningId;
      }

      // Execute for 1 tick
      if (running) {
        running.remaining--;
        if (running.remaining === 0) {
          // Task completed — close segment
          if (runningId === prevRunningId) {
            segments.push({
              taskId: running.taskId,
              start: segStart,
              end: t + 1,
            });
            prevRunningId = null;
          }

          // Record response time
          var completion = t + 1;
          var response = completion - running.activationTime;
          var task = self.getTask(tasks, running.taskId);
          var deadline = task ? (task.deadline || task.period) : running.deadline - running.activationTime;

          responseTimes[running.taskId].push({
            activation: running.activationTime,
            completion: completion,
            response: response,
            deadlineMet: response <= deadline,
            deadline: deadline,
          });

          // Remove completed job
          activeJobs = activeJobs.filter(function (j) { return j !== running; });
        }
      } else if (t < duration) {
        idleTicks++;
      }
    }

    return {
      segments: segments,
      responseTimes: responseTimes,
      overruns: overruns,
      activations: activations,
      idleTicks: idleTicks,
      duration: duration,
    };
  },

  /**
   * Calculate CPU utilization = Σ(WCET_i / Period_i).
   * @param {Object[]} tasks
   * @returns {number} Utilization ratio (0 to 1+)
   */
  calculateCpuLoad: function (tasks) {
    var load = 0;
    tasks.forEach(function (t) {
      load += t.wcet / t.period;
    });
    return load;
  },

  getTask: function (tasks, id) {
    return tasks.find(function (t) { return t.id === id; });
  },

  getTaskPriority: function (tasks, id) {
    var t = this.getTask(tasks, id);
    return t ? t.priority : 999;
  },
};

window.Scheduler = Scheduler;
