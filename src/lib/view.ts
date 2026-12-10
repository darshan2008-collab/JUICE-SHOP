export const VIEW = {
  y: 0,
  height: 0,
  width: 0,
};

export function updateViewSize() {
  if (typeof window === "undefined") return;
  const probe = document.getElementById("vh-probe");
  VIEW.height = probe?.getBoundingClientRect().height || window.innerHeight;
  VIEW.width = window.innerWidth;
}
