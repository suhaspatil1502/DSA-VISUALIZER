/**
 * Sub-Option 1.2: Infix to Postfix Conversion (Shunting-Yard)
 * Powered by Native C Backend (/api/infix-to-postfix) with client fallback
 */

class InfixPostfixVisualizer {
  constructor() {
    this.expression = "(A+B)*(C-D)";
    this.steps = [];
    this.currentStepIdx = -1;
    this.isPlaying = false;
    this.playTimer = null;

    // DOM References
    this.inputTokensEl = null;
    this.opStackEl = null;
    this.outputBoardEl = null;
    this.ruleBadgeEl = null;
  }

  async mount() {
    this.inputTokensEl = document.getElementById('infix-input-tokens');
    this.opStackEl = document.getElementById('infix-op-stack');
    this.outputBoardEl = document.getElementById('infix-output-board');
    this.ruleBadgeEl = document.getElementById('infix-rule-badge');

    const inputField = document.getElementById('infix-expr-input');
    if (inputField && !inputField.value) {
      inputField.value = this.expression;
    }

    await this.parseAndBuildSteps();
    this.renderStep(0);
  }

  async setExpression(expr) {
    if (!expr || !expr.trim()) return;
    this.expression = expr.replace(/\s+/g, '');
    this.stopAutoPlay();
    await this.parseAndBuildSteps();
    this.renderStep(0);
    window.app.showToast(`Expression loaded: ${this.expression}`, 'info');
  }

  getPrecedence(op) {
    if (op === '^') return 3;
    if (op === '*' || op === '/') return 2;
    if (op === '+' || op === '-') return 1;
    return 0;
  }

  async parseAndBuildSteps() {
    const res = await window.cApi.post('/api/infix-to-postfix', { expression: this.expression });
    if (res && res.ok && Array.isArray(res.steps)) {
      this.expression = res.expression || this.expression;
      this.steps = res.steps;
      this.currentStepIdx = 0;
      return;
    }

    // Fallback: client-side Shunting-Yard
    this.steps = [];
    const tokens = this.expression.split('');
    const stack = [];
    const output = [];

    this.steps.push({
      scannedIdx: -1,
      token: null,
      stack: [],
      output: [],
      narration: `Ready to convert infix <strong>${this.expression}</strong> to postfix notation.`,
      rule: "INITIALIZING"
    });

    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];

