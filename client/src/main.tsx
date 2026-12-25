import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@fontsource/baloo-2/vietnamese-700.css";
import "@fontsource/baloo-2/latin-700.css";
import "./style.css";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { installAudio } from "./fx/audio.ts";
import { preloadImages } from "./fx/preload.ts";

installAudio();
preloadImages();
createRoot(document.getElementById("root")!).render(<App />);
