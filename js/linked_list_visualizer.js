/**
 * Main Option 3: Singly Linked List Visualizer
 * Powered by Native C Backend (/api/ll/*) with real C malloc/free heap pointer addresses
 */

class LinkedListVisualizer {
  constructor() {
    this.nodes = []; // Array of { data, addr, nextAddr }
    this.maxNodes = 6;
    this.isTraversing = false;

    this.trackEl = null;
    this.lengthStatEl = null;
    this.headStatEl = null;
  }

  async mount() {
    this.trackEl = document.getElementById('ll-nodes-track');
    this.lengthStatEl = document.getElementById('ll-length-stat');
    this.headStatEl = document.getElementById('ll-head-stat');

    const res = await window.cApi.get('/api/ll');
    if (res && Array.isArray(res.nodes)) {
      this.nodes = res.nodes;
      this.maxNodes = res.maxNodes || 6;
      this.render();
      return;
    }

    // Fallback default list when C backend is offline
    if (this.nodes.length === 0) {
      this.nodes = [
        { data: 14, addr: this.fakeAddr() },
        { data: 28, addr: this.fakeAddr() },
        { data: 42, addr: this.fakeAddr() }
      ];
    }
    this.render();
  }

  fakeAddr() {
    return '0x' + Math.floor(Math.random() * 0xEFFF + 0x1000).toString(16).toUpperCase();
  }

  updateStats() {
    if (this.lengthStatEl) this.lengthStatEl.textContent = `${this.nodes.length} / ${this.maxNodes}`;
    if (this.headStatEl) {
      this.headStatEl.textContent = this.nodes.length > 0
        ? `${this.nodes[0].data} (${this.nodes[0].addr})`
        : 'NULL';
    }
  }

