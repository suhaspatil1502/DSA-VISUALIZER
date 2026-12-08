/**
 * Modules 8, 9, 10: Binary Tree (BT), Binary Search Tree (BST), and AVL Self-Balancing Tree
 * Shared responsive SVG Tree Renderer + Native C Backend REST integration + client fallback
 */

function renderBinaryTreeSVG(svgId, root, opts = {}) {
  const svg = document.getElementById(svgId);
  if (!svg) return;
  svg.innerHTML = '';

  if (!root) {
    const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    txt.setAttribute('x', '380');
    txt.setAttribute('y', '180');
    txt.setAttribute('text-anchor', 'middle');
    txt.setAttribute('fill', '#5F6780');
    txt.setAttribute('font-family', 'JetBrains Mono, monospace');
    txt.setAttribute('font-size', '14');
    txt.textContent = 'TREE IS EMPTY (root = NULL)';
    svg.appendChild(txt);
    return;
  }

  const activeSet = new Set(opts.activeVals || []);
  const foundSet = new Set(opts.foundVals || []);
  const rotatedSet = new Set(opts.rotatedVals || []);
  const showBF = Boolean(opts.showBF);

  const positions = [];
  const edges = [];

  function layout(node, x, y, dx, depth) {
    if (!node) return;
    positions.push({ node, x, y });
    const nextY = y + 74;
    const nextDx = Math.max(32, dx * 0.52);
    if (node.left) {
      const lx = x - dx;
      edges.push({ x1: x, y1: y, x2: lx, y2: nextY, childVal: node.left.data, parentVal: node.data });
      layout(node.left, lx, nextY, nextDx, depth + 1);
    }
    if (node.right) {
      const rx = x + dx;
      edges.push({ x1: x, y1: y, x2: rx, y2: nextY, childVal: node.right.data, parentVal: node.data });
      layout(node.right, rx, nextY, nextDx, depth + 1);
    }
  }

  layout(root, 380, 44, 175, 0);

  // Render edges first
  edges.forEach((e) => {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    const isHighlighted = activeSet.has(e.parentVal) && activeSet.has(e.childVal);
    line.setAttribute('x1', e.x1);
    line.setAttribute('y1', e.y1);
    line.setAttribute('x2', e.x2);
    line.setAttribute('y2', e.y2);
    line.setAttribute('class', `tree-edge ${isHighlighted ? 'highlighted' : ''}`);
    svg.appendChild(line);
  });

  // Render nodes
  positions.forEach(({ node, x, y }) => {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    let cls = 'tree-node';
    if (activeSet.has(node.data)) cls += ' active';
    if (foundSet.has(node.data)) cls += ' found';
    if (rotatedSet.has(node.data)) cls += ' rotated';
    g.setAttribute('class', cls);

    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', x);
    circle.setAttribute('cy', y);
    circle.setAttribute('r', '21');

    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    text.setAttribute('x', x);
    text.setAttribute('y', y);
    text.setAttribute('class', 'node-val-text');
    text.textContent = node.data;

    g.appendChild(circle);
    g.appendChild(text);

    if (showBF) {
      const bfVal = typeof node.bf === 'number' ? node.bf : 0;
      const warn = Math.abs(bfVal) > 1;
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', x - 24);
      rect.setAttribute('y', y - 38);
      rect.setAttribute('width', '48');
      rect.setAttribute('height', '14');
      rect.setAttribute('rx', '7');
      rect.setAttribute('class', `tree-bf-bg ${warn ? 'warn' : ''}`);

      const bfText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      bfText.setAttribute('x', x);
      bfText.setAttribute('y', y - 28);
      bfText.setAttribute('class', `tree-bf-pill ${warn ? 'warn' : ''}`);
      bfText.textContent = `BF:${bfVal >= 0 ? '+' : ''}${bfVal}`;

      g.appendChild(rect);
      g.appendChild(bfText);
    }

    svg.appendChild(g);
  });
}

function localCollectTraversal(root, order) {
  const seq = [];
  if (!root) return seq;
  if (order === 'preorder') {
    const walk = (n) => { if (!n) return; seq.push(n.data); walk(n.left); walk(n.right); };
    walk(root);
  } else if (order === 'postorder') {
    const walk = (n) => { if (!n) return; walk(n.left); walk(n.right); seq.push(n.data); };
    walk(root);
  } else if (order === 'levelorder') {
    const q = [root];
    while (q.length) {
      const c = q.shift();
      seq.push(c.data);
      if (c.left) q.push(c.left);
      if (c.right) q.push(c.right);
    }
  } else {
    const walk = (n) => { if (!n) return; walk(n.left); seq.push(n.data); walk(n.right); };
    walk(root);
  }
  return seq;
}

