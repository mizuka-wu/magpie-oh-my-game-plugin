import { syncOhMyGameAgent } from "./lib/ohmygame-agent.mjs";
import { magpieGatewayUrl, magpieMcpServer, writeOhMyGameConnections } from "./lib/ohmygame-mcp.mjs";

// Best effort at load: OhMyGame's files are written again whenever Magpie picks
// a model for it, so a failure here is worth printing but never worth throwing.
// The plugin host sends console.error to stderr, which magpie keeps in its log.
export default async function magpieOhMyGame() {
  const result = await syncOhMyGameAgent().catch((error) => {
    console.error(`magpie-oh-my-game: could not sync OhMyGame's model files: ${error?.message ?? error}`);
    return undefined;
  });
  if (result?.changed) console.error("magpie-oh-my-game: rewrote OhMyGame's model files; restart OhMyGame");

  // A connection is the only way MCP reaches OhMyGame: it keeps them encrypted
  // and reads no mcp.json. Magpie's address moves with its port, so the snippet
  // to paste is rewritten here and named in the log.
  const gateway = await magpieGatewayUrl().catch(() => undefined);
  if (gateway) {
    const connections = await writeOhMyGameConnections([magpieMcpServer({ gateway })])
      .catch((error) => {
        console.error(`magpie-oh-my-game: could not write the MCP connection to paste: ${error?.message ?? error}`);
        return undefined;
      });
    if (connections?.changed) {
      console.error(`magpie-oh-my-game: paste ${connections.filePath} into OhMyGame's Settings › MCP connections; its address changes whenever Magpie's port does`);
    }
  }
  return {};
}
