// server.js
const express = require('express');
const cors = require('cors');
const db = require("./db");

const cheerio = require('cheerio');
//console.log('cheerio loaded:', typeof cheerio.load);

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());



// Test portfolio data 001
/*const existing = db.prepare("SELECT * FROM portfolio").get();

  if (!existing) {
    db.prepare(`
    INSERT INTO portfolio (name, created_at)
    VALUES (?, ?)
    `).run("Mein erstes Depot", new Date().toISOString());
  }*/

// ++ Routes ++
// Test-Route
app.get('/', (req, res) => {
  res.send('Express Backend läuft!');
});

//GET-Answer (Test 002) - Select all mit korrektem portfolio-schema
app.get("/api/portfolio", (req, res) => {
  const items = db.prepare("SELECT * FROM portfolio").all();
  res.json(items);

});

//POST-Answer (Test 003) - writing and calculating field-values
app.post("/api/portfolio", (req, res) => {
  try {
    const {
      name,
      metal,
      purchase_date,
      quantity,
      price_per_unit,
      purity = null,
      gross_weight_g = null,
      extra_costs = 0,
      dealer = null,
      collector_value = null,
      notes = null
    } = req.body;

    // --- Validation: existence & datatype ---
    if (
      !name ||
      !metal ||
      !purchase_date ||
      quantity == null ||
      price_per_unit == null ||

      gross_weight_g == null ||
      purity == null

    ) {
      return res.status(400).json({
        error: "Missing required fields", 
          required: [
            "name",
            "metal",
            "quantity",
            "price_per_unit",
            "gross_weight_g",
            "purity"
          ]
      });
    }

    if (
      Number(quantity) <= 0 ||
      Number(price_per_unit) <= 0 ||
      Number(gross_weight_g) <= 0 ||
      Number(purity) <= 0 ||
      Number(purity) > 1
    ) {
      return res.status(400).json({
        error: "Invalid numeric values"
      });
    }


    const created_at = new Date().toISOString();

    // --- Calculations ---
    const { calculatePortfolioFields } = require("./portfolio.logic");

    const { total_price, fine_weight_g } =
      calculatePortfolioFields({
        quantity,
        price_per_unit,
        extra_costs,
        gross_weight_g,
        purity,
      });


    const stmt = db.prepare(`
      INSERT INTO portfolio (
        created_at,
        purchase_date,
        name,
        metal,
        purity,
        fine_weight_g,
        gross_weight_g,
        quantity,
        price_per_unit,
        extra_costs,
        total_price,
        dealer,
        collector_value,
        notes
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      created_at,
      purchase_date,
      name,
      metal,
      purity,
      fine_weight_g,
      gross_weight_g,
      quantity,
      price_per_unit,
      extra_costs,
      total_price,
      dealer,
      collector_value,
      notes
    );

    const inserted = db.prepare("SELECT * FROM portfolio WHERE id = ?").get(result.lastInsertRowid);

    res.status(201).json(inserted);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH Whitelist
const PATCH_ALLOWED_FIELDS = [
  // Pflicht / berechnungsrelevant
  "name",
  "metal",
  "quantity",
  "price_per_unit",
  "gross_weight_g",
  "purity",
  "extra_costs",

  // Optional
  "purchase_date",
  "dealer",
  "collector_value",
  "notes"
];

// PATCH-Answer
app.patch("/api/portfolio/:id", (req, res) => {
  const { id } = req.params;
  const fields = req.body;

  const keys = Object.keys(fields);

  if (keys.length === 0) {
    return res.status(400).json({ error: "No fields to update" });
  }

    // PATCH-Whitelist Validatopn
    const invalidFields = keys.filter(key => !PATCH_ALLOWED_FIELDS.includes(key));

      if (invalidFields.length > 0) {
        return res.status(400).json({
          error: "invalid fields in request",
          invalidFields
        });
      }

      // Load existing data
      const existing = db.prepare("SELECT * FROM portfolio WHERE id = ?").get(id);

      if (!existing) {
        return res.status(404).json({ error: "Portfolio entry not found" });
      }

      // merge data
      const merged = { ...existing, ...fields };

      // validate merged data - existence & datatype
      if (
        !merged.name ||
        !merged.metal ||
        merged.quantity == null ||
        merged.price_per_unit == null ||
        merged.gross_weight_g == null ||
        merged.purity == null
      ) {
        return res.status(400).json({
          error: "Update would result in invalid state"
        });
      }

      if (
        Number(merged.quantity) <= 0 ||
        Number(merged.price_per_unit) <= 0 ||
        Number(merged.gross_weight_g) <= 0 ||
        Number(merged.purity) <= 0 ||
        Number(merged.purity) > 1
      ) {
        return res.status(400).json({
          error: "Invalid numeric values after update"
        });
      }

      // Calculations (not yet completed)
      const { calculatePortfolioFields } = require("./portfolio.logic");
      const { total_price, fine_weight_g } = calculatePortfolioFields(merged);

      const updateFields = { ...fields, total_price, fine_weight_g };

      const updateKeys = Object.keys(updateFields);

  // Update
  const setClause = updateKeys.map(k => `${k} = ?`).join(", ");
  const values = updateKeys.map(k => updateFields[k]);

  db.prepare(`UPDATE portfolio SET ${setClause} WHERE id = ?`).run(...values, id);

  res.json({ success: true });
});

// DELETE-Answer
app.delete("/api/portfolio/:id", (req, res) => {
  const { id } = req.params;

  const result = db.prepare(`
    DELETE FROM portfolio
    WHERE id = ?
  `).run(id);

  if (result.changes === 0) {
    return res.status(404).json({
      error: "Portfolio entry not found"
    });
  }

  res.json({
    success: true,
    deletedId: Number(id)
  });
});

// +++ All Metals & Unit Factors+++
const METALS = {
  gold: {
    label: 'Gold',
    url: 'https://www.gold.de/kurse/goldpreis/',
    selector: 'div.em_preis_ml.au_gold_eur',
    unit: 'oz',
  },
  
  silver: {
    label: 'Silber',
    url: 'https://www.gold.de/kurse/silberpreis/',
    selector: 'div.em_preis_ml.au_silber_eur',
    unit: 'oz',
  },
  
  copper: {
    label: 'Kupfer',
    url: 'https://www.gold.de/kurse/kupferpreis/',
    selector: 'div.em_preis_ml.au_kupfer_eur',
    unit: 't',
  }
};

  const UNIT_FACTOR = {
    g: 1,
    oz: 31.1035,
    kg: 1000,
    t: 1_000_000
  };

  function convertUnitToGram(price, unit) {
    const factor = UNIT_FACTOR[unit];

      if (!factor) {
        throw new Error(`Unbekannte Einheit: ${unit}`);
      }

      const eurPerGram = price / factor;

      return Number(eurPerGram.toFixed(2));
    };


// +++ Scraping Function +++
async function scrapeSpotPrice(metalKey) {
  const config = METALS[metalKey];
  
  if (!config) {
    throw new Error('Unbekanntes Metall');
  }

  const response = await fetch(config.url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
        '(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept-Language': 'de-DE,de;q=0.9,en;q=0.8'
    }
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  // load Data
  const html = await response.text();
  const $ = cheerio.load(html);

  // search by selector
  const rawPrice = $(config.selector).first().text();
    if (!rawPrice) {
      throw new Error('Spotpreis nicht gefunden');
    }

  //process data
  const normalized = rawPrice
    .replace(/\./g, '') // removing thousands seperator
    .replace(',', '.') // switching decimal seperator
    .replace('EUR', '') // removing EUR
    .trim(); // removing spaces

    const price = Number(normalized);
      if (Number.isNaN(price)) {
        throw new Error(`Ungültiger Preiswert: ${rawPrice}`);
      }

      const unit = METALS[metalKey].unit;

        const pricePerGram = convertUnitToGram(price, unit);

  // return data
  return {
    metal: metalKey,
    price_eur_per_g: pricePerGram,
    unit,
    source: 'gold.de',
    timestamp: new Date().toLocaleString('de-DE')
  };
}

// +++ Route with function call +++
app.get('/api/spot/:metal', async (req, res) => {
  try {
    const result = await scrapeSpotPrice(req.params.metal);
      res.json(result);

  } catch (err) {
    console.error('Scraping error:', err.message);
      res.status(500).json({
        error: 'Scraping failed',
        details: err.message
      });
  }
});


// Orchestrate Calculations
app.get('/api/portfolio/summary/metals', async (req, res) => {
  
  try { 
    // Data from SQL
    const entries = db.prepare('SELECT * FROM portfolio').all();

    const { calculateMetalSummary, calculateProfitLoss } = require('./portfolio.logic');

    const summaries = [];

    for (const [metalKey, metalConfig] of Object.entries(METALS)) {
      const spotResponse = await fetch(`http://localhost:3000/api/spot/${metalKey}`
    );

      if (!spotResponse.ok) continue;

      const spotData = await spotResponse.json();

      const calcResult = calculateMetalSummary(entries, metalConfig.label, spotData.price_eur_per_g, spotData.timestamp);

      summaries.push(calcResult);
    }

    const totals = calculateProfitLoss(summaries);

    // response result as json
    res.json({
      metalResults: summaries,
      totalResults: totals
    });

  } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Summary calculation failed' });
  }
});



// ++ Server Start ++
app.listen(PORT, () => {
  console.log(`Server läuft auf http://localhost:${PORT}`);
});

// 500 Error Fallback
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({
    error: "Internal server error"
  });
});
