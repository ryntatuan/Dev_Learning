import { DOM_TEMPLATES } from '../data/exercises/day21_30.js';

let cachedCountriesScript = null;

async function getCountriesScript() {
  if (cachedCountriesScript !== null) return cachedCountriesScript;
  try {
    const res = await fetch('./content/data/countries_data.js');
    if (res.ok) {
      cachedCountriesScript = await res.text();
      return cachedCountriesScript;
    }
  } catch (err) {
    console.warn('Could not load countries_data.js:', err);
  }
  cachedCountriesScript = '';
  return '';
}

export function createDomPreviewView({ onSaveDomCode }) {
  const titleEl = document.getElementById('dom-studio-title');
  const descEl = document.getElementById('dom-studio-desc');
  const codeTabs = Array.from(document.querySelectorAll('.dom-code-tab'));
  const editorEl = document.getElementById('dom-code-editor');
  const lineNumbersEl = document.getElementById('dom-line-numbers');
  const runBtn = document.getElementById('dom-run-btn');
  const resetBtn = document.getElementById('dom-reset-btn');
  const clearConsoleBtn = document.getElementById('dom-clear-console-btn');
  const iframeEl = document.getElementById('dom-preview-iframe');
  const consoleEl = document.getElementById('dom-preview-console');

  let currentDay = 21;
  let activeLang = 'js';
  let buffers = { html: '', css: '', js: '' };
  let activeRunToken = 0;

  function updateLineNumbers() {
    const lines = (editorEl.value || '').split('\n').length;
    lineNumbersEl.textContent = Array.from({ length: lines }, (_, i) => i + 1).join('\n');
  }

  function switchLang(lang) {
    buffers[activeLang] = editorEl.value;
    activeLang = lang;
    codeTabs.forEach((b) => b.classList.toggle('active', b.dataset.lang === lang));
    editorEl.value = buffers[lang] || '';
    updateLineNumbers();
  }

  codeTabs.forEach((btn) => {
    btn.addEventListener('click', () => switchLang(btn.dataset.lang));
  });

  let saveTimer = null;
  editorEl?.addEventListener('input', () => {
    buffers[activeLang] = editorEl.value;
    updateLineNumbers();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      onSaveDomCode?.(currentDay, { ...buffers });
    }, 300);
  });

  editorEl?.addEventListener('scroll', () => {
    lineNumbersEl.scrollTop = editorEl.scrollTop;
  });

  editorEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const s = editorEl.selectionStart;
      const end = editorEl.selectionEnd;
      editorEl.value = editorEl.value.slice(0, s) + '  ' + editorEl.value.slice(end);
      editorEl.selectionStart = editorEl.selectionEnd = s + 2;
      buffers[activeLang] = editorEl.value;
      updateLineNumbers();
    } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      runPreview();
    }
  });

  runBtn?.addEventListener('click', runPreview);

  resetBtn?.addEventListener('click', () => {
    const tpl = DOM_TEMPLATES[currentDay];
    if (!tpl) return;
    buffers = { html: tpl.html, css: tpl.css, js: tpl.js };
    editorEl.value = buffers[activeLang];
    updateLineNumbers();
    onSaveDomCode?.(currentDay, null);
    runPreview();
  });

  clearConsoleBtn?.addEventListener('click', () => {
    consoleEl.innerHTML = '<div class="console-placeholder">Console cleared.</div>';
  });

  window.addEventListener('message', (event) => {
    const msg = event.data;
    if (!msg || msg.source !== 'js-hub-dom-preview' || msg.token !== activeRunToken) return;
    const placeholder = consoleEl.querySelector('.console-placeholder');
    if (placeholder) placeholder.remove();

    const line = document.createElement('div');
    line.className = `console-line ${msg.level || 'log'}`;
    line.textContent = msg.text;
    consoleEl.appendChild(line);
    consoleEl.scrollTop = consoleEl.scrollHeight;
  });

  async function runPreview() {
    const tpl = DOM_TEMPLATES[currentDay];
    if (!tpl) return;
    buffers[activeLang] = editorEl.value;
    const token = ++activeRunToken;
    consoleEl.innerHTML = '<div class="console-placeholder">Preview updated.</div>';

    let dataScript = '';
    if (tpl.needsCountriesData) {
      dataScript = await getCountriesScript();
    }

    const safeJs = (buffers.js || '').replace(/<\/script>/gi, '<\\/script>');
    const safeData = dataScript.replace(/<\/script>/gi, '<\\/script>');

    const srcdoc = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8" />
<style>${buffers.css || ''}</style>
</head>
<body>
${buffers.html || ''}
<script>
(function() {
  const token = ${token};
  const send = (level, args) => {
    const text = args.map((a) => {
      if (typeof a === 'string') return a;
      try { return JSON.stringify(a); } catch { return String(a); }
    }).join(' ');
    window.parent.postMessage({ source: 'js-hub-dom-preview', token, level, text }, '*');
  };
  console.log = (...a) => send('log', a);
  console.warn = (...a) => send('warn', a);
  console.error = (...a) => send('error', a);
  window.addEventListener('error', (e) => send('error', [e.message || 'Runtime Error']));
})();
</script>
${safeData ? `<script>${safeData}</script>` : ''}
<script>
try {
${safeJs}
} catch (err) {
  console.error(err && err.message ? err.name + ': ' + err.message : String(err));
}
</script>
</body>
</html>`;

    iframeEl.srcdoc = srcdoc;
  }

  function renderDomStudio(lesson, state) {
    const tpl = DOM_TEMPLATES[lesson.day];
    if (!tpl) return;

    currentDay = lesson.day;
    titleEl.textContent = `Day ${String(lesson.day).padStart(2, '0')} Live Studio — ${tpl.title}`;
    descEl.textContent = tpl.description;

    const saved = state.savedCode?.[`day${lesson.day}-dom`];
    buffers = saved && typeof saved === 'object'
      ? { html: saved.html || tpl.html, css: saved.css || tpl.css, js: saved.js || tpl.js }
      : { html: tpl.html, css: tpl.css, js: tpl.js };

    activeLang = 'js';
    codeTabs.forEach((b) => b.classList.toggle('active', b.dataset.lang === 'js'));
    editorEl.value = buffers.js;
    updateLineNumbers();
    runPreview();
  }

  return { renderDomStudio };
}
