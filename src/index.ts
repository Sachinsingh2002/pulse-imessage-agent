import { IMessageSDK } from "@photon-ai/imessage-kit";
import { handleMessage } from "./agent";

const ALLOWED_SENDER = process.env.ALLOWED_SENDER || "";

if (!process.env.OPENAI_API_KEY) {
  console.error("Missing OPENAI_API_KEY in .env");
  process.exit(1);
}

console.log(`
╔══════════════════════════════════════╗
║          ⚡ PULSE is alive           ║
║   your accountability partner        ║
║   listening for iMessages...         ║
╚══════════════════════════════════════╝
`);

if (ALLOWED_SENDER) {
  console.log(`Responding only to: ${ALLOWED_SENDER}`);
} else {
  console.log("Responding to ALL incoming messages (set ALLOWED_SENDER to restrict)");
}

const sdk = new IMessageSDK({
  debug: false,
  watcher: {
    pollInterval: 2000,
    excludeOwnMessages: true,
  },
});

const processing = new Set<string>();

await sdk.startWatching({
  onDirectMessage: async (msg) => {
    if (msg.isFromMe) return;
    if (!msg.text?.trim()) return;

    if (ALLOWED_SENDER && msg.sender !== ALLOWED_SENDER) return;

    if (processing.has(msg.guid)) return;
    processing.add(msg.guid);

    const text = msg.text.trim();
    console.log(`\n← ${msg.sender}: ${text}`);

    try {
      const reply = await handleMessage(text);
      console.log(`→ ${reply}`);
      await sdk.send(msg.sender, reply);
    } catch (error) {
      console.error("Agent error:", error);
      await sdk.send(
        msg.sender,
        "Hey, my brain glitched for a sec. Try again?"
      );
    } finally {
      processing.delete(msg.guid);
    }
  },

  onError: (error) => {
    console.error("Watcher error:", error);
  },
});

process.on("SIGINT", async () => {
  console.log("\nShutting down Pulse...");
  sdk.stopWatching();
  await sdk.close();
  process.exit(0);
});

console.log("Pulse is watching for messages. Press Ctrl+C to stop.\n");