function localTreeStats(node) {
  if (!node) return { count: 0, height: 0, leaves: 0 };
  const l = localTreeStats(node.left);
  const r = localTreeStats(node.right);
  return {
    count: 1 + l.count + r.count,
    height: 1 + Math.max(l.height, r.height),
    leaves: (!node.left && !node.right) ? 1 : (l.leaves + r.leaves)
  };
}

/* =========================================================================
 * MODULE 8: BINARY TREE (BT)
 * ========================================================================= */
class BinaryTreeVisualizer {
  constructor() {
    this.tree = null;
    this.maxNodes = 15;
    this.isAnimating = false;
  }

  async mount() {
    const res = await window.cApi.get('/api/bt');
    if (res && res.ok) {
      this.tree = res.tree;
      this.maxNodes = res.maxNodes || 15;
    } else if (!this.tree) {
      this.seedLocal();
    }
    this.render();
  }

  seedLocal() {
    this.tree = null;
    [10, 20, 30, 40, 50, 60, 70].forEach((v) => this.insertLocal(v));
  }

  insertLocal(val) {
    const stats = localTreeStats(this.tree);
    if (stats.count >= this.maxNodes) return false;
    const node = { data: val, left: null, right: null };
    if (!this.tree) { this.tree = node; return true; }
    const q = [this.tree];
    while (q.length) {
      const c = q.shift();
      if (!c.left) { c.left = node; return true; }
      q.push(c.left);
      if (!c.right) { c.right = node; return true; }
      q.push(c.right);
    }
    return false;
  }

  render(opts = {}) {
    renderBinaryTreeSVG('bt-svg-canvas', this.tree, opts);
    const stats = localTreeStats(this.tree);
    const cEl = document.getElementById('bt-count-stat');
    const hEl = document.getElementById('bt-height-stat');
    const lEl = document.getElementById('bt-leaf-stat');
    if (cEl) cEl.textContent = `${stats.count} / ${this.maxNodes}`;
    if (hEl) hEl.textContent = stats.height;
    if (lEl) lEl.textContent = stats.leaves;
  }

  async insert(value) {
    const val = (value !== undefined && String(value).trim() !== '') ? parseInt(value, 10) : Math.floor(Math.random() * 90 + 10);
    if (isNaN(val)) return window.app.showToast('Enter a valid integer', 'error');

    const res = await window.cApi.post('/api/bt/insert', { value: val });
    if (res) {
      if (!res.ok) return this.triggerAlert(res.message || 'Tree capacity reached');
      this.tree = res.tree;
      window.soundEngine.push();
      this.render({ activeVals: [val] });
      window.app.setNarration(`C BACKEND BT INSERT: ${res.message}`);
      return;
    }

    if (!this.insertLocal(val)) return this.triggerAlert(`Max capacity (${this.maxNodes}) reached!`);
    window.soundEngine.push();
    this.render({ activeVals: [val] });
    window.app.setNarration(`BT INSERT: Inserted <strong>${val}</strong> at next level-order slot.`);
  }

