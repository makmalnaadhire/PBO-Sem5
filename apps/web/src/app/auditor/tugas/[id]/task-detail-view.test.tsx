import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuditorTaskDetailView } from "./task-detail-view";
import type { AuditorTaskDetail } from "@/lib/types";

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

const navigationMocks = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/auditor/tugas/task-1",
  useRouter: () => ({
    push: navigationMocks.push,
    replace: navigationMocks.replace,
    refresh: vi.fn(),
  }),
}));

const SESSION = {
  user: {
    id: "auditor-1",
    email: "auditor@edutrax.local",
    fullName: "Auditor Uji",
    role: "auditor",
    status: "active",
  },
  auditorProfile: {
    homeInstitutionId: null,
    homeInstitutionName: null,
    verifiedAt: "2026-01-01T00:00:00.000Z",
    rejectionReason: null,
  },
};

const TEMPLATE_ITEMS: AuditorTaskDetail["template"]["items"] = [
  {
    indicatorId: "ind-1",
    zoneName: "Zona Masuk",
    zoneDescription: null,
    zoneSortOrder: 1,
    indicatorName: "Pintu utama",
    indicatorDescription: null,
    indicatorSortOrder: 1,
    isCritical: false,
    stage: 1,
    weight: 50,
  },
  {
    indicatorId: "ind-2",
    zoneName: "Zona Dalam",
    zoneDescription: null,
    zoneSortOrder: 2,
    indicatorName: "Ramp",
    indicatorDescription: null,
    indicatorSortOrder: 1,
    isCritical: false,
    stage: 2,
    weight: 50,
  },
];

function makeTask(
  overrides: Partial<AuditorTaskDetail> = {},
): AuditorTaskDetail {
  return {
    id: "task-1",
    role: "lead",
    reportId: "report-1",
    monitorRequired: false,
    startedAt: "2026-01-01T00:00:00.000Z",
    completedAt: "2026-01-02T00:00:00.000Z",
    monitorApprovedAt: null,
    revisionCount: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
    report: {
      id: "report-1",
      description: "Pintu utama perlu perbaikan",
      locationDetail: "Lantai 1",
      status: "in_audit",
      upvoteCount: 0,
      rejectionReason: null,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      media: [],
    },
    institution: {
      id: "inst-1",
      name: "Gedung Uji",
      slug: "gedung-uji",
      address: "Jl. Uji",
      city: "Balikpapan",
    },
    leadAuditor: { userId: "auditor-1", fullName: "Auditor Uji" },
    monitorAuditor: { userId: "monitor-1", fullName: "Monitor Uji" },
    template: {
      id: "template-1",
      versionNumber: 1,
      notes: null,
      items: TEMPLATE_ITEMS,
    },
    stages: [
      { stage: 1, completed: true, completedAt: "2026-01-02T00:00:00.000Z" },
      { stage: 2, completed: true, completedAt: "2026-01-02T00:00:00.000Z" },
    ],
    entries: [
      {
        indicatorId: "ind-1",
        stage: 1,
        valueNumeric: 80,
        finding: "Temuan awal",
        updatedAt: "2026-01-02T00:00:00.000Z",
      },
      {
        indicatorId: "ind-2",
        stage: 2,
        valueNumeric: 70,
        finding: "",
        updatedAt: "2026-01-02T00:00:00.000Z",
      },
    ],
    monitorNotes: [],
    revisionReasons: [],
    scorePreview: {
      computedScore: 75,
      finalScore: 75,
      capped: false,
      capReason: null,
      criticalIndicators: [],
    },
    scoreSnapshot: null,
    exportUrls: null,
    ...overrides,
  };
}

