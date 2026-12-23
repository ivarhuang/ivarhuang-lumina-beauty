// Line icons drawn over the HOME carousel artwork (the images themselves carry no text or icons).
export type FeatureIconName = "waves" | "drop" | "sparkles" | "sun" | "shield" | "dna";

const paths: Record<FeatureIconName, React.ReactNode> = {
  waves: <>
    <path d="M8 5c-2 2.3-2 4.7 0 7s2 4.7 0 7" />
    <path d="M12 5c-2 2.3-2 4.7 0 7s2 4.7 0 7" />
    <path d="M16 5c-2 2.3-2 4.7 0 7s2 4.7 0 7" />
  </>,
  drop: <path d="M12 3.5c3.2 4 5.5 7.2 5.5 10.2a5.5 5.5 0 0 1-11 0C6.5 10.7 8.8 7.5 12 3.5Z" />,
  sparkles: <>
    <path d="M10 4.5c.6 3.6 1.9 4.9 5.5 5.5-3.6.6-4.9 1.9-5.5 5.5-.6-3.6-1.9-4.9-5.5-5.5 3.6-.6 4.9-1.9 5.5-5.5Z" />
    <path d="M17 13.5c.3 1.9 1 2.6 2.9 2.9-1.9.3-2.6 1-2.9 2.9-.3-1.9-1-2.6-2.9-2.9 1.9-.3 2.6-1 2.9-2.9Z" />
  </>,
  sun: <>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
  </>,
  shield: <>
    <path d="M12 3 5 5.8v5.4c0 4.3 2.9 7.9 7 9.3 4.1-1.4 7-5 7-9.3V5.8L12 3Z" />
    <path d="m8.8 12 2.2 2.2 4.2-4.4" />
  </>,
  dna: <>
    <path d="M7 3c0 6 10 6 10 12s-10 3-10 6M17 3c0 6-10 6-10 12s10 3 10 6" />
    <path d="M8.5 6.5h7M8.5 17.5h7M10 10h4M10 14h4" />
  </>,
};

export default function FeatureIcon({ name }: { name: FeatureIconName }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}
