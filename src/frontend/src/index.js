import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./Pages/Auth/AuthContext";
import { ThemeProvider } from "./ThemeContext";
import App from "./App";
import DemoApp from "./Demo/DemoApp";
import { isDemoPreview } from "./Demo/demoMode";
import "./index.css";

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <BrowserRouter>
    <ThemeProvider>
      {isDemoPreview(process.env.REACT_APP_ASSETFORGE_DEMO_BUILD, window.location.hostname)
        ? <DemoApp />
        : <AuthProvider><App /></AuthProvider>}
    </ThemeProvider>
  </BrowserRouter>
);
