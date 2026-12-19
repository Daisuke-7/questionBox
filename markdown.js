// Markdown → 安全なHTML。投稿本文の表示と、入力欄のプレビューで使う。
// ライブラリが読み込めない場合は、普通の文章（改行のみ）として表示する。
let marked = null;
let purify = null;

try {
  const [m, p] = await Promise.all([
    import('https://esm.sh/marked@12.0.2'),
    import('https://esm.sh/dompurify@3.1.6')
  ]);
  marked = m.marked;
  purify = p.default;
  // リンクは新しいタブで開く
  purify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A') {
      node.setAttribute('target', '_blank');
      node.setAttribute('rel', 'noopener noreferrer nofollow');
    }
  });
} catch (e) {
  console.warn('Markdownライブラリを読み込めませんでした。通常の文章として表示します。', e);
}

const esc = (s) => String(s ?? '')
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&#039;');

export function renderMarkdown(src) {
  const text = String(src ?? '');
  if (!marked || !purify) return esc(text).replaceAll('\n', '<br>');
  try {
    const raw = marked.parse(text, { gfm: true, breaks: true });
    return purify.sanitize(raw, {
      // 画像・埋め込み・フォーム類は使えない（容量節約と安全のため）
      FORBID_TAGS: ['img', 'picture', 'source', 'video', 'audio', 'iframe', 'object', 'embed',
                    'form', 'input', 'button', 'select', 'textarea', 'style', 'svg', 'math'],
      FORBID_ATTR: ['style']
    });
  } catch (e) {
    return esc(text).replaceAll('\n', '<br>');
  }
}

// 一覧の冒頭表示などに使う、記号を除いた文章
export function markdownToPlain(src) {
  const div = document.createElement('div');
  div.innerHTML = renderMarkdown(src);
  return (div.textContent || '').replace(/\s+/g, ' ').trim();
}

// 入力欄の下に、Markdownのヒントと「プレビュー」ボタンを付ける
export function attachMarkdownPreview(textarea) {
  if (!textarea) return;
  const tools = document.createElement('div');
  tools.className = 'md-tools';
  tools.innerHTML = `
    <div class="md-tools-row">
      <span class="md-hint">Markdownで書けます（<code>**太字**</code> <code>- 箇条書き</code> <code>&gt; 引用</code> など）</span>
      <button type="button" class="mini-btn md-preview-btn">プレビュー</button>
    </div>
    <div class="md-preview markdown-body" hidden></div>`;

  const footer = textarea.nextElementSibling?.classList.contains('textarea-footer')
    ? textarea.nextElementSibling : textarea;
  footer.insertAdjacentElement('afterend', tools);

  const btn = tools.querySelector('.md-preview-btn');
  const box = tools.querySelector('.md-preview');
  const update = () => {
    box.innerHTML = textarea.value.trim()
      ? renderMarkdown(textarea.value)
      : '<span class="md-empty">（まだ何も入力されていません）</span>';
  };
  btn.addEventListener('click', () => {
    const opening = box.hidden;
    box.hidden = !opening;
    btn.textContent = opening ? 'プレビューを閉じる' : 'プレビュー';
    if (opening) update();
  });
  textarea.addEventListener('input', () => { if (!box.hidden) update(); });
}
