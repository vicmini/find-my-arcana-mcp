import readline from 'node:readline';
import { TOOLS, callTool } from './tools.mjs';

export const SERVER_INFO = {
  name: 'find-my-arcana-mcp',
  version: '1.0.0',
};

const SUPPORTED_PROTOCOL_VERSION = '2024-11-05';

export function handleRequest(msg) {
  if (!msg || typeof msg !== 'object' || msg.jsonrpc !== '2.0') {
    return {
      jsonrpc: '2.0',
      id: msg?.id ?? null,
      error: { code: -32600, message: 'Invalid Request' },
    };
  }

  // Notifications have no id and expect no response.
  if (msg.id === undefined) {
    return null;
  }

  const { id, method, params } = msg;

  switch (method) {
    case 'initialize':
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: params?.protocolVersion || SUPPORTED_PROTOCOL_VERSION,
          capabilities: {
            tools: {},
          },
          serverInfo: SERVER_INFO,
        },
      };

    case 'ping':
      return { jsonrpc: '2.0', id, result: {} };

    case 'tools/list':
      return {
        jsonrpc: '2.0',
        id,
        result: { tools: TOOLS },
      };

    case 'tools/call': {
      const toolName = params?.name;
      const toolArgs = params?.arguments ?? {};
      if (!toolName || typeof toolName !== 'string') {
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32602, message: 'Missing required parameter: name' },
        };
      }
      return {
        jsonrpc: '2.0',
        id,
        result: callTool(toolName, toolArgs),
      };
    }

    default:
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
      };
  }
}

export function startStdioServer(input = process.stdin, output = process.stdout) {
  const rl = readline.createInterface({ input, crlfDelay: Infinity });

  rl.on('line', (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      output.write(
        JSON.stringify({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32700, message: 'Parse error' },
        }) + '\n'
      );
      return;
    }

    const response = handleRequest(parsed);
    if (response) {
      output.write(JSON.stringify(response) + '\n');
    }
  });

  return rl;
}
