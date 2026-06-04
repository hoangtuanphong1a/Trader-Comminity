import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import DataTable, { Column } from "./DataTable";

interface Row {
  id: number;
  name: string;
}

const columns: Column<Row>[] = [
  { key: "name", header: "Name", render: (r) => r.name },
];

describe("DataTable", () => {
  it("renders rows", () => {
    render(
      <DataTable
        rows={[
          { id: 1, name: "Alice" },
          { id: 2, name: "Bob" },
        ]}
        columns={columns}
        rowKey={(r) => r.id}
      />,
    );
    expect(screen.getByText("Alice")).toBeInTheDocument();
    expect(screen.getByText("Bob")).toBeInTheDocument();
  });

  it("shows loading spinner when loading", () => {
    const { container } = render(
      <DataTable rows={[]} columns={columns} rowKey={(r) => r.id} loading />,
    );
    expect(container.querySelector(".animate-spin")).toBeTruthy();
  });

  it("shows empty message when no rows", () => {
    render(
      <DataTable
        rows={[]}
        columns={columns}
        rowKey={(r) => r.id}
        emptyMessage="No data"
      />,
    );
    expect(screen.getByText("No data")).toBeInTheDocument();
  });

  it("fires onSelectChange with row id when checkbox clicked", () => {
    const onSelectChange = vi.fn();
    render(
      <DataTable
        rows={[{ id: 7, name: "Alice" }]}
        columns={columns}
        rowKey={(r) => r.id}
        selectable
        selectableId={(r) => r.id}
        selectedIds={new Set()}
        onSelectChange={onSelectChange}
      />,
    );
    const checkboxes = screen.getAllByRole("checkbox");
    // First checkbox is "select all", second is the row
    fireEvent.click(checkboxes[1]);
    expect(onSelectChange).toHaveBeenCalledWith(7, true);
  });

  it("fires onSelectAll when header checkbox clicked", () => {
    const onSelectAll = vi.fn();
    render(
      <DataTable
        rows={[{ id: 1, name: "A" }]}
        columns={columns}
        rowKey={(r) => r.id}
        selectable
        selectableId={(r) => r.id}
        selectedIds={new Set()}
        onSelectAll={onSelectAll}
      />,
    );
    const checkboxes = screen.getAllByRole("checkbox");
    fireEvent.click(checkboxes[0]);
    expect(onSelectAll).toHaveBeenCalledWith(true);
  });
});
