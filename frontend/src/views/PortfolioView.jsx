// src/views/PortfolioView.jsx

import { useState } from "react";

import "./portfolioView.css";

import PortfolioList from "../components/PortfolioList";
import PortfolioCreateForm from "../components/PortfolioCreateForm";
import PortfolioEditForm from "../components/PortfolioEditForm";

const PORTFOLIO_MODES = {
  LIST: "list",
  CREATE: "create",
  EDIT: "edit"
};

function PortfolioView({ onSwitchView }) {
  const [refreshKey, setRefreshKey] = useState(0);
  const [editingEntry, setEditingEntry] = useState(null);
  const [mode, setMode] = useState(PORTFOLIO_MODES.LIST);

  function switchPortfolioViewMode(newMode) {
    setMode(newMode)
  };

  function handleCreated() {
    setRefreshKey(k => k + 1);

    switchPortfolioViewMode(PORTFOLIO_MODES.LIST);
  }

  function handleEdit(entry) {
    setEditingEntry(entry);

    switchPortfolioViewMode(PORTFOLIO_MODES.EDIT);
  }

  function handleUpdated() {
    setEditingEntry(null);

    setRefreshKey(k => k + 1);

    switchPortfolioViewMode(PORTFOLIO_MODES.LIST);
  }

  function handleCancelEdit() {
    setEditingEntry(null);

    switchPortfolioViewMode(PORTFOLIO_MODES.LIST);
  }

  return (
    <div className="portfolio-wrapper">

      <div className="portfolio-topRow">

        <button onClick={onSwitchView}>Dashboard</button>

      </div>

      <div>

        {mode === PORTFOLIO_MODES.LIST && (
          
          
          <PortfolioList
            refreshKey={refreshKey}
            onEdit={handleEdit}
          />

          
        )}

        {mode === PORTFOLIO_MODES.CREATE && (
          <PortfolioCreateForm
            onCreated={handleCreated}
            onCancel={handleCancelEdit}
          />
        )}

        {mode === PORTFOLIO_MODES.EDIT && editingEntry && (
          <PortfolioEditForm
            entry={editingEntry}
            onUpdated={handleUpdated}
            onCancel={handleCancelEdit}
          />
        )}
      
      </div>

      <div className="portfolio-bottomRow">
        <button onClick={() => switchPortfolioViewMode(PORTFOLIO_MODES.CREATE)}>+</button>
      </div>

    </div>
  );
}

export default PortfolioView;
