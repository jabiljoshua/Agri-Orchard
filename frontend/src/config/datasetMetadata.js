export const DATASET_METADATA = {
  cropRecommendation: {
    id: 'crop_recommendation',
    name: 'Expanded Crop Recommendation Dataset',
    records: 1995,
    rawRecords: 200001,
    type: 'simulated',
    source: 'crop_data.py + Gaussian synthetic perturbations + weather_samples.json climatology',
    description: '1,995 synthesized agro-climatic profiles covering 57 crops across 7 categories (35 balanced samples per class). Raw telemetry: 200 farms × 1,000 hourly records; the application loads the 5,000 Tamil Nadu records only.',
    geographicCoverage: 'Tamil Nadu runtime view (5,000 telemetry rows); source file covers 38 states & UTs',
    crops: 57,
    cropCategories: 7,
    cropList: [
      'Rice', 'Wheat', 'Maize', 'Sorghum', 'Pearl Millet', 'Finger Millet', 'Barley',
      'Chickpea', 'Pigeonpea', 'Green Gram', 'Black Gram', 'Lentil', 'Soybean', 'Cowpea', 'Horse Gram',
      'Groundnut', 'Mustard', 'Sunflower', 'Sesame',
      'Tomato', 'Potato', 'Onion', 'Brinjal', 'Okra', 'Cabbage', 'Cauliflower', 'Spinach', 'Carrot', 'French Beans', 'Cucumber', 'Pumpkin', 'Bitter Gourd', 'Bottle Gourd', 'Radish', 'Amaranth',
      'Apple', 'Mango', 'Banana', 'Orange', 'Papaya', 'Guava', 'Pomegranate', 'Lemon', 'Watermelon', 'Muskmelon', 'Grapes', 'Pineapple', 'Sapota',
      'Sugarcane', 'Cotton', 'Coconut',
      'Chilli', 'Turmeric', 'Ginger', 'Coriander', 'Black Pepper', 'Cardamom'
    ],
    variables: 33,
    variablesDetail: {
      soil: ['soil_moisture_percent', 'soil_temperature_c', 'soil_ph', 'soil_ec_dS_per_m', 'n_level_mg_kg', 'p_level_mg_kg', 'k_level_mg_kg'],
      weather: ['air_temperature_c', 'relative_humidity_percent', 'rainfall_mm_last_24h', 'wind_speed_m_s'],
      plantHealth: ['ndvi_index', 'leaf_wetness_percent', 'canopy_temperature_c'],
      operations: ['irrigation_on', 'irrigation_amount_mm', 'fertilizer_applied', 'fertilizer_type', 'pesticide_applied'],
      aiFeatures: ['soil_health_index', 'water_stress_index', 'disease_risk_index', 'suitability_score', 'yield_prediction_t_per_acre'],
      target: 'crop (57 classes)',
      metadata: ['farm_id', 'timestamp', 'state', 'district', 'category', 'season', 'growth_stage', 'recommendation_score']
    },
    samplingFrequency: 'Hourly (telemetry), Per farm profile (crop rec)',
    collectionPeriod: 'Synthetic: 2025-01-01 to 2025-12-31 (simulated year)',
    targetLabels: '57 crop classes (multi-class classification)',
    dataSplit: { train: 1442, val: 254, test: 299, strategy: 'stratified 70/15/15' },
    missingValueHandling: 'Median imputation (continuous), Mode (categorical), clipped to physiological bounds',
    outlierHandling: 'Clipped to crop-specific physiological ranges (pH 4.0–9.0, OC 0.1–3.0%, moisture 0–100%)',
    generationMethod: 'Gaussian near-range sampling around crop ideal parameters + diurnal/seasonal mathematical models from weather_samples.json climatology',
    limitations: 'No real field measurements; synthetic distributions may not capture real-world sensor drift, hardware failure, or micro-climate edge cases'
  },
  iotTelemetry: {
    id: 'iot_telemetry',
    name: 'Orchard IoT Sensor Telemetry',
    records: 2160,
    type: 'simulated',
    source: 'scripts/seed_influx.py (diurnal/seasonal physics models)',
    description: 'Simulated 30-day hourly readings for 3 nodes (Mango, Banana, Pomegranate) capturing 9 micro-climate and soil metrics with realistic diurnal patterns.',
    geographicCoverage: '3 nodes in Tamil Nadu (Madurai district coordinates: 9.9252°N, 78.1198°E)',
    crops: 3,
    cropList: ['Mango', 'Banana', 'Pomegranate'],
    variables: 9,
    variablesDetail: ['soil_moisture', 'canopy_temp', 'ambient_temp', 'humidity', 'light_lux', 'fruit_brix', 'leaf_chlorophyll', 'drip_flow', 'battery'],
    samplingFrequency: '1 hour',
    collectionPeriod: '30 days (rolling window, seeded at runtime)',
    targetLabels: 'Time-series forecasting targets per sensor channel',
    dataSplit: 'N/A (ARIMA sliding window validation on last 7 days)',
    missingValueHandling: '0% missing (synthetic completeness)',
    outlierHandling: 'Clipped to crop-specific sensor ranges from crop_data.py',
    generationMethod: 'Diurnal sine-wave models + seasonal modulation + irrigation step functions + Gaussian noise (seed=42)',
    limitations: 'No physical hardware deployed; sensor drift, RF packet loss, battery drain, and field calibration unverified'
  },
  yieldData: {
    id: 'yield_data',
    name: 'State-Level Crop Yield Benchmarks',
    records: 337,
    type: 'simulated (literature-informed)',
    source: 'DES/NHB literature values ±30% synthetic noise (data/yield_prediction/yield_data.csv)',
    description: 'Baseline state-level productivity ranges in tons/acre for 12 fruit crops, filtered to Tamil Nadu at runtime.',
    geographicCoverage: 'Tamil Nadu (21 TN rows used); source file includes 15 Indian states',
    crops: 12,
    cropList: ['Mango', 'Banana', 'Apple', 'Orange', 'Guava', 'Pomegranate', 'Papaya', 'Lemon', 'Grapes', 'Watermelon', 'Tomato', 'Onion'],
    variables: 6,
    variablesDetail: ['crop_id', 'state', 'avg_yield_tons_per_acre', 'min_yield', 'max_yield', 'data_source'],
    samplingFrequency: 'Annual averages (static)',
    collectionPeriod: 'Literature benchmarks (DES_NHB_Realtime_2025)',
    targetLabels: 'Yield prediction (t/acre) regression target',
    dataSplit: 'N/A (used as prior baseline for Ridge regression blending)',
    missingValueHandling: 'Complete (synthetic generation covers all state×crop combinations)',
    outlierHandling: 'Clipped to min/max bounds from literature',
    generationMethod: 'Literature mean ±30% uniform noise per state×crop combination',
    limitations: 'Not actual harvest records; ±30% noise is arbitrary; no farm-level or year-level variance captured'
  },
  weather: {
    id: 'weather',
    name: 'State Climatology Baselines',
    records: 38,
    type: 'simulated (climatology-informed)',
    source: 'Climatological averages from general knowledge (data/weather/weather_samples.json)',
    description: 'Typical monthly and annual temperature, relative humidity, rainfall, and crop context for Tamil Nadu.',
    geographicCoverage: 'Tamil Nadu runtime view; source file includes 38 states & Union Territories',
    crops: 0,
    cropList: [],
    variables: 11,
    variablesDetail: ['type', 'avg_temp_summer', 'avg_temp_winter', 'avg_rainfall_mm', 'humidity_pct', 'soil_type', 'typical_season', 'major_crops'],
    samplingFrequency: 'Static climatology (no temporal sampling)',
    collectionPeriod: 'Long-term averages (no specific period)',
    targetLabels: 'N/A (context enrichment for Location Agent)',
    dataSplit: 'N/A',
    missingValueHandling: 'Complete (manually curated per state)',
    outlierHandling: 'N/A (climatological ranges)',
    generationMethod: 'Manually curated state-level climate profiles from general agricultural knowledge',
    limitations: 'Static averages only; no live IMD/NOAA API integration; no inter-annual variability; no extreme event modeling'
  },
  soilRules: {
    id: 'soil_rules',
    name: 'Soil-Crop Agronomic Compatibility Rules',
    records: 40,
    type: 'rule-based (expert)',
    source: 'Expert agronomy literature & ICAR guidelines (data/soil_rules/soil_crop_rules.csv)',
    description: 'Matrix of optimal soil classes, pH boundaries, and electrical conductivity tolerances for each crop.',
    geographicCoverage: 'Applied to Tamil Nadu farms using general agro-ecological rules',
    crops: 10,
    cropList: ['Mango', 'Banana', 'Apple', 'Orange', 'Guava', 'Pomegranate', 'Papaya', 'Lemon', 'Cotton', 'Sugarcane'],
    variables: 13,
    variablesDetail: ['crop_id', 'soil_type', 'min_ph', 'max_ph', 'min_temp_c', 'max_temp_c', 'min_rainfall_mm', 'max_rainfall_mm', 'min_moisture_pct', 'max_moisture_pct', 'water_requirement', 'establishment_cost_per_acre', 'maturity_years'],
    samplingFrequency: 'Static rules (no temporal sampling)',
    collectionPeriod: 'Expert knowledge codification (no date)',
    targetLabels: 'Suitability rule evaluation (pass/fail per parameter)',
    dataSplit: 'N/A',
    missingValueHandling: 'N/A (complete rule matrix)',
    outlierHandling: 'N/A (deterministic bounds)',
    generationMethod: 'Codified from ICAR guidelines and horticultural extension literature',
    limitations: 'Limited to 10 crops; no variety-level differentiation; static rules do not adapt to climate change'
  },
  marketPrices: {
    id: 'market_prices',
    name: 'Fruit Wholesale Market Benchmarks',
    records: 26424,
    type: 'simulated (literature-informed)',
    source: 'APMC market estimates ±20% synthetic noise (data/market_prices/market_prices.csv)',
    description: 'Reference modal wholesale prices (₹/quintal) and demand levels for 57 crops; the application uses the 684 Tamil Nadu records.',
    geographicCoverage: 'Tamil Nadu mandis (684 TN rows); source file covers 38 states & UTs',
    crops: 57,
    cropList: 'All 57 crops from crop_data.py',
    variables: 9,
    variablesDetail: ['crop_id', 'crop', 'category', 'state', 'mandi', 'month', 'price_per_quintal', 'demand_level', 'data_source'],
    samplingFrequency: 'Monthly (static seasonal pattern)',
    collectionPeriod: 'Synthetic year 2025 (monthly seasonal sine wave)',
    targetLabels: 'Price input for revenue estimation',
    dataSplit: 'N/A',
    missingValueHandling: 'Complete (synthetic generation covers all combinations)',
    outlierHandling: 'Price floored at ₹50/quintal; seasonal variation ±15% sine wave + ±10% noise',
    generationMethod: 'Base price from crop_data.py × seasonal sine wave (1.15× peak, 0.85× trough) × uniform noise (0.9–1.1)',
    limitations: 'No real mandi data; seasonal pattern is idealized sine wave; no market shocks, policy changes, or supply chain disruptions modeled'
  },
  diseaseProfiles: {
    id: 'disease_profiles',
    name: 'Crop Pathology & Disease Threat Catalog',
    records: 13,
    type: 'rule-based (expert)',
    source: 'Horticultural extension disease guides (shared config / disease agent)',
    description: 'Pathogen risk tables mapping temperature and humidity thresholds to fungal, bacterial, and pest vulnerability for 13 major crops.',
    geographicCoverage: 'Tamil Nadu farms using a general Indian horticultural catalog',
    crops: 13,
    cropList: ['Mango', 'Banana', 'Apple', 'Orange', 'Papaya', 'Guava', 'Pomegranate', 'Lemon', 'Grapes', 'Pineapple', 'Coconut', 'Cotton', 'Sugarcane'],
    variables: 8,
    variablesDetail: ['crop_id', 'common_diseases', 'temp_threshold_min', 'temp_threshold_max', 'humidity_threshold', 'risk_factors', 'preventive_measures', 'severity'],
    samplingFrequency: 'Static catalog (no temporal sampling)',
    collectionPeriod: 'Expert knowledge codification',
    targetLabels: 'Disease risk level (Low/Moderate/High) + risk score (0-100)',
    dataSplit: 'N/A',
    missingValueHandling: 'N/A (complete for 13 crops)',
    outlierHandling: 'N/A (deterministic thresholds)',
    generationMethod: 'Codified from horticultural pathology literature and ICAR extension guides',
    limitations: 'Only 13 of 57 crops covered; no spatial epidemiology; no pathogen sequencing or resistance modeling; rule-based only'
  }
};

