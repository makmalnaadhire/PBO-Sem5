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
  try {
    const stored = localStorage.getItem("edutrax-theme");
    const theme = stored === "dark" || stored === "light"
      ? stored
      : window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
    document.documentElement.dataset.theme = theme;
  } catch {
    document.documentElement.dataset.theme = "light";
  }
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
  document.documentElement.dataset.motion =
    motionPreference === "system"
      ? prefersReduced
        ? "reduced"
        : "full"
      : motionPreference;
  document.documentElement.dataset.motionPreference = motionPreference;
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
