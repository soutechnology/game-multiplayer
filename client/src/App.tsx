import { useCallback, useState } from "react";
import { AuthScreen } from "./AuthScreen.tsx";
import { GameScreen } from "./GameScreen.tsx";
import { savedToken } from "./net.ts";

export function App() {
  const [token, setToken] = useState(savedToken.get);
  /** Vì sao vừa bị đăng xuất: tài khoản bị khóa, hoặc mật khẩu đổi ở máy khác. */
  const [farewell, setFarewell] = useState<string | null>(null);
  const signedOut = useCallback((reason: string | null) => { savedToken.clear(); setToken(null); setFarewell(reason); }, []);
  if (token) return <GameScreen key={token} token={token} onSignedOut={signedOut} />;
  return (
    <>
      <AuthScreen onSignedIn={(next) => { savedToken.set(next); setToken(next); }} />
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
