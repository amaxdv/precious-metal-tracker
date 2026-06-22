
//Misc
import { useState } from "react";
//import './App.css'

//Dashboard
import DashboardView from "./views/DashboardView";
import PortfolioView from "./views/PortfolioView";

const VIEWS = {
  DASHBOARD: "dashboard",
  PORTFOLIO: "portfolio",
};

function App() {

  const [activeView, setActiveView] = useState(VIEWS.DASHBOARD);

  function switchStateView() {
    setActiveView(prev =>
      prev === VIEWS.DASHBOARD 
      ? VIEWS.PORTFOLIO 
      : VIEWS.DASHBOARD
    );
  }

  return (
    <div className="device-frame">
      <div className="app-container">
        {activeView === VIEWS.DASHBOARD && (
          <DashboardView onSwitchView={switchStateView} />
        )}

        {activeView === VIEWS.PORTFOLIO && (
          <PortfolioView onSwitchView={switchStateView} />
        )}
      </div>
    </div>
  );
}

export default App
