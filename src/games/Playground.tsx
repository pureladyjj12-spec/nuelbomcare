import { useEffect, useReducer, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import {
  BookOpen,
  CheckCircle2,
  Copy,
  Eye,
  Flower2,
  Grid2X2,
  HandHeart,
  Images,
  Lightbulb,
  Play,
  RotateCcw,
  ShoppingBasket,
  Volume2,
  VolumeX,
  Hash,
  Radio,
  Brain,
} from "lucide-react";
import { games, levels, type Game, type Level } from "./questions";
import {
  initial,
  makeRounds,
  move,
  resultFor,
  type GameResult,
} from "./engine";
import { useVoice } from "./useVoice";
import "./games.css";
const path = "/activity/brain";
const icons = {
  pairs: Copy,
  odd: Grid2X2,
  order: Hash,
  recall: Images,
  market: ShoppingBasket,
  vintage: Radio,
};
const ids = Object.keys(games) as Game[];
export function Playground() {
  return (
    <section className="playground">
      <div className="gardenTitle">
        <div>
          <Brain size={34} />
          <h1>두뇌 건강 놀이터</h1>
          <p>마음에 드는 놀이를 골라 천천히 시작해 보세요.</p>
        </div>
        <span
          className="companion"
          role="img"
          aria-label="웃으며 응원하는 늘봄 어르신"
        />
      </div>
      <div className="gameLibrary">
        {ids.map((id) => {
          const Icon = icons[id];
          return (
            <Link key={id} className="libraryCard" to={path + "/" + id}>
              <span className={"gameIcon " + id}>
                <Icon />
              </span>
              <h2>{games[id][0]}</h2>
              <p>{games[id][1]}</p>
            </Link>
          );
        })}
      </div>
      <Link className="flowerLink" to={path + "/flowers"}>
        <Flower2 /> 꽃 카드 기억하기
      </Link>
    </section>
  );
}
type Props = { save: (r: GameResult) => void };
export function GamePage({ save }: Props) {
  const { game = "" } = useParams();
  if (!ids.includes(game as Game))
    return (
      <article className="detail">
        <h1>놀이를 찾을 수 없습니다</h1>
        <Link to={path}>놀이터로 돌아가기</Link>
      </article>
    );
  return <GameScreen key={game} game={game as Game} save={save} />;
}
function GameScreen({ game, save }: Props & { game: Game }) {
  const [level, setLevel] = useState<Level>("쉬움"),
    [session, setSession] = useState<{ id: number; practice: boolean } | null>(
      null,
    );
  const sequence = useRef(0),
    voice = useVoice(),
    Icon = icons[game];
  const start = (practice: boolean) =>
    setSession({ id: ++sequence.current, practice });
  useEffect(() => {
    if (!session && voice.on) voice.speak(games[game][2]);
  }, [session, game, voice.on, voice.speak]);
  return (
    <section className="gameScreen">
      <Link className="gameBack" to={path}>
        놀이터로 돌아가기
      </Link>
      <div className="gameHeader">
        <span className={"gameIcon " + game}>
          <Icon />
        </span>
        <h1>{games[game][0]}</h1>
      </div>
      <div className="voiceBar">
        <button
          aria-pressed={voice.on}
          disabled={!voice.available}
          onClick={voice.toggle}
        >
          {voice.on ? <Volume2 /> : <VolumeX />} 음성{" "}
          {voice.on ? "끄기" : "켜기"}
        </button>
        {(!voice.available || voice.failed) && (
          <span>한국어 음성을 사용할 수 없어 글로 안내합니다.</span>
        )}
      </div>
      {!session ? (
        <div className="gamePanel">
          <h2>
            <BookOpen /> 놀이 방법
          </h2>
          <p>{games[game][2]}</p>
          <p>답을 고르는 시간은 자유롭습니다.</p>
          <fieldset>
            <legend>난이도 선택</legend>
            <div className="gameActions">
              {levels.map((v) => (
                <button
                  key={v}
                  aria-pressed={v === level}
                  onClick={() => setLevel(v)}
                >
                  {v}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="gameActions">
            <button className="primary" onClick={() => start(false)}>
              <Play /> 놀이 시작
            </button>
            <button onClick={() => start(true)}>연습하기</button>
          </div>
          <small>
            연습은 쉬움으로 한 판 진행하며 기록에 저장하지 않습니다.
          </small>
        </div>
      ) : (
        <Session
          key={session.id}
          game={game}
          level={session.practice ? "쉬움" : level}
          practice={session.practice}
          save={save}
          restart={() => start(session.practice)}
          back={() => {
            window.speechSynthesis?.cancel();
            setSession(null);
          }}
          voice={voice}
        />
      )}
    </section>
  );
}
type SessionProps = Props & {
  game: Game;
  level: Level;
  practice: boolean;
  restart: () => void;
  back: () => void;
  voice: ReturnType<typeof useVoice>;
};
function Session({
  game,
  level,
  practice,
  save,
  restart,
  back,
  voice,
}: SessionProps) {
  const [rounds] = useState(() => makeRounds(game, level, practice)),
    [started] = useState(Date.now);
  const [state, dispatch] = useReducer(
    (s: ReturnType<typeof initial>, a: Parameters<typeof move>[3]) =>
      move(game, rounds, s, a),
    rounds[0],
    initial,
  );
  const [hint, setHint] = useState(false),
    [result, setResult] = useState<GameResult | null>(null),
    finished = useRef(false);
  const r = rounds[state.index],
    heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
    setHint(false);
  }, [state.index, state.done, state.studying]);
  useEffect(() => {
    if (!state.studying) return;
    const t = setTimeout(() => dispatch({ type: "hide" }), 20000);
    return () => clearTimeout(t);
  }, [state.studying, state.index]);
  useEffect(() => {
    if (!state.done || finished.current) return;
    finished.current = true;
    const value = resultFor(game, level, rounds, state, started);
    setResult(value);
    if (!practice) save(value);
  }, [state, game, level, rounds, started, practice, save]);
  const prompt = state.studying
    ? "그림의 이름과 모습을 기억해 보세요."
    : r.prompt;
  const spoken = state.studying
    ? prompt + " " + r.study?.map((t) => t.label).join(", ")
    : prompt;
  useEffect(() => {
    if (voice.on)
      voice.speak(
        state.done ? "놀이를 마쳤어요. 함께해 주셔서 기뻐요." : spoken,
      );
  }, [voice.on, voice.speak, spoken, state.index, state.done]);
  const Icon = state.passed ? CheckCircle2 : HandHeart;
  const finalStep =
    state.index === rounds.length - 1 &&
    (game !== "pairs" || state.found.length === r.tiles.length);
  const instructions =
    game === "order"
      ? "다음 숫자 " + Math.min(state.found.length + 1, r.tiles.length)
      : game === "pairs"
        ? "시도 " +
          state.attempts +
          "회 · 찾은 짝 " +
          state.correct +
          " / " +
          r.tiles.length / 2
        : "문제 " + (state.index + 1) + " / " + rounds.length;
  return (
    <div className="gamePanel">
      {result ? (
        <>
          <div className="coach">
            <span className="companion" />
            <div>
              <h2 tabIndex={-1} ref={heading}>
                {practice ? "연습을 마쳤어요" : "놀이를 마쳤어요"}
              </h2>
              <p>함께해 주셔서 기뻐요. 오늘도 수고하셨어요!</p>
            </div>
          </div>
          <dl className="score">
            {[
              ["참여한 활동", result.activity],
              ["정답 수", result.correct + "개"],
              ["전체 문제 수", result.total + "개"],
              [
                "소요 시간",
                Math.floor(result.elapsedSeconds / 60) +
                  "분 " +
                  (result.elapsedSeconds % 60) +
                  "초",
              ],
              ["난이도", level],
              ["완료 여부", "완료"],
              ...(game === "pairs"
                ? [["시도 횟수", result.attempts + "회"]]
                : []),
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          {game === "order" && (
            <p>정답 수는 첫 선택에 순서대로 찾은 숫자의 수입니다.</p>
          )}
          <div className="gameActions">
            <button className="primary" onClick={restart}>
              <RotateCcw /> 다시 시작하기
            </button>
            <button onClick={back}>놀이 설명으로</button>
            <Link to={path}>다른 놀이 고르기</Link>
          </div>
        </>
      ) : (
        <>
          <div className="gameMeta">
            <b>
              {practice ? "연습 · " : ""}
              {level}
            </b>
            <span>{instructions}</span>
          </div>
          <h2 tabIndex={-1} ref={heading}>
            {prompt}
          </h2>
          {state.studying ? (
            <>
              <div className="gameTiles study">
                {r.study?.map((t) => (
                  <div key={t.label}>
                    <strong aria-hidden="true">{t.symbol}</strong>
                    {t.label}
                  </div>
                ))}
              </div>
              <p>
                20초 동안 볼 수 있어요. 선택 화면에서 언제든 다시 볼 수
                있습니다.
              </p>
              <button onClick={() => dispatch({ type: "hide" })}>
                기억했어요
              </button>
            </>
          ) : (
            <>
              {r.photo !== undefined && (
                <img
                  className="oldObject"
                  src={"/games/object-" + r.photo + ".webp"}
                  alt={r.hint}
                />
              )}
              <div className={"gameTiles board-" + game}>
                {r.tiles.map((t, i) => {
                  const found = state.found.includes(i),
                    picked = state.picked.includes(i),
                    cover = game === "pairs" && !found && !picked;
                  const name = cover
                    ? i + 1 + "번 뒤집힌 카드"
                    : game === "odd"
                      ? i + 1 + "번 " + t.label
                      : t.label;
                  return (
                    <button
                      key={i}
                      className={
                        (cover ? "covered " : "") +
                        (picked ? "picked " : "") +
                        (found ? "found" : "")
                      }
                      aria-label={name}
                      aria-pressed={game === "recall" ? picked : undefined}
                      disabled={
                        state.locked || found || (game === "pairs" && picked)
                      }
                      onClick={() => dispatch({ type: "pick", at: i })}
                    >
                      {cover ? (
                        <>
                          <Brain aria-hidden="true" size={36} />
                          <span>{i + 1}번</span>
                        </>
                      ) : (
                        <>
                          {t.symbol && (
                            <strong aria-hidden="true" style={{ color: t.ink }}>
                              {t.symbol}
                            </strong>
                          )}
                          {game === "odd" ? (
                            <span>{i + 1}번</span>
                          ) : (
                            <span>{t.label}</span>
                          )}
                          {(found || (picked && game === "recall")) && (
                            <CheckCircle2 size={20} />
                          )}
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
              {game === "recall" && !state.locked && (
                <div className="gameActions">
                  <button onClick={() => dispatch({ type: "review" })}>
                    <Eye /> 다시 보기
                  </button>
                  <button
                    className="primary"
                    disabled={state.picked.length !== r.answer.length}
                    onClick={() => dispatch({ type: "submit" })}
                  >
                    답 확인 ({state.picked.length}/{r.answer.length})
                  </button>
                </div>
              )}
            </>
          )}
          <div role="status" className="gameFeedback">
            {state.feedback && (
              <>
                <Icon />
                {state.feedback}
              </>
            )}
          </div>
          {state.locked && (
            <button
              className="primary"
              onClick={() => dispatch({ type: "next" })}
            >
              {finalStep
                ? "결과 보기"
                : game === "pairs"
                  ? "다음 짝 찾기"
                  : "다음 문제"}
            </button>
          )}
          <div className="gameTools">
            <button aria-expanded={hint} onClick={() => setHint(!hint)}>
              <Lightbulb /> 힌트 {hint ? "닫기" : "보기"}
            </button>
            {voice.available && voice.on && (
              <button onClick={() => voice.speak(spoken)}>
                <Volume2 /> 문제 다시 듣기
              </button>
            )}
            <button onClick={restart}>
              <RotateCcw /> 다시 시작하기
            </button>
            <button onClick={back}>
              <BookOpen /> 놀이 설명으로
            </button>
          </div>
          {hint && (
            <p className="hint">
              {r.hint}
              {game === "order"
                ? " 다음 숫자는 " +
                  Math.min(state.found.length + 1, r.tiles.length) +
                  "입니다."
                : ""}
            </p>
          )}
        </>
      )}
    </div>
  );
}
