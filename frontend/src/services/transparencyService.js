import api from './api'

// Fallback data in case the backend server or InfluxDB is offline
const FALLBACK_MODEL_METRICS = {
  evaluation_report: {
    timestamp: '2026-09-30T18:00:00.000000',
    n_classes: 57,
    train_size: 1442,
    val_size: 254,
    test_size: 299,
    class_weights_used: true,
    best_model: 'xgboost',
    notes: 'Models trained on full expanded dataset (1995 samples, 57 crops, 35 per class). Evaluated with stratified split and class weights. No data leakage.',
    models: {
      random_forest: {
        model: 'Random Forest',
        accuracy: 0.8662,
        precision_macro: 0.8832,
        recall_macro: 0.8661,
        f1_macro: 0.8622,
        top_1_accuracy: 0.8662,
        top_3_accuracy: 0.9833,
        top_5_accuracy: 1.0,
        cv_accuracy_mean: 0.8849,
        cv_accuracy_std: 0.0240,
      },
      xgboost: {
        model: 'XGBoost',
        accuracy: 0.8763,
        precision_macro: 0.8832,
        recall_macro: 0.8661,
        f1_macro: 0.8747,
        top_1_accuracy: 0.8763,
        top_3_accuracy: 0.9866,
        top_5_accuracy: 0.9967,
        cv_accuracy_mean: 0.8599,
        cv_accuracy_std: 0.0198,
      },
    },
  },
  data_provenance: 'simulated',
}

const FALLBACK_ARIMA_VALIDATION = {
  validation_report: {
    orchard_01: {
      ambient_temp: { MAE: 0.396, RMSE: 0.501, MAPE: 1.56, r_squared: 0.976 },
      canopy_temp: { MAE: 3.71, RMSE: 4.52, MAPE: 13.02, r_squared: -0.446 },
      light_lux: { MAE: 9075.8, RMSE: 13226.0, MAPE: 24477.8, r_squared: 0.901 },
      soil_moisture: { MAE: 4.06, RMSE: 4.46, MAPE: 8.22, r_squared: -0.007 },
      humidity: { MAE: 6.45, RMSE: 7.89, MAPE: 14.30, r_squared: -0.608 },
      fruit_brix: { MAE: 0.154, RMSE: 0.208, MAPE: 1.23, r_squared: -0.012 },
      leaf_chlorophyll: { MAE: 0.405, RMSE: 0.498, MAPE: 0.99, r_squared: -0.046 },
      drip_flow: { MAE: 0.963, RMSE: 1.163, MAPE: 1298.4, r_squared: 0.037 },
    },
    orchard_02: {
      ambient_temp: { MAE: 2.574, RMSE: 3.161, MAPE: 9.53, r_squared: -1.249 },
      canopy_temp: { MAE: 2.549, RMSE: 2.861, MAPE: 10.07, r_squared: -0.433 },
      light_lux: { MAE: 9230.3, RMSE: 12996.4, MAPE: 23746.7, r_squared: 0.861 },
      soil_moisture: { MAE: 3.812, RMSE: 4.300, MAPE: 5.97, r_squared: -0.199 },
      humidity: { MAE: 4.787, RMSE: 5.625, MAPE: 7.56, r_squared: -0.104 },
      fruit_brix: { MAE: 0.162, RMSE: 0.203, MAPE: 0.98, r_squared: -0.000 },
      leaf_chlorophyll: { MAE: 0.400, RMSE: 0.499, MAPE: 0.87, r_squared: -0.002 },
      drip_flow: { MAE: 1.211, RMSE: 1.445, MAPE: 2198.6, r_squared: 0.014 },
    },
    orchard_03: {
      ambient_temp: { MAE: 0.380, RMSE: 0.479, MAPE: 1.80, r_squared: 0.984 },
      canopy_temp: { MAE: 0.920, RMSE: 1.155, MAPE: 4.10, r_squared: 0.935 },
      light_lux: { MAE: 10805.5, RMSE: 15579.6, MAPE: 58712.8, r_squared: 0.871 },
      soil_moisture: { MAE: 3.520, RMSE: 3.861, MAPE: 8.30, r_squared: -0.026 },
      humidity: { MAE: 4.580, RMSE: 5.228, MAPE: 11.07, r_squared: -0.060 },
      fruit_brix: { MAE: 0.155, RMSE: 0.187, MAPE: 1.14, r_squared: -0.001 },
      leaf_chlorophyll: { MAE: 0.395, RMSE: 0.492, MAPE: 1.01, r_squared: -0.003 },
      drip_flow: { MAE: 0.642, RMSE: 0.768, MAPE: 1285.9, r_squared: 0.016 },
    },
  },
  data_provenance: 'simulated',
}

