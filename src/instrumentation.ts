// サーバー起動時に一度だけ呼ばれ、Supabase への接続を確認し、失敗時のみコンソールに表示する
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    console.log(
      "[Supabase] 接続失敗: NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY が未設定です",
    );
    return;
  }

  try {
    const response = await fetch(`${url}/auth/v1/health`, {
      headers: { apikey: key },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      console.log(`[Supabase] 接続失敗: HTTP ${response.status} (${url})`);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.log(`[Supabase] 接続失敗: ${message}`);
  }
}
