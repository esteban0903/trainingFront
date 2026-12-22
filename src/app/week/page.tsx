import { PageHeader } from "@/components/ui";
import { WeekReportFull } from "@/components/WeekReport";

export default function WeekPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader eyebrow="Weekly summary" title="How your week went" />
      <WeekReportFull />
    </div>
  );
}
