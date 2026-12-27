const MARK =
  "M15.2 0H100.35A27.15 27.15 0 0 1 127.5 27.15A27.15 27.15 0 0 1 115.97 49.36A28 28 0 0 1 127.5 72A28 28 0 0 1 99.5 100H0L11.76 75.03H89.02A6.89 6.89 0 0 0 89.02 61.26H18.25L29.95 36.42H89.08A6.82 6.82 0 0 0 89.08 22.78H36.37Z";
const WORD =
  "M145.2 7.98H179.7V57.1A12.4 12.4 0 0 0 192.1 69.5H206.2A12.4 12.4 0 0 0 218.6 57.1V7.98H253.1V57.3A36 36 0 0 1 217.1 93.3H181.2A36 36 0 0 1 145.2 57.3ZM263 7.98H297.5V93.3H263ZM307.8 7.98H342.3V69.5H394.8V93.3H324.5A16.7 16.7 0 0 1 307.8 76.6ZM381.2 7.98H482.4V31.78H447.4V93.3H412.9V31.78H381.2Z";

/** The BUILT lockup. The B is always green; the word takes the ink around it. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 482.4 100" role="img" aria-label="BUILT" className={className}>
      <path fill="var(--green)" d={MARK} />
      <path fill="currentColor" d={WORD} />
    </svg>
  );
}

/** The B alone. Only on black. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 127.5 100" aria-hidden="true" className={className}>
      <path fill="var(--green)" d={MARK} />
    </svg>
  );
}
