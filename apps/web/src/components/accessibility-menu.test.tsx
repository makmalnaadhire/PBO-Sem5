import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AccessibilityMenu } from "./accessibility-menu";
import { MOTION_STORAGE_KEY, applyMotion } from "@/lib/motion";

interface MediaController {
  media: MediaQueryList;
  setMatches: (matches: boolean) => void;
}

function createMediaController(initialMatches: boolean): MediaController {
  let matches = initialMatches;
  const listeners = new Set<
    (event: MediaQueryListEvent) => void
  >();
  const media = {
    get matches() {
      return matches;
    },
    media: "(prefers-reduced-motion: reduce)",
    onchange: null,
    addEventListener: (
      type: string,
      listener: (event: MediaQueryListEvent) => void,
    ) => {
      if (type === "change") {
        listeners.add(listener);
      }
    },
    removeEventListener: (
      type: string,
      listener: (event: MediaQueryListEvent) => void,
    ) => {
      if (type === "change") {
        listeners.delete(listener);
      }
    },
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => true,
  } as unknown as MediaQueryList;

  return {
    media,
    setMatches(next: boolean) {
      matches = next;
      for (const listener of listeners) {
        listener({
          matches: next,
          media: media.media,
        } as MediaQueryListEvent);
      }
    },
  };
}

let mediaController: MediaController;

function createLocalStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

beforeEach(() => {
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: createLocalStorage(),
  });
  window.localStorage.clear();
  document.documentElement.removeAttribute("data-motion");
  document.documentElement.removeAttribute("data-motion-preference");
  mediaController = createMediaController(false);
  vi.stubGlobal("matchMedia", vi.fn(() => mediaController.media));
  applyMotion();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function openMenu(withBackground = false) {
  const user = userEvent.setup();
  const view = render(
    <>
      {withBackground && (
        <main>
          <button type="button">Latar</button>
        </main>
      )}
      <AccessibilityMenu />
    </>,
  );
  await user.click(screen.getByRole("button", { name: "Aksesibilitas" }));
  const dialog = screen.getByRole("dialog", {
    name: "Pengaturan aksesibilitas",
  });
  return { user, dialog, unmount: view.unmount };
}

describe("Pengaturan gerak Aksesibilitas", () => {
  it("menampilkan tiga pilihan dan default Ikuti perangkat", async () => {
    const { dialog } = await openMenu();
    expect(
      (
        within(dialog).getByRole("radio", {
          name: /Ikuti perangkat/,
        }) as HTMLInputElement
      ).checked,
    ).toBe(true);
    expect(
      (
        within(dialog).getByRole("radio", {
          name: /Kurangi animasi/,
        }) as HTMLInputElement
      ).checked,
    ).toBe(false);
    expect(
      (
        within(dialog).getByRole("radio", {
          name: /Tampilkan animasi/,
        }) as HTMLInputElement
      ).checked,
    ).toBe(false);
    expect(document.documentElement.dataset.motion).toBe("full");
  });

  it("menyimpan pilihan ke localStorage dan menerapkan data-motion langsung", async () => {
    const { user, dialog } = await openMenu();
    await user.click(
      within(dialog).getByRole("radio", { name: /Kurangi animasi/ }),
    );
    expect(window.localStorage.getItem(MOTION_STORAGE_KEY)).toBe("reduced");
    expect(document.documentElement.dataset.motion).toBe("reduced");

    await user.click(
      within(dialog).getByRole("radio", { name: /Tampilkan animasi/ }),
    );
    expect(window.localStorage.getItem(MOTION_STORAGE_KEY)).toBe("full");
    expect(document.documentElement.dataset.motion).toBe("full");

    await user.click(
      within(dialog).getByRole("radio", { name: /Ikuti perangkat/ }),
    );
    expect(window.localStorage.getItem(MOTION_STORAGE_KEY)).toBe("system");
    expect(document.documentElement.dataset.motion).toBe("full");
  });

  it("mempertahankan pilihan setelah refresh", async () => {
    const first = await openMenu();
    await first.user.click(
      within(first.dialog).getByRole("radio", { name: /Kurangi animasi/ }),
    );
    first.unmount();
    // Simulasikan muat ulang: skrip bootstrap membaca ulang localStorage.
    applyMotion();
    expect(document.documentElement.dataset.motion).toBe("reduced");

    const { dialog } = await openMenu();
    expect(
      (
        within(dialog).getByRole("radio", {
          name: /Kurangi animasi/,
        }) as HTMLInputElement
      ).checked,
    ).toBe(true);
    expect(document.documentElement.dataset.motion).toBe("reduced");
  });

  it("mengikuti perubahan setelan perangkat saat Ikuti perangkat dipilih", async () => {
    const { dialog } = await openMenu();
    expect(document.documentElement.dataset.motion).toBe("full");

    act(() => mediaController.setMatches(true));
    expect(document.documentElement.dataset.motion).toBe("reduced");
    expect(
      (
        within(dialog).getByRole("radio", {
          name: /Ikuti perangkat/,
        }) as HTMLInputElement
      ).checked,
    ).toBe(true);

    act(() => mediaController.setMatches(false));
    expect(document.documentElement.dataset.motion).toBe("full");

    const user = userEvent.setup();
    await user.click(
      within(dialog).getByRole("radio", { name: /Tampilkan animasi/ }),
    );
    act(() => mediaController.setMatches(true));
    expect(document.documentElement.dataset.motion).toBe("full");
  });

  it("menahan fokus di dalam panel, membuat latar inert, dan Esc mengembalikan fokus", async () => {
    const { user, dialog } = await openMenu(true);
    const trigger = screen.getByRole("button", { name: "Aksesibilitas" });
    const background = screen.getByRole("button", { name: "Latar" });
    const close = within(dialog).getByRole("button", { name: "Tutup" });
    const radios = within(dialog).getAllByRole("radio") as HTMLInputElement[];

    expect(radios).toHaveLength(3);
    expect(background.closest("[inert]")).not.toBeNull();
    expect(trigger.closest("[inert]")).not.toBeNull();
    expect(document.activeElement).toBe(radios[0]);

    radios[radios.length - 1].focus();
    await user.tab();
    expect(document.activeElement).toBe(close);

    await user.tab({ shift: true });
    expect(document.activeElement).toBe(radios[radios.length - 1]);

    act(() => background.focus());
    expect(dialog.contains(document.activeElement)).toBe(true);

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(background.closest("[inert]")).toBeNull();
    expect(trigger.closest("[inert]")).toBeNull();
  });

  it("mengikuti perubahan localStorage dari tab lain", async () => {
    const { dialog } = await openMenu();
    window.localStorage.setItem(MOTION_STORAGE_KEY, "reduced");
    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: MOTION_STORAGE_KEY,
          newValue: "reduced",
        }),
      );
    });
    expect(document.documentElement.dataset.motion).toBe("reduced");
    expect(
      (
        within(dialog).getByRole("radio", {
          name: /Kurangi animasi/,
        }) as HTMLInputElement
      ).checked,
    ).toBe(true);
  });
});
