import { syncOhMyGameAgent } from "./lib/ohmygame-agent.mjs";

// Best effort at load: OhMyGame's files are written again whenever Magpie picks
// a model for it, so a failure here is worth printing but never worth throwing.
// The plugin host sends console.error to stderr, which magpie keeps in its log.
export default async function magpieOhMyGame() {
  const result = await syncOhMyGameAgent().catch((error) => {
    console.error(`magpie-oh-my-game: could not sync OhMyGame's model files: ${error?.message ?? error}`);
    return undefined;
  });
  if (result?.changed) console.error("magpie-oh-my-game: rewrote OhMyGame's model files; restart OhMyGame");
  return {};
}