  async deleteNode(value) {
    const val = parseInt(value, 10);
    if (isNaN(val)) return window.app.showToast('Enter an integer value to delete', 'error');

    const res = await window.cApi.post('/api/bt/delete', { value: val });
    if (res) {
      if (!res.ok) return this.triggerAlert(res.message || 'Not found');
      this.tree = res.tree;
      window.soundEngine.pop();
      this.render();
      window.app.setNarration(`C BACKEND BT DELETE: ${res.message}`);
      return;
    }
    if (!this.tree) return this.triggerAlert('Binary Tree is empty.');
    if (!this.tree.left && !this.tree.right) {
      if (this.tree.data === val) {
        this.tree = null;
        window.soundEngine.pop();
        this.render();
        window.app.setNarration(`BT DELETE: Deleted root node <strong>${val}</strong>. Tree is now empty.`);
        return;
      }
      return this.triggerAlert(`Value ${val} not found in Binary Tree.`);
    }

    const q = [{ node: this.tree, parent: null }];
    let target = null;
    let deepest = null;
    let deepestParent = null;

    while (q.length > 0) {
      const item = q.shift();
      deepest = item.node;
      deepestParent = item.parent;
      if (item.node.data === val && !target) {
        target = item.node;
      }
      if (item.node.left) q.push({ node: item.node.left, parent: item.node });
      if (item.node.right) q.push({ node: item.node.right, parent: item.node });
    }

    if (!target) return this.triggerAlert(`Value ${val} not found in Binary Tree.`);

    target.data = deepest.data;
    if (deepestParent) {
      if (deepestParent.right === deepest) deepestParent.right = null;
      else if (deepestParent.left === deepest) deepestParent.left = null;
    }
    window.soundEngine.pop();
    this.render();
    window.app.setNarration(`BT DELETE: Replaced <strong>${val}</strong> with deepest rightmost node <strong>${target.data}</strong>.`);
  }

  async traverse(order = 'inorder') {
    if (this.isAnimating) return;
    const res = await window.cApi.post('/api/bt/traverse', { order });
    const seq = (res && res.sequence) ? res.sequence : localCollectTraversal(this.tree, order);
    if (seq.length === 0) return this.triggerAlert('Binary Tree is empty!');

    this.isAnimating = true;
    const strip = document.getElementById('bt-output-strip');
    if (strip) strip.innerHTML = `<span class="narration-badge">${order.toUpperCase()}</span>`;

    for (let i = 0; i < seq.length; i++) {
      this.render({ activeVals: [seq[i]] });
      window.soundEngine.click();
      if (strip) {
        const pill = document.createElement('span');
        pill.className = 'mini-pill order-pill';
        pill.textContent = seq[i];
        strip.appendChild(pill);
      }
      window.app.setNarration(`BT ${order.toUpperCase()} [${i + 1}/${seq.length}]: Visiting node <strong>${seq[i]}</strong>.`);
      await new Promise((r) => setTimeout(r, Math.max(240, 680 / window.app.speed)));
    }
    this.render();
    window.soundEngine.success();
    this.isAnimating = false;
  }

  async reset() {
    const res = await window.cApi.post('/api/bt/reset');
    if (res && res.ok) this.tree = res.tree;
    else this.seedLocal();
    window.soundEngine.push();
    this.render();
    window.app.setNarration('Binary Tree reset to default 7-node complete structure.');
  }

  async clear() {
    const res = await window.cApi.post('/api/bt/clear');
    this.tree = (res && res.ok) ? res.tree : null;
    window.soundEngine.pop();
    this.render();
    window.app.setNarration('Binary Tree cleared.');
  }

  triggerAlert(msg) {
    window.soundEngine.alert();
    window.app.showToast(msg, 'error');
  }
}

/* =========================================================================
 * MODULE 9: BINARY SEARCH TREE (BST)
 * ========================================================================= */
class BSTVisualizer {
  constructor() {
    this.tree = null;
    this.maxNodes = 15;
    this.isAnimating = false;
  }

  async mount() {
    const res = await window.cApi.get('/api/bst');
    if (res && res.ok) {
      this.tree = res.tree;
      this.maxNodes = res.maxNodes || 15;
    } else if (!this.tree) {
      this.seedLocal();
    }
    this.render();
  }

  seedLocal() {
    this.tree = null;
    [50, 30, 70, 20, 40, 60, 80].forEach((v) => this.insertLocal(v));
  }

  insertLocal(val) {
    const path = [];
    const ins = (node) => {
      if (!node) return { data: val, left: null, right: null };
      path.push(node.data);
      if (val < node.data) node.left = ins(node.left);
      else if (val > node.data) node.right = ins(node.right);
      return node;
    };
    this.tree = ins(this.tree);
    return path;
  }

  render(opts = {}) {
    renderBinaryTreeSVG('bst-svg-canvas', this.tree, opts);
    const stats = localTreeStats(this.tree);
    const cEl = document.getElementById('bst-count-stat');
    const hEl = document.getElementById('bst-height-stat');
    if (cEl) cEl.textContent = `${stats.count} / ${this.maxNodes}`;
    if (hEl) hEl.textContent = stats.height;
  }

