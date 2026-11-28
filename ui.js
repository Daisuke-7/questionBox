// ページ表示時のフェードインアニメーション
document.addEventListener('DOMContentLoaded', () => {
  const container = document.querySelector('.container');
  if (container) {
    requestAnimationFrame(() => {
      container.classList.add('is-visible');
    });
  }

  // パスワード表示・非表示切り替えの初期化
  const toggleBtn = document.getElementById('toggle-pass');
  const passInput = document.getElementById('passcode-input');
  if (toggleBtn && passInput) {
    toggleBtn.addEventListener('click', () => {
      const isPassword = passInput.type === 'password';
      passInput.type = isPassword ? 'text' : 'password';
      toggleBtn.textContent = isPassword ? '隠す' : '表示';
    });
  }

  // テキストエリアの文字数カウンター初期化
  const contentInput = document.getElementById('content');
  const charCount = document.getElementById('char-count');
  if (contentInput && charCount) {
    const updateCount = () => {
      charCount.textContent = `${contentInput.value.length} 文字`;
    };
    contentInput.addEventListener('input', updateCount);
    updateCount();
  }
});

// トースト通知を表示する関数
export function showToast(message) {
  let toast = document.getElementById('app-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'app-toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('is-visible');

  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => {
    toast.classList.remove('is-visible');
  }, 3000);
}