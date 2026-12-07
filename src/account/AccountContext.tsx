import {
  createContext,
  useContext,
  lazy,
  Suspense,
  type ReactNode,
} from "react";
import type { User } from "@firebase/auth";
import type { Event } from "../activity";
import { configured } from "./settings";
type Data = {
  events: Event[];
  favorites: string[];
  nickname: string;
  size: number;
};
export const empty: Data = { events: [], favorites: [], nickname: "", size: 0 };
type Account = {
  user: User | null;
  member: boolean;
  data: Data;
  ready: boolean;
  problem: string;
  retry: () => void;
  write: (patch: Record<string, unknown>) => Promise<void>;
};
export const Context = createContext<Account>({
  user: null,
  member: false,
  data: empty,
  ready: false,
  problem: "",
  retry: () => {},
  write: async () => {
    throw Error("로그인이 필요합니다.");
  },
});
export const useAccount = () => useContext(Context)!;
export function logPath(e: Event) {
  return "activity_logs/" + e.id.replaceAll(".", "~");
}
const MemberScope = lazy(() => import("./MemberScope"));
export function AccountRoot({ children }: { children: ReactNode }) {
  if (!configured) return children;
  return (
    <Suspense
      fallback={
        <main className="wrap">
          <p role="status">이용 설정을 불러오는 중입니다.</p>
        </main>
      }
    >
      <MemberScope>{children}</MemberScope>
    </Suspense>
  );
}
