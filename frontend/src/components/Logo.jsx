export default function Logo({ className = "h-9 w-9", withLabel = true, labelClassName = "" }) {
  return (
    <div className="flex items-center gap-2.5">
      <svg viewBox="0 0 100 100" className={className} xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M8 34 C 24 34, 34 34, 54 34" stroke="#0EA5E9" strokeWidth="6" strokeLinecap="round" fill="none" />
        <path
          d="M8 50 C 28 50, 44 50, 70 50"
          stroke="#0EA5E9"
          strokeWidth="6"
          strokeLinecap="round"
          fill="none"
          opacity="0.7"
        />
        <path
          d="M8 66 C 30 66, 50 66, 80 66"
          stroke="#0EA5E9"
          strokeWidth="6"
          strokeLinecap="round"
          fill="none"
          opacity="0.45"
        />
        <path
          d="M38 82 L60 18 L82 82"
          stroke="#10B981"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <path
          d="M47 82 L60 46 L73 82"
          stroke="#10B981"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          opacity="0.55"
        />
      </svg>
      {withLabel && (
        <span className={`font-display text-xl font-extrabold tracking-tight text-slate-50 ${labelClassName}`}>
          Agro<span className="text-safra">Wind</span>
        </span>
      )}
    </div>
  );
}
