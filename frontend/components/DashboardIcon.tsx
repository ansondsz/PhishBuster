export type IconName = "scan" | "link" | "layers" | "play" | "chart" | "clock" | "trash" | "shield" | "check" | "alert" | "chip" | "calendar" | "target" | "curve" | "db";
export default function DashboardIcon({name}: {name: IconName}) {
 const shapes = {
  scan: <><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M5 12h14"/></>,
  link: <><path d="m10 13 4-4M8 16l-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0m0 12a4 4 0 0 0 6 0l5-5a4 4 0 0 0-6-6l-1 1"/></>,
  layers: <><path d="m12 3 10 5-10 5L2 8Zm-10 9 10 5 10-5M2 16l10 5 10-5"/></>,
  play: <><path d="m7 3 15 9-15 9Z"/></>,
  chart: <><rect x="3" y="14" width="4" height="7" rx="1"/><rect x="10" y="8" width="4" height="13" rx="1"/><rect x="17" y="3" width="4" height="18" rx="1"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/></>,
  trash: <><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></>,
  shield: <><path d="M12 2 21 6v6c0 5-4 8-9 10-5-2-9-5-9-10V6Z"/></>,
  check: <><path d="M12 2 21 6v6c0 5-4 8-9 10-5-2-9-5-9-10V6Z"/><path d="m8 12 3 3 5-6"/></>,
  alert: <><path d="M12 2 21 6v6c0 5-4 8-9 10-5-2-9-5-9-10V6Z"/><path d="M12 7v6m0 4h.01"/></>,
  chip: <><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 10h18m-13 4h1m6 0h1m-8 3h1m6 0h1"/></>,
  target: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="m12 12 9-9"/></>,
  curve: <><path d="M3 3v18h18M4 19Q8 6 19 5"/><circle cx="19" cy="5" r="2"/></>,
  db: <><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 4 18 4 18 0V5M3 12c0 4 18 4 18 0"/></>
 };
 return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{shapes[name]}</svg>;
}
