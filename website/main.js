/* ==============================
   Dashboard Configuration
   ============================== */

const DATA_PATH = "../Data/01-processed/dashboard/";

const CONFIG = {
    expectedCounties: 46,
    expectedGeographicCounties: 58,
    expectedWeeks: 24,
    expectedPredictions: 1104,
    threshold: 0.26
};

/* ==============================
   Load Dashboard Data
   ============================== */

async function loadDashboardData() {

    const [
        predictions,
        counties,
        weeklyTrends,
        seasonalTrends,
        historicalCountyWeeks,
        modelPerformance,
        classificationPerformance,
        permutationImportance,
        groupedImportance,
        countyErrors,
        historicalCountyRisk,
        countyRiskErrors,
        riskGroupSummary,
        monthlyErrors
    ] = await Promise.all([

        d3.csv(DATA_PATH + "predictions.csv", d3.autoType),

        d3.json(DATA_PATH + "california_counties.geojson"),

        d3.csv(DATA_PATH + "weekly_trends.csv", d3.autoType),

        d3.csv(DATA_PATH + "seasonal_trends.csv", d3.autoType),

        d3.csv(DATA_PATH + "historical_county_weeks.csv", d3.autoType),

        d3.csv(DATA_PATH + "model_performance.csv", d3.autoType),

        d3.csv(DATA_PATH + "classification_performance.csv", d3.autoType),

        d3.csv(DATA_PATH + "permutation_importance.csv", d3.autoType),

        d3.csv(DATA_PATH + "grouped_importance.csv", d3.autoType),

        d3.csv(DATA_PATH + "county_errors.csv", d3.autoType),

        d3.csv(DATA_PATH + "historical_county_risk.csv", d3.autoType),

        d3.csv(DATA_PATH + "county_risk_errors.csv", d3.autoType),

        d3.csv(DATA_PATH + "risk_group_summary.csv", d3.autoType),

        d3.csv(DATA_PATH + "monthly_errors.csv", d3.autoType)

    ]);

    return {
        predictions,
        counties,
        weeklyTrends,
        seasonalTrends,
        historicalCountyWeeks,
        modelPerformance,
        classificationPerformance,
        permutationImportance,
        groupedImportance,
        countyErrors,
        historicalCountyRisk,
        countyRiskErrors,
        riskGroupSummary,
        monthlyErrors
    };
}

/* ==============================
   Dashboard Data Validation
   ============================== */

function validateDashboardData(data) {

    const counties = new Set(
        data.predictions.map(d => d.County)
    );

    const weeks = new Set(
        data.predictions.map(d => +new Date(d.target_week))
    );

    const checks = {
        "Prediction records":
            data.predictions.length === CONFIG.expectedPredictions,

        "Modeled counties":
            counties.size === CONFIG.expectedCounties,

        "Geographic counties":
            data.counties.features.length === CONFIG.expectedGeographicCounties,

        "Forecast weeks":
            weeks.size === CONFIG.expectedWeeks,

        "Valid probabilities":
            data.predictions.every(d =>
                Number.isFinite(d.probability) &&
                d.probability >= 0 &&
                d.probability <= 1
            ),

        "Valid classification":
            data.predictions.every(d =>
                d.predicted === Number(d.probability >= d.threshold)
            ),

        "Unique county-week predictions":
            new Set(
                data.predictions.map(d =>
                    `${d.County}-${+new Date(d.target_week)}`
                )
            ).size === data.predictions.length
    };

    console.table(checks);

    if (!Object.values(checks).every(Boolean)) {
        throw new Error("Dashboard data validation failed.");
    }

    console.log("Dashboard data validation passed.");
}

/* ==============================
   Organize Dashboard Data
   ============================== */

function organizeDashboardData(data) {

    const forecastWeeks = Array.from(
        new Set(
            data.predictions.map(d => +new Date(d.target_week))
        )
    )
    .sort((a, b) => a - b)
    .map(d => new Date(d));

    const predictionsByWeek = d3.group(
        data.predictions,
        d => +new Date(d.target_week)
    );

    const predictionsByCounty = d3.group(
        data.predictions,
        d => d.County
    );

    const predictionLookup = d3.index(
        data.predictions,
        d => +new Date(d.target_week),
        d => d.County
    );

    return {
        forecastWeeks,
        predictionsByWeek,
        predictionsByCounty,
        predictionLookup
    };
}

/* ==============================
   Dashboard Initialization
   ============================== */

async function initializeDashboard() {

    try {

        const data = await loadDashboardData();

        validateDashboardData(data);

const organized = organizeDashboardData(data);

createForecastMap(data, organized);
createWeeklyTrends(data, organized);
createSeasonalTrends(data);
createModelComparison(data);
createConfusionMatrix(data);
createGroupedImportance(data);
createRiskGroupChart(data);
createMonthlyErrorsChart(data);
console.log(
    "Forecast weeks:",
    organized.forecastWeeks.length
);

console.log(
    "County groups:",
    organized.predictionsByCounty.size
);

console.log(
    "First forecast week:",
    organized.forecastWeeks[0].toISOString().slice(0, 10)
);

console.log(
    "Last forecast week:",
    organized.forecastWeeks.at(-1).toISOString().slice(0, 10)
);

console.log(
    "Sample prediction lookup:",
    organized.predictionLookup
        .get(+organized.forecastWeeks[0])
        .get("San Diego")
);

        console.log("Dashboard data loaded successfully.");

        console.table(
            Object.entries(data).map(([name, dataset]) => ({
                Dataset: name,
                Records: Array.isArray(dataset)
                    ? dataset.length
                    : dataset.features.length
            }))
        );

        console.log("Sample prediction:", data.predictions[0]);

        console.log("Sample county:", data.counties.features[0]);

        console.log(
            "Grouped importance:",
            data.groupedImportance
        );

    } catch (error) {

        console.error("Failed to load dashboard data:", error);

        document.getElementById("selected-week").textContent =
            "Unable to load forecast data.";

    }
}

/* ==============================
   California Forecast Map
   ============================== */

