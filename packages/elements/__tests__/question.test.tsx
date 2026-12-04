import type { FormEvent, KeyboardEvent } from "react";

import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";

import {
  Question,
  QuestionInput,
  QuestionOption,
  QuestionOptions,
  QuestionPrompt,
  QuestionSubmit,
} from "../src/question";

const preventNavigation = (event: KeyboardEvent<HTMLDivElement>) => {
  event.preventDefault();
};

describe("question", () => {
  it.each([
    ["ArrowRight", "East", "West"],
    ["ArrowLeft", "West", "East"],
    ["ArrowDown", "East", "West"],
    ["ArrowUp", "West", "East"],
    ["ArrowRight", "North", "East"],
    ["ArrowLeft", "East", "North"],
  ])(
    "moves focus and selection with %s from %s to %s",
    async (key, from, to) => {
      const user = userEvent.setup();
      render(
        <Question>
          <QuestionOptions aria-label="Region">
            <QuestionOption value="east">East</QuestionOption>
            <QuestionOption disabled value="central">
              Central
            </QuestionOption>
            <QuestionOption value="west">West</QuestionOption>
            <QuestionOption value="north">North</QuestionOption>
          </QuestionOptions>
        </Question>
      );
      const source = screen.getByRole("radio", { name: from });
      const target = screen.getByRole("radio", { name: to });
      await user.click(source);
      await user.keyboard(`{${key}}`);
      expect(target).toHaveFocus();
      expect(target).toHaveAttribute("aria-checked", "true");
      expect(source).toHaveAttribute("aria-checked", "false");
    }
  );

  it("lets consumers prevent arrow-key navigation", async () => {
    const user = userEvent.setup();
    render(
      <Question>
        <QuestionOptions onKeyDown={preventNavigation}>
          <QuestionOption value="east">East</QuestionOption>
          <QuestionOption value="west">West</QuestionOption>
        </QuestionOptions>
      </Question>
    );
    const east = screen.getByRole("radio", { name: "East" });
    await user.click(east);
    await user.keyboard("{ArrowRight}");
    expect(east).toHaveFocus();
    expect(east).toHaveAttribute("aria-checked", "true");
  });

  it("submits one selected option", async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn();

    render(
      <Question onSubmit={handleSubmit}>
        <QuestionPrompt>Where should we deploy?</QuestionPrompt>
        <QuestionOptions>
          <QuestionOption value="iad1">Washington, D.C.</QuestionOption>
          <QuestionOption value="sfo1">San Francisco</QuestionOption>
        </QuestionOptions>
        <QuestionSubmit />
      </Question>
    );

    await user.click(screen.getByRole("radio", { name: "San Francisco" }));
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(handleSubmit).toHaveBeenCalledWith(
      {
        selectedValues: ["sfo1"],
        text: undefined,
      },
      expect.anything()
    );
  });

  it("replaces the selected option in single selection mode", async () => {
    const user = userEvent.setup();

    render(
      <Question>
        <QuestionOptions>
          <QuestionOption value="one">One</QuestionOption>
          <QuestionOption value="two">Two</QuestionOption>
        </QuestionOptions>
      </Question>
    );

    const first = screen.getByRole("radio", { name: "One" });
    const second = screen.getByRole("radio", { name: "Two" });
    await user.click(first);
    await user.click(second);

    expect(first).toHaveAttribute("aria-checked", "false");
    expect(second).toHaveAttribute("aria-checked", "true");
  });

  it("submits multiple selected options", async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn();

    render(
      <Question onSubmit={handleSubmit} selectionMode="multiple">
        <QuestionOptions aria-label="Features">
          <QuestionOption value="search">Search</QuestionOption>
          <QuestionOption value="export">Export</QuestionOption>
        </QuestionOptions>
        <QuestionSubmit>Continue</QuestionSubmit>
      </Question>
    );

    await user.click(screen.getByRole("checkbox", { name: "Search" }));
    await user.click(screen.getByRole("checkbox", { name: "Export" }));
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(handleSubmit).toHaveBeenCalledWith(
      {
        selectedValues: ["search", "export"],
        text: undefined,
      },
      expect.anything()
    );
  });

  it("submits a trimmed freeform response", async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn();

    render(
      <Question onSubmit={handleSubmit}>
        <QuestionInput aria-label="Answer" />
        <QuestionSubmit />
      </Question>
    );

    await user.type(
      screen.getByRole("textbox", { name: "Answer" }),
      "  My project  "
    );
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(handleSubmit).toHaveBeenCalledWith(
      {
        selectedValues: [],
        text: "My project",
      },
      expect.anything()
    );
  });

  it("submits selected options and freeform text together", async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn();

    render(
      <Question onSubmit={handleSubmit} selectionMode="multiple">
        <QuestionOptions>
          <QuestionOption value="typescript">TypeScript</QuestionOption>
        </QuestionOptions>
        <QuestionInput aria-label="Other requirements" />
        <QuestionSubmit />
      </Question>
    );

    await user.click(screen.getByRole("checkbox", { name: "TypeScript" }));
    await user.type(
      screen.getByRole("textbox", { name: "Other requirements" }),
      "Include tests"
    );
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(handleSubmit).toHaveBeenCalledWith(
      {
        selectedValues: ["typescript"],
        text: "Include tests",
      },
      expect.anything()
    );
  });

  it("disables submission until a response is present", async () => {
    const user = userEvent.setup();

    render(
      <Question>
        <QuestionInput aria-label="Answer" />
        <QuestionSubmit />
      </Question>
    );

    const submit = screen.getByRole("button", { name: "Submit" });
    expect(submit).toBeDisabled();

    await user.type(screen.getByRole("textbox", { name: "Answer" }), "Answer");
    expect(submit).toBeEnabled();
  });

  it("passes the form event through and supports async submission", async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn(
      async (_response, event: FormEvent<HTMLFormElement>) => {
        expect(event.currentTarget).toHaveAttribute("data-question", "example");
        await Promise.resolve();
      }
    );

    render(
      <Question data-question="example" onSubmit={handleSubmit}>
        <QuestionInput aria-label="Answer" />
        <QuestionSubmit />
      </Question>
    );

    await user.type(screen.getByRole("textbox", { name: "Answer" }), "Answer");
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(handleSubmit).toHaveBeenCalledOnce();
  });

  it("reports value changes", async () => {
    const user = userEvent.setup();
    const handleValueChange = vi.fn();

    render(
      <Question onValueChange={handleValueChange}>
        <QuestionOptions>
          <QuestionOption value="yes">Yes</QuestionOption>
        </QuestionOptions>
      </Question>
    );

    await user.click(screen.getByRole("radio", { name: "Yes" }));

    expect(handleValueChange).toHaveBeenCalledWith({
      selectedValues: ["yes"],
      text: "",
    });
  });
});
