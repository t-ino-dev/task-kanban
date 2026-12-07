import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { fakeDb, makeRow, resetFakeDb } from "./helpers/fakeSupabase";
import TaskBoard from "@/components/TaskBoard";

vi.mock("@/lib/supabase", async () => {
  const { fakeSupabase } = await import("./helpers/fakeSupabase");
  return { supabase: fakeSupabase };
});

beforeEach(() => {
  resetFakeDb();
});

afterEach(() => {
  cleanup();
});

async function renderBoard() {
  render(<TaskBoard />);
  await waitFor(() => expect(screen.queryByText("読み込み中…")).toBeNull());
}

function column(name: string) {
  return screen.getByRole("region", { name });
}

function findColumn(name: string) {
  return screen.findByRole("region", { name });
}

async function openAddForm() {
  fireEvent.click(screen.getByRole("button", { name: "タスクを追加" }));
  return await screen.findByRole("form", { name: "タスクフォーム" });
}

function fillTitle(form: HTMLElement, value: string) {
  fireEvent.change(within(form).getByLabelText("タイトル"), {
    target: { value },
  });
}

// base-ui の Select は jsdom ではクリックで選択できないため、キーボード操作（Enter）で選ぶ
async function chooseOption(form: HTMLElement, label: string, option: string) {
  const trigger = within(form).getByLabelText(label);
  fireEvent.click(trigger);
  const item = await screen.findByRole("option", { name: option });
  fireEvent.keyDown(item, { key: "Enter" });
  fireEvent.keyUp(item, { key: "Enter" });
  await waitFor(() => expect(trigger.textContent).toContain(option));
}

describe("一覧表示", () => {
  test("取得中は「読み込み中…」を表示し、完了後に消える", async () => {
    render(<TaskBoard />);
    expect(screen.getByText("読み込み中…")).toBeDefined();
    await waitFor(() => expect(screen.queryByText("読み込み中…")).toBeNull());
  });

  test("タスクをステータスごとの列（未着手・進行中・完了）に振り分けて表示する", async () => {
    resetFakeDb([
      makeRow({ id: "1", title: "やること", status: "todo" }),
      makeRow({ id: "2", title: "作業中", status: "doing" }),
      makeRow({ id: "3", title: "終わった", status: "done" }),
    ]);

    await renderBoard();

    expect(within(column("未着手")).getByText("やること")).toBeDefined();
    expect(within(column("進行中")).getByText("作業中")).toBeDefined();
    expect(within(column("完了")).getByText("終わった")).toBeDefined();
    expect(within(column("未着手")).queryByText("作業中")).toBeNull();
  });

  test("優先度と期限をカードに表示する", async () => {
    resetFakeDb([
      makeRow({ title: "期限あり", priority: "high", due_date: "2026-12-31" }),
    ]);

    await renderBoard();

    expect(screen.getByText("優先度: 高")).toBeDefined();
    expect(screen.getByText("期限: 2026-12-31")).toBeDefined();
  });

  test("タスクが0件でも3つの列が表示される", async () => {
    await renderBoard();

    expect(column("未着手")).toBeDefined();
    expect(column("進行中")).toBeDefined();
    expect(column("完了")).toBeDefined();
    expect(screen.queryByRole("article")).toBeNull();
  });

  test("取得に失敗したときエラーメッセージを表示する", async () => {
    fakeDb.error = { message: "network" };

    await renderBoard();

    expect((await screen.findByRole("alert")).textContent).toContain(
      "タスクの取得に失敗しました",
    );
  });
});

