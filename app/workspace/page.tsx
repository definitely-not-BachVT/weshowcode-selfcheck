import type { RoundOption } from "@/components/workspace/CreateBoard";
import MyBoards from "@/components/workspace/MyBoards";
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
        <Overline><T en="My boards" vi="Bảng của tôi" /></Overline>
        <h1 className="font-display text-[32px] font-bold leading-10 tracking-[-0.03em]"><T en="Your team boards on this device" vi="Các bảng của đội bạn trên thiết bị này" /></h1>
        <p className="text-base leading-6 text-text"><T en="Each team has one board per round, with its own deadline and rubric. Create it from the round on the competition page." vi="Mỗi đội có một bảng cho mỗi vòng, với hạn chót và rubric riêng. Hãy tạo bảng từ vòng thi trên trang cuộc thi." /></p>
      </div>
      <MyBoards rounds={rounds} />
    </div>
  );
}