const FALLBACK_PIPELINE_CONFIG = {
  pipeline: 'five_agent_orchestrator',
  version: '2.0',
  agents: [
    {
      id: 'location',
      name: 'Location & Context Agent',
      description: 'Validates farm coordinates and enriches soil/climate data from weather climatology + dataset priors',
      inputs: ['farm_state', 'farm_district', 'farm_soil_type', 'farm_soil_ph', 'farm_moisture', 'farm_drainage'],
      outputs: ['enriched_state', 'enriched_district', 'climate_type', 'avg_temp_c', 'avg_humidity_pct', 'avg_rainfall_mm', 'typical_season', 'major_crops'],
      data_sources: ['weather_samples.json (climatology)', 'AI+IoT dataset priors'],
      ml_model: 'None (Deterministic rule engine + historical state priors)',
    },
    {
      id: 'crop_suitability',
      name: 'Crop Suitability Agent',
      description: 'Scores fruit crops against soil, climate, and water parameters using agronomic rules blended with XGBoost class probabilities',
      inputs: ['location_enrichment', 'farm_context', 'soil_crop_rules.csv', 'water_availability'],
      outputs: ['suitability_scores_per_crop (climate, soil, water, overall score 0-100%)'],
      data_sources: ['crop_data.py', 'soil_crop_rules.csv', 'AI+IoT dataset priors'],
      ml_model: 'XGBoost (crop_recommender_best.pkl) - 40% weight blended into final suitability score',
    },
    {
      id: 'yield_economics',
      name: 'Yield & Economics Agent',
      description: 'Predicts expected yield and estimates gross revenue / establishment cost using Ridge regression blended with state literature averages',
      inputs: ['location_enrichment', 'farm_context', 'suitability_scores'],
      outputs: ['yield_predictions (t/acre, min/max range, confidence: high/med/low)', 'revenue_estimates (₹/acre)', 'cost_estimates (₹/acre)'],
      data_sources: ['yield_data.csv (literature ±30%)', 'market_prices.csv', 'AI+IoT dataset priors'],
      ml_model: 'Ridge Regression (yield_ridge.joblib) - 70% weight blended with literature base yield',
    },
    {
      id: 'disease_risk',
      name: 'Disease & Risk Agent',
      description: 'Assesses crop disease and pest outbreak susceptibility based on thermal/moisture risk factors and historical threat profiles',
      inputs: ['location_enrichment', 'farm_context', 'suitability_scores'],
      outputs: ['risk_level (low/moderate/high)', 'risk_score (0-100)', 'pathogen_list', 'preventive_measures'],
      data_sources: ['disease_profiles (expert catalog)', 'AI+IoT dataset priors'],
      ml_model: 'Gradient Boosting Classifier (disease_gradient_boosting.joblib) - 40% weight in risk score',
    },
    {
      id: 'recommendation',
      name: 'Recommendation & Explanation Agent',
      description: 'Resolves conflicts between agent signals, ranks top candidates, and produces natural-language actionable reasoning',
      inputs: ['all_previous_agent_outputs', 'farm_context'],
      outputs: ['ranked_recommendations', 'key_reasons', 'natural_language_explanation', 'agronomic_advisory'],
      data_sources: ['crop_data.py descriptions', 'agronomic guidelines'],
      ml_model: 'None (Multi-criteria ranking and constraint solver)',
    },
  ],
  conflict_resolution: {
    ml_vs_rules: 'ML predictions blended with agronomic rule-based scores (ML 40-70%, Rules 30-60%) to prevent hallucinated recommendations',
    priors_blending: 'Regional dataset priors blended at 30% weight when valid historical records exist',
    season_modifiers: 'Season match multiplier (1.0 for perfect season match, 0.3 for out-of-season planting penalty)',
    tie_breaking: 'Ranked primarily by Overall Suitability %; ties broken by Projected Net Margin (Revenue - Cost), then Lowest Disease Risk',
    cutoff_threshold: 'Crops scoring below 5% overall suitability are strictly filtered out to avoid unviable advice',
  },
}

const FALLBACK_SENSOR_QUALITY = {
  sensors: [
    { name: 'soil_moisture', range: '20-80%', frequency: '1 hour', missing_pct: 0, quality: 'simulated', note: 'Diurnal sinusoidal pattern + sharp irrigation pulses' },
    { name: 'canopy_temp', range: '15-45°C', frequency: '1 hour', missing_pct: 0, quality: 'simulated', note: 'Ambient temperature coupled with solar loading curve' },
    { name: 'ambient_temp', range: '10-42°C', frequency: '1 hour', missing_pct: 0, quality: 'simulated', note: 'Diurnal thermal cycle + seasonal modulation' },
    { name: 'humidity', range: '20-95%', frequency: '1 hour', missing_pct: 0, quality: 'simulated', note: 'Inverse correlation with daytime air temperature' },
    { name: 'light_lux', range: '0-120,000 lux', frequency: '1 hour', missing_pct: 0, quality: 'simulated', note: 'Solar geometry model; strictly 0 lux at night' },
    { name: 'fruit_brix', range: '6-25 °Bx', frequency: '1 hour', missing_pct: 0, quality: 'simulated', note: 'Monotonic ripening trend + small stochastic noise' },
    { name: 'leaf_chlorophyll', range: '20-65 SPAD', frequency: '1 hour', missing_pct: 0, quality: 'simulated', note: 'Vegetative growth baseline + Gaussian variance' },
    { name: 'drip_flow', range: '0-5 L/hr', frequency: '1 hour', missing_pct: 0, quality: 'simulated', note: 'Step function during scheduled valve actuation windows' },
    { name: 'battery', range: '70-100%', frequency: '1 hour', missing_pct: 0, quality: 'simulated', note: 'Gradual solar charge/discharge duty cycle' },
  ],
  overall_quality: 'simulated',
  note: 'All sensor telemetry is generated via scripts/seed_influx.py with realistic diurnal patterns. No physical field hardware is deployed yet.',
}

const FALLBACK_SCALABILITY = {
  horizontal: {
    description: 'Scaling farm profiles & IoT nodes',
    current_limit: 'Tested with 1,995 crop profiles and 3 concurrent IoT node streams',
    scaling_path: 'MongoDB document sharding for farm records; InfluxDB Enterprise clustering for telemetry; stateless container orchestration on Kubernetes',
  },
  vertical: {
    description: 'Expanding crop catalog & categories',
    current_limit: '57 crops across 7 botanical categories (Cereal, Pulse, Oilseed, Vegetable, Fruit, Cash, Spice)',
    scaling_path: 'Modular ML pipeline retraining script with automated LabelEncoder versioning and hyperparameter autotuning',
  },
  temporal: {
    description: 'High-frequency streaming & forecasting',
    current_limit: 'Hourly telemetry batch ARIMA forecasting on 30-day sliding windows',
    scaling_path: 'Apache Kafka / EMQX MQTT broker for millisecond event ingestion; Apache Flink for real-time edge anomaly detection',
  },
  geographic: {
    description: 'Regional climate & multi-state coverage',
    current_limit: 'Primary focus on 38 districts of Tamil Nadu; pan-India state climatology averages',
    scaling_path: 'Live REST integration with India Meteorological Department (IMD) API and Copernicus ERA5 global atmospheric data',
  },
}

