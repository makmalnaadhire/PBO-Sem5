"use client";

import { useState, type InputHTMLAttributes } from "react";

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

function EyeIcon({ hidden }: { hidden: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1.25rem"
      height="1.25rem"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {hidden ? (
        <>
          <path d="M3 3l18 18" />
          <path d="M10.6 6.2A9.9 9.9 0 0 1 12 6c6 0 9.5 6 9.5 6a16.3 16.3 0 0 1-3.2 3.9" />
          <path d="M6.4 7.8A16 16 0 0 0 2.5 12s3.5 6 9.5 6c1.6 0 3-.4 4.2-1" />
          <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
        </>
      ) : (
        <>
          <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
          <circle cx="12" cy="12" r="2.75" />
        </>
      )}
    </svg>
  );
}

export function PasswordInput({
  className,
  id,
  disabled,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const label = visible
    ? "Sembunyikan kata sandi"
    : "Tampilkan kata sandi";

  return (
    <div className="relative">
      <input
        {...props}
        id={id}
        disabled={disabled}
        type={visible ? "text" : "password"}
        className={`input-control input-with-action${className ? ` ${className}` : ""}`}
      />
      <button
        type="button"
        className="password-toggle"
        onClick={() => setVisible((current) => !current)}
        disabled={disabled}
        aria-label={label}
        aria-pressed={visible}
        aria-controls={id}
      >
        <EyeIcon hidden={visible} />
      </button>
    </div>
  );
}
