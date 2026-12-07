import { AccountRoot, useAccount, logPath } from "./account/AccountContext";

import { errorText } from "./account/settings";
import { clearRecent } from "./library/storage";
import { catalog } from "./library/catalog";

import { lists, officialTitle, type ListId } from "./check/content";
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { createRoot } from "react-dom/client";
import {
  HashRouter,
  Routes,
  Route,
  Link,
  NavLink,
  useLocation,
  useParams,
} from "react-router";
import {
  Flower2,
  Sprout,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  BookOpen,
  Menu,
  X,
  House,
  CalendarDays,
  Sun,
  Check,
  ClipboardList,
  Users,
  Landmark,
  Video,
  Shapes,
} from "lucide-react";
import { categories, info } from "./data";
import {
  dayKey,
  streak,
  allowed,
  hasLegacy,
  legacyEvents,
  clearAll,
  clearLegacy,
  readEvents,
  setAllowed,
  writeEvent,
  unique,
  missions,
  type Event as ActivityEvent,
} from "./activity";
import {
  ConfirmActivity,
  Mission,
  Mood,
  Records,
  type Complete,
} from "./ActivityViews";

import { games, type Game } from "./games/questions";
import "./style.css";

const AccountPage = lazy(() =>
  import("./account/AccountPage").then((m) => ({ default: m.AccountPage })),
);
const Library = lazy(() =>
  import("./library/Library").then((m) => ({ default: m.Library })),
);
const ContentPage = lazy(() =>
  import("./library/Library").then((m) => ({ default: m.ContentPage })),
);
const Playground = lazy(() =>
  import("./games/Playground").then((m) => ({ default: m.Playground })),
);
const GamePage = lazy(() =>
  import("./games/Playground").then((m) => ({ default: m.GamePage })),
);
const CheckHome = lazy(() =>
  import("./check/Checkup").then((m) => ({ default: m.CheckHome })),
);
const CheckPage = lazy(() =>
  import("./check/Checkup").then((m) => ({ default: m.CheckPage })),
);
const dateText = () =>
  new Intl.DateTimeFormat("ko-KR", {
    month: "long",
    day: "numeric",
    weekday: "long",
  }).format(new Date());
