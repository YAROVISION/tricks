/**
 * Styled Markdown Viewer for tricks_100.md and book markdown files
 * Synchronized with Gravitational Pull material surfaces & daylight angle
 */
(function () {
  'use strict';

  const ALLOWED_FILES = new Set([
    'tricks_100.md',
    'base/100_samykh_populiarnykh_triukov_v_obshchienii.md'
  ]);

  const SURFACE_META = {
    travertine: 'Римський травертин (#eae3d7)',
    concrete: 'Пильний бетон (#dad6ce)',
    oak: 'Сирий брашований дуб (#e2d5c1)'
  };

  const LIGHT_PRESETS = [-48, 35, 0, 56];

  const params = new URLSearchParams(window.location.search);
  const requested = params.get('file') || 'tricks_100.md';
  const targetFile = ALLOWED_FILES.has(requested) ? requested : 'tricks_100.md';

  const contentEl = document.getElementById('md-content');
  const tocEl = document.getElementById('md-toc');
  const rawBtn = document.getElementById('btn-raw-md');
  const surfaceLabel = document.getElementById('surfaceLabel');
  const surfaceBtns = document.querySelectorAll('.surface-btn');
  const lightCycleBtn = document.getElementById('btn-light-cycle');
  const navLightText = document.getElementById('nav-light-text');
  const backToTopBtn = document.getElementById('btn-back-to-top');
  const toastEl = document.getElementById('groundedToast');

  let toastTimer = null;
  let currentLightAngle = 35;

  if (rawBtn) rawBtn.href = targetFile;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 2400);
  }

  // --- Surface Material Sync ---
  function applySurface(surfaceId, save = true) {
    if (!SURFACE_META[surfaceId]) return;
    document.body.setAttribute('data-surface', surfaceId);
    if (surfaceLabel) surfaceLabel.textContent = SURFACE_META[surfaceId];
    surfaceBtns.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.surfaceTarget === surfaceId));
    });
    if (save) {
      try {
        localStorage.setItem('manipulation_tricks_surface', surfaceId);
      } catch (_) {}
      showToast(`Опорна поверхня: ${SURFACE_META[surfaceId]}`);
    }
  }

  try {
    const savedSurface = localStorage.getItem('manipulation_tricks_surface');
    applySurface(SURFACE_META[savedSurface] ? savedSurface : 'travertine', false);
  } catch (_) {
    applySurface('travertine', false);
  }

  surfaceBtns.forEach((btn) => {
    btn.addEventListener('click', () => applySurface(btn.dataset.surfaceTarget, true));
  });

  // --- Daylight Angle Sync ---
  function applyLightAngle(angleDeg, save = true) {
    const clamped = Math.max(-60, Math.min(60, Math.round(Number(angleDeg))));
    currentLightAngle = clamped;

    const rad = (clamped * Math.PI) / 180;
    const dir = Math.sin(rad);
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

    const label = `${clamped > 0 ? '+' : ''}${clamped}°`;
    if (navLightText) navLightText.textContent = `Світло: ${label}`;

    if (save) {
      try {
        localStorage.setItem('manipulation_tricks_light_angle', String(clamped));
      } catch (_) {}
      showToast(`Кут денного світла: ${label}`);
    }
  }

  try {
    const savedAngle = localStorage.getItem('manipulation_tricks_light_angle');
    applyLightAngle(savedAngle !== null && !Number.isNaN(Number(savedAngle)) ? Number(savedAngle) : 35, false);
  } catch (_) {
    applyLightAngle(35, false);
  }

  if (lightCycleBtn) {
    lightCycleBtn.addEventListener('click', () => {
      const idx = LIGHT_PRESETS.indexOf(currentLightAngle);
      const nextAngle = LIGHT_PRESETS[(idx + 1) % LIGHT_PRESETS.length];
      applyLightAngle(nextAngle, true);
    });
  }

  if (backToTopBtn) {
    window.addEventListener('scroll', () => {
      backToTopBtn.classList.toggle('visible', window.scrollY > 360);
    }, { passive: true });
    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // --- Safe HTML Escape & Inline Markdown ---
  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function formatInline(text) {
    let s = escapeHtml(text);
    s = s.replace(/`([^`]+)`/g, '<code class="md-inline-code">$1</code>');
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
    return s;
  }

  // --- Markdown to HTML Parser ---
  function parseMarkdown(md) {
    const lines = md.replace(/\r\n/g, '\n').split('\n');
    const out = [];
    const toc = [];
    let i = 0;
    let headingCounter = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i++;
        continue;
      }

      if (/^---+$/.test(trimmed) || /^\*\*\*+$/.test(trimmed)) {
        out.push('<hr class="md-hr">');
        i++;
        continue;
      }

      const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (hMatch) {
        const level = hMatch[1].length;
        const rawText = hMatch[2];
        const id = `sec-${++headingCounter}`;
        if (level === 2) {
          toc.push({ id, text: rawText.replace(/\*\*/g, '') });
        }
        out.push(`<h${level} id="${id}" class="md-h${level}">${formatInline(rawText)}</h${level}>`);
        i++;
        continue;
      }

      if (trimmed.startsWith('>')) {
        const quoteLines = [];
        while (i < lines.length && lines[i].trim().startsWith('>')) {
          quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
          i++;
        }
        out.push(`<blockquote class="md-blockquote">${quoteLines.map(formatInline).join('<br>')}</blockquote>`);
        continue;
      }

      if (/^[-*]\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
          i++;
        }
        out.push(`<ul class="md-ul">${items.map((it) => `<li>${formatInline(it)}</li>`).join('')}</ul>`);
        continue;
      }

      if (/^\d+\.\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
          i++;
        }
        out.push(`<ol class="md-ol">${items.map((it) => `<li>${formatInline(it)}</li>`).join('')}</ol>`);
        continue;
      }

      const paraLines = [];
      while (
        i < lines.length &&
        lines[i].trim() !== '' &&
        !lines[i].trim().startsWith('#') &&
        !lines[i].trim().startsWith('>') &&
        !/^[-*]\s+/.test(lines[i].trim()) &&
        !/^\d+\.\s+/.test(lines[i].trim()) &&
        !/^---+$/.test(lines[i].trim())
      ) {
        paraLines.push(lines[i].trim());
        i++;
      }
      out.push(`<p class="md-p">${formatInline(paraLines.join(' '))}</p>`);
    }

    return { html: out.join('\n'), toc };
  }

  // --- Fallback if opened via file:// without local server ---
  function buildFallbackFromData() {
    if (typeof TRICKS_DATA === 'undefined' || !Array.isArray(TRICKS_DATA)) return null;
    const parts = [
      '# 100 трюків у спілкуванні: Як маніпулюють людьми та як цьому протистояти',
      '> Базовано на книзі Петра Федоровича Ліонова **«100 самых популярных трюков в общении»**.',
      '---'
    ];
    let lastCat = '';
    TRICKS_DATA.forEach((t) => {
      if (t.category !== lastCat) {
        lastCat = t.category;
        parts.push(`## Категорія: ${lastCat}`);
      }
      parts.push(`### Трюк № ${t.number}. ${t.title}`);
      parts.push(`- **Рівень небезпеки:** \`${t.level}\``);
      if (t.tags && t.tags.length) parts.push(`- **Теги:** *${t.tags.join(', ')}*`);
      parts.push(`**Суть маніпуляції:**\n${t.description}`);
      parts.push(`> **Живий приклад:**\n> ${t.example}`);
      parts.push(`**Як розпізнати та захиститися:**\n${t.defense}`);
      parts.push('---');
    });
    return parts.join('\n\n');
  }

  function renderDocument(mdText) {
    const { html, toc } = parseMarkdown(mdText);
    contentEl.innerHTML = html;

    if (toc.length > 0) {
      tocEl.innerHTML = toc.map((item) =>
        `<a href="#${item.id}" class="md-toc-link">${escapeHtml(item.text)}</a>`
      ).join('');
    } else {
      tocEl.innerHTML = '<span class="md-toc-empty">Розділи відсутні</span>';
    }
  }

  // --- Load Markdown ---
  fetch(targetFile)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.text();
    })
    .then(renderDocument)
    .catch(() => {
      if (targetFile === 'tricks_100.md') {
        const fallback = buildFallbackFromData();
        if (fallback) {
          renderDocument(fallback);
          return;
        }
      }
      contentEl.innerHTML = `
        <div class="empty-state">
          <h2 class="empty-title">Не вдалося завантажити файл</h2>
          <p class="empty-text">Відкрийте сайт через локальний сервер або перегляньте вихідний файл напряму.</p>
          <a href="${escapeHtml(targetFile)}" class="btn-weighted btn-weighted--terracotta">Відкрити RAW .MD</a>
        </div>
      `;
    });
})();
