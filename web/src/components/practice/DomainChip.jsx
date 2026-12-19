import { useExam } from '../../exams/ExamContext';

// domains defaults to the selected exam's; pass the attempt's exam domains when they may differ.
export default function DomainChip({ domainId, domains }) {
  const { content } = useExam();
  const d = (domains ?? content.DOMAINS).find((x) => x.id === domainId);
  if (!d) return <span className="dtag">{domainId}</span>;
  return (
    <span className={`dtag dtag-${d.color}`}>
      <span className="dtag-dot" />D{d.num} · {d.short}
    </span>
  );
}
