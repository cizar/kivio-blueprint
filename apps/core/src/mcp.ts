import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { call } from '@orpc/server';
import { z } from 'zod';

import { resolveContext } from './auth-context';
import type { Env } from './env';
import { router } from './router';

type ToolExtra = { requestInfo?: { headers?: Record<string, string | string[] | undefined> } };

function headersFromRequestInfo(extra: ToolExtra): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(extra.requestInfo?.headers ?? {})) {
    if (Array.isArray(value)) {
      for (const v of value) headers.append(key, v);
    } else if (value !== undefined) {
      headers.set(key, value);
    }
  }
  return headers;
}

function toResult(value: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(value) }] };
}

function toErrorResult(err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  return { content: [{ type: 'text' as const, text: message }], isError: true };
}

export function createMcpServer(env: Env) {
  const server = new McpServer({ name: 'kivio-core', version: '0.0.0' });

  // Every tool re-runs the exact same resolveContext() the /rpc/* HTTP path uses (see
  // auth-context.ts) — an agent calling this tool "as" a user gets exactly that user's
  // HTTP-equivalent access, never more (docs/adr/0006's MCP-auth-parity requirement).
  async function withContext(extra: ToolExtra) {
    return resolveContext(env, headersFromRequestInfo(extra));
  }

  server.registerTool(
    'me',
    { description: 'Get the current user, tenant, and role' },
    async (extra) => {
      try {
        const context = await withContext(extra);
        return toResult(await call(router.me, undefined, { context }));
      } catch (err) {
        return toErrorResult(err);
      }
    },
  );

  server.registerTool(
    'list_tasks',
    { description: "List tasks for the caller's current tenant" },
    async (extra) => {
      try {
        const context = await withContext(extra);
        return toResult(await call(router.tasks.list, undefined, { context }));
      } catch (err) {
        return toErrorResult(err);
      }
    },
  );

  server.registerTool(
    'get_task',
    { description: 'Get a task by id', inputSchema: z.object({ id: z.string().uuid() }) },
    async (args, extra) => {
      try {
        const context = await withContext(extra);
        return toResult(await call(router.tasks.get, args, { context }));
      } catch (err) {
        return toErrorResult(err);
      }
    },
  );

  server.registerTool(
    'create_task',
    {
      description: "Create a task in the caller's current tenant",
      inputSchema: z.object({ title: z.string().min(1) }),
    },
    async (args, extra) => {
      try {
        const context = await withContext(extra);
        return toResult(await call(router.tasks.create, args, { context }));
      } catch (err) {
        return toErrorResult(err);
      }
    },
  );

  return server;
}

export async function createMcpTransport(env: Env) {
  const server = createMcpServer(env);
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await server.connect(transport);
  return transport;
}
