import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://isknssihihblbirzzkjp.supabase.co';
const SUPABASE_KEY = 'sb_publishable_dP_9Idmt5EROU8pruPrshw_tOnEeLw9';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// auth.js と同じ場所の index.html（tetris/ などのサブフォルダからでも正しく戻れる）
const LOGIN_URL = new URL('index.html', import.meta.url).href;

// ログイン済みならセッションを返す。未ログインならログイン画面へ飛ばす
export async function requireLogin() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    location.replace(LOGIN_URL);
    return null;
  }
  return session;
}

export async function logout() {
  await supabase.auth.signOut();
  location.replace(LOGIN_URL);
}

// 自分のニックネームを取得（未設定ならnull）
export async function getMyNickname() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase
    .from('profiles')
    .select('nickname')
    .eq('id', user.id)
    .maybeSingle();
  return data?.nickname ?? null;
}

// 送信ボタン近くの「ニックネームを表示する」トグルを初期化。
// 戻り値：現在トグルがONかどうかを返す関数（.reset() で基本のオンに戻せる）
export async function setupNameToggle() {
  const box = document.getElementById('show-name');
  const hint = document.getElementById('name-hint');
  const nick = await getMyNickname();
  if (!nick) {
    box.checked = false;
    box.disabled = true;
    hint.innerHTML = '（<a href="profile.html">プロフィール</a>でニックネームを設定すると使えます）';
  } else {
    box.checked = true; // 基本はニックネームあり。匿名にしたいときだけオフにする
    hint.textContent = `（オフ＝匿名 / オン＝「${nick}」）`;
  }
  const isShown = () => box.checked && !box.disabled;
  // 投稿したあとに、基本の状態（オン）へ戻す
  isShown.reset = () => { if (!box.disabled) box.checked = true; };
  return isShown;
}
