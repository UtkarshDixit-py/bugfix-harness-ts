export type Params = Record<string, string>;

export interface RouteMatch {
  params: Params;
}

export type Handler = (params: Params, query: Record<string, string>) => unknown;

export interface Route {
  method: string;
  pattern: string;
  handler: Handler;
}
