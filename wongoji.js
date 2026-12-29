// Interactive Korean manuscript paper (원고지) layout engine (20 cells per row)
window.Wongoji = (function () {
  const COLS = 20;

  function tokenizeParagraph(text) {
    // Returns array of cell objects: { text, kind: 'normal'|'indent'|'pair'|'shared', punctEnd? }
    const cells = [];
    // Always leave cell 0 blank as paragraph indentation (들여쓰기)
    cells.push({ text: '', kind: 'indent' });

    const clean = text.replace(/\r/g, '').trim();
    if (!clean) return cells;

    let i = 0;
    while (i < clean.length) {
      const ch = clean[i];

      // Collapse repeated spaces to one cell; skip leading space after indent
      if (ch === ' ') {
        if (cells.length % COLS !== 0 && cells[cells.length - 1]?.text !== ' ') {
          cells.push({ text: ' ', kind: 'normal' });
        }
        i++;
        continue;
      }

      // Two consecutive ASCII digits or Latin letters fit in one cell on Korean 원고지
      if (/[0-9A-Za-z]/.test(ch)) {
        const isDigit = /[0-9]/.test(ch);
        const re = isDigit ? /[0-9]/ : /[A-Za-z]/;
        let run = ch;
        let j = i + 1;
        while (j < clean.length && re.test(clean[j])) {
          run += clean[j];
          j++;
        }
        // Push pairs of 2 characters per cell
        for (let k = 0; k < run.length; k += 2) {
          const chunk = run.slice(k, k + 2);
          cells.push({ text: chunk, kind: chunk.length === 2 ? 'pair' : 'normal' });
        }
        i = j;
        continue;
      }

      // Closing quotes/brackets share the 20th cell if they land at the start of a new line
      if (/[.,’”)]/.test(ch)) {
        if (cells.length > 0 && cells.length % COLS === 0) {
          cells[cells.length - 1].punctEnd = ch;
          cells[cells.length - 1].kind = 'shared';
        } else {
          cells.push({ text: ch, kind: 'normal' });
        }
        i++;
        continue;
      }

      // Question/exclamation mark: occupies cell, followed by one empty cell unless end of line/text
      if (/[?!]/.test(ch)) {
        if (cells.length > 0 && cells.length % COLS === 0) {
          cells[cells.length - 1].punctEnd = ch;
          cells[cells.length - 1].kind = 'shared';
        } else {
          cells.push({ text: ch, kind: 'normal' });
        }
        if (i + 1 < clean.length && clean[i + 1] !== ' ' && cells.length % COLS !== 0) {
          cells.push({ text: ' ', kind: 'normal' });
        }
        i++;
        continue;
      }

      cells.push({ text: ch, kind: 'normal' });
      i++;
    }

    // Pad last row to full 20 cells
    const rem = cells.length % COLS;
    if (rem !== 0) {
      for (let p = 0; p < COLS - rem; p++) {
        cells.push({ text: '', kind: 'normal' });
      }
    }
    return cells;
  }

  function renderHtml(rawText) {
    const paragraphs = (rawText || '')
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);

    if (!paragraphs.length) {
      paragraphs.push('');
    }

    const allCells = [];
    paragraphs.forEach((p) => {
      const pCells = tokenizeParagraph(p);
      allCells.push(...pCells);
    });

    const rowCount = Math.max(1, Math.ceil(allCells.length / COLS));
    let html = '';
    for (let r = 0; r < rowCount; r++) {
      const slice = allCells.slice(r * COLS, (r + 1) * COLS);
      while (slice.length < COLS) slice.push({ text: '', kind: 'normal' });
      html += `<div class="wongoji-row-wrap"><div class="wongoji-row">`;
      slice.forEach((cell) => {
        const cls = ['wongoji-cell'];
        if (cell.kind === 'indent') cls.push('indent');
        if (cell.kind === 'pair') cls.push('pair');
        if (cell.kind === 'shared') cls.push('shared');
        const safeText = escapeHtml(cell.text === ' ' ? '' : cell.text);
        const punct = cell.punctEnd ? `<span class="punct-end">${escapeHtml(cell.punctEnd)}</span>` : '';
        html += `<div class="${cls.join(' ')}">${safeText}${punct}</div>`;
      });
      html += `</div><div class="wongoji-meta"><span>행 ${r + 1}</span><span>${(r + 1) * COLS}자</span></div></div>`;
    }
    return { html, cellCount: allCells.length, rows: rowCount };
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Raw Korean character count with spaces (standard TOPIK II counter metric)
  function countChars(text) {
    if (!text) return 0;
    return text.replace(/\r/g, '').replace(/\n+/g, '').length;
  }

  return { renderHtml, countChars, COLS };
})();
