/**
 * Module 6: Circular Singly Linked List (CSLL) Visualizer
 * Powered by Native C Backend (/api/csll/*) with real C malloc/free addresses & wrap-around SVG loop
 */

class CSLLVisualizer {
  constructor() {
    this.nodes = [];
    this.maxNodes = 6;
    this.headAddr = 'NULL';
    this.tailNextAddr = 'NULL';
    this.isTraversing = false;
  }

  async mount() {
    const res = await window.cApi.get('/api/csll');
    if (res && Array.isArray(res.nodes)) {
      this.applyState(res);
    } else if (this.nodes.length === 0) {
      this.seedLocal();
    }
    this.render();
  }

  fakeAddr() {
    return '0x' + Math.floor(Math.random() * 0xEFFF + 0x1000).toString(16).toUpperCase();
  }

  seedLocal() {
    const a1 = this.fakeAddr();
    const a2 = this.fakeAddr();
    const a3 = this.fakeAddr();
    this.nodes = [
      { index: 0, data: 10, addr: a1, nextAddr: a2 },
      { index: 1, data: 20, addr: a2, nextAddr: a3 },
      { index: 2, data: 30, addr: a3, nextAddr: a1 }
    ];
    this.headAddr = a1;
    this.tailNextAddr = a1;
  }

  syncLocalLinks() {
    if (this.nodes.length === 0) {
      this.headAddr = 'NULL';
      this.tailNextAddr = 'NULL';
      return;
    }
    this.headAddr = this.nodes[0].addr;
    for (let i = 0; i < this.nodes.length; i++) {
      this.nodes[i].index = i;
      this.nodes[i].nextAddr = this.nodes[(i + 1) % this.nodes.length].addr;
    }
    this.tailNextAddr = this.nodes[0].addr;
  }

  applyState(res) {
    this.nodes = res.nodes || [];
    this.maxNodes = res.maxNodes || 6;
    this.headAddr = res.headAddr || (this.nodes[0] ? this.nodes[0].addr : 'NULL');
    this.tailNextAddr = res.tailNextAddr || this.headAddr;
  }

  render(activeIdx = -1, foundIdx = -1, loopActive = false) {
    const trackEl = document.getElementById('csll-nodes-track');
    const loopSvgEl = document.getElementById('csll-return-svg');
    const lenStat = document.getElementById('csll-length-stat');
    const headStat = document.getElementById('csll-head-stat');
    const tailLinkStat = document.getElementById('csll-taillink-stat');

    if (lenStat) lenStat.textContent = `${this.nodes.length} / ${this.maxNodes}`;
    if (headStat) headStat.textContent = this.nodes.length > 0 ? `${this.nodes[0].data} (${this.headAddr})` : 'NULL';
    if (tailLinkStat) tailLinkStat.textContent = this.nodes.length > 0 ? `→ ${this.tailNextAddr}` : 'NULL';

    if (!trackEl) return;
    trackEl.innerHTML = '';

    if (this.nodes.length === 0) {
      const emptyBadge = document.createElement('div');
      emptyBadge.className = 'll-null-badge';
      emptyBadge.textContent = 'HEAD = TAIL = NULL (Circular List is empty)';
      trackEl.appendChild(emptyBadge);
      if (loopSvgEl) loopSvgEl.innerHTML = '';
      return;
    }

    this.nodes.forEach((node, idx) => {
      const isHead = idx === 0;
      const isTail = idx === this.nodes.length - 1;
      const isActive = idx === activeIdx;
      const isFound = idx === foundIdx;

      const card = document.createElement('div');
      card.className = `ll-node-card ${isActive ? 'active-traversal' : ''} ${isFound ? 'found-highlight' : ''}`;
      card.id = `csll-node-${idx}`;

      card.innerHTML = `
        <span class="ll-addr-tag">${node.addr}</span>
        ${isTail ? '<span class="ll-tail-badge">TAIL</span>' : ''}
        <div class="ll-cell-data">${node.data}</div>
        <div class="ll-cell-next" title="next -> ${node.nextAddr}">
          <div class="ll-cell-next-dot"></div>
        </div>
        ${isHead ? '<span class="ll-head-badge">HEAD</span>' : ''}
        ${!isTail ? `
          <div class="ll-connector-arrow">
            <svg width="28" height="14" viewBox="0 0 28 14" fill="none">
              <path d="M0 7H24M24 7L18 1M24 7L18 13" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
        ` : ''}
      `;
      trackEl.appendChild(card);
    });

    if (loopSvgEl) {
      const n = this.nodes.length;
      const w = Math.max(120, n * 105 + (n - 1) * 40);
      const startX = w - 22;
      const endX = 36;
      const midX = (startX + endX) / 2;
      loopSvgEl.setAttribute('viewBox', `0 0 ${w} 58`);
      loopSvgEl.innerHTML = `
        <defs>
          <marker id="csll-arrow-head" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="${loopActive ? '#10B981' : '#9B86FF'}" />
          </marker>
        </defs>
        <path class="csll-return-path ${loopActive ? 'active-loop' : ''}"
              d="M ${startX} 4 L ${startX} 36 Q ${startX} 44 ${startX - 10} 44 L ${endX + 10} 44 Q ${endX} 44 ${endX} 36 L ${endX} 8"
              marker-end="url(#csll-arrow-head)" />
        <rect x="${midX - 64}" y="33" width="128" height="20" rx="10" fill="#131622" stroke="rgba(123,97,255,0.45)" />
        <text x="${midX}" y="46" text-anchor="middle" fill="${loopActive ? '#6EE7B7' : '#D8B4FE'}" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">
          tail->next = ${this.headAddr}
        </text>
      `;
    }
  }

