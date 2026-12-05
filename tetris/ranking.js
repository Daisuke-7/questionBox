import { supabase, requireLogin } from '../auth.js';

await requireLogin();

const modal = document.getElementById('rankingModal');
const listEl = document.getElementById('rankingList');
const MEDALS = ['🥇', '🥈', '🥉'];

function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

async function openRanking() {
  modal.hidden = false;
  listEl.innerHTML = '<li class="ranking-empty">読み込み中...</li>';

  const { data, error } = await supabase.rpc('get_tetris_ranking');
  if (error) {
    listEl.innerHTML = `<li class="ranking-empty">読み込みに失敗しました</li>`;
    return;
  }
  if (!data || !data.length) {
    listEl.innerHTML = '<li class="ranking-empty">まだ記録がありません。一番乗りを目指そう！</li>';
    return;
  }

  listEl.innerHTML = data.map((row) => `
    <li class="${row.is_me ? 'is-me' : ''}">
      <span class="rank-no">${MEDALS[row.rank_no - 1] ?? row.rank_no}</span>
      <span class="rank-name">${esc(row.nickname)}</span>
      <span class="rank-score">${Number(row.score).toLocaleString('ja-JP')}</span>
    </li>
  `).join('');
}

document.getElementById('rankingBtn').addEventListener('click', openRanking);
document.getElementById('rankingClose').addEventListener('click', () => { modal.hidden = true; });

// tetris.js から呼ばれる：スコア送信（自己ベストのときだけ更新される）
window.tetrisRanking = {
  async submit(score) {
    const { data, error } = await supabase.rpc('submit_tetris_score', { p_score: score });
    if (error) return { ok: false };
    return { ok: true, improved: data === true };
  }
};
