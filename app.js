const inputEl = document.getElementById('input-text');
const pasteBtn = document.getElementById('paste-btn');
const clearBtn = document.getElementById('clear-btn');
const resultBox = document.getElementById('result-box');
const resultList = document.getElementById('result-list');
const countBadge = document.getElementById('count-badge');
const copyBtn = document.getElementById('copy-btn');
const openBtn = document.getElementById('open-btn');
const statusMsg = document.getElementById('status-msg');

function toReviewsUrl(rawUrl) {
  let u;
  try {
    u = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (!/(^|\.)2gis\.[a-z]{2,}$/i.test(u.hostname)) return null;

  // Strip query, hash, trailing slash
  let path = u.pathname.replace(/\/+$/, '');
  // Remove existing /tab/... suffix if present
  path = path.replace(/\/tab\/[^/]+$/i, '');
  // Remove trailing coordinates like /74.619511,42.854824 or /74.619511%2C42.854824
  path = path.replace(/\/-?\d+(?:\.\d+)?(?:,|%2C)-?\d+(?:\.\d+)?$/i, '');
  // Clean any extra trailing slash
  path = path.replace(/\/+$/, '');

  return `${u.origin}${path}/tab/reviews`;
}

function extract2GisReviews(text) {
  const matches = text.match(/https?:\/\/[^\s<>"']+/gi) || [];
  const seen = new Set();
  const out = [];
  for (const m of matches) {
    const cleaned = m.replace(/[),.;!?]+$/, '');
    const converted = toReviewsUrl(cleaned);
    if (converted && !seen.has(converted)) {
      seen.add(converted);
      out.push(converted);
    }
  }
  return out;
}

let currentLinks = [];

function updateResult() {
  currentLinks = extract2GisReviews(inputEl.value);
  statusMsg.textContent = '';

  if (!currentLinks.length) {
    resultBox.classList.add('hidden');
    resultList.innerHTML = '';
    return;
  }

  resultBox.classList.remove('hidden');
  if (currentLinks.length > 1) {
    countBadge.textContent = `${currentLinks.length} ссылок`;
    countBadge.classList.remove('hidden');
    copyBtn.textContent = '📄 Скопировать все';
    openBtn.classList.add('hidden');
  } else {
    countBadge.classList.add('hidden');
    copyBtn.textContent = '📄 Скопировать';
    openBtn.href = currentLinks[0];
    openBtn.classList.remove('hidden');
  }

  resultList.innerHTML = '';
  for (const link of currentLinks) {
    const a = document.createElement('a');
    a.className = 'result-link';
    a.href = link;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = link;
    resultList.appendChild(a);
  }
}

inputEl.addEventListener('input', updateResult);

pasteBtn.addEventListener('click', async () => {
  try {
    const clip = await navigator.clipboard.readText();
    if (clip) {
      inputEl.value = clip;
      updateResult();
    } else {
      statusMsg.textContent = 'Буфер обмена пуст';
    }
  } catch {
    inputEl.focus();
    statusMsg.textContent = 'Нажми в поле и вставь вручную (браузер не дал доступ к буферу)';
  }
});

clearBtn.addEventListener('click', () => {
  inputEl.value = '';
  updateResult();
  inputEl.focus();
});

copyBtn.addEventListener('click', async () => {
  if (!currentLinks.length) return;
  const textToCopy = currentLinks.join('\n');
  try {
    await navigator.clipboard.writeText(textToCopy);
    statusMsg.textContent = '✅ Скопировано в буфер обмена!';
  } catch {
    const ta = document.createElement('textarea');
    ta.value = textToCopy;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    statusMsg.textContent = '✅ Скопировано в буфер обмена!';
  }
});