  parseVal(value) {
    const hasVal = value !== undefined && value !== null && String(value).trim() !== '';
    const parsed = hasVal ? parseInt(value, 10) : Math.floor(Math.random() * 90 + 10);
    return isNaN(parsed) ? Math.floor(Math.random() * 90 + 10) : parsed;
  }

  async insertHead(value) {
    const val = this.parseVal(value);
    const res = await window.cApi.post('/api/csll/insert-head', { value: val });
    if (res) {
      if (!res.ok) {
        this.triggerAlert(`Max CSLL capacity (${this.maxNodes}) reached!`);
        return;
      }
      this.applyState(res);
      window.soundEngine.push();
      this.render();
      const el = document.getElementById('csll-node-0');
      if (el) el.classList.add('anim-materialize');
      window.app.showToast(`C CSLL: Inserted ${res.value} at HEAD (${res.addr})`, 'success');
      window.app.setNarration(`C BACKEND CSLL INSERT HEAD: Allocated <strong>${res.value}</strong> (${res.addr}) and relinked <code>tail->next</code> to new HEAD.`);
      return;
    }

    if (this.nodes.length >= this.maxNodes) return this.triggerAlert(`Max CSLL capacity (${this.maxNodes}) reached!`);
    const addr = this.fakeAddr();
    this.nodes.unshift({ data: val, addr });
    this.syncLocalLinks();
    window.soundEngine.push();
    this.render();
    const el = document.getElementById('csll-node-0');
    if (el) el.classList.add('anim-materialize');
    window.app.showToast(`Inserted ${val} at HEAD (${addr})`, 'success');
    window.app.setNarration(`CSLL INSERT HEAD: Allocated <strong>${val}</strong> (${addr}) and relinked <code>tail->next</code> to new HEAD.`);
  }

  async insertTail(value) {
    const val = this.parseVal(value);
    const res = await window.cApi.post('/api/csll/insert-tail', { value: val });
    if (res) {
      if (!res.ok) {
        this.triggerAlert(`Max CSLL capacity (${this.maxNodes}) reached!`);
        return;
      }
      this.applyState(res);
      window.soundEngine.push();
      this.render();
      const el = document.getElementById(`csll-node-${this.nodes.length - 1}`);
      if (el) el.classList.add('anim-materialize');
      window.app.showToast(`C CSLL: Inserted ${res.value} at TAIL (${res.addr})`, 'success');
      window.app.setNarration(`C BACKEND CSLL INSERT TAIL: Appended <strong>${res.value}</strong> (${res.addr}) with circular pointer back to HEAD.`);
      return;
    }

    if (this.nodes.length >= this.maxNodes) return this.triggerAlert(`Max CSLL capacity (${this.maxNodes}) reached!`);
    const addr = this.fakeAddr();
    this.nodes.push({ data: val, addr });
    this.syncLocalLinks();
    window.soundEngine.push();
    this.render();
    const el = document.getElementById(`csll-node-${this.nodes.length - 1}`);
    if (el) el.classList.add('anim-materialize');
    window.app.showToast(`Inserted ${val} at TAIL (${addr})`, 'success');
    window.app.setNarration(`CSLL INSERT TAIL: Appended <strong>${val}</strong> (${addr}) with circular pointer back to HEAD.`);
  }

