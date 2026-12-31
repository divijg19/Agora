import { useEffect } from "react";

export function VersusBanner({
  leftName,
  rightName,
  onHidden,
}: {
  leftName: string;
  rightName: string;
  onHidden: () => void;
}) {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = window.setTimeout(onHidden, reduced.matches ? 200 : 1550);
    return () => window.clearTimeout(timer);
  }, [onHidden]);
  return (
    <div className="versus-intro" aria-hidden>
      <span>{leftName}</span>
      <b>VS</b>
      <span>{rightName}</span>
    </div>
  );
}
