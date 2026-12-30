import { useContext, useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CloseButton, Icon, SheetPhaseContext } from "./common.tsx";
import { StageWindow } from "./StageWindow.tsx";
import "./sceneStage.css";

/** Màn hình riêng của một mục lớn: thanh tên ở trên, phần thân tự cuộn. Cách bày bên trong do từng mục quyết. */
export function SceneStage({ scene, title, icon, onClose, children }: { scene: "quest" | "arena" | "chronicle" | "bazaar" | "hearth" | "sky"; title: string; icon: string; onClose: () => void; children: ReactNode }) {
  const phase = useContext(SheetPhaseContext);
  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [onClose]);
  return createPortal(
    <StageWindow onClose={onClose}>
      <div className={`scene-stage scene-${scene} ${phase}`} role="dialog" aria-label={title}>
        <header><Icon name={icon} size={46} /><h2>{title}</h2><CloseButton onClick={onClose} /></header>
        <div className="scene-body">{children}</div>
      </div>
    </StageWindow>,
    document.body,
  );
}
