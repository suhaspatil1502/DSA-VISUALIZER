/**
 * Module 7: Graph Traversal Visualizer (BFS & DFS)
 * Powered by Native C Backend (/api/graph/*) with client fallback
 */

class GraphTraversalVisualizer {
  constructor() {
    this.vertexCount = 7;
    this.labels = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
    this.edges = [[0,1],[0,2],[1,3],[1,4],[2,5],[2,6],[3,4],[4,5]];
    this.algorithm = 'BFS';
    this.startVertex = 0;
    this.steps = [];
    this.currentStepIdx = -1;
    this.isPlaying = false;
    this.playTimer = null;

    // Aesthetically spaced SVG coordinates for 7-node and 6-node presets
    this.coords7 = [
      { x: 340, y: 42 },  // A (0)
      { x: 185, y: 125 }, // B (1)
      { x: 495, y: 125 }, // C (2)
      { x: 105, y: 235 }, // D (3)
      { x: 265, y: 235 }, // E (4)
      { x: 420, y: 235 }, // F (5)
      { x: 575, y: 235 }  // G (6)
    ];
    this.coords6 = [
      { x: 170, y: 65 },  // A (0)
      { x: 340, y: 50 },  // B (1)
      { x: 245, y: 165 }, // C (2)
      { x: 495, y: 80 },  // D (3)
      { x: 400, y: 225 }, // E (4)
      { x: 565, y: 205 }  // F (5)
    ];
  }

  async mount() {
    const res = await window.cApi.get('/api/graph');
    if (res && res.ok) {
      this.vertexCount = res.vertexCount;
      this.labels = res.labels;
      this.edges = res.edges;
    }
    this.populateVertexSelects();
    await this.runTraversal(this.algorithm, false);
  }

  populateVertexSelects() {
    const startSel = document.getElementById('graph-start-select');
    const edgeUSel = document.getElementById('graph-edge-u');
    const edgeVSel = document.getElementById('graph-edge-v');

    [startSel, edgeUSel, edgeVSel].forEach((sel) => {
      if (!sel) return;
      const prev = sel.value;
      sel.innerHTML = '';
      for (let i = 0; i < this.vertexCount; i++) {
        const opt = document.createElement('option');
        opt.value = i;
        opt.style.background = '#131622';
        opt.textContent = `Vertex ${this.labels[i]} (${i})`;
        sel.appendChild(opt);
      }
      if (prev !== '' && Number(prev) < this.vertexCount) sel.value = prev;
    });
    if (edgeVSel && edgeVSel.value === edgeUSel?.value && this.vertexCount > 1) {
      edgeVSel.value = '1';
    }
  }

  getCoords() {
    return this.vertexCount <= 6 ? this.coords6 : this.coords7;
  }

  setAlgorithm(algo) {
    this.algorithm = algo === 'DFS' ? 'DFS' : 'BFS';
    document.querySelectorAll('[data-graph-algo]').forEach((b) => {
      b.classList.toggle('active', b.dataset.graphAlgo === this.algorithm);
    });
    const fLabel = document.getElementById('graph-frontier-label');
    if (fLabel) fLabel.textContent = this.algorithm === 'BFS' ? 'BFS Queue (FIFO Frontier)' : 'DFS Stack (LIFO Frontier)';
    this.runTraversal(this.algorithm, true);
  }

  async runTraversal(algo = this.algorithm, autoPlay = false) {
    this.stopAutoPlay();
    this.algorithm = algo;
    const startSel = document.getElementById('graph-start-select');
    this.startVertex = startSel ? parseInt(startSel.value, 10) || 0 : 0;

    const endpoint = this.algorithm === 'DFS' ? '/api/graph/dfs' : '/api/graph/bfs';
    const res = await window.cApi.post(endpoint, { start: this.startVertex });

    if (res && res.ok && Array.isArray(res.steps)) {
      this.steps = res.steps;
    } else {
      this.steps = this.buildLocalSteps(this.algorithm, this.startVertex);
    }

    const vStat = document.getElementById('graph-vertex-stat');
    const eStat = document.getElementById('graph-edge-stat');
    if (vStat) vStat.textContent = this.vertexCount;
    if (eStat) eStat.textContent = this.edges.length;

    this.renderStep(0);
    if (autoPlay) this.startAutoPlay();
  }

