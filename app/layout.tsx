import "@fontsource-variable/dm-sans/index.css";
import "select2/dist/css/select2.min.css";
import "../ui/base.css";
import "../ui/editor.css";
import "../ui/mobile.css";
import "../ui/hybrid.css";
import "../ui/dashboard.css";
import "../ui/icons.css";
import "../ui/setup.css";
import "../ui/views.css";
import "../ui/public.css";
import "../ui/multi.css";
import "../ui/projection.css";
import "../ui/live.css";
import type { ReactNode } from "react";
export const metadata = {
  title: "Climate Tracker",
  description:
    "Explore your city's climate actions and see the potential impact of its plan.",
};
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