const FALLBACK_PREPROCESSING_PIPELINE = {
  stages: [
    {
      id: 'raw_ingestion',
      name: 'Raw Sensor Readings Ingestion',
      description: 'MQTT messages received from orchard nodes via Mosquitto broker, written to InfluxDB',
      what_it_does: 'Accepts telemetry from 3 nodes (soil_moisture, canopy_temp, ambient_temp, humidity, light_lux, fruit_brix, leaf_chlorophyll, drip_flow, battery) at 1-hour intervals',
      why_required: 'Foundation layer - all downstream processing depends on reliable data capture',
      status: 'implemented',
      implementation_details: 'scripts/seed_influx.py generates synthetic data; backend/app/services/influx_service.py handles write/query',
      handles: ['duplicate_timestamps', 'sensor_disconnection', 'delayed_messages']
    },
    {
      id: 'validation',
      name: 'Validation & Range Checking',
      description: 'Validates incoming sensor readings against physiological bounds',
      what_it_does: 'Checks each sensor value against SENSOR_LIMITS (e.g., soil_moisture 0-100%, ambient_temp -10 to 55°C). Flags out-of-range readings.',
      why_required: 'Prevents garbage data from corrupting ML models and forecasts',
      status: 'implemented',
      implementation_details: 'SENSOR_LIMITS in shared/utils/sensor_config.py defines bounds; clipping applied in seed_influx.py generation',
      handles: ['out_of_range_readings', 'sudden_spikes']
    },
    {
      id: 'missing_value_handling',
      name: 'Missing Value Handling',
      description: 'Imputes or flags missing sensor values',
      what_it_does: 'For ML pipeline: median imputation (numeric), mode imputation (categorical). For real-time: forward-fill for brief gaps, flag extended gaps.',
      why_required: 'Sensor networks experience dropouts; ML models require complete feature vectors',
      status: 'implemented',
      implementation_details: 'ml/pipelines/preprocess.py: SimpleImputer(strategy=\'median\') for numeric, \'most_frequent\' for categorical',
      handles: ['missing_values', 'long_periods_without_readings']
    },
    {
      id: 'outlier_detection',
      name: 'Outlier Detection & Treatment',
      description: 'Identifies and handles anomalous sensor readings',
      what_it_does: 'Statistical outlier detection (IQR/z-score) on rolling windows. Clips extreme values to sensor limits. Flags persistent anomalies.',
      why_required: 'Irrigation spikes, sensor faults, and environmental extremes create outliers that distort models',
      status: 'implemented',
      implementation_details: 'Clipping to SENSOR_LIMITS in seed_influx.py; ML pipeline uses StandardScaler which is robust to moderate outliers',
      handles: ['sudden_spikes', 'out_of_range_readings']
    },
    {
      id: 'feature_preparation',
      name: 'Feature Engineering & Preparation',
      description: 'Transforms raw sensor data into ML-ready features',
      what_it_does: 'AgriFeatureEngineer creates: NPK sums/ratios, Temperature-Humidity Index (THI), rainfall categories. ColumnTransformer applies StandardScaler + OneHotEncoder.',
      why_required: 'Raw sensor readings are not directly usable by ML models; domain features capture agronomic relationships',
      status: 'implemented',
      implementation_details: 'ml/pipelines/preprocess.py: AgriFeatureEngineer + ColumnTransformer producing ~770 features',
      handles: ['duplicate_timestamps (deduplication in clean_raw_data)']
    },
    {
      id: 'model_input',
      name: 'Model Input Preparation',
      description: 'Final feature matrix assembly for inference',
      what_it_does: 'Aligns features with training schema, applies fitted transformers, encodes target labels. Handles missing columns via NaN padding.',
      why_required: 'Ensures inference-time features match training distribution exactly',
      status: 'implemented',
      implementation_details: 'AgriCropPreprocessor.transform() auto-pads missing features; LabelEncoder for crop targets',
      handles: ['missing_values', 'schema_drift']
    },
    {
      id: 'recommendation_output',
      name: 'Recommendation Output Generation',
      description: 'Five-agent pipeline produces final crop recommendations',
      what_it_does: 'Location → Suitability (XGBoost+Rules) → Yield (Ridge) → Disease (GBM) → Recommendation (constraint solver). Blends ML + rule scores.',
      why_required: 'End-user actionable output with transparent reasoning',
      status: 'implemented',
      implementation_details: 'backend/app/routes/orchard.py + agents in orchestrator; conflict resolution weights documented',
      handles: ['conflicting_signals', 'low_confidence_predictions']
    }
  ],
  sensor_data_quality_categories: {
    description: 'Real-time classification of each sensor reading',
    categories: [
      {"id": "valid", "name": "Valid", "description": "Reading within expected range, timestamp current, sensor online", "color": "green", "icon": "✅"},
      {"id": "missing", "name": "Missing", "description": "No reading received for expected timestamp", "color": "gray", "icon": "❓"},
      {"id": "delayed", "name": "Delayed", "description": "Reading received but timestamp older than expected interval + threshold", "color": "yellow", "icon": "⏱️"},
      {"id": "outlier", "name": "Outlier", "description": "Reading outside 3σ or IQR bounds for that sensor/node", "color": "orange", "icon": "⚠️"},
      {"id": "low_confidence", "name": "Low Confidence", "description": "Reading within range but sensor calibration drift detected or battery low", "color": "amber", "icon": "🔶"},
      {"id": "sensor_offline", "name": "Sensor Offline", "description": "No readings for >2x expected interval; node marked offline", "color": "red", "icon": "🔴"}
    ],
    note: 'DEMONSTRATION DATA - Real-time quality classification requires deployed hardware. Current system simulates 0% missing data.'
  },
  node_quality: {
    "orchard_01": {"status": "online", "last_seen": "2026-10-05T10:00:00Z", "quality_score": 0.98, "issues": []},
    "orchard_02": {"status": "online", "last_seen": "2026-10-05T10:00:00Z", "quality_score": 0.95, "issues": ["humidity: occasional spikes"]},
    "orchard_03": {"status": "online", "last_seen": "2026-10-05T10:00:00Z", "quality_score": 0.92, "issues": ["light_lux: night zeros expected"]}
  },
  robustness_measures: {
    "missing_values": "Median imputation (ML pipeline); forward-fill + alerting (real-time)",
    "duplicate_timestamps": "Deduplication in clean_raw_data() - keeps first occurrence",
    "out_of_range_readings": "Clipped to SENSOR_LIMITS; flagged for review",
    "sudden_spikes": "Rolling z-score detection; irrigation spikes modeled as known pattern",
    "delayed_messages": "Timestamp validation; late arrivals processed with lag warning",
    "sensor_disconnection": "Heartbeat monitoring (battery field); alert after 2 missed intervals",
    "long_periods_without_readings": "Gap detection >6 hours triggers offline status; recommendation confidence reduced"
  }
}

