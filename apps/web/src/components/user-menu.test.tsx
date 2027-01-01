import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UserMenu } from "./user-menu";

vi.mock("next/navigation", () => ({
  usePathname: () => "/laporan-saya/report-1",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

const USER = {
  id: "user-1",
  email: "pengguna@edutrax.local",
  fullName: "Pengguna Uji",
  role: "user",
  status: "active",
} as const;

describe("Menu akun pengguna", () => {
  it("memuat semua tautan pengguna dan menandai halaman aktif", () => {
    render(<UserMenu user={USER} />);
    const nav = screen.getByRole("navigation", { name: "Navigasi pengguna" });
    for (const [label, href] of [
      ["Lapor kendala", "/lapor"],
      ["Laporan saya", "/laporan-saya"],
      ["Bookmark", "/bookmark"],
      ["Profil", "/akun"],
    ]) {
      expect(
        within(nav).getByRole("link", { name: label }).getAttribute("href"),
      ).toBe(href);
    }
    expect(
      within(nav)
        .getByRole("link", { name: "Laporan saya" })
        .getAttribute("aria-current"),
    ).toBe("page");
    expect(screen.getByRole("button", { name: "Keluar" })).toBeTruthy();
  });

  it("menutup dengan Escape, mengembalikan fokus, dan menutup saat klik di luar", () => {
    render(<UserMenu user={USER} />);
    const trigger = screen.getByRole("button", { name: /Pengguna Uji/ });
    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    fireEvent.keyDown(screen.getByRole("link", { name: "Bookmark" }), {
      key: "Escape",
    });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger);

    fireEvent.click(trigger);
    fireEvent.pointerDown(document.body);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });
});