  buildLocalSteps(algo, start) {
    const adj = Array.from({ length: this.vertexCount }, () => Array(this.vertexCount).fill(0));
    this.edges.forEach(([u, v]) => {
      if (u < this.vertexCount && v < this.vertexCount) {
        adj[u][v] = 1;
        adj[v][u] = 1;
      }
    });

    const steps = [];
    const visited = new Set();
    const order = [];

    if (algo === 'BFS') {
      const q = [start];
      visited.add(start);
      steps.push({
        current: start,
        visited: [...visited],
        frontier: [...q],
        order: [],
        activeEdge: null,
        narration: `BFS initialized at <strong>${this.labels[start]}</strong>. Enqueued.`
      });
      while (q.length > 0) {
        const u = q.shift();
        order.push(u);
        steps.push({
          current: u,
          visited: [...visited],
          frontier: [...q],
          order: [...order],
          activeEdge: null,
          narration: `Dequeued <strong>${this.labels[u]}</strong>. Inspecting neighbors.`
        });
        for (let v = 0; v < this.vertexCount; v++) {
          if (adj[u][v] && !visited.has(v)) {
            visited.add(v);
            q.push(v);
            steps.push({
              current: u,
              visited: [...visited],
              frontier: [...q],
              order: [...order],
              activeEdge: [u, v],
              narration: `Discovered <strong>${this.labels[v]}</strong> via (${this.labels[u]}-${this.labels[v]}).`
            });
          }
        }
      }
    } else {
      const stack = [start];
      steps.push({
        current: start,
        visited: [],
        frontier: [...stack],
        order: [],
        activeEdge: null,
        narration: `DFS initialized at <strong>${this.labels[start]}</strong>. Pushed onto Stack.`
      });
      while (stack.length > 0) {
        const u = stack.pop();
        if (visited.has(u)) continue;
        visited.add(u);
        order.push(u);
        steps.push({
          current: u,
          visited: [...visited],
          frontier: [...stack],
          order: [...order],
          activeEdge: null,
          narration: `Popped and visited <strong>${this.labels[u]}</strong>.`
        });
        for (let v = this.vertexCount - 1; v >= 0; v--) {
          if (adj[u][v] && !visited.has(v)) {
            stack.push(v);
            steps.push({
              current: u,
              visited: [...visited],
              frontier: [...stack],
              order: [...order],
              activeEdge: [u, v],
              narration: `Pushed neighbor <strong>${this.labels[v]}</strong> onto DFS Stack.`
            });
          }
        }
      }
    }

    steps.push({
      current: -1,
      visited: [...visited],
      frontier: [],
      order: [...order],
      activeEdge: null,
      narration: `${algo} traversal complete!`
    });
    return steps;
  }

  renderStep(idx) {
    if (idx < 0 || idx >= this.steps.length) return;
    this.currentStepIdx = idx;
    const step = this.steps[idx];

    const svgEl = document.getElementById('graph-svg-canvas');
    const frontierEl = document.getElementById('graph-frontier-pills');
    const orderEl = document.getElementById('graph-order-pills');
    const coords = this.getCoords();

    if (svgEl) {
      svgEl.innerHTML = '';
      // Draw edges
      this.edges.forEach(([u, v]) => {
        if (!coords[u] || !coords[v]) return;
        const isActive = step.activeEdge &&
          ((step.activeEdge[0] === u && step.activeEdge[1] === v) ||
           (step.activeEdge[0] === v && step.activeEdge[1] === u));
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', coords[u].x);
        line.setAttribute('y1', coords[u].y);
        line.setAttribute('x2', coords[v].x);
        line.setAttribute('y2', coords[v].y);
        line.setAttribute('class', `graph-edge ${isActive ? 'active' : ''}`);
        svgEl.appendChild(line);
      });

      // Draw vertices
      for (let i = 0; i < this.vertexCount; i++) {
        const pt = coords[i];
        if (!pt) continue;
        const isCurrent = step.current === i;
        const isVisited = (step.visited || []).includes(i);
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.setAttribute('class', `graph-node ${isVisited ? 'visited' : ''} ${isCurrent ? 'current' : ''}`);
        g.style.cursor = 'pointer';
        g.addEventListener('click', () => {
          const sel = document.getElementById('graph-start-select');
          if (sel) sel.value = String(i);
          this.runTraversal(this.algorithm, true);
        });

        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', pt.x);
        circle.setAttribute('cy', pt.y);
        circle.setAttribute('r', '23');

        const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('x', pt.x);
        text.setAttribute('y', pt.y);
        text.textContent = this.labels[i];

        g.appendChild(circle);
        g.appendChild(text);
        svgEl.appendChild(g);
      }
    }

    if (frontierEl) {
      frontierEl.innerHTML = '';
      if (!step.frontier || step.frontier.length === 0) {
        frontierEl.innerHTML = '<span style="color:var(--canvas-text-muted); font-size:11px; font-family:var(--font-mono);">EMPTY</span>';
      } else {
        step.frontier.forEach((vIdx) => {
          const span = document.createElement('span');
          span.className = 'mini-pill';
          span.textContent = this.labels[vIdx] || vIdx;
          frontierEl.appendChild(span);
        });
      }
    }

    if (orderEl) {
      orderEl.innerHTML = '';
      if (!step.order || step.order.length === 0) {
        orderEl.innerHTML = '<span style="color:var(--canvas-text-muted); font-size:11px; font-family:var(--font-mono);">Pending...</span>';
      } else {
        step.order.forEach((vIdx) => {
          const span = document.createElement('span');
          span.className = 'mini-pill order-pill';
          span.textContent = this.labels[vIdx] || vIdx;
          orderEl.appendChild(span);
        });
      }
    }

    window.app.setNarration(step.narration);
    if (idx === this.steps.length - 1) window.soundEngine.success();
    else window.soundEngine.click();
  }