  async insertAtIndex(value, index) {
    const idx = parseInt(index, 10);
    if (isNaN(idx)) {
      window.app.showToast(`Invalid index: must be 0..${this.nodes.length}`, 'error');
      return;
    }
    const val = this.parseVal(value);
    const res = await window.cApi.post('/api/csll/insert-at', { value: val, index: idx });
    if (res) {
      if (!res.ok) {
        this.triggerAlert(res.error === 'OVERFLOW' ? `Max CSLL capacity (${this.maxNodes}) reached!` : `Invalid index (0..${this.nodes.length})`);
        return;
      }
      this.applyState(res);
      window.soundEngine.push();
      this.render();
      const el = document.getElementById(`csll-node-${res.index}`);
      if (el) el.classList.add('anim-materialize');
      window.app.showToast(`C CSLL: Inserted ${res.value} at [${res.index}]`, 'success');
      window.app.setNarration(`C BACKEND CSLL INSERT AT [${res.index}]: Spliced <strong>${res.value}</strong> (${res.addr}).`);
      return;
    }

    if (idx < 0 || idx > this.nodes.length) return this.triggerAlert(`Invalid index (0..${this.nodes.length})`);
    if (this.nodes.length >= this.maxNodes) return this.triggerAlert(`Max CSLL capacity (${this.maxNodes}) reached!`);
    const addr = this.fakeAddr();
    this.nodes.splice(idx, 0, { data: val, addr });
    this.syncLocalLinks();
    window.soundEngine.push();
    this.render();
    const el = document.getElementById(`csll-node-${idx}`);
    if (el) el.classList.add('anim-materialize');
    window.app.showToast(`Inserted ${val} at [${idx}]`, 'success');
    window.app.setNarration(`CSLL INSERT AT [${idx}]: Spliced <strong>${val}</strong> (${addr}).`);
  }

  async deleteHead() {
    const res = await window.cApi.post('/api/csll/delete-head');
    if (res) {
      if (!res.ok) return this.triggerAlert('CSLL Underflow: list is empty!');
      window.soundEngine.pop();
      const el = document.getElementById('csll-node-0');
      if (el) el.classList.add('anim-dissolve');
      window.app.setNarration(`C BACKEND CSLL DELETE HEAD: Freed <strong>${res.value}</strong> and updated <code>tail->next</code>.`);
      setTimeout(() => {
        this.applyState(res);
        this.render();
        window.app.showToast(`Deleted HEAD (${res.value})`, 'info');
      }, 280);
      return;
    }
    if (this.nodes.length === 0) return this.triggerAlert('CSLL Underflow: list is empty!');
    window.soundEngine.pop();
    const el = document.getElementById('csll-node-0');
    if (el) el.classList.add('anim-dissolve');
    const val = this.nodes[0].data;
    window.app.setNarration(`CSLL DELETE HEAD: Removed <strong>${val}</strong> and updated <code>tail->next</code>.`);
    setTimeout(() => {
      this.nodes.shift();
      this.syncLocalLinks();
      this.render();
      window.app.showToast(`Deleted HEAD (${val})`, 'info');
    }, 280);
  }

