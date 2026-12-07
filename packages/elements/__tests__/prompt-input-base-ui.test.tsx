import type { ComponentProps, ReactNode } from "react";

import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";

import {
  PromptInput,
  PromptInputActionAddAttachments,
  PromptInputActionAddScreenshot,
  PromptInputActionMenu,
  PromptInputActionMenuContent,
  PromptInputActionMenuTrigger,
  PromptInputBody,
  PromptInputTextarea,
} from "../src/prompt-input";

// Stand-in for a Base UI based shadcn dropdown menu. Base UI's Menu.Item has
// no Radix-style `onSelect` prop: unknown props are spread onto the DOM
// element, where React treats `onSelect` as the DOM "select" event, which
// never fires on click. Only `onClick` runs when an item is activated.
// See https://github.com/vercel/ai-elements/issues/498
vi.mock("@repo/shadcn-ui/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: ComponentProps<"div">) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: ComponentProps<"div">) => (
    <div role="menu">{children}</div>
  ),
  DropdownMenuItem: (props: ComponentProps<"div">) => (
    <div role="menuitem" tabIndex={-1} {...props} />
  ),
  DropdownMenuTrigger: ({ children }: ComponentProps<"button">) => children,
}));

const renderMenu = (item: ReactNode) =>
  render(
    <PromptInput onSubmit={vi.fn()}>
      <PromptInputBody>
        <PromptInputActionMenu>
          <PromptInputActionMenuTrigger />
          <PromptInputActionMenuContent>{item}</PromptInputActionMenuContent>
        </PromptInputActionMenu>
        <PromptInputTextarea />
      </PromptInputBody>
    </PromptInput>
  );

const ensureGetDisplayMedia = () => {
  if (!navigator.mediaDevices) {
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {},
      writable: true,
    });
  }
  if (!("getDisplayMedia" in navigator.mediaDevices)) {
    Object.defineProperty(navigator.mediaDevices, "getDisplayMedia", {
      configurable: true,
      value: vi.fn(),
      writable: true,
    });
  }
};

describe("promptInput menu actions with a Base UI style menu", () => {
  it("opens the file picker from PromptInputActionAddAttachments", async () => {
    const user = userEvent.setup();
    const inputClick = vi
      .spyOn(HTMLInputElement.prototype, "click")
      .mockImplementation(vi.fn());

    renderMenu(<PromptInputActionAddAttachments />);
    await user.click(screen.getByText("Add photos or files"));

    expect(inputClick).toHaveBeenCalledOnce();
    inputClick.mockRestore();
  });

  it("starts screen capture from PromptInputActionAddScreenshot", async () => {
    const user = userEvent.setup();
    ensureGetDisplayMedia();
    // The user dismissing the picker is swallowed by the component, which
    // keeps this test focused on whether the capture is started at all.
    const getDisplayMedia = vi
      .spyOn(navigator.mediaDevices, "getDisplayMedia")
      .mockRejectedValue(new DOMException("Dismissed", "AbortError"));

    renderMenu(<PromptInputActionAddScreenshot />);
    await user.click(screen.getByText("Take screenshot"));

    await vi.waitFor(() => {
      expect(getDisplayMedia).toHaveBeenCalledOnce();
    });
    getDisplayMedia.mockRestore();
  });
});