function createForecastMap(data, organized) {
    const width = 700;
    const height = 650;
    const padding = 20;

    const colorScale = d3.scaleSequential()
    .domain([0, 1])
    .interpolator(d3.interpolateYlOrRd);

const noDataColor = "#e1e4e1";

const tooltip = d3.select("body")
    .append("div")
    .attr("class", "map-tooltip")
    .style("opacity", 0);

let currentWeek = organized.forecastWeeks[0];

let selectedCounty = null;

const historicalRiskLookup = d3.index(
    data.historicalCountyRisk,
    d => d.County
);

    const svg = d3.select("#forecast-map")
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("width", "100%")
        .attr("role", "img")
        .attr("aria-label", "Map of California counties");

    const projection = d3.geoIdentity()
    .reflectY(true)
    .fitExtent(
        [
            [padding, padding],
            [width - padding, height - padding]
        ],
        data.counties
    );

    const path = d3.geoPath()
        .projection(projection);
    
        const countyPaths = svg.append("g")
    .attr("class", "county-layer")
    .selectAll("path")
    .data(data.counties.features)
    .join("path")
    .attr("class", "county")
    .attr("d", path)
    .attr("fill", d =>
        d.properties.model_covered
            ? "#a7bca9"
            : "#e1e4e1"
    )
    .attr("stroke", "#ffffff")
    .attr("stroke-width", 0.8);

console.log("Counties rendered:", countyPaths.size());

function updateMap(selectedWeek) {

currentWeek = selectedWeek;

tooltip.style("opacity", 0);

    const weekPredictions = organized.predictionLookup.get(
        +selectedWeek
    );

    countyPaths.attr("fill", d => {

        const countyName = d.properties.County;

        const prediction = weekPredictions?.get(countyName);

        return prediction
            ? colorScale(prediction.probability)
            : noDataColor;

    });

    d3.select("#selected-week")
        .text(
            d3.utcFormat("%B %d, %Y")(selectedWeek)
        );

    updateCountyDetails();
}

/* ==============================
   County Details Panel
   ============================== */

function updateCountyDetails() {

    if (!selectedCounty) return;

    const prediction = organized.predictionLookup
        .get(+currentWeek)
        ?.get(selectedCounty);

    const historicalRisk =
        historicalRiskLookup.get(selectedCounty);

    d3.select("#county-name")
        .text(`${selectedCounty} County`);

    const details = d3.select("#county-details");

    if (!prediction) {

        details.html(`
            <div class="coverage-notice">
                No model coverage
            </div>

            <p>
                This county was not included in the
                final predictive modeling dataset.
            </p>
        `);

        return;
    }

    const outcomeClass = prediction.Outcome
        .toLowerCase()
        .replaceAll(" ", "-");

    details.html(`

        <div class="county-probability">
            <span class="detail-label">
                Predicted Wildfire Probability
            </span>

            <div class="probability-value">
                ${d3.format(".1%")(prediction.probability)}
            </div>

            <div class="probability-track">
                <div class="probability-fill"
                    style="
                        width: ${prediction.probability * 100}%;
                        background: ${colorScale(prediction.probability)};
                    ">
                </div>
            </div>
        </div>

        <div class="detail-row">
            <span>Target Week</span>
            <strong>
                ${d3.utcFormat("%b %d, %Y")(currentWeek)}
            </strong>
        </div>

        <div class="detail-row">
            <span>Actual Outcome</span>
            <strong>
                ${prediction.actual === 1
                    ? "Wildfire recorded"
                    : "No wildfire recorded"}
            </strong>
        </div>

        <div class="detail-row">
            <span>Model Classification</span>
            <strong>
                ${prediction.predicted === 1
                    ? "Positive"
                    : "Negative"}
            </strong>
        </div>

        <div class="detail-row">
            <span>Decision Threshold</span>
            <strong>
                ${d3.format(".0%")(prediction.threshold)}
            </strong>
        </div>

        <div class="detail-row">
            <span>Historical Occurrence Rate (Training)</span>
            <strong>
                ${historicalRisk
                    ? d3.format(".1%")(
                        historicalRisk["Historical Risk"]
                    )
                    : "Unavailable"}
            </strong>
        </div>

        <div class="outcome-label ${outcomeClass}">
            ${prediction.Outcome}
        </div>

        <div class="county-history">
    <h4>Weekly Probability History</h4>

    <p>
        Predicted probabilities across the
        24-week test period.
    </p>

    <div id="county-history-chart"></div>

    <div class="history-legend">
        <span>
            <i class="history-line"></i>
            Predicted probability
        </span>

        <span>
            <i class="history-threshold"></i>
            Classification threshold
        </span>

        <span>
            <i class="history-event"></i>
            Wildfire recorded
        </span>
    </div>
</div>

    `);

    renderCountyHistory();
}

/* ==============================
   County Probability History
   ============================== */

function renderCountyHistory() {

    const container = d3.select("#county-history-chart");

    container.selectAll("*").remove();

    const countyData = (
        organized.predictionsByCounty.get(selectedCounty) || []
    )
    .slice()
    .sort((a, b) =>
        +new Date(a.target_week) - +new Date(b.target_week)
    );

    if (!countyData.length) return;

    const width = 360;
    const height = 240;

    const margin = {
        top: 20,
        right: 16,
        bottom: 35,
        left: 42
    };

    const chart = container.append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("width", "100%")
        .attr("role", "img")
        .attr("aria-label",
            `Weekly wildfire probabilities for ${selectedCounty} County`
        );

    const x = d3.scaleUtc()
        .domain(d3.extent(
            countyData,
            d => new Date(d.target_week)
        ))
        .range([margin.left, width - margin.right]);

    const y = d3.scaleLinear()
        .domain([0, 1])
        .range([height - margin.bottom, margin.top]);

    // Horizontal gridlines

    chart.append("g")
        .attr("class", "history-grid")
        .attr("transform", `translate(${margin.left}, 0)`)
        .call(
            d3.axisLeft(y)
                .tickValues([0, 0.25, 0.5, 0.75, 1])
                .tickSize(
                    -(width - margin.left - margin.right)
                )
                .tickFormat("")
        )
        .call(g => g.select(".domain").remove());

    // X-axis

    chart.append("g")
        .attr("class", "history-axis")
        .attr("transform",
            `translate(0, ${height - margin.bottom})`
        )
        .call(
            d3.axisBottom(x)
                .ticks(5)
                .tickFormat(d3.utcFormat("%b"))
                .tickSizeOuter(0)
        );

    // Y-axis

    chart.append("g")
        .attr("class", "history-axis")
        .attr("transform", `translate(${margin.left}, 0)`)
        .call(
            d3.axisLeft(y)
                .tickValues([0, 0.25, 0.5, 0.75, 1])
                .tickFormat(d3.format(".0%"))
                .tickSizeOuter(0)
        );

    // Probability area

    const area = d3.area()
        .x(d => x(new Date(d.target_week)))
        .y0(y(0))
        .y1(d => y(d.probability));

    chart.append("path")
        .datum(countyData)
        .attr("d", area)
        .attr("fill", "#c66a32")
        .attr("opacity", 0.08);

    // Classification threshold

    chart.append("line")
        .attr("x1", margin.left)
        .attr("x2", width - margin.right)
        .attr("y1", y(CONFIG.threshold))
        .attr("y2", y(CONFIG.threshold))
        .attr("stroke", "#84978a")
        .attr("stroke-width", 1.5)
        .attr("stroke-dasharray", "5,4");

    // Probability line

    const line = d3.line()
        .x(d => x(new Date(d.target_week)))
        .y(d => y(d.probability));

    chart.append("path")
        .datum(countyData)
        .attr("d", line)
        .attr("fill", "none")
        .attr("stroke", "#c66a32")
        .attr("stroke-width", 2.5)
        .attr("stroke-linejoin", "round");

    // Weeks with recorded wildfires

    chart.selectAll(".history-fire-point")
        .data(countyData.filter(d => d.actual === 1))
        .join("circle")
        .attr("class", "history-fire-point")
        .attr("cx", d => x(new Date(d.target_week)))
        .attr("cy", d => y(d.probability))
        .attr("r", 4)
        .attr("fill", "#346044")
        .attr("stroke", "#ffffff")
        .attr("stroke-width", 1);

    // Highlight the selected forecast week

    const selectedPrediction = countyData.find(
        d => +new Date(d.target_week) === +currentWeek
    );

    if (selectedPrediction) {

        chart.append("line")
            .attr("x1", x(currentWeek))
            .attr("x2", x(currentWeek))
            .attr("y1", margin.top)
            .attr("y2", height - margin.bottom)
            .attr("stroke", "#24332b")
            .attr("stroke-dasharray", "3,3")
            .attr("opacity", 0.6);

        chart.append("circle")
            .attr("cx", x(currentWeek))
            .attr("cy", y(selectedPrediction.probability))
            .attr("r", 6)
            .attr("fill", "#ffffff")
            .attr("stroke", "#c66a32")
            .attr("stroke-width", 2.5);

    }
}

const initialWeek = organized.forecastWeeks[0];

updateMap(initialWeek);

const legendWidth = 320;
const legendHeight = 65;

const legendSvg = d3.select("#map-legend")
    .append("svg")
    .attr("viewBox", `0 0 ${legendWidth} ${legendHeight}`)
    .attr("width", "100%")
    .attr("role", "img")
    .attr("aria-label", "Wildfire probability color legend");

const gradient = legendSvg.append("defs")
    .append("linearGradient")
    .attr("id", "probability-gradient");

gradient.selectAll("stop")
    .data(d3.range(0, 1.01, 0.01))
    .join("stop")
    .attr("offset", d => `${d * 100}%`)
    .attr("stop-color", d => colorScale(d));

legendSvg.append("rect")
    .attr("x", 15)
    .attr("y", 5)
    .attr("width", 290)
    .attr("height", 14)
    .attr("rx", 3)
    .attr("fill", "url(#probability-gradient)");

const legendScale = d3.scaleLinear()
    .domain([0, 1])
    .range([15, 305]);

legendSvg.append("g")
    .attr("transform", "translate(0, 19)")
    .call(
        d3.axisBottom(legendScale)
            .tickValues([0, 0.25, 0.5, 0.75, 1])
            .tickFormat(d3.format(".0%"))
            .tickSize(5)
    )
    .call(g => g.select(".domain").remove());

legendSvg.append("rect")
    .attr("x", 15)
    .attr("y", 46)
    .attr("width", 12)
    .attr("height", 12)
    .attr("fill", noDataColor)
    .attr("stroke", "#b5bcb5");

legendSvg.append("text")
    .attr("x", 34)
    .attr("y", 56)
    .attr("font-size", 11)
    .attr("fill", "#65746b")
    .text("No model coverage");

/* ==============================
   County Hover Interactions
   ============================== */

countyPaths
.on("pointerenter", function(event, d) {
        const countyName = d.properties.County;

        const prediction = organized.predictionLookup
            .get(+currentWeek)
            ?.get(countyName);

        d3.select(this)
    .classed("hovered-county", true)
    .raise();

        if (prediction) {

            tooltip.html(`
                <strong>${countyName} County</strong>

                <div class="tooltip-probability">
                    ${d3.format(".1%")(prediction.probability)}
                </div>

                <div>Predicted wildfire probability</div>

                <hr>

                <div>
                    Actual outcome:
                    ${prediction.actual === 1
                        ? "Wildfire recorded"
                        : "No wildfire recorded"}
                </div>
            `);

        } else {

            tooltip.html(`
                <strong>${countyName} County</strong>
                <div>No model coverage</div>
            `);

        }

        tooltip
            .style("left", `${event.pageX + 15}px`)
            .style("top", `${event.pageY + 15}px`)
            .style("opacity", 1);

    })

.on("pointermove", function(event) {        tooltip
            .style("left", `${event.pageX + 15}px`)
            .style("top", `${event.pageY + 15}px`);

    })

.on("pointerleave pointerup pointercancel", function() {
        d3.select(this)
    .classed("hovered-county", false);

        tooltip.style("opacity", 0);

    });

    /* ==============================
   County Selection
   ============================== */

const countySelect = d3.select("#county-select");

const countyNames = data.counties.features
    .map(d => d.properties.County)
    .sort(d3.ascending);

countySelect.selectAll(".county-option")
    .data(countyNames)
    .join("option")
    .attr("class", "county-option")
    .attr("value", d => d)
    .text(d => `${d} County`);

function selectCounty(countyName) {

    selectedCounty = countyName;

    countyPaths.classed(
        "selected-county",
        d => d.properties.County === selectedCounty
    );

    countyPaths
        .filter(d => d.properties.County === selectedCounty)
        .raise();

    countySelect.property("value", selectedCounty);

    tooltip.style("opacity", 0);

    updateCountyDetails();
}

countyPaths.on("click", function(event, d) {
    selectCounty(d.properties.County);
});

countySelect
    .property("disabled", false)
    .on("change", function() {
        if (this.value) {
            selectCounty(this.value);
        } else {
            this.value = selectedCounty || "";
        }
    });

    /* ==============================
   Forecast Week Slider
   ============================== */

const weekSlider = d3.select("#week-slider");

weekSlider
    .attr("min", 0)
    .attr("max", organized.forecastWeeks.length - 1)
    .attr("step", 1)
    .property("value", 0)
    .property("disabled", false)
    .on("input", function() {

        const weekIndex = Number(this.value);

        const selectedWeek =
            organized.forecastWeeks[weekIndex];

        updateMap(selectedWeek);

    });

}