export const GLOBAL_PROVENANCE = {
  datasetType: 'simulated',
  simulationNotice: 'Simulation notice: The current dataset is used for system and model evaluation. It should not be interpreted as direct field measurements from a physical orchard.',
  limitationStatement: 'This release is scoped to Tamil Nadu. Source datasets include other Indian states, but the application filters them out at runtime.',
  realDataPortion: 'None — all datasets are synthetic or literature-derived',
  simulatedDataPortion: '100%',
  datasetsSummary: [
    { id: 'crop_recommendation', type: 'simulated', records: '1,995 (ML) / 200,001 (raw)', crops: 57 },
    { id: 'iot_telemetry', type: 'simulated', records: 2160, crops: 3 },
    { id: 'yield_data', type: 'simulated (literature-informed)', records: 337, crops: 12 },
    { id: 'weather', type: 'simulated (climatology-informed)', records: 38, crops: 0 },
    { id: 'soil_rules', type: 'rule-based (expert)', records: 40, crops: 10 },
    { id: 'market_prices', type: 'simulated (literature-informed)', records: '26,424', crops: 57 },
    { id: 'disease_profiles', type: 'rule-based (expert)', records: 13, crops: 13 },
    { id: 'real_iot', type: 'unavailable', records: 0, crops: 0 },
    { id: 'imd_weather', type: 'planned', records: 0, crops: 0 },
    { id: 'field_trials', type: 'planned', records: 0, crops: 0 }
  ]
};

