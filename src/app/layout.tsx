import type { Metadata } from "next";
import "@fontsource-variable/nunito";
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/playfair-display/wght-italic.css";
import { PlannerThemeProvider } from "@/components/planner/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Meu planner — planner virtual",
    template: "%s — Meu planner",
  },
  description:
    "Planner virtual com metas do ano, metas mensais, hábitos, wishlist e controle de gastos.",
};

const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem("color-scheme");var m=document.querySelector('meta[name="color-scheme"]');if(m&&(s==="light"||s==="dark")){m.content=s;}var d=s==="dark"||(s!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);var t=localStorage.getItem("planner-theme");if(t==="rose"||t==="lavanda"||t==="pessego"||t==="menta"){document.documentElement.dataset.theme=t;}}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      data-theme="rose"
      suppressHydrationWarning
      className="h-full antialiased"
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <PlannerThemeProvider>
          {children}
          <Toaster richColors position="bottom-right" />
        </PlannerThemeProvider>
      </body>
    </html>
  );
}
