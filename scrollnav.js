// 画面右下の「一番上へ」「一番下へ」ボタン。
// 使いたいページで <script type="module" src="scrollnav.js"></script> を読み込むだけで表示される。
// スタイルもこのファイルの中で注入する（色はstyle.cssの変数に従うので、ダークモードにも対応）。

const style = document.createElement('style');
style.textContent = `
  .scroll-nav {
    position: fixed;
    right: 14px;
    bottom: calc(var(--tabbar-h, 64px) + env(safe-area-inset-bottom, 0px) + 16px);
    z-index: 800;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .scroll-nav-btn {
    width: 44px;
    height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    font-size: 1rem;
    line-height: 1;
    color: var(--text-sub, #64748b);
    background: var(--card-bg, #ffffff);
    border: 1.5px solid var(--border, #e2e8f0);
    border-radius: 50%;
    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.15);
    cursor: pointer;
    transition: opacity 0.2s ease, transform 0.1s ease;
    -webkit-tap-highlight-color: transparent;
  }
  .scroll-nav-btn:active { transform: scale(0.94); }
  .scroll-nav-btn.is-dim { opacity: 0.35; }
`;
document.head.appendChild(style);

const nav = document.createElement('div');
nav.className = 'scroll-nav';
nav.innerHTML = `
  <button type="button" class="scroll-nav-btn" id="scroll-top-btn" aria-label="一番上へ" title="一番上へ">▲</button>
  <button type="button" class="scroll-nav-btn" id="scroll-bottom-btn" aria-label="一番下へ" title="一番下へ">▼</button>`;
document.body.appendChild(nav);

const topBtn = document.getElementById('scroll-top-btn');
const bottomBtn = document.getElementById('scroll-bottom-btn');
const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const behavior = reduceMotion ? 'auto' : 'smooth';

const pageHeight = () => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);

topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior }));
bottomBtn.addEventListener('click', () => window.scrollTo({ top: pageHeight(), behavior }));

// すでに一番上／一番下にいるときは、そのボタンを薄くする（押しても害はない）
function refresh() {
  const y = window.scrollY;
  topBtn.classList.toggle('is-dim', y < 40);
  bottomBtn.classList.toggle('is-dim', window.innerHeight + y >= pageHeight() - 40);
}

window.addEventListener('scroll', refresh, { passive: true });
window.addEventListener('resize', refresh);
// 投稿の読み込みなどでページの高さが変わったときも更新する
new ResizeObserver(refresh).observe(document.body);
refresh();
