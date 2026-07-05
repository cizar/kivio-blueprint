import { oc } from '@orpc/contract';
import { z } from 'zod';

import { createTaskInputSchema, getTaskInputSchema, meSchema, taskSchema } from './schemas';

// tenantId/role are never accepted as input here — they're resolved server-side from
// the authenticated session + tenant-resolution middleware (see docs/adr/0010), never
// from a client-supplied field, so a client can't spoof another tenant's data.

export const meContract = oc.route({ method: 'GET', path: '/me' }).output(meSchema);

export const listTasksContract = oc
  .route({ method: 'GET', path: '/tasks' })
  .output(z.array(taskSchema));

export const getTaskContract = oc
  .route({ method: 'GET', path: '/tasks/{id}' })
  .input(getTaskInputSchema)
  .output(taskSchema.nullable());

export const createTaskContract = oc
  .route({ method: 'POST', path: '/tasks' })
  .input(createTaskInputSchema)
  .output(taskSchema);

export const contract = {
  me: meContract,
  tasks: {
    list: listTasksContract,
    get: getTaskContract,
    create: createTaskContract,
  },
};
