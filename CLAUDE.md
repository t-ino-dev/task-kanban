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

## shadcn/ui

- **導入状況**: `npx shadcn@latest init -d -y` でセットアップ済みです（スタイル `base-nova`、ベースカラー neutral、アイコン `lucide-react`）。設定は `components.json` にあります。コンポーネントは Radix ではなく `@base-ui/react` ベースです。
- **配置とエイリアス**: UI部品は `src/components/ui/`（`@/components/ui`）、`cn` は `@/lib/utils` から import します。`src/lib/utils.ts` は npm の `cn` パッケージ（shadcn-ui 公式。clsx + tailwind-merge の代替）を再エクスポートしているだけです。
- **コンポーネントの追加**: `npx shadcn@latest add <name>`（例: `button`、`dialog`）。追加されたファイルはプロジェクトのコードとして扱い、必要に応じて直接編集して構いません。使い方・props は Context7 MCP（`/shadcn-ui/ui`）で最新を確認してください。
- **テーマ**: 色・角丸の CSS 変数は `src/app/globals.css` の `:root` / `.dark` と `@theme inline` にあります。`tailwind.config` は引き続き使いません（`components.json` の `tailwind.config` は空）。ダークモードは `.dark` クラス方式（`@custom-variant dark`）です。
- **導入済みの部品**: `button` / `card` / `badge` / `input` / `textarea` / `label` / `select` / `dialog` / `alert-dialog` / `alert` / `skeleton`。`TaskBoard` / `TaskForm` は移行済みです。テストが依存するロールと名前（`form`「タスクフォーム」、`alertdialog`「削除の確認」、ボタン名）は維持してください。ダイアログ・Select は base-ui 製で非同期に開くため、テストでは `findByRole` を使い、Select の選択は `keyDown(Enter)` で行います（`TaskBoard.test.tsx` の `chooseOption` 参照）。
- **フォント**: `init` が `--font-sans` を自己参照にしていたため、`globals.css` の `@theme inline` で `--font-geist-sans`（`layout.tsx`）に接続し直しました。
- **デザインルール（UI を変更・追加するとき）**:
  - UI は素の HTML 要素＋独自の色指定ではなく、`@/components/ui` の shadcn 部品で組む（ボタン→`Button`、入力→`Input`/`Textarea`/`Select`+`Label`、カード→`Card`、モーダル→`Dialog`/`AlertDialog`、エラー→`Alert variant="destructive"`、読み込み→`Skeleton`、ラベル類→`Badge`）。足りない部品は `npx shadcn@latest add` で追加する。
  - 色はテーマのトークン（`bg-muted` / `text-muted-foreground` / `text-destructive` / `bg-background` など）を使い、`bg-blue-600` のような固定色は意味を持つ色（列のドット、優先度バッジ）に限る。ダークモード（`dark:`）でも読めることを確認する。
  - レイアウト: 本文は `max-w-6xl`・余白 `gap-4〜8`、カラムは `rounded-xl bg-muted/60`、カードは `Card size="sm"`。ページ背景は `page.tsx` の `from-muted/80 to-background` のグラデーション。モバイルは 1 列、`md` 以上で 3 列。
  - 列の色（`COLUMN_DOT`: 未着手=slate / 進行中=blue / 完了=emerald）と優先度の色（`PRIORITY_STYLES`: 低=slate / 中=amber / 高=red）は `TaskBoard.tsx` で定義。意味を変えない。
  - 操作ボタンは lucide-react のアイコン＋文言（`data-icon="inline-start"`）。アイコンのみのボタンには `aria-label` を付ける。追加・編集は `Dialog`、削除は必ず `AlertDialog` で確認する。
  - アクセシビリティ上のロール・名前（上記テスト依存分）は見た目を変えても維持する。`AlertDialog` の名前は `AlertDialogTitle`「削除の確認」で与える（`aria-label` を直接付けると名前が解決されずテストが落ちる）。
  - UI 変更後は Playwright MCP で、デスクトップ・モバイル・ダークモードの見た目と追加／編集／削除の動作を確認する。

## アプリ構成（カンバン）

- `src/app/page.tsx`: 見出し（`<h1>`）と `<TaskBoard />` を置くだけの**同期**コンポーネントです。`async` にすると既存の `__tests__/page.test.tsx` が壊れる（Vitest は async の Server Component を描画できない）ため、データ取得は Client Component 側で行います。
- `src/components/TaskBoard.tsx`（Client）: 一覧の取得、3列表示、追加・編集・削除の状態管理、削除確認ダイアログ。成功した API 結果で state を更新して即時反映し、失敗時は一覧を変えずにエラーを表示します。
- `src/components/TaskForm.tsx`（Client）: 追加・編集の共通フォーム。タイトルは前後の空白を除いて 1〜100文字（DB の CHECK 制約と同じ）。ステータス・優先度の表示名（`STATUS_LABELS` / `PRIORITY_LABELS`）もここで定義します。
- `src/lib/tasks.ts`: `fetchTasks / createTask / updateTask / deleteTask`。失敗時は `Error` を投げ、呼び出し側が握ってユーザー向けメッセージにします。
- `src/types/task.ts`: `Task` / `TaskInput` などの型。`any` は使わず、DB の行型は `src/lib/tasks.ts` 内の `TaskRow` で明示しています。
- テストはアクセシビリティ上のロールと名前で要素を取得します（`region`「未着手/進行中/完了」、`form`「タスクフォーム」、`alertdialog`「削除の確認」、ボタン名「<タイトル>を編集/削除」）。UI 文言や ARIA 属性を変えるとテストが落ちるので、変更時はテストも合わせて更新してください（既存テストの削除は禁止）。
- 未実装: 認証、ドラッグ&ドロップでの列移動、並び順の保存（現状は `created_at` 昇順）。

