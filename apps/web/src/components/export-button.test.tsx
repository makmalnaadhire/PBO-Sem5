import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ExportButton } from "./export-button";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Tombol ekspor", () => {
  it("mengunduh berkas dan memulihkan tombol setelah selesai", async () => {
    URL.createObjectURL = vi.fn(() => "blob:unduhan");
    URL.revokeObjectURL = vi.fn();
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(new Blob(["isi"], { type: "application/pdf" }), {
            status: 200,
            headers: {
              "content-type": "application/pdf",
              "content-disposition": 'attachment; filename="hasil-uji.pdf"',
            },
          }),
      ),
    );
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    const user = userEvent.setup();
    render(
      <ExportButton
        href="/api/audits/a/export?format=pdf"
        label="Unduh PDF"
        busyLabel="Mengunduh PDF..."
      />,
    );
    const button = screen.getByRole("button", { name: "Unduh PDF" });
    await user.click(button);

    await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1),
    );
  });

  it("mengembalikan tombol dan menampilkan galat saat unduhan gagal", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 500 })),
    );
    const user = userEvent.setup();
    render(
      <ExportButton
        href="/api/audits/a/export?format=pdf"
        label="Unduh PDF"
        busyLabel="Mengunduh PDF..."
      />,
    );
    const button = screen.getByRole("button", { name: "Unduh PDF" });
    await user.click(button);

    await waitFor(() =>
      expect(
        screen.getByText(
          "Unduhan gagal disiapkan. Periksa koneksi lalu coba lagi.",
        ),
      ).toBeTruthy(),
    );
    expect((button as HTMLButtonElement).disabled).toBe(false);
    expect(button.getAttribute("aria-busy")).toBe("false");
  });
});
