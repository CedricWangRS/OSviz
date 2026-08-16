# 📊 OSviz — AUTOSAR OS Schedule Visualizer

> Simulate and visualize AUTOSAR OS task scheduling with interactive Gantt charts. **Fixed-priority preemptive scheduling, response time analysis, deadline verification.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Version: 1.0.0](https://img.shields.io/badge/version-1.0.0-blue.svg)](./CHANGELOG.md)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-green.svg)](#)
[![PWA Ready](https://img.shields.io/badge/PWA-ready-purple.svg)](./manifest.json)
[![Author: Cedric.Wang](https://img.shields.io/badge/author-Cedric.Wang-cyan.svg)](https://cedric.wang/)

---

## 💡 Why OSviz?

Every AUTOSAR project requires an OS configuration with tasks, priorities, and timing budgets. Engineers need to verify:

- Will high-priority tasks preempt low-priority ones as expected?
- Do all tasks meet their deadlines?
- What's the worst-case response time for each task?
- Is the CPU overloaded?

**Current tools:** Excel spreadsheets with manual RTA formulas, or expensive Vector tools.

**OSviz:** Configure tasks in your browser, click Simulate, and watch the Gantt chart come alive. Get instant response time analysis with pass/fail schedulability verdicts.

---

## ✨ Features

### 📊 Interactive Gantt Chart
- Visual timeline showing which task executes when
- Color-coded execution segments per task
- Hover tooltips with segment details
- Time grid with ms resolution
- Deadline markers (dashed lines)

### 🔄 Preemptive Scheduling Simulation
- Fixed-priority preemptive scheduling (FPS) — the AUTOSAR OS standard
- Tick-by-tick simulation (1ms resolution)
- Preemption visualization — see exactly when and why a task gets interrupted
- Overrun detection — flag tasks re-activated before completion

### 📐 Response Time Analysis (RTA)
- Exact RTA formula: `R_i = C_i + Σ_j(⌈R_i / T_j⌉ × C_j)`
- Iterative computation until convergence
- Pass/fail schedulability test (R ≤ D)
- CPU utilization calculation
- Per-task response time breakdown

### ⚙️ Task Editor
- Add/remove/edit tasks inline
- Configure: name, priority, period, WCET, offset, deadline
- Priority convention: 0 = highest (AUTOSAR convention)
- Real-time updates — edit and re-simulate instantly

### 🎯 Built-in Presets
| Preset | Tasks | CPU Load | Description |
|--------|-------|----------|-------------|
| Simple Periodic | 3 | 30% | Textbook rate-monotonic example |
| Engine Control | 4 | 62% | Crankshaft, fuel injection, throttle, OBD |
| Brake System (ASIL D) | 4 | 75% | Brake pressure, ABS, stability, diagnostic |
| Body Control | 3 | 8% | Light, wiper, door |
| Overloaded | 3 | 110% | Unschedulable — demonstrates deadline misses |

---

## 🚀 Quick Start

**Option A: Direct open**
```
Open index.html in any modern browser. That's it.
```

**Option B: Local server**
```bash
python3 -m http.server 8080
# or
npx serve . --port 3000
```

---

## 📖 How It Works

### Scheduling Algorithm

OSviz simulates **fixed-priority preemptive scheduling (FPS)**, the standard scheduling policy in AUTOSAR OS:

1. At each tick (1ms), check which tasks are ready (based on period + offset)
2. The highest-priority ready task runs (priority 0 = highest)
3. If a higher-priority task becomes ready, it **preempts** the running task
4. When a task completes, record its response time
5. If a task is re-activated before completing, flag it as an **overrun**

### Response Time Analysis

The worst-case response time for task *i* is calculated using the exact RTA formula:

```
R_i = C_i + B_i + Σ_j( ⌈R_i / T_j⌉ × C_j )
```

Where:
- **R_i** = worst-case response time of task i
- **C_i** = WCET (worst-case execution time) of task i
- **B_i** = blocking time (0 for basic tasks)
- **T_j** = period of any higher-priority task j
- **C_j** = WCET of task j

The formula is solved iteratively until R converges or exceeds the deadline.

### AUTOSAR OS Priority Convention

In AUTOSAR OS, **priority 0 is the highest**. This differs from some RTOS conventions where 0 is the lowest. OSviz follows the AUTOSAR convention throughout.

---

## 🛠️ Tech Stack

- Native HTML5 + CSS3 + JavaScript (ES6+)
- SVG-based Gantt chart (no chart library)
- CSS Custom Properties (theme system)
- Traditional `<script>` loading (works with `file://` protocol)
- No frameworks, no build tools, no npm dependencies

---

## 📦 Project Structure

```
osviz/
├── index.html              # App shell
├── manifest.json           # PWA manifest
├── sw.js                    # Service Worker
├── README.md
├── LICENSE
├── CHANGELOG.md
├── CONTRIBUTING.md
└── assets/
    ├── css/
    │   ├── variables.css   # Design tokens (emerald theme)
    │   ├── base.css        # Reset
    │   ├── layout.css      # App layout
    │   └── components.css  # UI components
    └── js/
        ├── scheduler.js     # FPS scheduling engine
        ├── gantt.js         # SVG Gantt chart renderer
        ├── rt-analysis.js   # Response time analysis
        ├── presets.js       # Built-in task sets
        ├── store.js         # localStorage wrapper
        ├── app.js           # Main controller
        └── main.js          # Entry point
```

---

## 🤝 Contributing

Contributions welcome! See [CONTRIBUTING.md](./CONTRIBUTING.md).

Ideas for future versions:
- Schedule table support (time-triggered tasks)
- Extended tasks with wait/event points
- Task synchronization (resources, spinlocks)
- Export simulation results as image
- Compare different priority assignments
- EDF (Earliest Deadline First) scheduling

---

## 📄 License

[MIT License](./LICENSE) — Copyright (c) 2026 Cedric.Wang

---

⭐ If OSviz helps you, please consider giving it a Star!
