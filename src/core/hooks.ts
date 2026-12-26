// Switches for the browser tests: `window.__GH_APP__`, `__GH_PASS__` and the others let a test
// try the apps' screens, own the Explorer Pass or show the switched-off community.
//
// They exist only in a build made for testing (`npm run build:test`) and while developing. The
// website and the apps people use are built without them, so nothing typed into a browser can
// open the paid games, stand in for a purchase or bring the community back.
export const TEST_HOOKS: boolean = import.meta.env.DEV || import.meta.env.VITE_TEST_HOOKS === '1';

/** What a test has set a switch to, or nothing at all in the real thing. */
export function testSwitch(name: `__GH_${string}__`): unknown {
  return TEST_HOOKS ? (globalThis as Record<string, unknown>)[name] : undefined;
}
