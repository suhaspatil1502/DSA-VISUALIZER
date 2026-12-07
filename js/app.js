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

    // Update nav tab buttons
    document.querySelectorAll('[data-module]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.module === moduleKey);
    });

    // Show/hide sections
    const stackSection = document.getElementById('module-stack-section');
    const queueSection = document.getElementById('module-queue-section');
    const llSection = document.getElementById('module-ll-section');
    const subnavWrapper = document.getElementById('stack-subnav-wrapper');

    if (stackSection) stackSection.style.display = moduleKey === 'stack' ? 'block' : 'none';
    if (queueSection) queueSection.style.display = moduleKey === 'queue' ? 'block' : 'none';
    if (llSection) llSection.style.display = moduleKey === 'linkedlist' ? 'block' : 'none';
    if (subnavWrapper) subnavWrapper.style.display = moduleKey === 'stack' ? 'flex' : 'none';

    window.soundEngine.click();

    // Mount visualizer
    if (moduleKey === 'stack') {
      this.switchSubOption(this.currentSubOption);
    } else if (moduleKey === 'queue') {
      window.queueVisualizer.mount();
      this.setNarration('Main Option 2: <strong>The Queue (FIFO)</strong>. Elements enqueue from rear and dequeue from front.');
    } else if (moduleKey === 'linkedlist') {
      window.linkedListVisualizer.mount();
      this.setNarration('Main Option 3: <strong>Singly Linked List</strong>. Nodes connect through unidirectional dynamic pointers.');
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
    if (this.currentModule === 'queue') return 'queue_core';
    if (this.currentModule === 'linkedlist') return 'linked_list';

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