  async deleteTail() {
    const res = await window.cApi.post('/api/csll/delete-tail');
    if (res) {
      if (!res.ok) return this.triggerAlert('CSLL Underflow: list is empty!');
      window.soundEngine.pop();
      const el = document.getElementById(`csll-node-${this.nodes.length - 1}`);
      if (el) el.classList.add('anim-dissolve');
      window.app.setNarration(`C BACKEND CSLL DELETE TAIL: Freed <strong>${res.value}</strong> and relinked new TAIL to HEAD.`);
      setTimeout(() => {
        this.applyState(res);
        this.render();
        window.app.showToast(`Deleted TAIL (${res.value})`, 'info');
      }, 280);
      return;
    }
    if (this.nodes.length === 0) return this.triggerAlert('CSLL Underflow: list is empty!');
    window.soundEngine.pop();
    const el = document.getElementById(`csll-node-${this.nodes.length - 1}`);
    if (el) el.classList.add('anim-dissolve');
    const val = this.nodes[this.nodes.length - 1].data;
    window.app.setNarration(`CSLL DELETE TAIL: Removed <strong>${val}</strong> and relinked new TAIL to HEAD.`);
    setTimeout(() => {
      this.nodes.pop();
      this.syncLocalLinks();
      this.render();
      window.app.showToast(`Deleted TAIL (${val})`, 'info');
    }, 280);
  }

  async traverseCircular() {
    if (this.isTraversing) return;
    const res = await window.cApi.get('/api/csll/traverse');
    if (res && Array.isArray(res.nodes)) this.applyState(res);
    if (this.nodes.length === 0) return this.triggerAlert('CSLL is empty!');

    this.isTraversing = true;
    const delay = () => Math.max(250, 720 / window.app.speed);

    for (let i = 0; i < this.nodes.length; i++) {
      this.render(i, -1, false);
      window.soundEngine.click();
      window.app.setNarration(`CIRCULAR TRAVERSAL: Visiting node [${i}] (Value: <strong>${this.nodes[i].data}</strong> @ <code>${this.nodes[i].addr}</code>).`);
      await new Promise((r) => setTimeout(r, delay()));
    }

    // Highlight wrap-around link TAIL -> HEAD
    this.render(0, -1, true);
    window.soundEngine.merge();
    window.app.setNarration(`WRAP-AROUND: <code>tail->next</code> loops seamlessly back to <strong>HEAD (${this.headAddr})</strong>!`);
    await new Promise((r) => setTimeout(r, delay()));

    this.render(-1, -1, false);
    window.soundEngine.success();
    window.app.showToast('Circular traversal completed (1 full cycle)!', 'success');
    this.isTraversing = false;
  }

  async search(value) {
    if (this.isTraversing) return;
    const targetVal = parseInt(value, 10);
    if (isNaN(targetVal)) return window.app.showToast('Enter a valid integer to search', 'error');

    const res = await window.cApi.post('/api/csll/search', { value: targetVal });
    if (res && Array.isArray(res.nodes)) this.applyState(res);
    if (this.nodes.length === 0) return this.triggerAlert('CSLL is empty!');

    this.isTraversing = true;
    const foundIdx = res ? res.index : this.nodes.findIndex((n) => n.data === targetVal);
    const stopIdx = foundIdx >= 0 ? foundIdx : this.nodes.length - 1;

    for (let i = 0; i <= stopIdx; i++) {
      this.render(i);
      window.soundEngine.click();
      await new Promise((r) => setTimeout(r, Math.max(240, 650 / window.app.speed)));
    }

    if (foundIdx >= 0) {
      this.render(-1, foundIdx);
      window.soundEngine.success();
      window.app.showToast(`Found ${targetVal} at index [${foundIdx}] (${this.nodes[foundIdx].addr})`, 'success');
      window.app.setNarration(`FOUND: Value <strong>${targetVal}</strong> at index [${foundIdx}] (<code>${this.nodes[foundIdx].addr}</code>).`);
    } else {
      this.render(-1);
      window.soundEngine.alert();
      window.app.showToast(`Value ${targetVal} not found in CSLL`, 'error');
    }
    this.isTraversing = false;
  }

  async reset() {
    const res = await window.cApi.post('/api/csll/reset');
    if (res && res.ok) this.applyState(res);
    else this.seedLocal();
    window.soundEngine.push();
    this.render();
    window.app.setNarration('CSLL reset to default circular chain [10 → 20 → 30 ↺].');
  }

  triggerAlert(msg) {
    window.soundEngine.alert();
    const track = document.getElementById('csll-nodes-track');
    if (track) {
      track.classList.remove('shake');
      void track.offsetWidth;
      track.classList.add('shake');
      setTimeout(() => track.classList.remove('shake'), 450);
    }
    window.app.showToast(msg, 'error');
  }
}

window.csllVisualizer = new CSLLVisualizer();
