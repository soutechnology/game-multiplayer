import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@fontsource/nunito/vietnamese-800.css";
import "@fontsource/nunito/latin-800.css";
import "@fontsource/paytone-one/vietnamese-400.css";
import "@fontsource/paytone-one/latin-400.css";
import "./style.css";
import "./ngang.css";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { installAudio } from "./fx/audio.ts";
import { preloadImages } from "./fx/preload.ts";
import { Rescue } from "./ui/Rescue.tsx";
import { phoneBlocked } from "./screen.ts";
import { PhoneNotice } from "./ui/PhoneNotice.tsx";

const blocked = phoneBlocked();
if (!blocked) {
  installAudio();
  preloadImages();
}
createRoot(document.getElementById("root")!).render(blocked ? <PhoneNotice /> : <Rescue><App /></Rescue>);
