"use client";

import { useEffect, useState } from "react";
import TaskForm, { PRIORITY_LABELS, STATUS_LABELS } from "@/components/TaskForm";
import { createTask, deleteTask, fetchTasks, updateTask } from "@/lib/tasks";
import type { Task, TaskInput, TaskStatus } from "@/types/task";

const COLUMNS: TaskStatus[] = ["todo", "doing", "done"];

type EditingState = { mode: "new" } | { mode: "edit"; task: Task } | null;

export default function TaskBoard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editing, setEditing] = useState<EditingState>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);

  useEffect(() => {
    let active = true;
    fetchTasks()
      .then((result) => {
        if (active) setTasks(result);
      })
      .catch(() => {
        if (active) setLoadError("タスクの取得に失敗しました");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(input: TaskInput) {
    if (editing?.mode === "edit") {
      const updated = await updateTask(editing.task.id, input);
      setTasks((current) =>
        current.map((task) => (task.id === updated.id ? updated : task)),
      );
    } else {
      const created = await createTask(input);
      setTasks((current) => [...current, created]);
    }
    setActionError(null);
    setEditing(null);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await deleteTask(target.id);
      setTasks((current) => current.filter((task) => task.id !== target.id));
      setActionError(null);
    } catch {
      setActionError("削除に失敗しました");
    }
  }

  if (loading) {
    return <p>読み込み中…</p>;
  }

  return (
    <div className="flex w-full flex-col gap-4">
      {loadError && (
        <p role="alert" className="text-red-600">
          {loadError}
        </p>
      )}
      {actionError && (
        <p role="alert" className="text-red-600">
          {actionError}
        </p>
      )}

      <div>
        <button
          type="button"
          onClick={() => setEditing({ mode: "new" })}
          className="rounded bg-blue-600 px-4 py-2 text-sm text-white"
        >
          タスクを追加
        </button>
      </div>

      {editing && (
        <TaskForm
          key={editing.mode === "edit" ? editing.task.id : "new"}
          task={editing.mode === "edit" ? editing.task : undefined}
          onSubmit={handleSubmit}
          onCancel={() => setEditing(null)}
        />
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {COLUMNS.map((status) => (
          <section
            key={status}
            aria-labelledby={`column-${status}`}
            className="flex flex-col gap-3 rounded-lg bg-zinc-100 p-3 dark:bg-zinc-900"
          >
            <h2 id={`column-${status}`} className="font-semibold">
              {STATUS_LABELS[status]}
            </h2>
            {tasks
              .filter((task) => task.status === status)
              .map((task) => (
                <article
                  key={task.id}
                  className="flex flex-col gap-1 rounded border border-zinc-200 bg-white p-3 dark:border-zinc-700 dark:bg-zinc-800"
                >
                  <h3 className="font-medium">{task.title}</h3>
                  {task.description && (
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                      {task.description}
                    </p>
                  )}
                  <p className="text-xs">{`優先度: ${PRIORITY_LABELS[task.priority]}`}</p>
                  {task.dueDate && (
                    <p className="text-xs">{`期限: ${task.dueDate}`}</p>
                  )}
                  <div className="mt-1 flex gap-2">
                    <button
                      type="button"
                      aria-label={`${task.title}を編集`}
                      onClick={() => setEditing({ mode: "edit", task })}
                      className="rounded border border-zinc-300 px-2 py-0.5 text-xs dark:border-zinc-600"
                    >
                      編集
                    </button>
                    <button
                      type="button"
                      aria-label={`${task.title}を削除`}
                      onClick={() => setDeleteTarget(task)}
                      className="rounded border border-red-300 px-2 py-0.5 text-xs text-red-600"
                    >
                      削除
                    </button>
                  </div>
                </article>
              ))}
          </section>
        ))}
      </div>

      {deleteTarget && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/40">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-label="削除の確認"
            className="flex flex-col gap-4 rounded-lg bg-white p-6 dark:bg-zinc-900"
          >
            <p>{`「${deleteTarget.title}」を削除しますか？`}</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded border border-zinc-300 px-3 py-1 text-sm dark:border-zinc-700"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="rounded bg-red-600 px-3 py-1 text-sm text-white"
              >
                削除する
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
