// Capacitor config. The app is a shell around the deployed site.
// If OWNER_KEY is set (env var, or a line `OWNER_KEY=...` in frontend/.env.apk, which is git-ignored),
// the app opens already linked as the owner: the key travels in the URL #fragment, which the site
// reads once and keeps only on the phone. The key ends up inside the APK, so don't share that APK.
const fs = require("fs");
const path = require("path");

function ownerKey() {
  if (process.env.OWNER_KEY) return process.env.OWNER_KEY.trim();
  try {
    const txt = fs.readFileSync(path.join(__dirname, ".env.apk"), "utf8");
    const m = txt.match(/^\s*OWNER_KEY\s*=\s*(.+?)\s*$/m);
    return m ? m[1].replace(/^["']|["']$/g, "") : "";
  } catch {
    return "";
  }
}

const SITE = "https://training-front-drab.vercel.app/today";
const key = ownerKey();

module.exports = {
  appId: "com.esteban.training",
  appName: "Garmin",
  webDir: "capacitor-www",
  server: {
    url: key ? `${SITE}#pair=${encodeURIComponent(key)}` : SITE,
    cleartext: false,
    errorPath: "offline.html",
  },
  android: {
    backgroundColor: "#090B10",
    allowMixedContent: false,
  },
};
