/**
 * Used only by web builds, where the Electrobun devkit is not prepared and
 * the desktop bridge is never called at runtime.
 */
const unavailable = () => {
  throw new Error('The Electrobun desktop bridge is not available in this build.');
};

export const Electroview = { defineRPC: unavailable };

export default class Electrobun {
  rpc?: never;
  constructor() {
    unavailable();
  }
}
