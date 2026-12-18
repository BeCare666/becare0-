import { ChevronDown } from 'lucide-react';

export function FaqList({ items }: { items: { question: string; answer: string }[] }) {
  return (
    <div className="border-b border-line">
      {items.map((f) => (
        <details key={f.question} className="group border-t border-line">
          <summary className="flex min-h-18 list-none items-center justify-between gap-6 py-4 text-[18px] font-semibold">{f.question}<ChevronDown size={20} className="shrink-0 transition-transform group-open:rotate-180" /></summary>
          <p className="max-w-2xl pb-7 text-[17px] leading-relaxed text-steel">{f.answer}</p>
        </details>
      ))}
    </div>
  );
}
