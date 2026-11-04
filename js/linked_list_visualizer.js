/**
 * Main Option 3: Singly Linked List Visualizer
 * Data cards [ Data | Next • ] with simulated memory addresses,
 * dynamic SVG purple connecting arrows, insertions, deletions, and animated traversal.
 */

class LinkedListNode {
  constructor(data, addr = null) {
    this.data = data;
    this.next = null;
    this.addr = addr || '0x' + Math.floor(Math.random() * 0xFFF + 0x1000).toString(16).toUpperCase();
  }
}

class LinkedListVisualizer {
  constructor() {
    this.head = null;
    this.maxNodes = 6;
    this.isTraversing = false;

    // DOM Elements
    this.trackEl = null;
    this.lengthStatEl = null;
    this.headStatEl = null;
  }

  mount() {
    this.trackEl = document.getElementById('ll-nodes-track');
    this.lengthStatEl = document.getElementById('ll-length-stat');
    this.headStatEl = document.getElementById('ll-head-stat');

    // Default sample list
    if (!this.head) {
      this.insertTail(14);
      this.insertTail(28);
      this.insertTail(42);
    } else {
      this.render();
    }
  }

  getLength() {
    let count = 0;
    let curr = this.head;
    while (curr) {
      count++;
      curr = curr.next;
    }
    return count;
  }

  updateStats() {
    const len = this.getLength();
    if (this.lengthStatEl) this.lengthStatEl.textContent = `${len} / ${this.maxNodes}`;
    if (this.headStatEl) {
      this.headStatEl.textContent = this.head ? `${this.head.data} (${this.head.addr})` : 'NULL';
    }
  }

  render(activeIdx = -1, foundIdx = -1) {
    if (!this.trackEl) return;
    this.trackEl.innerHTML = '';

    let curr = this.head;
    let idx = 0;

    if (!curr) {
      const nullNode = document.createElement('div');
      nullNode.className = 'll-null-badge';
      nullNode.textContent = 'HEAD → NULL (List is empty)';
      this.trackEl.appendChild(nullNode);
      this.updateStats();
      return;
    }

    while (curr) {
      const isHead = idx === 0;
      const isActive = idx === activeIdx;
      const isFound = idx === foundIdx;

      const nodeCard = document.createElement('div');
      nodeCard.className = `ll-node-card ${isActive ? 'active-traversal' : ''} ${isFound ? 'found-highlight' : ''}`;
      nodeCard.id = `ll-node-${idx}`;

      nodeCard.innerHTML = `
        <span class="ll-addr-tag">${curr.addr}</span>
        <div class="ll-cell-data">${curr.data}</div>
        <div class="ll-cell-next">
          <div class="ll-cell-next-dot"></div>
        </div>
        ${isHead ? '<span class="ll-head-badge">HEAD</span>' : ''}
        <div class="ll-connector-arrow">
          <svg width="28" height="14" viewBox="0 0 28 14" fill="none">
            <path d="M0 7H24M24 7L18 1M24 7L18 13" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
      `;

      this.trackEl.appendChild(nodeCard);
      curr = curr.next;
      idx++;
    }

    // Terminal NULL badge
    const nullBadge = document.createElement('div');
    nullBadge.className = 'll-null-badge';
    nullBadge.textContent = 'NULL';
    this.trackEl.appendChild(nullBadge);

    this.updateStats();
  }

  insertHead(value) {
    if (this.getLength() >= this.maxNodes) {
      this.triggerOverflow();
      return;
    }

    const val = value !== undefined && value !== '' ? value : Math.floor(Math.random() * 90 + 10);
    const newNode = new LinkedListNode(val);
    newNode.next = this.head;
    this.head = newNode;

    window.soundEngine.push();
    this.render();

    const firstEl = document.getElementById('ll-node-0');
    if (firstEl) firstEl.classList.add('anim-materialize');

    window.app.showToast(`Node ${val} inserted at HEAD`, 'success');
    window.app.setNarration(`INSERT HEAD: Node <strong>${val}</strong> (${newNode.addr}) materialized as new HEAD. Pointer arrows redrawn.`);
  }