/* ==============================
   Historical Weekly Trends
   ============================== */

function createWeeklyTrends(data, organized) {

    const weeklyData = data.weeklyTrends
        .slice()
        .sort((a, b) =>
            +new Date(a.week) - +new Date(b.week)
        );

    const width = 560;
    const height = 320;

    const margin = {
        top: 30,
        right: 20,
        bottom: 45,
        left: 45
    };

    const chart = d3.select("#weekly-trends-chart")
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("width", "100%")
        .attr("role", "img")
        .attr("aria-label",
            "Weekly number of counties with recorded wildfires"
        );

    const x = d3.scaleUtc()
        .domain(d3.extent(
            weeklyData,
            d => new Date(d.week)
        ))
        .range([margin.left, width - margin.right]);

    const y = d3.scaleLinear()
        .domain([0, CONFIG.expectedCounties])
        .range([height - margin.bottom, margin.top]);

    // Highlight the chronological test period

    const testStart = organized.forecastWeeks[0];

    chart.append("rect")
        .attr("x", x(testStart))
        .attr("y", margin.top)
        .attr("width", width - margin.right - x(testStart))
        .attr("height", height - margin.bottom - margin.top)
        .attr("fill", "#a7bca9")
        .attr("opacity", 0.15);

    chart.append("text")
        .attr("x", x(testStart) + 8)
        .attr("y", margin.top + 15)
        .attr("font-size", 11)
        .attr("fill", "#65746b")
        .text("Test period");

    // Horizontal gridlines

    chart.append("g")
        .attr("class", "dashboard-grid")
        .attr("transform", `translate(${margin.left}, 0)`)
        .call(
            d3.axisLeft(y)
                .tickValues([0, 10, 20, 30, 40, 46])
                .tickSize(
                    -(width - margin.left - margin.right)
                )
                .tickFormat("")
        )
        .call(g => g.select(".domain").remove());

    // X-axis

    chart.append("g")
        .attr("class", "dashboard-axis")
        .attr("transform",
            `translate(0, ${height - margin.bottom})`
        )
        .call(
            d3.axisBottom(x)
                .ticks(5)
                .tickFormat(d3.utcFormat("%b %Y"))
                .tickSizeOuter(0)
        );

    // Y-axis

    chart.append("g")
        .attr("class", "dashboard-axis")
        .attr("transform", `translate(${margin.left}, 0)`)
        .call(
            d3.axisLeft(y)
                .tickValues([0, 10, 20, 30, 40, 46])
                .tickSizeOuter(0)
        );

    // Y-axis label

    chart.append("text")
        .attr("x", margin.left)
        .attr("y", 15)
        .attr("font-size", 12)
        .attr("fill", "#65746b")
        .text("Counties with recorded wildfires");

    // Area beneath the line

    const area = d3.area()
        .x(d => x(new Date(d.week)))
        .y0(y(0))
        .y1(d => y(d.counties_with_fire));

    chart.append("path")
        .datum(weeklyData)
        .attr("d", area)
        .attr("fill", "#c66a32")
        .attr("opacity", 0.12);

    // Weekly occurrence line

    const line = d3.line()
        .x(d => x(new Date(d.week)))
        .y(d => y(d.counties_with_fire));

    chart.append("path")
        .datum(weeklyData)
        .attr("d", line)
        .attr("fill", "none")
        .attr("stroke", "#c66a32")
        .attr("stroke-width", 2)
        .attr("stroke-linejoin", "round");

    // Beginning of test period

    chart.append("line")
        .attr("x1", x(testStart))
        .attr("x2", x(testStart))
        .attr("y1", margin.top)
        .attr("y2", height - margin.bottom)
        .attr("stroke", "#84978a")
        .attr("stroke-dasharray", "5,4");

        // Interactive weekly hover

const tooltip = d3.select("body")
    .append("div")
    .attr("class", "map-tooltip")
    .style("opacity", 0);

const bisectWeek = d3.bisector(
    d => +new Date(d.week)
).center;

// Vertical hover guide

const hoverLine = chart.append("line")
    .attr("y1", margin.top)
    .attr("y2", height - margin.bottom)
    .attr("stroke", "#65746b")
    .attr("stroke-dasharray", "3,3")
    .style("opacity", 0);

// Highlighted observation

const hoverPoint = chart.append("circle")
    .attr("r", 5)
    .attr("fill", "#c66a32")
    .attr("stroke", "#ffffff")
    .attr("stroke-width", 2)
    .style("opacity", 0);

// Invisible interaction area

chart.append("rect")
    .attr("x", margin.left)
    .attr("y", margin.top)
    .attr("width", width - margin.left - margin.right)
    .attr("height", height - margin.top - margin.bottom)
    .attr("fill", "transparent")
    .style("cursor", "crosshair")

.on("pointermove pointerdown", function(event) {
        const [mouseX] = d3.pointer(
            event,
            chart.node()
        );

        const hoveredDate = x.invert(mouseX);

        const index = bisectWeek(
            weeklyData,
            +hoveredDate
        );

        const observation = weeklyData[index];

        const pointX = x(new Date(observation.week));

        const pointY = y(observation.counties_with_fire);

        hoverLine
            .attr("x1", pointX)
            .attr("x2", pointX)
            .style("opacity", 1);

        hoverPoint
            .attr("cx", pointX)
            .attr("cy", pointY)
            .style("opacity", 1);

        tooltip.html(`
            <strong>
                Week of ${d3.utcFormat("%B %d, %Y")(
                    new Date(observation.week)
                )}
            </strong>

            <div class="tooltip-probability">
                ${observation.counties_with_fire}
                / ${observation.counties_observed}
            </div>

            <div>Counties with recorded wildfires</div>

            <hr>

            <div>
                Occurrence rate:
                ${d3.format(".1%")(
                    observation.occurrence_rate
                )}
            </div>
        `);

        tooltip
            .style("left", `${event.pageX + 15}px`)
            .style("top", `${event.pageY + 15}px`)
            .style("opacity", 1);

    })

.on("pointerleave pointerup pointercancel", function() {
        hoverLine.style("opacity", 0);

        hoverPoint.style("opacity", 0);

        tooltip.style("opacity", 0);

    });

    console.log(
        "Historical weeks rendered:",
        weeklyData.length
    );
}

