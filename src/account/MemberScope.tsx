import { useState, useEffect, type ReactNode } from "react";
import { onIdTokenChanged, type User } from "@firebase/auth";
import { onValue, ref, update } from "@firebase/database";
import { firebase, errorText } from "./firebase";
import { valid, type Event } from "../activity";
import { catalog } from "../library/catalog";
import { Context, empty } from "./AccountContext";
export default function MemberScope({ children }: { children: ReactNode }) {
  const [identity, setIdentity] = useState<
    { user: User | null; verified: boolean } | undefined
  >(firebase ? undefined : { user: null, verified: false });
  useEffect(() => {
    if (!firebase) return;
    let version = 0;
    const off = onIdTokenChanged(firebase.auth, async (user) => {
      const ticket = ++version;
      if (!user) {
        setIdentity({ user: null, verified: false });
        return;
      }
      let verified = false;
      try {
        verified =
          (await user.getIdTokenResult()).claims.email_verified === true;
      } catch {
        /* Only guest features until verified. */
      }
      if (ticket === version) setIdentity({ user, verified });
    });
    return () => {
      version++;
      off();
    };
  }, []);
  if (!identity)
    return (
      <main className="wrap">
        <p role="status">이용 설정을 불러오는 중입니다.</p>
      </main>
    );
  return (
    <Scope
      key={(identity.user?.uid || "guest") + identity.verified}
      user={identity.user}
      verified={identity.verified}
    >
      {children}
    </Scope>
  );
}
function Scope({
  user,
  verified,
  children,
}: {
  user: User | null;
  verified: boolean;
  children: ReactNode;
}) {
  const [data, setData] = useState(empty),
    [ready, setReady] = useState(false),
    [problem, setProblem] = useState(""),
    [attempt, bump] = useState(0);
  useEffect(() => {
    if (!user || !verified || !firebase) return;
    const uid = user.uid,
      db = firebase.db;
    let active = true,
      stopData = () => {};
    const failed = (err: Error) => {
      if (active) {
        setProblem(errorText(err));
        setReady(false);
        setData(empty);
      }
    };
    const off = onValue(
      ref(db, "access/" + uid),
      (gate) => {
        stopData();
        if (!gate.exists()) {
          setData(empty);
          setReady(false);
          setProblem("서버에서 계정 접근을 준비하고 있습니다.");
          return;
        }
        stopData = onValue(
          ref(db, "accounts/" + uid),
          (snap) => {
            if (!active) return;
            const raw = snap.val() || {};
            setData({
              events: (Object.values(raw.activity_logs || {}) as Event[])
                .filter(valid)
                .sort((a, b) => b.at - a.at),
              favorites: catalog
                .filter((c) => raw.favorites?.[c.id] === true)
                .map((c) => c.id),
              nickname: raw.profiles?.nickname || "",
              size: raw.user_preferences?.fontSize || 0,
            });
            setReady(true);
            setProblem("");
          },
          failed,
        );
      },
      failed,
    );
    return () => {
      active = false;
      stopData();
      off();
    };
  }, [user, verified, attempt]);
  async function write(patch: Record<string, unknown>) {
    if (
      !firebase ||
      !ready ||
      !verified ||
      !user ||
      firebase.auth.currentUser?.uid !== user.uid
    )
      throw Error("account unavailable");
    await update(ref(firebase.db, "accounts/" + user.uid), patch);
  }
  return (
    <Context.Provider
      value={{
        user,
        member: verified,
        data,
        ready,
        problem,
        retry: () => bump((n) => n + 1),
        write,
      }}
    >
      {children}
    </Context.Provider>
  );
}
