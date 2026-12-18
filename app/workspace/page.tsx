import { Badge, Overline } from "@/components/ui";

// Placeholder: the Kanban board demo is being prepared separately.
export default function WorkspacePage() {
  return (
    <div className="flex max-w-[720px] flex-col gap-3">
      <div className="flex items-center gap-3"><Overline>Workspace</Overline><Badge>Coming soon</Badge></div>
      <h1 className="font-display text-[32px] font-bold leading-10 tracking-[-0.03em]">One board per team, per contest</h1>
      <p className="text-base leading-6 text-slate-600">
        Tasks by round, a submission checklist from the rules, and a contribution log. The board demo will live here.
      </p>
    </div>
  );
}
