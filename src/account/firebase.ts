import { initializeApp } from "@firebase/app";
import {
  initializeAuth,
  browserSessionPersistence,
  connectAuthEmulator,
} from "@firebase/auth";
import { getDatabase, connectDatabaseEmulator } from "@firebase/database";

import { config, configured } from "./settings";
export { errorText } from "./settings";
const env = import.meta.env;
function connect() {
  if (!configured) return null;
  const emulated = env.VITE_FIREBASE_EMULATORS === "true";
  if (
    emulated &&
    (!env.DEV ||
      !["localhost", "127.0.0.1"].includes(location.hostname) ||
      !config.projectId.startsWith("demo-"))
  )
    return null;
  try {
    const target = new URL(config.databaseURL);
    if (
      target.protocol !== "https:" ||
      !/\.(firebaseio\.com|firebasedatabase\.app)$/.test(target.hostname)
    )
      return null;
    const app = initializeApp(config);
    const auth = initializeAuth(app, {
      persistence: browserSessionPersistence,
    });
    auth.languageCode = "ko";
    if (emulated)
      connectAuthEmulator(auth, "http://127.0.0.1:9099", {
        disableWarnings: true,
      });
    const db = getDatabase(app);
    if (emulated) connectDatabaseEmulator(db, "127.0.0.1", 9000);
    return { auth, db };
  } catch {
    return null;
  }
}
export const firebase = connect();
