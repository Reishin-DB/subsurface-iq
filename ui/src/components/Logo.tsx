// Stylized geological strata mark for Subsurface IQ.
export default function Logo({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="#0c0810" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 7c3 2 6 2 9 0s6-2 9 0" />
      <path d="M3 12c3 2 6 2 9 0s6-2 9 0" />
      <path d="M3 17c3 2 6 2 9 0s6-2 9 0" />
    </svg>
  );
}