      if (/[a-zA-Z0-9]/.test(token)) {
        output.push(token);
        this.steps.push({
          scannedIdx: i,
          token,
          stack: [...stack],
          output: [...output],
          narration: `Operand <strong>'${token}'</strong> encountered. Appending directly to output buffer.`,
          rule: `OPERAND -> OUTPUT`
        });
      } else if (token === '(') {
        stack.push(token);
        this.steps.push({
          scannedIdx: i,
          token,
          stack: [...stack],
          output: [...output],
          narration: `Open bracket <strong>'('</strong> encountered. Pushing onto operator stack.`,
          rule: `PUSH '(' TO STACK`
        });
      } else if (token === ')') {
        this.steps.push({
          scannedIdx: i,
          token,
          stack: [...stack],
          output: [...output],
          narration: `Closing bracket <strong>')'</strong> found. Unwinding stack until matching '('.`,
          rule: `UNWIND TO '('`
        });

        while (stack.length > 0 && stack[stack.length - 1] !== '(') {
          const popped = stack.pop();
          output.push(popped);
          this.steps.push({
            scannedIdx: i,
            token,
            stack: [...stack],
            output: [...output],
            narration: `Popped operator <strong>'${popped}'</strong> from stack to output.`,
            rule: `POP '${popped}' -> OUTPUT`
          });
        }
        if (stack.length > 0 && stack[stack.length - 1] === '(') {
          stack.pop();
          this.steps.push({
            scannedIdx: i,
            token,
            stack: [...stack],
            output: [...output],
            narration: `Matched and discarded <strong>'('</strong> from stack.`,
            rule: `DISCARD PAIR`
          });
        }
      } else {
        const curPrec = this.getPrecedence(token);
        while (
          stack.length > 0 &&
          stack[stack.length - 1] !== '(' &&
          this.getPrecedence(stack[stack.length - 1]) >= curPrec
        ) {
          const popped = stack.pop();
          output.push(popped);
          this.steps.push({
            scannedIdx: i,
            token,
            stack: [...stack],
            output: [...output],
            narration: `Top operator <strong>'${popped}'</strong> has precedence >= <strong>'${token}'</strong>. Popping to output.`,
            rule: `POP PRECEDENCE >=`
          });
        }
        stack.push(token);
        this.steps.push({
          scannedIdx: i,
          token,
          stack: [...stack],
          output: [...output],
          narration: `Pushing operator <strong>'${token}'</strong> (Precedence: ${curPrec}) to stack.`,
          rule: `PUSH '${token}' (P=${curPrec})`
        });
      }
    }

    while (stack.length > 0) {
      const popped = stack.pop();
      output.push(popped);
      this.steps.push({
        scannedIdx: tokens.length,
        token: null,
        stack: [...stack],
        output: [...output],
        narration: `End of expression. Flushing remaining operator <strong>'${popped}'</strong> to output.`,
        rule: `FLUSH STACK`
      });
    }

    this.steps.push({
      scannedIdx: tokens.length,
      token: null,
      stack: [],
      output: [...output],
      narration: `Conversion complete! Postfix result: <strong>${output.join('')}</strong>`,
      rule: `COMPLETE`
    });

    this.currentStepIdx = 0;
  }

  renderStep(idx) {
    if (idx < 0 || idx >= this.steps.length) return;
    this.currentStepIdx = idx;
    const step = this.steps[idx];

    if (this.inputTokensEl) {
      this.inputTokensEl.innerHTML = '';
      const tokens = this.expression.split('');
      tokens.forEach((t, i) => {
        const tokenPill = document.createElement('div');
        let cls = 'token-pill';
        if (i < step.scannedIdx) cls += ' scanned';
        if (i === step.scannedIdx) cls += ' current';
        if (/[+\-*/^]/.test(t)) cls += ' operator';
        if (/[()]/.test(t)) cls += ' bracket';
        tokenPill.className = cls;
        tokenPill.textContent = t;
        this.inputTokensEl.appendChild(tokenPill);
      });
    }

    if (this.opStackEl) {
      this.opStackEl.innerHTML = '';
      step.stack.forEach((op) => {
        const pill = document.createElement('div');
        pill.className = 'token-pill operator';
        pill.style.width = '100%';
        pill.style.borderRadius = '12px';
        pill.textContent = op;
        this.opStackEl.appendChild(pill);
      });
      if (step.stack.length === 0) {
        const emptyBadge = document.createElement('div');
        emptyBadge.style.color = 'var(--canvas-text-muted)';
        emptyBadge.style.fontSize = '11px';
        emptyBadge.style.fontFamily = 'var(--font-mono)';
        emptyBadge.textContent = 'EMPTY';
        this.opStackEl.appendChild(emptyBadge);
      }
    }

    if (this.outputBoardEl) {
      this.outputBoardEl.innerHTML = '';
      step.output.forEach((char) => {
        const pill = document.createElement('div');
        pill.className = 'token-pill';
        pill.style.background = 'var(--accent-purple)';
        pill.textContent = char;
        this.outputBoardEl.appendChild(pill);
      });
      if (step.output.length === 0) {
        const emptyLabel = document.createElement('span');
        emptyLabel.style.color = 'var(--canvas-text-muted)';
        emptyLabel.style.fontFamily = 'var(--font-mono)';
        emptyLabel.style.fontSize = '13px';
        emptyLabel.textContent = 'Output buffer is empty...';
        this.outputBoardEl.appendChild(emptyLabel);
      }
    }

    if (this.ruleBadgeEl) {
      this.ruleBadgeEl.textContent = step.rule;
    }
    window.app.setNarration(step.narration);

    if (idx === this.steps.length - 1) {
      window.soundEngine.success();
    } else {
      window.soundEngine.click();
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
    if (this.isPlaying) this.stopAutoPlay();
    else this.startAutoPlay();
  }

  startAutoPlay() {
    if (this.currentStepIdx >= this.steps.length - 1) {
      this.currentStepIdx = -1;
    }
    this.isPlaying = true;
    const playBtn = document.getElementById('infix-play-btn');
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
    const playBtn = document.getElementById('infix-play-btn');
    if (playBtn) playBtn.innerHTML = '▶';
  }
}

window.infixPostfix = new InfixPostfixVisualizer();
