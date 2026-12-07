/**
 * Main Option 2: The Queue (FIFO) Visualizer
 * Powered by Native C Backend (/api/queue/*) with seamless client fallback
 */

class QueueVisualizer {
  constructor() {
    this.items = [];
    this.capacity = 7;
    this.isAnimating = false;

    this.trackEl = null;
    this.sizeBadge = null;
    this.frontBadge = null;
    this.rearBadge = null;
  }

  async mount() {
    this.trackEl = document.getElementById('queue-track');
    this.sizeBadge = document.getElementById('queue-size-stat');
    this.frontBadge = document.getElementById('queue-front-stat');
    this.rearBadge = document.getElementById('queue-rear-stat');

    const res = await window.cApi.get('/api/queue');
    if (res && Array.isArray(res.items)) {
      this.items = res.items;
      this.capacity = res.capacity || 7;
    }

    this.render();
  }

  render() {
    if (!this.trackEl) return;
    this.trackEl.innerHTML = '';

    if (this.items.length === 0) {
      const emptyNote = document.createElement('div');
      emptyNote.style.color = 'var(--canvas-text-muted)';
      emptyNote.style.fontFamily = 'var(--font-mono)';
      emptyNote.style.fontSize = '13px';
      emptyNote.style.margin = 'auto';
      emptyNote.textContent = 'Queue track is empty (Ready for ENQUEUE from Left)';
      this.trackEl.appendChild(emptyNote);
      this.updateStats();
      return;
    }

    this.items.forEach((val, idx) => {
      const isRear = idx === 0;
      const isFront = idx === this.items.length - 1;

      const node = document.createElement('div');
      node.className = 'queue-node-pill';
      node.id = `queue-node-${idx}`;

      node.innerHTML = `
        <span class="queue-node-idx">[#${idx}]</span>
        <span>${val}</span>
        ${isRear ? '<span class="queue-pointer-badge rear-badge">REAR</span>' : ''}
        ${isFront ? '<span class="queue-pointer-badge front-badge">FRONT</span>' : ''}
      `;

      this.trackEl.appendChild(node);
    });

    this.updateStats();
  }

  updateStats() {
    if (this.sizeBadge) {
      this.sizeBadge.textContent = `${this.items.length} / ${this.capacity}`;
    }
    if (this.frontBadge) {
      const frontVal = this.items.length > 0 ? this.items[this.items.length - 1] : 'NULL';
      this.frontBadge.textContent = frontVal;
    }
    if (this.rearBadge) {
      const rearVal = this.items.length > 0 ? this.items[0] : 'NULL';
      this.rearBadge.textContent = rearVal;
    }
  }

  async enqueue(value) {
    if (this.isAnimating) return;

    const hasExplicitVal = value !== undefined && value !== null && String(value).trim() !== '';
    const parsedVal = hasExplicitVal ? parseInt(value, 10) : Math.floor(Math.random() * 90 + 10);
    const valToEnqueue = isNaN(parsedVal) ? Math.floor(Math.random() * 90 + 10) : parsedVal;

    const res = await window.cApi.post('/api/queue/enqueue', { value: valToEnqueue });

    if (res) {
      if (!res.ok && res.error === 'OVERFLOW') {
        this.triggerOverflow();
        return;
      }
      this.isAnimating = true;
      window.soundEngine.push();
      this.items = res.items;
      this.render();
      const rearEl = document.getElementById('queue-node-0');
      if (rearEl) rearEl.classList.add('anim-enqueue');

      window.app.setNarration(`C BACKEND ENQUEUE: Element <strong>${res.value}</strong> entered track at REAR (Index 0). Pointers shifted.`);
      setTimeout(() => { this.isAnimating = false; }, 380);
      return;
    }

    // Fallback
    if (this.items.length >= this.capacity) {
      this.triggerOverflow();
      return;
    }

    this.isAnimating = true;
    window.soundEngine.push();
    this.items.unshift(valToEnqueue);
    this.render();

    const rearEl = document.getElementById('queue-node-0');
    if (rearEl) rearEl.classList.add('anim-enqueue');

    window.app.setNarration(`ENQUEUE: Element <strong>${valToEnqueue}</strong> entered track at REAR (Index 0). Pointers shifted.`);
    setTimeout(() => { this.isAnimating = false; }, 380);
  }

  async dequeue() {
    if (this.isAnimating) return;

    const res = await window.cApi.post('/api/queue/dequeue');

    if (res) {
      if (!res.ok && res.error === 'UNDERFLOW') {
        this.triggerUnderflow();
        return;
      }

      this.isAnimating = true;
      window.soundEngine.pop();

      const frontIdx = this.items.length - 1;
      const frontEl = document.getElementById(`queue-node-${frontIdx}`);
      if (frontEl) frontEl.classList.add('anim-dequeue');

      window.app.setNarration(`C BACKEND DEQUEUE: Element <strong>${res.value}</strong> serviced and exited at FRONT.`);

      setTimeout(() => {
        this.items = res.items;
        this.render();
        this.isAnimating = false;
      }, 340);
      return;
    }

    // Fallback
    if (this.items.length === 0) {
      this.triggerUnderflow();
      return;
    }

    this.isAnimating = true;
    window.soundEngine.pop();

    const frontIdx = this.items.length - 1;
    const frontEl = document.getElementById(`queue-node-${frontIdx}`);
    const dequeuedVal = this.items[frontIdx];

    if (frontEl) frontEl.classList.add('anim-dequeue');

    window.app.setNarration(`DEQUEUE: Element <strong>${dequeuedVal}</strong> serviced and exited at FRONT.`);

    setTimeout(() => {
      this.items.pop();
      this.render();
      this.isAnimating = false;
    }, 340);
  }

