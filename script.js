// script.js - Conversor psi <-> bar (con copiar y modo oscuro automático)
// - actualización en tiempo real mientras el usuario escribe (debounce 150ms)
// - acepta coma o punto decimal
// - redondeo a 3 decimales + tooltip/popup para precisión completa
// - evita loops de actualización y mantiene el foco del usuario
// - copia al portapapeles (botones) con confirmación accesible
// - accessible: labels, aria-live polite

(() => {
  const PSI_TO_BAR = 0.0689475729;
  const BAR_TO_PSI = 1 / PSI_TO_BAR; // ≈ 14.503773773

  const psiInput = document.getElementById('psi');
  const barInput = document.getElementById('bar');
  const announce = document.getElementById('announce');
  const swapBtn = document.getElementById('swapBtn');
  const precisionPopup = document.getElementById('precisionPopup');
  const toast = document.getElementById('toast');

  // control variables
  let suppress = null; // id of input being updated programmatically to avoid loop ('psi'|'bar'|null)
  let debounceTimer = null;
  const DEBOUNCE_MS = 150;
  const DECIMALS = 3;

  // helpers
  function normalizeNumberString(s) {
    if (typeof s !== 'string') return '';
    return s.trim().replace(',', '.');
  }

  function parseUserNumber(s) {
    const norm = normalizeNumberString(s);
    if (norm === '') return null;
    const n = Number(norm);
    if (!isFinite(n)) return NaN;
    return n;
  }

  function formatRounded(n) {
    // handle very small/large values gracefully
    return Number(n).toFixed(DECIMALS);
  }

  function formatFull(n) {
    // precise representation (up to 12 significant digits), strip trailing zeros
    return Number(n).toPrecision(12).replace(/(?:\.0+|(\.\d+?)0+)$/,'$1');
  }

  function setAriaAnnouncement(text) {
    announce.textContent = text;
  }

  // toast
  let toastTimer = null;
  function showToast(message) {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    toast.textContent = message;
    toast.style.display = 'block';
    toast.setAttribute('aria-hidden', 'false');
    toastTimer = setTimeout(() => {
      toast.style.display = 'none';
      toast.setAttribute('aria-hidden', 'true');
    }, 2200);
  }

  // main conversion
  function convertFrom(sourceId) {
    const source = sourceId === 'psi' ? psiInput : barInput;
    const target = sourceId === 'psi' ? barInput : psiInput;
    const raw = source.value;

    if (raw.trim() === '') {
      // empty -> clear target
      suppress = target.id;
      target.value = '';
      target.removeAttribute('title');
      suppress = null;
      setAriaAnnouncement('Campos vacíos');
      return;
    }

    const parsed = parseUserNumber(raw);

    if (!isFinite(parsed) || parsed < 0) {
      suppress = target.id;
      target.value = '—';
      target.setAttribute('title', '');
      suppress = null;
      setAriaAnnouncement('Valor no válido');
      return;
    }

    let result;
    if (sourceId === 'psi') {
      result = parsed * PSI_TO_BAR;
    } else {
      result = parsed * BAR_TO_PSI;
    }

    const rounded = formatRounded(result);
    const full = formatFull(result);

    // update target without causing loop
    suppress = target.id;
    // preserve selection/cursor in source, but target update is programmatic
    target.value = rounded;
    target.setAttribute('title', full); // tooltip on hover
    suppress = null;

    setAriaAnnouncement(`${rounded} ${target.id}`);
  }

  // debounce wrapper
  function scheduleConvert(sourceId) {
    if (suppress === sourceId) return; // being updated programmatically; ignore
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      convertFrom(sourceId);
    }, DEBOUNCE_MS);
  }

  // event listeners for user input
  psiInput.addEventListener('input', (e) => {
    // if programmatic update, ignore
    if (suppress === 'psi') {
      // stop further handling
      return;
    }
    scheduleConvert('psi');
  });

  barInput.addEventListener('input', (e) => {
    if (suppress === 'bar') return;
    scheduleConvert('bar');
  });

  // Swap button: interchange values and focus
  swapBtn.addEventListener('click', () => {
    const psiVal = psiInput.value;
    const barVal = barInput.value;

    // swap raw values safely
    suppress = 'psi';
    psiInput.value = barVal;
    psiInput.setAttribute('title', barInput.getAttribute('title') || '');
    suppress = 'bar';
    barInput.value = psiVal;
    barInput.setAttribute('title', psiInput.getAttribute('title') || '');

    setTimeout(() => { suppress = null; }, 10);

    // trigger conversion from currently focused field if any, else from psi
    const active = document.activeElement;
    if (active === psiInput) scheduleConvert('psi');
    else if (active === barInput) scheduleConvert('bar');
    else scheduleConvert('psi');
  });

  // precision info popup (works on mobile via click)
  document.querySelectorAll('.info-btn').forEach(btn => {
    btn.addEventListener('click', (ev) => {
      const forId = btn.getAttribute('data-for');
      const input = document.getElementById(forId);
      const full = input.getAttribute('title');
      if (!full) return showPopup(btn, 'No hay valor válido');

      showPopup(btn, full + (forId === 'psi' ? ' psi' : ' bar'));
    });
  });

  // copy buttons
  document.querySelectorAll('.copy-btn').forEach(btn => {
    btn.addEventListener('click', async (ev) => {
      const forId = btn.getAttribute('data-for');
      const input = document.getElementById(forId);
      const val = input.value;

      if (!val || val.trim() === '' || val === '—') {
        showToast('Nada para copiar');
        return;
      }

      try {
        // prefer full precision if available in title; otherwise copy displayed value
        const full = input.getAttribute('title');
        const toCopy = (full && full !== '') ? full : val;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(String(toCopy));
        } else {
          // fallback
          const ta = document.createElement('textarea');
          ta.value = String(toCopy);
          ta.setAttribute('readonly', '');
          ta.style.position = 'absolute';
          ta.style.left = '-9999px';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
        }
        showToast('Copiado al portapapeles');
        setAriaAnnouncement(`Valor copiado ${forId}`);
      } catch (err) {
        console.error('copy failed', err);
        showToast('No se pudo copiar');
      }
    });
  });

  // show popup near element
  function showPopup(anchorEl, text) {
    precisionPopup.style.display = 'block';
    precisionPopup.setAttribute('aria-hidden', 'false');
    precisionPopup.textContent = text;

    // position
    const rect = anchorEl.getBoundingClientRect();
    const popupRect = precisionPopup.getBoundingClientRect();
    const top = Math.min(window.innerHeight - popupRect.height - 12, rect.bottom + 8);
    const left = Math.min(window.innerWidth - popupRect.width - 12, rect.left);
    precisionPopup.style.top = `${top}px`;
    precisionPopup.style.left = `${left}px`;

    // hide on next click outside or after 6s
    const onDocClick = (ev) => {
      if (!precisionPopup.contains(ev.target) && ev.target !== anchorEl) {
        hidePopup();
        document.removeEventListener('click', onDocClick);
      }
    };
    document.addEventListener('click', onDocClick);

    setTimeout(hidePopup, 6000);
  }

  function hidePopup() {
    precisionPopup.style.display = 'none';
    precisionPopup.setAttribute('aria-hidden', 'true');
  }

  // keep basic keyboard accessibility: pressing 'Escape' closes popups
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      hidePopup();
      // hide toast immediately
      if (toast) { toast.style.display = 'none'; }
    }
  });

  // initial accessibility announcement
  setAriaAnnouncement('Conversor listo. Escribe un valor en psi o en bar.');

})();