const formatRecords = (dataset) => (
  dataset.rawRecords
    ? `${dataset.records.toLocaleString()} (ML) / ${dataset.rawRecords.toLocaleString()} (raw)`
    : dataset.records.toLocaleString()
)

const formatVariablesDetail = (detail) => {
  if (Array.isArray(detail)) return detail.join(', ')
  if (detail && typeof detail === 'object') {
    return Object.entries(detail)
      .map(([group, values]) => `${group}: ${Array.isArray(values) ? values.join(', ') : values}`)
      .join('; ')
  }
  return detail
}

const formatCropList = (crops, showCount = false) => {
  if (!Array.isArray(crops)) return crops
  return showCount ? `${crops.length} crops` : crops.join(', ')
}

const formatDataSplit = (split) => {
  if (!split || typeof split !== 'object') return split
  return `${split.train}/${split.val}/${split.test} (${split.strategy})`
}

export const METADATA_TABLE_FIELDS = [
  { key: 'records', label: 'Records', format: formatRecords },
  { key: 'type', label: 'Dataset Type' },
  { key: 'source', label: 'Data Source' },
  { key: 'geographicCoverage', label: 'Geographic Coverage' },
  { key: 'variablesDetail', label: 'Variables', format: (dataset) => formatVariablesDetail(dataset.variablesDetail) },
  { key: 'cropList', label: 'Crops', format: (dataset) => formatCropList(dataset.cropList, true) },
  { key: 'samplingFrequency', label: 'Sampling Interval' },
  { key: 'dataSplit', label: 'Data Split', format: (dataset) => formatDataSplit(dataset.dataSplit) },
  { key: 'missingValueHandling', label: 'Missing Values' },
  { key: 'outlierHandling', label: 'Outliers' }
];

