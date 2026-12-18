/* ==========================================================================
   Prototype Interactions
   - Theme switcher (Paper / Dark)
   - Hero layout switcher (Split / Poster)
   - Interactive placeholder mascot (cursor tracking, click boop, speech, SFX)
   - Category filtering on Home
   - Optional per-game devlog preview toggle
   - No-code Editor UI mockup state
   ========================================================================== */

(function () {
  const root = document.documentElement;

  /* ---------- Toast ---------- */
  function showToast(message) {
    let el = document.querySelector('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add('is-show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('is-show'), 2200);
  }

  /* ---------- Theme Toggle (Wrinkled Paper vs Dark) ---------- */
  const savedTheme = localStorage.getItem('proto-theme') || 'paper';
  if (savedTheme === 'dark') root.setAttribute('data-theme', 'dark');

  function syncThemeButtons() {
    const isDark = root.getAttribute('data-theme') === 'dark';
    document.querySelectorAll('[data-set-theme]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.setTheme === (isDark ? 'dark' : 'paper'));
    });
  }

  document.querySelectorAll('[data-set-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.setTheme;
      if (target === 'dark') {
        root.setAttribute('data-theme', 'dark');
        localStorage.setItem('proto-theme', 'dark');
      } else {
        root.removeAttribute('data-theme');
        localStorage.setItem('proto-theme', 'paper');
      }
      syncThemeButtons();
    });
  });
  syncThemeButtons();

  /* ---------- Hero Layout Switcher (Split vs Centered Poster) ---------- */
  const heroSection = document.querySelector('#hero');
  if (heroSection) {
    const savedLayout = localStorage.getItem('proto-hero') || 'split';
    heroSection.classList.toggle('is-poster', savedLayout === 'poster');

    const syncHeroButtons = () => {
      const isPoster = heroSection.classList.contains('is-poster');
      document.querySelectorAll('[data-hero-layout]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.heroLayout === (isPoster ? 'poster' : 'split'));
      });
    };

    document.querySelectorAll('[data-hero-layout]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.heroLayout;
        heroSection.classList.toggle('is-poster', mode === 'poster');
        localStorage.setItem('proto-hero', mode);
        syncHeroButtons();
      });
    });
    syncHeroButtons();
  }

  /* ---------- Interactive Mascot Stage (Placeholder for Paper→AI Art) ---------- */
  const stage = document.querySelector('#mascotStage');
  const rig = document.querySelector('#mascotRig');
  const bubble = document.querySelector('#speechBubble');
  const sfxBtn = document.querySelector('#sfxToggle');
  const pupils = document.querySelectorAll('.mascot-pupil');

  if (stage && rig) {
    const lines = [
      'honk! (click me)',
      'carved from pure schist & Unity.',
      'ask me about state machines.',
      'try Split / Poster below!',
      'click any game card to dive in.'
    ];
    let lineIdx = 0;
    let sfxOn = false;
    let audioCtx = null;

    function playBoop() {
      if (!sfxOn) return;
      try {
        audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
        const now = audioCtx.currentTime;
        const osc1 = audioCtx.createOscillator();
        const osc2 = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc1.type = 'sawtooth';
        osc2.type = 'triangle';
        osc1.frequency.setValueAtTime(290, now);
        osc1.frequency.exponentialRampToValueAtTime(420, now + 0.06);
        osc1.frequency.exponentialRampToValueAtTime(240, now + 0.22);
        osc2.frequency.setValueAtTime(580, now);
        osc2.frequency.exponentialRampToValueAtTime(340, now + 0.22);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(750, now);
        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(audioCtx.destination);
        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.25);
        osc2.stop(now + 0.25);
      } catch (e) {
        /* ignore audio errors */
      }
    }

    if (sfxBtn) {
      sfxBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        sfxOn = !sfxOn;
        sfxBtn.classList.toggle('is-on', sfxOn);
        sfxBtn.textContent = sfxOn ? 'SFX: ON' : 'SFX: OFF';
        showToast(sfxOn ? 'Sound effects enabled (synthesized pop)' : 'Sound effects muted');
      });
    }

    stage.addEventListener('mousemove', (e) => {
      const rect = stage.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = (e.clientX - cx) / (rect.width / 2);
      const dy = (e.clientY - cy) / (rect.height / 2);
      const clampedX = Math.max(-1, Math.min(1, dx));
      const clampedY = Math.max(-1, Math.min(1, dy));

      if (!rig.classList.contains('is-boop')) {
        rig.style.transform = `translate(${clampedX * 6}px, ${clampedY * 4}px) rotate(${clampedX * 4}deg)`;
      }
      pupils.forEach((p) => {
        p.style.transform = `translate(${clampedX * 4.5}px, ${clampedY * 3.5}px)`;
      });
    });

    stage.addEventListener('mouseleave', () => {
      rig.style.transform = '';
      pupils.forEach((p) => {
        p.style.transform = '';
      });
    });

    stage.addEventListener('click', () => {
      rig.classList.remove('is-boop');
      void rig.offsetWidth;
      rig.classList.add('is-boop');
      playBoop();
      lineIdx = (lineIdx + 1) % lines.length;
      if (bubble) {
        bubble.textContent = lines[lineIdx];
        bubble.classList.add('is-pop');
        setTimeout(() => bubble.classList.remove('is-pop'), 260);
      }
      setTimeout(() => rig.classList.remove('is-boop'), 500);
    });
  }

  /* ---------- Home Page Category Filters ---------- */
  const filterPills = document.querySelectorAll('.filter-pill[data-filter]');
  const gameCards = document.querySelectorAll('.game-card[data-category]');

  if (filterPills.length && gameCards.length) {
    filterPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        const filter = pill.dataset.filter;
        filterPills.forEach((p) => p.classList.toggle('is-active', p === pill));
        gameCards.forEach((card) => {
          const match = filter === 'all' || card.dataset.category === filter;
          card.classList.toggle('is-hidden', !match);
        });
      });
    });
  }

  /* ---------- Copy Email Helper ---------- */
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(value);
        showToast(`Copied ${value}`);
      } catch (e) {
        showToast(`Email: ${value}`);
      }
    });
  });

  /* ---------- Game Page: 3-Tab Hybrid Switcher (Design | Systems & Code | Devlog) ---------- */
  const caseTabBtns = document.querySelectorAll('.case-tab-btn[data-case-tab]');
  const caseTabPanels = document.querySelectorAll('.case-tab-panel[data-case-panel]');
  if (caseTabBtns.length && caseTabPanels.length) {
    const activateTab = (tabId) => {
      caseTabBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.caseTab === tabId));
      caseTabPanels.forEach((p) => p.classList.toggle('is-active', p.dataset.casePanel === tabId));
    };

    caseTabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activateTab(btn.dataset.caseTab);
        window.scrollTo({ top: Math.min(window.scrollY, 520), behavior: 'smooth' });
      });
    });

    /* Demo mode switcher in prototype bar (Both / Design Only / Systems Only) */
    document.querySelectorAll('[data-demo-mode]').forEach((mBtn) => {
      mBtn.addEventListener('click', () => {
        const mode = mBtn.dataset.demoMode;
        document.querySelectorAll('[data-demo-mode]').forEach((x) => x.classList.toggle('is-active', x === mBtn));
        const designBtn = document.querySelector('.case-tab-btn[data-case-tab="design"]');
        const sysBtn = document.querySelector('.case-tab-btn[data-case-tab="systems"]');
        if (mode === 'design') {
          designBtn?.classList.remove('is-hidden-tab');
          sysBtn?.classList.add('is-hidden-tab');
          activateTab('design');
        } else if (mode === 'systems') {
          designBtn?.classList.add('is-hidden-tab');
          sysBtn?.classList.remove('is-hidden-tab');
          activateTab('systems');
        } else {
          designBtn?.classList.remove('is-hidden-tab');
          sysBtn?.classList.remove('is-hidden-tab');
          activateTab('design');
        }
        showToast(`Project page mode: ${mBtn.textContent}`);
      });
    });
  }

  /* ---------- Journal Page: Filter Pills + Sample Reader Switch ---------- */
  const journalPills = document.querySelectorAll('.filter-pill[data-jfilter]');
  const journalCards = document.querySelectorAll('.journal-card[data-jcat]');
  if (journalPills.length && journalCards.length) {
    journalPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        const filter = pill.dataset.jfilter;
        journalPills.forEach((p) => p.classList.toggle('is-active', p === pill));
        journalCards.forEach((card) => {
          const match = filter === 'all' || card.dataset.jcat === filter;
          card.classList.toggle('is-hidden', !match);
        });
      });
    });

    const readerTitle = document.querySelector('#readerTitle');
    const readerMeta = document.querySelector('#readerMeta');
    journalCards.forEach((card) => {
      card.addEventListener('click', () => {
        if (readerTitle) readerTitle.textContent = card.dataset.title || 'Post Title';
        if (readerMeta) readerMeta.textContent = card.dataset.meta || 'Category · Date';
        document.querySelector('#journalReader')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  /* ---------- Game Page: Optional Devlog Section Toggle ---------- */
  const devlogWrap = document.querySelector('#devlogWrap');
  const devlogToggle = document.querySelector('#toggleDevlogDemo');
  if (devlogWrap && devlogToggle) {
    devlogToggle.addEventListener('click', () => {
      const hidden = devlogWrap.classList.toggle('is-hidden-state');
      devlogToggle.textContent = hidden
        ? 'Preview State: Hidden (click to show)'
        : 'Preview State: Enabled (click to hide)';
    });
  }

  /* ---------- Game Page: Scroll-Spy TOC ---------- */
  const tocLinks = document.querySelectorAll('.case-toc .toc-link');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const sections = Array.from(tocLinks)
      .map((l) => document.querySelector(l.getAttribute('href')))
      .filter(Boolean);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = `#${entry.target.id}`;
            tocLinks.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === id));
          }
        });
      },
      { rootMargin: '-25% 0px -60% 0px' }
    );
    sections.forEach((s) => observer.observe(s));
  }

  /* ---------- No-Code Editor Mockup ---------- */
  const editorShell = document.querySelector('#editorShell');
  if (editorShell) {
    const state = {
      title: 'Untitled Game Project',
      tagline: 'One-line hook explaining what makes the game fun or technically interesting.',
      role: 'Lead Designer & Dev',
      engine: 'Unity',
      accent: '#2b6b59',
      devlogEnabled: false,
      blocks: [
        { id: 1, kind: 'Overview', label: 'Pitch & 4-Step Core Loop' },
        { id: 2, kind: 'Pillars', label: '3 Design Pillars' },
        { id: 3, kind: 'Decision', label: 'Problem → Options → Decision → Outcome' },
        { id: 4, kind: 'Tech', label: 'Architecture Diagram + Collapsible Code' },
        { id: 5, kind: 'Media', label: 'GIF / Screenshot Gallery' },
        { id: 6, kind: 'Postmortem', label: 'What Went Well / What I’d Change' }
      ]
    };

    const elTitle = document.querySelector('#edTitle');
    const elTagline = document.querySelector('#edTagline');
    const elRole = document.querySelector('#edRole');
    const elEngine = document.querySelector('#edEngine');
    const elDevlog = document.querySelector('#edDevlog');
    const elBlockList = document.querySelector('#edBlockList');
    const elPreviewTitle = document.querySelector('#pvTitle');
    const elPreviewTagline = document.querySelector('#pvTagline');
    const elPreviewRole = document.querySelector('#pvRole');
    const elPreviewEngine = document.querySelector('#pvEngine');
    const elPreviewStrip = document.querySelector('#pvStrip');
    const elPreviewBlocks = document.querySelector('#pvBlocks');
    const elPreviewDevlogBadge = document.querySelector('#pvDevlogBadge');

    function renderEditor() {
      if (elPreviewTitle) elPreviewTitle.textContent = state.title || 'Untitled Game';
      if (elPreviewTagline) elPreviewTagline.textContent = state.tagline || 'Add a short hook...';
      if (elPreviewRole) elPreviewRole.textContent = state.role || 'Role';
      if (elPreviewEngine) elPreviewEngine.textContent = state.engine || 'Engine';
      if (elPreviewStrip) elPreviewStrip.style.background = state.accent;
      if (elPreviewDevlogBadge) {
        elPreviewDevlogBadge.textContent = state.devlogEnabled
          ? 'Devlog Section: ON'
          : 'Devlog Section: Hidden';
      }

      if (elBlockList) {
        elBlockList.innerHTML = '';
        state.blocks.forEach((b, idx) => {
          const row = document.createElement('div');
          row.className = 'block-item';
          row.innerHTML = `
            <div class="block-item-info">
              <span class="block-kind">${b.kind}</span>
              <span style="font-size:13px; color:var(--ink-soft);">${b.label}</span>
            </div>
            <div class="block-actions">
              <button class="mini-btn" data-move="up" data-idx="${idx}" title="Move up">↑</button>
              <button class="mini-btn" data-move="down" data-idx="${idx}" title="Move down">↓</button>
              <button class="mini-btn" data-remove="${idx}" title="Remove">×</button>
            </div>
          `;
          elBlockList.appendChild(row);
        });
      }

      if (elPreviewBlocks) {
        elPreviewBlocks.innerHTML = state.blocks
          .map(
            (b) => `<div style="display:flex;align-items:center;gap:8px;padding:7px 9px;border:1px dashed var(--line-strong);border-radius:5px;background:var(--paper-surface);font-family:var(--font-mono);font-size:11px;">
              <span style="width:7px;height:7px;border-radius:2px;background:${state.accent};display:inline-block;"></span>
              <strong>${b.kind}</strong>
              <span style="color:var(--ink-muted);margin-left:auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:55%;">${b.label}</span>
            </div>`
          )
          .join('');
        if (state.devlogEnabled) {
          elPreviewBlocks.innerHTML += `<div style="display:flex;align-items:center;gap:8px;padding:7px 9px;border:1.5px solid ${state.accent};border-radius:5px;background:color-mix(in srgb, ${state.accent} 12%, var(--paper-surface));font-family:var(--font-mono);font-size:11px;">
            <strong>DEVLOG</strong>
            <span style="color:var(--ink-soft);margin-left:auto;">Optional section visible</span>
          </div>`;
        }
      }
    }

    if (elTitle) {
      elTitle.addEventListener('input', (e) => {
        state.title = e.target.value;
        renderEditor();
      });
    }
    if (elTagline) {
      elTagline.addEventListener('input', (e) => {
        state.tagline = e.target.value;
        renderEditor();
      });
    }
    if (elRole) {
      elRole.addEventListener('input', (e) => {
        state.role = e.target.value;
        renderEditor();
      });
    }
    if (elEngine) {
      elEngine.addEventListener('input', (e) => {
        state.engine = e.target.value;
        renderEditor();
      });
    }
    if (elDevlog) {
      elDevlog.addEventListener('change', (e) => {
        state.devlogEnabled = e.target.checked;
        renderEditor();
        showToast(state.devlogEnabled ? 'Devlog section enabled for this game' : 'Devlog section hidden');
      });
    }

    document.querySelectorAll('.swatch[data-color]').forEach((sw) => {
      sw.addEventListener('click', () => {
        document.querySelectorAll('.swatch').forEach((s) => s.classList.remove('is-active'));
        sw.classList.add('is-active');
        state.accent = sw.dataset.color;
        renderEditor();
      });
    });

    if (elBlockList) {
      elBlockList.addEventListener('click', (e) => {
        const moveBtn = e.target.closest('[data-move]');
        const remBtn = e.target.closest('[data-remove]');
        if (moveBtn) {
          const i = Number(moveBtn.dataset.idx);
          const dir = moveBtn.dataset.move;
          const j = dir === 'up' ? i - 1 : i + 1;
          if (j >= 0 && j < state.blocks.length) {
            const tmp = state.blocks[i];
            state.blocks[i] = state.blocks[j];
            state.blocks[j] = tmp;
            renderEditor();
          }
        } else if (remBtn) {
          const i = Number(remBtn.dataset.remove);
          state.blocks.splice(i, 1);
          renderEditor();
        }
      });
    }

    document.querySelectorAll('[data-add-block]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [kind, label] = btn.dataset.addBlock.split('|');
        state.blocks.push({ id: Date.now(), kind, label });
        renderEditor();
        showToast(`Added "${kind}" block`);
      });
    });

    const saveBtn = document.querySelector('#edSaveBtn');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        showToast('Mockup saved! (Real app will write JSON to repo)');
      });
    }

    const previewToggle = document.querySelector('#edTogglePreview');
    if (previewToggle) {
      previewToggle.addEventListener('click', () => {
        const hidden = editorShell.classList.toggle('is-preview-hidden');
        previewToggle.textContent = hidden ? 'Show Preview' : 'Hide Preview';
      });
    }

    /* Sidebar section tabs */
    document.querySelectorAll('.editor-nav-item[data-ed-tab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.edTab;
        document.querySelectorAll('.editor-nav-item[data-ed-tab]').forEach((t) => t.classList.toggle('is-active', t === tab));
        document.querySelectorAll('[data-ed-panel]').forEach((p) => {
          p.style.display = p.dataset.edPanel === target ? 'block' : 'none';
        });
      });
    });

    /* Sidebar game list selection */
    document.querySelectorAll('.editor-game-row').forEach((row) => {
      row.addEventListener('click', () => {
        document.querySelectorAll('.editor-game-row').forEach((r) => r.classList.remove('is-selected'));
        row.classList.add('is-selected');
        showToast(`Mockup switched to "${row.dataset.name}"`);
      });
    });

    renderEditor();
  }
})();