describe("追加", () => {
  test("フォームを入力して保存すると、再読み込みなしで一覧に表示される", async () => {
    await renderBoard();

    const form = await openAddForm();
    fillTitle(form, "牛乳を買う");
    fireEvent.click(within(form).getByRole("button", { name: "保存" }));

    expect(await within(await findColumn("未着手")).findByText("牛乳を買う")).toBeDefined();
    expect(screen.queryByRole("form", { name: "タスクフォーム" })).toBeNull();
    expect(fakeDb.rows).toHaveLength(1);
  });

  test("ステータス・優先度・期限・説明を指定して追加できる", async () => {
    await renderBoard();

    const form = await openAddForm();
    fillTitle(form, "資料作成");
    fireEvent.change(within(form).getByLabelText("説明"), {
      target: { value: "来週の会議用" },
    });
    await chooseOption(form, "ステータス", "進行中");
    await chooseOption(form, "優先度", "高");
    fireEvent.change(within(form).getByLabelText("期限"), {
      target: { value: "2026-12-24" },
    });
    fireEvent.click(within(form).getByRole("button", { name: "保存" }));

    const doing = await findColumn("進行中");
    expect(await within(doing).findByText("資料作成")).toBeDefined();
    expect(within(doing).getByText("来週の会議用")).toBeDefined();
    expect(within(doing).getByText("優先度: 高")).toBeDefined();
    expect(within(doing).getByText("期限: 2026-12-24")).toBeDefined();
  });

  test("タイトルが空のときはエラーを表示し、保存しない", async () => {
    await renderBoard();

    const form = await openAddForm();
    fireEvent.click(within(form).getByRole("button", { name: "保存" }));

    expect((await within(form).findByRole("alert")).textContent).toBe(
      "タイトルを入力してください",
    );
    expect(fakeDb.rows).toHaveLength(0);
  });

  test("タイトルが空白だけのときは未入力として扱う", async () => {
    await renderBoard();

    const form = await openAddForm();
    fillTitle(form, "   ");
    fireEvent.click(within(form).getByRole("button", { name: "保存" }));

    expect((await within(form).findByRole("alert")).textContent).toBe(
      "タイトルを入力してください",
    );
    expect(fakeDb.rows).toHaveLength(0);
  });

  test("タイトルがちょうど100文字なら保存できる（境界値）", async () => {
    await renderBoard();

    const form = await openAddForm();
    fillTitle(form, "あ".repeat(100));
    fireEvent.click(within(form).getByRole("button", { name: "保存" }));

    await waitFor(() => expect(fakeDb.rows).toHaveLength(1));
    expect(fakeDb.rows[0].title).toHaveLength(100);
  });

  test("タイトルが101文字のときはエラーを表示し、保存しない（境界値）", async () => {
    await renderBoard();

    const form = await openAddForm();
    fillTitle(form, "あ".repeat(101));
    fireEvent.click(within(form).getByRole("button", { name: "保存" }));

    expect((await within(form).findByRole("alert")).textContent).toBe(
      "タイトルは100文字以内で入力してください",
    );
    expect(fakeDb.rows).toHaveLength(0);
  });

  test("保存に失敗したときエラーを表示し、フォームを閉じず一覧も変わらない", async () => {
    await renderBoard();
    const form = await openAddForm();
    fillTitle(form, "失敗するタスク");
    fakeDb.error = { message: "insert failed" };

    fireEvent.click(within(form).getByRole("button", { name: "保存" }));

    expect((await within(form).findByRole("alert")).textContent).toBe(
      "保存に失敗しました",
    );
    expect(screen.getByRole("form", { name: "タスクフォーム" })).toBeDefined();
    expect(screen.queryByRole("article")).toBeNull();
  });

  test("フォームでキャンセルすると一覧に戻り、何も追加されない（逆方向の遷移）", async () => {
    await renderBoard();

    const form = await openAddForm();
    fillTitle(form, "やめた");
    fireEvent.click(within(form).getByRole("button", { name: "キャンセル" }));

    expect(screen.queryByRole("form", { name: "タスクフォーム" })).toBeNull();
    expect(screen.queryByText("やめた")).toBeNull();
    expect(fakeDb.rows).toHaveLength(0);
  });

  test("キャンセル後に再度開くとフォームは空に戻っている", async () => {
    await renderBoard();

    let form = await openAddForm();
    fillTitle(form, "途中まで入力");
    fireEvent.click(within(form).getByRole("button", { name: "キャンセル" }));
    form = await openAddForm();

    expect(
      (within(form).getByLabelText("タイトル") as HTMLInputElement).value,
    ).toBe("");
  });
});