  async insert(value) {
    if (this.isAnimating) return;
    const val = (value !== undefined && String(value).trim() !== '') ? parseInt(value, 10) : Math.floor(Math.random() * 90 + 10);
    if (isNaN(val)) return window.app.showToast('Enter a valid integer', 'error');

    const res = await window.cApi.post('/api/bst/insert', { value: val });
    if (res) {
      if (!res.ok) return this.triggerAlert(res.message || 'BST insert failed');
      const path = res.path || [];
      this.isAnimating = true;
      for (let i = 0; i < path.length; i++) {
        this.render({ activeVals: path.slice(0, i + 1) });
        window.soundEngine.click();
        await new Promise((r) => setTimeout(r, Math.max(180, 420 / window.app.speed)));
      }
      this.tree = res.tree;
      window.soundEngine.push();
      this.render({ foundVals: [val] });
      window.app.setNarration(`C BACKEND BST INSERT: ${res.message}`);
      this.isAnimating = false;
      return;
    }

    if (localTreeStats(this.tree).count >= this.maxNodes) return this.triggerAlert('Max BST capacity reached!');
    let duplicate = false;
    const checkDup = (n) => {
      if (!n) return;
      if (n.data === val) duplicate = true;
      else if (val < n.data) checkDup(n.left);
      else checkDup(n.right);
    };
    checkDup(this.tree);
    if (duplicate) return this.triggerAlert(`Value ${val} already exists in BST (duplicates disallowed).`);

    const prevTree = JSON.parse(JSON.stringify(this.tree));
    const path = this.insertLocal(val);
    this.isAnimating = true;
    const newTree = this.tree;
    this.tree = prevTree;
    for (let i = 0; i < path.length; i++) {
      this.render({ activeVals: path.slice(0, i + 1) });
      window.soundEngine.click();
      await new Promise((r) => setTimeout(r, Math.max(180, 420 / window.app.speed)));
    }
    this.tree = newTree;
    window.soundEngine.push();
    this.render({ foundVals: [val] });
    window.app.setNarration(`BST INSERT: Inserted <strong>${val}</strong> along path [${path.concat(val).join(' → ')}].`);
    this.isAnimating = false;
  }

  async search(value) {
    if (this.isAnimating) return;
    const val = parseInt(value, 10);
    if (isNaN(val)) return window.app.showToast('Enter an integer to search', 'error');

    const res = await window.cApi.post('/api/bst/search', { value: val });
    const path = (res && res.path) ? res.path : [];
    let found = res ? res.found : false;

    if (!res) {
      let c = this.tree;
      while (c) {
        path.push(c.data);
        if (val === c.data) { found = true; break; }
        c = val < c.data ? c.left : c.right;
      }
    }

    this.isAnimating = true;
    for (let i = 0; i < path.length; i++) {
      this.render({ activeVals: [path[i]] });
      window.soundEngine.click();
      window.app.setNarration(`BST SEARCH: Comparing target <strong>${val}</strong> with node <strong>${path[i]}</strong>...`);
      await new Promise((r) => setTimeout(r, Math.max(240, 560 / window.app.speed)));
    }

    if (found) {
      this.render({ foundVals: [val] });
      window.soundEngine.success();
      window.app.showToast(`Found ${val} in ${path.length} comparison(s)!`, 'success');
      window.app.setNarration(`BST FOUND: Located <strong>${val}</strong> along path [${path.join(' → ')}].`);
    } else {
      this.render();
      window.soundEngine.alert();
      window.app.showToast(`Value ${val} not found in BST`, 'error');
      window.app.setNarration(`BST NOT FOUND: Search terminated after [${path.join(' → ')}].`);
    }
    this.isAnimating = false;
  }