  render(activeIdx = -1, foundIdx = -1) {
    if (!this.trackEl) return;
    this.trackEl.innerHTML = '';

    if (this.nodes.length === 0) {
      const nullNode = document.createElement('div');
      nullNode.className = 'll-null-badge';
      nullNode.textContent = 'HEAD → NULL (List is empty)';
      this.trackEl.appendChild(nullNode);
      this.updateStats();
      return;
    }

    this.nodes.forEach((node, idx) => {
      const isHead = idx === 0;
      const isActive = idx === activeIdx;
      const isFound = idx === foundIdx;

      const nodeCard = document.createElement('div');
      nodeCard.className = `ll-node-card ${isActive ? 'active-traversal' : ''} ${isFound ? 'found-highlight' : ''}`;
      nodeCard.id = `ll-node-${idx}`;

      nodeCard.innerHTML = `
        <span class="ll-addr-tag">${node.addr}</span>
        <div class="ll-cell-data">${node.data}</div>
        <div class="ll-cell-next" title="next -> ${node.nextAddr || 'NULL'}">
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
    });

    const nullBadge = document.createElement('div');
    nullBadge.className = 'll-null-badge';
    nullBadge.textContent = 'NULL';
    this.trackEl.appendChild(nullBadge);

    this.updateStats();
  }

  parseVal(value) {
    const hasVal = value !== undefined && value !== null && String(value).trim() !== '';
    const parsed = hasVal ? parseInt(value, 10) : Math.floor(Math.random() * 90 + 10);
    return isNaN(parsed) ? Math.floor(Math.random() * 90 + 10) : parsed;
  }

  async insertHead(value) {
    const val = this.parseVal(value);
    const res = await window.cApi.post('/api/ll/insert-head', { value: val });

    if (res) {
      if (!res.ok) {
        this.triggerOverflow();
        return;
      }
      this.nodes = res.nodes;
      window.soundEngine.push();
      this.render();
      const firstEl = document.getElementById('ll-node-0');
      if (firstEl) firstEl.classList.add('anim-materialize');
      window.app.showToast(`C malloc(): Node ${res.value} inserted at HEAD (${res.addr})`, 'success');
      window.app.setNarration(`C BACKEND INSERT HEAD: Allocated node <strong>${res.value}</strong> at heap <code>${res.addr}</code> as new HEAD.`);
      return;
    }

    if (this.nodes.length >= this.maxNodes) {
      this.triggerOverflow();
      return;
    }
    const addr = this.fakeAddr();
    this.nodes.unshift({ data: val, addr });
    window.soundEngine.push();
    this.render();
    const firstEl = document.getElementById('ll-node-0');
    if (firstEl) firstEl.classList.add('anim-materialize');
    window.app.showToast(`Node ${val} inserted at HEAD`, 'success');
    window.app.setNarration(`INSERT HEAD: Node <strong>${val}</strong> (${addr}) materialized as new HEAD.`);
  }

  async insertTail(value) {
    const val = this.parseVal(value);
    const res = await window.cApi.post('/api/ll/insert-tail', { value: val });

    if (res) {
      if (!res.ok) {
        this.triggerOverflow();
        return;
      }
      this.nodes = res.nodes;
      window.soundEngine.push();
      this.render();
      const lastEl = document.getElementById(`ll-node-${this.nodes.length - 1}`);
      if (lastEl) lastEl.classList.add('anim-materialize');
      window.app.showToast(`C malloc(): Node ${res.value} inserted at TAIL (${res.addr})`, 'success');
      window.app.setNarration(`C BACKEND INSERT TAIL: Appended node <strong>${res.value}</strong> (${res.addr}) to list.`);
      return;
    }

    if (this.nodes.length >= this.maxNodes) {
      this.triggerOverflow();
      return;
    }
    this.nodes.push({ data: val, addr: this.fakeAddr() });
    window.soundEngine.push();
    this.render();
    const lastEl = document.getElementById(`ll-node-${this.nodes.length - 1}`);
    if (lastEl) lastEl.classList.add('anim-materialize');
    window.app.showToast(`Node ${val} inserted at TAIL`, 'success');
    window.app.setNarration(`INSERT TAIL: Appended node <strong>${val}</strong> to end of list.`);
  }

  async insertAtIndex(value, index) {
    const idx = parseInt(index, 10);
    if (isNaN(idx)) {
      window.app.showToast(`Invalid index: must be between 0 and ${this.nodes.length}`, 'error');
      return;
    }

    const val = this.parseVal(value);
    const res = await window.cApi.post('/api/ll/insert-at', { value: val, index: idx });

    if (res) {
      if (!res.ok) {
        if (res.error === 'OVERFLOW') this.triggerOverflow();
        else window.app.showToast(`Invalid index: must be between 0 and ${this.nodes.length}`, 'error');
        return;
      }
      this.nodes = res.nodes;
      window.soundEngine.push();
      this.render();
      const targetEl = document.getElementById(`ll-node-${res.index}`);
      if (targetEl) targetEl.classList.add('anim-materialize');
      window.app.showToast(`C malloc(): Node ${res.value} inserted at index [${res.index}]`, 'success');
      window.app.setNarration(`C BACKEND INSERT INDEX: Spliced node <strong>${res.value}</strong> (${res.addr}) at index [${res.index}].`);
      return;
    }

    if (idx < 0 || idx > this.nodes.length) {
      window.app.showToast(`Invalid index: must be between 0 and ${this.nodes.length}`, 'error');
      return;
    }
    if (this.nodes.length >= this.maxNodes) {
      this.triggerOverflow();
      return;
    }

    this.nodes.splice(idx, 0, { data: val, addr: this.fakeAddr() });
    window.soundEngine.push();
    this.render();
    const targetEl = document.getElementById(`ll-node-${idx}`);
    if (targetEl) targetEl.classList.add('anim-materialize');
    window.app.showToast(`Node ${val} inserted at index [${idx}]`, 'success');
    window.app.setNarration(`INSERT INDEX: Spliced node <strong>${val}</strong> at index [${idx}].`);
  }

  async deleteHead() {
    const res = await window.cApi.post('/api/ll/delete-head');

    if (res) {
      if (!res.ok) {
        this.triggerUnderflow();
        return;
      }
      window.soundEngine.pop();
      const firstEl = document.getElementById('ll-node-0');
      if (firstEl) firstEl.classList.add('anim-dissolve');
      window.app.setNarration(`C BACKEND DELETE HEAD: Calling <code>free()</code> on HEAD node <strong>${res.value}</strong>.`);
      setTimeout(() => {
        this.nodes = res.nodes;
        this.render();
        window.app.showToast(`C free(): Deleted HEAD node (${res.value})`, 'info');
      }, 300);
      return;
    }

    if (this.nodes.length === 0) {
      this.triggerUnderflow();
      return;
    }
    window.soundEngine.pop();
    const firstEl = document.getElementById('ll-node-0');
    if (firstEl) firstEl.classList.add('anim-dissolve');
    const val = this.nodes[0].data;
    window.app.setNarration(`DELETE HEAD: Detaching node <strong>${val}</strong>.`);
    setTimeout(() => {
      this.nodes.shift();
      this.render();
      window.app.showToast(`Deleted HEAD node (${val})`, 'info');
    }, 300);
  }

  async deleteTail() {
    const res = await window.cApi.post('/api/ll/delete-tail');

    if (res) {
      if (!res.ok) {
        this.triggerUnderflow();
        return;
      }
      window.soundEngine.pop();
      const lastEl = document.getElementById(`ll-node-${this.nodes.length - 1}`);
      if (lastEl) lastEl.classList.add('anim-dissolve');
      window.app.setNarration(`C BACKEND DELETE TAIL: Calling <code>free()</code> on TAIL node <strong>${res.value}</strong>.`);
      setTimeout(() => {
        this.nodes = res.nodes;
        this.render();
        window.app.showToast(`C free(): Deleted TAIL node (${res.value})`, 'info');
      }, 300);
      return;
    }

    if (this.nodes.length === 0) {
      this.triggerUnderflow();
      return;
    }
    window.soundEngine.pop();
    const lastEl = document.getElementById(`ll-node-${this.nodes.length - 1}`);
    if (lastEl) lastEl.classList.add('anim-dissolve');
    const val = this.nodes[this.nodes.length - 1].data;
    setTimeout(() => {
      this.nodes.pop();
      this.render();
      window.app.showToast(`Deleted TAIL node (${val})`, 'info');
      window.app.setNarration(`DELETE TAIL: Discarded tail node <strong>${val}</strong>.`);
    }, 300);
  }

  async deleteByValue(value) {
    const targetVal = parseInt(value, 10);
    if (isNaN(targetVal)) {
      window.app.showToast('Please provide a valid integer value to delete', 'error');
      return;
    }

    const res = await window.cApi.post('/api/ll/delete-value', { value: targetVal });

    if (res) {
      if (!res.ok) {
        if (res.error === 'UNDERFLOW') this.triggerUnderflow();
        else {
          window.app.showToast(`Value ${targetVal} not found in Linked List`, 'error');
          window.soundEngine.alert();
        }
        return;
      }
      window.soundEngine.pop();
      const targetEl = document.getElementById(`ll-node-${res.index}`);
      if (targetEl) targetEl.classList.add('anim-dissolve');
      setTimeout(() => {
        this.nodes = res.nodes;
        this.render();
        window.app.showToast(`C free(): Deleted node with value ${targetVal}`, 'info');
        window.app.setNarration(`C BACKEND DELETE VALUE: Freed node <strong>${targetVal}</strong> and bridged pointers.`);
      }, 300);
      return;
    }

    if (this.nodes.length === 0) {
      this.triggerUnderflow();
      return;
    }
    const idx = this.nodes.findIndex((n) => n.data === targetVal);
    if (idx === -1) {
      window.app.showToast(`Value ${targetVal} not found in Linked List`, 'error');
      window.soundEngine.alert();
      return;
    }
    window.soundEngine.pop();
    const targetEl = document.getElementById(`ll-node-${idx}`);
    if (targetEl) targetEl.classList.add('anim-dissolve');
    setTimeout(() => {
      this.nodes.splice(idx, 1);
      this.render();
      window.app.showToast(`Deleted node with value ${targetVal}`, 'info');
    }, 300);
  }

  async traverse() {
    if (this.isTraversing) return;

    const res = await window.cApi.get('/api/ll/traverse');
    if (res && Array.isArray(res.nodes)) {
      this.nodes = res.nodes;
    }

    if (this.nodes.length === 0) {
      this.triggerUnderflow('TRAVERSE: List is empty.');
      return;
    }

    this.isTraversing = true;
    for (let i = 0; i < this.nodes.length; i++) {
      this.render(i);
      window.soundEngine.click();
      window.app.setNarration(`TRAVERSING: Visiting node [${i}] (Value: <strong>${this.nodes[i].data}</strong> @ <code>${this.nodes[i].addr}</code>).`);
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
    const targetVal = parseInt(value, 10);
    if (isNaN(targetVal)) {
      window.app.showToast('Please enter a valid number to search', 'error');
      return;
    }

    const res = await window.cApi.post('/api/ll/search', { value: targetVal });
    if (res && Array.isArray(res.nodes)) {
      this.nodes = res.nodes;
    }

    if (this.nodes.length === 0) {
      this.triggerUnderflow();
      return;
    }

    this.isTraversing = true;
    const foundIdx = res ? res.index : this.nodes.findIndex((n) => n.data === targetVal);
    const stopIdx = foundIdx >= 0 ? foundIdx : this.nodes.length - 1;

    for (let i = 0; i <= stopIdx; i++) {
      this.render(i);
      window.soundEngine.click();
      window.app.setNarration(`SEARCHING: Checking node [${i}] (Value: <strong>${this.nodes[i].data}</strong> == <strong>${targetVal}</strong>?)...`);
      await new Promise((r) => setTimeout(r, Math.max(280, 750 / window.app.speed)));
    }

    if (foundIdx >= 0) {
      this.render(-1, foundIdx);
      window.soundEngine.success();
      const addr = this.nodes[foundIdx].addr;
      window.app.showToast(`Found ${targetVal} at index [${foundIdx}] (${addr})!`, 'success');
      window.app.setNarration(`FOUND! Value <strong>${targetVal}</strong> located at index [${foundIdx}] (<code>${addr}</code>).`);
    } else {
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
