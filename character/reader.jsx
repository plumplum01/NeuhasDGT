import React, { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  CalendarDays,
  ChartNoAxesColumn,
  ChevronDown,
  Meh,
  Smile,
  Frown,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button } from "./components/ui/button";
import { Card } from "./components/ui/card";
import { Badge } from "./components/ui/badge";
import { Progress } from "./components/ui/progress";
import hatto from "./hatto.svg?raw";
import logo from "./mark.svg";
import { signs } from "./fortune";
import { people } from "./edition";

const moods = [
  {
    label: "기대돼",
    face: Smile,
    reply: "뭐가 나올지 궁금하네.",
    pose: "wink",
  },
  {
    label: "평소 같아",
    face: Meh,
    reply: "오늘 운세는 이래.",
    pose: "edit",
  },
  {
    label: "좀 지쳤어",
    face: Frown,
    reply: "오늘은 조금 천천히 가자.",
    pose: "love",
  },
];
const art = { __html: hatto };
const peeking = { __html: hatto.replace("0 0 540 484", "0 0 540 298") };
const root = createRoot(document.getElementById("reader"));
export function showReader(state) {
  root.render(<Reader {...state} />);
}

function Reader({
  day,
  me,
  muted,
  unread,
  stage,
  mood,
  seen,
  result,
  calendar,
  play,
}) {
  const name = people[me];
  const welcome = stage === "welcome",
    question = stage === "mood",
    opened = stage === "result";
  const date = new Date(day + "T12:00").toLocaleDateString("ko-KR", {
    month: "long",
    day: "numeric",
    weekday: "long",
  });
  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:h-[72px] sm:px-8">
          <button
            data-action="home"
            className="flex items-center gap-2 text-[16px] font-bold tracking-tight sm:text-lg"
          >
            <img className="size-6 sm:size-7" src={logo} alt="" />
            뉴하스 타임즈
          </button>
          <nav
            className="flex items-center gap-0.5 sm:gap-2"
            aria-label="주 메뉴"
          >
            <Button asChild variant="ghost">
              <a
                aria-label="공동 캘린더"
                href={calendar}
                className="max-sm:size-9 max-sm:px-0"
              >
                <CalendarDays />
                <span className="hidden sm:inline">공동 캘린더</span>
              </a>
            </Button>
            <Button
              size="icon"
              variant="ghost"
              id="sound"
              aria-pressed={!muted}
              aria-label="효과음"
              data-action="sound"
            >
              {muted ? <VolumeX /> : <Volume2 />}
            </Button>
            {(unread || opened || stage === "team") && (
              <Button
                id="inbox"
                aria-label={unread ? "읽지 않은 알림" : "알림"}
                size="icon"
                variant="ghost"
                data-action="inbox"
                className="relative"
              >
                <Bell />
                {unread && (
                  <span className="absolute right-2 top-1.5 size-1.5 rounded-full bg-primary" />
                )}
              </Button>
            )}
            <div className="mx-2 hidden h-5 border-l sm:block" />
            <Button
              id="profile"
              data-action="profile"
              aria-label={name + " · 멤버 전환 및 별자리 설정"}
              variant="ghost"
              className="gap-1 !px-1.5"
            >
              <span className="grid size-8 place-items-center rounded-full bg-muted text-xs font-semibold">
                {name}
              </span>
              <ChevronDown className="size-3.5 text-muted-foreground max-[360px]:hidden" />
            </Button>
          </nav>
        </div>
      </header>
      {stage !== "team" && (
        <main className="reader" data-step={stage}>
          <Encounter
            key={day + me + stage}
            {...{
              welcome,
              question,
              opened,
              seen,
              mood,
              result,
              name,
              date,
              day,
              play,
            }}
          />
        </main>
      )}
    </>
  );
}

