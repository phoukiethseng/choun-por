/**
 * Type stand-in for the Electrobun renderer SDK. The real implementation is
 * projected into `.hutch/devkit` by `hutch electrobun prepare` and aliased by
 * Vite for desktop builds; web builds alias the stub module instead.
 */
declare module 'electrobun/view' {
  export class Electroview<T = unknown> {
    constructor(config: { rpc: T });
    rpc?: { request: Record<string, (params: never) => Promise<unknown>> };
    static defineRPC: <S = unknown>(config: {
      maxRequestTime?: number;
      handlers: { requests: Record<string, unknown>; messages: Record<string, unknown> };
    }) => unknown;
  }

  const Electrobun: { Electroview: typeof Electroview };
  export default Electrobun;
}