describe("編集", () => {
  test("編集フォームに現在の内容が入った状態で開く", async () => {
    resetFakeDb([
      makeRow({
        id: "a",
        title: "元のタイトル",
        description: "元の説明",
        status: "doing",
        priority: "low",
        due_date: "2026-12-20",
      }),
    ]);
    await renderBoard();

    fireEvent.click(screen.getByRole("button", { name: "元のタイトルを編集" }));
    const form = await screen.findByRole("form", { name: "タスクフォーム" });

    expect(
      (within(form).getByLabelText("タイトル") as HTMLInputElement).value,
    ).toBe("元のタイトル");
    expect(
      (within(form).getByLabelText("説明") as HTMLTextAreaElement).value,
    ).toBe("元の説明");
    expect(
      within(form).getByLabelText("ステータス").textContent,
    ).toContain("進行中");
    expect(
      within(form).getByLabelText("優先度").textContent,
    ).toContain("低");
    expect(
      (within(form).getByLabelText("期限") as HTMLInputElement).value,
    ).toBe("2026-12-20");
  });

  test("タイトルを変更して保存すると、一覧がすぐ更新される", async () => {
    resetFakeDb([makeRow({ id: "a", title: "旧タイトル" })]);
    await renderBoard();

    fireEvent.click(screen.getByRole("button", { name: "旧タイトルを編集" }));
    const form = await screen.findByRole("form", { name: "タスクフォーム" });
    fillTitle(form, "新タイトル");
    fireEvent.click(within(form).getByRole("button", { name: "保存" }));

    expect(await screen.findByText("新タイトル")).toBeDefined();
    expect(screen.queryByText("旧タイトル")).toBeNull();
    expect(fakeDb.rows[0].title).toBe("新タイトル");
  });

  test("ステータスを変更すると、タスクが別の列に移動する", async () => {
    resetFakeDb([makeRow({ id: "a", title: "移動するタスク", status: "todo" })]);
    await renderBoard();

    fireEvent.click(
      screen.getByRole("button", { name: "移動するタスクを編集" }),
    );
    const form = await screen.findByRole("form", { name: "タスクフォーム" });
    await chooseOption(form, "ステータス", "完了");
    fireEvent.click(within(form).getByRole("button", { name: "保存" }));

    expect(await within(await findColumn("完了")).findByText("移動するタスク")).toBeDefined();
    expect(within(column("未着手")).queryByText("移動するタスク")).toBeNull();
  });

  test("編集時もタイトルが空なら保存できない", async () => {
    resetFakeDb([makeRow({ id: "a", title: "残るタイトル" })]);
    await renderBoard();

    fireEvent.click(screen.getByRole("button", { name: "残るタイトルを編集" }));
    const form = await screen.findByRole("form", { name: "タスクフォーム" });
    fillTitle(form, "");
    fireEvent.click(within(form).getByRole("button", { name: "保存" }));

    expect((await within(form).findByRole("alert")).textContent).toBe(
      "タイトルを入力してください",
    );
    expect(fakeDb.rows[0].title).toBe("残るタイトル");
  });

  test("編集をキャンセルすると内容は変わらない", async () => {
    resetFakeDb([makeRow({ id: "a", title: "そのまま" })]);
    await renderBoard();

    fireEvent.click(screen.getByRole("button", { name: "そのままを編集" }));
    const form = await screen.findByRole("form", { name: "タスクフォーム" });
    fillTitle(form, "変更しかけ");
    fireEvent.click(within(form).getByRole("button", { name: "キャンセル" }));

    expect(screen.getByText("そのまま")).toBeDefined();
    expect(screen.queryByText("変更しかけ")).toBeNull();
    expect(fakeDb.rows[0].title).toBe("そのまま");
  });

  test("更新に失敗したときエラーを表示し、一覧は元のまま", async () => {
    resetFakeDb([makeRow({ id: "a", title: "元のまま" })]);
    await renderBoard();

    fireEvent.click(screen.getByRole("button", { name: "元のままを編集" }));
    const form = await screen.findByRole("form", { name: "タスクフォーム" });
    fillTitle(form, "変わらない");
    fakeDb.error = { message: "update failed" };
    fireEvent.click(within(form).getByRole("button", { name: "保存" }));

    expect((await within(form).findByRole("alert")).textContent).toBe(
      "保存に失敗しました",
    );
    expect(screen.getByText("元のまま")).toBeDefined();
  });
});

describe("削除", () => {
  test("削除ボタンを押すと、すぐには消さず確認ダイアログを表示する", async () => {
    resetFakeDb([makeRow({ id: "a", title: "消すタスク" })]);
    await renderBoard();

    fireEvent.click(screen.getByRole("button", { name: "消すタスクを削除" }));

    const dialog = await screen.findByRole("alertdialog", { name: "削除の確認" });
    expect(within(dialog).getByText("「消すタスク」を削除しますか？")).toBeDefined();
    expect(screen.getByText("消すタスク", { selector: "h3" })).toBeDefined();
    expect(fakeDb.rows).toHaveLength(1);
  });

  test("確認ダイアログで「削除する」を押すと、一覧からすぐ消える", async () => {
    resetFakeDb([
      makeRow({ id: "a", title: "消すタスク" }),
      makeRow({ id: "b", title: "残すタスク" }),
    ]);
    await renderBoard();

    fireEvent.click(screen.getByRole("button", { name: "消すタスクを削除" }));
    const dialog = await screen.findByRole("alertdialog", { name: "削除の確認" });
    fireEvent.click(within(dialog).getByRole("button", { name: "削除する" }));

    await waitFor(() => expect(screen.queryByText("消すタスク")).toBeNull());
    expect(screen.getByText("残すタスク")).toBeDefined();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(fakeDb.rows.map((r) => r.id)).toEqual(["b"]);
  });

  test("確認ダイアログで「キャンセル」を押すと、タスクは残る", async () => {
    resetFakeDb([makeRow({ id: "a", title: "残るタスク" })]);
    await renderBoard();

    fireEvent.click(screen.getByRole("button", { name: "残るタスクを削除" }));
    const dialog = await screen.findByRole("alertdialog", { name: "削除の確認" });
    fireEvent.click(within(dialog).getByRole("button", { name: "キャンセル" }));

    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByText("残るタスク")).toBeDefined();
    expect(fakeDb.rows).toHaveLength(1);
  });

  test("削除に失敗したときエラーを表示し、タスクは一覧に残る", async () => {
    resetFakeDb([makeRow({ id: "a", title: "消えないタスク" })]);
    await renderBoard();

    fireEvent.click(screen.getByRole("button", { name: "消えないタスクを削除" }));
    const dialog = await screen.findByRole("alertdialog", { name: "削除の確認" });
    fakeDb.error = { message: "delete failed" };
    fireEvent.click(within(dialog).getByRole("button", { name: "削除する" }));

    expect((await screen.findByRole("alert")).textContent).toContain(
      "削除に失敗しました",
    );
    expect(screen.getByText("消えないタスク", { selector: "h3" })).toBeDefined();
  });
});
