// Runs the Postman collection with Newman against a freshly seeded server.
// npm run test:api   (needs DATABASE_URL / DB_DRIVER like the other tests)
const path = require("path");
const { spawn } = require("child_process");
const newman = require("newman");

const PORT = process.env.API_PORT || "3124";
const base = `http://127.0.0.1:${PORT}`;

async function waitForServer() {
  for (let i = 0; i < 60; i += 1) {
    try {
      await fetch(`${base}/`);
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  throw new Error("server did not start");
}

(async () => {
  const server = spawn(process.execPath, [path.join(__dirname, "..", "e2e", "start-server.js")], {
    env: { ...process.env, PORT, HOST: "127.0.0.1" },
    stdio: "inherit"
  });
  try {
    await waitForServer();
    const summary = await new Promise((resolve, reject) => {
      newman.run({
        collection: require("./Makerspace.postman_collection.json"),
        envVar: [{ key: "baseUrl", value: base }],
        reporters: ["cli", "json"],
        reporter: { json: { export: path.join(__dirname, "..", "reports", "postman.json") } }
      }, (error, result) => (error ? reject(error) : resolve(result)));
    });
    const failures = summary.run.failures.length;
    process.exitCode = failures === 0 ? 0 : 1;
  } finally {
    server.kill();
  }
})().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
