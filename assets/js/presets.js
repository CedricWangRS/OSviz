/**
 * OSviz - Built-in Task Presets
 *
 * Realistic AUTOSAR OS task configurations that engineers will recognize.
 */

var Presets = {

  taskSets: [
    {
      id: 'simple',
      name: 'Simple Periodic',
      description: '3 tasks with rate-monotonic priorities. A textbook example.',
      duration: 100,
      tasks: [
        { id: 't1', name: 'Fast Task',   priority: 0, period: 10,  wcet: 2, offset: 0, deadline: 10 },
        { id: 't2', name: 'Medium Task', priority: 1, period: 20,  wcet: 3, offset: 0, deadline: 20 },
        { id: 't3', name: 'Slow Task',   priority: 2, period: 50,  wcet: 5, offset: 0, deadline: 50 },
      ],
    },
    {
      id: 'engine',
      name: 'Engine Control',
      description: 'Engine management with crankshaft-position-triggered tasks.',
      duration: 50,
      tasks: [
        { id: 't1', name: 'Crankshaft ISR',    priority: 0, period: 1,  wcet: 0.3, offset: 0, deadline: 1 },
        { id: 't2', name: 'Fuel Injection',     priority: 1, period: 5,  wcet: 1,   offset: 0, deadline: 5 },
        { id: 't3', name: 'Throttle Control',   priority: 2, period: 10, wcet: 2,   offset: 0, deadline: 10 },
        { id: 't4', name: 'OBD Monitor',        priority: 5, period: 50, wcet: 5,   offset: 0, deadline: 50 },
      ],
    },
    {
      id: 'brake',
      name: 'Brake System (ASIL D)',
      description: 'Safety-critical brake control with tight deadlines.',
      duration: 100,
      tasks: [
        { id: 't1', name: 'Brake Pressure Read', priority: 0, period: 5,   wcet: 0.8, offset: 0, deadline: 5 },
        { id: 't2', name: 'ABS Calculation',     priority: 1, period: 10,  wcet: 2,   offset: 0, deadline: 10 },
        { id: 't3', name: 'Stability Control',   priority: 2, period: 20,  wcet: 4,   offset: 0, deadline: 20 },
        { id: 't4', name: 'Diagnostic',          priority: 7, period: 100, wcet: 8,   offset: 0, deadline: 100 },
      ],
    },
    {
      id: 'overload',
      name: 'Overloaded (Unschedulable)',
      description: 'CPU utilization > 100%. Demonstrates deadline misses.',
      duration: 50,
      tasks: [
        { id: 't1', name: 'High Freq Task', priority: 0, period: 2,  wcet: 1,   offset: 0, deadline: 2 },
        { id: 't2', name: 'Mid Freq Task',  priority: 1, period: 5,  wcet: 3,   offset: 0, deadline: 5 },
        { id: 't3', name: 'Low Freq Task',  priority: 2, period: 10, wcet: 6,   offset: 0, deadline: 10 },
      ],
    },
  ],

  getAll: function () {
    return this.taskSets;
  },

  getById: function (id) {
    return this.taskSets.find(function (ts) { return ts.id === id; });
  },

  clone: function (id) {
    var ts = this.getById(id);
    if (!ts) return null;
    return JSON.parse(JSON.stringify(ts));
  },
};

window.Presets = Presets;
