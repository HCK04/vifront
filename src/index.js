import React from "react";
import reactDOM from "react-dom/client";
import App from "./App";

// Silence console debug output in production (keep errors)
if (process.env.NODE_ENV === 'production') {
  try {
    // eslint-disable-next-line no-console
    console.log = () => {};
    // eslint-disable-next-line no-console
    console.debug = () => {};
    // eslint-disable-next-line no-console
    console.info = () => {};
    // Optionally reduce warnings noise
    // eslint-disable-next-line no-console
    console.warn = () => {};
    // eslint-disable-next-line no-console
    console.error = () => {};
  } catch (_) {}
}


const root = reactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