const FALLBACK_LIMITATIONS = {
  current_evaluation: [
    'Dataset-based classifier evaluation',
    'Forecasting error evaluation',
    'API latency measurements',
    'Simulated IoT testing',
    'Dashboard and agent-pipeline testing',
  ],
  not_yet_validated: [
    'Actual yield improvement',
    'Water savings',
    'Farmer adoption',
    'Economic return',
    'Long-term disease reduction',
    'Multi-region generalization',
    'Real orchard performance',
  ],
  evaluation_statement: 'The current evaluation focuses on computational performance and simulated or historical data. A field deployment with farmers has not yet been completed; therefore, yield improvement, water savings, adoption, and economic benefits cannot currently be claimed.',
  future_pilot_plan: {
    metrics: [
      'Number of farms',
      'Number of farmers',
      'Trial duration',
      'Recommendation acceptance rate',
      'Yield difference',
      'Water usage',
      'Disease detection accuracy',
      'Farmer satisfaction',
      'Economic benefit',
      'System availability',
    ],
  },
  agricultural_disclaimer: 'This platform provides decision support and should be used together with local agronomic expertise. Recommendations may be affected by data quality, regional conditions, and model limitations.',
  // Legacy fields for backward compatibility
  current_limitations: [
    {
      area: 'Data Provenance',
      issue: 'All datasets are synthetically generated; no actual field measurements',
      impact: 'Model predictions and evaluation metrics reflect synthetic distributions and may not fully generalize to field conditions',
      severity: 'high',
    },
    {
      area: 'IoT Deployment',
      issue: 'No physical sensor nodes deployed; telemetry is synthesized into InfluxDB',
      impact: 'Hardware reliability, sensor drift, RF packet loss, and battery drain are unverified',
      severity: 'high',
    },
    {
      area: 'Disease Risk Modeling',
      issue: 'Rule-based profiles + synthetic Gradient Boosting classifier without field pathogen assays',
      impact: 'Micro-climate fungal and pest outbreaks may diverge from model predictions',
      severity: 'high',
    },
    {
      area: 'Weather Data',
      issue: 'Static weather_samples.json (state-level climatology) without live IMD/NOAA API feed',
      impact: 'Real-time erratic weather events (unseasonal storms, sudden frost) cannot be detected dynamically',
      severity: 'medium',
    },
    {
      area: 'ARIMA Non-Stationarity',
      issue: 'ARIMA shows negative R² for soil moisture and humidity during abrupt drip irrigation pulses',
      impact: 'Univariate ARIMA is ill-suited for step-function valve events; multivariate SARIMAX/LSTM needed',
      severity: 'medium',
    },
    {
      area: 'Yield & Economic Pricing',
      issue: 'Ridge regression trained on synthetic baseline with ±30% literature perturbation',
      impact: 'Predicted tonnage and revenue estimates must not be used for commercial bank loans or financial decisions',
      severity: 'medium',
    },
  ],
  future_validation: [
    {
      phase: 'Phase 1: Controlled Field Trials (Months 1–6)',
      actions: [
        'Deploy 10 physical LoRaWAN IoT telemetry nodes across orchard farms in Coimbatore & Dindigul (Tamil Nadu)',
        'Capture ground truth continuous soil moisture, canopy temperature, and sap flow data',
        'Audit sensor drift, packet loss rate, and battery endurance under tropical field conditions',
      ],
      timeline: '6 months',
    },
    {
      phase: 'Phase 2: Empirical Model Calibration (Months 7–12)',
      actions: [
        'Ingest empirical soil and harvest yield records from Tamil Nadu Agricultural University (TNAU) extension centers',
        'Replace synthetic training sets with verified agro-ecological surveys',
        'Benchmark hybrid LSTM-SARIMAX forecasting against real telemetry step events',
      ],
      timeline: '6 months',
    },
    {
      phase: 'Phase 3: Production Hardening & Agronomist Copilot (Months 13–18)',
      actions: [
        'Integrate real-time IMD Weather Radar API and Gridded Agrometeorological Advisory',
        'Implement human-in-the-loop validation with certified agronomists',
        'Deliver offline-first progressive web application for rural mobile operation with zero connectivity',
      ],
      timeline: '6 months',
    },
  ],
}

export async function fetchModelMetrics() {
  try {
    const { data } = await api.get('/transparency/model-metrics')
    return data
  } catch (err) {
    if (err?.status === 401 || err?.status === 403) throw err
    console.warn('Using fallback model metrics:', err.message)
    return FALLBACK_MODEL_METRICS
  }
}

