import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AccessibilityMenu } from "./accessibility-menu";
import {
  MOTION_STORAGE_KEY,
  applyMotion,
  setMotionPreference,
} from "@/lib/motion";
import {
  TEXT_SIZE_STORAGE_KEY,
  TEXT_SPACING_STORAGE_KEY,
  UNDERLINE_LINKS_STORAGE_KEY,
  applyTextPreferences,
} from "@/lib/text-preferences";
import {
  THEME_STORAGE_KEY,
  applyTheme,
  setThemePreference,
} from "@/lib/theme";

interface MediaController {
  media: MediaQueryList;
  setMatches: (matches: boolean) => void;
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";

function createMediaController(
  mediaQuery: string,
  initialMatches: boolean,
): MediaController {
  let matches = initialMatches;
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  const media = {
    get matches() {
      return matches;
    },
    media: mediaQuery,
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

let mediaControllers: Map<string, MediaController>;

function setMediaMatches(query: string, matches: boolean) {
  const controller = mediaControllers.get(query);
  if (!controller) {
    throw new Error(`Media controller tidak tersedia: ${query}`);
  }
  controller.setMatches(matches);
}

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
  mediaControllers = new Map([
    [REDUCED_MOTION_QUERY, createMediaController(REDUCED_MOTION_QUERY, false)],
    [DARK_SCHEME_QUERY, createMediaController(DARK_SCHEME_QUERY, false)],
  ]);
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => {
      if (!mediaControllers.has(query)) {
        mediaControllers.set(
          query,
          createMediaController(query, false),
        );
      }
      return mediaControllers.get(query)!.media;
    }),
  );
  const root = document.documentElement;
  for (const attribute of [
    "data-theme",
    "data-theme-preference",
    "data-motion",
    "data-motion-preference",
    "data-text-size",
    "data-text-spacing",
    "data-underline-links",
  ]) {
    root.removeAttribute(attribute);
  }
  root.style.removeProperty("font-size");
  root.style.removeProperty("color-scheme");
  root.style.removeProperty("--theme-origin-x");
  root.style.removeProperty("--theme-origin-y");
  root.style.removeProperty("--theme-wipe-radius");
  applyMotion();
  applyTheme();
  applyTextPreferences();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Reflect.deleteProperty(document, "startViewTransition");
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
  await user.click(
    screen.getByRole("button", { name: "Tampilan dan aksesibilitas" }),
  );
  const dialog = screen.getByRole("dialog", {
    name: "Tampilan dan aksesibilitas",
  });
  return { user, dialog, unmount: view.unmount };
}

function fieldset(dialog: HTMLElement, name: string) {
  return within(dialog).getByRole("group", { name });
}

