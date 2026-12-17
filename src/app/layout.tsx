import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://ironlens.vercel.app"),
  title: {
    default: "IronLens — AI Fitness & Workout Tracker",
    template: "%s | IronLens",
  },
  description:
    "Mobile-first AI fitness PWA with Gemini Vision gym equipment scanning, curated workouts, custom cloud routines, and Glass/Solid dual UI.",
  applicationName: "IronLens",
  keywords: [
    "fitness PWA",
    "AI gym scanner",
    "workout tracker",
    "custom workout routines",
    "cardio log",
    "Gemini Vision fitness",
    "Supabase fitness app",
  ],
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "IronLens",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    title: "IronLens — AI Fitness & Workout Tracker",
    description:
      "Scan gym equipment with AI, explore strength and cardio routines, and sync custom workout profiles to the cloud.",
    siteName: "IronLens",
  },
  twitter: {
    card: "summary",
    title: "IronLens — AI Fitness & Workout Tracker",
    description:
      "Mobile-first AI fitness PWA with Gemini Vision gym equipment scanning and Supabase cloud sync.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#2F9D8E",
};

const uiStyleInitScript = `
(function(){
  try {
    var saved = localStorage.getItem('ironlens-ui-style');
    var style = saved === 'solid' ? 'solid' : 'glass';
    document.documentElement.setAttribute('data-ui-style', style);
  } catch (e) {
    document.documentElement.setAttribute('data-ui-style', 'glass');
  }
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-ui-style="glass"
      className={`${plusJakarta.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: uiStyleInitScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
      </body>
    </html>
  );
}
