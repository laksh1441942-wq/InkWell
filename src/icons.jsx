export function Icon({ name, size = 20 }) {
  const paths = {
    book: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    edit: <><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></>,
    trash: <><path d="M3 6h18M8 6V4h8v2M19 6l-1 15H6L5 6M10 11v5M14 11v5"/></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/></>,
    close: <><path d="m18 6-12 12M6 6l12 12"/></>,
    feather: <><path d="M20.2 4.8c-3.5-3.5-9.2-.5-12.3 2.6-2 2-3.3 4.3-3.7 6.4L2 16l1.5 1.5L2 22l4.5-1.5L8 22l2.2-2.2c2.1-.4 4.4-1.7 6.4-3.7 3.1-3.1 6.1-8.8 3.6-11.3Z"/><path d="M5 19 15 9M11 13h5M8 16v-5"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
