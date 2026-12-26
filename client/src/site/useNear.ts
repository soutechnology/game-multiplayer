import { useEffect, useState, type RefObject } from "react";

/** Đúng từ lúc khối còn cách màn hình một màn, và giữ nguyên sau đó. */
export function useNear(ref: RefObject<HTMLElement | null>): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (near) return;
    const seen = new IntersectionObserver(([entry]) => { if (entry!.isIntersecting) setNear(true); }, { rootMargin: "100% 0px" });
    seen.observe(ref.current!);
    return () => seen.disconnect();
  }, [near, ref]);
  return near;
}
