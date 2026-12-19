import CreateBoard, { type RoundOption } from "@/components/workspace/CreateBoard";
import { Overline } from "@/components/ui";
import { T } from "@/lib/i18n";
import { connection } from "next/server";
import { listCompetitions } from "@/lib/store";

export default async function WorkspacePage() {
  await connection();
  const rounds: RoundOption[] = (await listCompetitions()).flatMap((c) => c.rounds.map((r) => ({ competitionId: c.id, competitionName: c.name, roundId: r.id, roundName: r.name })));
  return (
    <div className="flex flex-col gap-6">
      <div className="flex max-w-[720px] flex-col gap-3">
        <Overline><T en="Workspace" vi="Không gian làm việc" /></Overline>
        <h1 className="font-display text-[32px] font-bold leading-10 tracking-[-0.03em]"><T en="One board per team, per round" vi="Mỗi nhóm một bảng, mỗi vòng một bảng" /></h1>
        <p className="text-base leading-6 text-text"><T en="Start from a ready-made task list, tag each task with the rubric criterion it serves, and keep the deadline in view." vi="Bắt đầu từ danh sách việc có sẵn, gắn mỗi việc với tiêu chí rubric mà nó phục vụ, và luôn thấy hạn chót." /></p>
      </div>
      <CreateBoard rounds={rounds} />
    </div>
  );
}