  async deleteNode(value) {
    const val = parseInt(value, 10);
    if (isNaN(val)) return window.app.showToast('Enter an integer to delete', 'error');

    const res = await window.cApi.post('/api/bst/delete', { value: val });
    if (res) {
      if (!res.ok) return this.triggerAlert(res.message || 'Value not found');
      this.tree = res.tree;
      window.soundEngine.pop();
      this.render();
      window.app.showToast(`Deleted ${val} from BST`, 'info');
      window.app.setNarration(`C BACKEND BST DELETE: ${res.message}`);
      return;
    }
    if (!this.tree) return this.triggerAlert('BST is empty.');
    let deleted = false;
    let caseType = 0;
    const delRec = (node, key) => {
      if (!node) return null;
      if (key < node.data) {
        node.left = delRec(node.left, key);
      } else if (key > node.data) {
        node.right = delRec(node.right, key);
      } else {
        deleted = true;
        if (!node.left && !node.right) {
          caseType = 1;
          return null;
        }
        if (!node.left || !node.right) {
          caseType = 2;
          return node.left ? node.left : node.right;
        }
        caseType = 3;
        let succ = node.right;
        while (succ.left) succ = succ.left;
        node.data = succ.data;
        let dummyDel = false;
        const delSucc = (r, k) => {
          if (!r) return null;
          if (k < r.data) r.left = delSucc(r.left, k);
          else if (k > r.data) r.right = delSucc(r.right, k);
          else {
            dummyDel = true;
            return r.right;
          }
          return r;
        };
        node.right = delSucc(node.right, succ.data);
        void dummyDel;
      }
      return node;
    };

    this.tree = delRec(this.tree, val);
    if (!deleted) return this.triggerAlert(`Value ${val} not found in BST.`);
    window.soundEngine.pop();
    this.render();
    const caseMsg = caseType === 1
      ? `Deleted leaf node <strong>${val}</strong> (Case 1: 0 children).`
      : caseType === 2
        ? `Deleted node <strong>${val}</strong> and promoted child (Case 2: 1 child).`
        : `Deleted node <strong>${val}</strong> via Inorder Successor replacement (Case 3: 2 children).`;
    window.app.showToast(`Deleted ${val} from BST`, 'info');
    window.app.setNarration(`BST DELETE: ${caseMsg}`);
  }

  async findMinMax() {
    const res = await window.cApi.get('/api/bst/minmax');
    if (res && res.ok) {
      this.render({ foundVals: [res.min, res.max] });
      window.soundEngine.success();
      window.app.showToast(`BST Min: ${res.min} | Max: ${res.max}`, 'info');
      window.app.setNarration(`C BACKEND MIN/MAX: Leftmost Min = <strong>${res.min}</strong>, Rightmost Max = <strong>${res.max}</strong>.`);
      return;
    }
    if (!this.tree) return this.triggerAlert('BST is empty');
    let l = this.tree; while (l.left) l = l.left;
    let r = this.tree; while (r.right) r = r.right;
    this.render({ foundVals: [l.data, r.data] });
    window.app.showToast(`BST Min: ${l.data} | Max: ${r.data}`, 'info');
  }

  async traverse(order = 'inorder') {
    if (this.isAnimating) return;
    const res = await window.cApi.post('/api/bst/traverse', { order });
    const seq = (res && res.sequence) ? res.sequence : localCollectTraversal(this.tree, order);
    if (seq.length === 0) return this.triggerAlert('BST is empty!');

    this.isAnimating = true;
    const strip = document.getElementById('bst-output-strip');
    if (strip) strip.innerHTML = `<span class="narration-badge">${order.toUpperCase()}</span>`;

    for (let i = 0; i < seq.length; i++) {
      this.render({ activeVals: [seq[i]] });
      window.soundEngine.click();
      if (strip) {
        const pill = document.createElement('span');
        pill.className = 'mini-pill order-pill';
        pill.textContent = seq[i];
        strip.appendChild(pill);
      }
      window.app.setNarration(`BST ${order.toUpperCase()} [${i + 1}/${seq.length}]: Visiting <strong>${seq[i]}</strong>${order === 'inorder' ? ' (sorted order!)' : ''}.`);
      await new Promise((r) => setTimeout(r, Math.max(240, 650 / window.app.speed)));
    }
    this.render();
    window.soundEngine.success();
    this.isAnimating = false;
  }

  async reset() {
    const res = await window.cApi.post('/api/bst/reset');
    if (res && res.ok) this.tree = res.tree;
    else this.seedLocal();
    window.soundEngine.push();
    this.render();
    window.app.setNarration('BST reset to balanced sample [50, 30, 70, 20, 40, 60, 80].');
  }

  async clear() {
    const res = await window.cApi.post('/api/bst/clear');
    this.tree = (res && res.ok) ? res.tree : null;
    window.soundEngine.pop();
    this.render();
    window.app.setNarration('BST cleared.');
  }

  triggerAlert(msg) {
    window.soundEngine.alert();
    window.app.showToast(msg, 'error');
  }
}

