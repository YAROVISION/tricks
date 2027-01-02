/**
 * 100 Трюків Маніпуляцій у Спілкуванні
 * Gravitational Pull Interactive Engine & Catalog Logic
 */

(function () {
  'use strict';

  // --- Material Surface Definitions ---
  const SURFACE_META = {
    travertine: 'Римський травертин (#eae3d7)',
    concrete: 'Пильний бетон (#dad6ce)',
    oak: 'Сирий брашований дуб (#e2d5c1)'
  };

  // --- State Management ---
  const state = {
    tricks: (typeof TRICKS_DATA !== 'undefined') ? TRICKS_DATA : [],
    searchQuery: '',
    selectedCategory: 'all',
    selectedLevel: 'all',
    showFavoritesOnly: false,
    favorites: new Set(),
    activeTrickId: null,
    currentTrainerTrick: null,
    surface: 'travertine',
    lightAngle: 35,
    gridLayout: 'shelf'
  };

  // --- DOM Elements ---
  const elements = {
    grid: document.getElementById('tricks-grid'),
    searchInput: document.getElementById('search-input'),
    searchClear: document.getElementById('search-clear'),
    categoriesContainer: document.getElementById('categories-container'),
    dangerPills: document.querySelectorAll('.danger-pill'),
    toggleFavoritesBtn: document.getElementById('toggle-favorites-btn'),
    resultsCount: document.getElementById('results-count'),
    statFavorites: document.getElementById('stat-favorites'),
    gridModeBtns: document.querySelectorAll('[data-grid-mode]'),

    // Light Angle Simulator
    lightSlider: document.getElementById('lightAngleSlider'),
    angleReadout: document.getElementById('angleReadout'),
    navLightBadge: document.getElementById('navLightBadge'),
    telLightX: document.getElementById('telLightX'),
    telLightY: document.getElementById('telLightY'),
    lightPresetBtns: document.querySelectorAll('.preset-chip'),
    arcSunDot: document.getElementById('arcSunDot'),
    arcSunHalo: document.getElementById('arcSunHalo'),
    arcRay: document.getElementById('arcRay'),
    arcCastBar: document.getElementById('arcCastBar'),

    // Surface Switcher
    surfaceLabel: document.getElementById('surfaceLabel'),
    surfaceBtns: document.querySelectorAll('.surface-btn'),

    // Threat-Weight Architectural Shelf
    shelfObjects: document.querySelectorAll('[data-shelf-level]'),
    shelfActiveStatus: document.getElementById('shelf-active-status'),
    shelfCountLight: document.getElementById('shelf-count-light'),
    shelfCountMedium: document.getElementById('shelf-count-medium'),
    shelfCountHigh: document.getElementById('shelf-count-high'),
    shelfCountCritical: document.getElementById('shelf-count-critical'),

    // Detail Modal
    detailModal: document.getElementById('detail-modal'),
    modalCloseBtn: document.getElementById('modal-close-btn'),
    modalNumber: document.getElementById('modal-number'),
    modalLevel: document.getElementById('modal-level'),
    modalCategory: document.getElementById('modal-category'),
    modalTitle: document.getElementById('modal-title'),
    modalDescription: document.getElementById('modal-description'),
    modalExample: document.getElementById('modal-example'),
    modalDefense: document.getElementById('modal-defense'),
    modalFavToggle: document.getElementById('modal-fav-toggle'),
    modalCopyBtn: document.getElementById('modal-copy-btn'),

    // Trainer Modal
    btnRandomTrainer: document.getElementById('btn-random-trainer'),
    btnHeroTrainer: document.getElementById('btn-hero-trainer'),
    trainerModal: document.getElementById('trainer-modal'),
    trainerCloseBtn: document.getElementById('trainer-close-btn'),
    trainerCategory: document.getElementById('trainer-category'),
    trainerExample: document.getElementById('trainer-example'),
    trainerAnswerSection: document.getElementById('trainer-answer-section'),
    trainerTrickName: document.getElementById('trainer-trick-name'),
    trainerDescription: document.getElementById('trainer-description'),
    trainerDefense: document.getElementById('trainer-defense'),
    trainerRevealBtn: document.getElementById('trainer-reveal-btn'),
    trainerNextBtn: document.getElementById('trainer-next-btn'),

    // Toast & Back to top
    toast: document.getElementById('groundedToast'),
    btnBackToTop: document.getElementById('btn-back-to-top')
  };

  let toastTimer = null;

  // --- Initialize Application ---
  function init() {
    loadSurfaceFromStorage();
    loadLightAngleFromStorage();
    loadFavoritesFromStorage();
    populateShelfCounts();
    bindEvents();
    initNavScrollSpy();
    render();
    updateFavoriteCountBadge();
  }

  // --- Grounded Toast Notification ---
  function showToast(message) {
    if (!elements.toast) return;
    elements.toast.textContent = message;
    elements.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      elements.toast.classList.remove('is-visible');
    }, 2600);
  }

  // --- Live Light Angle Physics (-60° .. +60°) ---
  function loadLightAngleFromStorage() {
    let angle = 35;
    try {
      const saved = localStorage.getItem('manipulation_tricks_light_angle');
      if (saved !== null && !Number.isNaN(Number(saved))) {
        angle = Number(saved);
      }
    } catch (_) {}
    applyLightAngle(angle, false);
  }

  function applyLightAngle(angleDeg, save = true) {
    const clamped = Math.max(-60, Math.min(60, Math.round(Number(angleDeg))));
    state.lightAngle = clamped;

    const rad = (clamped * Math.PI) / 180;
    const dir = Math.sin(rad); // -0.866 .. +0.866

    // Positive angle = light from upper-left -> shadow casts to the right (+X)
    const lightX = Math.round(dir * 20);
    const lightY = Math.round(10 + Math.abs(dir) * 14);
    const blur = Math.round(18 + Math.abs(dir) * 26);
    const castSkew = Math.round(dir * 32);
    const highlightX = dir >= 0 ? -1 : 1;

    const root = document.documentElement;
    root.style.setProperty('--light-angle', `${clamped}deg`);
    root.style.setProperty('--light-dir', dir.toFixed(2));
    root.style.setProperty('--light-x', `${lightX}px`);
    root.style.setProperty('--light-y', `${lightY}px`);
    root.style.setProperty('--shadow-blur', `${blur}px`);
    root.style.setProperty('--cast-skew', `${castSkew}deg`);
    root.style.setProperty('--highlight-x', `${highlightX}px`);

    const sign = clamped > 0 ? '+' : '';
    const label = `${sign}${clamped}°`;

    if (elements.angleReadout) elements.angleReadout.textContent = label;
    if (elements.navLightBadge) {
      const span = elements.navLightBadge.querySelector('span:last-child');
      if (span) span.textContent = `Світло: ${label}`;
    }
    if (elements.telLightX) elements.telLightX.textContent = `${lightX > 0 ? '+' : ''}${lightX}px`;
    if (elements.telLightY) elements.telLightY.textContent = `${lightY}px`;
    if (elements.lightSlider) {
      elements.lightSlider.value = String(clamped);
      elements.lightSlider.setAttribute(
        'aria-valuetext',
        `${label}, зміщення падаючої тіні ${lightX} пікселів`
      );
    }

    // Update SVG Sun Arc diagram (center x=160, y=90, rx=120, ry=76)
    if (elements.arcSunDot && elements.arcSunHalo && elements.arcRay && elements.arcCastBar) {
      const sunX = 160 - Math.sin(rad) * 120;
      const sunY = 90 - Math.cos(rad) * 76;
      elements.arcSunDot.setAttribute('cx', sunX.toFixed(1));
      elements.arcSunDot.setAttribute('cy', sunY.toFixed(1));
      elements.arcSunHalo.setAttribute('cx', sunX.toFixed(1));
      elements.arcSunHalo.setAttribute('cy', sunY.toFixed(1));
      elements.arcRay.setAttribute('x1', sunX.toFixed(1));
      elements.arcRay.setAttribute('y1', sunY.toFixed(1));

      const shadowLen = Math.round(Math.abs(dir) * 84) + 12;
      if (dir >= 0) {
        elements.arcCastBar.setAttribute('x', '160');
        elements.arcCastBar.setAttribute('width', String(shadowLen));
      } else {
        elements.arcCastBar.setAttribute('x', String(160 - shadowLen));
        elements.arcCastBar.setAttribute('width', String(shadowLen));
      }
    }

    elements.lightPresetBtns.forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.angle) === clamped);
    });

    if (save) {
      try {
        localStorage.setItem('manipulation_tricks_light_angle', String(clamped));
      } catch (_) {}
    }
  }

  // --- Surface Material Switcher (Travertine / Concrete / Raw Oak) ---
  function loadSurfaceFromStorage() {
    let surface = 'travertine';
    try {
      const saved = localStorage.getItem('manipulation_tricks_surface');
      if (saved && SURFACE_META[saved]) {
        surface = saved;
      }
    } catch (_) {}
    applySurface(surface, false);
  }

  function applySurface(surfaceId, save = true) {
    if (!SURFACE_META[surfaceId]) return;
    state.surface = surfaceId;
    document.body.setAttribute('data-surface', surfaceId);

    if (elements.surfaceLabel) {
      elements.surfaceLabel.textContent = SURFACE_META[surfaceId];
    }

    elements.surfaceBtns.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.surfaceTarget === surfaceId));
    });

    if (save) {
      try {
        localStorage.setItem('manipulation_tricks_surface', surfaceId);
      } catch (_) {}
      showToast(`Опорна поверхня: ${SURFACE_META[surfaceId]}`);
    }
  }

  // --- Threat-Weight Shelf Counts & Sync ---
  function populateShelfCounts() {
    const counts = {
      'Легкий': 0,
      'Середній': 0,
      'Високий': 0,
      'Критичний': 0
    };
    state.tricks.forEach((t) => {
      if (Object.prototype.hasOwnProperty.call(counts, t.level)) {
        counts[t.level] += 1;
      }
    });

    if (elements.shelfCountLight) elements.shelfCountLight.textContent = String(counts['Легкий']);
    if (elements.shelfCountMedium) elements.shelfCountMedium.textContent = String(counts['Середній']);
    if (elements.shelfCountHigh) elements.shelfCountHigh.textContent = String(counts['Високий']);
    if (elements.shelfCountCritical) elements.shelfCountCritical.textContent = String(counts['Критичний']);
  }

  function setLevelFilter(level, scrollToCatalog = false) {
    state.selectedLevel = level;

    // Sync danger pills
    elements.dangerPills.forEach((pill) => {
      pill.classList.toggle('active', pill.dataset.level === level);
    });

    // Sync architectural shelf monoliths
    elements.shelfObjects.forEach((obj) => {
      const selected = obj.dataset.shelfLevel === level;
      obj.classList.toggle('is-selected', selected);
      obj.setAttribute('aria-pressed', String(selected));
    });

    // Update shelf baseline ruler status
    if (elements.shelfActiveStatus) {
      if (level === 'all') {
        elements.shelfActiveStatus.textContent = `АКТИВНИЙ ФІЛЬТР: УСІ РІВНІ (${state.tricks.length})`;
      } else {
        const count = state.tricks.filter((t) => t.level === level).length;
        elements.shelfActiveStatus.textContent = `АКТИВНИЙ ФІЛЬТР: ${level.toUpperCase()} (${count})`;
      }
    }

    render();

    if (scrollToCatalog) {
      const catalogEl = document.getElementById('catalog');
      if (catalogEl) {
        catalogEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  // --- LocalStorage Helpers for Favorites ---
  function loadFavoritesFromStorage() {
    try {
      const stored = localStorage.getItem('manipulation_tricks_favs');
      if (stored) {
        const arr = JSON.parse(stored);
        state.favorites = new Set(arr);
      }
    } catch (e) {
      console.warn('LocalStorage unavailable:', e);
    }
  }

  function saveFavoritesToStorage() {
    try {
      localStorage.setItem('manipulation_tricks_favs', JSON.stringify([...state.favorites]));
    } catch (e) {
      console.warn('Could not save to LocalStorage:', e);
    }
    updateFavoriteCountBadge();
  }

  function updateFavoriteCountBadge() {
    if (elements.statFavorites) {
      elements.statFavorites.textContent = String(state.favorites.size);
    }
  }

  // --- Event Bindings ---
  function bindEvents() {
    // Light Angle Simulator
    if (elements.lightSlider) {
      elements.lightSlider.addEventListener('input', (e) => {
        applyLightAngle(e.target.value, true);
      });
    }

    elements.lightPresetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        applyLightAngle(btn.dataset.angle, true);
      });
    });

    // Surface Switcher
    elements.surfaceBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        applySurface(btn.dataset.surfaceTarget, true);
      });
    });

    // Threat-Weight Architectural Shelf clicks
    elements.shelfObjects.forEach((obj) => {
      obj.addEventListener('click', () => {
        const clickedLevel = obj.dataset.shelfLevel;
        const nextLevel = state.selectedLevel === clickedLevel ? 'all' : clickedLevel;
        setLevelFilter(nextLevel, nextLevel !== 'all');
        showToast(
          nextLevel === 'all'
            ? 'Фільтр за рівнем знято — показано всі трюки'
            : `Відфільтровано за рівнем: ${nextLevel}`
        );
      });
    });

    // Layout mode toggle (Shelf Grid vs Stacked Slabs)
    elements.gridModeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.gridMode;
        state.gridLayout = mode;
        if (elements.grid) {
          elements.grid.setAttribute('data-layout', mode);
        }
        elements.gridModeBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      });
    });

    // Search input
    if (elements.searchInput) {
      elements.searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value.trim().toLowerCase();
        if (elements.searchClear) {
          elements.searchClear.style.display = state.searchQuery ? 'block' : 'none';
        }
        render();
      });
    }

    // Clear search
    if (elements.searchClear) {
      elements.searchClear.addEventListener('click', () => {
        elements.searchInput.value = '';
        state.searchQuery = '';
        elements.searchClear.style.display = 'none';
        elements.searchInput.focus();
        render();
      });
    }

    // Category chips
    if (elements.categoriesContainer) {
      elements.categoriesContainer.addEventListener('click', (e) => {
        const btn = e.target.closest('.category-chip');
        if (!btn) return;
        document.querySelectorAll('.category-chip').forEach((el) => el.classList.remove('active'));
        btn.classList.add('active');
        state.selectedCategory = btn.dataset.category;
        render();
      });
    }

    // Danger level pills
    elements.dangerPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        setLevelFilter(pill.dataset.level, false);
      });
    });

    // Toggle favorites
    if (elements.toggleFavoritesBtn) {
      elements.toggleFavoritesBtn.addEventListener('click', () => {
        state.showFavoritesOnly = !state.showFavoritesOnly;
        elements.toggleFavoritesBtn.classList.toggle('active', state.showFavoritesOnly);
        render();
      });
    }

    // Detail Modal close events
    if (elements.modalCloseBtn) {
      elements.modalCloseBtn.addEventListener('click', closeDetailModal);
    }
    if (elements.detailModal) {
      elements.detailModal.addEventListener('click', (e) => {
        if (e.target === elements.detailModal) closeDetailModal();
      });
    }

    // Detail Modal favorites toggle
    if (elements.modalFavToggle) {
      elements.modalFavToggle.addEventListener('click', () => {
        if (!state.activeTrickId) return;
        const added = toggleFavorite(state.activeTrickId);
        updateModalFavButton(state.activeTrickId);
        render();
        showToast(added ? 'Додано до вибраного' : 'Видалено з вибраного');
      });
    }

    // Copy defense to clipboard
    if (elements.modalCopyBtn) {
      elements.modalCopyBtn.addEventListener('click', () => {
        const defenseText = elements.modalDefense.textContent;
        const originalText = elements.modalCopyBtn.textContent;
        const done = () => {
          elements.modalCopyBtn.textContent = '✓ Скопійовано';
          showToast('Фразу захисту скопійовано в буфер обміну');
          setTimeout(() => {
            elements.modalCopyBtn.textContent = originalText;
          }, 1800);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(defenseText).then(done).catch(done);
        } else {
          done();
        }
      });
    }

    // Trainer open/close
    if (elements.btnRandomTrainer) {
      elements.btnRandomTrainer.addEventListener('click', openRandomTrainer);
    }
    if (elements.btnHeroTrainer) {
      elements.btnHeroTrainer.addEventListener('click', openRandomTrainer);
    }
    if (elements.trainerCloseBtn) {
      elements.trainerCloseBtn.addEventListener('click', closeTrainerModal);
    }
    if (elements.trainerModal) {
      elements.trainerModal.addEventListener('click', (e) => {
        if (e.target === elements.trainerModal) closeTrainerModal();
      });
    }

    // Trainer actions
    if (elements.trainerRevealBtn) {
      elements.trainerRevealBtn.addEventListener('click', () => {
        elements.trainerAnswerSection.style.display = 'block';
        elements.trainerRevealBtn.style.display = 'none';
      });
    }

    if (elements.trainerNextBtn) {
      elements.trainerNextBtn.addEventListener('click', () => {
        pickRandomTrainerTrick();
      });
    }

    // Back to top scroll listener & click
    if (elements.btnBackToTop) {
      window.addEventListener('scroll', () => {
        elements.btnBackToTop.classList.toggle('visible', window.scrollY > 360);
      }, { passive: true });

      elements.btnBackToTop.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    // Global keyboard shortcuts (ESC to close modals)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeDetailModal();
        closeTrainerModal();
      }
    });

    // Click or keyboard activation anywhere on a trick card opens detail modal
    if (elements.grid) {
      elements.grid.addEventListener('click', (e) => {
        if (e.target.closest('.favorite-btn')) return;
        const card = e.target.closest('.trick-card');
        if (card && card.dataset.id) {
          window.openDetail(Number(card.dataset.id));
        }
      });

      elements.grid.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        if (e.target.closest('.favorite-btn')) return;
        const card = e.target.closest('.trick-card');
        if (card && card.dataset.id) {
          e.preventDefault();
          window.openDetail(Number(card.dataset.id));
        }
      });
    }
  }

  // --- Plinth Nav Scroll Spy ---
  function initNavScrollSpy() {
    const navLinks = document.querySelectorAll('.plinth-nav__links a');
    const sections = Array.from(navLinks)
      .map((a) => document.querySelector(a.getAttribute('href')))
      .filter(Boolean);

    if (!('IntersectionObserver' in window) || !sections.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = `#${entry.target.id}`;
            navLinks.forEach((a) => {
              a.classList.toggle('is-active', a.getAttribute('href') === id);
            });
          }
        });
      },
      { rootMargin: '-30% 0px -55% 0px' }
    );

    sections.forEach((sec) => io.observe(sec));
  }

  // --- Filter Logic ---
  function getFilteredTricks() {
    return state.tricks.filter((item) => {
      if (state.selectedCategory !== 'all' && item.category !== state.selectedCategory) {
        return false;
      }

      if (state.selectedLevel !== 'all' && item.level !== state.selectedLevel) {
        return false;
      }

      if (state.showFavoritesOnly && !state.favorites.has(item.id)) {
        return false;
      }

      if (state.searchQuery) {
        const q = state.searchQuery;
        const inTitle = item.title.toLowerCase().includes(q);
        const inDesc = item.description.toLowerCase().includes(q);
        const inExample = item.example.toLowerCase().includes(q);
        const inDefense = item.defense.toLowerCase().includes(q);
        const inCategory = item.category.toLowerCase().includes(q);
        const inTags = item.tags && item.tags.some((t) => t.toLowerCase().includes(q));
        const inNumber = ('#' + item.number).includes(q) || String(item.number) === q;

        if (!inTitle && !inDesc && !inExample && !inDefense && !inCategory && !inTags && !inNumber) {
          return false;
        }
      }

      return true;
    });
  }

  // --- Rendering Grid ---
  function render() {
    const filtered = getFilteredTricks();

    if (elements.resultsCount) {
      elements.resultsCount.textContent = `ПОКАЗАНО ${filtered.length} ІЗ ${state.tricks.length}`;
    }

    if (filtered.length === 0) {
      elements.grid.innerHTML = `
        <div class="grounded-block empty-state">
          <h3 class="empty-title">Нічого не знайдено</h3>
          <p class="empty-text">Спробуйте змінити пошуковий запит або скинути фільтри категорій і рівня небезпеки.</p>
          <button type="button" class="btn-weighted btn-weighted--terracotta" onclick="window.resetFilters()">Скинути всі фільтри</button>
        </div>
      `;
      return;
    }

    const html = filtered.map((trick) => {
      const isFav = state.favorites.has(trick.id);
      const levelClass = getLevelBadgeClass(trick.level_color);

      return `
        <article class="trick-card" data-id="${trick.id}" data-category="${escapeHtml(trick.category)}" tabindex="0" role="button" aria-label="Відкрити трюк #${trick.number}: ${escapeHtml(trick.title)}">
          <div class="card-stack-left">
            <div class="card-header">
              <div class="badge-group">
                <span class="card-number">#${String(trick.number).padStart(2, '0')}</span>
                <span class="card-level-badge ${levelClass}">${escapeHtml(trick.level)}</span>
              </div>
              <button type="button" class="favorite-btn ${isFav ? 'favorited' : ''}"
                      title="${isFav ? 'Видалити з вибраного' : 'Додати до вибраного'}"
                      aria-label="${isFav ? 'Видалити з вибраного' : 'Додати до вибраного'}"
                      onclick="window.toggleCardFav(event, ${trick.id})">
                <svg viewBox="0 0 24 24">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                </svg>
              </button>
            </div>

            <div class="card-category">${escapeHtml(trick.category)}</div>
            <h3 class="card-title">${escapeHtml(trick.title)}</h3>
            <p class="card-description">${escapeHtml(trick.description)}</p>
          </div>

          <div class="card-stack-right">
            <div class="card-quote">
              ${escapeHtml(trick.example)}
            </div>

            <div class="card-footer">
              <div class="card-tags">
                ${(trick.tags || []).slice(0, 3).map((tag) => `<span class="tag-badge">#${escapeHtml(tag)}</span>`).join('')}
              </div>
              <span class="card-detail-hint" aria-hidden="true">Захист →</span>
            </div>
          </div>
        </article>
      `;
    }).join('');

    elements.grid.innerHTML = html;
  }

  // --- Badge Styling Helper ---
  function getLevelBadgeClass(levelColor) {
    switch (levelColor) {
      case 'info': return 'level-badge-info';
      case 'warning': return 'level-badge-warning';
      case 'danger': return 'level-badge-danger';
      case 'critical': return 'level-badge-critical';
      default: return 'level-badge-info';
    }
  }

  // --- Favorite Toggle ---
  function toggleFavorite(id) {
    let added = false;
    if (state.favorites.has(id)) {
      state.favorites.delete(id);
    } else {
      state.favorites.add(id);
      added = true;
    }
    saveFavoritesToStorage();
    return added;
  }

  window.toggleCardFav = function (event, id) {
    event.stopPropagation();
    const added = toggleFavorite(id);
    render();
    showToast(added ? 'Трюк додано до вибраного' : 'Трюк видалено з вибраного');
  };

  // --- Detail Modal Logic ---
  window.openDetail = function (id) {
    const trick = state.tricks.find((t) => t.id === id);
    if (!trick) return;

    state.activeTrickId = id;

    elements.modalNumber.textContent = `#${String(trick.number).padStart(2, '0')}`;
    elements.modalLevel.textContent = trick.level;
    elements.modalLevel.className = `card-level-badge ${getLevelBadgeClass(trick.level_color)}`;
    elements.modalCategory.textContent = trick.category;
    elements.modalTitle.textContent = trick.title;
    elements.modalDescription.textContent = trick.description;
    elements.modalExample.textContent = trick.example;
    elements.modalDefense.textContent = trick.defense;

    updateModalFavButton(id);

    elements.detailModal.classList.add('active');
    document.body.style.overflow = 'hidden';
  };

  function updateModalFavButton(id) {
    const isFav = state.favorites.has(id);
    elements.modalFavToggle.textContent = isFav ? '★ Видалити з вибраного' : '☆ Додати до вибраного';
  }

  function closeDetailModal() {
    if (!elements.detailModal) return;
    elements.detailModal.classList.remove('active');
    document.body.style.overflow = '';
    state.activeTrickId = null;
  }

  // --- Trainer / Randomizer Logic ---
  function openRandomTrainer() {
    if (!state.tricks.length) return;
    elements.trainerModal.classList.add('active');
    document.body.style.overflow = 'hidden';
    pickRandomTrainerTrick();
  }

  function pickRandomTrainerTrick() {
    const randomIndex = Math.floor(Math.random() * state.tricks.length);
    const trick = state.tricks[randomIndex];
    state.currentTrainerTrick = trick;

    elements.trainerCategory.textContent = trick.category;
    elements.trainerExample.textContent = trick.example;
    elements.trainerTrickName.textContent = `Трюк №${trick.number}: ${trick.title}`;
    elements.trainerDescription.textContent = trick.description;
    elements.trainerDefense.textContent = trick.defense;

    elements.trainerAnswerSection.style.display = 'none';
    elements.trainerRevealBtn.style.display = 'inline-flex';
  }

  function closeTrainerModal() {
    if (!elements.trainerModal) return;
    elements.trainerModal.classList.remove('active');
    document.body.style.overflow = '';
  }

  // --- Global Helper for Reset Filters ---
  window.resetFilters = function () {
    state.searchQuery = '';
    state.selectedCategory = 'all';
    state.showFavoritesOnly = false;

    if (elements.searchInput) elements.searchInput.value = '';
    if (elements.searchClear) elements.searchClear.style.display = 'none';
    if (elements.toggleFavoritesBtn) elements.toggleFavoritesBtn.classList.remove('active');

    document.querySelectorAll('.category-chip').forEach((el) => {
      el.classList.toggle('active', el.dataset.category === 'all');
    });

    setLevelFilter('all', false);
  };

  window.filterByCategory = function (categoryName) {
    const chip = document.querySelector(`.category-chip[data-category="${categoryName}"]`);
    if (chip) chip.click();
  };

  // Safe HTML Escape
  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Launch on DOM ready
  document.addEventListener('DOMContentLoaded', init);
})();
