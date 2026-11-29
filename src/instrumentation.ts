import type { Instrumentation } from "next";

export async function register() {}

/** Every server-side error (pages, actions, route handlers) goes to monitoring. */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  const { reportError } = await import("@/lib/monitoring");
  await reportError(err, { path: request.path, method: request.method, routePath: context.routePath, routeType: context.routeType });
};
