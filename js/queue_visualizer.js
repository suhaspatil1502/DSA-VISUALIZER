/**
 * Main Option 2: The Queue (FIFO) Visualizer
 * Horizontal track, pill-shaped nodes, sliding animations, Front & Rear dynamic pointer badges.
 */

class QueueVisualizer {
  constructor() {
    this.items = [];
    this.capacity = 7;
    this.isAnimating = false;

    // DOM Elements
    this.trackEl = null;
    this.sizeBadge = null;
    this.frontBadge = null;
    this.rearBadge = null;
  }

  mount() {
    this.trackEl = document.getElementById('queue-track');
    this.sizeBadge = document.getElementById('queue-size-stat');
    this.frontBadge = document.getElementById('queue-front-stat');
    this.rearBadge = document.getElementById('queue-rear-stat');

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

    // Rear is index 0 (left/entry), Front is index length - 1 (right/exit)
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

    const valToEnqueue = value !== undefined && value !== '' ? value : Math.floor(Math.random() * 90 + 10);

    // Validation: Overflow Check
    if (this.items.length >= this.capacity) {
      this.triggerOverflow();
      return;
    }

    this.isAnimating = true;
    window.soundEngine.push();

    // In our model: Rear inserts at beginning (left), Front leaves from right
    this.items.unshift(valToEnqueue);
    this.render();

    const rearEl = document.getElementById(`queue-node-0`);
    if (rearEl) {
      rearEl.classList.add('anim-enqueue');
    }

    window.app.setNarration(`ENQUEUE: Element <strong>${valToEnqueue}</strong> entered track at REAR (Index 0). Pointers shifted.`);

    setTimeout(() => {
      this.isAnimating = false;
    }, 400);
  }

  async dequeue() {
    if (this.isAnimating) return;

    // Validation: Underflow Check
    if (this.items.length === 0) {
      this.triggerUnderflow();
      return;
    }

    this.isAnimating = true;
    window.soundEngine.pop();

    const frontIdx = this.items.length - 1;
    const frontEl = document.getElementById(`queue-node-${frontIdx}`);
    const dequeuedVal = this.items[frontIdx];

    if (frontEl) {
      frontEl.classList.add('anim-dequeue');
    }

    window.app.setNarration(`DEQUEUE: Element <strong>${dequeuedVal}</strong> serviced and exited at FRONT.`);

    setTimeout(() => {
      this.items.pop(); // Remove front
      this.render();
      this.isAnimating = false;
    }, 360);
  }

  peekFront() {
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

  peekRear() {
    if (this.items.length === 0) {
      this.triggerUnderflow('PEEK: Queue is empty.');
      return;
    }

    window.soundEngine.click();
    const rearVal = this.items[0];
    const rearEl = document.getElementById(`queue-node-0`);

    if (rearEl) {
      rearEl.classList.remove('anim-purple-flash');
      void rearEl.offsetWidth;
      rearEl.classList.add('anim-purple-flash');
    }

    window.app.showToast(`REAR NODE: Value is ${rearVal} (Most recently inserted)`, 'info');
    window.app.setNarration(`PEEK REAR: Element <strong>${rearVal}</strong> is currently at the REAR.`);
  }

  clear() {
    if (this.items.length === 0) return;
    window.soundEngine.pop();
    this.items = [];
    this.render();
    window.app.showToast('Queue emptied successfully', 'info');
    window.app.setNarration('CLEAR: Queue reset to empty track.');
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

