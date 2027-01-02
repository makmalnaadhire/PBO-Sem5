import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuditorRegisterForm } from "./auditor-register-form";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));

function pdf(name: string) {
  return new File([name], name, { type: "application/pdf" });
}

async function setup() {
  const fetchMock = vi.fn(
    async () =>
      new Response(JSON.stringify({ institutions: [] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
  );
  vi.stubGlobal("fetch", fetchMock);
  URL.createObjectURL = vi.fn((file: Blob) => `blob:${(file as File).name}`);
  URL.revokeObjectURL = vi.fn();
  const { container } = render(<AuditorRegisterForm />);
  await screen.findByText(/Belum ada institusi aktif/);
  const input = container.querySelector<HTMLInputElement>(
    "#auditor-credential",
  )!;
  const pick = (...files: File[]) =>
    fireEvent.change(input, { target: { files } });
  return { container, fetchMock, input, pick };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Dokumen kredensial", () => {
  it("menghapus berkas terpilih, lalu mewajibkan dokumen lagi saat dikirim", async () => {
    const { container, fetchMock, input, pick } = await setup();
    pick(pdf("ktp.pdf"), pdf("sertifikat.pdf"));
    expect(
      screen
        .getByRole("link", { name: "Lihat dokumen ktp.pdf di tab baru" })
        .getAttribute("href"),
    ).toBe("blob:ktp.pdf");

    fireEvent.click(
      screen.getByRole("button", { name: "Hapus dokumen ktp.pdf" }),
    );
    expect(screen.queryByText("ktp.pdf")).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:ktp.pdf");
    expect(screen.getByText("sertifikat.pdf")).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(input));

    fireEvent.click(
      screen.getByRole("button", { name: "Hapus dokumen sertifikat.pdf" }),
    );
    fireEvent.submit(container.querySelector("form")!);
    expect(screen.getByText("Dokumen kredensial wajib diunggah.")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("membatasi tiga dokumen dan menolak format yang salah", async () => {
    const { input, pick } = await setup();
    pick(new File(["isi"], "catatan.txt", { type: "text/plain" }));
    expect(screen.getByText(/Format catatan\.txt harus PDF/)).toBeTruthy();

    pick(pdf("1.pdf"), pdf("2.pdf"));
    pick(pdf("3.pdf"), pdf("4.pdf"));
    expect(screen.getAllByRole("button", { name: /Hapus dokumen/ })).toHaveLength(3);
    expect(screen.getByText(/Berkas 4\.pdf tidak ditambahkan/)).toBeTruthy();
    expect(input.disabled).toBe(true);
  });
});