/* ==============================
   Seasonal Wildfire Patterns
   ============================== */

function createSeasonalTrends(data) {

    const seasonalData = data.seasonalTrends
        .slice()
        .sort((a, b) => a.month - b.month);

    const width = 560;
    const height = 320;

    const margin = {
        top: 30,
        right: 20,
        bottom: 45,
        left: 45
    };

    const chart = d3.select("#seasonal-trends-chart")
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("width", "100%")
        .attr("role", "img")
        .attr("aria-label",
            "Historical wildfire occurrence rate by month"
        );

    // Scales

    const x = d3.scaleBand()
        .domain(seasonalData.map(d => d.month))
        .range([margin.left, width - margin.right])
        .padding(0.25);

    const y = d3.scaleLinear()
        .domain([
            0,
            d3.max(seasonalData, d => d.occurrence_rate) * 1.15
        ])
        .nice()
        .range([height - margin.bottom, margin.top]);

    // Horizontal gridlines

    chart.append("g")
        .attr("class", "dashboard-grid")
        .attr("transform", `translate(${margin.left}, 0)`)
        .call(
            d3.axisLeft(y)
                .ticks(5)
                .tickSize(
                    -(width - margin.left - margin.right)
                )
                .tickFormat("")
        )
        .call(g => g.select(".domain").remove());

    // X-axis

    chart.append("g")
        .attr("class", "dashboard-axis")
        .attr("transform",
            `translate(0, ${height - margin.bottom})`
        )
        .call(
            d3.axisBottom(x)
                .tickFormat(d =>
                    d3.utcFormat("%b")(
                        new Date(Date.UTC(2025, d - 1, 1))
                    )
                )
                .tickSizeOuter(0)
        );

    // Y-axis

    chart.append("g")
        .attr("class", "dashboard-axis")
        .attr("transform", `translate(${margin.left}, 0)`)
        .call(
            d3.axisLeft(y)
                .ticks(5)
                .tickFormat(d3.format(".0%"))
                .tickSizeOuter(0)
        );

    // Y-axis label

    chart.append("text")
        .attr("x", margin.left)
        .attr("y", 15)
        .attr("font-size", 12)
        .attr("fill", "#65746b")
        .text("Historical occurrence rate");

    // Identify the highest occurrence rate

    const peakRate = d3.max(
        seasonalData,
        d => d.occurrence_rate
    );

    // Monthly bars

    chart.selectAll(".seasonal-bar")
        .data(seasonalData)
        .join("rect")
        .attr("class", "seasonal-bar")
        .attr("x", d => x(d.month))
        .attr("y", d => y(d.occurrence_rate))
        .attr("width", x.bandwidth())
        .attr("height", d =>
            y(0) - y(d.occurrence_rate)
        )
        .attr("rx", 3)
        .attr("fill", d =>
            d.occurrence_rate === peakRate
                ? "#c66a32"
                : "#8ca994"
        );

    // Percentage labels

    chart.selectAll(".seasonal-label")
        .data(seasonalData)
        .join("text")
        .attr("class", "seasonal-label")
        .attr("x", d =>
            x(d.month) + x.bandwidth() / 2
        )
        .attr("y", d => y(d.occurrence_rate) - 8)
        .attr("text-anchor", "middle")
        .attr("font-size", 10)
        .attr("fill", "#65746b")
        .text(d => d3.format(".1%")(d.occurrence_rate));

    console.log(
        "Seasonal months rendered:",
        seasonalData.length
    );
}

/* ==============================
   Model Performance Comparison
   ============================== */

