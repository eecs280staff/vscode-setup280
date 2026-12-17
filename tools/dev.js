const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const { extensionDependencies } = require("../package.json");

// The sandbox doesn't work on WSL, in a VS Code remote session, or on Windows.
if (process.env.WSL_DISTRO_NAME || process.env.VSCODE_AGENT_FOLDER || process.platform === "win32") {
  console.error("Run npm run dev locally on macOS or Linux with the desktop code CLI.");
  process.exit(1);
}

// In the integrated terminal, code would otherwise open the window in the
// current VS Code session instead of the sandbox.
delete process.env.VSCODE_IPC_HOOK_CLI;

const root = path.resolve(__dirname, "..");
const testDir = path.join(root, ".vscode-test");
const project = path.join(testDir, "project");
const isolated = [
  "--user-data-dir", path.join(testDir, "data"),
  "--extensions-dir", path.join(testDir, "extensions"),
];

fs.mkdirSync(project, { recursive: true });
fs.appendFileSync(path.join(project, "main.cpp"), "");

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

execFileSync("code", [
  ...isolated, "--new-window", `--extensionDevelopmentPath=${root}`, project,
], { stdio: "inherit" });
