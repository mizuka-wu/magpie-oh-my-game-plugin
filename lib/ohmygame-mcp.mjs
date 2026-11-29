import os from "node:os";
import path from "node:path";

export function defaultOhMyGameMcpCommand(home = os.homedir()) {
  return path.join(home, "Library", "Application Support", "ohmygame", "bin", "ohmygame-mcp");
}

export function ohMyGameMcpServer({
  command = defaultOhMyGameMcpCommand(),
  args = [],
  name = "ohmygame",
} = {}) {
  return {
    name,
    transport: "stdio",
    command,
    args,
  };
}