/* =========================================================================
 * MODULE 10: AVL SELF-BALANCING TREE
 * ========================================================================= */
class AVLVisualizer {
  constructor() {
    this.tree = null;
    this.maxNodes = 15;
    this.isAnimating = false;
    this.lastRotation = 'NONE';
  }

  async mount() {
    const res = await window.cApi.get('/api/avl');
    if (res && res.ok) {
      this.tree = res.tree;
      this.maxNodes = res.maxNodes || 15;
      this.lastRotation = res.rotation || 'NONE';
    } else if (!this.tree) {
      this.seedLocal();
    }
    this.render();
  }

  heightLocal(n) { return n ? n.height : 0; }
  updateLocal(n) {
    if (!n) return;
    const lh = this.heightLocal(n.left);
    const rh = this.heightLocal(n.right);
    n.height = 1 + Math.max(lh, rh);
    n.bf = lh - rh;
  }
  rotRightLocal(y) {
    const x = y.left; const t2 = x.right;
    x.right = y; y.left = t2;
    this.updateLocal(y); this.updateLocal(x);
    return x;
  }
  rotLeftLocal(x) {
    const y = x.right; const t2 = y.left;
    y.left = x; x.right = t2;
    this.updateLocal(x); this.updateLocal(y);
    return y;
  }
  insertLocal(val) {
    let rot = 'NONE';
    let pivot = 0;
    const ins = (node) => {
      if (!node) return { data: val, height: 1, bf: 0, left: null, right: null };
      if (val < node.data) node.left = ins(node.left);
      else if (val > node.data) node.right = ins(node.right);
      else return node;
      this.updateLocal(node);
      const b = node.bf;
      if (b > 1 && val < node.left.data) { rot = 'LL'; pivot = node.data; return this.rotRightLocal(node); }
      if (b < -1 && val > node.right.data) { rot = 'RR'; pivot = node.data; return this.rotLeftLocal(node); }
      if (b > 1 && val > node.left.data) { rot = 'LR'; pivot = node.data; node.left = this.rotLeftLocal(node.left); return this.rotRightLocal(node); }
      if (b < -1 && val < node.right.data) { rot = 'RL'; pivot = node.data; node.right = this.rotRightLocal(node.right); return this.rotLeftLocal(node); }
      return node;
    };
    this.tree = ins(this.tree);
    return { rot, pivot };
  }

  seedLocal() {
    this.tree = null;
    [30, 20, 40, 10, 25].forEach((v) => this.insertLocal(v));
  }

  render(opts = {}) {
    renderBinaryTreeSVG('avl-svg-canvas', this.tree, { ...opts, showBF: true });
    const stats = localTreeStats(this.tree);
    const cEl = document.getElementById('avl-count-stat');
    const hEl = document.getElementById('avl-height-stat');
    const rEl = document.getElementById('avl-rot-stat');
    if (cEl) cEl.textContent = `${stats.count} / ${this.maxNodes}`;
    if (hEl) hEl.textContent = stats.height;
    if (rEl) rEl.textContent = this.lastRotation;
  }

  async insert(value) {
    const val = (value !== undefined && String(value).trim() !== '') ? parseInt(value, 10) : Math.floor(Math.random() * 90 + 10);
    if (isNaN(val)) return window.app.showToast('Enter a valid integer', 'error');

    const res = await window.cApi.post('/api/avl/insert', { value: val });
    if (res) {
      if (!res.ok) return this.triggerAlert(res.message || 'AVL insert error');
      this.tree = res.tree;
      this.lastRotation = res.rotation || 'NONE';
      const didRotate = this.lastRotation !== 'NONE';
      if (didRotate) {
        window.soundEngine.merge();
        window.app.showToast(`⚖️ ${this.lastRotation} Rotation at pivot ${res.pivot}!`, 'info');
      } else {
        window.soundEngine.push();
      }
      this.render({
        foundVals: [val],
        rotatedVals: didRotate ? [res.pivot] : []
      });
      window.app.setNarration(`C BACKEND AVL: ${res.message}`);
      return;
    }

    if (localTreeStats(this.tree).count >= this.maxNodes) return this.triggerAlert('Max AVL capacity reached!');
    let duplicate = false;
    const checkDup = (n) => {
      if (!n) return;
      if (n.data === val) duplicate = true;
      else if (val < n.data) checkDup(n.left);
      else checkDup(n.right);
    };
    checkDup(this.tree);
    if (duplicate) return this.triggerAlert(`Value ${val} already exists in AVL Tree.`);

    const { rot, pivot } = this.insertLocal(val);
    this.lastRotation = rot;
    if (rot !== 'NONE') {
      window.soundEngine.merge();
      window.app.showToast(`⚖️ ${rot} Rotation at pivot ${pivot}!`, 'info');
      window.app.setNarration(`AVL INSERT: Inserted <strong>${val}</strong> -> Rebalanced via <strong>${rot} Rotation</strong> at pivot <strong>${pivot}</strong>.`);
    } else {
      window.soundEngine.push();
      window.app.setNarration(`AVL INSERT: Inserted <strong>${val}</strong>. Tree remains AVL-balanced (|BF| <= 1).`);
    }
    this.render({ foundVals: [val], rotatedVals: rot !== 'NONE' ? [pivot] : [] });
  }

