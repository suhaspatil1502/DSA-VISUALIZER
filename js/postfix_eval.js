/**
 * Sub-Option 1.3: Suffix (Postfix) Expression Evaluation
 * Visualizes operands sliding into stack, operator detection, top two numbers detaching,
 * merging with purple flash, and pushing the computed result back.
 */

class PostfixEvalVisualizer {
  constructor() {
    this.expression = "5 3 + 8 2 - *";
    this.tokens = [];
    this.steps = [];
    this.currentStepIdx = -1;
    this.isPlaying = false;
    this.playTimer = null;

    // DOM Elements
    this.stackEl = null;
    this.chamberEl = null;
    this.tokensTapeEl = null;
  }

  mount() {
    this.stackEl = document.getElementById('eval-stack-vessel');
    this.chamberEl = document.getElementById('eval-calc-chamber');
    this.tokensTapeEl = document.getElementById('eval-tokens-tape');

    const inputField = document.getElementById('postfix-expr-input');
    if (inputField && !inputField.value) {
      inputField.value = this.expression;
    }

    this.parseAndBuildSteps();
    this.renderStep(0);
  }

  setExpression(expr) {
    if (!expr || !expr.trim()) return;
    this.expression = expr.trim();
    this.stopAutoPlay();
    this.parseAndBuildSteps();
    this.renderStep(0);
    window.app.showToast(`Postfix expression loaded: ${this.expression}`, 'info');
  }

  parseAndBuildSteps() {
    this.steps = [];
    // Split by whitespace or individual characters if no spaces
    if (this.expression.includes(' ')) {
      this.tokens = this.expression.split(/\s+/).filter(Boolean);
    } else {
      this.tokens = this.expression.split('');
    }

    const stack = [];

    // Step 0: Initial
    this.steps.push({
      tokenIdx: -1,
      stack: [],
      chamber: null,
      narration: `Ready to evaluate postfix expression: <strong>${this.tokens.join(' ')}</strong>`,
      action: "INIT"
    });

    for (let i = 0; i < this.tokens.length; i++) {
      const token = this.tokens[i];

      if (!isNaN(token)) {
        // Operand: push to stack
        stack.push(Number(token));
        this.steps.push({
          tokenIdx: i,
          token: token,
          stack: [...stack],
          chamber: null,
          narration: `Operand <strong>${token}</strong> scanned. Pushing onto evaluation stack.`,
          action: "PUSH_OPERAND"
        });
      } else if (['+', '-', '*', '/', '^'].includes(token)) {
        // Operator: pop top two operands
        if (stack.length < 2) {
          this.steps.push({
            tokenIdx: i,
            token: token,
            stack: [...stack],
            chamber: null,
            narration: `Error: Insufficient operands for operator <strong>'${token}'</strong>.`,
            action: "ERROR"
          });
          break;
        }

        const b = stack.pop();
        const a = stack.pop();

        // Substep 1: Detach to calculation chamber
        this.steps.push({
          tokenIdx: i,
          token: token,
          stack: [...stack],
          chamber: { a, b, op: token, phase: "DETACH" },
          narration: `Operator <strong>'${token}'</strong> encountered. Detaching top operands: <strong>${a}</strong> and <strong>${b}</strong> into chamber.`,
          action: "DETACH"
        });

        // Compute result
        let res = 0;
        if (token === '+') res = a + b;
        else if (token === '-') res = a - b;
        else if (token === '*') res = a * b;
        else if (token === '/') res = b !== 0 ? Math.floor(a / b) : 0;
        else if (token === '^') res = Math.pow(a, b);

        // Substep 2: Merge & Calculate with purple flash
        this.steps.push({
          tokenIdx: i,
          token: token,
          stack: [...stack],
          chamber: { a, b, op: token, result: res, phase: "MERGE" },
          narration: `Calculated: <strong>${a} ${token} ${b} = ${res}</strong>. Merging operands!`,
          action: "CALCULATE"
        });

        // Substep 3: Push result back onto stack
        stack.push(res);
        this.steps.push({
          tokenIdx: i,
          token: token,
          stack: [...stack],
          chamber: null,
          narration: `Pushed computed result <strong>${res}</strong> back onto stack.`,
          action: "PUSH_RESULT"
        });
      }
    }

    if (stack.length === 1) {
      this.steps.push({
        tokenIdx: this.tokens.length,
        token: null,
        stack: [...stack],
        chamber: null,
        narration: `Evaluation complete! Final evaluated result is <strong>${stack[0]}</strong>.`,
        action: "COMPLETE"
      });
    }

    this.currentStepIdx = 0;
  }