function Encounter({
  welcome,
  question,
  opened,
  seen,
  mood,
  result,
  name,
  date,
  day,
  play,
}) {
  const [pet, setPet] = useState(false);
  const drag = useRef(null),
    timer = useRef(),
    title = useRef();
  useEffect(() => {
    if (!welcome) title.current.focus({ preventScroll: true });
    return () => clearTimeout(timer.current);
  }, []);
  const react = () => {
    setPet(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setPet(false), 2050);
    play();
  };
  const greeting = seen ? "오늘 운세 다시 볼까?" : name + "아, 오늘 운세 볼까?";
  const response = moods[mood];
  const line = welcome
    ? greeting
    : question
      ? "오늘은 기분이 어때?"
      : response?.reply || "오늘 운세는 이래.";
  const pose = pet
    ? "love"
    : question
      ? "wink"
      : opened
        ? response?.pose || "edit"
        : undefined;
  return (
    <div className="encounter">
      {!welcome && (
        <div className="steps mb-5 flex w-full items-center gap-3">
          <Button
            size="icon"
            variant="ghost"
            data-action={question ? "home" : "mood"}
            aria-label={question ? "처음으로" : "기분 다시 선택하기"}
          >
            <ArrowLeft />
          </Button>
          <Progress
            className="h-1.5 bg-muted"
            value={opened ? 100 : 50}
            aria-label="운세 열기"
          />
          <span className="shrink-0 text-xs font-medium text-muted-foreground">
            {opened ? 2 : 1} / 2
          </span>
        </div>
      )}
      <div className="bubble" aria-live="polite">
        {welcome && (
          <time
            dateTime={day}
            className="mb-1.5 block text-sm font-medium text-muted-foreground"
          >
            {date}
          </time>
        )}
        <h1
          tabIndex={-1}
          ref={title}
          className="font-semibold tracking-tight outline-none"
        >
          {pet ? "한 번 더 쓰다듬어 줄래?" : line}
        </h1>
      </div>
      <button
        className="hatto"
        id="hatto"
        aria-label={welcome ? "오늘의 운세 보기" : "하또 쓰다듬기"}
        data-mood={pose}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          drag.current = { x: e.clientX };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const point = drag.current;
          if (
            point &&
            e.buttons &&
            !point.petted &&
            Math.abs(point.x - e.clientX) > 26
          ) {
            point.petted = true;
            react();
          }
        }}
        onPointerCancel={() => (drag.current = null)}
        onClick={(e) => {
          if (e.detail && drag.current?.petted) return;
          if (welcome) document.getElementById("start").click();
          else react();
        }}
        dangerouslySetInnerHTML={opened ? peeking : art}
      />
      {welcome && (
        <Button id="start" data-action="start" size="lg" className="cta">
          {seen ? "운세 다시 보기" : "오늘의 운세 보기"} <ArrowRight />
        </Button>
      )}
      {question && (
        <div className="w-full">
          <div className="flex gap-2" role="group" aria-label="오늘의 기분">
            {moods.map(({ label, face: Face }, i) => (
              <Button
                key={label}
                data-action="answer"
                data-index={i}
                className="h-20 flex-1 flex-col gap-2 rounded-xl px-1"
                variant="outline"
              >
                <Face className="size-6" strokeWidth={1.6} />
                {label}
              </Button>
            ))}
          </div>
          <Button
            data-action="answer"
            variant="ghost"
            className="mt-4 text-muted-foreground"
          >
            바로 운세 보기 <ArrowRight />
          </Button>
        </div>
      )}
      {opened && (
        <>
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
          <Button className="cta" size="lg" data-action="team">
            친구들 운세 보기 <ArrowRight />
          </Button>
          <div className="mt-2 flex items-center gap-1">
            <Button
              data-action="ranking"
              variant="ghost"
              className="text-muted-foreground"
            >
              <ChartNoAxesColumn />
              전체 순위
            </Button>
            <Button
              data-action="archive"
              variant="ghost"
              className="text-muted-foreground"
            >
              아카이브
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
