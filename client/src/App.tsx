import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import type { AuthResult } from "@game/shared";
import { installAudio } from "./fx/audio.ts";
import { preloadImages } from "./fx/preload.ts";
import { choosingFaction, savedToken } from "./net.ts";
import { isApp, phoneBlocked } from "./screen.ts";
import { FactionPage } from "./site/FactionPage.tsx";
import { Intro, introDue } from "./site/Intro.tsx";
import { KeyArt } from "./site/KeyArt.tsx";
import { Landing } from "./site/Landing.tsx";
import { Muster } from "./site/Muster.tsx";
import { FirstLoading } from "./ui/FirstLoading.tsx";
import { PhoneNotice } from "./ui/PhoneNotice.tsx";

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

/** Trong app thì vào thẳng màn đăng ký, không qua trang giới thiệu. Trang đang mở nằm sau dấu #, nhờ vậy nút Quay lại của điện thoại dùng được và gửi thẳng link đăng ký được. */
const PAGES = { "#tham-gia": "join", "#dang-nhap": "login" } as const;
const pageNow = (): "join" | "login" | "landing" => PAGES[location.hash as keyof typeof PAGES] ?? (isApp(navigator.userAgent) ? "join" : "landing");

export function App() {
  const [token, setToken] = useState(savedToken.get);
  const [page, setPage] = useState(pageNow);
  /** Vì sao vừa bị đăng xuất: tài khoản bị khóa, hoặc mật khẩu đổi ở máy khác. */
  const [farewell, setFarewell] = useState<string | null>(null);
  /** Tài khoản có rồi mà chưa chọn phe. */
  const [choosing, setChoosing] = useState(choosingFaction.get);
  const mark = useCallback((on: boolean) => { choosingFaction.set(on); setChoosing(on); }, []);
  const mustChoose = useCallback(() => mark(true), [mark]);
  const signedOut = useCallback((reason: string | null) => { savedToken.clear(); mark(false); setToken(null); setPage(pageNow()); setFarewell(reason); }, [mark]);
  /** Máy chủ đã nhận, máy quay lao vào tranh trước khi vào game. */
  const [charge, setCharge] = useState(false);
  /** Phim mở màn: đang chiếu, đang tan ra trang, hoặc không có. */
  const [intro, setIntro] = useState<"on" | "fading" | null>(() => (introDue() ? "on" : null));
  const [arriving, setArriving] = useState(false);
  const reveal = useCallback(() => { setIntro("fading"); setArriving(true); }, []);
  const closeIntro = useCallback(() => setIntro(null), []);
  useEffect(() => {
    const change = () => { setPage(pageNow()); scrollTo(0, 0); };
    addEventListener("hashchange", change);
    return () => removeEventListener("hashchange", change);
  }, []);
  const started = !phoneBlocked() && (token !== null || page !== "landing");
  useEffect(() => { if (started) prepareGame(); }, [started]);

  if (token || page !== "landing") if (phoneBlocked()) return <PhoneNotice />;
  if (token && choosing) return <FactionPage token={token} onStarted={(result) => { savedToken.set(result.token); setToken(result.token); mark(false); }} onSignedOut={signedOut} />;
  if (token) {
    return (
      <Suspense fallback={<FirstLoading text="Đang tải trò chơi…" />}>
        <GameScreen key={token} token={token} onSignedOut={signedOut} onChoosing={mustChoose} />
      </Suspense>
    );
  }
  const signedIn = (result: AuthResult) => {
    savedToken.set(result.token);
    mark(result.choosing ?? false);
    history.replaceState(null, "", location.pathname);
    scrollTo(0, 0);
    setToken(result.token);
    setCharge(false);
  };
  const muster = <Muster returning={page === "login"} onSignedIn={signedIn} onCharge={() => setCharge(true)} />;
  return (
    <div className={arriving ? "arriving" : undefined} onFocus={phoneBlocked() ? undefined : prepareGame}>
      <KeyArt charge={charge} still={intro === "on"} />
      <div inert={intro === "on"}>{page === "landing" ? <Landing>{muster}</Landing> : muster}</div>
      {intro && <Intro onReveal={reveal} onDone={closeIntro} />}
      {farewell && (
        <div className="gift-notice" role="alertdialog" aria-label="Bạn đã bị đăng xuất">
          <div>
            <h1>Bạn đã bị đăng xuất</h1>
            <p>{farewell}</p>
            <button className="primary" autoFocus onClick={() => setFarewell(null)}>Đã hiểu</button>
          </div>
        </div>
      )}
    </div>
  );
}
