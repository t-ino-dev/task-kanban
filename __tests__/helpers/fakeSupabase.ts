// Supabase（外部依存）の代わりに使うインメモリ実装。テストごとに resetFakeDb() で初期化する。
export type FakeRow = {
  id: string;
  title: string;
  description: string;
  status: "todo" | "doing" | "done";
  priority: "low" | "medium" | "high";
  due_date: string | null;
  created_at: string;
};

type FakeError = { message: string };
type FakeResult = { data: FakeRow | FakeRow[] | null; error: FakeError | null };

export const fakeDb: {
  rows: FakeRow[];
  error: FakeError | null;
  nextId: number;
} = { rows: [], error: null, nextId: 1 };

export function resetFakeDb(rows: FakeRow[] = []) {
  fakeDb.rows = rows.map((row) => ({ ...row }));
  fakeDb.error = null;
  fakeDb.nextId = 1;
}

export function makeRow(overrides: Partial<FakeRow> = {}): FakeRow {
  return {
    id: "row-1",
    title: "サンプル",
    description: "",
    status: "todo",
    priority: "medium",
    due_date: null,
    created_at: "2026-12-01T00:00:00Z",
    ...overrides,
  };
}

class FakeQuery implements PromiseLike<FakeResult> {
  private op: "select" | "insert" | "update" | "delete" = "select";
  private payload: Partial<FakeRow> = {};
  private targetId: string | null = null;
  private wantsSingle = false;

  select() {
    return this;
  }
  order() {
    return this;
  }
  insert(payload: Partial<FakeRow>) {
    this.op = "insert";
    this.payload = payload;
    return this;
  }
  update(payload: Partial<FakeRow>) {
    this.op = "update";
    this.payload = payload;
    return this;
  }
  delete() {
    this.op = "delete";
    return this;
  }
  eq(_column: string, value: string) {
    this.targetId = value;
    return this;
  }
  single() {
    this.wantsSingle = true;
    return this;
  }

  private execute(): FakeResult {
    if (fakeDb.error) return { data: null, error: fakeDb.error };

    if (this.op === "insert") {
      const row: FakeRow = {
        ...makeRow({ id: `new-${fakeDb.nextId++}` }),
        ...this.payload,
      };
      fakeDb.rows.push(row);
      return { data: this.wantsSingle ? row : [row], error: null };
    }
    if (this.op === "update") {
      const row = fakeDb.rows.find((r) => r.id === this.targetId);
      if (!row) return { data: null, error: { message: "not found" } };
      Object.assign(row, this.payload);
      return { data: this.wantsSingle ? row : [row], error: null };
    }
    if (this.op === "delete") {
      fakeDb.rows = fakeDb.rows.filter((r) => r.id !== this.targetId);
      return { data: null, error: null };
    }
    return { data: fakeDb.rows.map((r) => ({ ...r })), error: null };
  }

  then<TResult1 = FakeResult, TResult2 = never>(
    onfulfilled?: ((value: FakeResult) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    return Promise.resolve(this.execute()).then(onfulfilled, onrejected);
  }
}

export const fakeSupabase = {
  from: () => new FakeQuery(),
};