describe("Tombol ikon dan tooltip", () => {
  it("memakai tombol ikon berlabel, SVG aria-hidden, dan atribut dialog", () => {
    render(<AccessibilityMenu />);
    const trigger = screen.getByRole("button", {
      name: "Tampilan dan aksesibilitas",
    });
    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.textContent?.trim()).toBe("");
    const icon = trigger.querySelector("svg");
    expect(icon?.getAttribute("aria-hidden")).toBe("true");
    expect(icon?.getAttribute("width")).toBe("1.375rem");
    expect(icon?.getAttribute("height")).toBe("1.375rem");
  });

  it("menampilkan tooltip saat hover dan fokus, lalu menutupnya dengan Esc", async () => {
    const user = userEvent.setup();
    render(<AccessibilityMenu />);
    const trigger = screen.getByRole("button", {
      name: "Tampilan dan aksesibilitas",
    });
    expect(screen.queryByRole("tooltip")).toBeNull();

    await user.hover(trigger);
    expect(screen.getByRole("tooltip").textContent).toBe(
      "Tampilan dan aksesibilitas",
    );
    await user.unhover(trigger);
    expect(screen.queryByRole("tooltip")).toBeNull();

    act(() => trigger.focus());
    expect(screen.getByRole("tooltip")).toBeTruthy();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("membuka panel dengan Enter dan mengunci fokus sampai Esc", async () => {
    const user = userEvent.setup();
    render(<AccessibilityMenu />);
    const trigger = screen.getByRole("button", {
      name: "Tampilan dan aksesibilitas",
    });
    trigger.focus();
    await user.keyboard("{Enter}");
    const dialog = screen.getByRole("dialog", {
      name: "Tampilan dan aksesibilitas",
    });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");

    const close = within(dialog).getByRole("button", { name: "Tutup" });
    const reset = within(dialog).getByRole("button", {
      name: "Kembalikan ke bawaan",
    });
    const background = document.createElement("button");
    background.textContent = "Latar";
    document.body.appendChild(background);
    reset.focus();
    await user.tab();
    expect(document.activeElement).toBe(close);
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(reset);

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
    background.remove();
  });
});

describe("Tema Tampilan dan aksesibilitas", () => {
  it("default Ikuti perangkat serta mengikuti tema perangkat", async () => {
    const { dialog } = await openMenu();
    const themeGroup = fieldset(dialog, "Tema");
    const system = within(themeGroup).getByRole("radio", {
      name: "Ikuti perangkat",
    }) as HTMLInputElement;
    expect(system.checked).toBe(true);
    expect(within(dialog).getByText("Saat ini: Terang")).toBeTruthy();

    act(() => setMediaMatches(DARK_SCHEME_QUERY, true));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(within(dialog).getByText("Saat ini: Gelap")).toBeTruthy();

    act(() => setMediaMatches(DARK_SCHEME_QUERY, false));
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(within(dialog).getByText("Saat ini: Terang")).toBeTruthy();
  });

  it("menyimpan pilihan Terang/Gelap dan tidak tertimpa perubahan perangkat", async () => {
    const { user, dialog } = await openMenu();
    const themeGroup = fieldset(dialog, "Tema");
    await user.click(within(themeGroup).getByRole("radio", { name: "Gelap" }));
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");

    act(() => setMediaMatches(DARK_SCHEME_QUERY, false));
    expect(document.documentElement.dataset.theme).toBe("dark");

    await user.click(within(themeGroup).getByRole("radio", { name: "Terang" }));
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    act(() => setMediaMatches(DARK_SCHEME_QUERY, true));
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("menerima pilihan lama light/dark dari localStorage", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "dark");
    expect(applyTheme()).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    window.localStorage.setItem(THEME_STORAGE_KEY, "light");
    expect(applyTheme()).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("memakai sapuan dari pilihan yang ditekan saat animasi penuh", async () => {
    const { user, dialog } = await openMenu();
    const themeGroup = fieldset(dialog, "Tema");
    const darkOption = within(themeGroup).getByRole("radio", {
      name: "Gelap",
    });
    vi.spyOn(darkOption, "getBoundingClientRect").mockReturnValue({
      left: 100,
      top: 200,
      width: 20,
      height: 20,
      right: 120,
      bottom: 220,
      x: 100,
      y: 200,
      toJSON: () => ({}),
    });
    const transition = vi.fn((update: () => void) => update());
    Object.defineProperty(document, "startViewTransition", {
      configurable: true,
      value: transition,
    });

    await user.click(darkOption);
    expect(transition).toHaveBeenCalledTimes(1);
    expect(document.documentElement.style.getPropertyValue("--theme-origin-x")).toBe(
      "110px",
    );
    expect(document.documentElement.style.getPropertyValue("--theme-origin-y")).toBe(
      "210px",
    );
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("tidak memakai sapuan saat animasi dikurangi atau perubahan perangkat", async () => {
    const transition = vi.fn();
    Object.defineProperty(document, "startViewTransition", {
      configurable: true,
      value: transition,
    });
    setMotionPreference("reduced");
    setThemePreference("dark", { origin: { x: 10, y: 10 } });
    expect(transition).not.toHaveBeenCalled();

    setMotionPreference("full");
    setThemePreference("system");
    transition.mockClear();
    act(() => setMediaMatches(DARK_SCHEME_QUERY, true));
    expect(transition).not.toHaveBeenCalled();
  });
});

describe("Ukuran teks, jarak teks, tautan, dan sync", () => {
  it("mengatur ukuran teks persen di html dan menyimpannya", async () => {
    const { user, dialog } = await openMenu();
    const sizeGroup = fieldset(dialog, "Ukuran teks");
    await user.click(
      within(sizeGroup).getByRole("radio", { name: /Besar 115%/ }),
    );
    expect(window.localStorage.getItem(TEXT_SIZE_STORAGE_KEY)).toBe("large");
    expect(document.documentElement.style.fontSize).toBe("115%");
    expect(document.documentElement.dataset.textSize).toBe("large");

    await user.click(
      within(sizeGroup).getByRole("radio", { name: /Sangat besar 130%/ }),
    );
    expect(document.documentElement.style.fontSize).toBe("130%");
    expect(document.documentElement.dataset.textSize).toBe("xlarge");
  });

  it("mengatur jarak teks Longgar dan garis bawahi tautan", async () => {
    const { user, dialog } = await openMenu();
    const spacingGroup = fieldset(dialog, "Jarak teks");
    await user.click(
      within(spacingGroup).getByRole("radio", { name: "Longgar" }),
    );
    expect(window.localStorage.getItem(TEXT_SPACING_STORAGE_KEY)).toBe("loose");
    expect(document.documentElement.dataset.textSpacing).toBe("loose");

    const underline = within(fieldset(dialog, "Tautan")).getByRole("checkbox", {
      name: /Garis bawahi semua tautan/,
    }) as HTMLInputElement;
    expect(underline.checked).toBe(false);
    await user.click(underline);
    expect(underline.checked).toBe(true);
    expect(window.localStorage.getItem(UNDERLINE_LINKS_STORAGE_KEY)).toBe("on");
    expect(document.documentElement.dataset.underlineLinks).toBe("on");
  });

  it("menerapkan perubahan localStorage dari tab lain", async () => {
    const { dialog } = await openMenu();
    window.localStorage.setItem(THEME_STORAGE_KEY, "dark");
    window.localStorage.setItem(TEXT_SIZE_STORAGE_KEY, "xlarge");
    window.localStorage.setItem(TEXT_SPACING_STORAGE_KEY, "loose");
    window.localStorage.setItem(UNDERLINE_LINKS_STORAGE_KEY, "on");
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: null }));
    });
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.style.fontSize).toBe("130%");
    expect(document.documentElement.dataset.textSpacing).toBe("loose");
    expect(document.documentElement.dataset.underlineLinks).toBe("on");
    expect(
      (
        within(fieldset(dialog, "Ukuran teks")).getByRole("radio", {
          name: /Sangat besar 130%/,
        }) as HTMLInputElement
      ).checked,
    ).toBe(true);
  });

  it("menjalankan tombol Kembalikan ke bawaan", async () => {
    const { user, dialog } = await openMenu();
    await user.click(
      within(fieldset(dialog, "Tema")).getByRole("radio", { name: "Gelap" }),
    );
    await user.click(
      within(fieldset(dialog, "Animasi")).getByRole("radio", {
        name: /Kurangi animasi/,
      }),
    );
    await user.click(
      within(fieldset(dialog, "Ukuran teks")).getByRole("radio", {
        name: /Sangat besar 130%/,
      }),
    );
    await user.click(
      within(fieldset(dialog, "Jarak teks")).getByRole("radio", {
        name: "Longgar",
      }),
    );
    await user.click(
      within(fieldset(dialog, "Tautan")).getByRole("checkbox", {
        name: /Garis bawahi semua tautan/,
      }),
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Kembalikan ke bawaan" }),
    );
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(document.documentElement.dataset.themePreference).toBe("system");
    expect(document.documentElement.dataset.motion).toBe("full");
    expect(document.documentElement.dataset.motionPreference).toBe("system");
    expect(document.documentElement.style.fontSize).toBe("100%");
    expect(document.documentElement.dataset.textSize).toBe("normal");
    expect(document.documentElement.dataset.textSpacing).toBe("normal");
    expect(document.documentElement.dataset.underlineLinks).toBe("off");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("system");
    expect(window.localStorage.getItem(MOTION_STORAGE_KEY)).toBe("system");
    expect(window.localStorage.getItem(TEXT_SIZE_STORAGE_KEY)).toBe("normal");
    expect(window.localStorage.getItem(TEXT_SPACING_STORAGE_KEY)).toBe(
      "normal",
    );
    expect(window.localStorage.getItem(UNDERLINE_LINKS_STORAGE_KEY)).toBe(
      "off",
    );
    expect(
      (
        within(fieldset(dialog, "Tema")).getByRole("radio", {
          name: "Ikuti perangkat",
        }) as HTMLInputElement
      ).checked,
    ).toBe(true);
  });

  it("tetap aman saat localStorage tidak tersedia", async () => {
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new Error("blocked");
      },
    });
    expect(applyTheme()).toBe("light");
    expect(applyMotion()).toBe("full");
    applyTextPreferences();
    expect(document.documentElement.style.fontSize).toBe("100%");

    const { user, dialog } = await openMenu();
    await user.click(
      within(fieldset(dialog, "Tema")).getByRole("radio", { name: "Gelap" }),
    );
    expect(document.documentElement.dataset.theme).toBe("dark");
  });
});

