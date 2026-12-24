import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReportFormView } from "@/app/lapor/report-form-view";
import { ReportDetailView } from "@/app/laporan-saya/[id]/report-detail-view";
import type { UserReportDetail } from "@/lib/types";

vi.mock("next/link", async () => {
  // vi.mock is hoisted above imports, so React is loaded inside the factory.
  const React = await import("react");
  return {
    default: function MockLink({
      href,
      children,
      ...props
    }: {
      href?: unknown;
      children?: React.ReactNode;
    } & Record<string, unknown>) {
      const resolved =
        typeof href === "string"
          ? href
          : typeof href === "object" && href !== null && "pathname" in href
            ? String((href as { pathname?: unknown }).pathname ?? "#")
            : "#";
      return React.createElement("a", { href: resolved, ...props }, children);
    },
  };
});

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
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

const REPORT: UserReportDetail = {
  id: "report-1",
  description: "Ramp depan perlu pegangan tangan",
  locationDetail: "Pintu utama",
  status: "submitted",
  upvoteCount: 0,
  rejectionReason: null,
  moderationReason: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  archivedAt: null,
  institution: { id: "inst-1", name: "Gedung Uji", slug: "gedung-uji" },
  media: [],
  timeline: [
    {
      id: "timeline-1",
      fromStatus: null,
      toStatus: "submitted",
      reason: null,
      createdAt: "2026-01-01T00:00:00.000Z",
    },
  ],
  officialReportUrl: null,
  institutionUrl: "/institusi/gedung-uji",
};

function mockFetch() {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      let body: unknown;
      if (url === "/api/auth/me") {
        body = SESSION;
      } else if (url === "/api/institutions/active-options") {
        body = { institutions: [{ id: "inst-1", name: "Gedung Uji", city: "Balikpapan" }] };
      } else if (url === "/api/me/reports/report-1") {
        body = { report: REPORT };
      } else {
        throw new Error(`Unexpected fetch: ${url}`);
      }
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }),
  );
}

function expectUserNavigation(activeLabel: string) {
  return screen
    .findByRole(
      "navigation",
      { name: "Navigasi pengguna" },
      { timeout: 5000 },
    )
    .then((nav) => {
      const links = [
        ["Ringkasan", "/akun"],
        ["Lapor kendala", "/lapor"],
        ["Laporan saya", "/laporan-saya"],
        ["Bookmark", "/bookmark"],
      ] as const;
      for (const [label, href] of links) {
        const link = within(nav).getByRole("link", { name: label });
        expect(link.getAttribute("href")).toBe(href);
      }
      const active = within(nav).getByRole("link", { name: activeLabel });
      expect(active.getAttribute("aria-current")).toBe("page");
    });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Menu pengguna pada halaman laporan", () => {
  it("menampilkan Ringkasan, Lapor kendala, Laporan saya, dan Bookmark di /lapor", async () => {
    mockFetch();
    render(<ReportFormView initialInstitutionId="" />);
    await expectUserNavigation("Lapor kendala");
  });

  it("menampilkan Ringkasan, Lapor kendala, Laporan saya, dan Bookmark di /laporan-saya/[id]", async () => {
    mockFetch();
    render(<ReportDetailView reportId="report-1" />);
    await expectUserNavigation("Laporan saya");
  });
});
