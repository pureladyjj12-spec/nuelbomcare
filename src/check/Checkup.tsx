import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link, useParams } from "react-router";
import {
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  ExternalLink,
  Heart,
  LockKeyhole,
  Users,
} from "lucide-react";
import {
  disclaimer,
  lists,
  officialTitle,
  resources,
  root,
  type ListId,
} from "./content";
import "./check.css";
const icons = {
  memory: Brain,
  caregiver: Users,
  mood: Heart,
  official: BookOpen,
};
const cards = [
  ...Object.entries(lists).map(([id, v]) => ({
    id: id as ListId,
    title: v.name,
    caption: v.caption,
  })),
  {
    id: "official" as const,
    title: officialTitle,
    caption: "공식 기관의 검진과 지역 상담을 안내해요.",
  },
];
function Sources() {
  return (
    <section className="checkSources">
      <h2>공식 자가검진과 상담 안내</h2>
      <p>링크를 누르면 외부 기관 사이트가 새 창에서 열립니다.</p>
      {resources.map((r) => (
        <section key={r.url}>
          <h3>{r.name}</h3>
          <p>{r.desc}</p>
          <a
            href={r.url}
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
          >
            {r.action}
            <ExternalLink size={19} />
            <span className="checkExternal">외부 · 새 창</span>
          </a>
        </section>
      ))}
      <h3>치매안심센터 이용 방법</h3>
      <p>
        거주지 보건소 또는 치매안심센터에 연락해 상담을 요청하세요. 방문 전에
        예약 방법과 준비물을 문의하면 이용에 도움이 됩니다.
      </p>
    </section>
  );
}
export function CheckHome() {
  return (
    <section className="checkup">
      <div className="checkBanner">
        <ClipboardCheck size={40} />
        <div>
          <h1>인지 건강 자가점검</h1>
          <p>최근 일상에서 느낀 변화를 천천히 돌아보세요.</p>
        </div>
      </div>
      <div className="checkCards">
        {cards.map((c) => {
          const Icon = icons[c.id];
          return (
            <Link key={c.id} to={root + "/" + c.id}>
              <Icon className="checkIcon" />
              <div>
                <h2>{c.title}</h2>
                <p>{c.caption}</p>
              </div>
              <ChevronRight size={20} />
            </Link>
          );
        })}
      </div>
      <p className="checkPrivacy">
        <LockKeyhole />
        체크리스트 응답은 현재 화면에서만 사용하며, 종료하면 삭제됩니다.
      </p>
      <p>{disclaimer}</p>
    </section>
  );
}
export function CheckPage() {
  const { kind = "" } = useParams();
  if (kind === "official")
    return (
      <article className="checkup checkSheet">
        <Link className="back" to={root}>
          자가점검 목록으로
        </Link>
        <h1>{officialTitle}</h1>
        <Sources />
        <p>{disclaimer}</p>
      </article>
    );
  if (!Object.hasOwn(lists, kind))
    return (
      <article className="detail">
        <h1>자가점검 메뉴를 찾을 수 없습니다</h1>
        <Link to={root}>자가점검 목록으로</Link>
      </article>
    );
  return <Checklist key={kind} id={kind as ListId} />;
}
const choices = [
  "변화가 있었어요",
  "평소와 비슷해요",
  "잘 모르겠어요",
] as const;
type Answer = (typeof choices)[number] | null;
type Step = "intro" | "question" | "review" | "result";
function Checklist({ id }: { id: ListId }) {
  const list = lists[id],
    items = list.items,
    total = items.length;
  const [step, setStep] = useState<Step>("intro"),
    [index, setIndex] = useState(0),
    [answers, setAnswers] = useState<Answer[]>(() => Array(total).fill(null));
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, [step, index]);
  useEffect(() => {
    function reset() {
      flushSync(() => {
        setAnswers(Array(total).fill(null));
        setIndex(0);
        setStep("intro");
      });
    }
    window.addEventListener("pagehide", reset);
    return () => window.removeEventListener("pagehide", reset);
  }, [total]);
  function choose(value: Answer) {
    setAnswers((prev) => prev.map((a, i) => (i === index ? value : a)));
  }
  function next() {
    if (index === total - 1) setStep("review");
    else setIndex(index + 1);
  }
  function edit(i: number) {
    setIndex(i);
    setStep("question");
  }
  const changes = items.filter((_, i) => answers[i] === choices[0]);
  return (
    <article className="checkup checkSheet">
      <Link className="back" to={root}>
        자가점검 목록으로
      </Link>
      <h1>{list.name}</h1>
      {step === "intro" && (
        <>
          <h2 ref={heading} tabIndex={-1}>
            시작하기 전에
          </h2>
          <p>{list.intro}</p>
          <p>
            총 {total}문항입니다. 각 문항에서 답을 고르거나 건너뛸 수 있고,
            마지막에 응답을 확인하고 바꿀 수 있습니다.
          </p>
          <p className="checkPrivacy">
            <LockKeyhole />
            이름이나 연락처 입력 없이 이용합니다. 응답은 저장하거나 전송하지
            않으며, 화면을 나가면 지워집니다.
          </p>
          <p>{disclaimer}</p>
          <button className="primary" onClick={() => setStep("question")}>
            자가점검 시작하기
          </button>
        </>
      )}
      {step === "question" && (
        <>
          <p className="checkCount">
            전체 {total}문항 중 {index + 1}번째
          </p>
          <progress value={index + 1} max={total} aria-label="문항 진행률" />
          <h2 ref={heading} tabIndex={-1} id="check-question">
            {items[index][1]}
          </h2>
          <div
            className="checkOptions"
            role="group"
            aria-labelledby="check-question"
          >
            {choices.map((value) => (
              <button
                key={value}
                aria-pressed={answers[index] === value}
                onClick={() => choose(value)}
              >
                {answers[index] === value && <CheckCircle2 />}
                {value}
              </button>
            ))}
          </div>
          <div className="checkActions">
            <button
              onClick={() => (index ? setIndex(index - 1) : setStep("intro"))}
            >
              이전
            </button>
            <button
              className="primary"
              disabled={answers[index] === null}
              onClick={next}
            >
              다음
            </button>
            <button
              onClick={() => {
                choose(null);
                next();
              }}
            >
              건너뛰기
            </button>
          </div>
        </>
      )}
      {step === "review" && (
        <>
          <h2 ref={heading} tabIndex={-1}>
            응답 확인
          </h2>
          <p>선택한 답을 살펴보세요. 바꾸고 싶은 문항은 ‘수정’을 누르세요.</p>
          <ol className="checkReview">
            {items.map(([label, question], i) => (
              <li key={label}>
                <div>
                  <strong>{question}</strong>
                  <span>{answers[i] ?? "건너뜀"}</span>
                </div>
                <button
                  aria-label={label + " 응답 수정"}
                  onClick={() => edit(i)}
                >
                  수정
                </button>
              </li>
            ))}
          </ol>
          <div className="checkActions">
            <button onClick={() => edit(total - 1)}>이전</button>
            <button className="primary" onClick={() => setStep("result")}>
              결과 보기
            </button>
          </div>
        </>
      )}
      {step === "result" && (
        <>
          <h2 ref={heading} tabIndex={-1}>
            선택한 생활 변화
          </h2>
          {changes.length ? (
            <>
              <p>‘변화가 있었어요’로 응답한 항목입니다.</p>
              <ul>
                {changes.map(([label, q]) => (
                  <li key={label}>
                    <strong>{label}</strong>
                    <p>{q}</p>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p>‘변화가 있었어요’로 선택한 항목이 없습니다.</p>
          )}
          <p>
            생활 변화가 지속되거나 일상생활에 지장을 준다면 의료진 등 전문가와
            상담하세요.
          </p>
          <p>{disclaimer}</p>
          <button onClick={() => setStep("review")}>응답 다시 확인하기</button>
          <Sources />
        </>
      )}
      {step !== "intro" && (
        <div className="checkEnd">
          <Link to={root} replace>
            응답 삭제하고 종료하기
          </Link>
        </div>
      )}
    </article>
  );
}
