import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import type { Faction } from "@game/shared";
import { Login } from "./AuthScreen.tsx";
import { installAudio } from "./fx/audio.ts";
import { preloadImages } from "./fx/preload.ts";
import { savedToken } from "./net.ts";
import { isApp, phoneBlocked } from "./screen.ts";
import { Arrival, type Person } from "./site/Arrival.tsx";
import { Battlefield, type MoodName } from "./site/Battlefield.tsx";
import { Join, type Step } from "./site/Join.tsx";
import { Landing } from "./site/Landing.tsx";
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
  const signedOut = useCallback((reason: string | null) => { savedToken.clear(); setToken(null); setPage(pageNow()); setFarewell(reason); }, []);
  const [faction, setFaction] = useState<Faction>("ky_nguyen");
  const [person, setPerson] = useState<Person>({ name: "", password: "" });
  /** Đã điền đủ tên và mật khẩu ở màn đầu, sang chọn phe được. */
  const [ready, setReady] = useState(false);
  /** Đăng nhập xong, bãi quân lao tới trước khi vào game. */
  const [through, setThrough] = useState(false);
  const [typed, setTyped] = useState(0);
  const [step, setStep] = useState<Step>("side");
  useEffect(() => {
    const change = () => { setPage(pageNow()); scrollTo(0, 0); };
    addEventListener("hashchange", change);
    return () => removeEventListener("hashchange", change);
  }, []);
  const started = !phoneBlocked() && (token !== null || page !== "landing");
  useEffect(() => { if (started) prepareGame(); }, [started]);

  if (token || page !== "landing") if (phoneBlocked()) return <PhoneNotice />;
  if (token) {
    return (
      <Suspense fallback={<FirstLoading text="Đang tải trò chơi…" />}>
        <GameScreen key={token} token={token} onSignedOut={signedOut} />
      </Suspense>
    );
  }
  const signedIn = (next: string) => {
    savedToken.set(next);
    history.replaceState(null, "", location.pathname);
    scrollTo(0, 0);
    setToken(next);
    setPerson({ name: "", password: "" });
    setReady(false);
    setThrough(false);
  };
  const stir = () => setTyped((n) => n + 1);
  const choosing = page === "join" && ready;
  const mood: MoodName = through ? "enter" : page === "login" ? "gate" : !choosing ? "title" : step === "enter" ? "enter" : "lineup";
  const arrival = <Arrival person={person} onPerson={setPerson} onType={stir} onReady={() => { setReady(true); setStep("side"); location.hash = "#tham-gia"; scrollTo(0, 0); }} />;
  return (
    <>
      <Battlefield mood={mood} air={choosing ? faction : "ky_nguyen"} stir={typed} />
      {page === "landing" && <Landing faction={faction} onFaction={setFaction}>{arrival}</Landing>}
      {page === "join" && !ready && arrival}
      {choosing && <Join person={person} faction={faction} onFaction={setFaction} step={step} onStep={setStep} onRename={() => { setReady(false); location.hash = ""; }} onSignedIn={signedIn} />}
      {page === "login" && <Login onSignedIn={signedIn} onType={stir} onThrough={() => setThrough(true)} />}
      {farewell && (
        <div className="gift-notice" role="alertdialog" aria-label="Bạn đã bị đăng xuất">
          <div>
            <h1>Bạn đã bị đăng xuất</h1>
            <p>{farewell}</p>
            <button className="primary" autoFocus onClick={() => setFarewell(null)}>Đã hiểu</button>
          </div>
        </div>
      )}
    </>
  );
}
