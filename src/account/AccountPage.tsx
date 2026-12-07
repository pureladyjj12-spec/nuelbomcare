import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  signOut,
  reauthenticateWithCredential,
  EmailAuthProvider,
  deleteUser,
} from "@firebase/auth";
import { ref, update } from "@firebase/database";
import { firebase, errorText } from "./firebase";
import { useAccount, logPath } from "./AccountContext";
import { readEvents } from "../activity";
import { catalog } from "../library/catalog";
import { ids, clearRecent } from "../library/storage";
import "./account.css";

export function AccountPage() {
  const account = useAccount(),
    { user, data, member, ready } = account;
  const [mode, modeSet] = useState<"로그인" | "회원가입" | "비밀번호 재설정">(
    "로그인",
  );
  const [email, emailSet] = useState(""),
    [password, passwordSet] = useState(""),
    [nick, nickSet] = useState<string | null>(null);
  const [busy, setBusy] = useState(false),
    [message, say] = useState(""),
    [consent, agree] = useState(false),
    [closing, close] = useState(false);
  const service = firebase;
  async function action(fn: () => Promise<void>) {
    if (busy || !service) return;
    setBusy(true);
    say("");
    try {
      await fn();
    } catch (e) {
      say(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!service) return;
    void action(async () => {
      if (mode === "로그인")
        await signInWithEmailAndPassword(service.auth, email.trim(), password);
      else if (mode === "회원가입")
        await createUserWithEmailAndPassword(
          service.auth,
          email.trim(),
          password,
        );
      else {
        await sendPasswordResetEmail(service.auth, email.trim());
        say("해당 이메일로 재설정이 가능하면 안내 메일이 도착합니다.");
      }
      passwordSet("");
    });
  }
  async function transfer() {
    if (!consent) return;
    const patch: Record<string, unknown> = {};
    const existing = new Set(data.events.map((e) => e.id));
    for (const e of readEvents(localStorage))
      if (!existing.has(e.id)) patch[logPath(e)] = e;
    for (const id of ids("favorites")) patch["favorites/" + id] = true;
    const size = localStorage.getItem("nb.size");
    if (size !== null && ["0", "1", "2"].includes(size))
      patch["user_preferences/fontSize"] = Number(size);
    if (Object.keys(patch).length) await account.write(patch);
    agree(false);
    say(
      Object.keys(patch).length
        ? "동의한 항목을 계정에 반영했습니다."
        : "추가할 로컬 기록이 없습니다.",
    );
  }
  async function withdraw() {
    if (
      !service ||
      !user?.email ||
      !window.confirm(
        "이 계정과 서버의 활동 기록, 즐겨찾기, 설정을 모두 삭제할까요?",
      )
    )
      return;
    await reauthenticateWithCredential(
      user,
      EmailAuthProvider.credential(user.email, password),
    );
    await update(ref(service.db), {
      ["access/" + user.uid]: null,
      ["accounts/" + user.uid]: null,
    });
    try {
      await deleteUser(user);
      clearRecent();
      window.location.reload();
    } catch (e) {
      passwordSet("");
      say(
        "계정 데이터는 삭제했습니다. 탈퇴를 완료하려면 비밀번호를 다시 입력하고 재시도해 주세요.",
      );
      return;
    }
  }
  return (
    <article className="detail account">
      <h1>{user ? "마이페이지" : "선택형 회원 서비스"}</h1>
      {!user && (
        <>
          <p>
            모든 기본 활동은 회원가입 없이 이용할 수 있습니다. 여러 기기에서
            활동 기록을 이어 보려면 이메일로 로그인하세요.
          </p>
          {!service && (
            <p className="libNote" role="status">
              <strong>Firebase 연결 준비 중</strong>
              <br />
              서비스 연결 후 회원가입, 로그인, 비밀번호 재설정을 이용할 수
              있습니다.
            </p>
          )}
          <div className="choices">
            {(["로그인", "회원가입", "비밀번호 재설정"] as const).map((m) => (
              <button
                key={m}
                aria-pressed={m === mode}
                onClick={() => {
                  modeSet(m);
                  say("");
                  passwordSet("");
                }}
              >
                {m}
              </button>
            ))}
          </div>
          <form onSubmit={submit}>
            <fieldset disabled={!service || busy}>
              <legend>{mode}</legend>
              <label>
                이메일
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  required
                  onChange={(e) => emailSet(e.target.value)}
                />
              </label>
              {mode !== "비밀번호 재설정" && (
                <label>
                  비밀번호
                  <input
                    type="password"
                    autoComplete={
                      mode === "회원가입" ? "new-password" : "current-password"
                    }
                    value={password}
                    minLength={mode === "회원가입" ? 6 : 1}
                    required
                    onChange={(e) => passwordSet(e.target.value)}
                  />
                </label>
              )}
              {mode === "회원가입" && (
                <p>
                  가입 후 이메일을 인증하면 새 활동, 즐겨찾기와 글자 크기를
                  계정에 동기화합니다. 이전 로컬 기록은 별도로 선택할 수
                  있습니다.
                </p>
              )}
              <button className="primary" type="submit">
                {mode === "비밀번호 재설정"
                  ? "재설정 메일 요청"
                  : mode + " 진행"}
              </button>
            </fieldset>
          </form>
          <Link to="/activities">회원가입 없이 활동하기</Link>
        </>
      )}
      {user && service && (
        <>
          <p>{user.email}</p>
          {!member && (
            <section>
              <h2>이메일 인증</h2>
              <p>
                인증 메일을 요청하고 메일의 링크를 연 뒤 인증 상태를 확인해
                주세요.
              </p>
              <button
                disabled={busy}
                onClick={() =>
                  action(async () => {
                    await sendEmailVerification(user);
                    say("인증 메일을 보냈습니다.");
                  })
                }
              >
                인증 메일 보내기
              </button>
              <button
                disabled={busy}
                onClick={() =>
                  action(async () => {
                    await user.reload();
                    await user.getIdToken(true);
                    if (!user.emailVerified)
                      say(
                        "아직 인증되지 않았습니다. 받은 메일의 링크를 확인해 주세요.",
                      );
                  })
                }
              >
                인증 상태 확인
              </button>
            </section>
          )}
          {member && (
            <>
              <section>
                <h2>내 계정 설정</h2>
                {account.problem && (
                  <p role="alert">
                    {account.problem}{" "}
                    <button onClick={account.retry}>다시 연결</button>
                  </p>
                )}
                {!ready && !account.problem && (
                  <p role="status">개인 기록을 연결하고 있습니다.</p>
                )}
                <fieldset disabled={busy || !ready}>
                  <label>
                    닉네임 (선택)
                    <input
                      maxLength={24}
                      value={nick ?? data.nickname}
                      onChange={(e) => nickSet(e.target.value)}
                      placeholder="사용할 별명"
                    />
                  </label>
                  <button
                    onClick={() =>
                      action(async () => {
                        await account.write({
                          "profiles/nickname":
                            (nick ?? data.nickname).trim() || null,
                        });
                        nickSet(null);
                        say("닉네임을 반영했습니다.");
                      })
                    }
                  >
                    닉네임 저장
                  </button>
                  <label>
                    글자 크기
                    <select
                      aria-label="글자 크기"
                      value={data.size}
                      onChange={(e) => {
                        const size = Number(e.target.value);
                        void action(() =>
                          account.write({ "user_preferences/fontSize": size }),
                        );
                      }}
                    >
                      {["기본", "크게", "아주 크게"].map((s, i) => (
                        <option key={s} value={i}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                </fieldset>
              </section>
              <section>
                <h2>활동 기록</h2>
                <p>참여 기록 {data.events.length}건</p>
                <Link to="/activity/records">날짜별 활동 기록 보기</Link>
                <h2>즐겨찾기</h2>
                {data.favorites.length ? (
                  <ul>
                    {catalog
                      .filter((c) => data.favorites.includes(c.id))
                      .map((c) => (
                        <li key={c.id}>
                          <Link to={"/activity/" + c.area + "/" + c.id}>
                            {c.title}
                          </Link>
                        </li>
                      ))}
                  </ul>
                ) : (
                  <p>계정에 저장한 즐겨찾기가 없습니다.</p>
                )}
              </section>
              <section>
                <h2>이 브라우저의 기록 가져오기</h2>
                <p>
                  공용 기기에서는 본인의 기록인지 먼저 확인하세요. 저장한 활동과
                  즐겨찾기를 합치고, 이 기기의 글자 크기를 계정에 적용합니다.
                  비회원 원본은 이 브라우저에 남습니다.
                </p>
                <label>
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => agree(e.target.checked)}
                  />
                  이 브라우저의 기록을 내 계정으로 전송하는 데 동의합니다.
                </label>
                <button
                  disabled={busy || !ready || !consent}
                  onClick={() => action(transfer)}
                >
                  동의한 기록 가져오기
                </button>
              </section>
            </>
          )}
          <section>
            <button
              disabled={busy}
              onClick={() =>
                action(async () => {
                  await signOut(service.auth);
                  clearRecent();
                  window.location.reload();
                })
              }
            >
              로그아웃
            </button>
            <button
              disabled={busy}
              onClick={() => {
                close(!closing);
                passwordSet("");
              }}
            >
              회원 탈퇴 및 데이터 삭제
            </button>
            {closing && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void action(withdraw);
                }}
              >
                <label>
                  탈퇴 확인용 현재 비밀번호
                  <input
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => passwordSet(e.target.value)}
                  />
                </label>
                <button disabled={busy}>계정 영구 삭제</button>
              </form>
            )}
          </section>
        </>
      )}
      <p role="status" aria-live="polite">
        {busy ? "처리 중입니다." : message}
      </p>
      <Link to="/privacy">개인정보 처리 안내</Link>
    </article>
  );
}