  async toggleEdge(add) {
    const u = parseInt(document.getElementById('graph-edge-u')?.value || '0', 10);
    const v = parseInt(document.getElementById('graph-edge-v')?.value || '1', 10);
    if (u === v) {
      window.app.showToast('Choose two distinct vertices (no self-loops)', 'error');
      return;
    }

    const res = await window.cApi.post('/api/graph/edge', { u, v, add: add ? 1 : 0 });
    if (res && res.ok) {
      this.edges = res.edges;
    } else {
      const exists = this.edges.findIndex(([a, b]) => (a === u && b === v) || (a === v && b === u));
      if (add && exists === -1) this.edges.push([Math.min(u, v), Math.max(u, v)]);
      if (!add && exists !== -1) this.edges.splice(exists, 1);
    }
    window.soundEngine.push();
    await this.runTraversal(this.algorithm, false);
  }

  async loadPreset(presetId) {
    const res = await window.cApi.post('/api/graph/preset', { preset: presetId });
    if (res && res.ok) {
      this.vertexCount = res.vertexCount;
      this.labels = res.labels;
      this.edges = res.edges;
    } else if (presetId === 2) {
      this.vertexCount = 6;
      this.labels = ['A', 'B', 'C', 'D', 'E', 'F'];
      this.edges = [[0,1],[0,2],[1,2],[1,3],[2,4],[3,5],[4,5]];
    } else {
      this.vertexCount = 7;
      this.labels = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
      this.edges = [[0,1],[0,2],[1,3],[1,4],[2,5],[2,6],[3,4],[4,5]];
    }
    this.populateVertexSelects();
    window.soundEngine.push();
    await this.runTraversal(this.algorithm, false);
  }

  nextStep() {
    if (this.currentStepIdx < this.steps.length - 1) this.renderStep(this.currentStepIdx + 1);
    else this.stopAutoPlay();
  }

  prevStep() {
    if (this.currentStepIdx > 0) this.renderStep(this.currentStepIdx - 1);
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
    if (this.currentStepIdx >= this.steps.length - 1) this.currentStepIdx = -1;
    this.isPlaying = true;
    const btn = document.getElementById('graph-play-btn');
    if (btn) btn.innerHTML = '⏸';
    const loop = () => {
      if (!this.isPlaying) return;
      if (this.currentStepIdx < this.steps.length - 1) {
        this.nextStep();
        this.playTimer = setTimeout(loop, Math.max(260, 900 / window.app.speed));
      } else {
        this.stopAutoPlay();
      }
    };
    loop();
  }

  stopAutoPlay() {
    this.isPlaying = false;
    clearTimeout(this.playTimer);
    const btn = document.getElementById('graph-play-btn');
    if (btn) btn.innerHTML = '▶';
  }
}

window.graphVisualizer = new GraphTraversalVisualizer();