  insertTail(value) {
    if (this.getLength() >= this.maxNodes) {
      this.triggerOverflow();
      return;
    }

    const val = value !== undefined && value !== '' ? value : Math.floor(Math.random() * 90 + 10);
    const newNode = new LinkedListNode(val);

    if (!this.head) {
      this.head = newNode;
    } else {
      let curr = this.head;
      while (curr.next) {
        curr = curr.next;
      }
      curr.next = newNode;
    }

    window.soundEngine.push();
    this.render();

    const lastIdx = this.getLength() - 1;
    const lastEl = document.getElementById(`ll-node-${lastIdx}`);
    if (lastEl) lastEl.classList.add('anim-materialize');

    window.app.showToast(`Node ${val} inserted at TAIL`, 'success');
    window.app.setNarration(`INSERT TAIL: Appended node <strong>${val}</strong> to end of list. Next pointer of previous node woven.`);
  }

  insertAtIndex(value, index) {
    const len = this.getLength();
    const idx = parseInt(index, 10);

    if (isNaN(idx) || idx < 0 || idx > len) {
      window.app.showToast(`Invalid index: must be between 0 and ${len}`, 'error');
      return;
    }

    if (len >= this.maxNodes) {
      this.triggerOverflow();
      return;
    }

    if (idx === 0) {
      this.insertHead(value);
      return;
    }
    if (idx === len) {
      this.insertTail(value);
      return;
    }

    const val = value !== undefined && value !== '' ? value : Math.floor(Math.random() * 90 + 10);
    const newNode = new LinkedListNode(val);

    let curr = this.head;
    for (let i = 0; i < idx - 1; i++) {
      curr = curr.next;
    }
    newNode.next = curr.next;
    curr.next = newNode;

    window.soundEngine.push();
    this.render();

    const targetEl = document.getElementById(`ll-node-${idx}`);
    if (targetEl) targetEl.classList.add('anim-materialize');

    window.app.showToast(`Node ${val} inserted at index [${idx}]`, 'success');
    window.app.setNarration(`INSERT INDEX: Spliced node <strong>${val}</strong> at index [${idx}]. Adjacent pointers dynamically updated.`);
  }

  deleteHead() {
    if (!this.head) {
      this.triggerUnderflow();
      return;
    }

    window.soundEngine.pop();
    const firstEl = document.getElementById('ll-node-0');
    if (firstEl) firstEl.classList.add('anim-dissolve');

    const val = this.head.data;
    window.app.setNarration(`DELETE HEAD: Detaching node <strong>${val}</strong>. Advancing HEAD pointer.`);

    setTimeout(() => {
      this.head = this.head.next;
      this.render();
      window.app.showToast(`Deleted HEAD node (${val})`, 'info');
    }, 320);
  }

  deleteTail() {
    if (!this.head) {
      this.triggerUnderflow();
      return;
    }

    const len = this.getLength();
    window.soundEngine.pop();
    const lastEl = document.getElementById(`ll-node-${len - 1}`);
    if (lastEl) lastEl.classList.add('anim-dissolve');

    setTimeout(() => {
      if (!this.head.next) {
        const val = this.head.data;
        this.head = null;
        this.render();
        window.app.showToast(`Deleted TAIL node (${val})`, 'info');
        return;
      }

      let curr = this.head;
      while (curr.next && curr.next.next) {
        curr = curr.next;
      }
      const val = curr.next.data;
      curr.next = null;
      this.render();
      window.app.showToast(`Deleted TAIL node (${val})`, 'info');
      window.app.setNarration(`DELETE TAIL: Discarded tail node <strong>${val}</strong>. Previous node's pointer set to NULL.`);
    }, 320);
  }

