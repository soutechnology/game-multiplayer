import { useContext, useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Building } from "@game/shared";
import { CloseButton, SheetPhaseContext } from "./common.tsx";
import { StageWindow } from "./StageWindow.tsx";
import "./houseStage.css";

interface Props { building: Building; title: string; /** Cỡ nhà từ 1 đến 3, 0 là chưa dựng, bỏ trống nếu nhà chỉ có một cỡ. */ size?: number | undefined; onClose: () => void; /** Phần nâng cấp nhà, đứng dưới hình nhà. */ plank?: ReactNode; children: ReactNode }

/** Bước vào một nhà: cả màn hình là cảnh của nhà đó, hình nhà đứng một bên, việc làm ở nhà đứng bên kia. */
export function HouseStage({ building, title, size, onClose, plank, children }: Props) {
  const phase = useContext(SheetPhaseContext);
  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [onClose]);
  return createPortal(
    <StageWindow onClose={onClose}>
      <div className={`house ${phase} at-${building}`} role="dialog" aria-label={title}>
        <header>
          <h2>{title}</h2>
          {size !== undefined && size > 0 && <span className="house-stars" role="img" aria-label={`Cỡ ${size} trên 3`}>{[1, 2, 3].map((n) => <i key={n} className={n <= size ? "on" : ""} />)}</span>}
          <CloseButton onClick={onClose} />
        </header>
        <div className="house-body">
          <aside>
            <div className="house-art"><img src={`/web/nha/${building}.webp`} alt="" /></div>
            {plank && <div className="house-plank">{plank}</div>}
          </aside>
          <main>{children}</main>
        </div>
      </div>
    </StageWindow>,
    document.body,
  );
}
