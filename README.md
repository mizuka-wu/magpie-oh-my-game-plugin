# Magpie → Oh My Game

This is a Magpie agent/provider plugin. It:

- appears as the `Oh My Game` agent in Magpie's Agents page;
- writes the selected Magpie model into OhMyGame's Pi configuration;
- adds Magpie's MCP hub to OhMyGame's own MCP connections.

When the plugin loads, it also registers the `magpie` provider in OhMyGame's
`model-visibility.json`, so OhMyGame shows it as a configured provider instead
of leaving its provider list empty.

The agent and plugin use the bundled `assets/ohmygame.svg` icon (embedded as a
`data:image/svg+xml` URI so it is portable to installed and marketplace copies).

## Install

Add it to Magpie's plugins, by name on the Plugins page or in
`~/.config/magpie/plugins.json`:

```json
{ "spec": "@mizuka-wu/magpie-ohmygame@latest" }
```

Then pick a Magpie model for the `Oh My Game` agent on the Agents page. Open
OhMyGame once before that: until it has created its data folder there is no
connection store to write, and the plugin falls back to leaving a snippet to
paste.

## What gets written

| File | Read by | Shape |
| --- | --- | --- |
| `pi-agent/models.json` | Pi (`ModelRuntime`) | `providers.magpie` with `name`, `api`, `baseUrl`, `apiKey` and `models` as an **array** of definitions |
| `pi-agent/settings.json` | Pi (`SettingsManager`) | `defaultProvider` / `defaultModel` |
| `model-visibility.json` | OhMyGame's own daemon | `customProviders.magpie`, the models OhMyGame lists |
| `data/connections.json` + `data/plugin-configuration.json` | OhMyGame's daemon | one `magpie` connection, its definition encrypted as OhMyGame stores it |

Pi validates `models.json` against a schema and rejects the **whole file** on one
bad entry, which leaves OhMyGame with no provider at all rather than one broken
model. Two rules follow from that, and `lib/pi-models.mjs` is where they live:

- a provider's `models` is an array of definitions, never an object keyed by id;
- `contextWindow` and `maxTokens` are positive integers with output no greater
  than the window. Magpie's catalog holds models that report no window at all (an
  ASR model reports `0`), so those are filled in rather than passed through.

A model in `model-visibility.json` is listed for `language` alone: Pi reads image
input from `supportsImages` / `input`, while `usages.image` is an image
*generation* setting and is only valid with an image protocol.

## Model picker

The plugin exports Magpie's `own` hook for the agent picker. It returns the
selected model as an agent option without the `direct` flag, so it does not add
an extra provider section. When no model is selected yet, it offers the default
Xiaomi model. The same model is written to OhMyGame's Pi configuration by
`connect`, whose keys are dotted paths into those files.

The `magpie` provider in OhMyGame points at Magpie's local gateway and uses the
agent key Magpie writes. The plugin does not expose that key through its
configuration or model picker.

## MCP

OhMyGame reads **no `mcp.json`**. It hands a session only the servers from its own
connections, and filters Pi's own MCP adapter out of the settings it hands a
session (`dist/daemon/agent.js`), so a file beside `models.json` is read by
neither. Magpie writes none there.

A connection is the way in, and the plugin adds one itself, in the shape OhMyGame
writes: an entry in `data/connections.json` and its server definition encrypted
in `data/plugin-configuration.json`, keyed by `data/plugin-credentials.key` —
AES-256-GCM over `iv | auth tag | text`, base64, stored under
`connection:<id>/server`. Its own `ConnectionService` reads that back as
`connection-magpie`, so OhMyGame lists Magpie like a connection added by hand.

**Only while OhMyGame is closed.** Its daemon holds both files in memory and
writes the whole store back on any change, which would drop what landed
underneath it, and its `/connections` route is the only way to be told — the
token it needs is random per start and sent only over stdin, so it never reaches
this side. So the plugin tries once at load, says so in Magpie's log, and keeps
an unref'd timer until OhMyGame closes; the connection lands then, with nothing
to paste. `data/external-mcp/app.json` names the app's pid, and a crashed app
leaves that record behind, so the pid is checked too.

Its address is Magpie's MCP hub for this agent, and Magpie answers a call from
this computer without a key, so none is stored. The address follows Settings ›
Gateway address; when that changes, the next load rewrites the same connection
rather than adding a second one.

If the store is not there yet (OhMyGame was never opened) or is a shape this
does not recognize, the plugin leaves it alone and writes a snippet to paste
into Settings › MCP connections › Add connection, JSON tab:

```text
~/Library/Application Support/ohmygame/magpie-mcp-connection.json
```

**Magpie decides which servers OhMyGame gets.** One connection is enough: the hub
serves only the servers whose `agents` list names `ohmygame`
(`library.json`, in `mcp[]`), so a server can be left to OhMyGame alone or shared
with the other agents, and turning one off for it is an edit in Magpie rather
than a second connection in OhMyGame. The hub hands over three tools —
`find_tools`, `call_tool` and `run_code` — and `find_tools` with no query lists
what is currently behind it, which is what to check when a tool is missing.

The other direction is OhMyGame's own launcher, also rewritten on every start so
it survives the app moving — for another agent to start:

```text
~/Library/Application Support/ohmygame/bin/ohmygame-mcp
```

Restart OhMyGame after changing its model: it reads those files once at start,
and its daemon keeps the models it loaded in memory.
