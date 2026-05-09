// Lightweight inline icons. 18px canvas, currentColor stroke.
type P = { className?: string };
const wrap = (children: React.ReactNode) => (
  <svg className="ico" viewBox="0 0 24 24" width="16" height="16"
       fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);
import React from "react";

export const ChatIcon  = (_: P) => wrap(<><path d="M21 12a8 8 0 0 1-12.4 6.7L3 21l2.3-5.6A8 8 0 1 1 21 12Z"/></>);
export const WellIcon  = (_: P) => wrap(<><circle cx="12" cy="9" r="3"/><path d="M12 12v9M5 21h14"/></>);
export const ProdIcon  = (_: P) => wrap(<><path d="M3 17l5-6 4 4 7-9"/><path d="M21 21H3"/></>);
export const DocIcon   = (_: P) => wrap(<><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></>);
export const GovIcon   = (_: P) => wrap(<><path d="M12 3l8 4v5c0 5-4 8-8 9-4-1-8-4-8-9V7z"/></>);
export const ArchIcon  = (_: P) => wrap(<><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M7.5 7.5l9 0M7 8l4 8M17 8l-4 8"/></>);
