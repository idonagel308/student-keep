// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { ActionForm, type ActionState } from "./ActionForm";
import { AuthForm } from "./AuthForm";
import { Modal } from "./Modal";
import { buttonByText, click, pressEscape, render, submit } from "@/test/dom";

function form(action: (s: ActionState, f: FormData) => Promise<ActionState>, resetOnSuccess = true) {
  return (
    <ActionForm action={action} resetOnSuccess={resetOnSuccess}>
      {() => (
        <>
          <input name="title" defaultValue="" />
          <button type="submit">Save</button>
          <button type="submit" name="force" value="1">
            Force
          </button>
        </>
      )}
    </ActionForm>
  );
}
const field = (c: ParentNode) => c.querySelector<HTMLInputElement>('input[name="title"]')!;

describe("ActionForm", () => {
  it("keeps what was typed when the action returns an error", async () => {
    const c = await render(form(async () => ({ error: "nope" })));
    field(c).value = "Spring 2027";
    await submit(c.querySelector("form")!);
    expect(c.querySelector('[role="alert"]')?.textContent).toBe("nope");
    expect(field(c).value).toBe("Spring 2027");
  });

  it("clears the fields after a success", async () => {
    const c = await render(form(async () => undefined));
    field(c).value = "Spring 2027";
    await submit(c.querySelector("form")!);
    expect(field(c).value).toBe("");
  });

  it("sends the pressed button's name and value", async () => {
    const action = vi.fn(async (_s: ActionState, _f: FormData) => undefined);
    const c = await render(form(action));
    await submit(c.querySelector("form")!, buttonByText("Force", c));
    expect(action.mock.calls[0][1].get("force")).toBe("1");
  });
});

describe("AuthForm", () => {
  it("keeps the email after a refused sign-in", async () => {
    const c = await render(<AuthForm mode="login" lang="en" action={async () => ({ error: "Incorrect email or password." })} />);
    const email = c.querySelector<HTMLInputElement>("#email")!;
    email.value = "a@b.test";
    c.querySelector<HTMLInputElement>("#password")!.removeAttribute("required");
    await submit(c.querySelector("form")!);
    expect(email.value).toBe("a@b.test");
  });
});

describe("Modal", () => {
  const modal = (
    <Modal title="Edit" trigger={(open) => <button onClick={open}>Open</button>}>
      {() => (
        <form>
          <textarea name="answer" defaultValue="" />
        </form>
      )}
    </Modal>
  );
  const dialog = () => document.querySelector('[role="dialog"]');

  it("closes on Escape when nothing was typed", async () => {
    const c = await render(modal);
    await click(buttonByText("Open", c));
    await pressEscape();
    expect(dialog()).toBeNull();
  });

  it("asks before throwing away typed text, on Escape and on an outside press", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const c = await render(modal);
    await click(buttonByText("Open", c));
    document.querySelector("textarea")!.value = "half an answer";
    await pressEscape();
    document.querySelector(".dialog-backdrop")!.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(dialog()).not.toBeNull();
    confirm.mockReturnValue(true);
    await pressEscape();
    expect(dialog()).toBeNull();
    confirm.mockRestore();
  });
});
