import TaskBoard from "@/components/TaskBoard";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-gradient-to-b from-muted/80 to-background">
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-6 py-10">
        <header className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold tracking-tight">タスクカンバン</h1>
          <p className="text-sm text-muted-foreground">
            タスクを未着手・進行中・完了で管理します。
          </p>
        </header>
        <TaskBoard />
      </main>
    </div>
  );
}
