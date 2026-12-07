/**
 * Sub-Option 1.1: Core Stack Operations (LIFO)
 * Powered by Native C Backend (/api/stack/*) with seamless client fallback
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

  async mount() {
    this.vessel = document.getElementById('stack-vessel');
    this.sizeBadge = document.getElementById('stack-size-stat');
    this.topBadge = document.getElementById('stack-top-stat');
    this.inputVal = document.getElementById('stack-push-input');

    const res = await window.cApi.get('/api/stack');
    if (res && Array.isArray(res.items)) {
      this.items = res.items;
      this.maxCapacity = res.capacity || 6;
    }

    this.render();
  }

  render() {
    if (!this.vessel) return;
    this.vessel.innerHTML = `
      <div class="stack-ruler">
        <span>[5]</span>
        <span>[4]</span>
        <span>[3]</span>
        <span>[2]</span>
        <span>[1]</span>
        <span>[0]</span>
      </div>
    `;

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

    const hasExplicitVal = value !== undefined && value !== null && String(value).trim() !== '';
    const parsedVal = hasExplicitVal ? parseInt(value, 10) : Math.floor(Math.random() * 90 + 10);
    const valToPush = isNaN(parsedVal) ? Math.floor(Math.random() * 90 + 10) : parsedVal;

    const res = await window.cApi.post('/api/stack/push', { value: valToPush });

    if (res) {
      if (!res.ok && res.error === 'OVERFLOW') {
        this.triggerOverflow();
        return;
      }
      this.isAnimating = true;
      window.soundEngine.push();
      this.items = res.items;
      const newIdx = this.items.length - 1;
      this.render();
      const topEl = document.getElementById(`stack-node-${newIdx}`);
      if (topEl) topEl.classList.add('anim-drop-in');

      window.app.setNarration(`C BACKEND PUSH: Inserted node <strong>${res.value}</strong> at index [${newIdx}]. Top pointer updated.`);
      setTimeout(() => { this.isAnimating = false; }, 420);
      return;
    }

    // Fallback when C backend is offline
    if (this.items.length >= this.maxCapacity) {
      this.triggerOverflow();
      return;
    }

    this.isAnimating = true;
    window.soundEngine.push();

    const newIdx = this.items.length;
    this.items.push(valToPush);

    this.render();
    const topEl = document.getElementById(`stack-node-${newIdx}`);
    if (topEl) topEl.classList.add('anim-drop-in');

    window.app.setNarration(`PUSH: Inserted node <strong>${valToPush}</strong> at index [${newIdx}]. Top pointer updated.`);
    setTimeout(() => { this.isAnimating = false; }, 420);
  }

  async pop() {
    if (this.isAnimating) return;

    const res = await window.cApi.post('/api/stack/pop');

    if (res) {
      if (!res.ok && res.error === 'UNDERFLOW') {
        this.triggerUnderflow();
        return;
      }

      this.isAnimating = true;
      window.soundEngine.pop();

      const topIdx = this.items.length - 1;
      const topEl = document.getElementById(`stack-node-${topIdx}`);
      if (topEl) {
        topEl.classList.remove('anim-drop-in');
        topEl.classList.add('anim-pop-out');
      }

      window.app.setNarration(`C BACKEND POP: Evicted top node <strong>${res.value}</strong> from index [${topIdx}].`);

      setTimeout(() => {
        this.items = res.items;
        this.render();
        this.isAnimating = false;
      }, 360);
      return;
    }

    // Fallback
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
    }, 360);
  }

  async peek() {
    const res = await window.cApi.get('/api/stack/peek');

    if (res) {
      if (!res.ok) {
        this.triggerUnderflow('PEEK: Stack is currently empty.');
        return;
      }
      this.items = res.items;
      const topIdx = res.topIndex;
      const topVal = res.value;
      window.soundEngine.click();
      const topEl = document.getElementById(`stack-node-${topIdx}`);
      if (topEl) {
        topEl.classList.remove('anim-purple-flash');
        void topEl.offsetWidth;
        topEl.classList.add('anim-purple-flash');
      }
      window.app.showToast(`C TOP NODE: Value is ${topVal} at index [${topIdx}]`, 'info');
      window.app.setNarration(`C BACKEND PEEK: Inspected top element <strong>${topVal}</strong>. LIFO position preserved.`);
      return;
    }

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
      void topEl.offsetWidth;
      topEl.classList.add('anim-purple-flash');
    }

    window.app.showToast(`TOP NODE: Value is ${topVal} at index [${topIdx}]`, 'info');
    window.app.setNarration(`PEEK: Inspected top element <strong>${topVal}</strong>. LIFO position preserved.`);
  }

  async clear() {
    const res = await window.cApi.post('/api/stack/clear');
    if (res) {
      this.items = res.items || [];
    } else {
      if (this.items.length === 0) return;
      this.items = [];
    }
    window.soundEngine.pop();
    this.render();
    window.app.showToast('Stack cleared to empty vessel', 'info');
    window.app.setNarration('CLEAR: Stack vessel emptied. Size is 0.');
  }

  async loadPreset(values) {
    await this.clear();
    for (const v of values) {
      const res = await window.cApi.post('/api/stack/push', { value: v });
      if (res && res.ok) {
        this.items = res.items;
      } else if (!res && this.items.length < this.maxCapacity) {
        this.items.push(v);
      }
    }
    window.soundEngine.push();
    this.render();
    window.app.setNarration(`PRESET LOADED: Pushed [${values.join(', ')}] onto stack.`);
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
    window.app.setNarration('ERROR: Stack Overflow! Cannot push into full container.');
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
    window.app.setNarration('ERROR: Stack Underflow! Vessel is empty.');
  }
}

window.stackCore = new StackCoreVisualizer();
