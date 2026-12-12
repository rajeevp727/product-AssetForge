import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./Pages/Auth/AuthContext";
import { ThemeProvider } from "./ThemeContext";
import App from "./App";
import DemoApp from "./Demo/DemoApp";
import ConnectedAuth from "./Pages/ConnectedAuth/ConnectedAuth";
import { isDemoPreview } from "./Demo/demoMode";
import "./index.css";

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <BrowserRouter>
    <ThemeProvider>
      {process.env.REACT_APP_ASSETFORGE_AUTH_PREVIEW === "true" &&
        window.location.pathname === "/connected" ? <ConnectedAuth /> :
        isDemoPreview(process.env.REACT_APP_ASSETFORGE_DEMO_BUILD, window.location.hostname)
        ? <DemoApp />
        : <AuthProvider><App /></AuthProvider>}
    </ThemeProvider>
  </BrowserRouter>
);
