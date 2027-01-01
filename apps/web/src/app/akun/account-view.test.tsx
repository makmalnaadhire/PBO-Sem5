import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AccountView } from "./account-view";
import type { ReportStatus } from "@/lib/types";

vi.mock("next/navigation", () => ({
  usePathname: () => "/akun",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

const SESSION = {
  user: {
    id: "user-1",
    email: "pengguna@edutrax.local",
    fullName: "Pengguna Uji",
    role: "user",
    status: "active",
  },
  auditorProfile: null,
};

function report(id: number, status: ReportStatus) {
  return {
    id: `report-${id}`,
    description: "Ramp terlalu curam",
    locationDetail: "Pintu utama",
    status,
    upvoteCount: 0,
    rejectionReason: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    archivedAt: null,
    institution: { id: `inst-${id}`, name: `Gedung ${id}`, slug: `gedung-${id}` },
  };
}

function mockFetch(reportResponses: Array<{ status: number; body: unknown }>) {
  let call = 0;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      let response: { status: number; body: unknown };
      if (url === "/api/auth/me") {
        response = { status: 200, body: SESSION };
      } else if (url === "/api/me/reports") {
        response = reportResponses[Math.min(call, reportResponses.length - 1)];
        call += 1;
      } else if (url === "/api/me/bookmarks") {
        response = { status: 200, body: { bookmarks: [] } };
      } else {
        throw new Error(`Unexpected fetch: ${url}`);
      }
      return new Response(JSON.stringify(response.body), {
        status: response.status,
        headers: { "content-type": "application/json" },
      });
    }),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Ringkasan akun", () => {
  it("menampilkan tiga laporan terbaru dan jumlah per keadaan", async () => {
    mockFetch([
      {
        status: 200,
        body: {
          reports: [
            report(1, "submitted"),
            report(2, "in_audit"),
            report(3, "published"),
            report(4, "rejected"),
          ],
        },
      },
    ]);
    render(<AccountView />);

    await screen.findByText(
      "4 laporan: 2 sedang diproses, 1 sudah terbit, 1 ditolak.",
    );
    const section = screen.getByRole("region", { name: "Laporan terbaru" });
    expect(within(section).getAllByRole("listitem")).toHaveLength(3);
    expect(
      within(section)
        .getByRole("link", { name: "Lihat semua 4 laporan" })
        .getAttribute("href"),
    ).toBe("/laporan-saya");
  });

  it("menjelaskan keadaan kosong", async () => {
    mockFetch([{ status: 200, body: { reports: [] } }]);
    render(<AccountView />);
    await screen.findByText(/Anda belum mengirim laporan/);
    await screen.findByRole("link", { name: "Buka direktori" });
  });

  it("bisa memuat ulang laporan yang gagal tanpa menghilangkan bagian lain", async () => {
    mockFetch([
      { status: 500, body: { message: "Gangguan server" } },
      { status: 200, body: { reports: [report(1, "submitted")] } },
    ]);
    render(<AccountView />);
    await screen.findByRole("alert");
    expect(screen.getByRole("region", { name: "Profil" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    await screen.findByRole("link", { name: "Gedung 1" });
  });
});
