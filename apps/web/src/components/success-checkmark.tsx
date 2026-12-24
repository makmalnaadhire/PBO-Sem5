export function SuccessCheckmark({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`success-checkmark${className ? ` ${className}` : ""}`}
      viewBox="0 0 32 32"
      width="22"
      height="22"
      fill="none"
      aria-hidden="true"
    >
      <circle
        className="success-checkmark-circle"
        cx="16"
        cy="16"
        r="13"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <path
        className="success-checkmark-check"
        d="M9.5 16.3l4.3 4.3 8.7-9.1"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
