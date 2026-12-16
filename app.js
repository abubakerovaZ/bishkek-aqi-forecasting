const pages = document.querySelectorAll(".page");
const navItems = document.querySelectorAll(".nav-item");
const trainForm = document.querySelector("#trainForm");
const forecastForm = document.querySelector("#forecastForm");
const classBalancePanel = document.querySelector("#classBalancePanel");
const primaryBalanceChart = document.querySelector("#primaryBalanceChart");
const extraBalanceCharts = document.querySelector("#extraBalanceCharts");
const toggleBalanceChartsButton = document.querySelector("#toggleBalanceCharts");
const trainingRunPanel = document.querySelector("#trainingRunPanel");
const trainingRunStatus = document.querySelector("#trainingRunStatus");
const trainingProgressBar = document.querySelector("#trainingProgressBar");
const trainingLog = document.querySelector("#trainingLog");
const trainingResultsPanel = document.querySelector("#trainingResultsPanel");
const trainingMetricsGrid = document.querySelector("#trainingMetricsGrid");
const trainingCurvesChart = document.querySelector("#trainingCurvesChart");
const testResultsPanel = document.querySelector("#testResultsPanel");
const testMetricsGrid = document.querySelector("#testMetricsGrid");
const testReportText = document.querySelector("#testReportText");
const confusionMatrixChart = document.querySelector("#confusionMatrixChart");
const stationMetricsChart = document.querySelector("#stationMetricsChart");
const classDistributionChart = document.querySelector("#classDistributionChart");
const predictionCompareChart = document.querySelector("#predictionCompareChart");
const saveModelAndForecastButton = document.querySelector("#saveModelAndForecast");
const trainingBackToMapButton = document.querySelector("#trainingBackToMap");
const modelSaveStatus = document.querySelector("#modelSaveStatus");
const output = document.querySelector("#output");
const statusValue = document.querySelector("#statusValue");
const maeValue = document.querySelector("#maeValue");
const rmseValue = document.querySelector("#rmseValue");
const r2Value = document.querySelector("#r2Value");
const stationList = document.querySelector("#stationList");
const cityMapElement = document.querySelector("#cityMap");
let cityMap = null;
let stationMarkers = new Map();
const sortStationsButton = document.querySelector("#sortStations");
const stationSummary = document.querySelector("#stationSummary");
const selectedStationCount = document.querySelector("#selectedStationCount");
const stationSortStatus = document.querySelector("#stationSortStatus");
const selectedStationNames = document.querySelector("#selectedStationNames");
const limitedStations = document.querySelector("#limitedStations");
const periodIntro = document.querySelector(".period-intro");
const periodStart = document.querySelector("#periodStart");
const periodEnd = document.querySelector("#periodEnd");
const goToDataButton = document.querySelector("#goToData");
const goToTrainingButton = document.querySelector("#goToTraining");
const goToForecastButton = document.querySelector("#goToForecast");
const dataCsvInput = document.querySelector("#dataCsvInput");
const dataFileName = document.querySelector("#dataFileName");
const dataValidationStatus = document.querySelector("#dataValidationStatus");
const dataSummaryGrid = document.querySelector("#dataSummaryGrid");
const dataFeatureList = document.querySelector("#dataFeatureList");
const dataCheckList = document.querySelector("#dataCheckList");
const dataMappingTable = document.querySelector("#dataMappingTable");
const useDataFileButton = document.querySelector("#useDataFile");
const dataGoToTrainingButton = document.querySelector("#dataGoToTraining");
const dataUseStatus = document.querySelector("#dataUseStatus");
const trainingGroupSummary = document.querySelector("#trainingGroupSummary");
const forecastGroupSummary = document.querySelector("#forecastGroupSummary");
const forecastModelsEmpty = document.querySelector("#forecastModelsEmpty");
const forecastModelList = document.querySelector("#forecastModelList");
const forecastControls = document.querySelector("#forecastControls");
const forecastSubmit = document.querySelector("#forecastSubmit");
const forecastToTrainingButton = document.querySelector("#forecastToTraining");
const forecastStartInput = document.querySelector("#forecastStartInput");
const forecastDataAvailability = document.querySelector("#forecastDataAvailability");
const forecastResultsPanel = document.querySelector("#forecastResultsPanel");
const forecastResultMeta = document.querySelector("#forecastResultMeta");
const forecastSensorMap = document.querySelector("#forecastSensorMap");
const forecastResultTable = document.querySelector("#forecastResultTable");
const forecastClassChart = document.querySelector("#forecastClassChart");
const forecastProbabilityChart = document.querySelector("#forecastProbabilityChart");
const periodStartInput = document.querySelector("#periodStartInput");
const periodEndInput = document.querySelector("#periodEndInput");
const trainPercentInput = document.querySelector("#trainPercent");
const testPercentValue = document.querySelector("#testPercentValue");
const trainPeriodPreview = document.querySelector("#trainPeriodPreview");
const testPeriodPreview = document.querySelector("#testPeriodPreview");
const trainStartHidden = document.querySelector("#trainStartHidden");
const trainEndHidden = document.querySelector("#trainEndHidden");
const testStartHidden = document.querySelector("#testStartHidden");
const testEndHidden = document.querySelector("#testEndHidden");
const API_BASE_URL = window.AQI_API_BASE_URL || "/api";
const PING_URL = window.AQI_PING_URL || makePingUrl(API_BASE_URL);
const serverStatusDot = document.querySelector("#serverStatusDot");
const serverStatusText = document.querySelector("#serverStatusText");
const serverPingOutput = document.querySelector("#serverPingOutput");
const serverPingRefresh = document.querySelector("#serverPingRefresh");
const reportKindButtons = document.querySelectorAll("[data-report-kind]");
const refreshReportsButton = document.querySelector("#refreshReports");
const reportListTitle = document.querySelector("#reportListTitle");
const reportListHint = document.querySelector("#reportListHint");
const reportsEmpty = document.querySelector("#reportsEmpty");
const reportList = document.querySelector("#reportList");
const reportDetail = document.querySelector("#reportDetail");
let meteoRows = [];
let isMeteoDataLoaded = false;
let lastServerTrainingModel = null;
let pendingCsvDataset = null;
let activeCsvDatasetName = "";
let activeDatasetId = null;
let stationPeriods = new Map();
let currentReportKind = "training";
let reportCache = { training: [], forecast: [] };

const stations = [
    {
        sensor: "SENSOR A",
        shortName: "A",
        location: "Парк Ынтымак",
        id: " ACKGNKTN ",
        lat: 42.827583,
        lng: 74.583361,
    },
    {
        sensor: "SENSOR B",
        shortName: "B",
        location: "12 микрорайон",
        id: "A2T6HRHN",
        lat: 42.8117197,
        lng: 74.6409131,
    },
    {
        sensor: "SENSOR C",
        shortName: "C",
        location: "Парк Ата-Тюрк",
        id: "ACMK4VSN",
        lat: 42.8412637,
        lng: 74.5950722,
    },
    {
        sensor: "SENSOR D",
        shortName: "D",
        location: "Ошский рынок",
        id: "AHKHCTVZ",
        lat: 42.876283,
        lng: 74.571118,
    },
    {
        sensor: "SENSOR F",
        shortName: "F",
        location: "МЧС КР, Токтоналиева",
        id: "AQ5773WB",
        lat: 42.853156,
        lng: 74.592345,
    },
    {
        sensor: "SENSOR G",
        shortName: "G",
        location: "Кызыл-Аскер",
        id: "AHC4THNC",
        lat: 42.8735395,
        lng: 74.5425914,
    },
    {
        sensor: "SENSOR U",
        shortName: "U",
        location: "Американский датчик",
        id: "",
        lat: 42.827407,
        lng: 74.581561,
    },
];



const trainedModels = [];
const classNames = ["Хороший (0-50)", "Умеренный (51-100)", "Нездор. ЧГ (101-150)", "Нездоровый+ (>150)"];
const classColors = ["#3b7a57", "#d9c84f", "#e2a23a", "#c94132"];
let trainingResults = null;
let modelListError = "";

renderStations();
initCityMap();
loadMeteoDataset();
checkServerPing();
loadServerModels();

serverPingRefresh?.addEventListener("click", checkServerPing);

navItems.forEach((item) => {
  item.addEventListener("click", () => {
    showPage(item.dataset.page);
  });
});

reportKindButtons.forEach((button) => {
  button.addEventListener("click", () => {
    currentReportKind = button.dataset.reportKind;
    reportKindButtons.forEach((item) => item.classList.toggle("active", item === button));
    renderReportList();
    loadReports(currentReportKind);
  });
});

refreshReportsButton?.addEventListener("click", () => {
  loadReports(currentReportKind, { force: true });
});

function makePingUrl(apiBaseUrl) {
  if (!apiBaseUrl) return "";
  const cleanUrl = apiBaseUrl.replace(/\/$/, "");
  return cleanUrl.endsWith("/api") ? cleanUrl.slice(0, -4) + "/ping" : `${cleanUrl}/ping`;
}

async function checkServerPing() {
  if (!serverStatusDot || !serverStatusText || !serverPingOutput) return;

  serverStatusDot.classList.remove("online", "offline");
  serverStatusText.textContent = "проверка соединения";
  serverPingOutput.textContent = PING_URL || "ping URL не задан";

  if (!PING_URL) {
    serverStatusDot.classList.add("offline");
    serverStatusText.textContent = "адрес сервера не задан";
    return;
  }

  try {
    const response = await fetch(PING_URL, { cache: "no-store", credentials: "same-origin" });
    const text = await response.text();
    let output = text;

    try {
      output = JSON.stringify(JSON.parse(text));
    } catch {
      output = text;
    }

    if (!response.ok) {
      throw new Error(output || `HTTP ${response.status}`);
    }

    serverStatusDot.classList.add("online");
    serverStatusText.textContent = "сервер отвечает";
    serverPingOutput.textContent = output;
  } catch (error) {
    serverStatusDot.classList.add("offline");
    serverStatusText.textContent = "сервер недоступен";
    serverPingOutput.textContent = error.message;
  }
}

