/**
 * Module 5: Sparse Matrix Visualizer (Triplet Representation & Fast Transpose)
 * Powered by Native C Backend (/api/sparse/*) with seamless client fallback
 */

class SparseMatrixVisualizer {
  constructor() {
    this.rows = 4;
    this.cols = 5;
    this.grid = [];
    this.triplets = [];
    this.matches = [];
  }

  async mount() {
    const res = await window.cApi.get('/api/sparse');
    if (res && Array.isArray(res.grid)) {
      this.applyState(res);
    } else if (this.grid.length === 0) {
      this.loadPresetLocal(1);
    }
    this.render();
  }

  applyState(res) {
    this.rows = res.rows;
    this.cols = res.cols;
    this.grid = res.grid;
    this.triplets = res.triplets || this.computeTriplets();
    this.matches = res.matches || [];
  }

  computeTriplets() {
    const list = [];
    let idx = 1;
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.grid[r][c] !== 0) {
          list.push({ index: idx++, row: r, col: c, val: this.grid[r][c] });
        }
      }
    }
    return list;
  }

  loadPresetLocal(presetId) {
    if (presetId === 2) {
      this.rows = 5;
      this.cols = 5;
      this.grid = Array.from({ length: 5 }, () => Array(5).fill(0));
      this.grid[0][0] = 15;
      this.grid[1][3] = 22;
      this.grid[2][2] = 9;
      this.grid[3][1] = 45;
      this.grid[4][4] = 18;
      this.grid[0][4] = -7;
    } else {
      this.rows = 4;
      this.cols = 5;
      this.grid = Array.from({ length: 4 }, () => Array(5).fill(0));
      this.grid[0][1] = 12;
      this.grid[0][4] = 8;
      this.grid[1][2] = 25;
      this.grid[2][0] = 7;
      this.grid[3][3] = 41;
    }
    this.triplets = this.computeTriplets();
    this.matches = [];
  }

  render() {
    const gridEl = document.getElementById('sparse-matrix-grid');
    const tbodyEl = document.getElementById('sparse-triplet-tbody');
    const dimStat = document.getElementById('sparse-dim-stat');
    const nzStat = document.getElementById('sparse-nz-stat');
    const saveStat = document.getElementById('sparse-savings-stat');

    if (gridEl) {
      gridEl.style.gridTemplateColumns = `repeat(${this.cols}, 50px)`;
      gridEl.innerHTML = '';

      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const val = this.grid[r][c];
          const isMatched = this.matches.some((m) => m.row === r && m.col === c);
          const cell = document.createElement('div');
          cell.className = `sparse-cell ${val !== 0 ? 'nonzero' : ''} ${isMatched ? 'matched' : ''}`;
          cell.title = `Click to edit cell [${r}][${c}] (current: ${val})`;
          cell.innerHTML = `<span class="cell-coord">${r},${c}</span><span>${val}</span>`;
          cell.addEventListener('click', () => this.onCellClick(r, c, val));
          gridEl.appendChild(cell);
        }
      }
    }

    if (tbodyEl) {
      tbodyEl.innerHTML = `
        <tr class="triplet-header-row">
          <td>[0] HDR</td>
          <td>${this.rows}</td>
          <td>${this.cols}</td>
          <td>${this.triplets.length}</td>
        </tr>
      `;
      this.triplets.forEach((t) => {
        const isMatched = this.matches.some((m) => m.row === t.row && m.col === t.col);
        const tr = document.createElement('tr');
        tr.className = `triplet-row ${isMatched ? 'matched' : ''}`;
        tr.innerHTML = `<td>[${t.index}]</td><td>${t.row}</td><td>${t.col}</td><td><strong>${t.val}</strong></td>`;
        tbodyEl.appendChild(tr);
      });
    }

    const total = this.rows * this.cols;
    const nz = this.triplets.length;
    const tripletSlots = (nz + 1) * 3;
    const savingsPct = total > 0 ? Math.round(((total - tripletSlots) / total) * 100) : 0;

    if (dimStat) dimStat.textContent = `${this.rows} × ${this.cols}`;
    if (nzStat) nzStat.textContent = `${nz} / ${total}`;
    if (saveStat) saveStat.textContent = `${savingsPct}%`;
  }

  onCellClick(r, c, currentVal) {
    const rInput = document.getElementById('sparse-row-input');
    const cInput = document.getElementById('sparse-col-input');
    const vInput = document.getElementById('sparse-val-input');
    if (rInput) rInput.value = r;
    if (cInput) cInput.value = c;
    if (vInput) {
      vInput.value = currentVal === 0 ? Math.floor(Math.random() * 40 + 5) : 0;
      vInput.focus();
    }
    window.soundEngine.click();
    window.app.setNarration(`Selected cell <strong>[${r}][${c}]</strong> (current value: ${currentVal}). Click Set Cell to update.`);
  }

  async setCell(row, col, value) {
    const r = parseInt(row, 10);
    const c = parseInt(col, 10);
    const v = parseInt(value, 10);
    if (isNaN(r) || isNaN(c) || isNaN(v)) {
      window.app.showToast('Enter valid integers for Row, Col, and Value', 'error');
      return;
    }

    const res = await window.cApi.post('/api/sparse/set', { row: r, col: c, value: v });
    if (res) {
      if (!res.ok) {
        window.soundEngine.alert();
        window.app.showToast(res.message || 'Out of bounds!', 'error');
        return;
      }
      this.applyState(res);
      window.soundEngine.push();
      this.render();
      window.app.setNarration(`C BACKEND SPARSE: ${res.message}`);
      return;
    }

    if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) {
      window.soundEngine.alert();
      window.app.showToast(`Indices must be within [0..${this.rows - 1}, 0..${this.cols - 1}]`, 'error');
      return;
    }
    this.grid[r][c] = v;
    this.triplets = this.computeTriplets();
    this.matches = [];
    window.soundEngine.push();
    this.render();
    window.app.setNarration(`SPARSE SET: Updated cell [${r}][${c}] = <strong>${v}</strong>.`);
  }

  async fastTranspose() {
    const res = await window.cApi.post('/api/sparse/transpose');
    if (res && res.ok) {
      this.applyState(res);
      window.soundEngine.merge();
      this.render();
      window.app.showToast(`Fast Transpose complete (${this.rows} × ${this.cols})`, 'success');
      window.app.setNarration(`C BACKEND FAST TRANSPOSE: ${res.message}`);
      return;
    }

    const newGrid = Array.from({ length: this.cols }, () => Array(this.rows).fill(0));
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        newGrid[c][r] = this.grid[r][c];
      }
    }
    const oldR = this.rows;
    this.rows = this.cols;
    this.cols = oldR;
    this.grid = newGrid;
    this.triplets = this.computeTriplets();
    this.matches = [];
    window.soundEngine.merge();
    this.render();
    window.app.showToast(`Fast Transpose complete (${this.rows} × ${this.cols})`, 'success');
    window.app.setNarration(`FAST TRANSPOSE: Swapped dimensions to <strong>${this.rows} × ${this.cols}</strong> using triplet index map.`);
  }

  async search(value) {
    const v = parseInt(value, 10);
    if (isNaN(v)) {
      window.app.showToast('Enter an integer value to search', 'error');
      return;
    }

    const res = await window.cApi.post('/api/sparse/search', { value: v });
    if (res && res.ok) {
      this.applyState(res);
      this.render();
      if (this.matches.length > 0) {
        window.soundEngine.success();
        window.app.showToast(`Found ${v} at ${this.matches.length} triplet position(s)!`, 'success');
      } else {
        window.soundEngine.alert();
        window.app.showToast(`Value ${v} not present in sparse matrix`, 'error');
      }
      window.app.setNarration(`C BACKEND SEARCH: Found ${this.matches.length} match(es) for <strong>${v}</strong>.`);
      return;
    }

    this.matches = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.grid[r][c] === v) this.matches.push({ row: r, col: c, val: v });
      }
    }
    this.render();
    if (this.matches.length > 0) {
      window.soundEngine.success();
      window.app.showToast(`Found ${v} at ${this.matches.length} cell(s)!`, 'success');
    } else {
      window.soundEngine.alert();
      window.app.showToast(`Value ${v} not found`, 'error');
    }
  }

  async loadPreset(id) {
    const res = await window.cApi.post('/api/sparse/preset', { preset: id });
    if (res && res.ok) {
      this.applyState(res);
    } else {
      this.loadPresetLocal(id);
    }
    window.soundEngine.push();
    this.render();
    window.app.setNarration(`Loaded Sparse Matrix Preset #${id} (${this.rows} × ${this.cols}).`);
  }

  async clear() {
    const res = await window.cApi.post('/api/sparse/clear');
    if (res && res.ok) {
      this.applyState(res);
    } else {
      this.grid = Array.from({ length: this.rows }, () => Array(this.cols).fill(0));
      this.triplets = [];
      this.matches = [];
    }
    window.soundEngine.pop();
    this.render();
    window.app.showToast('Sparse Matrix cleared to all zeros', 'info');
    window.app.setNarration('CLEAR: All matrix elements reset to 0. Triplet list empty.');
  }
}

window.sparseVisualizer = new SparseMatrixVisualizer();