  deleteByValue(value) {
    if (!this.head) {
      this.triggerUnderflow();
      return;
    }

    const targetVal = parseInt(value, 10);
    if (isNaN(targetVal)) {
      window.app.showToast('Please provide a valid integer value to delete', 'error');
      return;
    }

    if (this.head.data === targetVal) {
      this.deleteHead();
      return;
    }

    let curr = this.head;
    let idx = 0;
    while (curr.next && curr.next.data !== targetVal) {
      curr = curr.next;
      idx++;
    }

    if (!curr.next) {
      window.app.showToast(`Value ${targetVal} not found in Linked List`, 'error');
      window.soundEngine.alert();
      return;
    }

    window.soundEngine.pop();
    const targetEl = document.getElementById(`ll-node-${idx + 1}`);
    if (targetEl) targetEl.classList.add('anim-dissolve');

    setTimeout(() => {
      curr.next = curr.next.next;
      this.render();
      window.app.showToast(`Deleted node with value ${targetVal}`, 'info');
      window.app.setNarration(`DELETE VALUE: Bridged link past node with value <strong>${targetVal}</strong>.`);
    }, 320);
  }

  async traverse() {
    if (this.isTraversing) return;
    if (!this.head) {
      this.triggerUnderflow('TRAVERSE: List is empty.');
      return;
    }

    this.isTraversing = true;
    const len = this.getLength();

    for (let i = 0; i < len; i++) {
      this.render(i);
      window.soundEngine.click();
      window.app.setNarration(`TRAVERSING: Visiting node [${i}]. Pointer actively inspecting memory.`);
      await new Promise((r) => setTimeout(r, Math.max(250, 750 / window.app.speed)));
    }

    this.render(-1);
    window.soundEngine.success();
    window.app.showToast('Traversal complete (reached NULL)', 'success');
    window.app.setNarration('TRAVERSE COMPLETE: Traversed all nodes from HEAD to TAIL. Encountered terminal NULL.');
    this.isTraversing = false;
  }

  async search(value) {
    if (this.isTraversing) return;
    if (!this.head) {
      this.triggerUnderflow();
      return;
    }

    const targetVal = parseInt(value, 10);
    if (isNaN(targetVal)) {
      window.app.showToast('Please enter a valid number to search', 'error');
      return;
    }

    this.isTraversing = true;
    let curr = this.head;
    let idx = 0;
    let found = false;

    while (curr) {
      this.render(idx);
      window.soundEngine.click();
      window.app.setNarration(`SEARCHING: Checking node [${idx}] (Value: <strong>${curr.data}</strong> == <strong>${targetVal}</strong>?)...`);
      await new Promise((r) => setTimeout(r, Math.max(300, 800 / window.app.speed)));

      if (curr.data === targetVal) {
        found = true;
        this.render(-1, idx);
        window.soundEngine.success();
        window.app.showToast(`Found ${targetVal} at index [${idx}]!`, 'success');
        window.app.setNarration(`FOUND! Value <strong>${targetVal}</strong> located at index [${idx}] (${curr.addr}).`);
        break;
      }

      curr = curr.next;
      idx++;
    }

    if (!found) {
      this.render(-1);
      window.soundEngine.alert();
      window.app.showToast(`Value ${targetVal} not present in list`, 'error');
      window.app.setNarration(`SEARCH FAILED: Value <strong>${targetVal}</strong> does not exist in the Linked List.`);
    }

    this.isTraversing = false;
  }

  triggerOverflow() {
    window.soundEngine.alert();
    if (this.trackEl) {
      this.trackEl.classList.remove('shake');
      void this.trackEl.offsetWidth;
      this.trackEl.classList.add('shake');
      setTimeout(() => this.trackEl.classList.remove('shake'), 450);
    }
    window.app.showToast(`Max list capacity (${this.maxNodes}) reached for visualization!`, 'error');
  }

  triggerUnderflow(msg = 'List is empty!') {
    window.soundEngine.alert();
    if (this.trackEl) {
      this.trackEl.classList.remove('shake');
      void this.trackEl.offsetWidth;
      this.trackEl.classList.add('shake');
      setTimeout(() => this.trackEl.classList.remove('shake'), 450);
    }
    window.app.showToast(msg, 'error');
  }
}

window.linkedListVisualizer = new LinkedListVisualizer();

