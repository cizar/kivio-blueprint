import { OpenAPIGenerator } from '@orpc/openapi';
import { OpenAPIHandler } from '@orpc/openapi/fetch';
// Root '@orpc/zod' targets zod v3; this repo is on zod v4 (see docs/adr/0008), which
// needs the dedicated /zod4 entry point — the default import silently no-ops instead
// of converting schemas (verified: it returned a `never` JSON schema for a valid input).
import {
  experimental_ZodSmartCoercionPlugin as ZodSmartCoercionPlugin,
  ZodToJsonSchemaConverter,
} from '@orpc/zod/zod4';

import type { ORPCContext } from './context';
import type { PlatformContext } from './platform-router';
import { platformRouter } from './platform-router';
import { router } from './router';
import { contract, platformContract } from '@kivio/contract';

export const openApiHandler = new OpenAPIHandler<ORPCContext>(router, {
  plugins: [new ZodSmartCoercionPlugin()],
});

export const platformOpenApiHandler = new OpenAPIHandler<PlatformContext>(platformRouter, {
  plugins: [new ZodSmartCoercionPlugin()],
});

const generator = new OpenAPIGenerator({
  schemaConverters: [new ZodToJsonSchemaConverter()],
});

export async function generateOpenApiSpec() {
  return generator.generate(
    { ...contract, ...platformContract },
    { info: { title: 'Kivio Next Arch PoC', version: '0.0.0' } },
  );
}
