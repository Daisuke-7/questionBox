// 投票（掲示板のお題・コメントに付ける）の共通処理
import { supabase } from './auth.js';

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 6; // DB側の上限（polls.sql）と同じ値にしておく

const esc = (s) => String(s ?? '')
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&#039;');

// ---- 投稿フォーム側：「投票を追加」ボタンと選択肢の入力欄 ----
// beforeEl の直前に差し込む。戻り値の getOptions() は、投票を付けないときは null
export function attachPollEditor(beforeEl) {
  const wrap = document.createElement('div');
  wrap.className = 'poll-editor';
  wrap.innerHTML = `
    <button type="button" class="mini-btn poll-toggle">📊 投票を追加</button>
    <div class="poll-fields" hidden>
      <p class="poll-fields-title">投票の選択肢（${MIN_OPTIONS}〜${MAX_OPTIONS}個）</p>
      <div class="poll-inputs"></div>
      <button type="button" class="mini-btn poll-add">＋ 選択肢を追加</button>
    </div>`;
  beforeEl.insertAdjacentElement('beforebegin', wrap);

  const toggle = wrap.querySelector('.poll-toggle');
  const fields = wrap.querySelector('.poll-fields');
  const inputs = wrap.querySelector('.poll-inputs');
  const addBtn = wrap.querySelector('.poll-add');

  const sync = () => {
    const rows = [...inputs.querySelectorAll('.poll-input-row')];
    rows.forEach((r, i) => {
      r.querySelector('input').placeholder = `選択肢 ${i + 1}`;
      r.querySelector('.poll-remove').hidden = rows.length <= MIN_OPTIONS;
    });
    addBtn.hidden = rows.length >= MAX_OPTIONS;
  };
  const addInput = () => {
    const row = document.createElement('div');
    row.className = 'poll-input-row';
    row.innerHTML = `<input type="text" maxlength="50" autocomplete="off" />
      <button type="button" class="poll-remove" aria-label="この選択肢を削除">×</button>`;
    inputs.appendChild(row);
    sync();
  };
  const open = () => {
    fields.hidden = false;
    toggle.textContent = '📊 投票をやめる';
    if (!inputs.children.length) { addInput(); addInput(); }
  };
  const close = () => {
    fields.hidden = true;
    toggle.textContent = '📊 投票を追加';
  };

  toggle.addEventListener('click', () => (fields.hidden ? open() : close()));
  addBtn.addEventListener('click', () => {
    addInput();
    inputs.lastElementChild.querySelector('input').focus();
  });
  inputs.addEventListener('click', (e) => {
    const rm = e.target.closest('.poll-remove');
    if (rm) { rm.parentElement.remove(); sync(); }
  });

  return {
    getOptions() {
      if (fields.hidden) return null;
      return [...inputs.querySelectorAll('input')].map((i) => i.value.trim()).filter(Boolean);
    },
    reset() {
      inputs.innerHTML = '';
      close();
    }
  };
}

export function validatePollOptions(opts) {
  if (opts.length < MIN_OPTIONS) return `投票の選択肢は${MIN_OPTIONS}個以上入力してください`;
  if (new Set(opts).size !== opts.length) return '同じ選択肢が重複しています';
  return '';
}

// 投稿のあとに呼ぶ（kind: 'topic' | 'comment'）
export async function createPoll(kind, targetId, options) {
  const { error } = await supabase.rpc('create_board_poll', {
    p_kind: kind, p_target: targetId, p_options: options
  });
  return { ok: !error, error };
}

// ---- 表示側 ----
// お題ページ内の投票を、まとめて取得する。キーは 'topic:<ID>' / 'comment:<ID>'
export async function fetchPolls(questionId) {
  const map = new Map();
  const { data, error } = await supabase.rpc('get_board_polls', { p_question_id: questionId });
  if (error) return map;
  for (const r of data || []) {
    const key = r.topic_id != null ? `topic:${r.topic_id}` : `comment:${r.comment_id}`;
    if (!map.has(key)) map.set(key, { id: r.poll_id, key, options: [], total: 0 });
    const p = map.get(key);
    p.options.push({ id: r.option_id, label: r.label, votes: r.votes, mine: r.is_mine });
    p.total += r.votes;
  }
  return map;
}

export function pollHtml(poll) {
  if (!poll) return '';
  const rows = poll.options.map((o) => {
    const pct = poll.total ? Math.round((o.votes / poll.total) * 100) : 0;
    return `
      <button type="button" class="poll-option${o.mine ? ' is-mine' : ''}" data-act="vote"
              data-poll="${poll.id}" data-option="${o.id}" aria-pressed="${o.mine}">
        <span class="poll-bar" style="width:${pct}%"></span>
        <span class="poll-option-label">${o.mine ? '✔ ' : ''}${esc(o.label)}</span>
        <span class="poll-option-count">${o.votes}票（${pct}%）</span>
      </button>`;
  }).join('');
  return `
    <div class="poll" data-poll-key="${esc(poll.key)}">
      <div class="poll-head">📊 投票<span class="poll-total">${poll.total}票</span></div>
      ${rows}
      <p class="poll-note">選ぶと投票できます。もう一度押すと取り消し、別の選択肢を押すと変更できます。</p>
    </div>`;
}

export async function vote(pollId, optionId) {
  const { error } = await supabase.rpc('vote_board_poll', { p_poll_id: pollId, p_option_id: optionId });
  return !error;
}
