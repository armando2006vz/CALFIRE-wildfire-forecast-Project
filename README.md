# California Wildfire Risk Forecasting
**[Explore the Interactive Dashboard](https://armando2006vz.github.io/CALFIRE-wildfire-forecast-Project/website/)**

An end-to-end data science project that predicts the probability of recorded wildfire occurrence across California counties one week in advance using historical weather conditions, geographic information, and seasonal patterns.

## Project Overview

Wildfire activity varies considerably across California. I wanted to explore whether historical weather conditions, geographic location, and seasonal patterns could help predict which counties are more likely to experience a wildfire the following week.

The project covers the complete data science workflow:

- Data cleaning and geospatial integration
- Exploratory data analysis and statistical modeling
- Temporal feature engineering
- Machine learning and chronological cross-validation
- Model selection and performance evaluation
- Model explainability and prediction error analysis
- Interactive dashboard development using D3.js

## Interactive Dashboard

I developed an interactive dashboard using D3.js to make the project's results easier to explore and understand.

The dashboard allows users to:

- Explore weekly wildfire probabilities across 46 California counties.
- Compare predicted probabilities with actual wildfire outcomes.
- Examine historical and seasonal wildfire patterns.
- Compare machine learning models against historical baselines.
- Investigate feature importance and geographic and temporal prediction errors.

## Key Results

| Metric | Result |
|---|---:|
| Selected Model | Logistic Regression |
| ROC-AUC | 0.852 |
| Average Precision | 0.522 |
| Historical County Risk Baseline AP | 0.334 |
| Relative Improvement in Average Precision | 56.3% |
| Precision | 43.0% |
| Recall | 53.7% |
| F1-Score | 0.478 |
| Brier Score | 0.088 |

Logistic regression achieved the highest mean cross-validation average precision among the evaluated machine learning models, outperforming Random Forest and XGBoost.

On the held-out chronological test period, the selected model improved average precision by 56.3% relative to the historical county risk baseline.

## Project Scope

| Dataset Characteristic | Value |
|---|---:|
| California Counties Covered | 46 of 58 |
| Historical County-Week Observations | 5,244 |
| Historical Weeks | 114 |
| Machine Learning Observations | 4,692 |
| Training Observations | 3,588 |
| Testing Observations | 1,104 |
| Forecast Horizon | One Week |
| Historical Data Period | October 2023 – December 2025 |

This project is intended as a retrospective forecasting research prototype rather than an operational wildfire warning system.

## Data Sources

This project combines three datasets provided by California government agencies:

| Source | Description |
|---|---|
| [CAL FIRE](https://www.fire.ca.gov/) | Historical wildfire perimeter records, ignition dates, fire causes, and burned acreage. |
| [CIMIS](https://cimis.water.ca.gov/) | Daily temperature, relative humidity, wind speed, and precipitation observations provided by the California Department of Water Resources. |
| [California Geographic Boundaries](https://data.ca.gov/@california-department-of-technology/ca-geographic-boundaries/r/b0007416-a325-4777-9295-368ea6b710e6) | California county boundaries provided by the California Department of Technology. |
| [CAL FIRE – California Fire Perimeters (All)](https://data.ca.gov/@cal-fire/california-fire-perimeters-all) | Historical wildfire perimeter records, ignition dates, fire causes, and burned acreage. Licensed under Creative Commons Attribution. Data was processed and aggregated into weekly county-level statistics. |

For additional information, refer to the [CAL FIRE Conditions of Use](https://www.fire.ca.gov/conditions-of-use).

### Data Attribution and Disclaimer

All original data is attributed to its respective provider. Raw datasets and API credentials are excluded from this repository.

This project was independently developed for educational and research purposes and is not affiliated with or endorsed by CAL FIRE, the California Department of Water Resources, or the California Department of Technology.

The forecasting model is a research prototype and is not intended for operational wildfire forecasting or emergency response decisions.

## Data Preparation

The original datasets were cleaned, transformed, and integrated into a weekly county-level dataset.

Key preprocessing steps included:

- Handling missing values, duplicate records, and weather quality control flags.
- Mapping weather stations to their corresponding counties.
- Repairing invalid geometries and performing spatial intersections using GeoPandas.
- Calculating burned acreage within county boundaries.
- Aggregating daily weather observations and wildfire records into weekly county-level observations.
- Constructing a complete county-week panel to distinguish weeks with recorded wildfires from weeks without recorded activity.
- Excluding counties with insufficient weather coverage.

The resulting dataset contains 5,244 county-week observations across 46 California counties.

## Exploratory Data Analysis

Exploratory analysis identified several important patterns:

- **Class imbalance:** Only approximately 11.4% of historical county-week observations contained a recorded wildfire.
- **Seasonality:** Wildfire occurrence was highest during June and July and lowest during the winter and early spring.
- **Geographic variation:** Kern, San Diego, San Luis Obispo, and Riverside exhibited relatively high historical wildfire occurrence rates.
- **Weather relationships:** Higher temperatures and lower humidity and precipitation were associated with increased wildfire activity.

### Geographic Distribution

![Historical Wildfire Occurrence by County](figures/wildfire-occurrence-map.png)

### Weekly Wildfire Activity

![Weekly Wildfire Activity](figures/weekly-activity.png)

## Statistical Analysis

Poisson regression and logistic regression were used to investigate relationships between weather conditions and wildfire activity while accounting for geographic and seasonal differences.

The adjusted Poisson regression model produced the following results:

| Weather Variable | Incidence Rate Ratio | P-value |
|---|---:|---:|
| Average Temperature | 1.033 | 0.0031 |
| Average Relative Humidity | 0.973 | 0.000059 |
| Average Wind Speed | 0.987 | 0.7822 |
| Total Precipitation | 0.609 | 0.0096 |

After accounting for county and seasonal differences, temperature, humidity, and precipitation remained statistically significant predictors of wildfire counts.

Accounting for county and seasonality reduced the Pearson dispersion statistic from 2.04 to 1.23, suggesting that geographic and seasonal differences help explain variability in wildfire counts beyond weather conditions alone.

These findings informed the forecasting analysis and provided additional insight into wildfire activity. The estimated relationships represent statistical associations rather than causal effects.

## Machine Learning Methodology

### Forecasting Target

The prediction target is a binary variable indicating whether a county experiences at least one recorded wildfire during the following week.

Predictions are generated using information assumed to be available at the end of the current observation week.

### Feature Engineering

A total of 31 candidate features were developed across five feature groups:

| Feature Group | Description |
|---|---|
| Geography | County-level categorical information |
| Seasonality | Cyclical month encoding using sine and cosine transformations |
| Current Weather | Weekly temperature, humidity, wind speed, and precipitation |
| Weather History | Lagged observations, rolling averages, cumulative precipitation, and weekly changes |
| Wildfire History | Previous wildfire activity, rolling fire counts, and occurrence frequencies |

Five feature configurations were evaluated to determine whether additional historical information improved predictive performance.

### Temporal Validation

To preserve the chronological structure of the forecasting problem, the dataset was divided into training and testing periods based on the target week.

| Dataset | Target Period | Observations |
|---|---|---:|
| Training | January 2024 – June 2025 | 3,588 |
| Testing | July 2025 – December 2025 | 1,104 |

An expanding-window cross-validation strategy with three validation folds was implemented to evaluate models on future observations without randomly mixing past and future data.

Missing value imputation, numerical scaling, and categorical encoding were incorporated into machine learning pipelines fitted within each training fold.

### Baseline Models

Three baseline forecasting methods were established:

- **Historical Prevalence:** Predicts the overall historical wildfire occurrence rate.
- **Persistence:** Uses current-week wildfire occurrence to predict next-week occurrence.
- **Historical County Risk:** Predicts each county's historical wildfire occurrence rate.

### Machine Learning Models

Three classification algorithms were evaluated:

- Logistic Regression
- Random Forest
- XGBoost

Hyperparameter tuning and feature configuration selection were performed using chronological cross-validation, with average precision as the primary selection metric.

Classification thresholds were optimized using validation predictions rather than test observations.

## Model Performance

### Chronological Test Results

| Model | Average Precision | ROC-AUC | Brier Score |
|---|---:|---:|---:|
| Historical Prevalence | 0.135 | 0.500 | 0.117 |
| Persistence | 0.245 | 0.662 | 0.168 |
| Historical County Risk | 0.334 | 0.763 | 0.103 |
| **Logistic Regression** | **0.522** | **0.852** | **0.088** |
| Random Forest | 0.492 | 0.841 | 0.189 |
| XGBoost | 0.507 | 0.847 | 0.113 |

Logistic regression achieved the strongest cross-validation average precision and was selected as the final forecasting model. It also achieved the highest average precision and ROC-AUC and the lowest Brier score on the chronological test dataset.

### Final Model

The selected logistic regression model uses eight input features:

- County
- Month sine transformation
- Month cosine transformation
- Average temperature
- Average relative humidity
- Average wind speed
- Average daily maximum wind speed
- Total weekly precipitation

Despite evaluating more complex algorithms and historical feature configurations, the simpler model achieved the strongest validation performance.

### Classification Performance

Using a validation-optimized probability threshold of 0.26, the final model produced the following test results:

| Metric | Result |
|---|---:|
| Precision | 43.0% |
| Recall | 53.7% |
| F1-Score | 0.478 |
| True Positives | 80 |
| True Negatives | 849 |
| False Positives | 106 |
| False Negatives | 69 |

Only 13.5% of all test observations contained a recorded wildfire. Among the county-weeks classified as positive by the model, 43.0% contained a recorded wildfire, approximately 3.2 times the underlying occurrence rate.

The model correctly identified 80 of 149 positive county-weeks but missed the remaining 69. While these results demonstrate predictive value, they also highlight the limitations of using the model as a standalone warning system.

## Model Explainability

Several explainability techniques were applied to investigate the behavior of the selected logistic regression model:

- Standardized coefficient analysis
- Original-scale odds ratio interpretation
- Weather feature correlation analysis
- Controlled geographic and seasonal risk comparisons
- Individual and grouped permutation importance
- Individual prediction decomposition

### Grouped Feature Importance

Permutation importance was calculated using the decrease in test average precision after shuffling selected feature groups across 50 repetitions.

| Feature Group | Mean Decrease in Average Precision |
|---|---:|
| Geography | 0.306 |
| Seasonality | 0.135 |
| All Weather Features | 0.075 |
| Temperature and Humidity | 0.053 |
| Precipitation | 0.013 |
| Wind Conditions | 0.001 |

Geography was the strongest contributor to predictive performance, followed by seasonality. Weather conditions contributed additional predictive information, although geographic and seasonal features remained the dominant predictors.

Average and maximum wind speed exhibited a strong correlation of approximately 0.90, highlighting the importance of considering relationships between predictors when interpreting individual coefficients.

Permutation importance measures predictive dependence rather than causal effects. The feature groups overlap, and their importance values should not be interpreted as additive contributions.

### Individual Prediction Analysis

Selected true positive, true negative, false positive, and false negative predictions were decomposed into their individual logistic regression contributions.

This analysis illustrated how geographic, seasonal, and weather-related information combines to produce predicted wildfire probabilities.

## Prediction Error Analysis

Prediction errors were examined across individual counties, historical wildfire risk groups, and months to identify systematic limitations in the forecasting model.

### Geographic Error Patterns

Counties were divided into three groups based on their historical wildfire occurrence rates calculated exclusively from training data.

| Historical Risk Group | Counties | False Negative Rate | False Positive Rate |
|---|---:|---:|---:|
| Low | 16 | 100.0% | 0.0% |
| Medium | 16 | 65.1% | 9.1% |
| High | 14 | 29.3% | 30.7% |

The model was more effective at identifying wildfire occurrences in historically high-risk counties but struggled to detect unusual wildfire activity in historically low-risk regions.

All 14 positive test observations in the low-risk group were missed. Although this group contained relatively few positive observations, the result highlights an important limitation of relying heavily on historical geographic patterns.

### Temporal Error Patterns

Prediction performance also varied throughout the test period.

Approximately 80.2% of all false positives occurred during July and August, while recall generally declined later in the wildfire season.

These findings suggest that the model captures broad geographic and seasonal wildfire patterns more effectively than unusual or unexpected wildfire occurrences.

The interactive dashboard allows users to investigate these geographic and temporal error patterns in greater detail.

## Project Limitations

Although the selected model improved predictive performance over historical baselines, several limitations should be considered:

- **Limited historical coverage:** The dataset contains approximately two years of observations, limiting the ability to evaluate long-term wildfire patterns.
- **Geographic coverage:** Only 46 of California's 58 counties are included due to weather data availability and completeness.
- **Weather station representativeness:** County-level weather measurements may not capture localized environmental conditions.
- **Wildfire reporting:** Historical perimeter records may not capture every wildfire occurrence, and individual records were not independently verified as unique incidents. Reporting delays may also affect real-time forecasting.
- **Missing environmental predictors:** Vegetation, fuel moisture, drought severity, topography, and human activity were not explicitly incorporated.
- **Geographic dependence:** The model struggles to identify unexpected wildfire activity in historically low-risk counties.
- **Evaluation scope:** Exploratory analysis included the full historical dataset, so the chronological test period does not represent completely independent external validation.
- **Retrospective evaluation:** Performance was evaluated using historical observations rather than real-time forecasts.

This project is intended for research and educational purposes and should not be used for operational wildfire warnings or emergency decisions.

## Future Improvements

Potential extensions of this project include:

- Expanding the historical dataset to cover additional wildfire seasons.
- Incorporating vegetation, drought, fuel moisture, and topographic information.
- Improving geographic coverage through additional weather data sources.
- Evaluating performance on unseen geographic regions and future wildfire seasons.
- Investigating alternative approaches to detecting unusual wildfire activity.
- Developing an automated data ingestion and forecasting pipeline.

## Repository Structure

```text
CALFIRE-wildfire-forecast-Project/
│
├── 01_WildfireData.ipynb
├── 02_WildfireEDA.ipynb
├── 03_wildfiremodel.ipynb
├── 04_WildfireExplanation.ipynb
│
├── Data/
│   └── 01-processed/
│       ├── model_data.csv
│       ├── final_predictions.csv
│       └── dashboard/
│
├── Models/
│   ├── wildfire_forecasting_model.joblib
│   └── model_metadata.json
│
├── figures/
│
├── website/
│   ├── index.html
│   ├── style.css
│   └── main.js
│
├── requirements.txt
├── .gitignore
└── README.md
```

### Notebook Workflow

| Notebook | Purpose |
|---|---|
| `01_WildfireData.ipynb` | Data cleaning, quality control, geospatial integration, and weekly dataset construction |
| `02_WildfireEDA.ipynb` | Exploratory visualization, statistical modeling, and regression diagnostics |
| `03_wildfiremodel.ipynb` | Feature engineering, temporal validation, model tuning, evaluation, and model export |
| `04_WildfireExplanation.ipynb` | Model interpretation, permutation importance, error analysis, and dashboard data preparation |

## Installation and Usage

### Environment

The project was developed using Python 3.12.13.

Create and activate a virtual environment:

```bash
python -m venv .venv
source .venv/bin/activate
```

Install the required Python dependencies:

```bash
python -m pip install -r requirements.txt
```

Open the notebooks using VS Code with Jupyter support or another compatible notebook environment.

### Running the Analysis

The notebooks are organized sequentially, beginning with data preparation and ending with model explainability and dashboard data generation.

Raw datasets are excluded from the repository. Reproducing the complete data preparation and geographic analysis workflow requires obtaining the original datasets and placing them in the expected `Data/00-rawdata/` directory.

Processed datasets and the trained forecasting model are included to support exploration of the completed analysis without repeating the entire data preparation workflow.

### Running the Interactive Dashboard

From the project root, start a local HTTP server:

```bash
python -m http.server 8000
```

Open the following address in a web browser:

```text
http://localhost:8000/website/
```

The dashboard uses precomputed predictions and analysis results, so model retraining is not required.

## Technologies

| Category | Technologies |
|---|---|
| Programming | Python, JavaScript |
| Data Processing | Pandas, NumPy |
| Geospatial Analysis | GeoPandas, Shapely, PyProj |
| Statistical Modeling | SciPy, Statsmodels |
| Machine Learning | Scikit-learn, XGBoost |
| Data Visualization | Matplotlib, Plotly, D3.js |
| Web Development | HTML, CSS, JavaScript |
| Development Tools | Jupyter Notebook, VS Code, Git, GitHub |