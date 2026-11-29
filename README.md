# Magpie → Oh My Game

This is a Magpie agent/provider plugin. It:

- appears as the `Oh My Game` agent in Magpie's Agents page;
- writes the selected Magpie model into OhMyGame's Pi configuration;
- registers OhMyGame's external MCP server.

When the plugin loads, it also registers the `magpie` provider in OhMyGame's
`model-visibility.json`, so OhMyGame shows it as a configured provider instead
of leaving its provider list empty.

The agent and plugin use the bundled `assets/ohmygame.svg` icon (embedded as a
`data:image/svg+xml` URI so it is portable to installed and marketplace copies).

## What gets written

| File | Read by | Shape |
| --- | --- | --- |
| `pi-agent/models.json` | Pi (`ModelRuntime`) | `providers.magpie` with `name`, `api`, `baseUrl`, `apiKey` and `models` as an **array** of definitions |
| `pi-agent/settings.json` | Pi (`SettingsManager`) | `defaultProvider` / `defaultModel` |
| `pi-agent/mcp.json` | Pi's MCP extension | `mcpServers`, the shape shared with other MCP clients |
| `model-visibility.json` | OhMyGame's own daemon | `customProviders.magpie`, the models OhMyGame lists |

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

OhMyGame's MCP launcher is the command under its app data directory, rewritten by
the app on every start so it keeps working after the app moves:

```text
~/Library/Application Support/ohmygame/bin/ohmygame-mcp
```

Restart OhMyGame after changing its model or MCP server: it reads these files once
at start, and its daemon keeps the models it loaded in memory.