  async deleteNode(value) {
    const val = parseInt(value, 10);
    if (isNaN(val)) return window.app.showToast('Enter an integer to delete', 'error');

    const res = await window.cApi.post('/api/avl/delete', { value: val });
    if (res) {
      if (!res.ok) return this.triggerAlert(res.message || 'Not found');
      this.tree = res.tree;
      this.lastRotation = res.rotation || 'NONE';
      const didRotate = this.lastRotation !== 'NONE';
      if (didRotate) window.soundEngine.merge();
      else window.soundEngine.pop();
      this.render({ rotatedVals: didRotate ? [res.pivot] : [] });
      window.app.setNarration(`C BACKEND AVL DELETE: ${res.message}`);
      return;
    }
    if (!this.tree) return this.triggerAlert('AVL Tree is empty.');
    let deleted = false;
    let rot = 'NONE';
    let pivot = 0;

    const delRec = (node, key) => {
      if (!node) return null;
      if (key < node.data) {
        node.left = delRec(node.left, key);
      } else if (key > node.data) {
        node.right = delRec(node.right, key);
      } else {
        deleted = true;
        if (!node.left || !node.right) {
          return node.left ? node.left : node.right;
        }
        let succ = node.right;
        while (succ.left) succ = succ.left;
        node.data = succ.data;
        const removeSucc = (r, k) => {
          if (!r) return null;
          if (k < r.data) r.left = removeSucc(r.left, k);
          else if (k > r.data) r.right = removeSucc(r.right, k);
          else return r.right;
          this.updateLocal(r);
          const bal = r.bf;
          if (bal > 1) {
            if ((r.left ? r.left.bf : 0) >= 0) {
              if (rot === 'NONE') { rot = 'LL'; pivot = r.data; }
              return this.rotRightLocal(r);
            }
            if (rot === 'NONE') { rot = 'LR'; pivot = r.data; }
            r.left = this.rotLeftLocal(r.left);
            return this.rotRightLocal(r);
          }
          if (bal < -1) {
            if ((r.right ? r.right.bf : 0) <= 0) {
              if (rot === 'NONE') { rot = 'RR'; pivot = r.data; }
              return this.rotLeftLocal(r);
            }
            if (rot === 'NONE') { rot = 'RL'; pivot = r.data; }
            r.right = this.rotRightLocal(r.right);
            return this.rotLeftLocal(r);
          }
          return r;
        };
        node.right = removeSucc(node.right, succ.data);
      }

      this.updateLocal(node);
      const balance = node.bf;
      if (balance > 1) {
        if ((node.left ? node.left.bf : 0) >= 0) {
          if (rot === 'NONE') { rot = 'LL'; pivot = node.data; }
          return this.rotRightLocal(node);
        }
        if (rot === 'NONE') { rot = 'LR'; pivot = node.data; }
        node.left = this.rotLeftLocal(node.left);
        return this.rotRightLocal(node);
      }
      if (balance < -1) {
        if ((node.right ? node.right.bf : 0) <= 0) {
          if (rot === 'NONE') { rot = 'RR'; pivot = node.data; }
          return this.rotLeftLocal(node);
        }
        if (rot === 'NONE') { rot = 'RL'; pivot = node.data; }
        node.right = this.rotRightLocal(node.right);
        return this.rotLeftLocal(node);
      }
      return node;
    };

    this.tree = delRec(this.tree, val);
    if (!deleted) return this.triggerAlert(`Value ${val} not found in AVL Tree.`);
    this.lastRotation = rot;
    const didRotate = rot !== 'NONE';
    if (didRotate) {
      window.soundEngine.merge();
      window.app.showToast(`⚖️ ${rot} Rotation at pivot ${pivot}!`, 'info');
    } else {
      window.soundEngine.pop();
    }
    this.render({ rotatedVals: didRotate ? [pivot] : [] });
    window.app.setNarration(
      didRotate
        ? `AVL DELETE: Deleted <strong>${val}</strong> -> Rebalanced via <strong>${rot} Rotation</strong> at pivot <strong>${pivot}</strong>.`
        : `AVL DELETE: Deleted <strong>${val}</strong>. Tree remains AVL-balanced.`
    );
  }