function mockTaskFetch(
  task: AuditorTaskDetail,
  options: { stageStatus?: number; publishStatus?: number } = {},
) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      const method = init?.method ?? "GET";
      if (url === "/api/auth/me") {
        return new Response(JSON.stringify(SESSION), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (url === "/api/auditor/tasks/task-1" && method === "GET") {
        return new Response(JSON.stringify({ task }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (
        url === "/api/auditor/tasks/task-1/stages/1" &&
        method === "PUT"
      ) {
        const status = options.stageStatus ?? 200;
        return new Response(
          JSON.stringify(
            status >= 400
              ? { message: "Server sibuk." }
              : { stage: { stage: 1, reportStatus: "in_audit" } },
          ),
          {
            status,
            headers: { "content-type": "application/json" },
          },
        );
      }
      if (
        url === "/api/auditor/tasks/task-1/publish" &&
        method === "POST"
      ) {
        const status = options.publishStatus ?? 200;
        return new Response(
          JSON.stringify(
            status >= 400
              ? { message: "Server sibuk." }
              : {
                  status: "published",
                  scoreSnapshot: { id: "snap-1", totalScore: 81.6 },
                },
          ),
          {
            status,
            headers: { "content-type": "application/json" },
          },
        );
      }
      if (url === "/api/auth/logout") {
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      throw new Error(`Unexpected fetch: ${url}`);
    }),
  );
}

async function renderTask(
  task: AuditorTaskDetail,
  options: { stageStatus?: number; publishStatus?: number } = {},
) {
  mockTaskFetch(task, options);
  render(<AuditorTaskDetailView taskId="task-1" />);
  await screen.findByLabelText(
    "Nilai Pintu utama",
    {},
    { timeout: 5000 },
  );
}

function logoutCalls() {
  const fetchMock = fetch as unknown as {
    mock: { calls: Array<[RequestInfo | URL, RequestInit?]> };
  };
  return fetchMock.mock.calls.filter(([input]) => {
    const url = typeof input === "string" ? input : input.toString();
    return url === "/api/auth/logout";
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Tugas audit: isian tahap belum disimpan", () => {
  it("menyimpan isian di state halaman saat berpindah tahap dan menandai Belum disimpan", async () => {
    const user = userEvent.setup();
    await renderTask(makeTask());

    const value = screen.getByLabelText("Nilai Pintu utama");
    const finding = screen.getByLabelText("Temuan Pintu utama");
    await user.clear(value);
    await user.type(value, "92");
    await user.clear(finding);
    await user.type(finding, "Temuan baru");

    const stageSelector = screen.getByRole("group", {
      name: "Pilih tahap audit",
    });
    const stageOneButton = within(stageSelector).getByRole("button", {
      name: /Tahap 1/,
    });
    expect(stageOneButton.textContent).toContain("Belum disimpan");

    await user.click(
      within(stageSelector).getByRole("button", { name: /Tahap 2/ }),
    );
    const stageTwoValue = (await screen.findByLabelText(
      "Nilai Ramp",
    )) as HTMLInputElement;
    expect(stageTwoValue.value).toBe("70");

    await user.click(
      within(stageSelector).getByRole("button", { name: /Tahap 1/ }),
    );
    const restoredValue = (await screen.findByLabelText(
      "Nilai Pintu utama",
    )) as HTMLInputElement;
    const restoredFinding = screen.getByLabelText(
      "Temuan Pintu utama",
    ) as HTMLTextAreaElement;
    expect(restoredValue.value).toBe("92");
    expect(restoredFinding.value).toBe("Temuan baru");

    const beforeUnload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(beforeUnload);
    expect(beforeUnload.defaultPrevented).toBe(true);
  });

  it("menonaktifkan Terbitkan skor dan menampilkan pesan selama ada isian belum disimpan", async () => {
    const user = userEvent.setup();
    await renderTask(makeTask());

    const publishButton = screen.getByRole("button", {
      name: "Terbitkan skor",
    }) as HTMLButtonElement;
    expect(publishButton.disabled).toBe(false);

    await user.type(screen.getByLabelText("Nilai Pintu utama"), "5");
    expect(publishButton.disabled).toBe(true);
    expect(
      screen.getByText(
        "Masih ada isian tahap yang belum disimpan. Simpan atau batalkan perubahan terlebih dahulu.",
      ),
    ).toBeTruthy();
  });

  it("membatalkan logout dan mempertahankan isian saat dialog dibatalkan", async () => {
    const user = userEvent.setup();
    await renderTask(makeTask());

    const value = screen.getByLabelText("Nilai Pintu utama") as HTMLInputElement;
    await user.clear(value);
    await user.type(value, "92");

    await user.click(screen.getByRole("button", { name: "Keluar" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Ada isian tahap audit yang belum disimpan. Yakin ingin meninggalkan halaman?",
    });
    const cancel = within(dialog).getByRole("button", { name: "Batal" });
    expect(document.activeElement).toBe(cancel);
    await user.click(cancel);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(logoutCalls()).toHaveLength(0);
    expect(navigationMocks.replace).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Keluar" }),
    );
    expect(value.value).toBe("92");

    const beforeUnload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(beforeUnload);
    expect(beforeUnload.defaultPrevented).toBe(true);
  });

  it("melanjutkan logout tanpa peringatan browser setelah dialog dikonfirmasi", async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, "confirm");
    await renderTask(makeTask());

    await user.type(screen.getByLabelText("Nilai Pintu utama"), "91");
    await user.click(screen.getByRole("button", { name: "Keluar" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Ada isian tahap audit yang belum disimpan. Yakin ingin meninggalkan halaman?",
    });
    await user.click(
      within(dialog).getByRole("button", { name: "Tinggalkan halaman" }),
    );
    await waitFor(() => expect(logoutCalls()).toHaveLength(1));
    expect(navigationMocks.replace).toHaveBeenCalledWith("/masuk?keluar=1");
    expect(confirmSpy).not.toHaveBeenCalled();

    const beforeUnload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(beforeUnload);
    expect(beforeUnload.defaultPrevented).toBe(false);
  });

  it("langsung logout tanpa dialog bila tidak ada perubahan tahap", async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, "confirm");
    await renderTask(makeTask());

    await user.click(screen.getByRole("button", { name: "Keluar" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(logoutCalls()).toHaveLength(1));
    expect(navigationMocks.replace).toHaveBeenCalledWith("/masuk?keluar=1");
    expect(confirmSpy).not.toHaveBeenCalled();

    const beforeUnload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(beforeUnload);
    expect(beforeUnload.defaultPrevented).toBe(false);
  });

  it("membatalkan pindah halaman dengan Escape dan mempertahankan isian", async () => {
    const user = userEvent.setup();
    await renderTask(makeTask());

    const value = screen.getByLabelText("Nilai Pintu utama") as HTMLInputElement;
    await user.clear(value);
    await user.type(value, "92");
    const link = screen.getByRole("link", {
      name: "Kembali ke daftar tugas",
    });
    await user.click(link);
    const dialog = await screen.findByRole("dialog", {
      name: "Ada isian tahap audit yang belum disimpan. Yakin ingin meninggalkan halaman?",
    });
    expect(document.activeElement).toBe(
      within(dialog).getByRole("button", { name: "Batal" }),
    );
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(navigationMocks.push).not.toHaveBeenCalled();
    expect(value.value).toBe("92");
    expect(document.activeElement).toBe(link);

    const beforeUnload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(beforeUnload);
    expect(beforeUnload.defaultPrevented).toBe(true);
  });

  it("melanjutkan pindah halaman setelah dialog dikonfirmasi", async () => {
    const user = userEvent.setup();
    await renderTask(makeTask());

    await user.type(screen.getByLabelText("Nilai Pintu utama"), "90");
    await user.click(
      screen.getByRole("link", { name: "Kembali ke daftar tugas" }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: "Ada isian tahap audit yang belum disimpan. Yakin ingin meninggalkan halaman?",
    });
    await user.click(
      within(dialog).getByRole("button", { name: "Tinggalkan halaman" }),
    );

    expect(navigationMocks.push).toHaveBeenCalledWith("/auditor/tugas");
    const beforeUnload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(beforeUnload);
    expect(beforeUnload.defaultPrevented).toBe(false);
  });

  it("langsung pindah halaman tanpa dialog bila tidak ada perubahan tahap", async () => {
    const user = userEvent.setup();
    await renderTask(makeTask());

    const link = screen.getByRole("link", {
      name: "Kembali ke daftar tugas",
    });
    const preventDefault = (event: MouseEvent) => event.preventDefault();
    document.addEventListener("click", preventDefault);
    await user.click(link);
    document.removeEventListener("click", preventDefault);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(navigationMocks.push).not.toHaveBeenCalled();
  });

  it("dialog konfirmasi penerbitan menahan fokus dan membuat latar inert", async () => {
    const user = userEvent.setup();
    await renderTask(makeTask());

    const trigger = screen.getByRole("button", { name: "Terbitkan skor" });
    await user.click(trigger);
    const dialog = screen.getByRole("dialog", {
      name: "Konfirmasi penerbitan skor",
    });
    expect(trigger.closest("[inert]")).not.toBeNull();
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(
      within(dialog).getByRole("button", { name: "Ya, terbitkan sekarang" }),
    ).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "Batal" })).toBeTruthy();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(trigger.closest("[inert]")).toBeNull();
  });

  it("memvalidasi nilai 0-100 saat kolom ditinggalkan", async () => {
    const user = userEvent.setup();
    await renderTask(makeTask());

    const value = screen.getByLabelText("Nilai Pintu utama") as HTMLInputElement;
    await user.clear(value);
    await user.type(value, "150");
    expect(
      screen.queryByText("Nilai indikator harus di antara 0 dan 100."),
    ).toBeNull();

    await user.tab();
    expect(
      screen.getByText("Nilai indikator harus di antara 0 dan 100."),
    ).toBeTruthy();
    expect(value.getAttribute("aria-invalid")).toBe("true");
    expect(value.getAttribute("aria-describedby")).toContain(
      `${value.id}-error`,
    );
  });

  it("mengembalikan tombol Simpan dan tidak menampilkan centang saat penyimpanan gagal", async () => {
    const user = userEvent.setup();
    await renderTask(makeTask(), { stageStatus: 500 });

    await user.clear(screen.getByLabelText("Nilai Pintu utama"));
    await user.type(screen.getByLabelText("Nilai Pintu utama"), "85");
    const saveButton = screen.getByRole("button", {
      name: /Simpan Tahap 1/,
    }) as HTMLButtonElement;
    await user.click(saveButton);

    await waitFor(() =>
      expect(
        screen.getByText("Terjadi gangguan pada server. Coba lagi."),
      ).toBeTruthy(),
    );
    await waitFor(() => expect(saveButton.disabled).toBe(false));
    expect(saveButton.getAttribute("aria-busy")).toBe("false");
    expect(document.querySelector(".success-checkmark")).toBeNull();
  });

  it("tidak menampilkan centang saat penerbitan skor gagal", async () => {
    const user = userEvent.setup();
    await renderTask(makeTask(), { publishStatus: 500 });

    await user.click(
      screen.getByRole("button", { name: "Terbitkan skor" }),
    );
    const dialog = screen.getByRole("dialog", {
      name: "Konfirmasi penerbitan skor",
    });
    await user.click(
      within(dialog).getByRole("button", {
        name: "Ya, terbitkan sekarang",
      }),
    );

    await waitFor(() =>
      expect(
        screen.getByText("Terjadi gangguan pada server. Coba lagi."),
      ).toBeTruthy(),
    );
    expect(document.querySelector(".success-checkmark")).toBeNull();
    expect(
      screen.queryByText(
        "Skor aksesibilitas telah diterbitkan dan tersedia di direktori publik.",
      ),
    ).toBeNull();
  });

  it("menampilkan centang setelah penerbitan skor berhasil", async () => {
    const user = userEvent.setup();
    await renderTask(makeTask());

    await user.click(
      screen.getByRole("button", { name: "Terbitkan skor" }),
    );
    const dialog = screen.getByRole("dialog", {
      name: "Konfirmasi penerbitan skor",
    });
    await user.click(
      within(dialog).getByRole("button", {
        name: "Ya, terbitkan sekarang",
      }),
    );

    const message = await screen.findByText(
      "Skor aksesibilitas telah diterbitkan dan tersedia di direktori publik.",
    );
    const alert = message.closest("p");
    expect(alert).not.toBeNull();
    expect(alert?.closest("aside")).not.toBeNull();
    expect(alert?.getAttribute("role")).toBeNull();
    expect(alert?.getAttribute("tabindex")).toBe("-1");
    await waitFor(() => expect(document.activeElement).toBe(alert));
    expect(
      screen.getAllByText(
        "Skor aksesibilitas telah diterbitkan dan tersedia di direktori publik.",
      ),
    ).toHaveLength(1);
    expect(document.querySelector(".success-checkmark")).not.toBeNull();
  });

  it("menampilkan panduan nilai sekali dan alasan pembatasan skor dari server", async () => {
    const user = userEvent.setup();
    const capReason =
      "Skor hitungan 80, dibatasi menjadi 49 karena Ramp bernilai 0.";
    await renderTask(
      makeTask({
        scorePreview: {
          computedScore: 80,
          finalScore: 49,
          capped: true,
          capReason,
          criticalIndicators: [
            { indicatorId: "ind-2", indicatorName: "Ramp", score: 0 },
          ],
        },
      }),
    );

    for (const line of [
      "0 = tidak ada atau tidak bisa dipakai",
      "30 = ada, tetapi butuh bantuan orang lain",
      "60 = bisa dipakai mandiri, tetapi ada ukuran yang tidak memenuhi standar",
      "100 = semua yang diperiksa memenuhi standar",
    ]) {
      expect(screen.getAllByText(line)).toHaveLength(1);
    }
    expect(screen.getByText(capReason)).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Terbitkan skor" }));
    const dialog = screen.getByRole("dialog", {
      name: "Konfirmasi penerbitan skor",
    });
    expect(within(dialog).getByText(capReason)).toBeTruthy();
  });

  it("menonaktifkan Kirim ulang ke monitor dan menampilkan pesan selama ada isian belum disimpan", async () => {
    const user = userEvent.setup();
    await renderTask(
      makeTask({
        report: {
          ...makeTask().report,
          status: "revision_required",
        },
        revisionCount: 1,
        revisionReasons: [
          {
            id: "revision-1",
            reason: "Perbaiki temuan",
            createdAt: "2026-01-03T00:00:00.000Z",
          },
        ],
      }),
    );

    const resubmitButton = screen.getByRole("button", {
      name: "Kirim ulang ke monitor",
    }) as HTMLButtonElement;
    expect(resubmitButton.disabled).toBe(false);

    await user.type(screen.getByLabelText("Nilai Pintu utama"), "5");
    expect(resubmitButton.disabled).toBe(true);
    expect(
      screen.getByText(
        "Masih ada isian tahap yang belum disimpan. Simpan atau batalkan perubahan terlebih dahulu.",
      ),
    ).toBeTruthy();
  });
});