async function handleDataCsvChange() {
  const file = dataCsvInput.files?.[0];
  pendingCsvDataset = null;
  useDataFileButton.disabled = true;
  if (!file) return;

  dataFileName.textContent = `${file.name} · ${formatFileSize(file.size)}`;
  updateDataUseStatus("Чтение и проверка CSV...", "checking");
  try {
    const analysis = analyzeCsvDataset(await file.text(), file.name);
    if (dataCsvInput.files?.[0] !== file) return;
    renderCsvAnalysis(analysis);
    if (!analysis.isReady) {
      updateDataUseStatus("Исправьте ошибки в структуре CSV.", "warning");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    const response = await fetch(`${API_BASE_URL}/datasets/upload`, {
      method: "POST", body: formData, credentials: "same-origin",
    });
    const dataset = await response.json();
    if (dataCsvInput.files?.[0] !== file) return;
    if (!response.ok) throw new Error(dataset.detail || `HTTP ${response.status}`);
    if (!dataset.is_ready) throw new Error("CSV не прошёл проверку на сервере.");
    pendingCsvDataset = { ...analysis, id: dataset.id, datetimeColumn: dataset.datetime_column };
    useDataFileButton.disabled = false;
    updateDataUseStatus("CSV проверен и сохранён. Нажмите «Использовать файл».", "ready");
  } catch (error) {
    if (dataCsvInput.files?.[0] === file) renderCsvError(error);
  }
}

function analyzeCsvDataset(text, name) {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  const delimiter = lines[0] ? detectCsvDelimiter(lines[0]) : ",";
  const headers = lines[0] ? splitCsvLine(lines[0], delimiter).map((header) => header.trim()) : [];
  const rows = parseCsv(text);
  const datetimeColumn = findDatetimeColumn(headers);
  const datetimes = datetimeColumn
    ? rows.map((row) => parseCsvDate(row[datetimeColumn])).filter((date) => date && !Number.isNaN(date.getTime()))
    : [];
  const period = datetimes.length
    ? {
        start: new Date(Math.min(...datetimes.map((date) => date.getTime()))),
        end: new Date(Math.max(...datetimes.map((date) => date.getTime()))),
      }
    : null;
  const stationColumns = findStationColumns(headers);
  const featureGroups = findFeatureGroups(headers);
  const missingCells = countMissingCells(rows, headers);
  const largeGaps = countLargeDatetimeGaps(datetimes, 21);
  const checks = [
    {
      label: "Колонка времени",
      status: datetimeColumn ? "ready" : "error",
      detail: datetimeColumn ? `Найдена колонка ${datetimeColumn}` : "Не найдена колонка datetime/date/time.",
    },
    {
      label: "Строки данных",
      status: rows.length > 0 ? "ready" : "error",
      detail: rows.length > 0 ? `${rows.length} строк после заголовка.` : "В CSV нет строк данных.",
    },
    {
      label: "Станции и целевые ряды",
      status: stationColumns.stations.length ? "ready" : "error",
      detail: stationColumns.stations.length
        ? `Найдены станции: ${stationColumns.stations.join(", ")}.`
        : "Не найдены колонки AQI/PM по станциям.",
    },
    {
      label: "Метеопризнаки",
      status: featureGroups.weather.length ? "ready" : "warning",
      detail: featureGroups.weather.length ? featureGroups.weather.join(", ") : "Метеоколонки не распознаны автоматически.",
    },
    {
      label: "Пропуски",
      status: missingCells === 0 ? "ready" : "warning",
      detail: missingCells === 0 ? "Пустые ячейки не найдены." : `Найдено пустых ячеек: ${missingCells}.`,
    },
    {
      label: "Разрывы временного ряда",
      status: largeGaps === 0 ? "ready" : "warning",
      detail: datetimes.length ? `Разрывов больше 21 часа: ${largeGaps}.` : "Проверка невозможна без даты.",
    },
  ];

  return {
    name,
    rows,
    headers,
    delimiter,
    datetimeColumn,
    period,
    stationColumns,
    featureGroups,
    missingCells,
    largeGaps,
    checks,
    isReady: checks.every((check) => check.status !== "error"),
  };
}

function renderCsvAnalysis(analysis) {
  dataSummaryGrid.innerHTML = [
    ["Строки", String(analysis.rows.length)],
    ["Период", analysis.period ? `${formatIsoDate(toDateKey(analysis.period.start))} - ${formatIsoDate(toDateKey(analysis.period.end))}` : "-"],
    ["Колонки", String(analysis.headers.length)],
    ["Станции", analysis.stationColumns.stations.join(", ") || "-"],
  ]
    .map(([label, value]) => `<div><span>${label}</span><strong>${escapeHtml(value)}</strong></div>`)
    .join("");

  const chips = [
    ...analysis.stationColumns.stations.map((station) => `Станция ${station}`),
    ...analysis.featureGroups.targets,
    ...analysis.featureGroups.weather,
    ...analysis.featureGroups.service,
  ];
  dataFeatureList.innerHTML = chips.length
    ? chips.map((item) => `<span class="feature-chip">${escapeHtml(item)}</span>`).join("")
    : '<span class="feature-chip muted-chip">Признаки не распознаны</span>';

  dataCheckList.innerHTML = analysis.checks
    .map(
      (check) => `
        <div class="data-check-item ${check.status}">
          <strong>${escapeHtml(check.label)}</strong>
          <span>${escapeHtml(check.detail)}</span>
        </div>
      `,
    )
    .join("");

  dataMappingTable.querySelector("tbody").innerHTML = renderMappingRows(analysis);
  dataValidationStatus.className = `data-status ${analysis.isReady ? "ready" : "warning"}`;
  dataValidationStatus.innerHTML = `
    <strong>${analysis.isReady ? "Файл готов к использованию" : "Файл требует внимания"}</strong>
    <span>${analysis.isReady ? "Критических ошибок структуры не найдено." : "Проверьте предупреждения перед запуском обучения."}</span>
  `;
}

function renderCsvError(error) {
  dataValidationStatus.className = "data-status error";
  dataValidationStatus.innerHTML = `
    <strong>Ошибка чтения CSV</strong>
    <span>${escapeHtml(error.message)}</span>
  `;
  dataCheckList.innerHTML = "";
  dataMappingTable.querySelector("tbody").innerHTML = '<tr><td colspan="3">Файл не удалось прочитать.</td></tr>';
  updateDataUseStatus("Файл не принят.", "error");
}

function renderMappingRows(analysis) {
  const rows = [
    ["Дата и время", analysis.datetimeColumn ? [analysis.datetimeColumn] : [], analysis.datetimeColumn ? "найдено" : "нет"],
    ["AQI / PM по станциям", analysis.stationColumns.columns, analysis.stationColumns.columns.length ? "найдено" : "нет"],
    ["Метеопризнаки", analysis.featureGroups.weather, analysis.featureGroups.weather.length ? "найдено" : "не распознано"],
    ["Служебные признаки", analysis.featureGroups.service, analysis.featureGroups.service.length ? "найдено" : "необязательно"],
  ];

  return rows
    .map(
      ([purpose, columns, status]) => `
        <tr>
          <td>${escapeHtml(purpose)}</td>
          <td>${columns.length ? columns.map((column) => `<code>${escapeHtml(column)}</code>`).join(" ") : "-"}</td>
          <td>${escapeHtml(status)}</td>
        </tr>
      `,
    )
    .join("");
}

function updateDataUseStatus(message, status = "idle") {
  dataUseStatus.textContent = message;
  dataUseStatus.dataset.status = status;
}

function findDatetimeColumn(headers) {
  return headers.find((header) => /^(datetime|date_time|timestamp|time|date)$/i.test(header.trim())) || "";
}

function findStationColumns(headers) {
  const stationSet = new Set();
  const columns = [];

  headers.forEach((header) => {
    const normalized = header.toLowerCase();
    if (!/(aqi|pm2?\.?5?|pm25|pm_25)/i.test(normalized)) return;

    const station = stations.find((item) => {
      const shortName = item.shortName.toLowerCase();
      return normalized.endsWith(`_${shortName}`) || normalized.includes(`_${shortName}_`) || normalized.includes(`sensor_${shortName}`);
    });

    if (station) {
      stationSet.add(station.shortName);
      columns.push(header);
    }
  });

  return { stations: Array.from(stationSet).sort(), columns };
}

function findFeatureGroups(headers) {
  const groups = {
    targets: [],
    weather: [],
    service: [],
  };

  headers.forEach((header) => {
    const normalized = header.toLowerCase();
    if (/(aqi|pm2?\.?5?|pm25|pm_25)/i.test(normalized)) {
      groups.targets.push(header);
    } else if (/(temp|humid|pressure|wind|precip|rain|dew|visibility|radiation)/i.test(normalized)) {
      groups.weather.push(header);
    } else if (/(heating|season|hour|day|month|weekday)/i.test(normalized)) {
      groups.service.push(header);
    }
  });

  return groups;
}

function countMissingCells(rows, headers) {
  return rows.reduce((total, row) => {
    return total + headers.filter((header) => String(row[header] ?? "").trim() === "").length;
  }, 0);
}

function countLargeDatetimeGaps(datetimes, maxGapHours) {
  if (datetimes.length < 2) return 0;

  const sorted = datetimes.map((date) => date.getTime()).sort((left, right) => left - right);
  let count = 0;

  for (let index = 1; index < sorted.length; index += 1) {
    const gapHours = (sorted[index] - sorted[index - 1]) / 36e5;
    if (gapHours > maxGapHours) count += 1;
  }

  return count;
}

function parseCsvDate(value) {
  if (!value) return null;
  const normalized = String(value).trim().replace(" ", "T");
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} КБ`;
  return `${(bytes / 1024 / 1024).toFixed(1)} МБ`;
}

stationList.addEventListener("change", (event) => {
  if (event.target.matches('input[name="stations"]')) {
    updateStationSelection("черновик");
  }
});

sortStationsButton.addEventListener("click", () => {
  const rows = Array.from(stationList.querySelectorAll(".station-row"));
  const selectedRows = rows.filter((row) => row.querySelector("input").checked);
  const unselectedRows = rows.filter((row) => !row.querySelector("input").checked);

  [...selectedRows, ...unselectedRows].forEach((row) => stationList.append(row));
  updateStationSelection("готово");
});

goToTrainingButton.addEventListener("click", () => {
  if (!ensureStationsSelected()) return;
  updateRouteContext();
  showPage("training");
});

goToDataButton?.addEventListener("click", () => {
  showPage("data");
});

dataGoToTrainingButton?.addEventListener("click", () => {
  if (!ensureStationsSelected()) return;
  updateRouteContext();
  showPage("training");
});

dataCsvInput?.addEventListener("change", handleDataCsvChange);

useDataFileButton?.addEventListener("click", () => {
  if (!pendingCsvDataset) return;
  const { rows, name, id, datetimeColumn } = pendingCsvDataset;
  setActiveDataset(rows, name, datetimeColumn, id);
  updateDataUseStatus(`Источник предпросмотра и нового обучения: ${name}.`, "ready");
});

goToForecastButton.addEventListener("click", async () => {
  if (!ensureStationsSelected()) return;
  await loadServerModels();
  updateRouteContext();
  renderForecastModels();
  showPage("forecast");
});

forecastToTrainingButton.addEventListener("click", () => {
  updateRouteContext();
  showPage("training");
});

trainForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const period = getSelectedSharedPeriod();
  if (!period.hasOverlap) {
    selectedStationNames.textContent = "У выбранных датчиков нет общего периода данных. Измените набор датчиков.";
    return;
  }

  updateTrainingSplit();
  const payload = buildTrainingPayload();
  lastServerTrainingModel = null;
  trainingResults = null;
  modelSaveStatus.textContent = "";

  try {
    await runTrainingOnServer(payload);
  } catch (error) {
    trainingRunPanel.hidden = false;
    trainingRunStatus.textContent = "ошибка";
    trainingLog.textContent += `\nОшибка обучения: ${error.message}\n`;
  }
});

toggleBalanceChartsButton.addEventListener("click", () => {
  const isHidden = extraBalanceCharts.hidden;
  extraBalanceCharts.hidden = !isHidden;
  toggleBalanceChartsButton.textContent = isHidden ? "Скрыть остальные датчики ↑" : "Показать остальные датчики ↓";
});

saveModelAndForecastButton.addEventListener("click", () => {
  const model = lastServerTrainingModel;
  if (!model) return;
  modelSaveStatus.textContent = `Модель сохранена: ${model.name}`;
  updateRouteContext();
  renderForecastModels(model.id);
  showPage("forecast");
});

trainingBackToMapButton.addEventListener("click", () => {
  showPage("overview");
});

forecastForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const payload = buildForecastPayload();
  if (forecastSubmit.disabled || !payload.modelId) return;
  forecastResultsPanel.hidden = true;
  forecastSubmit.disabled = true;
  setRunningState("forecast_aqi", payload);

  try {
    const data = await runForecast(payload);
    renderForecastResults(data);
    setDoneState(data);
    if (payload.forecastDateMode !== "selected") {
      forecastStartInput.value = String(data.forecastDatetime).replace(" ", "T").slice(0, 16);
    }
  } catch (error) {
    if (statusValue) statusValue.textContent = "ошибка";
    renderForecastCheck("warning", [{ label: "Ошибка прогноза", value: error.message }]);
  } finally {
    forecastSubmit.disabled = false;
  }
});

forecastForm.addEventListener("change", () => {
  updateForecastAvailability();
});

forecastStartInput.addEventListener("input", updateForecastAvailability);

[periodStartInput, periodEndInput, trainPercentInput].forEach((input) => {
  input.addEventListener("change", () => {
    updateTrainingSplit();
    renderTrainingPreview();
  });
});

updateStationSelection("черновик");
updateTrainingSplit();
updateRouteContext();

function renderStations() {
  stationList.innerHTML = stations
    .map((station) => {
      return `
        <label class="station-row" data-sensor="${station.sensor}" data-location="${station.location}" data-id="${station.id}" data-lat="${station.lat}" data-lng="${station.lng}">
          <input type="checkbox" name="stations" value="${station.sensor}" />
          <span class="station-code">${station.sensor}</span>
          <span class="station-location">${station.location}</span>
          <span class="station-id">${station.id || "ID не указан"}</span>
        </label>
      `;
    })
    .join("");

}

function initCityMap() {
  if (!window.L) {
    cityMapElement.classList.add("map-unavailable");
    cityMapElement.textContent = "Карта недоступна. Проверьте подключение к интернету для загрузки OpenStreetMap.";
    return;
  }

  cityMap = L.map("cityMap", {
    zoomControl: true,
    scrollWheelZoom: true,
  }).setView([42.8746, 74.5698], 12);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap",
  }).addTo(cityMap);

  stations.forEach((station) => {
    const marker = L.marker([station.lat, station.lng], {
      title: `${station.sensor} - ${station.location}`,
      icon: createStationIcon(station.shortName, false),
    }).addTo(cityMap);

    marker.bindPopup(`
      <strong>${station.sensor}</strong><br>
      ${station.location}<br>
      ${station.id || "ID не указан"}
    `);

    marker.on("click", () => {
      toggleStation(station.sensor);
    });

    stationMarkers.set(station.sensor, marker);
  });
}

function createStationIcon(label, selected) {
  return L.divIcon({
    className: "",
    html: `<span class="map-marker${selected ? " selected" : ""}">${label}</span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -14],
  });
}

