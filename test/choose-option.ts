import { act, fireEvent, screen } from "@testing-library/react";

/**
 * Picks a value in the console's custom select (a button opening a listbox), the way a person does:
 * open the list, then click the option. `option` matches the code or its readable label
 * ("NO_CAPACITY" also finds "No capacity"), or its submitted value. A native input, textarea or select simply receives the value.
 */
export function chooseOption(selectLabel: string | RegExp, option: string): void {
  const control = screen.getByLabelText(selectLabel);
  if (control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement || control instanceof HTMLSelectElement) {
    fireEvent.change(control, { target: { value: option } });
    return;
  }
  fireEvent.click(control);
  const pattern = new RegExp(`^${option.replace(/[_\s]+/g, "[_\\s]+")}$`, "i");
  const byValue = screen
    .queryAllByRole("option")
    .find((el) => el.getAttribute("data-value") === option);
  fireEvent.click(byValue ?? screen.getByRole("option", { name: pattern }));
}


/** Lets pending queries resolve so a select's options are rendered. Never polls the listbox. */
export async function settle(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}