function createModelComparison(data) {

    const performanceData = data.modelPerformance;

    const width = 560;
    const height = 350;

    const margin = {
        top: 20,
        right: 55,
        bottom: 55,
        left: 155
    };

    const container = d3.select("#model-comparison-chart");

    const metricDescriptions = {
    "Average Precision":
        "Higher is better. Measures how well the model identifies wildfire occurrences while balancing precision and recall.",

    "ROC-AUC":
        "Higher is better. Measures how well the model ranks weeks with recorded wildfires above weeks without them.",

    "Brier Score":
        "Lower is better. Measures how close predicted probabilities are to the actual outcomes."
};

    const metricSelect = d3.select("#metric-select");

    function updateChart(metric) {

        container.selectAll("*").remove();

        d3.select("#metric-description")
            .text(metricDescriptions[metric]);

        // Rank models according to the selected metric

        const sortedData = performanceData
            .slice()
            .sort((a, b) =>
                metric === "Brier Score"
                    ? a[metric] - b[metric]
                    : b[metric] - a[metric]
            );

        const chart = container.append("svg")
            .attr("viewBox", `0 0 ${width} ${height}`)
            .attr("width", "100%")
            .attr("role", "img")
            .attr("aria-label",
                `Model comparison using ${metric}`
            );

        // Scales

        const x = d3.scaleLinear()
            .domain([0, 1])
            .range([
                margin.left,
                width - margin.right
            ]);

        const y = d3.scaleBand()
            .domain(sortedData.map(d => d.Model))
            .range([
                margin.top,
                height - margin.bottom
            ])
            .padding(0.3);

        // Vertical gridlines

        chart.append("g")
            .attr("class", "dashboard-grid")
            .attr("transform",
                `translate(0, ${height - margin.bottom})`
            )
            .call(
                d3.axisBottom(x)
                    .ticks(5)
                    .tickSize(
                        -(height - margin.top - margin.bottom)
                    )
                    .tickFormat("")
            )
            .call(g => g.select(".domain").remove());

        // X-axis

        chart.append("g")
            .attr("class", "dashboard-axis")
            .attr("transform",
                `translate(0, ${height - margin.bottom})`
            )
            .call(
                d3.axisBottom(x)
                    .ticks(5)
                    .tickFormat(d3.format(".1f"))
                    .tickSizeOuter(0)
            );

        // Y-axis

        chart.append("g")
            .attr("class", "dashboard-axis")
            .attr("transform",
                `translate(${margin.left}, 0)`
            )
            .call(
                d3.axisLeft(y)
                    .tickSize(0)
                    .tickPadding(10)
            )
            .call(g => g.select(".domain").remove());

        // Highlight selected model label

        chart.selectAll(".dashboard-axis .tick text")
            .filter(d => d === "Logistic Regression")
            .attr("font-weight", 700);

        // Model performance bars

        chart.selectAll(".model-bar")
            .data(sortedData)
            .join("rect")
            .attr("class", "model-bar")
            .attr("x", x(0))
            .attr("y", d => y(d.Model))
            .attr("width", d => x(d[metric]) - x(0))
            .attr("height", y.bandwidth())
            .attr("rx", 3)
            .attr("fill", d => {

                if (d.Model === "Logistic Regression") {
                    return "#c66a32";
                }

                if (d["Model Type"] === "Machine Learning") {
                    return "#346044";
                }

                return "#a7bca9";
            });

        // Metric value labels

        chart.selectAll(".model-value")
            .data(sortedData)
            .join("text")
            .attr("class", "model-value")
            .attr("x", d => x(d[metric]) + 8)
            .attr("y", d =>
                y(d.Model) + y.bandwidth() / 2
            )
            .attr("dominant-baseline", "middle")
            .attr("font-size", 11)
            .attr("fill", "#24332b")
            .attr("font-weight", d =>
                d.Model === "Logistic Regression" ? 700 : 400
            )
            .text(d => d3.format(".3f")(d[metric]));

        // X-axis label

        chart.append("text")
            .attr("x",
                (margin.left + width - margin.right) / 2
            )
            .attr("y", height - 12)
            .attr("text-anchor", "middle")
            .attr("font-size", 12)
            .attr("fill", "#65746b")
            .text(
                metric === "Brier Score"
                    ? `${metric} (lower is better)`
                    : `${metric} (higher is better)`
            );
    }

    // Enable the metric dropdown

    metricSelect
        .property("disabled", false)
        .property("value", "Average Precision")
        .on("change", function() {

            updateChart(this.value);

        });

    // Initial visualization

    updateChart("Average Precision");

    console.log(
        "Performance models rendered:",
        performanceData.length
    );
}

/* ==============================
   Selected Model Confusion Matrix
   ============================== */

function createConfusionMatrix(data) {

    const selectedModel = data.classificationPerformance
        .find(d => d.Model === "Logistic Regression");

    if (!selectedModel) return;

    const matrixData = [
        {
            actual: 0,
            predicted: 0,
            label: "True Negative",
            count: selectedModel["True Negative"],
            correct: true
        },
        {
            actual: 0,
            predicted: 1,
            label: "False Positive",
            count: selectedModel["False Positive"],
            correct: false
        },
        {
            actual: 1,
            predicted: 0,
            label: "False Negative",
            count: selectedModel["False Negative"],
            correct: false
        },
        {
            actual: 1,
            predicted: 1,
            label: "True Positive",
            count: selectedModel["True Positive"],
            correct: true
        }
    ];

    const total = d3.sum(matrixData, d => d.count);

    const width = 560;
    const height = 350;

    const margin = {
        top: 65,
        right: 20,
        bottom: 40,
        left: 125
    };

    const chart = d3.select("#confusion-matrix")
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("width", "100%")
        .attr("role", "img")
        .attr("aria-label",
            "Confusion matrix for Logistic Regression"
        );

    // Matrix scales

    const x = d3.scaleBand()
        .domain([0, 1])
        .range([margin.left, width - margin.right])
        .padding(0.04);

    const y = d3.scaleBand()
        .domain([0, 1])
        .range([margin.top, height - margin.bottom])
        .padding(0.04);

    // Column labels

    chart.append("g")
        .attr("class", "dashboard-axis")
        .attr("transform", `translate(0, ${margin.top})`)
        .call(
            d3.axisTop(x)
                .tickFormat(d =>
                    d === 0 ? "No wildfire" : "Wildfire"
                )
                .tickSize(0)
                .tickPadding(10)
        )
        .call(g => g.select(".domain").remove());

    // Row labels

    chart.append("g")
        .attr("class", "dashboard-axis")
        .attr("transform", `translate(${margin.left}, 0)`)
        .call(
            d3.axisLeft(y)
                .tickFormat(d =>
                    d === 0 ? "No wildfire" : "Wildfire"
                )
                .tickSize(0)
                .tickPadding(10)
        )
        .call(g => g.select(".domain").remove());

    // Axis titles

    chart.append("text")
        .attr("x",
            (margin.left + width - margin.right) / 2
        )
        .attr("y", 20)
        .attr("text-anchor", "middle")
        .attr("font-size", 13)
        .attr("font-weight", 600)
        .attr("fill", "#24332b")
        .text("Predicted outcome");

    chart.append("text")
        .attr("transform", "rotate(-90)")
        .attr("x",
            -(margin.top + height - margin.bottom) / 2
        )
        .attr("y", 20)
        .attr("text-anchor", "middle")
        .attr("font-size", 13)
        .attr("font-weight", 600)
        .attr("fill", "#24332b")
        .text("Actual outcome");

    // Matrix cells

    const cells = chart.selectAll(".matrix-cell")
        .data(matrixData)
        .join("g")
        .attr("class", "matrix-cell")
        .attr("transform", d =>
            `translate(${x(d.predicted)}, ${y(d.actual)})`
        );

    cells.append("rect")
        .attr("width", x.bandwidth())
        .attr("height", y.bandwidth())
        .attr("rx", 6)
        .attr("fill", d =>
            d.correct ? "#e5efe7" : "#f9e7df"
        );

    // Outcome labels

    cells.append("text")
        .attr("x", x.bandwidth() / 2)
        .attr("y", y.bandwidth() * 0.24)
        .attr("text-anchor", "middle")
        .attr("font-size", 12)
        .attr("fill", d =>
            d.correct ? "#346044" : "#a34d2d"
        )
        .text(d => d.label);

    // Classification counts

    cells.append("text")
        .attr("x", x.bandwidth() / 2)
        .attr("y", y.bandwidth() * 0.58)
        .attr("text-anchor", "middle")
        .attr("font-size", 32)
        .attr("font-weight", 700)
        .attr("fill", d =>
            d.correct ? "#346044" : "#a34d2d"
        )
        .text(d => d.count);

    // Percentage of all test observations

    cells.append("text")
        .attr("x", x.bandwidth() / 2)
        .attr("y", y.bandwidth() * 0.82)
        .attr("text-anchor", "middle")
        .attr("font-size", 12)
        .attr("fill", d =>
            d.correct ? "#346044" : "#a34d2d"
        )
        .text(d => d3.format(".1%")(d.count / total));

    chart.append("text")
        .attr("x",
            (margin.left + width - margin.right) / 2
        )
        .attr("y", height - 12)
        .attr("text-anchor", "middle")
        .attr("font-size", 11)
        .attr("fill", "#65746b")
        .text("Percentage of all test observations");

    // Classification metrics

    const metrics = [
        {
            label: "Precision",
            value: d3.format(".1%")(
                selectedModel.Precision
            )
        },
        {
            label: "Recall",
            value: d3.format(".1%")(
                selectedModel.Recall
            )
        },
        {
            label: "F1 Score",
            value: d3.format(".3f")(
                selectedModel["F1 Score"]
            )
        }
    ];

    const metricCards = d3.select("#classification-metrics")
        .selectAll(".classification-metric")
        .data(metrics)
        .join("div")
        .attr("class", "classification-metric");

    metricCards.append("span")
        .attr("class", "classification-value")
        .text(d => d.value);

    metricCards.append("span")
        .attr("class", "classification-label")
        .text(d => d.label);

    console.log("Confusion matrix observations:", total);
}