export async function fetchArimaValidation() {
  try {
    const { data } = await api.get('/transparency/arima-validation')
    return data
  } catch (err) {
    if (err?.status === 401 || err?.status === 403) throw err
    console.warn('Using fallback ARIMA validation:', err.message)
    return FALLBACK_ARIMA_VALIDATION
  }
}

export async function fetchDatasetInfo() {
  try {
    const { data } = await api.get('/transparency/dataset-info')
    return data
  } catch (err) {
    if (err?.status === 401 || err?.status === 403) throw err
    console.warn('Using fallback dataset info:', err.message)
    return {
      provenance: {
        crop_recommendation: 'simulated',
        iot_telemetry: 'simulated',
        yield_data: 'simulated (literature-informed)',
        weather: 'simulated (climatology-informed)',
        soil_rules: 'rule-based (expert)',
        market_prices: 'simulated (literature-informed)',
        disease_profiles: 'rule-based (expert)',
        real_iot: 'unavailable',
        imd_weather: 'planned',
        field_trials: 'planned',
      },
      note: 'All datasets are synthetically generated for development and demonstration. No real field data used.',
    }
  }
}

export async function fetchPipelineConfig() {
  try {
    const { data } = await api.get('/transparency/pipeline-config')
    return data
  } catch (err) {
    if (err?.status === 401 || err?.status === 403) throw err
    console.warn('Using fallback pipeline config:', err.message)
    return FALLBACK_PIPELINE_CONFIG
  }
}

export async function fetchSensorQuality() {
  try {
    const { data } = await api.get('/transparency/sensor-quality')
    return data
  } catch (err) {
    if (err?.status === 401 || err?.status === 403) throw err
    console.warn('Using fallback sensor quality:', err.message)
    return FALLBACK_SENSOR_QUALITY
  }
}

export async function fetchScalability() {
  try {
    const { data } = await api.get('/transparency/scalability')
    return data
  } catch (err) {
    if (err?.status === 401 || err?.status === 403) throw err
    console.warn('Using fallback scalability:', err.message)
    return FALLBACK_SCALABILITY
  }
}

export async function fetchPreprocessingPipeline() {
  try {
    const { data } = await api.get('/transparency/preprocessing-pipeline')
    return data
  } catch (err) {
    if (err?.status === 401 || err?.status === 403) throw err
    console.warn('Using fallback preprocessing pipeline:', err.message)
    return FALLBACK_PREPROCESSING_PIPELINE
  }
}

export async function fetchLimitations() {
  try {
    const { data } = await api.get('/transparency/limitations')
    return data
  } catch (err) {
    if (err?.status === 401 || err?.status === 403) throw err
    console.warn('Using fallback limitations:', err.message)
    return FALLBACK_LIMITATIONS
  }
}

export async function fetchFullReport() {
  try {
    const { data } = await api.get('/transparency/full-report')
    return data
  } catch (err) {
    if (err?.status === 401 || err?.status === 403) throw err
    console.warn('Constructing fallback full report:', err.message)
    return {
      model_metrics: FALLBACK_MODEL_METRICS,
      arima_validation: FALLBACK_ARIMA_VALIDATION,
      pipeline_config: FALLBACK_PIPELINE_CONFIG,
      sensor_quality: FALLBACK_SENSOR_QUALITY,
      preprocessing_pipeline: FALLBACK_PREPROCESSING_PIPELINE,
      scalability: FALLBACK_SCALABILITY,
      limitations: FALLBACK_LIMITATIONS,
      generated_at: new Date().toISOString(),
      version: '2.0-fallback',
    }
  }
}

