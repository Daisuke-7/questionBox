import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://isknssihihblbirzzkjp.supabase.co';
const SUPABASE_KEY = 'sb_publishable_dP_9Idmt5EROU8pruPrshw_tOnEeLw9';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// ログイン済みならセッションを返す。未ログインならログイン画面へ飛ばす
export async function requireLogin() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    location.replace('index.html');
    return null;
  }
  return session;
}

export async function logout() {
  await supabase.auth.signOut();
  location.replace('index.html');
}