/* ==============================
   Grouped Feature Importance
   ============================== */

function createGroupedImportance(data) {

    const importanceData = data.groupedImportance
        .slice()
        .sort((a, b) =>
            b["Mean Importance"] - a["Mean Importance"]
        );

    const width = 560;
    const height = 350;

    const margin = {
        top: 20,
        right: 55,
        bottom: 55,
        left: 175
    };

    const chart = d3.select("#feature-importance-chart")
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("width", "100%")
        .attr("role", "img")
        .attr("aria-label",
            "Grouped permutation feature importance"
        );

    // Scales

    const x = d3.scaleLinear()
        .domain([
            Math.min(
                0,
                d3.min(importanceData, d =>
                    d["Mean Importance"] -
                    d["Standard Deviation"]
                )
            ) - 0.005,

            d3.max(importanceData, d =>
                d["Mean Importance"] +
                d["Standard Deviation"]
            ) + 0.025
        ])
        .nice()
        .range([
            margin.left,
            width - margin.right
        ]);

    const y = d3.scaleBand()
        .domain(
            importanceData.map(d => d["Feature Group"])
        )
        .range([
            margin.top,
            height - margin.bottom
        ])
        .padding(0.3);

    // Vertical gridlines

    chart.append("g")
        .attr("class", "dashboard-grid")
        .attr("transform",
            `translate(0, ${height - margin.bottom})`
        )
        .call(
            d3.axisBottom(x)
                .ticks(5)
                .tickSize(
                    -(height - margin.top - margin.bottom)
                )
                .tickFormat("")
        )
        .call(g => g.select(".domain").remove());

    // X-axis

    chart.append("g")
        .attr("class", "dashboard-axis")
        .attr("transform",
            `translate(0, ${height - margin.bottom})`
        )
        .call(
            d3.axisBottom(x)
                .ticks(5)
                .tickFormat(d3.format(".2f"))
                .tickSizeOuter(0)
        );

    // Y-axis

    chart.append("g")
        .attr("class", "dashboard-axis")
        .attr("transform",
            `translate(${margin.left}, 0)`
        )
        .call(
            d3.axisLeft(y)
                .tickSize(0)
                .tickPadding(10)
        )
        .call(g => g.select(".domain").remove());

    // Zero reference line

    chart.append("line")
        .attr("x1", x(0))
        .attr("x2", x(0))
        .attr("y1", margin.top)
        .attr("y2", height - margin.bottom)
        .attr("stroke", "#84978a")
        .attr("stroke-width", 1);

    // Importance bars

    const bars = chart.selectAll(".importance-bar")
        .data(importanceData)
        .join("rect")
        .attr("class", "importance-bar")
        .attr("x", d =>
            x(Math.min(0, d["Mean Importance"]))
        )
        .attr("y", d => y(d["Feature Group"]))
        .attr("width", d =>
            Math.abs(x(d["Mean Importance"]) - x(0))
        )
        .attr("height", y.bandwidth())
        .attr("rx", 3)
        .attr("fill", d =>
            d["Feature Group"] === "Geography"
                ? "#c66a32"
                : "#8ca994"
        );

    // Native hover information

    // Custom hover information

function importanceTooltip(d) {

    return `
        <strong>${d["Feature Group"]}</strong>

        <hr>

        <div>
            Number of features:
            ${d["Number of Features"]}
        </div>

        <div>
            Mean importance:
            ${d3.format(".4f")(d["Mean Importance"])}
        </div>

        <div>
            Standard deviation:
            ${d3.format(".4f")(d["Standard Deviation"])}
        </div>
    `;
}

attachChartTooltip(bars, importanceTooltip);

    // Standard deviation error bars

    const errorBars = chart.selectAll(".importance-error")
        .data(importanceData)
        .join("g")
        .attr("class", "importance-error")
        .attr("transform", d =>
            `translate(0, ${
                y(d["Feature Group"]) + y.bandwidth() / 2
            })`
        );

    // Horizontal error bar

    errorBars.append("line")
        .attr("x1", d =>
            x(d["Mean Importance"] -
              d["Standard Deviation"])
        )
        .attr("x2", d =>
            x(d["Mean Importance"] +
              d["Standard Deviation"])
        )
        .attr("y1", 0)
        .attr("y2", 0)
        .attr("stroke", "#24332b")
        .attr("stroke-width", 1.5);

    // Left error bar cap

    errorBars.append("line")
        .attr("x1", d =>
            x(d["Mean Importance"] -
              d["Standard Deviation"])
        )
        .attr("x2", d =>
            x(d["Mean Importance"] -
              d["Standard Deviation"])
        )
        .attr("y1", -5)
        .attr("y2", 5)
        .attr("stroke", "#24332b")
        .attr("stroke-width", 1.5);

    // Right error bar cap

    errorBars.append("line")
        .attr("x1", d =>
            x(d["Mean Importance"] +
              d["Standard Deviation"])
        )
        .attr("x2", d =>
            x(d["Mean Importance"] +
              d["Standard Deviation"])
        )
        .attr("y1", -5)
        .attr("y2", 5)
        .attr("stroke", "#24332b")
        .attr("stroke-width", 1.5);

    // Numerical importance labels

    chart.selectAll(".importance-value")
        .data(importanceData)
        .join("text")
        .attr("class", "importance-value")
        .attr("x", d =>
            x(d["Mean Importance"] +
              d["Standard Deviation"]) + 8
        )
        .attr("y", d =>
            y(d["Feature Group"]) + y.bandwidth() / 2
        )
        .attr("dominant-baseline", "middle")
        .attr("font-size", 11)
        .attr("fill", "#24332b")
        .attr("font-weight", d =>
            d["Feature Group"] === "Geography"
                ? 700
                : 400
        )
        .text(d =>
            d3.format(".4f")(d["Mean Importance"])
        );

        attachChartTooltip(
    chart.selectAll(".importance-value"),
    importanceTooltip
);

    // X-axis title

    chart.append("text")
        .attr("x",
            (margin.left + width - margin.right) / 2
        )
        .attr("y", height - 12)
        .attr("text-anchor", "middle")
        .attr("font-size", 12)
        .attr("fill", "#65746b")
        .text("Decrease in Average Precision");

    console.log(
        "Feature importance groups rendered:",
        importanceData.length
    );
}

