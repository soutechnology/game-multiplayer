import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@mantine/core/styles.css";
import "@mantine/charts/styles.css";
import "./style.css";
import { ColorSchemeScript, MantineProvider, mantineHtmlProps } from "@mantine/core";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { theme } from "../lib/theme.ts";

export const metadata: Metadata = { title: { default: "Quản trị Kỷ Nguyên Bá Chủ", template: "%s | Quản trị Kỷ Nguyên Bá Chủ" } };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" {...mantineHtmlProps}>
      <head><ColorSchemeScript forceColorScheme="light" /></head>
      <body><MantineProvider theme={theme} forceColorScheme="light">{children}</MantineProvider></body>
    </html>
  );
}
