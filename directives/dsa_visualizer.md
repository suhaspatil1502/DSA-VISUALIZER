# Directive: Premium DSA Visualizer and Simulator

## 1. Goal & Overview
Build and maintain an interactive, production-grade Data Structures and Algorithms (DSA) visualizer featuring a modern creative agency aesthetic inspired by high-end design systems (dark slate containers, soft light background, glowing purple `#7B61FF` accents, extreme border radius, pill navigation, and agency-style list controls).

## 2. Supported Modules & Algorithms
1. **The Stack (LIFO)**
   - **1.1 Core Stack Operations**: Push, Pop, Peek/Display with dynamic gravity drops, smooth exits, and overflow/underflow badges.
   - **1.2 Infix to Postfix Conversion**: Shunting-yard algorithm with animated token stream, operator stack, and postfix output builder.
   - **1.3 Suffix (Postfix) Evaluation**: Operand stack visualization with operator collision and calculation flash effect.
   - **1.4 Greatest Common Divisor (GCD)**: Euclidean algorithm recursive call stack visualization resolving downwards upon hitting base case.
   - **1.5 Tower of Hanoi**: 3-peg recursive puzzle simulator with gradient violet disks, auto-solve engine, and step-by-step playback.
2. **The Queue (FIFO)**
   - Enqueue (left arrival) and Dequeue (right exit) on a horizontal track with Front and Rear tracking pointers and overflow/underflow handling.
3. **Singly Linked List**
   - Node cards with `[ Data | Next ]`, dynamic SVG connecting arrows, insert (head/tail/index), delete (head/tail/value), and animated traversal.

## 3. UI/UX Design System
- **Background**: Soft off-white / light slate `#F6F7FB`.
- **Canvas Container**: Deep slate/near-black `#0D0F17` with `border-radius: 32px` and luminous purple ambient borders.
- **Accent**: Modern vibrant purple `#7B61FF` / `#8B5CF6`.
- **Typography**: Syne / Plus Jakarta Sans for bold headings; Inter for crisp data labels and monospace code.
- **Controls**: Agency service list items with circular arrow action buttons `(↗)` and active glow states.
- **Sonic Micro-Feedback**: Built-in Web Audio API synthesizer for tactile auditory cues.

## 4. Execution Tools & Commands
- **Launch Application**:
  - Run via Node: `node execution/serve.js` (starts HTTP server on port 3000)
  - Run via Python: `python execution/serve.py`
  - Or directly open `index.html` in any modern web browser.
- **Intermediates**: Any temporary logs or benchmarks go to `.tmp/`.

## 5. Quality Assurance Checklist
- [ ] All 5 Stack sub-options functional with step animations.
- [ ] Queue horizontal track smoothly handles overflow & underflow with no layout shifts.
- [ ] Linked list SVG arrows accurately connect dynamic node positions upon resize and mutation.
- [ ] Speed slider adjusts animation timing dynamically.
- [ ] Sound effects mute/unmute cleanly without audio errors.

