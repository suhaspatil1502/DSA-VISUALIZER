/**
 * Sub-Option 1.5: Tower of Hanoi
 * Features 3 minimalist pegs, gradient violet-to-purple rounded disks,
 * auto-solver, step playback, and mathematical stats.
 */

class TowerOfHanoiVisualizer {
  constructor() {
    this.numDisks = 3;
    this.pegs = { A: [], B: [], C: [] };
    this.moveHistory = [];
    this.currentMoveIdx = -1;
    this.isPlaying = false;
    this.playTimer = null;

    // DOM Elements
    this.pegA = null;
    this.pegB = null;
    this.pegC = null;
    this.moveCountEl = null;
    this.minMovesEl = null;
  }

  mount() {
    this.pegA = document.getElementById('hanoi-peg-A');
    this.pegB = document.getElementById('hanoi-peg-B');
    this.pegC = document.getElementById('hanoi-peg-C');
    this.moveCountEl = document.getElementById('hanoi-move-count');
    this.minMovesEl = document.getElementById('hanoi-min-moves');

    const selectEl = document.getElementById('hanoi-disk-count');
    if (selectEl) {
      selectEl.value = this.numDisks;
    }

    this.initPuzzle(this.numDisks);
  }

  setDiskCount(count) {
    this.numDisks = Math.min(6, Math.max(3, parseInt(count, 10) || 3));
    this.stopAutoPlay();
    this.initPuzzle(this.numDisks);
    window.app.showToast(`Tower of Hanoi set to ${this.numDisks} disks`, 'info');
  }

  initPuzzle(n) {
    this.pegs = {
      A: [],
      B: [],
      C: []
    };
    // Disks on Peg A from largest (n) at bottom to smallest (1) at top
    for (let i = n; i >= 1; i--) {
      this.pegs.A.push(i);
    }

    this.moveHistory = [];
    this.generateSolution(n, 'A', 'C', 'B');
    this.currentMoveIdx = -1;

    const minMoves = Math.pow(2, n) - 1;
    if (this.minMovesEl) this.minMovesEl.textContent = minMoves;
    if (this.moveCountEl) this.moveCountEl.textContent = '0';

    this.render();
    window.app.setNarration(`Tower of Hanoi initialized with <strong>${n} disks</strong>. Optimal solution requires <strong>${minMoves} moves</strong>.`);
  }

  generateSolution(n, from, to, aux) {
    if (n === 1) {
      this.moveHistory.push({ disk: 1, from, to });
      return;
    }
    this.generateSolution(n - 1, from, aux, to);
    this.moveHistory.push({ disk: n, from, to });
    this.generateSolution(n - 1, aux, to, from);
  }

  render() {
    ['A', 'B', 'C'].forEach((pegKey) => {
      const pegEl = document.getElementById(`hanoi-peg-${pegKey}`);
      if (!pegEl) return;
      pegEl.innerHTML = `<span class="peg-title-badge">PEG ${pegKey}</span>`;

      // Render disks from bottom to top
      this.pegs[pegKey].forEach((diskSize) => {
        const diskEl = document.createElement('div');
        diskEl.className = 'hanoi-disk';
        diskEl.dataset.size = diskSize;
        diskEl.textContent = diskSize;
        pegEl.appendChild(diskEl);
      });
    });

    const currentMoves = this.currentMoveIdx + 1;
    if (this.moveCountEl) this.moveCountEl.textContent = currentMoves;
  }

  executeMove(forward = true) {
    if (forward) {
      if (this.currentMoveIdx >= this.moveHistory.length - 1) return false;
      this.currentMoveIdx++;
      const move = this.moveHistory[this.currentMoveIdx];

      // Remove from source peg, add to target peg
      const disk = this.pegs[move.from].pop();
      this.pegs[move.to].push(disk);

      window.soundEngine.push();
      this.render();
      window.app.setNarration(`Step [${this.currentMoveIdx + 1}/${this.moveHistory.length}]: Moved disk <strong>${disk}</strong> from Peg ${move.from} → Peg ${move.to}.`);

      if (this.currentMoveIdx === this.moveHistory.length - 1) {
        window.soundEngine.success();
        window.app.showToast('🎉 Tower of Hanoi Solved!', 'success');
        this.stopAutoPlay();
      }
      return true;
    } else {
      if (this.currentMoveIdx < 0) return false;
      const move = this.moveHistory[this.currentMoveIdx];

      // Undo move: move back from target to source
      const disk = this.pegs[move.to].pop();
      this.pegs[move.from].push(disk);

      this.currentMoveIdx--;
      window.soundEngine.pop();
      this.render();
      window.app.setNarration(`Undid move: Returned disk <strong>${disk}</strong> from Peg ${move.to} → Peg ${move.from}.`);
      return true;
    }
  }

  nextStep() {
    this.executeMove(true);
  }

  prevStep() {
    this.executeMove(false);
  }

  reset() {
    this.stopAutoPlay();
    this.initPuzzle(this.numDisks);
  }

  toggleAutoPlay() {
    if (this.isPlaying) {
      this.stopAutoPlay();
    } else {
      this.startAutoPlay();
    }
  }

  startAutoPlay() {
    if (this.currentMoveIdx >= this.moveHistory.length - 1) {
      this.initPuzzle(this.numDisks);
    }
    this.isPlaying = true;
    const playBtn = document.getElementById('hanoi-play-btn');
    if (playBtn) playBtn.innerHTML = '⏸';

    const loop = () => {
      if (!this.isPlaying) return;
      const moved = this.executeMove(true);
      if (moved && this.isPlaying) {
        const delay = Math.max(250, 900 / window.app.speed);
        this.playTimer = setTimeout(loop, delay);
      } else {
        this.stopAutoPlay();
      }
    };
    loop();
  }

  stopAutoPlay() {
    this.isPlaying = false;
    clearTimeout(this.playTimer);
    const playBtn = document.getElementById('hanoi-play-btn');
    if (playBtn) playBtn.innerHTML = '▶';
  }
}

window.towerOfHanoi = new TowerOfHanoiVisualizer();

