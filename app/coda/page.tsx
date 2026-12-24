import type { Metadata, Viewport } from "next";

import Player from "@/components/coda/Player";

// The coda is unlisted: reached only from the Contact footer, kept out of search.
export const metadata: Metadata = {
  title: "Coda - Dhruv Negi",
  description: "Recordings: covers and originals, played and recorded by Dhruv Negi.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

export default function CodaPage() {
  return <Player />;
}
