import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@fontsource/alegreya-sc/vietnamese-800.css";
import "@fontsource/alegreya-sc/latin-800.css";
import "@fontsource/nunito/vietnamese-800.css";
import "@fontsource/nunito/latin-800.css";
import "@fontsource/paytone-one/vietnamese-400.css";
import "@fontsource/paytone-one/latin-400.css";
import "./style.css";
import "./ngang.css";
import "./site/site.css";
import "./site/muster.css";
import "./site/faction.css";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { Rescue } from "./ui/Rescue.tsx";

createRoot(document.getElementById("root")!).render(<Rescue><App /></Rescue>);