## Supabase

- **クライアント**: `src/lib/supabase.ts` が `@supabase/supabase-js` の `createClient` で作った `supabase` を export しています。DBアクセスはこのクライアントを `@/lib/supabase` から import して使います。
- **環境変数**: `NEXT_PUBLIC_SUPABASE_URL` と `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` を `.env.local` に設定します。雛形は `.env.example` です。`.env*` は git 管理外ですが、`.env.example` だけは管理対象です（`.gitignore` で除外解除）。
- **未設定時の挙動**: どちらかが未設定だと `src/lib/supabase.ts` は import 時に例外を投げます。テストでこのモジュールを読み込む場合は、環境変数の設定か `@/lib/supabase` のモックが必要です（外部依存のためモック化の対象）。
- **キーの扱い**: `NEXT_PUBLIC_` 付きの値はブラウザに公開されます。使えるのは publishable key のみで、secret key / service_role key は絶対に `NEXT_PUBLIC_` で定義しないでください。公開されても安全なよう、テーブルには RLS（行レベルセキュリティ）を設定します。
- **接続確認**: `src/instrumentation.ts` がサーバー起動時（`nodejs` ランタイムのみ）に `/auth/v1/health` へアクセスして接続を確認します。ログは失敗時のみ出力し、成功時は何も出力しません。
- **tasks テーブル**: `public.tasks`（id / title(1〜100文字) / description / status(`todo`・`doing`・`done`) / priority(`low`・`medium`・`high`) / due_date / created_at）。DBの列はスネークケース、アプリ側の型（`src/types/task.ts`）はキャメルケースで、変換は `src/lib/tasks.ts` が行います。
- **RLS（暫定）**: `tasks` は RLS 有効ですが、認証導入までの暫定措置として anon / authenticated に全操作を許可しています。認証を入れる際は `user_id` を追加してポリシーを絞ってください。
- **テーブル権限（GRANT）が必須**: このプロジェクトでは、新規テーブルに anon / authenticated へのデフォルト権限が付きません。RLS ポリシーを作るだけでは「取得に失敗しました」になるため、テーブルを作るマイグレーションには必ず `grant select, insert, update, delete on public.<table> to anon, authenticated;` を含めてください（`tasks` は `20261207000001_grant_tasks_privileges.sql` で後から付与しました）。
- **マイグレーションの運用**: スキーマ変更は Supabase MCP の `apply_migration` で適用し、同じ SQL を `supabase/migrations/<日時>_<名前>.sql` にも保存してコミットします。`get_advisors` は権限不足を検出しないため、テーブル作成後は anon ロールで実際に読み書きできるか `execute_sql`（`begin; set local role anon; ...; rollback;`）で確認してください。単体テストは Supabase を偽物に差し替えるので、DB 側の権限・RLS・CHECK 制約の不具合は実機か SQL でしか見つかりません。
- **テストでの Supabase**: `__tests__/helpers/fakeSupabase.ts` のインメモリ実装を `vi.mock("@/lib/supabase")` で差し込みます（`fakeDb.error` を設定すると失敗を再現できます）。
- **MCP**: `.mcp.json` に Supabase MCP サーバー（`https://mcp.supabase.com/mcp`）を登録しています。スキーマ確認やマイグレーションはこのMCPで行えます。スキーマ変更の前に `list_tables` で現状を確認してください。

## テスト

- テストランナーは Vitest（jsdom環境）で、設定は `vitest.config.mts` にあります。
- テストは `__tests__/` に置きます。
- `@/` エイリアスは、`vite-tsconfig-paths` プラグインではなく `resolve.tsconfigPaths: true` で解決しています。
- Vitest は `async` の Server Component をテストできません。その場合は E2E テストで確認します。
- Vitest 5 と jsdom 31 には Node.js 24.15 以上が必要です。
- 新しい画面・機能は、テストを先に書いて失敗（Red）を確認してから実装します。Supabase を使うコンポーネントのテストは、`vi.mock("@/lib/supabase", ...)` で `__tests__/helpers/fakeSupabase.ts` の `fakeSupabase` を返し、`beforeEach` で `resetFakeDb()` を呼んで状態を初期化します。`.eq` 以外の絞り込みなど新しいクエリメソッドを使う場合は、このフェイクにも対応を追加してください。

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
- Next.js・Supabase・Vitest・shadcn/uiなどの最新仕様はContext7 MCPを使って公式ドキュメントを確認してください。
