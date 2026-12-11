/** @vitest-environment jsdom */
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { DataTable, type DataTableColumn } from "./data-table";

type Row = { id: string; name: string };

const columns: DataTableColumn<Row>[] = [
  {
    id: "name",
    header: "Name",
    cell: (row) => row.name,
  },
];

const rows = Array.from({ length: 12 }, (_, index) => ({
  id: String(index + 1),
  name: `Record ${index + 1}`,
}));

describe("DataTable directory layout", () => {
  it("renders a consistent directory surface with ten rows per page and no unused selection", () => {
    render(
      <DataTable
        columns={columns}
        rows={rows}
        directoryTitle="Records"
        directoryDescription="Manage workspace records."
        summary={<p>Total records: 12</p>}
        toolbarPanel={
          <div role="region" aria-label="Advanced filters">
            Advanced filters
          </div>
        }
      />,
    );

    expect(screen.getByRole("heading", { name: "Records" })).toBeInTheDocument();
    expect(screen.getByText("Manage workspace records.")).toBeInTheDocument();
    expect(screen.getByText("Total records: 12")).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Advanced filters" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/1–10 sur 12/)).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("advances the local page without losing the current row set", () => {
    render(<DataTable columns={columns} rows={rows} />);

    fireEvent.click(screen.getByRole("button", { name: "Page suivante" }));

    expect(screen.getByText(/11–12 sur 12/)).toBeInTheDocument();
  });

  it("sizes non-fill table bodies to content up to a viewport-based limit", () => {
    render(<DataTable columns={columns} rows={rows.slice(0, 2)} fill={false} />);

    const body = screen.getByRole("table").parentElement;
    expect(body).toHaveClass("max-h-[min(50dvh,36rem)]");
    expect(body).not.toHaveClass("flex-1");
  });

  it("selects only rows permitted by the row-selection predicate", () => {
    render(
      <DataTable
        columns={columns}
        rows={rows.slice(0, 2)}
        bulkActions={[{ id: "archive", label: "Archive", onClick: () => undefined }]}
        isRowSelectable={(row) => row.id !== "1"}
      />,
    );

    expect(
      screen.getAllByRole("checkbox", { name: "Sélectionner 1" }).every((checkbox) => checkbox.hasAttribute("disabled")),
    ).toBe(true);

    fireEvent.click(screen.getByRole("checkbox", { name: "Tout sélectionner" }));

    expect(
      screen.getAllByRole("checkbox", { name: "Sélectionner 2" }).every(
        (checkbox) => (checkbox as HTMLInputElement).checked,
      ),
    ).toBe(true);
    expect(screen.getByRole("toolbar", { name: "Actions groupées" })).toBeInTheDocument();
  });

  it("does not reserve a bulk-action row before any rows are selected", () => {
    render(
      <DataTable
        columns={columns}
        rows={rows.slice(0, 2)}
        selectable
        bulkActions={[
          { id: "archive", label: "Archive", onClick: () => undefined },
        ]}
      />,
    );

    expect(screen.queryByTestId("data-table-bulk-actions")).not.toBeInTheDocument();
  });

  it("notifies a parent selection state without a render-phase update", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    function SelectionHarness() {
      const [selectedIds, setSelectedIds] = useState<string[]>([]);
      return (
        <>
          <p>Selected: {selectedIds.join(",") || "none"}</p>
          <DataTable
            columns={columns}
            rows={rows.slice(0, 1)}
            bulkActions={[
              { id: "archive", label: "Archive", onClick: () => undefined },
            ]}
            onSelectionChange={setSelectedIds}
          />
        </>
      );
    }

    try {
      render(<SelectionHarness />);
      fireEvent.click(
        screen.getAllByRole("checkbox", { name: "Sélectionner 1" })[0],
      );

      expect(screen.getByText("Selected: 1")).toBeInTheDocument();
      expect(
        consoleError.mock.calls.flat().join(" "),
      ).not.toContain("Cannot update a component");
    } finally {
      consoleError.mockRestore();
    }
  });
});
