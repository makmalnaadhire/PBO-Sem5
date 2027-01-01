import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AccountView } from "./account-view";

vi.mock("next/navigation", () => ({
  usePathname: () => "/akun",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

const USER = {
  id: "user-1",
  email: "pengguna@edutrax.local",
  fullName: "Pengguna Uji",
  role: "user",
  status: "active",
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Profil", () => {
  it("menampilkan nama dan email tanpa tombol Keluar di isi halaman", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ user: USER, auditorProfile: null }), {
            status: 200,
            headers: { "content-type": "application/json" },
          }),
      ),
    );
    render(<AccountView />);

    await screen.findByRole("heading", { level: 1, name: "Profil" });
    expect(screen.getByText("Pengguna Uji")).toBeTruthy();
    expect(screen.getByText("pengguna@edutrax.local")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Keluar" })).toBeNull();
  });
});
