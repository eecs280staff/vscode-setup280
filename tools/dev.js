// Open the local build of the extension in a sandboxed VS Code profile.
//
// Run with `npm run dev`, which compiles first.  The sandbox keeps its own
// settings, extensions and sample project under .vscode-test/, so the
// extension can't change the maintainer's real VS Code setup.  Delete
// .vscode-test/ to simulate a first install.

const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const { extensionDependencies } = require("../package.json");

// The sandbox doesn't work on WSL, in a VS Code remote session, or on Windows.
// In WSL and remote sessions, code is a shim for a VS Code running elsewhere,
// so the sandbox flags below wouldn't isolate the extension.
if (process.env.WSL_DISTRO_NAME || process.env.VSCODE_AGENT_FOLDER || process.platform === "win32") {
  console.error("Run npm run dev locally on macOS or Linux with the desktop code CLI.");
  process.exit(1);
}

// In the integrated terminal, code would otherwise open the window in the
// current VS Code session instead of the sandbox.
delete process.env.VSCODE_IPC_HOOK_CLI;

// Paths: the repo root, the sandbox directory, and the sample project inside it.
const root = path.resolve(__dirname, "..");
const testDir = path.join(root, ".vscode-test");
const project = path.join(testDir, "project");

// Flags that point VS Code at the sandbox instead of the real profile.  Every
// code call needs them.
const isolated = [
  "--user-data-dir", path.join(testDir, "data"),
  "--extensions-dir", path.join(testDir, "extensions"),
];

// The extension writes launch.json only in a folder with C++ files, so give
// the sample project an empty main.cpp.  Appending keeps any edits.
fs.mkdirSync(project, { recursive: true });
fs.appendFileSync(path.join(project, "main.cpp"), "");

// Install the extensionDependencies from package.json into the sandbox.
// Installing setup280 from the Marketplace pulls them in automatically, but
// loading it from a development path doesn't.  This is also the first code
// call, so it's where a missing code command shows up.
try {
  execFileSync("code", [
    ...isolated,
    ...extensionDependencies.flatMap(id => ["--install-extension", id]),
  ], { stdio: "inherit" });
} catch (err) {
  if (err.code !== "ENOENT") throw err;
  console.error("code command not found.  In VS Code, run: Shell Command: Install 'code' command in PATH");
  process.exit(1);
}

// Open a new window that loads the extension from this repo instead of the
// Marketplace, with the sample project as its folder.
execFileSync("code", [
  ...isolated, "--new-window", `--extensionDevelopmentPath=${root}`, project,
], { stdio: "inherit" });
