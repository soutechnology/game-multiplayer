import { solve, type SignupPuzzle } from "@game/shared/puzzle";

/** Giải ở luồng riêng để màn hình đăng ký không bị khựng. */
addEventListener("message", (event: MessageEvent<SignupPuzzle>) => postMessage(solve(event.data)));
