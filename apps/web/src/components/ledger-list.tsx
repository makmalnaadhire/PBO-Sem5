interface LedgerItem {
  title: string;
  description: string;
}

export function LedgerList({ items }: { items: LedgerItem[] }) {
  return (
    <ol className="ledger-list divide-y divide-line border-t border-line">
      {items.map((item, index) => (
        <li
          key={item.title}
          className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-3.5"
        >
          <span
            aria-hidden="true"
            className="font-serif text-2xl leading-none text-accent tabular-nums"
          >
            {String(index + 1).padStart(2, "0")}
          </span>
          <div className="min-w-0">
            <p className="font-semibold">{item.title}</p>
            <p className="mt-0.5 text-sm leading-6 text-muted">
              {item.description}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
