import { beforeEach, describe, expect, test, vi } from "vitest";
import {
  fakeDb,
  makeRow,
  resetFakeDb,
} from "../helpers/fakeSupabase";
import {
  createTask,
  deleteTask,
  fetchTasks,
  updateTask,
} from "@/lib/tasks";
import type { TaskInput } from "@/types/task";

vi.mock("@/lib/supabase", async () => {
  const { fakeSupabase } = await import("../helpers/fakeSupabase");
  return { supabase: fakeSupabase };
});

const input: TaskInput = {
  title: "新しいタスク",
  description: "説明",
  status: "doing",
  priority: "high",
  dueDate: "2026-12-31",
};

beforeEach(() => {
  resetFakeDb();
});

describe("fetchTasks", () => {
  test("タスクが0件のとき空配列を返す", async () => {
    expect(await fetchTasks()).toEqual([]);
  });

  test("DBの行をアプリの Task 型（キャメルケース）に変換して返す", async () => {
    resetFakeDb([
      makeRow({ id: "a", title: "A", due_date: "2026-12-10", priority: "low" }),
    ]);

    expect(await fetchTasks()).toEqual([
      {
        id: "a",
        title: "A",
        description: "",
        status: "todo",
        priority: "low",
        dueDate: "2026-12-10",
        createdAt: "2026-12-01T00:00:00Z",
      },
    ]);
  });

  test("Supabase がエラーを返したとき例外を投げる", async () => {
    fakeDb.error = { message: "boom" };
    await expect(fetchTasks()).rejects.toThrow("boom");
  });
});

describe("createTask", () => {
  test("追加したタスクを Task 型で返し、DBに保存される", async () => {
    const created = await createTask(input);

    expect(created).toMatchObject(input);
    expect(created.id).toBeTruthy();
    expect(fakeDb.rows).toHaveLength(1);
    expect(fakeDb.rows[0]).toMatchObject({
      title: "新しいタスク",
      due_date: "2026-12-31",
    });
  });

  test("期限なし(null)でも追加できる", async () => {
    const created = await createTask({ ...input, dueDate: null });
    expect(created.dueDate).toBeNull();
  });

  test("Supabase がエラーを返したとき例外を投げ、保存されない", async () => {
    fakeDb.error = { message: "insert failed" };
    await expect(createTask(input)).rejects.toThrow("insert failed");
    expect(fakeDb.rows).toHaveLength(0);
  });
});

describe("updateTask", () => {
  test("指定したタスクを更新し、更新後の Task を返す", async () => {
    resetFakeDb([makeRow({ id: "a", title: "旧" })]);

    const updated = await updateTask("a", { ...input, title: "新" });

    expect(updated).toMatchObject({ id: "a", title: "新", status: "doing" });
    expect(fakeDb.rows[0].title).toBe("新");
  });

  test("存在しないIDを更新すると例外を投げる", async () => {
    await expect(updateTask("missing", input)).rejects.toThrow();
  });

  test("Supabase がエラーを返したとき例外を投げ、DBは変わらない", async () => {
    resetFakeDb([makeRow({ id: "a", title: "旧" })]);
    fakeDb.error = { message: "update failed" };

    await expect(updateTask("a", input)).rejects.toThrow("update failed");
    expect(fakeDb.rows[0].title).toBe("旧");
  });
});

describe("deleteTask", () => {
  test("指定したタスクだけが削除される", async () => {
    resetFakeDb([makeRow({ id: "a" }), makeRow({ id: "b" })]);

    await deleteTask("a");

    expect(fakeDb.rows.map((r) => r.id)).toEqual(["b"]);
  });

  test("Supabase がエラーを返したとき例外を投げ、削除されない", async () => {
    resetFakeDb([makeRow({ id: "a" })]);
    fakeDb.error = { message: "delete failed" };

    await expect(deleteTask("a")).rejects.toThrow("delete failed");
    expect(fakeDb.rows).toHaveLength(1);
  });
});
