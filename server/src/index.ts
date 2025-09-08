import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';

// Import schemas
import {
  createCustomerInputSchema,
  createLeadInputSchema,
  createTaskInputSchema,
  updateCustomerInputSchema,
  updateLeadInputSchema,
  updateTaskInputSchema,
  idParamSchema
} from './schema';

// Import handlers
import { createCustomer } from './handlers/create_customer';
import { getCustomers } from './handlers/get_customers';
import { getCustomer } from './handlers/get_customer';
import { updateCustomer } from './handlers/update_customer';
import { deleteCustomer } from './handlers/delete_customer';

import { createLead } from './handlers/create_lead';
import { getLeads } from './handlers/get_leads';
import { getLead } from './handlers/get_lead';
import { updateLead } from './handlers/update_lead';
import { deleteLead } from './handlers/delete_lead';

import { createTask } from './handlers/create_task';
import { getTasks } from './handlers/get_tasks';
import { getTask } from './handlers/get_task';
import { updateTask } from './handlers/update_task';
import { deleteTask } from './handlers/delete_task';
import { getCustomerTasks } from './handlers/get_customer_tasks';
import { getLeadTasks } from './handlers/get_lead_tasks';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  // Health check
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // Customer routes
  createCustomer: publicProcedure
    .input(createCustomerInputSchema)
    .mutation(({ input }) => createCustomer(input)),
  
  getCustomers: publicProcedure
    .query(() => getCustomers()),
  
  getCustomer: publicProcedure
    .input(idParamSchema)
    .query(({ input }) => getCustomer(input)),
  
  updateCustomer: publicProcedure
    .input(updateCustomerInputSchema)
    .mutation(({ input }) => updateCustomer(input)),
  
  deleteCustomer: publicProcedure
    .input(idParamSchema)
    .mutation(({ input }) => deleteCustomer(input)),

  // Lead routes
  createLead: publicProcedure
    .input(createLeadInputSchema)
    .mutation(({ input }) => createLead(input)),
  
  getLeads: publicProcedure
    .query(() => getLeads()),
  
  getLead: publicProcedure
    .input(idParamSchema)
    .query(({ input }) => getLead(input)),
  
  updateLead: publicProcedure
    .input(updateLeadInputSchema)
    .mutation(({ input }) => updateLead(input)),
  
  deleteLead: publicProcedure
    .input(idParamSchema)
    .mutation(({ input }) => deleteLead(input)),

  // Task routes
  createTask: publicProcedure
    .input(createTaskInputSchema)
    .mutation(({ input }) => createTask(input)),
  
  getTasks: publicProcedure
    .query(() => getTasks()),
  
  getTask: publicProcedure
    .input(idParamSchema)
    .query(({ input }) => getTask(input)),
  
  updateTask: publicProcedure
    .input(updateTaskInputSchema)
    .mutation(({ input }) => updateTask(input)),
  
  deleteTask: publicProcedure
    .input(idParamSchema)
    .mutation(({ input }) => deleteTask(input)),

  // Relationship routes
  getCustomerTasks: publicProcedure
    .input(idParamSchema)
    .query(({ input }) => getCustomerTasks(input)),
  
  getLeadTasks: publicProcedure
    .input(idParamSchema)
    .query(({ input }) => getLeadTasks(input)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`TRPC server listening at port: ${port}`);
}

start();