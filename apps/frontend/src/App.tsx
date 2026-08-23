import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

function App() {
  return null;
}

const root = document.getElementById("root");

if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

export default App;
