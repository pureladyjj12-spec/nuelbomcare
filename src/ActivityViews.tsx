import { useAccount } from "./account/AccountContext";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { CalendarDays, Sun } from "lucide-react";
import {
  dayKey,
  gameName,
  missions,
  shift,
  streak,
  type Event,
  type Kind,
} from "./activity";
import { catalog } from "./library/catalog";
import { ids } from "./library/storage";
import "./activity.css";

type Progress = { events: Event[]; date: string };
export type Complete = (
  kind: Kind,
  seconds: number,
  game?: Event["game"],
  id?: string,
) => void;
const todayKinds = ({ events, date }: Progress) =>
  new Set(events.filter((e) => e.day === date).map((e) => e.kind));
function duration(seconds: number) {
  return seconds >= 60
    ? Math.floor(seconds / 60) + "분 " + (seconds % 60) + "초"
    : seconds + "초";
}
export function Mission(props: Progress) {
  const done = todayKinds(props),
    count = missions.filter((m) => done.has(m.kind)).length;
  return (
    <section className="panel mission">
      <h2>
        <Sun />
        오늘의 10분 건강 미션
      </h2>
      <p>권장 시간입니다. 편한 만큼 참여하세요.</p>
      <div className="progressLabel">
        오늘의 실천 <b>{count} / 4</b>
      </div>
      <progress value={count} max={4} aria-label="미션 진행률" />
      {missions.map((m) => (
        <Link className="missionRow" key={m.kind} to={m.url}>
          <span>
            {m.title}
            <small>권장 {m.minutes}분</small>
          </span>
          <strong>{done.has(m.kind) ? "완료 ✓" : "바로가기 ›"}</strong>
        </Link>
      ))}
    </section>
  );
}
export function Mood({ complete }: { complete: Complete }) {
  const [choice, setChoice] = useState(""),
    [start] = useState(Date.now);
  return (
    <article className="detail">
      <h1>오늘의 기분</h1>
      <p>지금의 마음과 가까운 표정을 골라 보세요. 건너뛰어도 괜찮습니다.</p>
      <div className="choices moods">
        {[
          "매우 좋아요",
          "좋아요",
          "보통이에요",
          "조금 힘들어요",
          "많이 힘들어요",
        ].map((s, i) => (
          <button
            key={s}
            aria-pressed={choice === s}
            onClick={() => {
              setChoice(s);
              complete("mood", Math.floor((Date.now() - start) / 1000));
            }}
          >
            <span aria-hidden="true">{["😄", "🙂", "😐", "🙁", "😢"][i]}</span>
            {s}
          </button>
        ))}
      </div>
      <p role="status">{choice && "오늘의 마음을 살펴보셨어요."}</p>
      <p>
        선택한 기분은 저장하지 않습니다. 향후 개인 기분 기록을 제공할 때 별도로
        동의를 받습니다.
      </p>
      <Link to="/">홈으로 돌아가기</Link>
    </article>
  );
}
export function ConfirmActivity({
  kind,
  complete,
  done,
}: {
  kind: Kind;
  complete: Complete;
  done: boolean;
}) {
  const [start] = useState(Date.now);
  return (
    <section className="panel">
      <h2>오늘의 미션</h2>
      <button
        className="primary"
        disabled={done}
        onClick={() => complete(kind, Math.floor((Date.now() - start) / 1000))}
      >
        {done ? "오늘 완료했어요 ✓" : "활동을 마쳤어요"}
      </button>
    </section>
  );
}
function eventsFor(events: Event[], day: string) {
  return events.filter((e) => e.day === day);
}
export function Records({
  events,
  date,
  enabled,
  toggle,
  erase,
}: Progress & { enabled: boolean; toggle: () => void; erase: () => void }) {
  const [selected, select] = useState(date),
    [month, setMonth] = useState(date.slice(0, 7));
  useEffect(() => {
    select(date);
    setMonth(date.slice(0, 7));
  }, [date]);
  const daily = eventsFor(events, selected),
    today = eventsFor(events, date);
  const weekStart = shift(
    selected,
    -((new Date(selected + "T12:00:00").getDay() + 6) % 7),
  );
  const week = Array.from({ length: 7 }, (_, i) => shift(weekStart, i));
  const weekSeconds = week.map((d) =>
    eventsFor(events, d).reduce((s, e) => s + e.seconds, 0),
  );
  const first = new Date(month + "-01T12:00:00"),
    offset = (first.getDay() + 6) % 7;
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const account = useAccount();
  const favorites = account.member ? account.data.favorites : ids("favorites"),
    recent = events.filter((e) => e.kind === "game").slice(0, 8);
  function changeMonth(step: number) {
    const d = new Date(first);
    d.setMonth(d.getMonth() + step);
    setMonth(dayKey(d).slice(0, 7));
    select(dayKey(d));
  }
  return (
    <article className="detail history">
      <h1>나의 건강 기록</h1>
      <section>
        <h2>오늘의 활동 현황</h2>
        <p>
          {date} · 연속 참여 {streak(events, date)}일
        </p>
        <p>
          게임 {today.filter((e) => e.kind === "game").length}회 · 활동 시간{" "}
          {duration(today.reduce((s, e) => s + e.seconds, 0))} · 미션{" "}
          {missions.filter((m) => today.some((e) => e.kind === m.kind)).length}
          /4
        </p>
        {!events.length && (
          <p>아직 활동 기록이 없습니다. 마음이 가는 활동을 골라 보세요.</p>
        )}
        <Link to="/">오늘의 미션 보기</Link>
      </section>
      <section>
        <h2>
          <CalendarDays /> 월간 활동 달력
        </h2>
        <div className="monthNav">
          <button onClick={() => changeMonth(-1)}>이전 달</button>
          <b>{month}</b>
          <button onClick={() => changeMonth(1)}>다음 달</button>
        </div>
        <div className="monthGrid">
          {Array.from("월화수목금토일", (w) => (
            <b key={w}>{w}</b>
          ))}
          {Array.from({ length: offset }, (_, i) => (
            <span key={"pad" + i} />
          ))}
          {Array.from({ length: days }, (_, i) => {
            const d = shift(month + "-01", i),
              active = events.some((e) => e.day === d);
            return (
              <button
                key={d}
                aria-pressed={selected === d}
                onClick={() => select(d)}
              >
                {i + 1}
                <span className="srOnly">
                  {" "}
                  ({d}
                  {active ? " 참여" : ""})
                </span>
                {active && <small aria-hidden="true">●</small>}
              </button>
            );
          })}
        </div>
        <small>● 참여한 날</small>
      </section>
      <section>
        <h2>주간 활동 그래프</h2>
        <p>
          {week[0]} ~ {week[6]}
        </p>
        {week.map((d, i) => (
          <button
            className="weekRow"
            key={d}
            onClick={() => {
              select(d);
              setMonth(d.slice(0, 7));
            }}
          >
            <span>{d.slice(5)}</span>
            <progress
              aria-label={d + " 활동 시간"}
              max={Math.max(1, ...weekSeconds)}
              value={weekSeconds[i]}
            />
            <span>{duration(weekSeconds[i])}</span>
          </button>
        ))}
      </section>
      <section>
        <h2>{selected} 참여 활동</h2>
        <p>
          게임 {daily.filter((e) => e.kind === "game").length}회 · 활동 시간{" "}
          {duration(daily.reduce((s, e) => s + e.seconds, 0))}
        </p>
        {daily.some((e) => e.kind === "game") && (
          <ul>
            {daily
              .filter((e) => e.kind === "game")
              .map((e) => (
                <li key={e.id}>
                  {gameName(e.game)} · {duration(e.seconds)}
                </li>
              ))}
          </ul>
        )}
        {daily.some((e) => e.kind === "memory") && <p>추억 여행 참여</p>}
        <h3>완료한 미션</h3>
        {daily.some((e) => missions.some((m) => m.kind === e.kind)) ? (
          <ul>
            {missions
              .filter((m) => daily.some((e) => e.kind === m.kind))
              .map((m) => (
                <li key={m.kind}>{m.title}</li>
              ))}
          </ul>
        ) : (
          <p>이날 완료한 미션이 없습니다.</p>
        )}
      </section>
      <section>
        <h2>최근 참여한 게임</h2>
        {recent.length ? (
          <ul>
            {recent.map((e) => (
              <li key={e.id}>
                {e.day} · {gameName(e.game)}
              </li>
            ))}
          </ul>
        ) : (
          <p>아직 참여한 게임이 없습니다.</p>
        )}
        <p>
          게임 참여 기록은 인지능력 평가나 건강 상태 진단에 사용하지 않습니다.
        </p>
      </section>
      <section>
        <h2>즐겨찾기 목록</h2>
        {favorites.length ? (
          <ul>
            {favorites.map((id) => {
              const c = catalog.find((v) => v.id === id)!;
              return (
                <li key={id}>
                  <Link to={"/activity/" + c.area + "/" + id}>{c.title}</Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p>즐겨찾기한 콘텐츠가 없습니다.</p>
        )}
      </section>
      {account.member ? (
        <Link to="/account">마이페이지에서 계정 관리</Link>
      ) : (
        <section>
          <h2>이 브라우저의 기록 설정</h2>
          <p>
            활동 기록은 저장을 켠 뒤부터 같은 브라우저에서만 유지됩니다. 공용
            기기에서는 다른 이용자가 볼 수 있습니다. 저장을 끄면 보관한 활동
            기록을 지웁니다.
          </p>
          <button aria-pressed={enabled} onClick={toggle}>
            활동 기록 저장 {enabled ? "켜짐" : "꺼짐"}
          </button>
          <p>전체 삭제는 즐겨찾기와 글자 크기 설정도 함께 지웁니다.</p>
          <button onClick={erase}>전체 기록 삭제</button>
        </section>
      )}
    </article>
  );
}
