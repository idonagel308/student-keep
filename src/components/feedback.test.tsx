// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { CheckToggle } from "./CheckToggle";
import { DeleteButton } from "./DeleteButton";
import { AuthForm } from "./AuthForm";
import ErrorPage from "@/app/error";
import { setDegreeSettings } from "@/app/actions/settings";
import { buttonByText, click, render, submit } from "@/test/dom";

vi.mock("@/lib/dal", () => ({ requireUser: async () => ({ id: "u1" }) }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { update: vi.fn() } } }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/google/auth", () => ({}));
vi.mock("@/lib/google/resync", () => ({}));
vi.mock("@/lib/google/syncState", () => ({}));

describe("a checkbox that can't save", () => {
  it("says so", async () => {
    const action = vi.fn().mockRejectedValue(new Error("offline"));
    const c = await render(<CheckToggle action={action} id="1" courseId="2" checked={false} labelWhenChecked="a" labelWhenUnchecked="b" />);
    await click(c.querySelector("button")!);
    expect(c.querySelector('[role="alert"]')?.textContent).toBe("Couldn't save. Try again.");
    expect(c.querySelector("button")!.getAttribute("aria-pressed")).toBe("false");
  });
});

describe("a slow delete", () => {
  it("shows it is working and blocks a second press", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    let finish!: () => void;
    const action = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const c = await render(<DeleteButton action={action} hidden={{ id: "1" }} />);
    await click(c.querySelector("button")!);
    expect(c.querySelector("button")!.disabled).toBe(true);
    expect(c.querySelector("button")!.getAttribute("aria-busy")).toBe("true");
    finish();
  });
});

describe("a refused sign-in", () => {
  it("is announced", async () => {
    const c = await render(<AuthForm mode="login" lang="en" action={async () => ({ error: "Incorrect email or password." })} />);
    c.querySelectorAll("input").forEach((i) => i.removeAttribute("required"));
    await submit(c.querySelector("form")!);
    expect(c.querySelector('[role="alert"]')?.textContent).toBe("Incorrect email or password.");
  });
});

describe("a page that crashes", () => {
  it("offers to try again", async () => {
    const retry = vi.fn();
    const c = await render(<ErrorPage error={new Error("x")} unstable_retry={retry} />);
    await click(buttonByText("Try again", c));
    expect(retry).toHaveBeenCalledOnce();
  });
});

describe("saving degree settings", () => {
  it("confirms the save", async () => {
    const data = new FormData();
    data.set("degreeName", "CS");
    data.set("creditsRequired", "120");
    expect(await setDegreeSettings(undefined, data)).toEqual({ message: "Saved." });
  });
});
