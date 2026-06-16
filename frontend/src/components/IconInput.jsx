export default function IconInput({ icon: Icon, className = "", ...props }) {
  return (
    <div className="relative">
      <Icon size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
      <input {...props} className={`input-field pl-10 ${className}`} />
    </div>
  );
}