  async search(value) {
    if (this.isAnimating) return;
    const val = parseInt(value, 10);
    if (isNaN(val)) return window.app.showToast('Enter an integer to search', 'error');

    const res = await window.cApi.post('/api/avl/search', { value: val });
    const path = (res && res.path) ? res.path : [];
    let found = res ? res.found : false;
    if (!res) {
      let c = this.tree;
      while (c) {
        path.push(c.data);
        if (val === c.data) { found = true; break; }
        c = val < c.data ? c.left : c.right;
      }
    }
    this.isAnimating = true;
    for (let i = 0; i < path.length; i++) {
      this.render({ activeVals: [path[i]] });
      window.soundEngine.click();
      await new Promise((r) => setTimeout(r, Math.max(220, 520 / window.app.speed)));
    }
    if (found) {
      this.render({ foundVals: [val] });
      window.soundEngine.success();
      window.app.showToast(`Found ${val} in O(log n) (${path.length} steps)`, 'success');
    } else {
      this.render();
      window.soundEngine.alert();
      window.app.showToast(`Value ${val} not found`, 'error');
    }
    this.isAnimating = false;
  }

  async traverse(order = 'inorder') {
    if (this.isAnimating) return;
    const res = await window.cApi.post('/api/avl/traverse', { order });
    const seq = (res && res.sequence) ? res.sequence : localCollectTraversal(this.tree, order);
    if (seq.length === 0) return this.triggerAlert('AVL Tree is empty!');

    this.isAnimating = true;
    const strip = document.getElementById('avl-output-strip');
    if (strip) strip.innerHTML = `<span class="narration-badge">${order.toUpperCase()}</span>`;

    for (let i = 0; i < seq.length; i++) {
      this.render({ activeVals: [seq[i]] });
      window.soundEngine.click();
      if (strip) {
        const pill = document.createElement('span');
        pill.className = 'mini-pill order-pill';
        pill.textContent = seq[i];
        strip.appendChild(pill);
      }
      await new Promise((r) => setTimeout(r, Math.max(240, 620 / window.app.speed)));
    }
    this.render();
    window.soundEngine.success();
    this.isAnimating = false;
  }

  async loadRotationDemo(values, label) {
    if (this.isAnimating) return;
    await this.clear();
    this.isAnimating = true;
    for (let i = 0; i < values.length; i++) {
      this.isAnimating = false;
      await this.insert(values[i]);
      this.isAnimating = true;
      await new Promise((r) => setTimeout(r, Math.max(350, 750 / window.app.speed)));
    }
    this.isAnimating = false;
    window.app.setNarration(`AVL DEMO (${label}): Inserted [${values.join(', ')}] and verified self-balancing!`);
  }

  async reset() {
    const res = await window.cApi.post('/api/avl/reset');
    if (res && res.ok) this.tree = res.tree;
    else this.seedLocal();
    this.lastRotation = 'NONE';
    window.soundEngine.push();
    this.render();
    window.app.setNarration('AVL Tree reset to default balanced state.');
  }

  async clear() {
    const res = await window.cApi.post('/api/avl/clear');
    this.tree = (res && res.ok) ? res.tree : null;
    this.lastRotation = 'NONE';
    window.soundEngine.pop();
    this.render();
    window.app.setNarration('AVL Tree cleared.');
  }

  triggerAlert(msg) {
    window.soundEngine.alert();
    window.app.showToast(msg, 'error');
  }
}

window.btVisualizer = new BinaryTreeVisualizer();
window.bstVisualizer = new BSTVisualizer();
window.avlVisualizer = new AVLVisualizer();
