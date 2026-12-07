# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト概要

`task-kanban` は Next.js 16（App Router）・React 19・Tailwind CSS 4・TypeScript で作るタスクカンバンアプリです。現状は `create-next-app` の初期状態で、`src/app/` に `layout.tsx` と `page.tsx` があるだけです。

## コマンド

```bash
npm run dev        # 開発サーバー（Turbopack）。http://localhost:3000
npm run build      # 本番ビルド
npm run start      # ビルド済みアプリの起動
npm run lint       # ESLint（eslint-config-next の core-web-vitals + typescript）
npm test           # Vitest（ウォッチモード）
npm run test:run   # Vitest を1回だけ実行（CI向け）
npx tsc --noEmit   # 型チェック
```

単一のテストを実行する場合:

```bash
npx vitest run __tests__/page.test.tsx          # ファイルを指定
npx vitest run -t "テスト名の一部"               # テスト名で絞り込み
```

## Next.js について（重要）

`AGENTS.md` にあるとおり、このプロジェクトの Next.js（16.5.0）は学習済みの知識と異なる破壊的変更を含みます。Next.js の API や規約に関わるコードを書く前に、`node_modules/next/dist/docs/` の該当ガイドを読んでください（例: テストは `app/guides/testing/vitest.md`）。非推奨の通知にも従ってください。

## アーキテクチャ上の注意点

- **`next.config.ts`** で `cacheComponents: true` と `partialPrefetching: true` を有効にしています。キャッシュやデータ取得の挙動は従来の App Router と異なるため、データ取得を書く前に同梱ドキュメントを確認してください。
- **Tailwind CSS 4** は PostCSS ではなく Turbopack のルール（`@tailwindcss/turbopack` ローダー、`*.css` 対象）で処理しています。`tailwind.config` ファイルはなく、テーマは `src/app/globals.css` の `@theme inline` で定義します。
- **型付きルート**: `layout.tsx` は `LayoutProps<"/">` というグローバルな型ヘルパーを使っています。これは Next.js が生成する型（`.next/types`）に由来します。
- **パスエイリアス**: `@/*` は `./src/*` を指します（`tsconfig.json`）。

## Supabase

- **クライアント**: `src/lib/supabase.ts` が `@supabase/supabase-js` の `createClient` で作った `supabase` を export しています。DBアクセスはこのクライアントを `@/lib/supabase` から import して使います。
- **環境変数**: `NEXT_PUBLIC_SUPABASE_URL` と `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` を `.env.local` に設定します。雛形は `.env.example` です。`.env*` は git 管理外ですが、`.env.example` だけは管理対象です（`.gitignore` で除外解除）。
- **未設定時の挙動**: どちらかが未設定だと `src/lib/supabase.ts` は import 時に例外を投げます。テストでこのモジュールを読み込む場合は、環境変数の設定か `@/lib/supabase` のモックが必要です（外部依存のためモック化の対象）。
- **キーの扱い**: `NEXT_PUBLIC_` 付きの値はブラウザに公開されます。使えるのは publishable key のみで、secret key / service_role key は絶対に `NEXT_PUBLIC_` で定義しないでください。公開されても安全なよう、テーブルには RLS（行レベルセキュリティ）を設定します。
- **接続確認**: `src/instrumentation.ts` がサーバー起動時（`nodejs` ランタイムのみ）に `/auth/v1/health` へアクセスして接続を確認します。ログは失敗時のみ出力し、成功時は何も出力しません。
- **tasks テーブル**: `public.tasks`（id / title(1〜100文字) / description / status(`todo`・`doing`・`done`) / priority(`low`・`medium`・`high`) / due_date / created_at）。DBの列はスネークケース、アプリ側の型（`src/types/task.ts`）はキャメルケースで、変換は `src/lib/tasks.ts` が行います。
- **RLS（暫定）**: `tasks` は RLS 有効ですが、認証導入までの暫定措置として anon / authenticated に全操作を許可しています。認証を入れる際は `user_id` を追加してポリシーを絞ってください。
- **テストでの Supabase**: `__tests__/helpers/fakeSupabase.ts` のインメモリ実装を `vi.mock("@/lib/supabase")` で差し込みます（`fakeDb.error` を設定すると失敗を再現できます）。
- **MCP**: `.mcp.json` に Supabase MCP サーバー（`https://mcp.supabase.com/mcp`）を登録しています。スキーマ確認やマイグレーションはこのMCPで行えます。スキーマ変更の前に `list_tables` で現状を確認してください。

## テスト

- テストランナーは Vitest（jsdom環境）で、設定は `vitest.config.mts` にあります。
- テストは `__tests__/` に置きます。
- `@/` エイリアスは、`vite-tsconfig-paths` プラグインではなく `resolve.tsconfigPaths: true` で解決しています。
- Vitest は `async` の Server Component をテストできません。その場合は E2E テストで確認します。
- Vitest 5 と jsdom 31 には Node.js 24.15 以上が必要です。

## コーディングルール
- 変更後は必ず'npm test'でテストが通ることを確認してください。
- 変更は1つの関心事に絞り、小さい単位で行ってください。
- 指示された範囲以外のコードを変更しないでください。

## コーディング規約
- コンポーネントは関数コンポーネントで記述してください。
- 変数名・関数名はキャメルケースで書いてください。
- コミットメッセージは日本語で書いてください。

## テストルール
- 網羅性：正常系・異常系・境界値を検討してください。
- 可読性：テスト名に条件と期待する結果を明示してください。
- 保守性：実装の内部構造ではなくユーザーから見た振る舞いをテストしてください。
- 独立性：テスト間で状態を共有しないでください。
- 状態遷移：画面遷移の順方向・逆方向を検証してください。
- モック方針：外部依存のみモック化してください

## 禁止事項
- console.logを本番コードに残さないでください。
- 既存のテストを削除しないでください。
- any型を使用しないでください。

## MCP活用ルール
- Next.js・Supabase・Vitestなどの最新仕様はContext7 MCPを使って公式ドキュメントを確認してください。