const FALLBACK_PIPELINE_EXECUTION = {
  farm_id: 'demo-farm-001',
  farm_name: 'Demo Mango Orchard',
  is_demo: true,
  data_provenance: 'simulated',
  fallback_reason: 'Live pipeline data unavailable; showing demonstration data.',
  timestamp: '2026-10-05T10:30:00.000Z',
  agents: [
    {
      id: 'location',
      status: 'completed',
      duration_ms: 45,
      confidence: 'high',
      inputs: ['farm_state: Tamil Nadu', 'farm_district: Coimbatore', 'farm_soil_type: Red', 'farm_soil_ph: 6.5', 'farm_moisture: moderate', 'farm_drainage: well-drained'],
      outputs: [
        {
          enriched_state: 'Tamil Nadu',
          enriched_district: 'Coimbatore',
          climate_type: 'Tropical Wet and Dry',
          avg_temp_c: 28.5,
          avg_humidity_pct: 72,
          avg_rainfall_mm: 650,
          typical_season: 'Summer',
          major_crops: ['Mango', 'Banana', 'Coconut', 'Guava'],
        },
      ],
    },
    {
      id: 'suitability',
      status: 'completed',
      duration_ms: 120,
      confidence: 'high',
      inputs: ['location_enrichment', 'farm_context: {soil_type: Red, pH: 6.5, moisture: moderate, water: moderate}', 'soil_crop_rules.csv', 'water_availability: moderate'],
      outputs: [
        {
          crop: 'Mango',
          climate_score: 92,
          soil_score: 88,
          water_score: 85,
          overall_score: 89,
          ml_probability: 0.91,
        },
        {
          crop: 'Banana',
          climate_score: 85,
          soil_score: 90,
          water_score: 70,
          overall_score: 83,
          ml_probability: 0.87,
        },
        {
          crop: 'Guava',
          climate_score: 88,
          soil_score: 82,
          water_score: 80,
          overall_score: 84,
          ml_probability: 0.85,
        },
      ],
    },
    {
      id: 'yield',
      status: 'completed',
      duration_ms: 85,
      confidence: 'medium',
      inputs: ['location_enrichment', 'farm_context', 'suitability_scores: {Mango: 89, Banana: 83, Guava: 84}'],
      outputs: [
        {
          crop: 'Mango',
          predicted_yield: 8.5,
          min_yield: 6.2,
          max_yield: 11.0,
          confidence: 'medium',
          revenue_estimate: 212500,
          cost_estimate: 85000,
        },
        {
          crop: 'Banana',
          predicted_yield: 18.2,
          min_yield: 14.0,
          max_yield: 22.5,
          confidence: 'high',
          revenue_estimate: 182000,
          cost_estimate: 120000,
        },
        {
          crop: 'Guava',
          predicted_yield: 12.0,
          min_yield: 9.5,
          max_yield: 15.0,
          confidence: 'medium',
          revenue_estimate: 156000,
          cost_estimate: 65000,
        },
      ],
    },
    {
      id: 'disease',
      status: 'completed',
      duration_ms: 95,
      confidence: 'high',
      inputs: ['location_enrichment', 'farm_context', 'suitability_scores'],
      outputs: [
        {
          crop: 'Mango',
          risk_level: 'low',
          risk_score: 25,
          pathogen_list: ['Anthracnose (low pressure)', 'Powdery Mildew (seasonal)'],
          preventive_measures: 'Neem oil spray pre-flowering; copper fungicide during fruit set',
        },
        {
          crop: 'Banana',
          risk_level: 'high',
          risk_score: 82,
          pathogen_list: ['Panama Disease (Fusarium wilt)', 'Sigatoka Leaf Spot', 'Banana Bunchy Top Virus'],
          preventive_measures: 'Tissue culture planting material; strict sanitation; copper fungicide protocol',
        },
        {
          crop: 'Guava',
          risk_level: 'moderate',
          risk_score: 45,
          pathogen_list: ['Fruit Fly', 'Guava Wilt', 'Anthracnose'],
          preventive_measures: 'Fruit bagging; pheromone traps; field sanitation',
        },
      ],
    },
    {
      id: 'recommendation',
      status: 'completed',
      duration_ms: 60,
      confidence: 'high',
      inputs: ['all_previous_agent_outputs', 'farm_context: {season: Summer, soil: Red, pH: 6.5}'],
      outputs: [
        {
          recommendations: [
            {
              crop_name: 'Mango',
              overall_suitability: 89,
              predicted_yield: 8.5,
              confidence: 'high',
              rank: 1,
              agent_scores: {
                location: 95,
                suitability: 89,
                yield: 78,
                disease: 75,
                recommendation: 92,
              },
              agent_reasons: {
                location: 'Ideal tropical climate zone for mango cultivation with adequate chilling hours',
                suitability: 'Excellent climate and soil match; moderate water availability managed via drip',
                yield: 'Strong revenue potential at ₹2.1L/acre with medium confidence in yield prediction',
                disease: 'Low disease pressure; only seasonal anthracnose risk manageable with standard protocol',
                recommendation: 'Top-ranked due to balanced high suitability, low risk, and strong economics',
              },
              explanation: 'Mango is the top recommendation for your farm in Coimbatore. The tropical climate, red soil with pH 6.5, and moderate water availability create ideal conditions. While yield confidence is medium, the low disease risk and high market demand make Mango the most resilient and profitable choice.',
            },
            {
              crop_name: 'Guava',
              overall_suitability: 84,
              predicted_yield: 12.0,
              confidence: 'medium',
              rank: 2,
              agent_scores: {
                location: 90,
                suitability: 84,
                yield: 82,
                disease: 55,
                recommendation: 85,
              },
              agent_reasons: {
                location: 'Well-suited to Tamil Nadu tropical climate',
                suitability: 'Good soil and climate match; water needs manageable',
                yield: 'High yield potential at 12 t/acre with good revenue',
                disease: 'Moderate fruit fly and wilt risk requires active management',
                recommendation: 'Strong second choice with higher yield but moderate disease risk',
              },
              explanation: 'Guava offers higher yield potential (12 t/acre) and faster return on investment. However, moderate disease risk from fruit fly and guava wilt requires consistent monitoring and preventive measures.',
            },
            {
              crop_name: 'Banana',
              overall_suitability: 83,
              predicted_yield: 18.2,
              confidence: 'high',
              rank: 3,
              agent_scores: {
                location: 85,
                suitability: 83,
                yield: 90,
                disease: 18,
                recommendation: 75,
              },
              agent_reasons: {
                location: 'Suitable but requires high water input',
                suitability: 'Excellent soil match; water score limited by moderate availability',
                yield: 'Highest yield and revenue potential at ₹1.8L/acre',
                disease: 'Critical Panama Disease risk (82/100) - major concern for long-term viability',
                recommendation: 'Demoted due to extreme disease risk despite high yield; requires tissue culture and strict protocol',
              },
              explanation: 'Banana has the highest yield potential but carries severe Panama Disease risk. Only recommended if you can source certified tissue-culture plantlets and implement rigorous disease management protocols.',
            },
          ],
          recommendations_count: 3,
          total_crops_evaluated: 57,
        },
      ],
    },
  ],
  recommendations_count: 3,
  total_crops_evaluated: 57,
}

export async function fetchPipelineExecution(farmId) {
  try {
    const { data } = await api.get('/transparency/pipeline-execution', {
      params: farmId ? { farm_id: farmId } : {},
    })
    return data
  } catch (err) {
    if (err.status && err.status < 500) throw err
    console.warn('Using fallback pipeline execution:', err.message)
    return {
      ...FALLBACK_PIPELINE_EXECUTION,
      farm_id: farmId || 'demo-farm-001',
      fallback_reason: err.message || FALLBACK_PIPELINE_EXECUTION.fallback_reason,
    }
  }
}

