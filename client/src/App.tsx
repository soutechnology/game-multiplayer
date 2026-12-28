import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import type { AuthResult } from "@game/shared";
import { audio, installAudio } from "./fx/audio.ts";
import { preloadImages } from "./fx/preload.ts";
import { choosingFaction, savedToken } from "./net.ts";
import { GatePage, useGate } from "./site/GatePage.tsx";
import { isApp, phoneBlocked } from "./screen.ts";
import { FactionPage } from "./site/FactionPage.tsx";
import { Intro, introDue, thriftyLine } from "./site/Intro.tsx";
import { KeyArt } from "./site/KeyArt.tsx";
import { Landing } from "./site/Landing.tsx";
import { Muster } from "./site/Muster.tsx";
import { isSitePage, type SitePage } from "./site/pages/SiteNav.tsx";
import { SoundToggle } from "./site/SoundToggle.tsx";
import { FirstLoading } from "./ui/FirstLoading.tsx";

/** Phần chơi nặng hơn trang giới thiệu nhiều lần, nên chỉ tải khi người ta bắt đầu đăng ký hoặc đã có tài khoản. */
const loadGame = () => import("./GameScreen.tsx");
const Info = lazy(() => import("./site/pages/Info.tsx"));
const GameScreen = lazy(() => loadGame().then((m) => ({ default: m.GameScreen })));
let prepared = false;
function prepareGame(): void {
  if (prepared) return;
  prepared = true;
  audio.preload();
  preloadImages();
  loadGame().catch(() => { prepared = false; });
}

/** Trong app thì vào thẳng màn đăng ký, không qua trang giới thiệu. Trang đang mở nằm sau dấu #, nhờ vậy nút Quay lại của điện thoại dùng được và gửi thẳng link đăng ký được. */
const PAGES = { "#tham-gia": "join", "#dang-nhap": "login" } as const;
const pageNow = (): "join" | "login" | "landing" | SitePage => (isSitePage(location.hash) ? location.hash : PAGES[location.hash as keyof typeof PAGES] ?? (isApp(navigator.userAgent) ? "join" : "landing"));

export function App() {
  /** Điện thoại chưa vào chơi được thì luôn đứng ở trang giới thiệu, bảng ghi danh thành lời báo. */
  const [blocked] = useState(phoneBlocked);
  const [saved, setToken] = useState(savedToken.get);
  const token = blocked ? null : saved;
  const [asked, setPage] = useState(pageNow);
  /** Các trang đọc thêm thì điện thoại nào cũng xem được. */
  const info = isSitePage(asked) ? asked : null;
  const page = blocked && !info ? "landing" : asked;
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
  const [intro, setIntro] = useState<"on" | "fading" | null>(() => (!isSitePage(location.hash) && introDue() ? "on" : null));
  const [arriving, setArriving] = useState(false);
  const reveal = useCallback(() => { setIntro("fading"); setArriving(true); }, []);
  const closeIntro = useCallback(() => setIntro(null), []);
  useEffect(() => {
    const change = () => { setPage(pageNow()); scrollTo(0, 0); };
    addEventListener("hashchange", change);
    return () => removeEventListener("hashchange", change);
  }, []);
  const started = !blocked && (token !== null || page === "join" || page === "login");
  useEffect(installAudio, []);
  useEffect(() => { if (started) prepareGame(); }, [started]);
  /** Nhạc chủ đề từ trang mở đầu tới lúc chọn phe, sau khi phim mở màn hết tiếng. Vào game thì GameScreen tự đổi bài. */
  const outside = !token || choosing;
  useEffect(() => { if (outside) audio.scene(intro || thriftyLine() ? [] : ["nhac_mo_dau"]); }, [outside, intro]);

  /** Chơi thử kín: chưa đăng nhập thì phải qua cổng mã mời mới thấy trang trong. */
  const gate = useGate(!token);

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
  if (gate.state !== "open") {
    return (
      <>
        <GatePage checking={gate.state === "checking"} message={farewell ?? gate.message} onPass={() => { setFarewell(null); gate.pass(); }} />
        <SoundToggle />
      </>
    );
  }
  if (info) {
    return (
      <>
        <Suspense fallback={<FirstLoading text="Đang mở trang…" />}><Info at={info} /></Suspense>
        <SoundToggle />
      </>
    );
  }
  const muster = <Muster returning={page === "login"} onSignedIn={signedIn} onCharge={() => setCharge(true)} onRefused={gate.refuse} />;
  return (
    <div className={arriving ? "arriving" : undefined} onFocus={blocked ? undefined : prepareGame}>
      <KeyArt charge={charge} still={intro === "on"} />
      <div inert={intro === "on"}>{page === "landing" ? <Landing>{muster}</Landing> : muster}</div>
      <SoundToggle />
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