  renderStep(idx) {
    if (idx < 0 || idx >= this.steps.length) return;
    this.currentStepIdx = idx;
    const step = this.steps[idx];

    // 1. Tokens Tape
    if (this.tokensTapeEl) {
      this.tokensTapeEl.innerHTML = '';
      this.tokens.forEach((t, i) => {
        const pill = document.createElement('div');
        let cls = 'token-pill';
        if (i < step.tokenIdx) cls += ' scanned';
        if (i === step.tokenIdx) cls += ' current';
        if (['+', '-', '*', '/', '^'].includes(t)) cls += ' operator';
        pill.className = cls;
        pill.textContent = t;
        this.tokensTapeEl.appendChild(pill);
      });
    }

    // 2. Evaluation Stack Vessel
    if (this.stackEl) {
      this.stackEl.innerHTML = '';
      step.stack.forEach((val, i) => {
        const isTop = i === step.stack.length - 1;
        const node = document.createElement('div');
        node.className = `stack-node-pill ${isTop ? 'top-node' : ''}`;
        node.innerHTML = `
          <span class="node-idx-badge">[${i}]</span>
          <span class="node-val">${val}</span>
          ${isTop ? '<span class="node-top-tag">TOP</span>' : '<span style="width:28px"></span>'}
        `;
        this.stackEl.appendChild(node);
      });
      if (step.stack.length === 0) {
        const emptyBadge = document.createElement('div');
        emptyBadge.style.color = 'var(--canvas-text-muted)';
        emptyBadge.style.fontSize = '12px';
        emptyBadge.style.fontFamily = 'var(--font-mono)';
        emptyBadge.textContent = 'STACK EMPTY';
        this.stackEl.appendChild(emptyBadge);
      }
    }

    // 3. Calculation Chamber
    if (this.chamberEl) {
      if (!step.chamber) {
        this.chamberEl.innerHTML = `
          <div style="color:var(--canvas-text-muted); font-size:13px; text-align:center;">
            Calculation Chamber Idle.<br><span style="font-size:11px;">Operands will merge here when an operator is reached.</span>
          </div>
        `;
      } else {
        const { a, b, op, result, phase } = step.chamber;
        const isMerge = phase === "MERGE";

        this.chamberEl.innerHTML = `
          <div class="calc-equation-display ${isMerge ? 'anim-purple-flash' : ''}">
            <div class="operand-box ${isMerge ? 'merge-flash' : ''}">${a}</div>
            <div class="operator-badge-lg">${op}</div>
            <div class="operand-box ${isMerge ? 'merge-flash' : ''}">${b}</div>
            ${isMerge ? `<div style="color:var(--accent-purple-light); font-size:24px;">=</div>
                        <div class="operand-box" style="background:var(--accent-purple); color:#fff; box-shadow:0 0 25px var(--accent-purple);">${result}</div>` : ''}
          </div>
          <div style="font-size:12px; color:var(--accent-purple-light); font-family:var(--font-mono);">
            ${isMerge ? `FLASH CALCULATION: ${a} ${op} ${b} = ${result}` : `DETACHED FROM STACK TO COMPUTE`}
          </div>
        `;

        if (isMerge) {
          window.soundEngine.merge();
        }
      }
    }

    // Narration
    window.app.setNarration(step.narration);

    if (step.action === "COMPLETE") {
      window.soundEngine.success();
    } else if (step.action === "PUSH_OPERAND" || step.action === "PUSH_RESULT") {
      window.soundEngine.push();
    } else if (step.action === "DETACH") {
      window.soundEngine.pop();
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
    const playBtn = document.getElementById('eval-play-btn');
    if (playBtn) playBtn.innerHTML = '⏸';

    const loop = () => {
      if (!this.isPlaying) return;
      if (this.currentStepIdx < this.steps.length - 1) {
        this.nextStep();
        const delay = Math.max(300, 1100 / window.app.speed);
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
    const playBtn = document.getElementById('eval-play-btn');
    if (playBtn) playBtn.innerHTML = '▶';
  }
}

window.postfixEval = new PostfixEvalVisualizer();

