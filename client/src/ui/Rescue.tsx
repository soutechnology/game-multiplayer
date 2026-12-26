import { Component, type ReactNode } from "react";

/** Giao diện gặp lỗi thì hiện lối quay lại thay vì màn hình trắng. Trại nằm ở máy chủ nên tải lại không mất gì. */
export class Rescue extends Component<{ children: ReactNode }, { broken: boolean }> {
  override state = { broken: false };

  static getDerivedStateFromError(): { broken: boolean } { return { broken: true }; }

  override componentDidCatch(error: unknown): void { console.error("Giao diện gặp lỗi", error); }

  override render(): ReactNode {
    if (!this.state.broken) return this.props.children;
    return (
      <div className="gift-notice" role="alertdialog" aria-label="Game vừa gặp trục trặc">
        <div>
          <h1>Game vừa gặp trục trặc</h1>
          <p>Trại của bạn vẫn nguyên trên máy chủ. Bấm nút để vào lại.</p>
          <button className="primary" autoFocus onClick={() => location.reload()}>Vào lại trại</button>
        </div>
      </div>
    );
  }
}
