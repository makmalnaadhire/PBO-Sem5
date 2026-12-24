import { render, screen, waitFor } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReportFormView } from "@/app/lapor/report-form-view";

vi.mock("next/link", async () => {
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
  usePathname: () => "/lapor",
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

type ReportPostHandler = (body: FormData) => Promise<Response> | Response;

function mockFetch(onReportPost: ReportPostHandler) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "/api/auth/me") {
        return new Response(JSON.stringify(SESSION), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (url === "/api/institutions/active-options") {
        return new Response(
          JSON.stringify({
            institutions: [
              {
                id: "inst-1",
                name: "Gedung Uji",
                city: "Balikpapan",
              },
            ],
          }),
          {
            status: 200,
            headers: { "content-type": "application/json" },
          },
        );
      }
      if (url === "/api/reports" && init?.method === "POST") {
        if (!(init.body instanceof FormData)) {
          throw new Error("Expected FormData body");
        }
        return onReportPost(init.body);
      }
      throw new Error(`Unexpected fetch: ${url}`);
    }),
  );
}

function validPhoto() {
  return new File(
    [
      new Uint8Array([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x00,
      ]),
    ],
    "bukti.png",
    { type: "image/png" },
  );
}

async function fillValidReport(user: UserEvent) {
  render(<ReportFormView initialInstitutionId="" />);
  const institution = await screen.findByLabelText("Institusi");
  await user.selectOptions(institution, "inst-1");
  await user.type(screen.getByLabelText("Deskripsi kendala"), "Ramp depan rusak");
  await user.type(screen.getByLabelText("Lokasi detail"), "Lantai 1");
  const fileInput = document.getElementById("report-photos") as HTMLInputElement;
  await user.upload(fileInput, validPhoto());
}

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => "blob:preview");
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Form laporan", () => {
  it("memvalidasi kolom saat ditinggalkan", async () => {
    mockFetch(() => {
      throw new Error("tidak dipanggil");
    });
    const user = userEvent.setup();
    render(<ReportFormView initialInstitutionId="" />);
    const description = (await screen.findByLabelText(
      "Deskripsi kendala",
    )) as HTMLTextAreaElement;
    await user.type(description, "abc");
    expect(
      screen.queryByText("Deskripsi kendala minimal 5 karakter."),
    ).toBeNull();

    await user.tab();
    expect(
      screen.getByText("Deskripsi kendala minimal 5 karakter."),
    ).toBeTruthy();
    expect(description.getAttribute("aria-invalid")).toBe("true");
    expect(description.getAttribute("aria-describedby")).toContain(
      "report-description-error",
    );
  });

  it("menampilkan status memuat, memulihkan tombol, dan tidak menampilkan centang saat kirim gagal", async () => {
    let resolvePost: ((response: Response) => void) | null = null;
    mockFetch(
      () =>
        new Promise<Response>((resolve) => {
          resolvePost = resolve;
        }),
    );
    const user = userEvent.setup();
    await fillValidReport(user);

    const submit = screen.getByRole("button", { name: "Kirim laporan" });
    await user.click(submit);
    expect(submit.getAttribute("aria-busy")).toBe("true");
    expect((submit as HTMLButtonElement).disabled).toBe(true);
    expect(
      screen.getByRole("button", { name: "Mengirim laporan..." }),
    ).toBeTruthy();

    resolvePost!(
      new Response(JSON.stringify({ message: "Gagal" }), {
        status: 500,
        headers: { "content-type": "application/json" },
      }),
    );
    await waitFor(() => expect((submit as HTMLButtonElement).disabled).toBe(false));
    expect(submit.getAttribute("aria-busy")).toBe("false");
    expect(document.querySelector(".success-checkmark")).toBeNull();
    expect(screen.queryByText(/Laporan berhasil dikirim/)).toBeNull();
    expect(screen.getByRole("alert")).toBeTruthy();
  });

  it("menampilkan centang hanya setelah laporan berhasil dikirim", async () => {
    mockFetch(
      () =>
        new Response(
          JSON.stringify({
            report: { id: "report-new", status: "submitted" },
          }),
          {
            status: 200,
            headers: { "content-type": "application/json" },
          },
        ),
    );
    const user = userEvent.setup();
    await fillValidReport(user);
    await user.click(screen.getByRole("button", { name: "Kirim laporan" }));

    await waitFor(() =>
      expect(screen.getByText(/Laporan berhasil dikirim/)).toBeTruthy(),
    );
    expect(document.querySelector(".success-checkmark")).not.toBeNull();
  });
});
