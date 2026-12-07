import { expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import Page from "../src/app/page";

vi.mock("@/lib/supabase", async () => {
  const { fakeSupabase } = await import("./helpers/fakeSupabase");
  return { supabase: fakeSupabase };
});

test("Page renders the top heading", () => {
  render(<Page />);
  expect(screen.getByRole("heading", { level: 1 })).toBeDefined();
});
