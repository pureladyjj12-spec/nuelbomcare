import { useAccount } from "../account/AccountContext";
import { errorText } from "../account/settings";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router";
import {
  Bookmark,
  BookOpen,
  Armchair,
  Hand,
  Footprints,
  Moon,
  CalendarCheck,
  PersonStanding,
  CloudRain,
  Wind,
  Heart,
  MessageCircle,
  Music,
  Play,
  HandHeart,
  Film,
  ExternalLink,
} from "lucide-react";
import {
  areaNames,
  catalog,
  helpUrl,
  safeMove,
  type Area,
  type Content,
} from "./catalog";
import "./library.css";

import { ids, remember } from "./storage";
function format(seconds: number) {
  return Math.floor(seconds / 60) + "분 " + (seconds % 60) + "초";
}
function kind(item: Content) {
  return item.video
    ? item.video.src
      ? "영상"
      : "영상 등록 예정"
    : item.audio
      ? "소리 듣기"
      : item.questions
        ? "그림 회상"
        : item.activity
          ? "참여 활동"
          : "읽을거리";
}
function Help() {
  return (
    <aside className="libNote">
      <h3>전문가 상담 및 도움 안내</h3>
      <p>
        우울감이나 외로움이 이어져 생활이 힘들다면 가까운 의료기관이나
        정신건강복지센터에 상담을 요청하세요. 이곳의 활동은 일상적인 정서 지원을
        위한 것이며 전문적인 진료와 심리치료를 대신하지 않습니다.
      </p>
      <a href={helpUrl} target="_blank" rel="noopener noreferrer">
        국가정신건강정보포털에서 기관 찾기 <ExternalLink size={17} /> (새 창)
      </a>
    </aside>
  );
}
export function Library({ area }: { area: Area }) {
  const [initialParams, navigateParams] = useSearchParams();
  const [params, setDraft] = useState(() => new URLSearchParams(initialParams));
  const search = params.size ? "?" + params.toString() : "";
  function updateParams(next: URLSearchParams) {
    setDraft(next);
    navigateParams(next, { replace: true, preventScrollReset: true });
  }
  const category = params.get("category") || "",
    query = params.get("q") || "",
    length = params.get("time") || "",
    shelf = params.get("shelf") || "";
  const account = useAccount();
  const [syncError, setSyncError] = useState("");
  const [localFavorites, setFavorites] = useState(() => ids("favorites")),
    recent = ids("recent");
  const favorites = account.member ? account.data.favorites : localFavorites;
  const all = catalog.filter((c) => c.area === area);
  function filter(name: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    updateParams(next);
  }
  const filtered = all.filter(
    (c) =>
      (!category || c.category === category) &&
      c.title.includes(query.trim()) &&
      (!length ||
        (c.video?.seconds !== undefined &&
          (length === "short"
            ? c.video.seconds < 180
            : c.video.seconds >= 180))) &&
      (!shelf || (shelf === "favorites" ? favorites : recent).includes(c.id)),
  );
  if (shelf === "recent")
    filtered.sort((a, b) => recent.indexOf(a.id) - recent.indexOf(b.id));
  function toggle(id: string) {
    if (account.member) {
      setSyncError("");
      void account
        .write({ ["favorites/" + id]: favorites.includes(id) ? null : true })
        .catch((e) => setSyncError(errorText(e)));
      return;
    }
    const next = favorites.includes(id)
      ? favorites.filter((v) => v !== id)
      : [id, ...favorites];
    remember("favorites", next);
    setFavorites(next);
  }
  const encouragement = [
    "오늘도 나를 돌보러 오셨네요. 잠깐 쉬어 가도 좋아요.",
    "작은 기쁨 하나를 알아챈 오늘, 그걸로도 충분해요.",
    "서두르지 않아도 괜찮아요. 오늘의 속도로 걸어가세요.",
  ];
  return (
    <section className="lib">
      <div className={"libHead " + area}>
        <h1>{areaNames[area]}</h1>
        {syncError && <p role="alert">{syncError}</p>}
        <p>
          {area === "mind"
            ? encouragement[new Date().getDate() % 3]
            : area === "day"
              ? "지금 편안하게 할 수 있는 동작과 생활 습관을 골라 보세요."
              : "그림 한 장을 골라 그 시절의 이야기를 나눠 보세요."}
        </p>
      </div>
      {area === "day" && <p className="libNote">{safeMove}</p>}
      <div className="libFilters">
        <label>
          제목 검색
          <input
            type="search"
            value={query}
            placeholder="찾고 싶은 제목"
            onChange={(e) => filter("q", e.target.value)}
          />
        </label>
        <label>
          카테고리
          <select
            aria-label="카테고리"
            value={category}
            onChange={(e) => filter("category", e.target.value)}
          >
            <option value="">전체 분류</option>
            {[...new Set(all.map((c) => c.category))].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          영상 시청 시간
          <select
            aria-label="영상 시청 시간"
            value={length}
            onChange={(e) => filter("time", e.target.value)}
          >
            <option value="">모든 콘텐츠</option>
            <option value="short">3분 미만 영상</option>
            <option value="long">3분 이상 영상</option>
          </select>
        </label>
      </div>
      <div className="libTabs">
        {[
          ["", "전체"],
          ["favorites", "즐겨찾기"],
          ["recent", "최근 이용 콘텐츠"],
        ].map(([v, label]) => (
          <button
            key={v}
            aria-pressed={shelf === v}
            onClick={() => filter("shelf", v)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="libGrid">
        {filtered.map((c) => {
          const illustrations: Record<string, typeof BookOpen> = {
            chair: Armchair,
            hands: Hand,
            stretch: PersonStanding,
            walk: Footprints,
            sleep: Moon,
            routine: CalendarCheck,
            rain: CloudRain,
            breath: Wind,
            depression: Heart,
            company: MessageCircle,
          };
          const Icon =
            illustrations[c.id] ||
            (c.audio
              ? Music
              : c.video
                ? Film
                : c.activity
                  ? HandHeart
                  : BookOpen);
          return (
            <article key={c.id}>
              <Link to={"/activity/" + area + "/" + c.id + search}>
                {c.image || c.video?.poster ? (
                  <img loading="lazy" decoding="async"
                    src={c.image || c.video?.poster}
                    alt=""
                  />
                ) : (
                  <span className={"libArt " + area}>
                    <Icon size={38} />
                  </span>
                )}
                <div>
                  <small>
                    {c.category} · {kind(c)}
                  </small>
                  <h2>{c.title}</h2>
                  {c.video?.seconds && <span>{format(c.video.seconds)}</span>}
                </div>
              </Link>
              <button
                aria-label={c.title + " 즐겨찾기"}
                aria-pressed={favorites.includes(c.id)}
                onClick={() => toggle(c.id)}
              >
                <Bookmark
                  size={18}
                  fill={favorites.includes(c.id) ? "currentColor" : "none"}
                />{" "}
                {favorites.includes(c.id) ? "즐겨찾기 해제" : "즐겨찾기"}
              </button>
            </article>
          );
        })}
      </div>
      {!filtered.length && (
        <p role="status">
          조건에 맞는 콘텐츠가 없습니다.{" "}
          <button onClick={() => updateParams(new URLSearchParams())}>
            전체 목록 보기
          </button>
        </p>
      )}
      {area === "mind" && <Help />}
    </section>
  );
}
function Breathing() {
  const [sec, setSec] = useState(0),
    [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setSec((v) => Math.min(24, v + 1)), 1000);
    return () => clearInterval(timer);
  }, [running]);
  useEffect(() => {
    if (sec === 24) setRunning(false);
  }, [sec]);
  return (
    <section className="libNote">
      <h2>나의 호흡에 맞추기</h2>
      <p role="status">
        {sec === 24
          ? "안내를 마쳤습니다. 편안하게 쉬세요."
          : running
            ? sec % 8 < 4
              ? "천천히 들이쉬어요."
              : "편안하게 내쉬어요."
            : sec
              ? "잠시 멈췄어요."
              : "편안한 자세로 시작하세요."}
      </p>
      <p>{sec}초 / 24초</p>
      <div className="libTabs">
        <button
          disabled={running}
          onClick={() => {
            if (sec === 24) setSec(0);
            setRunning(true);
          }}
        >
          {sec > 0 && sec < 24 ? "이어서 시작" : "호흡 시작"}
        </button>
        <button disabled={!running} onClick={() => setRunning(false)}>
          중지
        </button>
        <button
          onClick={() => {
            setRunning(false);
            setSec(0);
          }}
        >
          종료
        </button>
      </div>
    </section>
  );
}
function Gratitude() {
  const [note, setNote] = useState(""),
    [done, setDone] = useState(false);
  return (
    <section className="libNote">
      <h2>고마웠던 순간</h2>
      {done ? (
        <>
          <p role="status">
            {note || "마음속으로 떠올린 순간을 잠시 간직해 보세요."}
          </p>
          <button
            onClick={() => {
              setDone(false);
              setNote("");
            }}
          >
            다른 순간 떠올리기
          </button>
        </>
      ) : (
        <>
          <label>
            오늘 누구에게, 또는 무엇에 고마웠나요?
            <textarea
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          <p>작성한 내용은 이 화면에서만 보입니다.</p>
          <button onClick={() => setDone(true)}>떠올리기 마치기</button>
        </>
      )}
    </section>
  );
}
function Questions({ questions }: { questions: string[] }) {
  const [index, setIndex] = useState(0);
  return (
    <section className="libNote">
      <h2>함께 나눌 이야기</h2>
      <p role="status">{questions[index]}</p>
      <button onClick={() => setIndex((i) => (i + 1) % questions.length)}>
        다른 대화 질문 보기
      </button>
    </section>
  );
}
function Player({ item }: { item: Content }) {
  const video = useRef<HTMLVideoElement>(null),
    [error, setError] = useState("");
  const media = item.video!;
  async function full() {
    const el = video.current as
      (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    try {
      if (el?.requestFullscreen) await el.requestFullscreen();
      else if (el?.webkitEnterFullscreen) el.webkitEnterFullscreen();
      else setError("이 브라우저의 재생기에서 전체화면을 선택해 주세요.");
    } catch {
      setError("재생기의 전체화면 메뉴를 이용해 주세요.");
    }
  }
  return (
    <section>
      <p>
        {item.category} · {media.seconds ? format(media.seconds) : "길이 미정"}{" "}
        · {media.source}
      </p>
      {media.src ? (
        <>
          <video
            ref={video}
            controls
            playsInline
            preload="metadata"
            poster={media.poster}
            onError={() =>
              setError(
                "영상을 불러오지 못했습니다. 목록으로 돌아가 다시 열어 주세요.",
              )
            }
            src={media.src}
          >
            {media.captions && (
              <track
                default
                kind="captions"
                label="한국어"
                srcLang="ko"
                src={media.captions}
              />
            )}
          </video>
          <div className="libTabs">
            <button
              onClick={() =>
                video.current
                  ?.play()
                  .catch(() => setError("재생기를 눌러 다시 시도해 주세요."))
              }
            >
              <Play size={18} /> 재생
            </button>
            <button onClick={full}>전체화면 재생</button>
          </div>
          <p>
            {media.captions
              ? "한국어 자막 제공 · 재생기의 자막 메뉴에서 켜거나 끌 수 있습니다."
              : "제공된 자막이 없습니다."}
          </p>
          <p role="status">{error}</p>
        </>
      ) : (
        <>
          <img className="libPhoto" src={media.poster} alt="" />
          <p className="libNote">
            영상 등록 예정 · 재생 파일과 자막을 준비하고 있습니다.
          </p>
        </>
      )}
    </section>
  );
}
export function ContentPage({ area }: { area: Area }) {
  const { itemId } = useParams(),
    { search } = useLocation();
  const item = catalog.find((c) => c.area === area && c.id === itemId);
  useEffect(() => {
    if (item) {
      document.title = item.title + " | 늘봄케어";
      remember(
        "recent",
        [item.id, ...ids("recent").filter((v) => v !== item.id)].slice(0, 30),
      );
    }
  }, [item]);
  return (
    <article className="detail libDetail">
      <Link className="back" to={"/activity/" + area + search}>
        이전 목록으로 돌아가기
      </Link>
      {!item ? (
        <h1>콘텐츠를 찾을 수 없습니다</h1>
      ) : (
        <>
          <small>{item.category}</small>
          <h1>{item.title}</h1>
          {item.image && !item.video && (
            <img className="libPhoto" src={item.image} alt={item.title} />
          )}
          {item.paragraphs.map((t) => (
            <p key={t}>{t}</p>
          ))}
          {area === "day" && <p className="libNote">{safeMove}</p>}
          {item.video && <Player item={item} />}
          {item.audio && (
            <audio
              controls
              preload="metadata"
              src={item.audio}
              aria-label={item.title}
            />
          )}
          {item.activity === "breath" && <Breathing />}
          {item.activity === "thanks" && <Gratitude />}
          {item.questions && <Questions questions={item.questions} />}
          {item.id === "depression" && <Help />}
        </>
      )}
    </article>
  );
}
