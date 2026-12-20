import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { signs, dailyRanking } from "../fortune";

// Result card from reader.jsx. Both views can pass the same date and result.
export function ReadingCard({
  date,
  result,
}: {
  date: string;
  result: ReturnType<typeof dailyRanking>[number];
}) {
  return (
    <Card
      id="reading"
      className="w-full gap-3 px-5 pt-7 pb-5 shadow-xs sm:px-7"
    >
      <div className="flex items-center justify-center gap-2 text-sm font-medium text-muted-foreground">
        {date}
        <span>·</span>
        {signs[result.sign][0]}
        <Badge className="poster-rank">
          {result.rank}
          <small>위</small>
        </Badge>
      </div>
      <h2 className="text-balance text-[21px] font-bold leading-snug tracking-tight sm:text-[24px]">
        {result.forecast}
      </h2>
      <p className="border-t pt-3 text-[15px] text-muted-foreground">
        {result.advice}
      </p>
    </Card>
  );
}
