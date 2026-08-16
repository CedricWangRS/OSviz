/**
 * OSviz - Store
 * localStorage wrapper for saving custom task sets.
 */

var Store = {
  prefix: 'osviz:',

  get: function (key, fallback) {
    try {
      var val = localStorage.getItem(this.prefix + key);
      return val ? JSON.parse(val) : (fallback || null);
    } catch (e) { return fallback || null; }
  },

  set: function (key, value) {
    try { localStorage.setItem(this.prefix + key, JSON.stringify(value)); }
    catch (e) { console.warn('[OSviz] Storage failed:', e); }
  },

  /* Custom task sets */
  saveTaskSet: function (ts) {
    var sets = this.get('tasksets', []);
    var idx = sets.findIndex(function (s) { return s.id === ts.id; });
    if (idx >= 0) sets[idx] = ts;
    else sets.push(ts);
    this.set('tasksets', sets);
  },

  getTaskSets: function () {
    return this.get('tasksets', []);
  },

  deleteTaskSet: function (id) {
    var sets = this.get('tasksets', []);
    this.set('tasksets', sets.filter(function (s) { return s.id !== id; }));
  },

  /* Theme */
  getTheme: function () { return this.get('theme', 'dark'); },
  setTheme: function (t) { this.set('theme', t); },
};

window.Store = Store;
