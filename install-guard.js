const path = require("path");
const fs = require("node:fs");
function normalizeDir(t) {
  return path.win32
    .normalize(String(t || ""))
    .replace(/[\/]+$/, "")
    .toLowerCase();
}
function installProductName() {
  try {
    const t = require("./package.json");
    const n = t && t.build && t.build.productName;
    return (
      String(n || t.productName || t.description || "Bosch Island").trim() ||
      "Bosch Island"
    );
  } catch (t) {
    return "Bosch Island";
  }
}
function expectedInstallDir(t) {
  return path.win32.join(String(t || ""), "Programs", installProductName());
}
function registeredUserInstall() {
  const t = require("./package.json").installGuid;
  if (process.platform !== "win32" || !t) return "";
  try {
    const n = require("koffi").load("advapi32.dll");
    const r = n.func(
      "long __stdcall RegGetValueW(intptr_t, str16, str16, uint32_t, void *, void *, void *)",
    );
    const e = Buffer.alloc(65536);
    const o = Buffer.alloc(4);
    o.writeUInt32LE(e.length);
    const i = -2147483647;
    const c = 65538;
    const s = r(i, "Software\\" + t, "InstallLocation", c, null, e, o);
    return s === 0
      ? e.toString("utf16le", 0, o.readUInt32LE()).replace(/\0+$/, "")
      : "";
  } catch {
    return "";
  }
}
function classifyExecutable(t, n) {
  const r = expectedInstallDir(n);
  const e = path.win32.dirname(String(t || ""));
  const o = normalizeDir(e) === normalizeDir(r);
  const i = installProductName();
  const c = [
    process.env.SystemRoot,
    process.env.ProgramFiles,
    process.env.ProgramW6432,
    process.env["ProgramFiles(x86)"],
  ];
  const s = c
    .filter(Boolean)
    .some((p) => normalizeDir(e).startsWith(normalizeDir(p) + "\\"));
  const a =
    !o &&
    /^[a-z]:\\/i.test(e) &&
    !s &&
    path.win32.basename(e).toLowerCase() === i.toLowerCase() &&
    path.win32.basename(t).toLowerCase() === i.toLowerCase() + ".exe" &&
    fs.existsSync(path.win32.join(e, "resources", "app.asar")) &&
    fs.existsSync(path.win32.join(e, "Uninstall " + i + ".exe")) &&
    sameExecutable(e, registeredUserInstall());
  if (o || a) {
    return {
      kind: "supported",
      blocked: false,
      expected: r,
      actualDir: e,
      message: "",
    };
  }
  const l = e.toLowerCase();
  const u = l.includes("program files");
  const m = u
    ? `${i} is running from ${e}. That Program Files copy cannot be replaced by the normal per-user update. Uninstall it in Windows Settings, then install ${i} into ${r}. Administrator is not required.`
    : `${i} is running from ${e}. The supported installation is ${r}. Close this copy and install there. A second copy will not be installed silently. Administrator is not required.`;
  return {
    kind: u ? "program-files" : "custom",
    blocked: true,
    expected: r,
    actualDir: e,
    message: m,
  };
}
function sameExecutable(t, n) {
  return normalizeDir(t) === normalizeDir(n);
}
function selectOtherMainProcesses(t, n) {
  const r = Array.isArray(t) ? t : [];
  const e = new Set([Number(n) || 0]);
  let o = true;
  while (o) {
    o = false;
    for (const s of r) {
      const a = Number(s && s.pid) || 0;
      const l = Number(s && s.parentPid) || 0;
      if (a && e.has(l) && !e.has(a)) {
        e.add(a);
        o = true;
      }
    }
  }
  const i = r.filter(
    (s) => e.has(Number(s.pid)) && Number(s.pid) !== Number(n),
  );
  const c = r.filter((s) => {
    const a = Number(s && s.pid) || 0;
    if (!a || a === Number(n) || e.has(a)) return false;
    if (/--type=/.test(String(s.commandLine || ""))) return false;
    return true;
  });
  return { children: i, mains: c };
}
function isNewerVersion(t, n) {
  const r = parseVersion(t);
  const e = parseVersion(n);
  if (r.major !== e.major) return r.major > e.major;
  if (r.minor !== e.minor) return r.minor > e.minor;
  if (r.patch !== e.patch) return r.patch > e.patch;
  if (!r.pre && e.pre) return true;
  if (r.pre && !e.pre) return false;
  if (r.pre && e.pre) return r.preNum > e.preNum;
  return false;
}
function parseVersion(t) {
  const n = String(t || "")
    .trim()
    .match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/);
  if (!n) return { major: 0, minor: 0, patch: 0, pre: null, preNum: 0 };
  const r = n[4] || null;
  const e = r ? r.match(/(\d+)\s*$/) : null;
  return {
    major: Number(n[1]),
    minor: Number(n[2]),
    patch: Number(n[3]),
    pre: r,
    preNum: e ? Number(e[1]) : 0,
  };
}
module.exports = {
  classifyExecutable,
  expectedInstallDir,
  isNewerVersion,
  parseVersion,
  sameExecutable,
  selectOtherMainProcesses,
};
