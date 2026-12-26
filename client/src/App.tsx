import { Suspense, lazy, useEffect, useState } from "react";
import type { Faction } from "@game/shared";
import { AuthScreen } from "./AuthScreen.tsx";
import { installAudio } from "./fx/audio.ts";
import { preloadImages } from "./fx/preload.ts";
import { savedToken } from "./net.ts";
import { Landing } from "./site/Landing.tsx";
import { FirstLoading } from "./ui/FirstLoading.tsx";

/** Phần chơi nặng hơn trang giới thiệu nhiều lần, nên chỉ tải khi người ta bắt đầu đăng ký hoặc đã có tài khoản. */
const loadGame = () => import("./GameScreen.tsx");
const GameScreen = lazy(() => loadGame().then((m) => ({ default: m.GameScreen })));
let prepared = false;
function prepareGame(): void {
  if (prepared) return;
  prepared = true;
  installAudio();
  preloadImages();
  loadGame().catch(() => { prepared = false; });
}

/** Trang đang mở nằm sau dấu #, nhờ vậy nút Quay lại của điện thoại dùng được và gửi thẳng link đăng ký được. */
const PAGES = { "#tham-gia": "join", "#dang-nhap": "login" } as const;
const pageNow = (): "join" | "login" | "landing" => PAGES[location.hash as keyof typeof PAGES] ?? "landing";

export function App() {
  const [token, setToken] = useState(savedToken.get);
  const [page, setPage] = useState(pageNow);
  const [faction, setFaction] = useState<Faction>("hai_dang");
  useEffect(() => {
    const change = () => { setPage(pageNow()); scrollTo(0, 0); };
    addEventListener("hashchange", change);
    return () => removeEventListener("hashchange", change);
  }, []);
  const started = token !== null || page !== "landing";
  useEffect(() => { if (started) prepareGame(); }, [started]);

  if (token) {
    return (
      <Suspense fallback={<FirstLoading text="Đang tải trò chơi…" />}>
        <GameScreen key={token} token={token} onSignedOut={() => { savedToken.clear(); setToken(null); }} />
      </Suspense>
    );
  }
  if (page === "landing") {
    return <Landing onJoin={(picked) => { if (picked) setFaction(picked); location.hash = "#tham-gia"; }} onLogin={() => { location.hash = "#dang-nhap"; }} />;
  }
  return (
    <AuthScreen key={page} mode={page} faction={faction} onFaction={setFaction} onSignedIn={(next) => {
      savedToken.set(next);
      history.replaceState(null, "", location.pathname);
      setPage("landing");
      setToken(next);
    }} />
  );
}
