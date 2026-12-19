// 全ページ共通の下部タブバー。各ページで <script type="module" src="tabbar.js"> を読み込むだけで表示される。
// スタイルもこのファイル内で注入するので、style.css のキャッシュに左右されない。

const TABS = [
  { id: 'home',   href: 'home.html',     icon: '🏠', label: 'ホーム' },
  { id: 'board',  href: 'question.html', icon: '📮', label: '掲示板' },
  { id: 'leader', href: 'leader.html',   icon: '💭', label: 'リーダーの<br>ひとりごと' },
  { id: 'mypage', href: 'mypage.html',   icon: '👤', label: 'マイページ' }
];

// ページ（ファイル名）→ どのタブを選択状態にするか
const TAB_OF_PAGE = {
  'home.html': 'home',
  'question.html': 'board',
  'thread.html': 'board',
  'leader.html': 'leader',
  'mypage.html': 'mypage',
  'profile.html': 'mypage',
  'members.html': 'mypage',
  'about.html': 'mypage',
  'tetris.html': 'mypage'
};

const page = location.pathname.split('/').pop();
const activeId = TAB_OF_PAGE[page];
const isDark = document.body.dataset.tabbar === 'dark';

const style = document.createElement('style');
style.textContent = `
  :root { --tabbar-h: 64px; }
  .app-tabbar {
    position: fixed; left: 0; right: 0; bottom: 0; z-index: 900;
    background: rgba(255, 255, 255, 0.97);
    border-top: 1px solid #e2e8f0;
    padding-bottom: env(safe-area-inset-bottom, 0px);
  }
  .app-tabbar-inner { display: flex; max-width: 600px; margin: 0 auto; }
  .app-tab {
    flex: 1; min-height: var(--tabbar-h);
    display: flex; flex-direction: column; align-items: center; justify-content: flex-start;
    gap: 2px; padding: 7px 2px 6px;
    text-decoration: none; text-align: center;
    color: #94a3b8;
    font-family: 'Noto Sans JP', sans-serif; font-size: 10px; font-weight: 500; line-height: 1.25;
    -webkit-tap-highlight-color: transparent;
  }
  .app-tab-icon { position: relative; display: inline-block; font-size: 20px; line-height: 1.2; }
  .app-tab-badge {
    position: absolute; top: -4px; right: -12px;
    min-width: 16px; height: 16px; padding: 0 4px;
    font-family: 'Noto Sans JP', sans-serif; font-size: 10px; font-weight: 700; line-height: 16px;
    color: #ffffff; text-align: center; background: #ef4444; border-radius: 999px;
  }
  .app-tab[aria-current="page"] { color: #4f46e5; font-weight: 700; box-shadow: inset 0 2px 0 #4f46e5; }
  .app-tab:active { background: #eef2ff; }
  .app-tabbar.is-dark { background: #0f172a; border-top-color: #334155; }
  .app-tabbar.is-dark .app-tab { color: #64748b; }
  .app-tabbar.is-dark .app-tab[aria-current="page"] { color: #38bdf8; box-shadow: inset 0 2px 0 #38bdf8; }
  .app-tabbar.is-dark .app-tab:active { background: #1e293b; }
  html[data-theme="dark"] .app-tabbar { background: #0f172a; border-top-color: #334155; }
  html[data-theme="dark"] .app-tab { color: #64748b; }
  html[data-theme="dark"] .app-tab[aria-current="page"] { color: #a5b4fc; box-shadow: inset 0 2px 0 #818cf8; }
  html[data-theme="dark"] .app-tab:active { background: #1e293b; }
  body.has-tabbar { padding-bottom: calc(var(--tabbar-h) + env(safe-area-inset-bottom, 0px) + 24px); }
  body.has-tabbar .toast { bottom: calc(var(--tabbar-h) + env(safe-area-inset-bottom, 0px) + 16px); }
`;
document.head.appendChild(style);

const nav = document.createElement('nav');
nav.className = 'app-tabbar' + (isDark ? ' is-dark' : '');
nav.setAttribute('aria-label', 'メインメニュー');
nav.innerHTML = `<div class="app-tabbar-inner">${TABS.map((t) => `
  <a class="app-tab" href="${new URL(t.href, import.meta.url).href}"${t.id === activeId ? ' aria-current="page"' : ''}>
    <span class="app-tab-icon">${t.icon}</span>
    <span class="app-tab-label">${t.label}</span>
  </a>`).join('')}</div>`;
document.body.appendChild(nav);

// ホームタブの未読バッジ（お知らせの未読件数）。ページ側から window.updateTabbarBadge() で更新できる
const homeIcon = nav.querySelector('.app-tab-icon');
window.updateTabbarBadge = async () => {
  try {
    const { supabase } = await import('./auth.js');
    const { count, error } = await supabase
      .from('board_notifications')
      .select('id', { count: 'exact', head: true })
      .is('read_at', null);
    if (error) return;
    homeIcon.querySelector('.app-tab-badge')?.remove();
    if (count > 0) {
      homeIcon.insertAdjacentHTML('beforeend', `<span class="app-tab-badge">${count > 99 ? '99+' : count}</span>`);
    }
  } catch { /* 取得に失敗してもタブバーは普通に使える */ }
};
window.updateTabbarBadge();

// ダークなゲーム画面などは、ページ側で余白を調整する（body余白は足さない）
if (!isDark) document.body.classList.add('has-tabbar');
