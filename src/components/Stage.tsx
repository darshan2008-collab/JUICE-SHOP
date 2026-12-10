import type { ReactNode } from "react";

type StageProps = {
  id?: string;
  height?: string;
  className?: string;
  back: ReactNode;
  front?: ReactNode;
  backClassName?: string;
  frontClassName?: string;
};

export function Stage({
  id,
  height = "260vh",
  className = "",
  back,
  front,
  backClassName = "",
  frontClassName = "",
}: StageProps) {
  return (
    <section id={id} className={`stage ${className}`} style={{ minHeight: height }}>
      <div className={`stage-panel stage-back ${backClassName}`}>{back}</div>
      {front ? <div className={`stage-panel stage-front ${frontClassName}`}>{front}</div> : null}
    </section>
  );
}
