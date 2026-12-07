/**
 * Master Application Orchestration
 * Handles module routing, subnav tabs, agency modals, toasts, speed, and audio
 */

class AppController {
  constructor() {
    this.currentModule = 'stack'; // 'stack' | 'queue' | 'linkedlist'
    this.currentSubOption = '1.1'; // '1.1' | '1.2' | '1.3' | '1.4' | '1.5'
    this.speed = 1.0;
    this.activeCodeLang = 'c'; // 'c' | 'cpp' | 'python' | 'javascript'
  }

  async init() {
    this.bindEvents();
    const cOnline = await window.cApi.checkHealth();
    this.switchModule('stack');
    this.switchSubOption('1.1');
    this.setNarration(
      cOnline
        ? 'Connected to <strong>Native C99 Backend Server</strong>. All DSA operations execute in compiled C.'
        : 'Welcome to <strong>DSA Visualizer & Simulator</strong>. Select an operation to begin.'
    );
  }

  bindEvents() {
    // Navigation module tabs
    document.querySelectorAll('[data-module]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const mod = btn.dataset.module;
        this.switchModule(mod);
      });
    });

    // Subnav tabs (Stack)
    document.querySelectorAll('[data-suboption]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const sub = btn.dataset.suboption;
        this.switchSubOption(sub);
      });
    });

    // Speed Slider
    const speedSlider = document.getElementById('global-speed-slider');
    if (speedSlider) {
      speedSlider.addEventListener('input', (e) => {
        this.speed = parseFloat(e.target.value);
        const speedValEl = document.getElementById('speed-val-display');
        if (speedValEl) speedValEl.textContent = `${this.speed.toFixed(1)}x`;
      });
    }

    // Audio Toggle
    const audioBtn = document.getElementById('audio-toggle-btn');
    if (audioBtn) {
      audioBtn.addEventListener('click', () => {
        const enabled = window.soundEngine.toggle();
        audioBtn.classList.toggle('active', enabled);
        audioBtn.title = enabled ? 'Sound FX Enabled' : 'Sound FX Muted';
        this.showToast(enabled ? 'Sound Effects Enabled 🔊' : 'Sound Effects Muted 🔇', 'info');
      });
    }

    // Code Modal Toggle
    const codeBtn = document.getElementById('code-modal-btn');
    const modalOverlay = document.getElementById('code-modal');
    const modalClose = document.getElementById('modal-close-btn');

    if (codeBtn && modalOverlay) {
      codeBtn.addEventListener('click', () => {
        window.soundEngine.click();
        this.openCodeModal();
      });
    }

    if (modalClose && modalOverlay) {
      modalClose.addEventListener('click', () => {
        modalOverlay.classList.remove('open');
      });
      modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) modalOverlay.classList.remove('open');
      });
    }

    // Publish Modal Toggle
    const publishBtn = document.getElementById('publish-modal-btn');
    const publishModal = document.getElementById('publish-modal');
    const publishClose = document.getElementById('publish-modal-close');

    if (publishBtn && publishModal) {
      publishBtn.addEventListener('click', () => {
        window.soundEngine.click();
        publishModal.classList.add('open');
      });
    }

    if (publishClose && publishModal) {
      publishClose.addEventListener('click', () => {
        publishModal.classList.remove('open');
      });
      publishModal.addEventListener('click', (e) => {
        if (e.target === publishModal) publishModal.classList.remove('open');
      });
    }

    // Code Language Tabs
    document.querySelectorAll('[data-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-lang]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.activeCodeLang = btn.dataset.lang;
        this.renderCodeContent();
      });
    });
  }

  switchModule(moduleKey) {
    this.currentModule = moduleKey;

    // Highlight active syllabus pill
    document.querySelectorAll('.syllabus-pill[data-module]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.module === moduleKey);
    });

    // Highlight top category tab
    const catMap = {
      stack: 'linear', toh: 'linear', queue: 'linear',
      linkedlist: 'linked', sparse: 'linked', csll: 'linked',
      traversal: 'traversal',
      bt: 'trees', bst: 'trees', avl: 'trees'
    };
    const activeCat = catMap[moduleKey] || 'linear';
    document.querySelectorAll('.nav-tab-btn[data-category]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.category === activeCat);
    });

    // Show/hide all module sections
    const sections = {
      stack: 'module-stack-section',
      toh: 'module-stack-section',
      queue: 'module-queue-section',
      linkedlist: 'module-ll-section',
      sparse: 'module-sparse-section',
      csll: 'module-csll-section',
      traversal: 'module-traversal-section',
      bt: 'module-bt-section',
      bst: 'module-bst-section',
      avl: 'module-avl-section'
    };

    const activeSectionId = sections[moduleKey] || 'module-stack-section';
    Object.values(sections).forEach((secId) => {
      const el = document.getElementById(secId);
      if (el) el.style.display = secId === activeSectionId ? 'block' : 'none';
    });

    const subnavWrapper = document.getElementById('stack-subnav-wrapper');
    if (subnavWrapper) {
      subnavWrapper.style.display = (moduleKey === 'stack' || moduleKey === 'toh') ? 'flex' : 'none';
    }

    window.soundEngine.click();

    // Mount visualizer
    if (moduleKey === 'stack') {
      this.switchSubOption(this.currentSubOption === '1.5' ? '1.1' : this.currentSubOption);
    } else if (moduleKey === 'toh') {
      this.switchSubOption('1.5');
    } else if (moduleKey === 'queue') {
      window.queueVisualizer.mount();
      this.setNarration('Module 03: <strong>The Queue (FIFO)</strong>. Elements enqueue from rear and dequeue from front.');
    } else if (moduleKey === 'linkedlist') {
      window.linkedListVisualizer.mount();
      this.setNarration('Module 04: <strong>Singly Linked List (SLL)</strong>. Nodes connect through unidirectional dynamic C pointers.');
    } else if (moduleKey === 'sparse') {
      window.sparseVisualizer.mount();
      this.setNarration('Module 05: <strong>Sparse Matrix</strong>. Compresses zero-heavy matrices into 3-Tuple Triplet form with Fast Transpose.');
    } else if (moduleKey === 'csll') {
      window.csllVisualizer.mount();
      this.setNarration('Module 06: <strong>Circular Singly Linked List (CSLL)</strong>. Tail node points directly back to HEAD.');
    } else if (moduleKey === 'traversal') {
      window.graphVisualizer.mount();
      this.setNarration('Module 07: <strong>Graph Traversal (BFS &amp; DFS)</strong>. Step through Queue-driven BFS and Stack-driven DFS.');
    } else if (moduleKey === 'bt') {
      window.btVisualizer.mount();
      this.setNarration('Module 08: <strong>Binary Tree (BT)</strong>. Level-order insertion and Inorder / Preorder / Postorder / Level-Order traversals.');
    } else if (moduleKey === 'bst') {
      window.bstVisualizer.mount();
      this.setNarration('Module 09: <strong>Binary Search Tree (BST)</strong>. Ordered binary tree with O(h) search, min/max, and 3-case delete.');
    } else if (moduleKey === 'avl') {
      window.avlVisualizer.mount();
      this.setNarration('Module 10: <strong>AVL Self-Balancing Tree</strong>. Automatic LL, RR, LR, RL rotations preserve |BF| &lt;= 1.');
    }
  }

  switchSubOption(subKey) {
    this.currentSubOption = subKey;

    // Update subnav active buttons
    document.querySelectorAll('[data-suboption]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.suboption === subKey);
    });

    // Hide all sub-views
    ['1.1', '1.2', '1.3', '1.4', '1.5'].forEach((k) => {
      const el = document.getElementById(`subview-${k.replace('.', '-')}`);
      if (el) el.style.display = k === subKey ? 'grid' : 'none';
    });

    window.soundEngine.click();

    // Mount specific sub-visualizer
    if (subKey === '1.1') {
      window.stackCore.mount();
    } else if (subKey === '1.2') {
      window.infixPostfix.mount();
    } else if (subKey === '1.3') {
      window.postfixEval.mount();
    } else if (subKey === '1.4') {
      window.gcdVisualizer.mount();
    } else if (subKey === '1.5') {
      window.towerOfHanoi.mount();
    }
  }

  setNarration(htmlText) {
    const narrationEls = document.querySelectorAll('.narration-content');
    narrationEls.forEach((el) => {
      el.innerHTML = htmlText;
    });
  }

  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `agency-toast ${type}`;
    toast.innerHTML = `
      <div class="toast-dot"></div>
      <span>${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(15px)';
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }

  openCodeModal() {
    const modal = document.getElementById('code-modal');
    if (!modal) return;
    this.renderCodeContent();
    modal.classList.add('open');
  }

  getCodeKey() {
    if (this.currentModule === 'toh') return 'tower_of_hanoi';
    if (this.currentModule === 'queue') return 'queue_core';
    if (this.currentModule === 'linkedlist') return 'linked_list';
    if (this.currentModule === 'sparse') return 'sparse_matrix';
    if (this.currentModule === 'csll') return 'csll';
    if (this.currentModule === 'traversal') return 'graph_traversal';
    if (this.currentModule === 'bt') return 'binary_tree';
    if (this.currentModule === 'bst') return 'bst';
    if (this.currentModule === 'avl') return 'avl_tree';

    // Stack Sub-options
    if (this.currentSubOption === '1.1') return 'stack_core';
    if (this.currentSubOption === '1.2') return 'infix_postfix';
    if (this.currentSubOption === '1.3') return 'postfix_eval';
    if (this.currentSubOption === '1.4') return 'gcd_visualizer';
    if (this.currentSubOption === '1.5') return 'tower_of_hanoi';
    return 'stack_core';
  }

  renderCodeContent() {
    const key = this.getCodeKey();
    const snippetData = CODE_DATABASE[key];
    if (!snippetData) return;

    const titleEl = document.getElementById('modal-code-title');
    const codePre = document.getElementById('modal-code-display');

    if (titleEl) titleEl.textContent = `${snippetData.title} (${this.activeCodeLang.toUpperCase()})`;
    if (codePre) {
      codePre.textContent = snippetData[this.activeCodeLang] || snippetData.c || snippetData.cpp;
    }
  }
}

window.app = new AppController();

document.addEventListener('DOMContentLoaded', () => {
  window.app.init();
});

