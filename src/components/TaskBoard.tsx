"use client";

import { useEffect, useState } from "react";
import { CalendarDays, CircleAlert, Pencil, Plus, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import TaskForm, { PRIORITY_LABELS, STATUS_LABELS } from "@/components/TaskForm";
import { createTask, deleteTask, fetchTasks, updateTask } from "@/lib/tasks";
import type { Task, TaskInput, TaskPriority, TaskStatus } from "@/types/task";

const COLUMNS: TaskStatus[] = ["todo", "doing", "done"];

const COLUMN_DOT: Record<TaskStatus, string> = {
  todo: "bg-slate-400",
  doing: "bg-blue-500",
  done: "bg-emerald-500",
};

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  low: "border-slate-300 text-slate-600 dark:text-slate-300",
  medium: "border-amber-400 text-amber-700 dark:text-amber-300",
  high: "border-red-400 text-red-700 dark:text-red-300",
};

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
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted-foreground">読み込み中…</p>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {COLUMNS.map((status) => (
            <Skeleton key={status} className="h-64 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-6">
      {loadError && (
        <Alert variant="destructive">
          <CircleAlert />
          {loadError}
        </Alert>
      )}
      {actionError && (
        <Alert variant="destructive">
          <CircleAlert />
          {actionError}
        </Alert>
      )}

      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">{`全 ${tasks.length} 件のタスク`}</p>
        <Button type="button" onClick={() => setEditing({ mode: "new" })}>
          <Plus data-icon="inline-start" />
          タスクを追加
        </Button>
      </div>

      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing?.mode === "edit" ? "タスクを編集" : "タスクを追加"}
            </DialogTitle>
            <DialogDescription>
              タイトルは必須です（100文字以内）。
            </DialogDescription>
          </DialogHeader>
          {editing && (
            <TaskForm
              key={editing.mode === "edit" ? editing.task.id : "new"}
              task={editing.mode === "edit" ? editing.task : undefined}
              onSubmit={handleSubmit}
              onCancel={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {COLUMNS.map((status) => {
          const columnTasks = tasks.filter((task) => task.status === status);
          return (
            <section
              key={status}
              aria-labelledby={`column-${status}`}
              className="flex flex-col gap-3 rounded-xl bg-muted/60 p-3 ring-1 ring-foreground/5"
            >
              <div className="flex items-center gap-2 px-1">
                <span
                  aria-hidden="true"
                  className={cn("size-2.5 rounded-full", COLUMN_DOT[status])}
                />
                <h2 id={`column-${status}`} className="text-sm font-semibold">
                  {STATUS_LABELS[status]}
                </h2>
                <Badge variant="secondary" className="ml-auto">
                  {columnTasks.length}
                </Badge>
              </div>
              {columnTasks.length === 0 && (
                <p className="rounded-lg border border-dashed py-8 text-center text-xs text-muted-foreground">
                  タスクはありません
                </p>
              )}
              {columnTasks.map((task) => (
                <Card key={task.id} role="article" size="sm">
                  <CardHeader>
                    <h3 className="text-sm leading-snug font-medium">
                      {task.title}
                    </h3>
                    {task.description && (
                      <CardDescription>{task.description}</CardDescription>
                    )}
                  </CardHeader>
                  <CardContent className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className={PRIORITY_STYLES[task.priority]}>
                      {`優先度: ${PRIORITY_LABELS[task.priority]}`}
                    </Badge>
                    {task.dueDate && (
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <CalendarDays className="size-3.5" aria-hidden="true" />
                        {`期限: ${task.dueDate}`}
                      </span>
                    )}
                  </CardContent>
                  <CardFooter className="justify-end gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`${task.title}を編集`}
                      onClick={() => setEditing({ mode: "edit", task })}
                    >
                      <Pencil data-icon="inline-start" />
                      編集
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`${task.title}を削除`}
                      className="text-destructive hover:text-destructive"
                      onClick={() => setDeleteTarget(task)}
                    >
                      <Trash2 data-icon="inline-start" />
                      削除
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </section>
          );
        })}
      </div>

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        {deleteTarget && (
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>削除の確認</AlertDialogTitle>
              <AlertDialogDescription>
                {`「${deleteTarget.title}」を削除しますか？`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>キャンセル</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={handleConfirmDelete}>
                削除する
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </div>
  );
}
