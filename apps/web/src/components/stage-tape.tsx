import { AUDIT_STAGES } from "@/lib/audit-guide";

/** Pita ukur 100 satuan yang dibagi menurut bobot empat tahap audit. */
export function StageTape() {
  return (
    <div className="mt-10">
      <p className="font-semibold text-on-paint">
        Pembagian bobot, total 100
      </p>
      <div aria-hidden="true" className="stage-tape mt-3">
        {AUDIT_STAGES.map((stage) => (
          <span key={stage.stage} style={{ width: `${stage.weight}%` }}>
            {stage.weight}
          </span>
        ))}
      </div>
      <ol className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-[0.9375rem] leading-snug text-on-paint sm:grid-cols-[20%_35%_25%_20%] sm:gap-x-0">
        {AUDIT_STAGES.map((stage) => (
          <li key={stage.stage} className="pr-3">
            <strong className="block">
              {stage.stage}. {stage.zone}
            </strong>
            <span className="text-on-paint-muted">Bobot {stage.weight}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
