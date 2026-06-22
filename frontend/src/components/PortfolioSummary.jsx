import { useEffect, useState } from 'react';

function PortfolioSummary() {
  const [summaries, setSummaries] = useState([]);
  const [totals, setTotals] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch('http://localhost:3000/api/portfolio/summary/metals').then(res => {
      if (!res.ok) throw new Error('API error');
      return res.json();
      }).then(data => {
        setSummaries(data.metalResults);
        setTotals(data.totalResults);
      }).catch(err => setError(err.message));
  }, []);

    if (error) return <p>Fehler: {error}</p>;

    if (!totals) return <p>Lade Portfolio-Zusammenfassung …</p>;

  return (
    <div >
      
      {/*Zusammenfassung*/} 
      <section className="dashboard-header"> 
        
        <div className="dashboard-kpi">
          <h1>{totals.total_asset_value.toFixed(2)} €</h1>
        </div>

        <div className="dashboard-meta">
          <span>Investiert: {totals.total_invested.toFixed(2)} € | </span>
          <span className={totals.total_net_value >= 0 ? "profit" : "loss"}>Bilanz: {totals.total_net_value.toFixed(2)} €</span>
        </div>

        <div className="dashboard-timestamp">
          <span>Aktualisiert: {summaries[0].spot_timestamp}</span>
        </div>

      </section>

      {/*Metalle*/} 
      <section className="dashboard-panels">
        {summaries.map(s => (
          <div className={`metal-panel metal-${s.metal.toLowerCase()}`} key={s.metal}>
            
            <div className="metal-panel-header">
              <h3>{s.metal}</h3>
            </div>
            
            <div className="metal-panel-body">
              <table className="metal-table">
                <tbody>
                  <tr>
                    <td>Feingewicht</td>
                    <td>{s.sum_fine_weight_g.toFixed(2)} g</td>
                  </tr>
                  <tr>
                    <td>Investiert</td>
                    <td>{s.sum_total_price.toFixed(2)} €</td>
                  </tr>
                  <tr>
                    <td>Spotpreis</td>
                    <td>{s.spot_price_eur_per_g.toFixed(2)} €/g</td>
                  </tr>
                  {/* <tr>
                    <td>Aktualisiert</td>
                    <td>{s.spot_timestamp}</td>
                  </tr> */}
                  <tr>
                    <td>Wert</td>
                    <td>{s.asset_value.toFixed(2)} €</td>
                  </tr>
                  <tr>
                    <td>Bilanz</td>
                    <td className={s.net_value >= 0 ? "profit" : "loss"}>{s.net_value.toFixed(2)} €</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

export default PortfolioSummary;