function toggleStation(sensor) {
  const row = getStationRow(sensor);
  const checkbox = row?.querySelector("input");

  if (!checkbox) return;

  checkbox.checked = !checkbox.checked;
  updateStationSelection("черновик");
}

function showPage(pageId) {
  pages.forEach((page) => {
    page.classList.toggle("active", page.id === pageId);
  });

  navItems.forEach((item) => {
    item.classList.toggle("active", item.dataset.page === pageId);
  });

  if (pageId === "report") {
    loadReports(currentReportKind);
  }
}

function updateRouteContext() {
  const selectedStations = getSelectedStations();
  const label = selectedStations.length
    ? `${getSelectedGroupKey()} (${selectedStations.map((station) => station.sensor).join(", ")})`
    : "Датчики не выбраны";

  trainingGroupSummary.textContent = label;
  forecastGroupSummary.textContent = label;
  renderTrainingPreview();
}

function ensureStationsSelected() {
  if (getSelectedStations().length) return true;

  selectedStationNames.textContent = "Сначала выберите хотя бы один датчик на карте или в списке.";
  stationSortStatus.textContent = "требуется выбор";
  return false;
}

function getSelectedGroupKey() {
  return getSelectedStations()
    .map((station) => station.sensor.replace("SENSOR ", ""))
    .sort()
    .join("");
}

function getTrainingSensorCodes() {
  const selected = getSelectedStations().map((station) => station.sensor.replace("SENSOR ", ""));
  return selected;
}

function getModelsForSelectedGroup() {
  const groupKey = getSelectedGroupKey();

  if (!groupKey) return [];

  return trainedModels
    .filter((model) => model.groupKey === groupKey)
    .sort((left, right) => getModelSortTime(right) - getModelSortTime(left));
}

function getModelSortTime(model) {
  const value = model.trainedAt || model.createdAt || model.id || "";
  const timestamp = Date.parse(String(value).replace("Z", "+00:00"));

  if (!Number.isNaN(timestamp)) {
    return timestamp;
  }

  const idMatch = String(model.id || "").match(/(\d{8}T\d{6})/);
  if (!idMatch) return 0;

  const [datePart, timePart] = idMatch[1].split("T");
  return Date.parse(
    `${datePart.slice(0, 4)}-${datePart.slice(4, 6)}-${datePart.slice(6, 8)}T${timePart.slice(0, 2)}:${timePart.slice(2, 4)}:${timePart.slice(4, 6)}`,
  );
}

