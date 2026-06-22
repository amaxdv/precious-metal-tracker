import "./DashboardView.css";

import SpotPricePanel from "../components/SpotPricePanel";
import PortfolioSummary from "../components/PortfolioSummary";

function DashboardView({ onSwitchView }) {
  return (
    <div className="dashboard-view">

        {/* <div className="dashboard-header">
            <h1>Spotprice</h1>
            <SpotPricePanel />
        </div> */}

            {/* <h1>Dashboard</h1> 
            <PortfolioSummary />*/}

            <PortfolioSummary />

        <div className="dashboard-buttonRow">
            <button onClick={onSwitchView}>
                Depot verwalten
            </button>
        </div>

        
            
        

        

    </div>
  );
}

export default DashboardView;
