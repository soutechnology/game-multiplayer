import { useState } from "react";
import { AuthScreen } from "./AuthScreen.tsx";
import { GameScreen } from "./GameScreen.tsx";
import { savedToken } from "./net.ts";

export function App() {
  const [token, setToken] = useState(savedToken.get);
  if (!token) {
    return <AuthScreen onSignedIn={(next) => { savedToken.set(next); setToken(next); }} />;
  }
  return <GameScreen key={token} token={token} onSignedOut={() => { savedToken.clear(); setToken(null); }} />;
}