  async peekFront() {
    const res = await window.cApi.get('/api/queue/front');

    if (res) {
      if (!res.ok) {
        this.triggerUnderflow('PEEK: Queue is empty.');
        return;
      }
      this.items = res.items;
      const frontIdx = this.items.length - 1;
      const frontVal = res.value;
      window.soundEngine.click();
      const frontEl = document.getElementById(`queue-node-${frontIdx}`);
      if (frontEl) {
        frontEl.classList.remove('anim-purple-flash');
        void frontEl.offsetWidth;
        frontEl.classList.add('anim-purple-flash');
      }
      window.app.showToast(`C FRONT NODE: Value is ${frontVal} (Next to Dequeue)`, 'info');
      window.app.setNarration(`C BACKEND PEEK FRONT: Element <strong>${frontVal}</strong> is next in line at FRONT.`);
      return;
    }

    if (this.items.length === 0) {
      this.triggerUnderflow('PEEK: Queue is empty.');
      return;
    }

    window.soundEngine.click();
    const frontIdx = this.items.length - 1;
    const frontVal = this.items[frontIdx];
    const frontEl = document.getElementById(`queue-node-${frontIdx}`);

    if (frontEl) {
      frontEl.classList.remove('anim-purple-flash');
      void frontEl.offsetWidth;
      frontEl.classList.add('anim-purple-flash');
    }

    window.app.showToast(`FRONT NODE: Value is ${frontVal} (Next to Dequeue)`, 'info');
    window.app.setNarration(`PEEK FRONT: Element <strong>${frontVal}</strong> is next in line at FRONT.`);
  }

  async peekRear() {
    const res = await window.cApi.get('/api/queue/rear');

    if (res) {
      if (!res.ok) {
        this.triggerUnderflow('PEEK: Queue is empty.');
        return;
      }
      this.items = res.items;
      const rearVal = res.value;
      window.soundEngine.click();
      const rearEl = document.getElementById('queue-node-0');
      if (rearEl) {
        rearEl.classList.remove('anim-purple-flash');
        void rearEl.offsetWidth;
        rearEl.classList.add('anim-purple-flash');
      }
      window.app.showToast(`C REAR NODE: Value is ${rearVal} (Most recently inserted)`, 'info');
      window.app.setNarration(`C BACKEND PEEK REAR: Element <strong>${rearVal}</strong> is currently at the REAR.`);
      return;
    }

    if (this.items.length === 0) {
      this.triggerUnderflow('PEEK: Queue is empty.');
      return;
    }

    window.soundEngine.click();
    const rearVal = this.items[0];
    const rearEl = document.getElementById('queue-node-0');

    if (rearEl) {
      rearEl.classList.remove('anim-purple-flash');
      void rearEl.offsetWidth;
      rearEl.classList.add('anim-purple-flash');
    }

    window.app.showToast(`REAR NODE: Value is ${rearVal} (Most recently inserted)`, 'info');
    window.app.setNarration(`PEEK REAR: Element <strong>${rearVal}</strong> is currently at the REAR.`);
  }

  async clear() {
    const res = await window.cApi.post('/api/queue/clear');
    if (res) {
      this.items = res.items || [];
    } else {
      if (this.items.length === 0) return;
      this.items = [];
    }
    window.soundEngine.pop();
    this.render();
    window.app.showToast('Queue emptied successfully', 'info');
    window.app.setNarration('CLEAR: Queue reset to empty track.');
  }

  async loadPreset(values) {
    await this.clear();
    for (const v of values) {
      const res = await window.cApi.post('/api/queue/enqueue', { value: v });
      if (res && res.ok) {
        this.items = res.items;
      } else if (!res && this.items.length < this.capacity) {
        this.items.unshift(v);
      }
    }
    window.soundEngine.push();
    this.render();
    window.app.setNarration(`PRESET LOADED: Enqueued [${values.join(', ')}] onto queue track.`);
  }

  triggerOverflow() {
    window.soundEngine.alert();
    if (this.trackEl) {
      this.trackEl.classList.remove('shake');
      void this.trackEl.offsetWidth;
      this.trackEl.classList.add('shake');
      setTimeout(() => this.trackEl.classList.remove('shake'), 450);
    }
    window.app.showToast(`OVERFLOW: Maximum queue capacity (${this.capacity}) reached!`, 'error');
    window.app.setNarration('ERROR: Queue Overflow! Track is completely occupied.');
  }

  triggerUnderflow(msg = 'UNDERFLOW: Cannot dequeue from an empty queue!') {
    window.soundEngine.alert();
    if (this.trackEl) {
      this.trackEl.classList.remove('shake');
      void this.trackEl.offsetWidth;
      this.trackEl.classList.add('shake');
      setTimeout(() => this.trackEl.classList.remove('shake'), 450);
    }
    window.app.showToast(msg, 'error');
    window.app.setNarration('ERROR: Queue Underflow! No elements present.');
  }
}

window.queueVisualizer = new QueueVisualizer();
