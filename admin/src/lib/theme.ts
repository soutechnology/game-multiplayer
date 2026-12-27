import { createTheme, type MantineColorsTuple } from "@mantine/core";

const brand: MantineColorsTuple = ["#e6f4f6", "#cfe6ea", "#a0ccd4", "#6db1be", "#469aaa", "#2e8b9d", "#1b7d90", "#0c6172", "#095464", "#024652"];
const FONT = '"Be Vietnam Pro", system-ui, sans-serif';

/** Chữ thường 12px cho gọn mà vẫn rõ, tiêu đề lớn hơn một chút để dễ tìm. */
export const theme = createTheme({
  primaryColor: "brand",
  primaryShade: 7,
  colors: { brand },
  black: "#14212b",
  fontFamily: FONT,
  fontSizes: { xs: "0.6875rem", sm: "0.75rem", md: "0.75rem", lg: "0.875rem", xl: "1rem" },
  lineHeights: { xs: "1.45", sm: "1.5", md: "1.5", lg: "1.5", xl: "1.5" },
  headings: { fontFamily: FONT, fontWeight: "700", sizes: { h1: { fontSize: "1.125rem", lineHeight: "1.35" }, h2: { fontSize: "0.875rem", lineHeight: "1.4" }, h3: { fontSize: "0.8125rem", lineHeight: "1.4" } } },
  defaultRadius: "md",
  cursorType: "pointer",
});
