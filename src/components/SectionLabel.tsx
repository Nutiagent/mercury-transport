/** Small heading above a section title. */
export function SectionLabel({ children, className = "" }: { index?: string; children: React.ReactNode; className?: string }) {
  return (
    <p className={`label flex items-center gap-3 text-steel-2 ${className}`}>
      <span aria-hidden className="h-0.5 w-6 bg-signal" />
      <span>{children}</span>
    </p>
  );
}
