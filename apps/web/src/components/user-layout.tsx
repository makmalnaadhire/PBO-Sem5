import type { ReactNode } from "react";

interface UserLayoutProps {
  title: string;
  description?: string;
  back?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}

export function UserLayout({
  title,
  description,
  back,
  action,
  children,
}: UserLayoutProps) {
  return (
    <div>
      {back && <div className="mb-3">{back}</div>}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="min-w-0 text-[clamp(1.9rem,3.8vw,2.5rem)] leading-[1.1] font-extrabold tracking-[-0.03em] break-words text-balance">
          {title}
        </h1>
        {action}
      </div>
      {description && (
        <p className="mt-3 max-w-prose text-muted">{description}</p>
      )}
      <div className="mt-7">{children}</div>
    </div>
  );
}
