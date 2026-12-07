const functions = require("firebase-functions/v1");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getDatabase } = require("firebase-admin/database");
const dbURL =
  process.env.FUNCTIONS_EMULATOR === "true"
    ? "https://demo-nuelbom-default-rtdb.firebaseio.com"
    : process.env.NUELBOM_DATABASE_URL;
initializeApp(
  dbURL
    ? { ...JSON.parse(process.env.FIREBASE_CONFIG || "{}"), databaseURL: dbURL }
    : undefined,
);
// Only trusted Auth lifecycle events can grant database access.
exports.openAccount = functions
  .runWith({ failurePolicy: true })
  .auth.user()
  .onCreate(async (user) => {
    try {
      await getAuth().getUser(user.uid);
    } catch (e) {
      if (e.code === "auth/user-not-found") return;
      throw e;
    }
    await getDatabase()
      .ref("access/" + user.uid)
      .set(true);
    // A delayed trigger and deletion can overlap.
    try {
      await getAuth().getUser(user.uid);
    } catch (e) {
      if (e.code !== "auth/user-not-found") throw e;
      await purge(user.uid);
    }
  });
function purge(uid) {
  return getDatabase()
    .ref()
    .update({ ["access/" + uid]: null, ["accounts/" + uid]: null });
}
exports.closeAccount = functions
  .runWith({ failurePolicy: true })
  .auth.user()
  .onDelete((user) => purge(user.uid));
