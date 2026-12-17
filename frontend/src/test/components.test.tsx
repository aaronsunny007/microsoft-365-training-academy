import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { ProgressBar } from "@/components/ui/feedback";
import { Pagination } from "@/components/ui/layout";
import { ExcelLab } from "@/features/excel/ExcelLab";
import { loginSchema } from "@/pages/LoginPage";
import { passwordSchema, profileSchema } from "@/pages/ProfilePage";
import type { ExcelConfig } from "@/lib/types";

describe("form schemas", () => {
  it("login requires an email containing @ and a password", () => {
    expect(loginSchema.safeParse({ email: "", password: "x" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "nope", password: "x" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.test", password: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: " a@b.test ", password: "x" })).toMatchObject({ success: true, data: { email: "a@b.test" } });
  });
  it("password change enforces length, letter, digit and matching confirmation", () => {
    const base = { current_password: "old", new_password: "Abcdefghi1", confirm: "Abcdefghi1" };
    expect(passwordSchema.safeParse(base).success).toBe(true);
    expect(passwordSchema.safeParse({ ...base, new_password: "Short1", confirm: "Short1" }).success).toBe(false);
    expect(passwordSchema.safeParse({ ...base, new_password: "abcdefghijk", confirm: "abcdefghijk" }).success).toBe(false);
    expect(passwordSchema.safeParse({ ...base, new_password: "1234567890", confirm: "1234567890" }).success).toBe(false);
    const r = passwordSchema.safeParse({ ...base, confirm: "different1" });
    expect(r.success).toBe(false);
    expect(!r.success && r.error.issues[0].path).toEqual(["confirm"]);
  });
  it("profile needs a real name", () => {
    expect(profileSchema.safeParse({ full_name: "A", job_title: "", department: "" }).success).toBe(false);
    expect(profileSchema.safeParse({ full_name: "Alex L", job_title: "", department: "" }).success).toBe(true);
  });
});

describe("ProgressBar", () => {
  it("exposes progress to assistive technology and clamps the value", () => {
    const { rerender } = render(<ProgressBar value={42.4} label="Course progress" />);
    expect(screen.getByRole("progressbar", { name: "Course progress" })).toHaveAttribute("aria-valuenow", "42");
    rerender(<ProgressBar value={250} label="Course progress" />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");
    rerender(<ProgressBar value={-5} label="Course progress" />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  });
});

describe("Pagination", () => {
  it("renders nothing for a single page and moves between pages otherwise", async () => {
    const onPage = vi.fn();
    const { container, rerender } = render(<Pagination page={1} pageSize={10} total={5} onPage={onPage} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<Pagination page={2} pageSize={10} total={25} onPage={onPage} />);
    expect(screen.getByText(/Page 2 of 3/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onPage).toHaveBeenCalledWith(3);
    await userEvent.click(screen.getByRole("button", { name: "Previous" }));
    expect(onPage).toHaveBeenCalledWith(1);
  });
});

const CONFIG: ExcelConfig = {
  objective: "Add the numbers", scenario: "Two numbers", instructions: ["Type =SUM(A1:A2) in A3."], dataset: { A1: 2, A2: 3 },
  checks: [{ id: "c", description: "A3 shows 5" }], rows: 5, cols: 3, chart: false,
};

describe("ExcelLab", () => {
  const setup = (onSubmit = vi.fn()) => {
    localStorage.clear();
    render(<MemoryRouter><ExcelLab exerciseId="ex1" config={CONFIG} results={null} passed={false} busy={false} onSubmit={onSubmit} onRetry={() => {}} /></MemoryRouter>);
    return onSubmit;
  };
  const cell = (ref: string) => document.querySelector(`td[data-ref="${ref}"]`) as HTMLElement;

  it("shows the starting data and evaluates a typed formula with the safe engine", async () => {
    setup();
    expect(cell("A1")).toHaveTextContent("2");
    fireEvent.mouseDown(cell("A3"));
    await userEvent.keyboard("=SUM(A1:A2){Enter}");
    expect(cell("A3")).toHaveTextContent("5");
  });

  it("shows an error value instead of running arbitrary code", async () => {
    setup();
    fireEvent.mouseDown(cell("B1"));
    await userEvent.keyboard("=alert(1){Enter}");
    expect(cell("B1").textContent).toMatch(/#/);
  });

  it("sends the raw cell contents (not computed values) to the server on submit", async () => {
    const onSubmit = setup();
    fireEvent.mouseDown(cell("A3"));
    await userEvent.keyboard("=SUM(A1:A2){Enter}");
    await userEvent.click(screen.getByRole("button", { name: /Check my work/ }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0].cells.A3).toBe("=SUM(A1:A2)");
  });

  it("restores unsaved work from local storage and can be reset", async () => {
    setup();
    fireEvent.mouseDown(cell("B2"));
    await userEvent.keyboard("hello{Enter}");
    expect(JSON.parse(localStorage.getItem("lab:ex1")!).cells.B2).toBe("hello");
    await userEvent.click(screen.getByRole("button", { name: /Reset exercise/ }));
    expect(within(cell("B2")).queryByText("hello")).toBeNull();
  });
});
