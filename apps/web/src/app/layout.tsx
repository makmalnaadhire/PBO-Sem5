import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { MotionSync } from "@/components/motion-sync";
import "./globals.css";

const sans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "EduTrax",
    template: "%s | EduTrax",
  },
  description:
    "Platform pelaporan dan audit aksesibilitas institusi dan fasilitas publik di Kota Balikpapan.",
};

const bootstrapScript = `(() => {
  const root = document.documentElement;
  let themePreference = "system";
  try {
    const stored = localStorage.getItem("edutrax-theme");
    if (stored === "light" || stored === "dark" || stored === "system") {
      themePreference = stored;
    }
  } catch {
    themePreference = "system";
  }
  let prefersDark = false;
  try {
    prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  } catch {
    prefersDark = false;
  }
  const theme =
    themePreference === "system"
      ? prefersDark
        ? "dark"
        : "light"
      : themePreference;
  root.dataset.theme = theme;
  root.dataset.themePreference = themePreference;
  root.style.colorScheme = theme;

  let motionPreference = "system";
  try {
    const storedMotion = localStorage.getItem("edutrax-motion");
    if (
      storedMotion === "system" ||
      storedMotion === "reduced" ||
      storedMotion === "full"
    ) {
      motionPreference = storedMotion;
    }
  } catch {
    motionPreference = "system";
  }
  let prefersReduced = false;
  try {
    prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
  } catch {
    prefersReduced = false;
  }
  root.dataset.motion =
    motionPreference === "system"
      ? prefersReduced
        ? "reduced"
        : "full"
      : motionPreference;
  root.dataset.motionPreference = motionPreference;

  let textSize = "normal";
  try {
    const storedSize = localStorage.getItem("edutrax-text-size");
    if (
      storedSize === "normal" ||
      storedSize === "large" ||
      storedSize === "xlarge"
    ) {
      textSize = storedSize;
    }
  } catch {
    textSize = "normal";
  }
  root.style.fontSize =
    textSize === "large" ? "115%" : textSize === "xlarge" ? "130%" : "100%";
  root.dataset.textSize = textSize;

  let textSpacing = "normal";
  try {
    const storedSpacing = localStorage.getItem("edutrax-text-spacing");
    if (storedSpacing === "normal" || storedSpacing === "loose") {
      textSpacing = storedSpacing;
    }
  } catch {
    textSpacing = "normal";
  }
  root.dataset.textSpacing = textSpacing;

  let underlineLinks = false;
  try {
    underlineLinks = localStorage.getItem("edutrax-underline-links") === "on";
  } catch {
    underlineLinks = false;
  }
  root.dataset.underlineLinks = underlineLinks ? "on" : "off";
})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${sans.variable} h-full`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootstrapScript }} />
      </head>
      <body className="flex min-h-full flex-col bg-bg text-text">
        <a href="#konten" className="skip-link">
          Lewati ke konten utama
        </a>
        <MotionSync />
        {children}
      </body>
    </html>
  );
}
