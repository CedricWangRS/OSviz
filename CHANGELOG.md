# 📋 Changelog

Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.0.0] - 2026-08-07

### ✨ Initial Release

- **Gantt Chart Visualizer** — Interactive SVG timeline with color-coded execution segments, hover tooltips, time grid, and deadline markers
- **FPS Scheduling Simulator** — Fixed-priority preemptive scheduling with tick-by-tick simulation (1ms resolution), preemption tracking, and overrun detection
- **Response Time Analysis** — Exact RTA formula with iterative computation, pass/fail schedulability test, CPU utilization calculation, and per-task response time breakdown
- **Task Editor** — Inline add/remove/edit tasks with name, priority (0=highest), period, WCET, offset, and deadline
- **5 Built-in Presets** — Simple Periodic, Engine Control, Brake System (ASIL D), Body Control, and Overloaded (unschedulable)
- **Dark/Light Theme** — System preference detection, manual toggle
- **PWA Support** — Installable, offline-ready
- **Zero Dependencies** — Pure HTML/CSS/JS, works with `file://` protocol
