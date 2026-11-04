/**
 * Sub-Option 1.1: Core Stack Operations (LIFO)
 * Push, Pop, Peek, Display with dynamic physics drops and overflow/underflow handling
 */

class StackCoreVisualizer {
  constructor() {
    this.items = [];
    this.maxCapacity = 6;
    this.isAnimating = false;

    // DOM Elements
    this.vessel = null;
    this.sizeBadge = null;
    this.topBadge = null;
    this.inputVal = null;
  }

  mount() {
    this.vessel = document.getElementById('stack-vessel');
    this.sizeBadge = document.getElementById('stack-size-stat');
    this.topBadge = document.getElementById('stack-top-stat');
    this.inputVal = document.getElementById('stack-push-input');

    this.render();
  }

  render() {
    if (!this.vessel) return;
    this.vessel.innerHTML = '';

    // Render nodes from bottom (index 0) to top
    this.items.forEach((val, idx) => {
      const isTop = idx === this.items.length - 1;
      const nodeEl = document.createElement('div');
      nodeEl.className = `stack-node-pill ${isTop ? 'top-node' : ''}`;
      nodeEl.id = `stack-node-${idx}`;

      nodeEl.innerHTML = `
        <span class="node-idx-badge">[${idx}]</span>
        <span class="node-val">${val}</span>
        ${isTop ? '<span class="node-top-tag">TOP</span>' : '<span style="width:28px"></span>'}
      `;

      this.vessel.appendChild(nodeEl);
    });

    this.updateStats();
  }

  updateStats() {
    if (this.sizeBadge) {
      this.sizeBadge.textContent = `${this.items.length} / ${this.maxCapacity}`;
    }
    if (this.topBadge) {
      const topVal = this.items.length > 0 ? this.items[this.items.length - 1] : 'NULL';
      this.topBadge.textContent = topVal;
    }
  }

  async push(value) {
    if (this.isAnimating) return;

    const valToPush = value !== undefined && value !== '' ? value : Math.floor(Math.random() * 90 + 10);

    // Validation: Overflow Check
    if (this.items.length >= this.maxCapacity) {
      this.triggerOverflow();
      return;
    }

    this.isAnimating = true;
    window.soundEngine.push();

    const newIdx = this.items.length;
    this.items.push(valToPush);

    // Render all elements, with drop-in animation on new top node
    this.render();
    const topEl = document.getElementById(`stack-node-${newIdx}`);
    if (topEl) {
      topEl.classList.add('anim-drop-in');
    }

    window.app.setNarration(`PUSH: Inserted node <strong>${valToPush}</strong> at index [${newIdx}]. Top pointer updated.`);

    setTimeout(() => {
      this.isAnimating = false;
    }, 450);
  }

  async pop() {
    if (this.isAnimating) return;

    // Validation: Underflow Check
    if (this.items.length === 0) {
      this.triggerUnderflow();
      return;
    }

    this.isAnimating = true;
    window.soundEngine.pop();

    const topIdx = this.items.length - 1;
    const topEl = document.getElementById(`stack-node-${topIdx}`);
    const poppedVal = this.items[topIdx];

    if (topEl) {
      topEl.classList.remove('anim-drop-in');
      topEl.classList.add('anim-pop-out');
    }

    window.app.setNarration(`POP: Evicted top node <strong>${poppedVal}</strong> from index [${topIdx}].`);

    setTimeout(() => {
      this.items.pop();
      this.render();
      this.isAnimating = false;
    }, 380);
  }

  peek() {
    if (this.items.length === 0) {
      this.triggerUnderflow('PEEK: Stack is currently empty.');
      return;
    }

    window.soundEngine.click();
    const topIdx = this.items.length - 1;
    const topVal = this.items[topIdx];
    const topEl = document.getElementById(`stack-node-${topIdx}`);

    if (topEl) {
      topEl.classList.remove('anim-purple-flash');
      void topEl.offsetWidth; // Trigger reflow
      topEl.classList.add('anim-purple-flash');
    }

    window.app.showToast(`TOP NODE: Value is ${topVal} at index [${topIdx}]`, 'info');
    window.app.setNarration(`PEEK: Inspected top element <strong>${topVal}</strong>. LIFO position preserved.`);
  }

  clear() {
    if (this.items.length === 0) return;
    window.soundEngine.pop();
    this.items = [];
    this.render();
    window.app.showToast('Stack cleared to empty vessel', 'info');
    window.app.setNarration('CLEAR: Stack vessel emptied. Size is 0.');
  }

  triggerOverflow() {
    window.soundEngine.alert();
    if (this.vessel) {
      this.vessel.classList.remove('shake');
      void this.vessel.offsetWidth;
      this.vessel.classList.add('shake');
      setTimeout(() => this.vessel.classList.remove('shake'), 450);
    }
    window.app.showToast(`OVERFLOW: Max stack capacity (${this.maxCapacity}) reached!`, 'error');
    window.app.setNarration(`ERROR: Stack Overflow! Cannot push into full container.`);
  }

  triggerUnderflow(msg = 'UNDERFLOW: Cannot pop from an empty stack!') {
    window.soundEngine.alert();
    if (this.vessel) {
      this.vessel.classList.remove('shake');
      void this.vessel.offsetWidth;
      this.vessel.classList.add('shake');
      setTimeout(() => this.vessel.classList.remove('shake'), 450);
    }
    window.app.showToast(msg, 'error');
    window.app.setNarration(`ERROR: Stack Underflow! Vessel is empty.`);
  }
}

window.stackCore = new StackCoreVisualizer();

