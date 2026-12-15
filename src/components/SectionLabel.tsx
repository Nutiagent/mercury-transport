/** Small heading above a section title. */
export function SectionLabel({ children, className = "" }: { index?: string; children: React.ReactNode; className?: string }) {
  return (
    <p className={`label flex items-center gap-3 text-steel-2 ${className}`}>
      <span>{children}</span>
    </p>
  );
}
