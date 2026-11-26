import RefreshRuntime from "react-refresh/runtime";

// SSR does not execute the browser preamble. Initialize it before route imports.
if (import.meta.env?.DEV && typeof window !== "undefined") {
  RefreshRuntime.injectIntoGlobalHook(window);
  window.$RefreshReg$ = () => {};
  window.$RefreshSig$ = () => (type) => type;
}
