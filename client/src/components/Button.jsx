export default function Button({ children, className = "", variant = "primary", ...props }) {
  const variants = {
    primary: "bg-ink text-white hover:bg-slate-800",
    secondary: "border border-slate-200 bg-white text-ink hover:bg-slate-50",
    danger: "bg-coral text-white hover:bg-red-600"
  };

  return (
    <button
      className={`focus-ring inline-flex items-center justify-center gap-2 rounded px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
