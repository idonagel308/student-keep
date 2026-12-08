// Minimal DOM test helpers (React's own act, no testing library). Use in
// files that start with: // @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach } from "vitest";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const cleanups: (() => void)[] = [];
afterEach(() => {
  cleanups.splice(0).forEach((c) => c());
});

export async function render(node: ReactNode) {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  await act(async () => root.render(node));
  cleanups.push(() => {
    act(() => root.unmount());
    container.remove();
  });
  return container;
}

export const click = (el: Element) => act(async () => (el as HTMLElement).click());

export const submit = (form: Element, submitter?: Element) =>
  act(async () => (form as HTMLFormElement).requestSubmit(submitter as HTMLElement | undefined));

export const pressEscape = () =>
  act(async () => {
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  });

export const buttonByText = (text: string, root: ParentNode = document) =>
  [...root.querySelectorAll("button")].find((b) => b.textContent?.trim() === text)!;
