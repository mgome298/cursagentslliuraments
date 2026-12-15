# Deliveries MCP

A small Node.js MCP server for consulting, adding, and removing student practice deliveries in `data/lliuraments.json`.

## Requirements

- Node.js 18 or newer
- `@modelcontextprotocol/sdk`
- `zod`

## Install

From the repository root:

```sh
npm --prefix .agents/mcp/deliveries install
```

## Test

The tests use sample data only. They do not read or modify `data/lliuraments.json`.

```sh
npm --prefix .agents/mcp/deliveries test
```

## Tools

### `list_pending`

Returns the practices that each student has not delivered.

Parameters:

- `group` (optional string): only include students from this group.

### `add_delivery`

Adds a delivery and saves the data file.

Parameters:

- `studentId` (integer)
- `practiceId` (integer)
- `date` (string in `YYYY-MM-DD` format)

The tool returns a clear error and does not save anything when the student or practice does not exist, the date is not a real calendar date, or the delivery already exists.

### `remove_delivery`

Removes a delivery and saves the data file.

Parameters:

- `studentId` (integer)
- `practiceId` (integer)

The tool returns a clear error when the delivery does not exist.

## Data file

The server resolves `data/lliuraments.json` relative to `server.js` using `import.meta.url`, so it works regardless of the current working directory used by the MCP client.

## OpenCode configuration

Register the server in the project `opencode.json`:

```json
{
  "mcp": {
    "servers": {
      "deliveries": {
        "type": "local",
        "command": ["node", ".agents/mcp/deliveries/server.js"]
      }
    }
  }
}
```