const FALLBACK_WEIGHTS_SENSITIVITY = {
  weights: {
    primary: {
      climate: 0.35,
      soil: 0.35,
      water: 0.30,
    },
    climate_sub: {
      temperature: 0.50,
      humidity: 0.25,
      rainfall: 0.25,
    },
    soil_sub: {
      ph: 0.40,
      moisture: 0.30,
      soil_type: 0.30,
    },
    water: 'lookup_table',
    blending: {
      suitability_ml_vs_rules: { ml: 0.4, rules: 0.6 },
      yield_ml_vs_rules: { ml: 0.7, rules: 0.3 },
      disease_ml_vs_rules: { ml: 0.4, rules: 0.6 },
      priors_suitability: 0.3,
      priors_yield: 0.4,
      priors_disease: 0.3,
      season_match: 1.0,
      season_mismatch: 0.3,
    },
  },
  explanations: {
    climate: 'Captures temperature, humidity, and rainfall suitability for the crop\'s physiological needs. Temperature drives phenology; humidity affects disease pressure; rainfall determines water availability.',
    soil: 'Captures pH (nutrient availability), soil moisture (root zone water), and soil type (texture/drainage/root penetration). These directly affect nutrient uptake and root health.',
    water: 'Matches crop water requirement (high/moderate/low) against farm water availability (abundant/moderate/scarce). Uses a lookup table rather than continuous weight.',
    why_fixed: 'Weights are fixed across all crops and regions in the current implementation. They were derived from general agronomic principles for tropical fruit crops in Tamil Nadu.',
    regional_variability: 'Optimal weights vary by agro-ecological zone. E.g., in arid regions water weight should increase; in high-rainfall zones disease risk (linked to humidity) may warrant higher climate weight.',
    future_tuning: 'Agronomists could calibrate weights per crop/region via: (1) A/B testing with field trials, (2) Sensitivity analysis on historical yield data, (3) Expert elicitation workshops, (4) Bayesian optimization on validation datasets.',
  },
  sensitivity_analysis: {
    status: 'planned',
    note: 'Planned sensitivity analysis: different weight combinations will be tested to measure how often the recommended crop changes.',
    planned_configurations: [
      { name: 'Default (Current)', climate: 0.35, soil: 0.35, water: 0.30 },
      { name: 'Climate-Focused', climate: 0.50, soil: 0.25, water: 0.25 },
      { name: 'Soil-Focused', climate: 0.25, soil: 0.50, water: 0.25 },
      { name: 'Water-Focused', climate: 0.25, soil: 0.25, water: 0.50 },
      { name: 'Equal Weights', climate: 0.33, soil: 0.33, water: 0.34 },
    ],
    prototype_note: 'The weight selector below is a VISUALIZATION PROTOTYPE ONLY. It does not recalculate recommendations from the backend. Real recalculation requires backend API support.',
  },
  disclaimers: [
    'Current weights are calibrated for Tamil Nadu tropical fruit crops. They may not be optimal for other regions or crop types.',
    'Weights do not account for crop-specific physiological differences (e.g., mango vs banana water needs).',
    'Fixed weights assume equal importance across all 57 crops, which is a simplification.',
    'No formal sensitivity analysis has been conducted to quantify recommendation stability.',
  ],
  data_provenance: 'simulated',
}

export async function fetchWeightsSensitivity() {
  try {
    const { data } = await api.get('/transparency/weights-sensitivity')
    return data
  } catch (err) {
    if (err?.status === 401 || err?.status === 403) throw err
    console.warn('Using fallback weights sensitivity:', err.message)
    return FALLBACK_WEIGHTS_SENSITIVITY
  }
}

const FALLBACK_RELATED_WORK = {
  categories: [
    {
      id: 'iot_precision',
      title: 'IoT-based Precision Agriculture',
      description: 'Systems using sensor networks for real-time farm monitoring and irrigation control.',
      differentiators: 'Agri Orchard adds forecasting, ML recommendation, and multi-agent reasoning on top of IoT telemetry.',
      citations: ['[Citation needed: IoT precision agriculture systems]', '[Citation needed: Sensor-based irrigation control]'],
    },
    {
      id: 'crop_rec',
      title: 'Crop Recommendation Systems',
      description: 'ML-based systems recommending crops based on soil, climate, and historical data.',
      differentiators: 'Agri Orchard integrates IoT telemetry, forecasting, rule-based reasoning, and explainable multi-agent ranking.',
      citations: ['[Citation needed: Crop recommendation ML systems]', '[Citation needed: Soil-climate based recommendation engines]'],
    },
    {
      id: 'hybrid_ml_rules',
      title: 'Hybrid Machine-Learning and Rule-Based Systems',
      description: 'Systems blending data-driven ML with expert agronomic rules.',
      differentiators: 'Agri Orchard uses a structured 40/60 ML-to-rule blending with explicit conflict resolution and seasonal modifiers.',
      citations: ['[Citation needed: Hybrid ML-rule agricultural systems]', '[Citation needed: Expert system integration with ML]'],
    },
    {
      id: 'xai_agri',
      title: 'Explainable AI in Agriculture',
      description: 'Approaches providing human-readable explanations for AI-driven agricultural decisions.',
      differentiators: 'Agri Orchard provides per-agent score breakdowns, natural-language explanations, and conflict-resolution transparency.',
      citations: ['[Citation needed: XAI in precision agriculture]', '[Citation needed: Explainable crop recommendation]'],
    },
    {
      id: 'multi_agent',
      title: 'Multi-Agent Agricultural Systems',
      description: 'Systems using multiple coordinated agents for complex agricultural decision-making.',
      differentiators: 'Agri Orchard uses a sequential orchestration pipeline (not autonomous agents) with deterministic context passing.',
      citations: ['[Citation needed: Multi-agent systems in agriculture]', '[Citation needed: Agent-based farm management]'],
    },
    {
      id: 'edge_smart',
      title: 'Edge-Enabled Smart Agriculture',
      description: 'Systems performing local inference on edge devices for offline-resilient operation.',
      differentiators: 'Agri Orchard is cloud-first with planned edge deployment; architecture supports future TFLite/ONNX edge inference.',
      citations: ['[Citation needed: Edge computing in agriculture]', '[Citation needed: Offline-first agricultural apps]'],
    },
    {
      id: 'ts_forecasting',
      title: 'Time-Series Forecasting for Agricultural Monitoring',
      description: 'Forecasting methods (ARIMA, LSTM, Prophet) applied to agricultural sensor data.',
      differentiators: 'Agri Orchard uses fixed-order ARIMA as baseline with planned ARIMAX/LSTM/Transformer upgrades; forecasting feeds into agent pipeline.',
      citations: ['[Citation needed: ARIMA for agricultural forecasting]', '[Citation needed: LSTM/Transformer for crop monitoring]'],
    },
  ],
  comparisonTable: {
    headers: {
      approach: 'Approach',
      iotTelemetry: 'IoT telemetry',
      forecasting: 'Forecasting',
      mlRecommendation: 'ML recommendation',
      ruleBased: 'Rule-based reasoning',
      multiAgent: 'Multi-agent pipeline',
      explainable: 'Explainable score breakdown',
    },
    rows: [
      { name: 'FarmBeats (Microsoft Research)', iot: 'Yes', forecasting: 'No', ml: 'Yes', rules: 'No', agents: 'No', explainable: 'No' },
      { name: 'CropIn / Plantix (Commercial)', iot: 'Partial', forecasting: 'No', ml: 'Yes', rules: 'Partial', agents: 'No', explainable: 'Partial' },
      { name: 'Agri Orchard', iot: 'Yes', forecasting: 'Yes', ml: 'Yes', rules: 'Yes', agents: 'Yes', explainable: 'Yes' },
    ],
  },
  noveltyStatement: 'The novelty of Agri Orchard is primarily at the system-integration level. It combines IoT telemetry, forecasting, supervised learning, agronomic rules, and explainable multi-agent ranking into one decision-support pipeline. The contribution is not the invention of a new ARIMA model or a new classifier.',
  citationNote: 'Citations marked with [Citation needed] are placeholders for verified references to be added.',
}