async function loadServerModels() {
  modelListError = "";
  try {
    const response = await fetch(`${API_BASE_URL}/models`, {
      cache: "no-store",
      credentials: "same-origin",
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const models = await response.json();
    trainedModels.splice(0, trainedModels.length, ...models.map(formatServerModel));
  } catch (error) {
    modelListError = `Не удалось загрузить модели: ${error.message}`;
  }
}

function upsertTrainedModel(model) {
  const existingIndex = trainedModels.findIndex((item) => item.id === model.id);
  if (existingIndex >= 0) {
    trainedModels[existingIndex] = { ...trainedModels[existingIndex], ...model };
  } else {
    trainedModels.unshift(model);
  }
}

function formatServerModel(model) {
  const sensors = model.sensors || [];
  const window = model.passport?.window || {};
  const periodParts = String(model.train_period || "").split(" - ");

  return {
    id: model.id,
    groupKey: model.group_key || sensors.join(""),
    name: model.name || `STGAT-TCN ${sensors.join("")}`,
    description: model.description || "",
    passport: model.passport || {},
    type: model.model_type || "STGAT-TCN",
    trainedAt: formatModelCreatedAt(model.created_at),
    trainPeriod:
      periodParts.length === 2
        ? `${formatIsoDate(periodParts[0])} - ${formatIsoDate(periodParts[1])}`
        : model.train_period || "-",
    metrics: {
      accuracy: formatMetricValue(model.metrics?.accuracy),
      macroF1: formatMetricValue(model.metrics?.macroF1),
      weightedF1: formatMetricValue(model.metrics?.weightedF1),
    },
    sensors,
    horizonSteps: window.predHorizon,
    horizonHours: window.predHorizon * window.timeStepHours,
    seqLen: window.seqLen,
    stepHours: window.timeStepHours,
    testStart: model.passport?.data?.testStart,
  };
}

function formatModelCreatedAt(value) {
  if (!value) return "-";
  const date = new Date(value.replace("Z", "+00:00"));
  if (Number.isNaN(date.getTime())) return value.slice(0, 10);
  return toInputDate(date);
}

function renderForecastModels(preferredModelId = null) {
  const models = getModelsForSelectedGroup();

  forecastModelList.innerHTML = "";
  forecastModelsEmpty.hidden = models.length > 0;
  forecastControls.hidden = models.length === 0;
  forecastSubmit.hidden = models.length === 0;
  forecastResultsPanel.hidden = true;

  if (!models.length) {
    forecastModelsEmpty.querySelector("p").textContent =
      modelListError || "Для этой группы пока нет сохранённых моделей.";
    forecastDataAvailability.textContent = "";
    return;
  }

  forecastModelList.innerHTML = models
    .map((model, index) => {
      const metricsLabel = formatModelMetrics(model);
      return `
        <div class="model-row">
          <label class="model-choice">
            <input type="radio" name="forecastModelId" value="${model.id}" ${model.id === preferredModelId || (!preferredModelId && index === 0) ? "checked" : ""} />
            <span>
              <strong>${escapeHtml(model.name)}</strong>
              <small>${model.type}, обучена ${formatIsoDate(model.trainedAt)}, период: ${model.trainPeriod}</small>
              ${model.description ? `<small class="model-description">${escapeHtml(model.description)}</small>` : ""}
            </span>
          </label>
          <span class="model-metrics">${metricsLabel}</span>
          <button class="link-button model-details-toggle" type="button" data-model-id="${model.id}">Подробнее</button>
          <div class="model-passport" id="model-passport-${model.id}" hidden>
            ${renderModelPassport(model)}
          </div>
        </div>
      `;
    })
    .join("");

  forecastModelList.querySelectorAll(".model-details-toggle").forEach((button) => {
    button.addEventListener("click", () => {
      const passport = document.getElementById(`model-passport-${button.dataset.modelId}`);
      if (!passport) return;
      passport.hidden = !passport.hidden;
      button.textContent = passport.hidden ? "Подробнее" : "Скрыть";
    });
  });

  updateForecastAvailability();
}

function renderModelPassport(model) {
  const passport = model.passport || {};
  const rows = [
    ["Станции", (passport.stations || []).join(", ") || model.groupKey],
    ["Период", formatPassportPeriod(passport.period) || model.trainPeriod],
    ["Train/Test", formatTrainTest(passport.period)],
    ["Окно", formatWindow(passport.window)],
    ["Обучение", formatTrainingParams(passport.training)],
    ["Архитектура", formatModelParams(passport.model)],
    ["Граф", formatGraphParams(passport.graph)],
    ["Loss", formatLossParams(passport.loss)],
    ["Признаки", formatFeatures(passport.features)],
    ["Размер выборок", formatDataParams(passport.data)],
  ].filter(([, value]) => value && value !== "-");

  if (!rows.length) {
    return `<p class="muted">Паспорт параметров недоступен для этой модели.</p>`;
  }

  return `
    <dl>
      ${rows.map(([label, value]) => `<div><dt>${label}</dt><dd>${escapeHtml(String(value))}</dd></div>`).join("")}
    </dl>
  `;
}

function formatPassportPeriod(period) {
  if (!period) return "";
  return `${period.start || "-"} - ${period.end || "-"}`;
}

function formatTrainTest(period) {
  if (!period) return "";
  return `${formatNumber(period.trainPercent)}% / ${formatNumber(period.testPercent)}%`;
}

function formatWindow(window) {
  if (!window) return "";
  return `seq=${window.seqLen}, horizon=${window.predHorizon}, шаг=${window.timeStepHours} ч., история=${window.historyHours} ч., прогноз=${window.horizonHours} ч.`;
}

function formatTrainingParams(training) {
  if (!training) return "";
  return `epochs=${training.epochs}, batch=${training.batchSize}, lr=${training.learningRate}, min_lr=${training.minLr}, F1 every=${training.f1CheckEvery}`;
}

function formatModelParams(model) {
  if (!model) return "";
  return `GAT hidden=${model.gatHidden}, heads=${model.gatHeads}, TCN hidden=${model.tcnHidden}, kernel=${model.tcnKernel}, dropout=${model.dropout}`;
}

function formatGraphParams(graph) {
  if (!graph) return "";
  return `${graph.useWeightedGraph ? "взвешенный" : "невзвешенный"}, threshold=${graph.distanceThresholdKm} км`;
}

function formatLossParams(loss) {
  if (!loss) return "";
  return `Focal gamma=${loss.focalGamma}, weights=${loss.classWeightMode}, max=${loss.maxClassWeight}`;
}

function formatFeatures(features) {
  if (!features) return "";
  return (features.selected || features.nodeFeatureCols || []).join(", ");
}

function formatDataParams(data) {
  if (!data) return "";
  return `train=${data.trainSize}, test=${data.testSize}`;
}

function formatNumber(value) {
  if (value === undefined || value === null || value === "") return "-";
  return Number.isFinite(Number(value)) ? Number(value).toFixed(0) : String(value);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatMetricValue(value) {
  if (value === undefined || value === null || value === "") return "-";
  return Number.isFinite(Number(value)) ? Number(value).toFixed(4) : String(value);
}

function renderTrainingPreview() {
  const sensors = getTrainingSensorCodes();
  const [primarySensor, ...otherSensors] = sensors;

  primaryBalanceChart.innerHTML = primarySensor
    ? renderClassBalanceChart(primarySensor)
    : '<p class="muted">Выберите станцию для предпросмотра данных.</p>';
  extraBalanceCharts.innerHTML = otherSensors.map((sensor) => renderClassBalanceChart(sensor)).join("");
  extraBalanceCharts.hidden = true;
  toggleBalanceChartsButton.textContent = otherSensors.length ? "Показать остальные датчики ↓" : "Нет других датчиков";
  toggleBalanceChartsButton.disabled = otherSensors.length === 0;
}

async function loadMeteoDataset() {
  try {
    const response = await fetch(`${API_BASE_URL}/datasets/default.csv`, { credentials: "same-origin" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const rows = parseCsv(await response.text());
    if (!activeDatasetId) setActiveDataset(rows, "Основной серверный CSV", "datetime", null);
  } catch (error) {
    if (!activeDatasetId) {
      updateDataUseStatus(`Основной CSV недоступен: ${error.message}`, "warning");
      updateStationSelection("данные недоступны");
    }
  }
}

function setActiveDataset(rows, name, datetimeColumn, id) {
  meteoRows = rows.map((row) => ({ ...row, datetime: row[datetimeColumn] }));
  isMeteoDataLoaded = meteoRows.length > 0;
  activeCsvDatasetName = name;
  activeDatasetId = id;
  stationPeriods = new Map();
  for (const row of meteoRows) {
    const time = parseCsvDate(row.datetime);
    if (!time || Number.isNaN(time.getTime())) continue;
    const day = toInputDate(time);
    for (const { shortName } of stations) {
      if (readAqi(row, shortName) === null) continue;
      const period = stationPeriods.get(shortName);
      if (!period) stationPeriods.set(shortName, { start: day, end: day });
      else {
        if (day < period.start) period.start = day;
        if (day > period.end) period.end = day;
      }
    }
  }
  periodStartInput.value = "";
  periodEndInput.value = "";
  updateStationSelection("Источник данных обновлён");
}

function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/);
  if (!lines.length) return [];

  const delimiter = detectCsvDelimiter(lines[0]);
  const headers = splitCsvLine(lines[0], delimiter).map((header) => header.trim());

  return lines.slice(1).map((line) => {
    const values = splitCsvLine(line, delimiter);
    return headers.reduce((row, header, index) => {
      row[header] = values[index] ?? "";
      return row;
    }, {});
  });
}

function detectCsvDelimiter(headerLine) {
  const commaCount = splitCsvLine(headerLine, ",").length;
  const semicolonCount = splitCsvLine(headerLine, ";").length;
  return semicolonCount > commaCount ? ";" : ",";
}

function splitCsvLine(line, delimiter = ",") {
  const values = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    const next = line[i + 1];

    if (char === '"' && next === '"') {
      current += '"';
      i += 1;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === delimiter && !inQuotes) {
      values.push(current);
      current = "";
    } else {
      current += char;
    }
  }

  values.push(current);
  return values;
}

function readAqi(row, sensor) {
  const value = row[`aqi_${sensor}`]?.trim();
  if (!value) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function isInTrainingPeriod(row) {
  const time = parseCsvDate(row.datetime);
  if (!time) return false;
  const day = toInputDate(time);
  return (!periodStartInput.value || day >= periodStartInput.value)
    && (!periodEndInput.value || day <= periodEndInput.value);
}

function getClassBalance(sensor) {
  const counts = [0, 0, 0, 0];
  for (const row of meteoRows) {
    if (!isInTrainingPeriod(row)) continue;
    const value = readAqi(row, sensor);
    if (value !== null) counts[aqiToClass(value)] += 1;
  }
  return counts;
}

function getAqiSeries(sensor) {
  if (!isMeteoDataLoaded) return null;

  const rows = meteoRows
    .filter(isInTrainingPeriod)
    .map((row) => ({
      value: readAqi(row, sensor),
      datetime: row.datetime || "",
    }))
    .filter((row) => Number.isFinite(row.value));

  if (!rows.length) return null;

  const maxPoints = 900;
  const step = Math.max(Math.floor(rows.length / maxPoints), 1);
  const sampled = rows.filter((_, index) => index % step === 0).slice(0, maxPoints);
  return {
    values: sampled.map((row) => row.value),
    datetimes: sampled.map((row) => row.datetime),
  };
}

function aqiToClass(value) {
  if (value <= 50) return 0;
  if (value <= 100) return 1;
  if (value <= 150) return 2;
  return 3;
}

async function runTrainingOnServer(payload) {
  renderTrainingPreview();
  trainingRunPanel.hidden = false;
  trainingResultsPanel.hidden = true;
  testResultsPanel.hidden = true;
  trainingRunStatus.textContent = "запуск";
  trainingProgressBar.style.width = "0%";
  trainingLog.textContent = "Отправка задачи обучения на сервер...\n";

  const response = await fetch(`${API_BASE_URL}/training/runs`, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(buildServerTrainingRequest(payload)),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HTTP ${response.status}: ${errorText}`);
  }

  const created = await response.json();
  trainingLog.textContent += `run_id: ${created.run_id}\nstatus: ${created.status}\n`;
  await pollTrainingRun(created.run_id);
}

async function pollTrainingRun(runId) {
  let lastEventCount = 0;

  for (let attempt = 0; attempt < 720; attempt += 1) {
    await delay(2500);
    const response = await fetch(`${API_BASE_URL}/training/runs/${runId}`, {
      credentials: "same-origin",
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }

    const run = await response.json();
    trainingRunStatus.textContent = run.status === "completed" ? "готово" : run.status;
    trainingProgressBar.style.width = `${run.progress || 0}%`;

    const newEvents = (run.events || []).slice(lastEventCount);
    newEvents.forEach((event) => {
      trainingLog.textContent += `[${event.level}] ${event.message}\n`;
    });
    lastEventCount = (run.events || []).length;

    if (run.status === "completed") {
      trainingLog.textContent += "\nОбучение завершено на сервере.\n";
      applyServerTrainingResults(run);
      return;
    }

    if (run.status === "failed") {
      throw new Error(run.error || "Training failed");
    }
  }

  throw new Error("Timeout while waiting for training run");
}

function applyServerTrainingResults(run) {
  const metrics = run.metrics || {};
  const request = run.request || {};
  const matrix = metrics.confusion_matrix || [];
  trainingResults = {
    result: {
      bestEpoch: metrics.best_epoch ?? "—",
      bestTrainMacroF1: formatMetricValue(metrics.best_train_macro_f1),
      bestTrainLoss: formatMetricValue(metrics.best_train_loss),
      saveReason: metrics.save_reason || "—",
    },
    history: {
      epochs: metrics.history?.epoch || [],
      loss: metrics.history?.loss || [],
      macroF1: metrics.history?.train_macro_f1 || [],
      lr: metrics.history?.lr || [],
    },
    test: {
      loss: formatMetricValue(metrics.test_loss),
      accuracy: formatMetricValue(metrics.accuracy),
      macroF1: formatMetricValue(metrics.macro_f1),
      weightedF1: formatMetricValue(metrics.weighted_f1),
      confusionMatrix: matrix,
      support: metrics.test_size ?? "—",
      stationMetrics: metrics.per_station_metrics || [],
      realClassDistribution: metrics.real_class_distribution || deriveTrueDistribution(matrix) || [],
      predictedClassDistribution: metrics.predicted_class_distribution || derivePredictedDistribution(matrix) || [],
      predictionSamples: metrics.prediction_samples || [],
    },
  };

  lastServerTrainingModel = formatServerModel({
    id: run.model_id,
    group_key: [...(request.sensors || [])].sort().join(""),
    name: request.modelName,
    description: request.modelDescription,
    passport: buildClientModelPassport(request, metrics),
    model_type: "STGAT-TCN",
    sensors: request.sensors,
    train_period: `${request.periodStart || ""} - ${request.periodEnd || ""}`,
    metrics: { accuracy: metrics.accuracy, macroF1: metrics.macro_f1, weightedF1: metrics.weighted_f1 },
    created_at: run.finished_at || run.updated_at,
  });
  upsertTrainedModel(lastServerTrainingModel);
  reportCache.training = [];
  renderTrainingResults();
  renderTestResults();
  trainingResultsPanel.hidden = false;
  testResultsPanel.hidden = false;
  modelSaveStatus.textContent = `Модель сохранена: ${lastServerTrainingModel.name}`;
}

function buildClientModelPassport(request, metrics) {
  const sensors = request.sensors || getTrainingSensorCodes();
  return {
    stations: sensors,
    groupKey: sensors.join(""),
    period: {
      start: request.periodStart,
      end: request.periodEnd,
      trainPercent: request.trainPercent,
      testPercent: 100 - Number(request.trainPercent || 0),
    },
    window: {
      seqLen: request.seqLen,
      predHorizon: request.predHorizon,
      timeStepHours: request.timeStepHours,
      historyHours: Number(request.seqLen || 0) * Number(request.timeStepHours || 0),
      horizonHours: Number(request.predHorizon || 0) * Number(request.timeStepHours || 0),
    },
    training: {
      epochs: request.epochs,
      batchSize: request.batchSize,
      learningRate: request.learningRate,
      minLr: request.minLr,
      f1CheckEvery: request.f1CheckEvery,
    },
    model: {
      gatHidden: request.gatHidden,
      gatHeads: request.gatHeads,
      tcnHidden: request.tcnHidden,
      tcnKernel: request.tcnKernel,
      dropout: request.dropout,
    },
    graph: {
      useWeightedGraph: request.useWeightedGraph,
      distanceThresholdKm: request.distanceThresholdKm,
    },
    loss: {
      focalGamma: request.focalGamma,
      classWeightMode: request.classWeightMode,
      maxClassWeight: request.maxClassWeight,
    },
    features: {
      selected: request.features || [],
    },
    data: {
      trainSize: metrics.train_size,
      testSize: metrics.test_size,
      testStart: metrics.test_start,
      datasetId: request.datasetId,
    },
    metrics: {
      accuracy: metrics.accuracy,
      macroF1: metrics.macro_f1,
      weightedF1: metrics.weighted_f1,
      testLoss: metrics.test_loss,
      bestEpoch: metrics.best_epoch,
      saveReason: metrics.save_reason,
    },
  };
}

function deriveTrueDistribution(confusionMatrix) {
  if (!Array.isArray(confusionMatrix)) return null;
  return confusionMatrix.map((row) => row.reduce((sum, value) => sum + Number(value || 0), 0));
}

function derivePredictedDistribution(confusionMatrix) {
  if (!Array.isArray(confusionMatrix) || !confusionMatrix.length) return null;
  return confusionMatrix[0].map((_, colIndex) =>
    confusionMatrix.reduce((sum, row) => sum + Number(row[colIndex] || 0), 0),
  );
}

function renderTrainingResults() {
  trainingMetricsGrid.innerHTML = [
    metricTile("Лучшая эпоха", trainingResults.result.bestEpoch),
    metricTile("Train Macro-F1", trainingResults.result.bestTrainMacroF1),
    metricTile("Best train loss", trainingResults.result.bestTrainLoss),
    metricTile("Сохранение", trainingResults.result.saveReason),
  ].join("");

  trainingCurvesChart.innerHTML = renderTrainingCurvesChart();
}

function renderTestResults() {
  const test = trainingResults.test;

  testMetricsGrid.innerHTML = [
    metricTile("Test loss", test.loss),
    metricTile("Accuracy", test.accuracy),
    metricTile("Macro-F1", test.macroF1),
    metricTile("Weighted-F1", test.weightedF1),
  ].join("");

  testReportText.textContent = [
    `Результаты на тестовой выборке (${test.support} примеров)`,
    `Loss: ${test.loss}`,
    `Accuracy: ${test.accuracy}`,
    `Macro-F1: ${test.macroF1}`,
    `Weighted-F1: ${test.weightedF1}`,
    "",
    "Матрица ошибок:",
    ...test.confusionMatrix.map((row) => `[ ${row.map((value) => String(value).padStart(4, " ")).join(" ")} ]`),
    "",
    "Метрики по каждой станции:",
    ...test.stationMetrics.map((item) => `Станция ${item.sensor} -> Accuracy: ${item.accuracy.toFixed(4)} | Macro-F1: ${item.macroF1.toFixed(4)}`),
  ].join("\n");

  confusionMatrixChart.innerHTML = renderConfusionMatrix(test.confusionMatrix);
  stationMetricsChart.innerHTML = renderStationMetricsChart(test.stationMetrics);
  classDistributionChart.innerHTML = renderClassDistributionChart(test.realClassDistribution, test.predictedClassDistribution);
  predictionCompareChart.innerHTML = renderPredictionCompareChart(test.predictionSamples);
}

function renderClassBalanceChart(sensor) {
  const counts = getClassBalance(sensor);
  const max = Math.max(...counts);
  const total = counts.reduce((sum, value) => sum + value, 0);
  if (!total) return `<p class="muted">Для станции ${escapeHtml(sensor)} нет наблюдений AQI за выбранный период.</p>`;
  const summary = counts
    .map((count, index) => {
      const pct = ((count / total) * 100).toFixed(1);
      return `<div><span>Класс ${index}</span><strong>${count} (${pct}%)</strong></div>`;
    })
    .join("");

  return `
    <div class="balance-card">
      <div class="balance-summary">
        <h4>Станция ${sensor}</h4>
        <p class="muted">Источник: ${escapeHtml(activeCsvDatasetName)}</p>
        ${summary}
      </div>
      <div class="balance-charts">
        ${renderAqiSeriesChart(sensor)}
        ${renderClassDistributionMiniChart(counts, max)}
      </div>
    </div>
  `;
}

function renderAqiSeriesChart(sensor) {
  const series = getAqiSeries(sensor);
  const plot = { left: 58, top: 42, right: 560, bottom: 212 };

  if (!series) {
    return `
      <svg class="aqi-series-chart" viewBox="0 0 610 260" role="img" aria-label="aqi_${sensor} исходный ряд">
        <text x="305" y="24" text-anchor="middle" class="svg-title">aqi_${sensor} — исходный ряд</text>
        <text x="305" y="132" text-anchor="middle" class="svg-label">Нет данных для исходного ряда</text>
      </svg>
    `;
  }

  const values = series.values;
  const minValue = Math.min(0, ...values);
  const maxValue = Math.max(...values);
  const yMax = Math.ceil(maxValue / 50) * 50;
  const xFor = (index) => plot.left + (index / Math.max(values.length - 1, 1)) * (plot.right - plot.left);
  const yFor = (value) => plot.bottom - ((value - minValue) / Math.max(yMax - minValue, 1)) * (plot.bottom - plot.top);
  const points = values.map((value, index) => `${xFor(index).toFixed(1)},${yFor(value).toFixed(1)}`).join(" ");
  const yTicks = makeTicks(minValue, yMax, 5);
  const xTicks = makeIndexTicks(values.length, 5);
  const grid = [
    ...yTicks.map((tick) => `<line x1="${plot.left}" y1="${yFor(tick).toFixed(1)}" x2="${plot.right}" y2="${yFor(tick).toFixed(1)}" class="chart-grid"></line>`),
    ...xTicks.map((tick) => `<line x1="${xFor(tick).toFixed(1)}" y1="${plot.top}" x2="${xFor(tick).toFixed(1)}" y2="${plot.bottom}" class="chart-grid"></line>`),
  ].join("");
  const yLabels = yTicks
    .map((tick) => `<text x="50" y="${(yFor(tick) + 4).toFixed(1)}" text-anchor="end" class="svg-label">${formatAxisNumber(tick)}</text>`)
    .join("");
  const xLabels = xTicks
    .map((tick) => `<text x="${xFor(tick).toFixed(1)}" y="238" text-anchor="middle" class="svg-label">${formatSeriesDate(series.datetimes[tick])}</text>`)
    .join("");

  return `
    <svg class="aqi-series-chart" viewBox="0 0 610 260" role="img" aria-label="aqi_${sensor} исходный ряд">
      <text x="305" y="24" text-anchor="middle" class="svg-title">aqi_${sensor} — исходный ряд</text>
      ${grid}
      <line x1="${plot.left}" y1="${plot.bottom}" x2="${plot.right}" y2="${plot.bottom}" class="chart-axis"></line>
      <line x1="${plot.left}" y1="${plot.top}" x2="${plot.left}" y2="${plot.bottom}" class="chart-axis"></line>
      ${yLabels}
      ${xLabels}
      <polyline fill="none" stroke="#7fa6cc" stroke-width="1.8" points="${points}"></polyline>
      <text x="305" y="256" text-anchor="middle" class="svg-label">datetime</text>
    </svg>
  `;
}

function renderClassDistributionMiniChart(counts, max) {
  const bars = counts
    .map((count, index) => {
      const height = Math.max((count / Math.max(max, 1)) * 148, 7);
      const x = 72 + index * 78;
      const y = 198 - height;
      return `
        <rect x="${x}" y="${y}" width="44" height="${height}" fill="${classColors[index]}" rx="4"></rect>
        <text x="${x + 22}" y="${y - 8}" text-anchor="middle" class="svg-small">${count}</text>
        <text x="${x + 22}" y="222" text-anchor="middle" class="svg-label">${index}</text>
      `;
    })
    .join("");

  return `
    <svg class="class-distribution-chart" viewBox="0 0 380 260" role="img" aria-label="Распределение классов AQI">
      <text x="190" y="24" text-anchor="middle" class="svg-title">Распределение классов AQI</text>
      <line x1="48" y1="198" x2="340" y2="198" class="chart-axis"></line>
      ${bars}
    </svg>
  `;
}

function renderTrainingCurvesChart() {
  const { epochs, loss, macroF1, lr } = trainingResults.history;
  return `
    <div class="multi-chart">
      ${lineChart("Ошибка обучения", epochs, loss, "#4f7fb6", { yLabel: "Ошибка" })}
      ${lineChart("Macro-F1 на обучении", epochs, macroF1, "#5a9b4a", { yLabel: "Macro-F1", markers: true })}
      ${lineChart("Скорость обучения", epochs, lr, "#e47f2e", { yLabel: "LR", logY: true })}
    </div>
  `;
}

function renderConfusionMatrix(matrix) {
  const max = Math.max(...matrix.flat());
  const cells = matrix
    .map((row, y) =>
      row
        .map((value, x) => {
          const opacity = 0.18 + (value / max) * 0.76;
          return `
            <rect x="${80 + x * 64}" y="${42 + y * 46}" width="62" height="44" fill="#3b7a57" opacity="${opacity.toFixed(2)}"></rect>
            <text x="${111 + x * 64}" y="${69 + y * 46}" text-anchor="middle" class="svg-small">${value}</text>
          `;
        })
        .join(""),
    )
    .join("");

  return `
    <h4>Матрица ошибок</h4>
    <svg viewBox="0 0 380 250" role="img" aria-label="Матрица ошибок">
      <text x="80" y="24" class="svg-title">Predicted label</text>
      <text x="16" y="138" class="svg-title" transform="rotate(-90 16 138)">True label</text>
      ${cells}
      ${[0, 1, 2, 3].map((label, index) => `<text x="${111 + index * 64}" y="238" text-anchor="middle" class="svg-label">${label}</text>`).join("")}
      ${[0, 1, 2, 3].map((label, index) => `<text x="58" y="${69 + index * 46}" text-anchor="middle" class="svg-label">${label}</text>`).join("")}
    </svg>
  `;
}

function renderStationMetricsChart(metrics) {
  const max = 1;
  const bars = metrics
    .map((item, index) => {
      const x = 58 + index * 48;
      const accHeight = item.accuracy * 150;
      const f1Height = item.macroF1 * 150;
      return `
        <rect x="${x}" y="${190 - accHeight}" width="16" height="${accHeight}" fill="#4f7fb6"></rect>
        <rect x="${x + 18}" y="${190 - f1Height}" width="16" height="${f1Height}" fill="#d98734"></rect>
        <text x="${x + 17}" y="210" text-anchor="middle" class="svg-label">${item.sensor}</text>
      `;
    })
    .join("");

  return `
    <h4>Метрики по станциям</h4>
    <svg viewBox="0 0 380 240" role="img" aria-label="Метрики по станциям">
      <line x1="42" y1="190" x2="350" y2="190" stroke="#d8ded8"></line>
      <text x="294" y="24" class="svg-label">Accuracy</text>
      <rect x="270" y="15" width="16" height="10" fill="#4f7fb6"></rect>
      <text x="294" y="42" class="svg-label">Macro-F1</text>
      <rect x="270" y="33" width="16" height="10" fill="#d98734"></rect>
      ${bars}
      <text x="42" y="43" class="svg-label">${max.toFixed(1)}</text>
    </svg>
  `;
}

function renderClassDistributionChart(realValues, predictedValues) {
  const max = Math.max(...realValues, ...predictedValues);
  const bars = realValues
    .map((real, index) => {
      const predicted = predictedValues[index];
      const x = 58 + index * 70;
      const realHeight = (real / max) * 140;
      const predHeight = (predicted / max) * 140;
      return `
        <rect x="${x}" y="${180 - realHeight}" width="22" height="${realHeight}" fill="#4f7fb6"></rect>
        <rect x="${x + 24}" y="${180 - predHeight}" width="22" height="${predHeight}" fill="#d98734"></rect>
        <text x="${x + 23}" y="202" text-anchor="middle" class="svg-label">${index}</text>
      `;
    })
    .join("");

  return `
    <h4>Реальные и предсказанные классы</h4>
    <svg viewBox="0 0 380 230" role="img" aria-label="Сравнение распределения классов">
      <line x1="42" y1="180" x2="340" y2="180" stroke="#d8ded8"></line>
      ${bars}
      <rect x="230" y="18" width="14" height="10" fill="#4f7fb6"></rect><text x="250" y="27" class="svg-label">Реальные</text>
      <rect x="230" y="36" width="14" height="10" fill="#d98734"></rect><text x="250" y="45" class="svg-label">Прогноз</text>
    </svg>
  `;
}

function renderPredictionCompareChart(samples = []) {
  if (!samples.length) {
    return `
      <h4>Реальные и предсказанные классы</h4>
      <div class="empty-state">Сервер не вернул последовательность true/pred для этого запуска.</div>
    `;
  }

  const plot = { left: 58, top: 52, right: 900, bottom: 418 };
  const rowGap = 82;
  const classStep = 16;
  const maxPoints = Math.max(...samples.map((item) => Math.max(item.true?.length || 0, item.predicted?.length || 0)), 1);
  const xFor = (index) => plot.left + (index / Math.max(maxPoints - 1, 1)) * (plot.right - plot.left);
  const lines = samples
    .map((item, index) => {
      const base = plot.bottom - index * rowGap;
      const truePoints = classSeriesPoints(item.true || [], base, xFor, classStep);
      const predictedPoints = classSeriesPoints(item.predicted || [], base, xFor, classStep);
      return `
        <line x1="${plot.left}" y1="${base}" x2="${plot.right}" y2="${base}" class="chart-grid"></line>
        <polyline points="${truePoints}" fill="none" stroke="${seriesColor(index)}" stroke-width="1.7"></polyline>
        <polyline points="${predictedPoints}" fill="none" stroke="${seriesColor(index)}" stroke-width="1.7" stroke-dasharray="6 4" opacity="0.82"></polyline>
        <text x="24" y="${base + 4}" class="svg-label">${item.sensor}</text>
      `;
    })
    .join("");
  const firstTimestamps = samples[0]?.timestamps || [];
  const tickIndexes = makeIndexTicks(maxPoints, 7);
  const xGrid = tickIndexes
    .map((index) => `<line x1="${xFor(index).toFixed(1)}" y1="${plot.top}" x2="${xFor(index).toFixed(1)}" y2="${plot.bottom + 18}" class="chart-grid"></line>`)
    .join("");
  const xLabels = tickIndexes
    .map((index) => `<text x="${xFor(index).toFixed(1)}" y="458" text-anchor="middle" class="svg-label">${firstTimestamps[index] || index + 1}</text>`)
    .join("");
  const legend = samples
    .map((item, index) => {
      const col = index % 3;
      const row = Math.floor(index / 3);
      const x = 70 + col * 145;
      const y = 500 + row * 22;
      return `
        <line x1="${x}" y1="${y}" x2="${x + 26}" y2="${y}" stroke="${seriesColor(index)}" stroke-width="2"></line>
        <text x="${x + 32}" y="${y + 4}" class="svg-label">${item.sensor} реальные</text>
        <line x1="${x}" y1="${y + 10}" x2="${x + 26}" y2="${y + 10}" stroke="${seriesColor(index)}" stroke-width="2" stroke-dasharray="6 4"></line>
        <text x="${x + 32}" y="${y + 14}" class="svg-label">${item.sensor} прогноз</text>
      `;
    })
    .join("");

  return `
    <h4>Реальные и предсказанные классы</h4>
    <svg class="prediction-compare-svg" viewBox="0 0 940 560" role="img" aria-label="Реальные и предсказанные классы">
      <text x="470" y="24" text-anchor="middle" class="svg-title">Сравнение реальных и предсказанных классов для test-выборки</text>
      ${xGrid}
      ${lines}
      <line x1="${plot.left}" y1="${plot.bottom + 18}" x2="${plot.right}" y2="${plot.bottom + 18}" class="chart-axis"></line>
      ${xLabels}
      ${legend}
    </svg>
  `;
}

function classSeriesPoints(values, baseY, xFor, classStep) {
  return values
    .map((value, index) => {
      const x = xFor(index);
      const y = baseY - (Number(value) - 1.5) * classStep;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

function seriesColor(index) {
  return ["#4f7fb6", "#57a357", "#d64d4d", "#8c6bb1", "#c7823a", "#7d7d7d"][index % 6];
}

function makeIndexTicks(length, count) {
  if (length <= 1) return [0];
  return Array.from({ length: Math.min(count, length) }, (_, index) =>
    Math.round(((length - 1) * index) / Math.max(Math.min(count, length) - 1, 1)),
  ).filter((value, index, array) => array.indexOf(value) === index);
}

function lineChart(title, xValues, yValues, color, options = {}) {
  const { logY = false, markers = false, yLabel = "" } = options;
  const series = yValues
    .map((value, index) => ({ rawValue: value, value: Number(value), index }))
    .filter((point) => point.rawValue !== null && point.rawValue !== undefined && point.rawValue !== "")
    .filter((point) => Number.isFinite(point.value));

  if (!series.length) {
    return `
      <svg viewBox="0 0 320 190" role="img" aria-label="${title}">
        <text x="20" y="22" class="svg-title">${title}</text>
        <text x="36" y="96" class="svg-label">Нет данных для графика</text>
      </svg>
    `;
  }

  const plot = { left: 54, top: 34, right: 300, bottom: 158 };
  const valueForScale = (value) => (logY ? Math.log10(Math.max(value, 1e-12)) : value);
  const scaledValues = series.map((point) => valueForScale(point.value));
  const rawMin = Math.min(...scaledValues);
  const rawMax = Math.max(...scaledValues);
  const pad = Math.max((rawMax - rawMin) * 0.08, logY ? 0.05 : 0.000001);
  const minY = rawMin - pad;
  const maxY = rawMax + pad;
  const maxIndex = Math.max((xValues?.length || yValues.length) - 1, 1);
  const xFor = (index) => plot.left + (index / maxIndex) * (plot.right - plot.left);
  const yFor = (value) => plot.bottom - ((valueForScale(value) - minY) / Math.max(maxY - minY, 0.000001)) * (plot.bottom - plot.top);
  const points = series
    .map((point) => {
      return `${xFor(point.index).toFixed(1)},${yFor(point.value).toFixed(1)}`;
    })
    .join(" ");
  const xTicks = makeTicks(0, maxIndex, 5).map((tick) => Math.round(tick));
  const yTicks = makeTicks(minY, maxY, 5);
  const grid = [
    ...xTicks.map((tick) => `<line x1="${xFor(tick).toFixed(1)}" y1="${plot.top}" x2="${xFor(tick).toFixed(1)}" y2="${plot.bottom}" class="chart-grid"></line>`),
    ...yTicks.map((tick) => `<line x1="${plot.left}" y1="${(plot.bottom - ((tick - minY) / Math.max(maxY - minY, 0.000001)) * (plot.bottom - plot.top)).toFixed(1)}" x2="${plot.right}" y2="${(plot.bottom - ((tick - minY) / Math.max(maxY - minY, 0.000001)) * (plot.bottom - plot.top)).toFixed(1)}" class="chart-grid"></line>`),
  ].join("");
  const xLabels = xTicks
    .map((tick) => `<text x="${xFor(tick).toFixed(1)}" y="176" text-anchor="middle" class="svg-label">${xValues?.[tick] ?? tick}</text>`)
    .join("");
  const yLabels = yTicks
    .map((tick) => {
      const y = plot.bottom - ((tick - minY) / Math.max(maxY - minY, 0.000001)) * (plot.bottom - plot.top);
      const label = logY ? formatPowerOfTen(tick) : formatAxisNumber(tick);
      return `<text x="48" y="${(y + 3).toFixed(1)}" text-anchor="end" class="svg-label">${label}</text>`;
    })
    .join("");
  const markerDots = markers
    ? series
        .map((point) => `<circle cx="${xFor(point.index).toFixed(1)}" cy="${yFor(point.value).toFixed(1)}" r="3" fill="${color}"></circle>`)
        .join("")
    : "";

  return `
    <svg viewBox="0 0 320 190" role="img" aria-label="${title}">
      <text x="20" y="22" class="svg-title">${title}</text>
      ${grid}
      <line x1="${plot.left}" y1="${plot.bottom}" x2="${plot.right}" y2="${plot.bottom}" class="chart-axis"></line>
      <line x1="${plot.left}" y1="${plot.top}" x2="${plot.left}" y2="${plot.bottom}" class="chart-axis"></line>
      ${xLabels}
      ${yLabels}
      <polyline points="${points}" fill="none" stroke="${color}" stroke-width="2"></polyline>
      ${markerDots}
      <text x="160" y="188" text-anchor="middle" class="svg-label">Эпоха</text>
      <text x="12" y="104" text-anchor="middle" class="svg-label" transform="rotate(-90 12 104)">${yLabel}</text>
    </svg>
  `;
}

function makeTicks(min, max, count) {
  if (count <= 1 || Math.abs(max - min) < 1e-12) return [min];
  return Array.from({ length: count }, (_, index) => min + ((max - min) * index) / (count - 1));
}

function formatAxisNumber(value) {
  const abs = Math.abs(value);
  if (abs >= 100) return value.toFixed(0);
  if (abs >= 1) return value.toFixed(2).replace(/\.?0+$/, "");
  return value.toFixed(3).replace(/\.?0+$/, "");
}

function formatPowerOfTen(value) {
  const exponent = Math.round(value);
  if (Math.abs(value - exponent) < 0.15) return `1e${exponent}`;
  return `1e${value.toFixed(1)}`;
}

function formatSeriesDate(value) {
  if (!value) return "";
  const date = parseDateTimeLocal(String(value).replace(" ", "T"));
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 10);
  const month = date.toLocaleString("en", { month: "short" });
  return date.getMonth() === 0 ? `${month} ${date.getFullYear()}` : month;
}

function metricTile(label, value, className = "") {
  return `<article class="metric-card ${className}"><span>${label}</span><strong>${value}</strong></article>`;
}

function getSelectedForecastModel() {
  const selectedModelInput = forecastForm.querySelector('input[name="forecastModelId"]:checked');

  if (!selectedModelInput) return null;

  return trainedModels.find((model) => model.id === selectedModelInput.value) || null;
}

function formatModelMetrics(model) {
  return `Accuracy ${model.metrics.accuracy} · Macro-F1 ${model.metrics.macroF1} · Weighted-F1 ${model.metrics.weightedF1}`;
}

function getForecastDateMode() {
  return forecastForm.querySelector('input[name="forecastDateMode"]:checked')?.value || "selected";
}

function configureForecastFields(model, mode) {
  forecastStartInput.disabled = mode !== "selected";
  forecastStartInput.required = mode === "selected";
  const testMode = forecastForm.querySelector('input[name="forecastDateMode"][value="test"]');
  testMode.disabled = !model?.testStart;
  const horizon = forecastForm.elements.forecastHorizon;
  const depth = forecastForm.elements.historyDepth;
  horizon.replaceChildren();
  depth.replaceChildren();
  if (!model || ![model.horizonHours, model.seqLen, model.stepHours].every((value) => value > 0)) return;
  horizon.add(new Option(`${model.horizonHours} ч.`, String(model.horizonHours)));
  depth.add(new Option(`${model.seqLen} наблюдений · шаг ${model.stepHours} ч.`, String(model.seqLen)));
}

function renderForecastCheck(status, rows) {
  forecastDataAvailability.className = `forecast-check ${status}`;
  forecastSubmit.disabled = status !== "ready";
  forecastDataAvailability.innerHTML = rows
    .map((row) => {
      return `
        <div>
          <span>${escapeHtml(row.label)}</span>
          <strong>${escapeHtml(row.value)}</strong>
        </div>
      `;
    })
    .join("");
}

function updateForecastAvailability() {
  const model = getSelectedForecastModel();
  let mode = getForecastDateMode();
  if (mode === "test" && !model?.testStart) {
    forecastForm.querySelector('input[name="forecastDateMode"][value="latest"]').checked = true;
    mode = "latest";
  }
  configureForecastFields(model, mode);
  if (!model || ![model.horizonHours, model.seqLen, model.stepHours].every((value) => value > 0)) {
    renderForecastCheck("warning", [{ label: "Статус", value: "Выберите сохранённую модель с параметрами окна." }]);
    return;
  }
  if (mode === "test") forecastStartInput.value = model.testStart.slice(0, 16);
  if (mode === "selected" && !forecastStartInput.value) {
    renderForecastCheck("warning", [{ label: "Статус", value: "Укажите дату прогноза." }]);
    return;
  }
  renderForecastCheck("ready", [
    { label: "История", value: `${model.seqLen} наблюдений с шагом ${model.stepHours} ч.` },
    { label: "Горизонт", value: `${model.horizonHours} ч.` },
    { label: "Проверка данных", value: "Сервер проверит наличие полного окна при построении прогноза." },
  ]);
}

function updateStationSelection(status) {
  const rows = Array.from(stationList.querySelectorAll(".station-row"));
  const selectedRows = rows.filter((row) => row.querySelector("input").checked);
  const selectedSensors = selectedRows.map((row) => row.dataset.sensor);
  const selectedNames = selectedRows.map((row) => {
    return `${row.dataset.sensor} - ${row.dataset.location}`;
  });
  const period = calculateSharedPeriod(selectedRows);
  const hasSelection = selectedRows.length > 0;

  rows.forEach((row) => {
    row.classList.toggle("selected", row.querySelector("input").checked);
  });

  stations.forEach((station) => {
    const marker = stationMarkers.get(station.sensor);

    if (!marker) return;

    marker.setIcon(createStationIcon(station.shortName, selectedSensors.includes(station.sensor)));
  });

  stationSummary.textContent = `Выбрано: ${selectedRows.length} из ${rows.length}`;
  selectedStationCount.textContent = selectedRows.length;
  stationSortStatus.textContent = status;
  selectedStationNames.textContent = selectedNames.length ? selectedNames.join(", ") : "Пока ничего не выбрано.";
  periodIntro.textContent = period.message;
  periodStart.textContent = period.hasOverlap ? formatDate(parseDate(period.start)) : "--.--.----";
  periodEnd.textContent = period.hasOverlap ? formatDate(parseDate(period.end)) : "--.--.----";
  limitedStations.textContent = period.limiters.length ? period.limiters.join(", ") : "нет";

  const isBlocked = hasSelection && !period.hasOverlap;
  goToTrainingButton.disabled = isBlocked;
  goToForecastButton.disabled = !hasSelection;
  trainForm.querySelector('button[type="submit"]').disabled = isBlocked;

  if (period.hasOverlap) {
    periodStartInput.disabled = false;
    periodEndInput.disabled = false;
    periodStartInput.min = period.start;
    periodStartInput.max = period.end;
    periodEndInput.min = period.start;
    periodEndInput.max = period.end;
    periodStartInput.value = clampInputDate(periodStartInput.value || period.start, period.start, period.end);
    periodEndInput.value = clampInputDate(periodEndInput.value || period.end, period.start, period.end);
    updateTrainingSplit();
  } else {
    periodStartInput.disabled = true;
    periodEndInput.disabled = true;
    trainPeriodPreview.textContent = "нет общего периода";
    testPeriodPreview.textContent = "нет общего периода";
  }
  updateRouteContext();
}

function calculateSharedPeriod(rows) {
  const selected = rows.map((row) => row.dataset.sensor.replace("SENSOR ", ""));
  const missing = selected.filter((sensor) => !stationPeriods.has(sensor));
  if (!selected.length || missing.length) {
    return {
      hasOverlap: false,
      limiters: missing,
      message: !selected.length ? "Выберите датчики." : "В выбранном CSV нет AQI для всех выбранных датчиков.",
    };
  }
  const start = selected.map((sensor) => stationPeriods.get(sensor).start).sort().at(-1);
  const end = selected.map((sensor) => stationPeriods.get(sensor).end).sort()[0];
  const limiters = selected.filter((sensor) => {
    const period = stationPeriods.get(sensor);
    return period.start === start || period.end === end;
  });
  return {
    start, end, limiters,
    hasOverlap: start <= end,
    message: start <= end ? "Общий период наблюдений AQI:" : "У выбранных датчиков нет общего периода.",
  };
}

function getSelectedSharedPeriod() {
  const selectedRows = Array.from(stationList.querySelectorAll(".station-row")).filter((row) => row.querySelector("input").checked);
  return calculateSharedPeriod(selectedRows);
}

function getStationRow(sensor) {
  return stationList.querySelector(`.station-row[data-sensor="${sensor}"]`);
}

function getSelectedStations() {
  return Array.from(stationList.querySelectorAll(".station-row"))
    .filter((row) => row.querySelector("input").checked)
    .map((row) => ({
      sensor: row.dataset.sensor,
      shortName: row.dataset.sensor.replace("SENSOR ", ""),
      location: row.dataset.location,
      id: row.dataset.id || null,
      lat: Number(row.dataset.lat),
      lng: Number(row.dataset.lng),
    }));
}

function buildTrainingPayload() {
  const formData = new FormData(trainForm);
  const payload = Object.fromEntries(formData.entries());
  payload.features = formData.getAll("features");
  payload.groupKey = getSelectedGroupKey();
  payload.stations = getSelectedStations();
  payload.testPercent = String(100 - Number(payload.trainPercent));
  return payload;
}

function buildServerTrainingRequest(payload) {
  const sensors = (payload.stations || getSelectedStations()).map((station) => station.shortName);

  return {
    sensors,
    groupKey: payload.groupKey,
    modelName: (payload.modelName || "").trim() || null,
    modelDescription: (payload.modelDescription || "").trim() || null,
    modelType: "STGAT-TCN",
    datasetId: activeDatasetId,
    periodStart: payload.periodStart,
    periodEnd: payload.periodEnd,
    trainPercent: Number(payload.trainPercent || 80),
    seqLen: Number(payload.seqLen || 16),
    predHorizon: Number(payload.predHorizon || 4),
    timeStepHours: Number(payload.timeStepHours || 3),
    batchSize: Number(payload.batchSize || 32),
    epochs: Number(payload.epochs || 80),
    learningRate: Number(payload.learningRate || 0.0005),
    weightDecay: Number(payload.weightDecay || 0.0005),
    minLr: Number(payload.minLr || 0.000001),
    patienceLoss: Number(payload.patienceLoss || 25),
    minDelta: Number(payload.minDelta || 0.0001),
    f1CheckEvery: Number(payload.f1CheckEvery || 1),
    gradClip: Number(payload.gradClip || 1),
    gatHidden: Number(payload.gatHidden || 64),
    gatHeads: Number(payload.gatHeads || 2),
    gatDropout: Number(payload.gatDropout || 0.3),
    tcnHidden: Number(payload.tcnHidden || 64),
    tcnKernel: Number(payload.tcnKernel || 5),
    dropout: Number(payload.dropout || 0.3),
    useWeightedGraph: payload.useWeightedGraph === "1" || payload.useWeightedGraph === true,
    distanceThresholdKm: Number(payload.distanceThresholdKm || 50),
    focalGamma: Number(payload.focalGamma || 1.5),
    classWeightMode: payload.classWeightMode || "effective",
    maxClassWeight: Number(payload.maxClassWeight || 6),
    classWeightMultipliers: [
      Number(payload.classMultiplier0 || 1),
      Number(payload.classMultiplier1 || 1),
      Number(payload.classMultiplier2 || 1.5),
      Number(payload.classMultiplier3 || 1.2),
    ],
    features: payload.features || [],
  };
}

function buildForecastPayload() {
  const model = getSelectedForecastModel();
  const mode = getForecastDateMode();
  return {
    modelId: model?.id,
    stations: model?.sensors || [],
    forecastDateMode: mode,
    forecastDatetime: mode === "selected" ? forecastStartInput.value : null,
  };
}

function updateTrainingSplit() {
  if (!periodStartInput.min || periodStartInput.disabled) return;
  const minDate = parseDate(periodStartInput.min);
  const maxDate = parseDate(periodEndInput.max);
  let startDate = clampDate(parseDate(periodStartInput.value), minDate, maxDate);
  let endDate = clampDate(parseDate(periodEndInput.value), minDate, maxDate);

  if (startDate > endDate) {
    endDate = startDate;
  }

  periodStartInput.value = toInputDate(startDate);
  periodEndInput.value = toInputDate(endDate);

  const trainPercent = clampNumber(Number(trainPercentInput.value), 1, 99);
  trainPercentInput.value = trainPercent;
  testPercentValue.value = 100 - trainPercent;

  const totalDays = Math.max(daysBetween(startDate, endDate) + 1, 1);
  const trainDays = Math.max(Math.floor((totalDays * trainPercent) / 100), 1);
  const trainEndDate = addDays(startDate, trainDays - 1);
  const testStartDate = addDays(trainEndDate, 1);

  trainStartHidden.value = toInputDate(startDate);
  trainEndHidden.value = toInputDate(trainEndDate);
  testStartHidden.value = toInputDate(testStartDate);
  testEndHidden.value = toInputDate(endDate);

  trainPeriodPreview.textContent = `${formatDate(startDate)} - ${formatDate(trainEndDate)}`;
  testPeriodPreview.textContent =
    testStartDate <= endDate ? `${formatDate(testStartDate)} - ${formatDate(endDate)}` : "нет дней для test";
}

function parseDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function toInputDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function clampInputDate(value, min, max) {
  const date = clampDate(parseDate(value), parseDate(min), parseDate(max));
  return toInputDate(date);
}

function formatDate(date) {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}.${month}.${date.getFullYear()}`;
}

function formatIsoDate(value) {
  return formatDate(parseDate(value));
}

function parseDateTimeLocal(value) {
  const [date, time] = value.split("T");
  const [year, month, day] = date.split("-").map(Number);
  const [hours = 0, minutes = 0] = (time || "").split(":").map(Number);
  return new Date(year, month - 1, day, hours, minutes);
}

function addDays(date, days) {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + days);
  return nextDate;
}

function daysBetween(startDate, endDate) {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((endDate - startDate) / msPerDay);
}

function clampDate(date, minDate, maxDate) {
  if (date < minDate) return minDate;
  if (date > maxDate) return maxDate;
  return date;
}

function clampNumber(value, min, max) {
  if (Number.isNaN(value)) return min;
  return Math.min(Math.max(value, min), max);
}

function setRunningState(task, payload) {
  if (statusValue) statusValue.textContent = "запуск";
  if (maeValue) maeValue.textContent = "-";
  if (rmseValue) rmseValue.textContent = "-";
  if (r2Value) r2Value.textContent = "-";
  if (output) output.textContent = JSON.stringify({ status: "running", task, payload }, null, 2);
}

async function loadReports(kind = currentReportKind, options = {}) {
  if (!reportList || !API_BASE_URL) return;
  const endpoint = kind === "forecast" ? "forecasts" : "training";

  if (!options.force && reportCache[kind]?.length) {
    renderReportList();
    return;
  }

  reportList.innerHTML = '<div class="empty-state"><p>Загрузка отчетов...</p></div>';
  reportsEmpty.hidden = true;

  try {
    const response = await fetch(`${API_BASE_URL}/reports/${endpoint}`, {
      cache: "no-store",
      credentials: "same-origin",
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || `HTTP ${response.status}`);
    }

    reportCache[kind] = data;
    renderReportList();
  } catch (error) {
    reportList.innerHTML = `<div class="empty-state"><p>Не удалось загрузить отчеты: ${escapeHtml(error.message)}</p></div>`;
  }
}

function renderReportList() {
  if (!reportList) return;
  const reports = reportCache[currentReportKind] || [];
  const isForecast = currentReportKind === "forecast";

  reportListTitle.textContent = isForecast ? "Отчеты прогнозирования" : "Отчеты обучения";
  reportListHint.textContent = isForecast
    ? "Последние построенные прогнозы отображаются сверху."
    : "Последние обученные модели отображаются сверху.";
  reportsEmpty.hidden = reports.length > 0;

  if (!reports.length) {
    reportList.innerHTML = "";
    reportDetail.innerHTML = '<div class="empty-state"><p>Сохраненных отчетов пока нет.</p></div>';
    return;
  }

  reportList.innerHTML = reports
    .map((report) => {
      const metrics = report.metrics || {};
      const meta = isForecast
        ? `${report.modelName || "Модель"} · ${report.forecastDatetime || "-"} · ${report.horizonHours || "-"} ч.`
        : `${report.modelType || "STGAT-TCN"} · ${formatIsoDate((report.createdAt || "").slice(0, 10))} · ${report.trainPeriod || "-"}`;
      const score = isForecast
        ? `${report.predictionCount || 0} прогнозов`
        : `Accuracy ${formatReportMetric(metrics.accuracy)} · Macro-F1 ${formatReportMetric(metrics.macroF1)}`;
      return `
        <button class="report-card" type="button" data-report-id="${escapeHtml(report.id)}">
          <span>
            <strong>${escapeHtml(report.title || report.id)}</strong>
            <small>${escapeHtml(meta)}</small>
          </span>
          <em>${escapeHtml(score)}</em>
        </button>
      `;
    })
    .join("");

  reportList.querySelectorAll(".report-card").forEach((button) => {
    button.addEventListener("click", () => loadReportDetail(button.dataset.reportId));
  });
}

async function loadReportDetail(reportId) {
  const endpoint = currentReportKind === "forecast" ? "forecasts" : "training";
  reportList.querySelectorAll(".report-card").forEach((button) => {
    button.classList.toggle("active", button.dataset.reportId === reportId);
  });
  reportDetail.innerHTML = '<div class="empty-state"><p>Открываю отчет...</p></div>';

  try {
    const response = await fetch(`${API_BASE_URL}/reports/${endpoint}/${encodeURIComponent(reportId)}`, {
      cache: "no-store",
      credentials: "same-origin",
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || `HTTP ${response.status}`);
    }

    reportDetail.innerHTML =
      currentReportKind === "forecast" ? renderForecastReportDetail(data) : renderTrainingReportDetail(data);
    reportDetail.querySelector("[data-download-report]")?.addEventListener("click", () => {
      downloadJsonReport(data);
    });
  } catch (error) {
    reportDetail.innerHTML = `<div class="empty-state"><p>Не удалось открыть отчет: ${escapeHtml(error.message)}</p></div>`;
  }
}

function renderTrainingReportDetail(report) {
  const metrics = report.fullMetrics || report.metrics || {};
  const history = metrics.history || {};
  const passport = report.passport || {};
  const stationMetrics = normalizeReportStationMetrics(metrics.per_station_metrics || metrics.stationMetrics || []);
  return `
    <div class="report-detail-head">
      <div>
        <h3>${escapeHtml(report.title || "Отчет обучения")}</h3>
        <p class="muted">${escapeHtml(report.modelType || "STGAT-TCN")} · группа ${escapeHtml(report.groupKey || "-")} · ${escapeHtml(report.trainPeriod || "-")}</p>
      </div>
      <button class="secondary-button compact" type="button" data-download-report>Скачать JSON</button>
    </div>
    ${report.description ? `<p class="report-description">${escapeHtml(report.description)}</p>` : ""}
    <div class="training-metrics-grid">
      ${metricTile("Accuracy", formatReportMetric(metrics.accuracy ?? report.metrics?.accuracy))}
      ${metricTile("Macro-F1", formatReportMetric(metrics.macro_f1 ?? report.metrics?.macroF1))}
      ${metricTile("Weighted-F1", formatReportMetric(metrics.weighted_f1 ?? report.metrics?.weightedF1))}
      ${metricTile("Test loss", formatReportMetric(metrics.test_loss ?? report.metrics?.testLoss))}
    </div>
    <div class="chart-card">${renderReportTrainingCurves(history)}</div>
    ${renderReportStationMetrics(stationMetrics)}
    <div class="report-two-column">
      <div>
        <h4>Паспорт модели</h4>
        <dl class="report-dl">
          <div><dt>Датчики</dt><dd>${escapeHtml((passport.stations || report.sensors || []).join(", ") || "-")}</dd></div>
          <div><dt>Окно</dt><dd>${escapeHtml(formatWindow(passport.window))}</dd></div>
          <div><dt>Обучение</dt><dd>${escapeHtml(formatTrainingParams(passport.training))}</dd></div>
          <div><dt>Признаки</dt><dd>${escapeHtml(formatFeatures(passport.features))}</dd></div>
        </dl>
      </div>
      <div>
        <h4>Классификационный отчет</h4>
        <pre class="report-json">${escapeHtml(JSON.stringify(metrics.classification_report || {}, null, 2))}</pre>
      </div>
    </div>
    <details class="report-json-details">
      <summary>Показать JSON</summary>
      <pre class="report-json">${escapeHtml(JSON.stringify(report, null, 2))}</pre>
    </details>
  `;
}

function normalizeReportStationMetrics(items) {
  return (items || [])
    .map((item) => ({
      sensor: item.sensor || item.station || "-",
      accuracy: Number(item.accuracy),
      macroF1: Number(item.macroF1 ?? item.macro_f1),
    }))
    .filter((item) => Number.isFinite(item.accuracy) || Number.isFinite(item.macroF1));
}

function renderReportStationMetrics(metrics) {
  if (!metrics.length) {
    return `
      <section class="report-station-block">
        <h4>Метрики по датчикам</h4>
        <div class="empty-state"><p>Метрики по отдельным датчикам недоступны для этого отчета.</p></div>
      </section>
    `;
  }

  return `
    <section class="report-station-block">
      <h4>Метрики по датчикам</h4>
      <div class="report-station-grid">
        <div class="table-wrap">
          <table class="report-table">
            <thead>
              <tr>
                <th>Датчик</th>
                <th>Accuracy</th>
                <th>Macro-F1</th>
              </tr>
            </thead>
            <tbody>
              ${metrics
                .map(
                  (item) => `
                    <tr>
                      <td>${escapeHtml(item.sensor)}</td>
                      <td>${formatReportMetric(item.accuracy)}</td>
                      <td>${formatReportMetric(item.macroF1)}</td>
                    </tr>
                  `,
                )
                .join("")}
            </tbody>
          </table>
        </div>
        <div class="chart-card compact-chart">${renderStationMetricsChart(metrics)}</div>
      </div>
    </section>
  `;
}

function renderForecastReportDetail(report) {
  const result = report.result || {};
  const predictions = (result.predictions || []).map(normalizeForecastPrediction);
  return `
    <div class="report-detail-head">
      <div>
        <h3>${escapeHtml(report.title || "Отчет прогнозирования")}</h3>
        <p class="muted">${escapeHtml(report.modelName || "-")} · ${escapeHtml(report.forecastDatetime || "-")} · горизонт ${escapeHtml(String(report.horizonHours || "-"))} ч.</p>
      </div>
      <button class="secondary-button compact" type="button" data-download-report>Скачать JSON</button>
    </div>
    <div class="training-metrics-grid">
      ${metricTile("Группа", report.groupKey || "-")}
      ${metricTile("Датчики", (report.sensors || []).join(", ") || "-")}
      ${metricTile("Прогнозов", report.predictionCount || predictions.length)}
      ${metricTile("История", `${report.historyStart || "-"} - ${report.historyEnd || "-"}`, "compact-value")}
    </div>
    <div class="forecast-table-wrap">
      <table class="forecast-table">${renderForecastTable(predictions)}</table>
    </div>
    <div class="forecast-chart-grid">
      <div class="chart-card">${renderForecastClassChart(predictions)}</div>
      <div class="chart-card">${renderForecastProbabilityChart(predictions)}</div>
    </div>
    <details class="report-json-details">
      <summary>Показать JSON</summary>
      <pre class="report-json">${escapeHtml(JSON.stringify(report, null, 2))}</pre>
    </details>
  `;
}

function renderReportTrainingCurves(history) {
  if (!history?.epoch?.length) {
    return '<div class="empty-state"><p>История обучения недоступна для этого отчета.</p></div>';
  }
  return `
    <div class="multi-chart">
      ${lineChart("Ошибка обучения", history.epoch, history.loss || [], "#4f6fa8", { yLabel: "Loss" })}
      ${lineChart("Macro-F1 на обучении", history.epoch, history.train_macro_f1 || [], "#609650", { yLabel: "Macro-F1", markers: true })}
      ${lineChart("Скорость обучения", history.epoch, history.lr || [], "#c27b2c", { yLabel: "LR", logY: true })}
    </div>
  `;
}

function downloadJsonReport(report) {
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${report.type || "report"}_${report.id || "result"}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function formatReportMetric(value) {
  if (value === undefined || value === null || value === "") return "-";
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(4) : String(value);
}

function setDoneState(data) {
  if (statusValue) statusValue.textContent = "готово";
  if (output) output.textContent = JSON.stringify(data, null, 2);
}

function renderForecastResults(data) {
  forecastResultsPanel.hidden = false;
  forecastResultMeta.textContent = `Модель: ${data.model.name} · прогноз на ${data.forecastDatetime} · горизонт ${data.horizonHours} ч. · история ${data.historyStart} — ${data.historyEnd}`;
  forecastResultTable.innerHTML = renderForecastTable(data.predictions);
  forecastSensorMap.innerHTML = renderForecastSensorMap(data.predictions);
  forecastClassChart.innerHTML = renderForecastClassChart(data.predictions);
  forecastProbabilityChart.innerHTML = renderForecastProbabilityChart(data.predictions);
}

function renderForecastTable(predictions) {
  const rows = predictions
    .map((item) => {
      return `
        <tr>
          <td><strong>${item.sensor}</strong></td>
          <td>${item.forecast_datetime}</td>
          <td><span class="aqi-class-badge class-${item.predicted_class}">${item.predicted_class}</span></td>
          <td>${item.predicted_label}</td>
          <td>${formatProbability(item.confidence)}</td>
          <td>${formatProbability(item.probabilities[0])}</td>
          <td>${formatProbability(item.probabilities[1])}</td>
          <td>${formatProbability(item.probabilities[2])}</td>
          <td>${formatProbability(item.probabilities[3])}</td>
        </tr>
      `;
    })
    .join("");

  return `
    <thead>
      <tr>
        <th>Станция</th>
        <th>Дата прогноза</th>
        <th>Класс</th>
        <th>Интерпретация</th>
        <th>Уверенность</th>
        <th>P0</th>
        <th>P1</th>
        <th>P2</th>
        <th>P3</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  `;
}

function renderForecastSensorMap(predictions) {
  const markers = predictions
    .map((item) => {
      const station = stations.find((entry) => entry.shortName === item.sensor);
      if (!station) return "";
      const left = 15 + ((station.lng - 74.53) / 0.13) * 75;
      const top = 82 - ((station.lat - 42.80) / 0.09) * 68;
      return `
        <div class="forecast-map-marker class-${item.predicted_class}" style="left:${left.toFixed(1)}%; top:${top.toFixed(1)}%">
          <strong>${item.sensor}</strong>
          <span>${item.predicted_class}</span>
        </div>
      `;
    })
    .join("");

  return `
    <div class="forecast-map-title">Карта прогнозных классов AQI</div>
    ${markers}
    <div class="forecast-map-legend">
      ${classNames.map((label, index) => `<span><i class="class-${index}"></i>${index} - ${label}</span>`).join("")}
    </div>
  `;
}

function renderForecastClassChart(predictions) {
  const maxClass = 3;
  const width = 560;
  const height = 260;
  const baseY = 204;
  const chartHeight = 154;
  const barWidth = 52;
  const gap = 35;
  const bars = predictions
    .map((item, index) => {
      const x = 54 + index * (barWidth + gap);
      const barHeight = (item.predicted_class / maxClass) * chartHeight;
      const y = baseY - barHeight;
      return `
        <rect x="${x}" y="${y}" width="${barWidth}" height="${barHeight}" rx="4" class="forecast-bar class-${item.predicted_class}"></rect>
        <text x="${x + barWidth / 2}" y="${Math.max(y - 8, 28)}" text-anchor="middle" class="svg-small">${formatProbability(item.confidence)}</text>
        <text x="${x + barWidth / 2}" y="230" text-anchor="middle" class="svg-label">${item.sensor}</text>
      `;
    })
    .join("");

  return `
    <h4>Предсказанный класс AQI по станциям</h4>
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Предсказанный класс AQI по станциям">
      <line x1="38" y1="${baseY}" x2="530" y2="${baseY}" stroke="#d8ded8"></line>
      <line x1="38" y1="48" x2="38" y2="${baseY}" stroke="#d8ded8"></line>
      ${[0, 1, 2, 3].map((value) => {
        const y = baseY - (value / maxClass) * chartHeight;
        return `<text x="24" y="${y + 4}" text-anchor="middle" class="svg-label">${value}</text><line x1="34" y1="${y}" x2="530" y2="${y}" stroke="#d8ded8" opacity="0.45"></line>`;
      }).join("")}
      ${bars}
      <text x="250" y="252" class="svg-label">Станция</text>
      <text x="2" y="38" class="svg-label">Класс AQI</text>
    </svg>
  `;
}

function renderForecastProbabilityChart(predictions) {
  const cellWidth = 70;
  const cellHeight = 34;
  const offsetX = 54;
  const offsetY = 44;
  const cells = predictions
    .map((item, rowIndex) => {
      return item.probabilities
        .map((probability, classIndex) => {
          const x = offsetX + classIndex * cellWidth;
          const y = offsetY + rowIndex * cellHeight;
          return `
            <rect x="${x}" y="${y}" width="${cellWidth}" height="${cellHeight}" fill="${probabilityFill(probability)}"></rect>
            <text x="${x + cellWidth / 2}" y="${y + 21}" text-anchor="middle" class="heatmap-text">${formatProbability(probability)}</text>
          `;
        })
        .join("");
    })
    .join("");
  const rowLabels = predictions
    .map((item, index) => `<text x="30" y="${offsetY + index * cellHeight + 22}" text-anchor="middle" class="svg-label">${item.sensor}</text>`)
    .join("");
  const colLabels = [0, 1, 2, 3]
    .map((label, index) => `<text x="${offsetX + index * cellWidth + cellWidth / 2}" y="30" text-anchor="middle" class="svg-label">${label}</text>`)
    .join("");

  return `
    <h4>Вероятности по классам</h4>
    <svg viewBox="0 0 400 290" role="img" aria-label="Вероятности по классам AQI">
      ${colLabels}
      ${rowLabels}
      ${cells}
      <text x="168" y="276" class="svg-label">Класс AQI</text>
      <text x="8" y="26" class="svg-label">Станция</text>
      <defs>
        <linearGradient id="forecastProbabilityLegend" x1="0" x2="0" y1="1" y2="0">
          <stop offset="0%" stop-color="#fffdea"></stop>
          <stop offset="50%" stop-color="#a8cb80"></stop>
          <stop offset="100%" stop-color="#214f34"></stop>
        </linearGradient>
      </defs>
      <rect x="354" y="44" width="14" height="204" fill="url(#forecastProbabilityLegend)"></rect>
      <text x="374" y="52" class="svg-label">1.0</text>
      <text x="374" y="250" class="svg-label">0.0</text>
    </svg>
  `;
}

function probabilityFill(value) {
  const clamped = clampNumber(value, 0, 1);
  const lightness = 96 - clamped * 64;
  const saturation = 28 + clamped * 20;
  return `hsl(137, ${saturation}%, ${lightness}%)`;
}

function formatProbability(value) {
  return Number(value || 0).toFixed(2);
}

async function runForecast(payload) {
  const response = await fetch(`${API_BASE_URL}/forecast/runs`, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || `HTTP ${response.status}`);
  reportCache.forecast = [];
  return {
    ...data,
    predictions: data.predictions.map(normalizeForecastPrediction),
  };
}

function normalizeForecastPrediction(item) {
  return {
    ...item,
    probabilities: [
      Number(item.prob_class_0 || 0),
      Number(item.prob_class_1 || 0),
      Number(item.prob_class_2 || 0),
      Number(item.prob_class_3 || 0),
    ],
  };
}

function delay(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}
