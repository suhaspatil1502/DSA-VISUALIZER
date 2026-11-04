/**
 * Sub-Option 1.4: Greatest Common Divisor (GCD) Euclidean Algorithm
 * Visualizes the recursion Call Stack.
 * Cards drop in vertically as calls recurse, and resolve downwards returning results.
 */

class GCDVisualizer {
  constructor() {
    this.a = 48;
    this.b = 18;
    this.steps = [];
    this.currentStepIdx = -1;
    this.isPlaying = false;
    this.playTimer = null;

    // DOM Reference
    this.stackColEl = null;
  }

  mount() {
    this.stackColEl = document.getElementById('gcd-stack-column');

    const inputA = document.getElementById('gcd-input-a');
    const inputB = document.getElementById('gcd-input-b');
    if (inputA) inputA.value = this.a;
    if (inputB) inputB.value = this.b;

    this.buildRecursionSteps();
    this.renderStep(0);
  }

  setInputs(numA, numB) {
    this.a = Math.max(0, parseInt(numA, 10) || 0);
    this.b = Math.max(0, parseInt(numB, 10) || 0);
    this.stopAutoPlay();
    this.buildRecursionSteps();
    this.renderStep(0);
    window.app.showToast(`Euclidean GCD set to: gcd(${this.a}, ${this.b})`, 'info');
  }

  buildRecursionSteps() {
    this.steps = [];
    const calls = [];

    // Phase 1: Recursive winding
    let currentA = this.a;
    let currentB = this.b;
    let depth = 0;

    while (true) {
      const rem = currentB !== 0 ? currentA % currentB : null;
      const isBaseCase = currentB === 0;

      calls.push({
        depth,
        a: currentA,
        b: currentB,
        remainder: rem,
        isBase: isBaseCase,
        returnValue: isBaseCase ? currentA : null
      });

      this.steps.push({
        phase: 'CALL',
        depth,
        calls: JSON.parse(JSON.stringify(calls)),
        narration: isBaseCase
          ? `Base Case reached: <strong>b = 0</strong>! GCD is <strong>${currentA}</strong>. Beginning stack unwind.`
          : `Call <strong>gcd(${currentA}, ${currentB})</strong>: ${currentA} % ${currentB} = ${rem}. Stacking recursive frame.`,
        highlightDepth: depth
      });

      if (isBaseCase) break;
      currentA = currentB;
      currentB = rem;
      depth++;
    }

    const finalGCD = calls[calls.length - 1].returnValue;

    // Phase 2: Stack unwinding
    for (let d = calls.length - 1; d >= 0; d--) {
      calls[d].returnValue = finalGCD;
      this.steps.push({
        phase: 'RESOLVE',
        depth: d,
        calls: JSON.parse(JSON.stringify(calls)),
        narration: `Frame depth [${d}] resolved: <strong>gcd(${calls[d].a}, ${calls[d].b}) returns ${finalGCD}</strong> downwards.`,
        highlightDepth: d
      });
    }

    this.steps.push({
      phase: 'COMPLETE',
      depth: 0,
      calls: JSON.parse(JSON.stringify(calls)),
      narration: `Euclidean Algorithm complete! Final result: <strong>gcd(${this.a}, ${this.b}) = ${finalGCD}</strong>.`,
      highlightDepth: -1
    });

    this.currentStepIdx = 0;
  }

  renderStep(idx) {
    if (idx < 0 || idx >= this.steps.length) return;
    this.currentStepIdx = idx;
    const step = this.steps[idx];

    if (!this.stackColEl) return;
    this.stackColEl.innerHTML = '';

    // Render cards from depth 0 down to max depth
    step.calls.forEach((call, d) => {
      const card = document.createElement('div');
      let cls = 'recursion-call-card';

      if (d === step.highlightDepth) {
        cls += ' active-call';
      }
      if (call.isBase) {
        cls += ' base-case';
      }
      card.className = cls;

      card.innerHTML = `
        <div style="display:flex; align-items:center; gap:14px;">
          <span style="font-family:var(--font-mono); font-size:11px; color:var(--canvas-text-muted);">#${call.depth}</span>
          <span class="call-func-name">gcd(${call.a}, ${call.b})</span>
          ${call.remainder !== null ? `<span class="call-modulo-detail">${call.a} % ${call.b} = ${call.remainder}</span>` : '<span class="call-modulo-detail" style="color:var(--color-success)">Base Case</span>'}
        </div>
        <div>
          ${call.returnValue !== null
            ? `<span class="call-return-badge resolved">return ${call.returnValue}</span>`
            : `<span class="call-return-badge" style="opacity:0.6">pending...</span>`
          }
        </div>
      `;

      this.stackColEl.appendChild(card);
    });

    window.app.setNarration(step.narration);

    if (step.phase === 'CALL') {
      window.soundEngine.push();
    } else if (step.phase === 'RESOLVE') {
      window.soundEngine.pop();
    } else if (step.phase === 'COMPLETE') {
      window.soundEngine.success();
    }
  }

  nextStep() {
    if (this.currentStepIdx < this.steps.length - 1) {
      this.renderStep(this.currentStepIdx + 1);
    } else {
      this.stopAutoPlay();
    }
  }

  prevStep() {
    if (this.currentStepIdx > 0) {
      this.renderStep(this.currentStepIdx - 1);
    }
  }

  reset() {
    this.stopAutoPlay();
    this.renderStep(0);
  }

  toggleAutoPlay() {
    if (this.isPlaying) {
      this.stopAutoPlay();
    } else {
      this.startAutoPlay();
    }
  }

  startAutoPlay() {
    if (this.currentStepIdx >= this.steps.length - 1) {
      this.currentStepIdx = -1;
    }
    this.isPlaying = true;
    const playBtn = document.getElementById('gcd-play-btn');
    if (playBtn) playBtn.innerHTML = '⏸';

    const loop = () => {
      if (!this.isPlaying) return;
      if (this.currentStepIdx < this.steps.length - 1) {
        this.nextStep();
        const delay = Math.max(300, 1000 / window.app.speed);
        this.playTimer = setTimeout(loop, delay);
      } else {
        this.stopAutoPlay();
      }
    };
    loop();
  }

  stopAutoPlay() {
    this.isPlaying = false;
    clearTimeout(this.playTimer);
    const playBtn = document.getElementById('gcd-play-btn');
    if (playBtn) playBtn.innerHTML = '▶';
  }
}

window.gcdVisualizer = new GCDVisualizer();