describe("Pengaturan gerak Aksesibilitas", () => {
  it("menampilkan tiga pilihan dan default Ikuti perangkat", async () => {
    const { dialog } = await openMenu();
    const motionGroup = fieldset(dialog, "Animasi");
    expect(
      (
        within(motionGroup).getByRole("radio", {
          name: /Ikuti perangkat/,
        }) as HTMLInputElement
      ).checked,
    ).toBe(true);
    expect(
      (
        within(motionGroup).getByRole("radio", {
          name: /Kurangi animasi/,
        }) as HTMLInputElement
      ).checked,
    ).toBe(false);
    expect(
      (
        within(motionGroup).getByRole("radio", {
          name: /Tampilkan animasi/,
        }) as HTMLInputElement
      ).checked,
    ).toBe(false);
    expect(document.documentElement.dataset.motion).toBe("full");
  });

  it("menyimpan pilihan ke localStorage dan menerapkan data-motion langsung", async () => {
    const { user, dialog } = await openMenu();
    const motionGroup = fieldset(dialog, "Animasi");
    await user.click(
      within(motionGroup).getByRole("radio", { name: /Kurangi animasi/ }),
    );
    expect(window.localStorage.getItem(MOTION_STORAGE_KEY)).toBe("reduced");
    expect(document.documentElement.dataset.motion).toBe("reduced");

    await user.click(
      within(motionGroup).getByRole("radio", { name: /Tampilkan animasi/ }),
    );
    expect(window.localStorage.getItem(MOTION_STORAGE_KEY)).toBe("full");
    expect(document.documentElement.dataset.motion).toBe("full");

    await user.click(
      within(motionGroup).getByRole("radio", { name: /Ikuti perangkat/ }),
    );
    expect(window.localStorage.getItem(MOTION_STORAGE_KEY)).toBe("system");
    expect(document.documentElement.dataset.motion).toBe("full");
  });

  it("mempertahankan pilihan setelah refresh", async () => {
    const first = await openMenu();
    await first.user.click(
      within(fieldset(first.dialog, "Animasi")).getByRole("radio", {
        name: /Kurangi animasi/,
      }),
    );
    first.unmount();
    applyMotion();
    expect(document.documentElement.dataset.motion).toBe("reduced");

    const { dialog } = await openMenu();
    expect(
      (
        within(fieldset(dialog, "Animasi")).getByRole("radio", {
          name: /Kurangi animasi/,
        }) as HTMLInputElement
      ).checked,
    ).toBe(true);
  });

  it("mengikuti perubahan setelan perangkat saat Ikuti perangkat dipilih", async () => {
    const { user, dialog } = await openMenu();
    expect(document.documentElement.dataset.motion).toBe("full");

    act(() => setMediaMatches(REDUCED_MOTION_QUERY, true));
    expect(document.documentElement.dataset.motion).toBe("reduced");

    act(() => setMediaMatches(REDUCED_MOTION_QUERY, false));
    expect(document.documentElement.dataset.motion).toBe("full");

    await user.click(
      within(fieldset(dialog, "Animasi")).getByRole("radio", {
        name: /Tampilkan animasi/,
      }),
    );
    act(() => setMediaMatches(REDUCED_MOTION_QUERY, true));
    expect(document.documentElement.dataset.motion).toBe("full");
  });
});