/* ==============================
   Errors by Historical County Risk
   ============================== */

function createRiskGroupChart(data) {

    const riskOrder = ["Low", "Medium", "High"];

    const riskData = data.riskGroupSummary
        .slice()
        .sort((a, b) =>
            riskOrder.indexOf(a["Risk Group"]) -
            riskOrder.indexOf(b["Risk Group"])
        );

    const metrics = [
        "False Negative Rate",
        "False Positive Rate"
    ];

    const width = 560;
    const height = 350;

    const margin = {
    top: 45,
    right: 20,
    bottom: 65,
    left: 55
};

    const chart = d3.select("#risk-group-chart")
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("width", "100%")
        .attr("role", "img")
        .attr("aria-label",
            "False negative and false positive rates by historical county risk"
        );

    // Scales

    const x = d3.scaleBand()
        .domain(riskOrder)
        .range([
            margin.left,
            width - margin.right
        ])
        .padding(0.25);

    const xSubgroup = d3.scaleBand()
        .domain(metrics)
        .range([0, x.bandwidth()])
        .padding(0.12);

    const y = d3.scaleLinear()
        .domain([0, 1])
        .range([
            height - margin.bottom,
            margin.top
        ]);

    const color = d3.scaleOrdinal()
        .domain(metrics)
        .range(["#c66a32", "#346044"]);

    // Horizontal gridlines

    chart.append("g")
        .attr("class", "dashboard-grid")
        .attr("transform",
            `translate(${margin.left}, 0)`
        )
        .call(
            d3.axisLeft(y)
                .tickValues([0, 0.25, 0.5, 0.75, 1])
                .tickSize(
                    -(width - margin.left - margin.right)
                )
                .tickFormat("")
        )
        .call(g => g.select(".domain").remove());

    // Y-axis

    chart.append("g")
        .attr("class", "dashboard-axis")
        .attr("transform",
            `translate(${margin.left}, 0)`
        )
        .call(
            d3.axisLeft(y)
                .tickValues([0, 0.25, 0.5, 0.75, 1])
                .tickFormat(d3.format(".0%"))
                .tickSizeOuter(0)
        );

    // X-axis

    chart.append("g")
        .attr("class", "dashboard-axis")
        .attr("transform",
            `translate(0, ${height - margin.bottom})`
        )
        .call(
            d3.axisBottom(x)
                .tickFormat(d => `${d} Risk`)
                .tickSize(0)
                .tickPadding(10)
        );

    // Create a group for each risk category

    const groups = chart.selectAll(".risk-group")
        .data(riskData)
        .join("g")
        .attr("class", "risk-group")
        .attr("transform", d =>
            `translate(${x(d["Risk Group"])}, 0)`
        );

    // Prepare error-rate data

    const bars = groups.selectAll(".risk-bar")
        .data(d => metrics.map(metric => ({
            risk: d["Risk Group"],
            metric: metric,
            value: d[metric],

            errors: metric === "False Negative Rate"
                ? d["False Negative"]
                : d["False Positive"],

            observations: metric === "False Negative Rate"
                ? d["Actual Positives"]
                : d["Actual Negatives"]
        })))
        .join("rect")
        .attr("class", "risk-bar")
        .attr("x", d => xSubgroup(d.metric))
        .attr("y", d => y(d.value))
        .attr("width", xSubgroup.bandwidth())
        .attr("height", d => y(0) - y(d.value))
        .attr("rx", 3)
        .attr("fill", d => color(d.metric));

    // Hover information

    // Custom hover information

function riskTooltip(d) {

    return `
        <strong>${d.risk} Risk</strong>

        <hr>

        <div>
            ${d.metric}: ${d3.format(".1%")(d.value)}
        </div>

        <div>
            ${d.metric === "False Negative Rate"
                ? "False negatives"
                : "False positives"}:
            ${d.errors}
        </div>

        <div>
            ${d.metric === "False Negative Rate"
                ? "Actual positives"
                : "Actual negatives"}:
            ${d.observations}
        </div>
    `;
}

attachChartTooltip(bars, riskTooltip);

    // Percentage labels

    const labels = groups.selectAll(".risk-value")
        .data(d => metrics.map(metric => ({
            metric: metric,
            value: d[metric],
            risk: d["Risk Group"],
            errors: metric === "False Negative Rate"
                ? d["False Negative"]
                : d["False Positive"],
            observations: metric === "False Negative Rate"
                ? d["Actual Positives"]
                : d["Actual Negatives"]
        })))
        .join("text")
        .attr("class", "risk-value")
        .attr("x", d =>
            xSubgroup(d.metric) +
            xSubgroup.bandwidth() / 2
        )
        .attr("y", d => y(d.value) - 8)
        .attr("text-anchor", "middle")
        .attr("font-size", 12)
        .attr("font-weight", 600)
        .attr("fill", "#24332b")
        .text(d => d3.format(".1%")(d.value));

    attachChartTooltip(labels, riskTooltip);

    // Number of counties in each group

    chart.selectAll(".risk-county-count")
        .data(riskData)
        .join("text")
        .attr("class", "risk-county-count")
        .attr("x", d =>
            x(d["Risk Group"]) + x.bandwidth() / 2
        )
        .attr("y", height - margin.bottom + 40)
        .attr("text-anchor", "middle")
        .attr("font-size", 11)
        .attr("fill", "#65746b")
        .text(d => `${d.Counties} counties`);

    // Y-axis description

    chart.append("text")
        .attr("x", margin.left)
        .attr("y", 12)
        .attr("font-size", 12)
        .attr("fill", "#65746b")
        .text("Classification error rate");

    console.log(
        "Historical risk groups rendered:",
        riskData.length
    );
}

/* ==============================
   Prediction Errors Over Time
   ============================== */

