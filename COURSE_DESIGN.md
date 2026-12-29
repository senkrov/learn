# COURSE_DESIGN.md — Learn Visual & Pedagogical Standard

This document defines the permanent visual, pedagogical, and engineering standard for **Learn** (`https://learn.senkrov.com`).

---

## 1. One Calm, Borderless Surface

Prose, live equations, and 60fps `<canvas>` geometry inhabit **one shared `var(--bg)` plane** (`#121210` matte dark default / `#FAF8F4` warm-paper light)—never multi-box SaaS dashboard cards, nested gray containers, uppercase structural eyebrows, or action-hint button suffixes.

- **Self-Evident Controls, Zero Widget-Manual Prose:** Never write instructions telling the reader how to operate UI widgets (*"Drag the pin..."*, *"Tap the toggle..."*). Write directly about the phenomenon and its numerical trade-offs while tactile handles (`>= 44px` hit zones) and inline `ScrubNumber` / `LiveTerm` tokens invite direct manipulation naturally.
- **Atomic Live Equations (`EquationCard`):** Group every leading operator with its term and keep structural parentheses outside sub-labels so multi-term formulas never strand dangling operators on narrow viewports.

---

## 2. Active Calibration Without Friction Walls

Every lesson pairs concrete intuition-testing with live mechanism exploration and a real multi-constraint system challenge directly on the `<canvas>`:

1. **Blind Intuition Benchmark:** Let the learner place an initial estimate directly on the simulation scale and keep that ghosted mark visible beside reality.
2. **Transparent Mechanism:** Expose the underlying drivers in plain English with live numerical accounting rather than unmotivated symbolic drops.
3. **Constrained System Challenge:** Prove understanding by stabilizing a realistic trade-off envelope on the canvas, earning persistent checkpoints in `learn:progress:v1` without `Continue` gates or padlocked navigation.
