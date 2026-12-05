import Link from "next/link";

/** Wordmark plus an app-icon mark: a catalogue card on the brand gradient. */
export default function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="Raff home">
      <span className="app-icon h-8 w-8">
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
          <rect x="2" y="3.5" width="14" height="11" rx="2.5" fill="white" fillOpacity="0.95" />
          <rect x="4.5" y="7" width="6" height="1.4" rx="0.7" fill="#a77bff" />
          <rect x="4.5" y="9.8" width="9" height="1.4" rx="0.7" fill="#a77bff" fillOpacity="0.55" />
        </svg>
      </span>
      <span className="font-display text-[19px] font-semibold leading-none tracking-[-0.02em]">Raff</span>
    </Link>
  );
}
