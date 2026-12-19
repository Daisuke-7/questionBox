// ライト／ダーク／端末に合わせる のテーマ切り替え。
// <head> で同期的に読み込み、画面が表示される前に適用する（ちらつき防止）。
(function () {
  var KEY = 'theme';
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function getMode() {
    try { return localStorage.getItem(KEY) || 'light'; } catch (e) { return 'light'; }
  }

  function apply(mode) {
    var dark = mode === 'dark' || (mode === 'auto' && mq && mq.matches);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  }

  apply(getMode());

  window.getThemeMode = getMode;
  window.setTheme = function (mode) {
    try { localStorage.setItem(KEY, mode); } catch (e) { /* 保存できなくても切り替えは有効 */ }
    apply(mode);
  };

  // 「端末に合わせる」のとき、端末側の設定変更にも追従する
  if (mq && mq.addEventListener) {
    mq.addEventListener('change', function () {
      if (getMode() === 'auto') apply('auto');
    });
  }
})();
