// 質問箱のタグ定義（タグを増やす・名前を変えるときはここと tags.sql を変更）
export const QUESTION_TAGS = ['質問', 'タスク', '相談事', '報告連絡', 'アイデア共有', '雑談'];

// タグの小さなラベル（色はstyle.cssの .tag-0 〜 .tag-5）
export const tagChipHtml = (tag) => {
  const i = QUESTION_TAGS.indexOf(tag);
  return i < 0 ? '' : `<span class="tag-chip tag-${i}">${tag}</span>`;
};

// <select> の中身。先頭は「タグなし」
export const tagOptionsHtml = (selected = '') =>
  ['', ...QUESTION_TAGS]
    .map((t) => `<option value="${t}"${t === (selected || '') ? ' selected' : ''}>${t || 'タグなし'}</option>`)
    .join('');