export const DETAILED_FIELDS = [
  { key: 'name', label: 'Dataset Name' },
  { key: 'records', label: 'Records (ML-ready)', format: formatRecords },
  { key: 'type', label: 'Dataset Type' },
  { key: 'source', label: 'Data Source / Generation Origin' },
  { key: 'geographicCoverage', label: 'Geographic Coverage' },
  { key: 'crops', label: 'Number of Crops' },
  { key: 'cropCategories', label: 'Crop Categories' },
  { key: 'cropList', label: 'Crops Represented', format: (dataset) => formatCropList(dataset.cropList) },
  { key: 'variables', label: 'Total Variables' },
  { key: 'variablesDetail', label: 'Variables Detail', format: (dataset) => formatVariablesDetail(dataset.variablesDetail) },
  { key: 'samplingFrequency', label: 'Sampling Frequency / Interval' },
  { key: 'collectionPeriod', label: 'Collection / Simulation Period' },
  { key: 'targetLabels', label: 'Target Labels' },
  { key: 'dataSplit', label: 'Training / Validation / Test Split', format: (dataset) => formatDataSplit(dataset.dataSplit) },
  { key: 'missingValueHandling', label: 'Missing Value Handling' },
  { key: 'outlierHandling', label: 'Outlier Handling' },
  { key: 'generationMethod', label: 'Data Generation Method' },
  { key: 'limitations', label: 'Dataset Limitations' }
];