function createMonthlyErrorsChart(data) {

    const monthlyData = data.monthlyErrors
        .map(d => ({
            ...d,
            month: new Date(d["Target Month"])
        }))
        .sort((a, b) => a.month - b.month);

    const width = 900;
    const height = 380;

    const margin = {
        top: 35,
        right: 30,
        bottom: 60,
        left: 65
    };

    const container = d3.select("#monthly-errors-chart");

    const selector = d3.select("#monthly-error-select");

    const color = d3.scaleOrdinal()
        .domain(["fn", "fp"])
        .range(["#c66a32", "#346044"]);

    function renderChart(mode) {

        const isRate = mode === "rates";

        // Clear previous visualization

        container.selectAll("*").remove();

        // Update description and legend

        d3.select("#monthly-error-description")
    .text(
        isRate
            ? "Percentage of wildfire occurrences the model missed and percentage of weeks without recorded wildfires that were incorrectly classified."
            : "Number of missed wildfire occurrences and false alarms across county-week predictions each month."
    );

        d3.select("#monthly-fn-label")
            .text(
                isRate
                    ? "False negative rate"
                    : "False negatives"
            );

        d3.select("#monthly-fp-label")
            .text(
                isRate
                    ? "False positive rate"
                    : "False positives"
            );

        // Create SVG

        const chart = container.append("svg")
            .attr("viewBox", `0 0 ${width} ${height}`)
            .attr("width", "100%")
            .attr("role", "img")
            .attr("aria-label",
                `Monthly prediction error ${mode}`
            );

        // Scales

        const x = d3.scaleBand()
            .domain(monthlyData.map(d => +d.month))
            .range([
                margin.left,
                width - margin.right
            ])
            .padding(0.25);

        const xSubgroup = d3.scaleBand()
            .domain(["fn", "fp"])
            .range([0, x.bandwidth()])
            .padding(0.12);

        const maxCount = d3.max(monthlyData, d =>
            Math.max(
                d["False Negative"],
                d["False Positive"]
            )
        );

        const y = d3.scaleLinear()
            .domain([
                0,
                isRate ? 1 : maxCount * 1.1
            ])
            .nice()
            .range([
                height - margin.bottom,
                margin.top
            ]);

        const formatValue = isRate
            ? d3.format(".1%")
            : d3.format("d");

        // Horizontal gridlines

        chart.append("g")
            .attr("class", "dashboard-grid")
            .attr("transform",
                `translate(${margin.left}, 0)`
            )
            .call(
                d3.axisLeft(y)
                    .ticks(5)
                    .tickSize(
                        -(width - margin.left - margin.right)
                    )
                    .tickFormat("")
            )
            .call(g => g.select(".domain").remove());

        // Y-axis

        chart.append("g")
            .attr("class", "dashboard-axis")
            .attr("transform",
                `translate(${margin.left}, 0)`
            )
            .call(
                d3.axisLeft(y)
                    .ticks(5)
                    .tickFormat(
                        isRate
                            ? d3.format(".0%")
                            : d3.format("d")
                    )
                    .tickSizeOuter(0)
            );

        // X-axis

        chart.append("g")
            .attr("class", "dashboard-axis")
            .attr("transform",
                `translate(0, ${height - margin.bottom})`
            )
            .call(
                d3.axisBottom(x)
                    .tickFormat(d =>
                        d3.utcFormat("%b")(new Date(d))
                    )
                    .tickSize(0)
                    .tickPadding(12)
            );

        // Create monthly groups

        const groups = chart.selectAll(".monthly-group")
            .data(monthlyData)
            .join("g")
            .attr("class", "monthly-group")
            .attr("transform", d =>
                `translate(${x(+d.month)}, 0)`
            );

        // Prepare bar data

        function getBarData(d) {

            return [
                {
                    type: "fn",
                    label: "False negatives",
                    month: d.month,
                    count: d["False Negative"],
                    rate: d["False Negative Rate"],
                    denominator: d["Actual Positives"],
                    value: isRate
                        ? d["False Negative Rate"]
                        : d["False Negative"]
                },
                {
                    type: "fp",
                    label: "False positives",
                    month: d.month,
                    count: d["False Positive"],
                    rate: d["False Positive Rate"],
                    denominator: d["Actual Negatives"],
                    value: isRate
                        ? d["False Positive Rate"]
                        : d["False Positive"]
                }
            ];
        }

        // Draw grouped bars

        const bars = groups.selectAll(".monthly-error-bar")
            .data(getBarData)
            .join("rect")
            .attr("class", "monthly-error-bar")
            .attr("x", d => xSubgroup(d.type))
            .attr("y", d => y(d.value))
            .attr("width", xSubgroup.bandwidth())
            .attr("height", d => y(0) - y(d.value))
            .attr("rx", 3)
            .attr("fill", d => color(d.type));

        // Hover information

        // Custom hover information

function tooltipText(d) {

    return `
        <strong>
            ${d3.utcFormat("%B %Y")(d.month)}
        </strong>

        <hr>

        <div>${d.label}: ${d.count}</div>

        <div>
            ${d.type === "fn"
                ? "Actual positives"
                : "Actual negatives"}:
            ${d.denominator}
        </div>

        <div>
            Error rate: ${d3.format(".1%")(d.rate)}
        </div>
    `;
}

attachChartTooltip(bars, tooltipText);

        

        // Numerical labels

        const labels = groups.selectAll(".monthly-error-value")
            .data(getBarData)
            .join("text")
            .attr("class", "monthly-error-value")
            .attr("x", d =>
                xSubgroup(d.type) +
                xSubgroup.bandwidth() / 2
            )
            .attr("y", d => y(d.value) - 8)
            .attr("text-anchor", "middle")
            .attr("font-size", 12)
            .attr("font-weight", 600)
            .attr("fill", "#24332b")
            .text(d => formatValue(d.value));

        attachChartTooltip(labels, tooltipText);


        // Y-axis description

        chart.append("text")
            .attr("x", margin.left)
            .attr("y", 15)
            .attr("font-size", 12)
            .attr("fill", "#65746b")
            .text(
                isRate
                    ? "Classification error rate"
                    : "Number of prediction errors"
            );

        // X-axis title

        chart.append("text")
            .attr("x",
                (margin.left + width - margin.right) / 2
            )
            .attr("y", height - 10)
            .attr("text-anchor", "middle")
            .attr("font-size", 12)
            .attr("fill", "#65746b")
            .text("Target month (2025)");
    }

    // Dropdown interaction

    selector.on("change", function() {
        renderChart(this.value);
    });

    // Initial visualization

    renderChart(selector.property("value"));

    console.log(
        "Monthly error groups rendered:",
        monthlyData.length
    );
}

/* ==============================
   Shared Chart Tooltip
   ============================== */

function attachChartTooltip(selection, content) {

    const tooltip = d3.select("body")
        .selectAll(".chart-tooltip")
        .data([null])
        .join("div")
        .attr("class", "map-tooltip chart-tooltip")
        .style("opacity", 0);

    function positionTooltip(event) {

        const padding = 12;
        const bounds = tooltip.node().getBoundingClientRect();

        let left = event.clientX + padding;
        let top = event.clientY + padding;

        // Prevent horizontal overflow

        if (left + bounds.width > window.innerWidth - padding) {
            left = event.clientX - bounds.width - padding;
        }

        // Prevent vertical overflow

        if (top + bounds.height > window.innerHeight - padding) {
            top = event.clientY - bounds.height - padding;
        }

        tooltip
            .style("left", `${Math.max(padding, left)}px`)
            .style("top", `${Math.max(padding, top)}px`);
    }

selection
    .on("pointerenter.chartTooltip", function(event, d) {

        tooltip
            .html(content(d))
            .style("opacity", 1);

        positionTooltip(event);
    })

    .on("pointermove.chartTooltip", function(event) {

        positionTooltip(event);
    })

    .on(
        "pointerleave.chartTooltip pointerup.chartTooltip pointercancel.chartTooltip",
        function() {

            tooltip.style("opacity", 0);
        }
    );
}

/* ==============================
   Tooltip Dismissal
   ============================== */

function hideAllTooltips() {
    d3.selectAll(".map-tooltip")
        .style("opacity", 0);
}

// Hide tooltips when scrolling

window.addEventListener(
    "scroll",
    hideAllTooltips,
    { passive: true, capture: true }
);

// Hide existing tooltips when tapping or clicking

document.addEventListener(
    "pointerdown",
    hideAllTooltips,
    { capture: true }
);

// Hide tooltips when the viewport changes

window.addEventListener(
    "resize",
    hideAllTooltips
);

initializeDashboard(); 