const categoryUrl = (id: string) => "/activity/" + id;
function Brand() {
  return (
    <Link className="brand" to="/" aria-label="늘봄케어 홈">
      <span className="brandmark">
        <Sprout />
      </span>
      늘봄케어
    </Link>
  );
}
function App() {
  const account = useAccount();
  const menuButton = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation(),
    main = useRef<HTMLElement>(null),
    first = useRef(true);
  const [menu, setMenu] = useState(false),
    [notice, setNotice] = useState("");
  const [guestSize, setSize] = useState(() => {
    try {
      return Math.min(
        2,
        Math.max(0, parseInt(localStorage.getItem("nb.size") || "0") || 0),
      );
    } catch {
      return 0;
    }
  });
  const [enabled, setEnabled] = useState(() => {
    try {
      return allowed(localStorage);
    } catch {
      return false;
    }
  });
  const [legacy, setLegacy] = useState(() => {
    try {
      return hasLegacy(localStorage);
    } catch {
      return false;
    }
  });
  const [guestRecords, setRecords] = useState<ActivityEvent[]>(() => {
    try {
      return enabled ? readEvents(localStorage) : [];
    } catch {
      return [];
    }
  });
  const records = account.member ? account.data.events : guestRecords;
  const size = account.member ? account.data.size : guestSize;
  const current = useRef(guestRecords);
  const [date, setDate] = useState(dayKey);
  const progress = { events: records, date };
  function replace(events: ActivityEvent[]) {
    current.current = events;
    setRecords(events);
  }
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function tick() {
      clearTimeout(timer);
      const now = new Date(),
        midnight = new Date(now);
      midnight.setHours(24, 0, 0, 0);
      setDate(dayKey(now));
      timer = setTimeout(tick, midnight.getTime() - now.getTime());
    }
    function sync(event: StorageEvent) {
      if (event.storageArea !== localStorage) return;
      if (
        !event.key ||
        event.key === "nb.activityAllowed" ||
        event.key.startsWith("nb.entry.")
      ) {
        const on = allowed(localStorage);
        setEnabled(on);
        replace(
          on
            ? unique([...current.current, ...readEvents(localStorage)]).sort(
                (a, b) => b.at - a.at,
              )
            : [],
        );
      }
    }
    tick();
    window.addEventListener("storage", sync);
    window.addEventListener("focus", tick);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", tick);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const complete: Complete = (kind, seconds, game, token) => {
    const day = dayKey(),
      id = token ?? day + "." + kind;
    const previous = account.member ? records : current.current;
    if (previous.some((e) => e.id === id)) return;
    const e = {
      id,
      day,
      kind,
      at: Date.now(),
      seconds: Math.max(0, seconds),
      ...(game ? { game } : {}),
    };
    const next = [e, ...previous];
    if (!account.member) replace(next);
    setDate(day);
    const cheers: string[] = [];
    if (!previous.length) cheers.push("첫 활동을 마치셨어요. 반갑습니다!");
    const days = streak(next, day);
    if (!previous.some((v) => v.day === day) && [3, 7].includes(days))
      cheers.push(days + "일 함께하셨어요!");
    if (
      missions.every((m) =>
        next.some((v) => v.day === day && v.kind === m.kind),
      ) &&
      !missions.every((m) =>
        previous.some((v) => v.day === day && v.kind === m.kind),
      )
    )
      cheers.push("오늘의 네 가지 미션을 모두 마치셨어요!");
    try {
      if (account.member)
        void account
          .write({ [logPath(e)]: e })
          .catch((err) => setNotice(errorText(err)));
      else if (enabled) writeEvent(localStorage, e);
    } catch {
      cheers.push(
        "이 브라우저에서는 저장할 수 없어 이번 이용 중에만 표시합니다.",
      );
    }
    setNotice(cheers.join(" "));
  };
  function toggleStorage() {
    if (
      enabled &&
      !window.confirm("활동 기록 저장을 끄고 보관한 활동 기록을 지울까요?")
    )
      return;
    try {
      setAllowed(localStorage, !enabled);
      setEnabled(!enabled);
      if (enabled) replace([]);
      setNotice(
        enabled
          ? "활동 기록 저장을 껐습니다."
          : "지금부터 활동 기록을 저장합니다.",
      );
    } catch {
      setNotice("브라우저의 저장 설정을 변경할 수 없습니다.");
    }
  }
  function upgrade(keep: boolean) {
    if (
      !window.confirm(
        keep
          ? "활동 기록 저장을 켜고 이전 기록에서 참여 정보만 옮길까요? 이전 기분과 입력 문장은 삭제합니다."
          : "이전 버전의 활동 기록을 삭제할까요?",
      )
    )
      return;
    try {
      if (keep) {
        setAllowed(localStorage, true);
        setEnabled(true);
        for (const e of legacyEvents(localStorage)) writeEvent(localStorage, e);
        replace(
          unique([...current.current, ...readEvents(localStorage)]).sort(
            (a, b) => b.at - a.at,
          ),
        );
      }
      clearLegacy(localStorage);
      setLegacy(false);
      setNotice("이전 기록 정리를 마쳤습니다.");
    } catch {
      setNotice("이전 기록 정리를 마치지 못했습니다. 다시 시도해 주세요.");
    }
  }
  function erase() {
    if (
      !window.confirm(
        "활동 기록, 즐겨찾기, 글자 크기와 저장 설정을 모두 삭제할까요?",
      )
    )
      return;
    try {
      clearAll(localStorage);
      setLegacy(false);
      clearRecent();
      replace([]);
      setEnabled(false);
      setSize(0);
      setNotice("늘봄케어의 전체 기록을 삭제했습니다.");
    } catch {
      setNotice(
        "전체 기록 삭제를 마치지 못했습니다. 브라우저 저장소 설정을 확인해 주세요.",
      );
    }
  }
  function save(key: string, v: unknown) {
    try {
      localStorage.setItem("nb." + key, JSON.stringify(v));
    } catch {
      setNotice("이 브라우저에서는 저장할 수 없어 현재 화면에만 반영됩니다.");
    }
  }
  useEffect(() => {
    document.documentElement.style.fontSize = [125, 143.75, 162.5][size] + "%";
  }, [size]);
  useEffect(() => {
    setMenu(false);
    window.scrollTo(0, 0);
    if (!first.current) main.current?.focus();
    first.current = false;
    document.title =
      ((pathname.startsWith("/activity/check/")
        ? pathname.endsWith("/official")
          ? officialTitle
          : lists[pathname.split("/")[3] as ListId]?.name
        : undefined) ||
        catalog.find((c) => pathname === "/activity/" + c.area + "/" + c.id)
          ?.title ||
        games[pathname.split("/")[3] as Game]?.[0] ||
        (pathname === "/activity/brain/flowers" ? "꽃 카드 기억하기" : "") ||
        categories.find((c) => pathname === categoryUrl(c.id))?.name ||
        info[pathname.slice(1)]?.[0] ||
        (pathname === "/account" ? "회원 서비스" : "") ||
        (pathname === "/activity/mood"
          ? "오늘의 기분"
          : pathname === "/activities"
            ? "활동마당"
            : "홈")) + " | 늘봄케어";
  }, [pathname]);
  const nav = (
    <>
      <NavLink to="/" end>
        홈
      </NavLink>
      <NavLink
        className={() =>
          pathname === "/activities" ||
          (pathname.startsWith("/activity/") && !pathname.endsWith("records"))
            ? "active"
            : ""
        }
        to="/activities"
      >
        활동마당
      </NavLink>
      <NavLink to="/activity/records">나의 건강 기록</NavLink>
      <NavLink to="/account">{account.user ? "마이페이지" : "로그인"}</NavLink>
    </>
  );
  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          main.current?.focus();
        }}
      >
        본문 바로가기
      </a>
      <header
        onKeyDown={(e) => {
          if (menu && e.key === "Escape") {
            setMenu(false);
            menuButton.current?.focus();
          }
        }}
      >
        <div className="bar wrap">
          <Brand />
          <nav aria-label="주요 메뉴">{nav}</nav>
          <div className="utilities">
            <div className="scale" aria-label="글자 크기 조절">
              <span>글자 크기</span>
              {["기본", "크게", "아주 크게"].map((s, i) => (
                <button
                  key={s}
                  aria-label={"글자 크기 " + s}
                  aria-pressed={i === size}
                  onClick={() => {
                    if (account.member) {
                      void account
                        .write({ "user_preferences/fontSize": i })
                        .catch((err) => setNotice(errorText(err)));
                      return;
                    }
                    setSize(i);
                    save("size", i);
                  }}
                  style={{ fontSize: 14 + i * 3 }}
                >
                  가
                </button>
              ))}
            </div>
            <Link className="help" to="/guide">
              <BookOpen size={18} /> 이용 안내
            </Link>
            <button
              className="hamb"
              aria-label="메뉴"
              ref={menuButton}
              aria-controls={menu ? "mobile-navigation" : undefined}
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        {menu && (
          <nav
            id="mobile-navigation"
            className="mobileNav"
            aria-label="모바일 메뉴"
          >
            {nav}
            <Link to="/guide">이용 안내</Link>
          </nav>
        )}
      </header>
      <main id="main" ref={main} tabIndex={-1} className="wrap">
        {legacy && !account.member && (
          <section className="panel">
            <h2>이전 버전의 기록이 있습니다</h2>
            <p>
              같은 브라우저에 예전 기분과 입력 문장이 남아 있을 수 있습니다.
              참여 날짜와 활동 종류, 게임 시간만 옮기거나 이전 기록을 지울 수
              있습니다.
            </p>
            <div className="choices">
              <button onClick={() => upgrade(true)}>
                참여 정보만 옮기고 저장 켜기
              </button>
              <button onClick={() => upgrade(false)}>
                이전 활동 기록 지우기
              </button>
            </div>
          </section>
        )}
        {notice && <p role="status">{notice}</p>}
        {pathname !== "/" && (
          <Link className="back" to="/">
            <House size={18} /> 홈으로
          </Link>
        )}
        <Suspense
          fallback={<p role="status">활동 화면을 불러오는 중입니다.</p>}
        >
          <Routes>
            <Route path="/account" element={<AccountPage />} />
            <Route
              path="/"
              element={
                <>
                  <section className="hero">
                    <div className="heroText">
                      <span className="eyebrow">
                        <Sprout size={17} /> 시니어 건강 문화센터
                      </span>
                      <h1>
                        기억은 또렷하게,
                        <br />
                        마음은 따뜻하게
                      </h1>
                      <p>하루 10분, 나를 위한 건강한 습관</p>
                      <Link className="primary" to="/activity/brain">
                        오늘의 활동 시작하기 <ArrowRight size={19} />
                      </Link>
                    </div>
                  </section>
                  <Categories />
                  <div className="dashboard">
                    <Mission {...progress} />
                    <Recommended />
                  </div>
                  <Extras />
                </>
              }
            />
            {(["mind", "day", "memory"] as const).map((area) => (
              <Route
                key={area}
                path={"/activity/" + area + "/:itemId"}
                element={
                  <>
                    <ContentPage key={pathname} area={area} />
                    {(() => {
                      const kind = [
                        "/activity/day/hands",
                        "/activity/day/chair",
                      ].includes(pathname)
                        ? "exercise"
                        : [
                              "/activity/mind/breath",
                              "/activity/mind/stream",
                              "/activity/mind/melody",
                              "/activity/mind/rain",
                              "/activity/mind/gratitude",
                            ].includes(pathname)
                          ? "calm"
                          : null;
                      return (
                        kind && (
                          <ConfirmActivity
                            key={pathname + date}
                            kind={kind}
                            complete={complete}
                            done={records.some(
                              (e) => e.day === date && e.kind === kind,
                            )}
                          />
                        )
                      );
                    })()}
                  </>
                }
              />
            ))}
            <Route path="/activity/check" element={<CheckHome />} />
            <Route path="/activity/check/:kind" element={<CheckPage />} />
            <Route path="/activities" element={<Categories page />} />
            <Route path="/activity/brain" element={<Playground />} />
            <Route
              path="/activity/mood"
              element={<Mood key={date} complete={complete} />}
            />
            <Route
              path="/activity/records"
              element={
                <Records
                  {...progress}
                  enabled={enabled}
                  toggle={toggleStorage}
                  erase={erase}
                />
              }
            />
            <Route
              path="/activity/brain/flowers"
              element={
                <Activity
                  key={pathname}
                  flower
                  complete={complete}
                  progress={progress}
                />
              }
            />
            <Route
              path="/activity/brain/:game"
              element={
                <GamePage
                  save={(r) => complete("game", r.elapsedSeconds, r.game, r.id)}
                />
              }
            />
            <Route
              path="/activity/:id"
              element={
                <Activity
                  key={pathname}
                  complete={complete}
                  progress={progress}
                />
              }
            />
            <Route path="/:slug" element={<Info />} />
            <Route path="*" element={<Missing />} />
          </Routes>
        </Suspense>
      </main>
      <footer>
        <div className="wrap">
          <Brand />
          <div>
            {["about", "guide", "privacy", "medical"].map((k) => (
              <Link to={"/" + k} key={k}>
                {info[k][0]}
              </Link>
            ))}
          </div>
        </div>
      </footer>
    </>
  );
}
function Categories({ page = false }: { page?: boolean }) {
  const H = page ? "h1" : "h2";
  return (
    <section className="categories">
      <div className="sectionTitle">
        <H>{page ? "활동마당" : "늘봄 활동마당"}</H>
        {!page && (
          <span className="date">
            <CalendarDays size={17} />
            {dateText()}
          </span>
        )}
      </div>
      <div className="grid">
        {categories.map(({ id, name, sub, icon: Icon, color, ink }) => (
          <Link
            key={id}
            className="cat"
            style={{ "--tint": color, "--ink": ink } as CSSProperties}
            to={categoryUrl(id)}
          >
            <span className="catIcon">
              <Icon size={32} strokeWidth={1.65} />
            </span>
            <strong>{name}</strong>
            <span>{sub}</span>
            <ChevronRight className="catArrow" size={16} />
          </Link>
        ))}
      </div>
    </section>
  );
}
function Recommended() {
  return (
    <section className="panel">
      <div className="sectionTitle">
        <h2>
          <Shapes />
          오늘의 추천 인지활동
        </h2>
        <Link className="more" to="/activities">
          전체 보기 <ChevronRight size={15} />
        </Link>
      </div>
      <div className="recs">
        {[
          ["brain", "꽃 카드 기억하기", "기억 놀이", 0],
          ["memory", "라디오와 나의 추억", "회상 활동", 2],
        ].map(([id, title, tag, img]) => (
          <Link
            className="rec"
            to={
              id === "brain"
                ? "/activity/brain/flowers"
                : "/activity/memory/radio"
            }
            key={id}
          >
            <div className={"thumb t" + img} />
            <div className="recText">
              <small>{tag}</small>
              <strong>{title}</strong>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
function Extras() {
  return (
    <div className="extras">
      <section className="panel">
        <h2>
          <Video />
          추천 마음 건강 영상
        </h2>
        <p>숲길에서 잠시 쉬어가기 · 24초</p>
        <Link to="/activity/mind/stream">
          영상 보러 가기 <ChevronRight size={16} />
        </Link>
      </section>
      <section className="panel">
        <h2>
          <Users />
          보호자를 위한 이용 안내
        </h2>
        <p>어르신과 함께 활동하는 방법</p>
        <Link to="/family">
          안내 읽기 <ChevronRight size={16} />
        </Link>
      </section>
      <section className="panel">
        <h2>
          <Landmark />
          관련 공공기관 안내
        </h2>
        <a href="https://www.nid.or.kr/">
          중앙치매센터 <ArrowUpRight size={16} />
        </a>
        <a href="https://www.nhis.or.kr/nhis/index.do">
          국민건강보험공단 <ArrowUpRight size={16} />
        </a>
      </section>
    </div>
  );
}
function Info() {
  const { slug = "" } = useParams(),
    data = info[slug];
  return data ? (
    <article className="detail">
      <BookOpen />
      <h1>{data[0]}</h1>
      {data[1].map((p) => (
        <p key={p}>{p}</p>
      ))}
    </article>
  ) : (
    <Missing />
  );
}
function Missing() {
  return (
    <section className="detail">
      <h1>페이지를 찾을 수 없습니다</h1>
      <Link to="/">홈으로 돌아가기</Link>
    </section>
  );
}
function Activity({
  complete,
  progress,
  flower,
}: {
  complete: Complete;
  progress: { events: ActivityEvent[]; date: string };
  flower?: boolean;
}) {
  const [start] = useState(Date.now),
    [token] = useState(() => crypto.randomUUID());
  const { id: categoryId } = useParams();
  const id = flower ? "brain" : categoryId,
    cat = categories.find((c) => c.id === id);
  const [stage, setStage] = useState(0),
    [msg, setMsg] = useState(""),
    [note, setNote] = useState("");
  if (!cat) return <Missing />;
  const section = id === "mind" || id === "day" || id === "memory" ? id : null;
  const Icon = cat.icon;
  function finish() {
    complete(
      flower ? "game" : "memory",
      Math.floor((Date.now() - start) / 1000),
      flower ? "flowers" : undefined,
      flower ? token : undefined,
    );
    setStage(2);
    setMsg("활동을 마쳤습니다.");
  }
  return (
    <>
      {section && <Library area={section} />}
      <article className="detail">
        {!section && (
          <>
            <span
              className="detailIcon"
              style={{ background: cat.color, color: cat.ink }}
            >
              <Icon />
            </span>
            <h1>{cat.name}</h1>
            <p>{cat.sub}</p>
            <hr />
          </>
        )}{" "}
        {id === "brain" && (
          <>
            <h2>꽃 카드 기억하기</h2>
            {stage === 0 ? (
              <>
                <p>두 꽃의 이름을 기억해 보세요.</p>
                <div className="choices flowers">
                  <span>
                    <Flower2 /> 민들레
                  </span>
                  <span>
                    <Flower2 /> 장미
                  </span>
                </div>
                <button className="primary" onClick={() => setStage(1)}>
                  기억했어요 <ArrowRight />
                </button>
              </>
            ) : stage === 1 ? (
              <>
                <p>방금 본 꽃을 하나 골라 주세요.</p>
                <div className="choices">
                  {["동백", "장미", "연꽃"].map((s) => (
                    <button
                      key={s}
                      onClick={() =>
                        s === "장미"
                          ? finish()
                          : setMsg("다시 한 번 떠올려 보세요.")
                      }
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <p>
                <Check /> 맞았어요. 함께 본 꽃은 민들레와 장미입니다.
              </p>
            )}
          </>
        )}
        {id === "mind" && <Link to="/activity/mood">오늘의 기분 선택하기</Link>}
        {id === "day" && <Mission {...progress} />}
        {id === "memory" && (
          <>
            <h2>라디오와 나의 추억</h2>
            <p>
              예전에 라디오에서 들었던 노래나 사연이 있나요? 함께 듣던 사람을
              떠올려 보세요.
            </p>
            {stage !== 2 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (note.trim()) finish();
                }}
              >
                <label htmlFor="note">기억에 남은 한마디</label>
                <textarea
                  id="note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={500}
                  required
                />
                <button className="primary" disabled={!note.trim()}>
                  추억 활동 마치기
                </button>
              </form>
            )}
          </>
        )}
        <div role="status">{msg}</div>
        {stage === 2 && (
          <Link className="back" to="/activity/records">
            <ClipboardList size={18} /> 나의 건강 기록 보기
          </Link>
        )}
      </article>
    </>
  );
}
// Accept a shared clean URL on a static host and retain the app's hash routing.
if (
  !location.hash &&
  location.pathname !== "/" &&
  location.pathname !== "/index.html"
) {
  history.replaceState(null, "", "/#" + location.pathname + location.search);
}
createRoot(document.getElementById("root")!).render(
  <HashRouter>
    <AccountRoot>
      <App />
    </AccountRoot>
  </HashRouter>,
);