const FALLBACK_FORECAST_METADATA = {
  arima_config: {
    default_order: [2, 1, 2],
    order_selection: "fixed",
    order_selection_description: "The current implementation uses a fixed ARIMA order as a baseline across sensor streams.",
    stationarity_check: "adf_unused",
    stationarity_description: "ADF test function exists but is not used in the forecasting pipeline; differencing order d=1 is fixed.",
    search_space: { p: [0, 3], d: [0, 2], q: [0, 3] },
    criteria: "aic",
  },
  sensors: [
    { name: "ambient_temp", display_name: "Ambient Temperature", unit: "°C", type: "continuous", description: "Smooth diurnal temperature cycle" },
    { name: "canopy_temp", display_name: "Canopy Temperature", unit: "°C", type: "continuous", description: "Canopy-level temperature with solar loading" },
    { name: "soil_moisture", display_name: "Soil Moisture", unit: "%", type: "step_function", description: "Sharp drops during scheduled drip irrigation pulses" },
    { name: "humidity", display_name: "Relative Humidity", unit: "%", type: "volatile", description: "High volatility from localized weather changes" },
    { name: "light_lux", display_name: "Solar Irradiance", unit: "lux", type: "diurnal", description: "Predictable solar geometry, zero at night" },
    { name: "fruit_brix", display_name: "Fruit Brix", unit: "°Bx", type: "monotonic", description: "Monotonic ripening trend with small noise" },
    { name: "leaf_chlorophyll", display_name: "Leaf Chlorophyll", unit: "SPAD", type: "trend", description: "Vegetative growth baseline with variance" },
    { name: "drip_flow", display_name: "Drip Irrigation Flow", unit: "L/hr", type: "step_function", description: "Step function during valve actuation windows" },
  ],
  forecast_horizon_hours: 168,
  forecast_horizon_days: 7,
  confidence_level: 0.95,
  training_window_days: 30,
  train_test_split: 0.8,
  last_updated: new Date().toISOString(),
  forecast_status: "operational",
  data_provenance: "simulated",
  note: "Forecasting runs on synthetic InfluxDB telemetry (30 days, 3 nodes). All metrics from validation on simulated data.",
  implementation_notes: {
    fixed_order: "ARIMA(2,1,2) is used for all sensors and nodes as a baseline. No per-sensor AIC/BIC optimization is currently performed.",
    confidence_intervals: "95% confidence intervals are generated via statsmodels forecast.conf_int(alpha=0.05).",
    retraining: "Model is retrained on full series (train + test) before generating future forecasts.",
    frequency: "Hourly frequency enforced via asfreq('h', method='ffill').",
  },
  future_improvements: [
    { title: "ARIMAX with External Variables", description: "Incorporate exogenous regressors (weather forecasts, irrigation schedules) to improve accuracy for step-function sensors like soil moisture and drip flow." },
    { title: "Irrigation-Event Features", description: "Add binary indicators for scheduled irrigation events to help the model anticipate step changes in soil moisture." },
    { title: "Prophet", description: "Facebook Prophet handles seasonality, holidays, and trend changes natively; well-suited for diurnal agricultural cycles." },
    { title: "LSTM", description: "Long Short-Term Memory networks can capture non-linear temporal dependencies and multi-sensor interactions." },
    { title: "Transformer-Based Time-Series Models", description: "Attention-based models (e.g., Temporal Fusion Transformer, Informer) for multi-horizon forecasting with covariates." },
    { title: "Separate Models Per Sensor Type", description: "Train specialized models: harmonic regression for diurnal sensors, change-point models for step functions, state-space for volatile sensors." },
  ],
};

export async function fetchForecastMetadata() {
  try {
    const { data } = await api.get('/transparency/forecast-metadata')
    return data
  } catch (err) {
    if (err?.status === 401 || err?.status === 403) throw err
    console.warn('Using fallback forecast metadata:', err.message)
    return FALLBACK_FORECAST_METADATA
  }
}

export async function fetchRelatedWork() {
  return FALLBACK_RELATED_WORK
}
