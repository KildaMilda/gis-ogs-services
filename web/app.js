const OWS_URL = "http://localhost:8080/geoserver/ows";
const WMS_URL = OWS_URL;
const WFS_URL = "http://localhost:8080/geoserver/wfs";

// 1. Инициализация карты по центру Дашково-Песочни
const dashkiBounds = L.latLngBounds(
  [54.590, 39.760],
  [54.627, 39.870]
);

const map = L.map("map", {
  center: [54.6085, 39.8155],
  zoom: 15,
  minZoom: 13,
  maxBounds: dashkiBounds,
  maxBoundsViscosity: 1.0,
});

// 2. Базовая подложка OpenStreetMap
const osmBase = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
}).addTo(map);

// 3. Слои WMS (отрисовка на GeoServer по SLD-стилям)
const buildingsWms = L.tileLayer
  .wms(WMS_URL, {
    layers: "dashki:buildings",
    format: "image/png",
    transparent: true,
    version: "1.1.1",
    attribution: "GeoServer WMS",
  })
  .addTo(map);

const roadsWms = L.tileLayer
  .wms(WMS_URL, {
    layers: "dashki:roads",
    format: "image/png",
    transparent: true,
    version: "1.1.1",
    attribution: "GeoServer WMS",
  })
  .addTo(map);

// 4. Слой WFS (вектор GeoJSON с клиентской интерактивностью)
const busStopsWfs = L.layerGroup().addTo(map);
const statusBadge = document.getElementById("wfs-status");

async function loadBusStopsWfs() {
  const params = new URLSearchParams({
    service: "WFS",
    version: "1.0.0",
    request: "GetFeature",
    typeName: "dashki:bus_stops",
    outputFormat: "application/json",
  });

  try {
    const url = `${WFS_URL}?${params.toString()}`;
    const response = await fetch(url);
    const text = await response.text();
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${text.slice(0, 300)}`);
    }
    let geojson;
    try {
      geojson = JSON.parse(text);
    } catch {
      console.error("WFS URL:", url);
      console.error("Ответ сервера:", text.slice(0, 500));
      throw new Error("Сервер вернул не JSON");
    }

    const vectorLayer = L.geoJSON(geojson, {
      pointToLayer: (_feature, latlng) =>
        L.circleMarker(latlng, {
          radius: 6,
          fillColor: "#1f618d",
          color: "#ffffff",
          weight: 2,
          opacity: 1,
          fillOpacity: 0.95,
        }),
      onEachFeature: (feature, layer) => {
        const props = feature.properties || {};
        const stopName = props.name || "Без названия";
        const rows = [
          ["Название", stopName],
          ["OSM ID", props.osm_id || "—"],
          ["Источник", "GeoServer WFS (GeoJSON)"],
        ];

        const html = buildPopupHtml("Остановка ОТ", rows);
        layer.bindPopup(html);
        layer.bindTooltip(stopName, { direction: "top", offset: [0, -6] });

        layer.on("mouseover", () => layer.setStyle({ radius: 8, fillColor: "#d35400" }));
        layer.on("mouseout", () => layer.setStyle({ radius: 6, fillColor: "#1f618d" }));
        layer.on("click", (e) => L.DomEvent.stopPropagation(e));
      },
    });

    busStopsWfs.addLayer(vectorLayer);

    const count = geojson.features ? geojson.features.length : 0;
    statusBadge.textContent = `WFS: загружено ${count} ост.`;
    statusBadge.classList.add("status-badge--ok");
  } catch (err) {
    console.error("Ошибка загрузки WFS:", err);
    statusBadge.textContent = "WFS: ошибка подключения";
    statusBadge.classList.add("status-badge--err");
  }
}

loadBusStopsWfs();

// 5. Панель переключения слоёв
L.control
  .layers(
    { "OpenStreetMap": osmBase },
    {
      "Здания (WMS)": buildingsWms,
      "Дороги (WMS)": roadsWms,
      "Остановки ОТ (WFS GeoJSON)": busStopsWfs,
    },
    { collapsed: false }
  )
  .addTo(map);

L.control.scale({ imperial: false, metric: true }).addTo(map);

// 6. Живая легенда из GeoServer (WMS GetLegendGraphic)
const legend = L.control({ position: "bottomright" });

legend.onAdd = () => {
  const div = L.DomUtil.create("div", "legend");
  const layers = [
    { name: "dashki:buildings", title: "Здания" },
    { name: "dashki:roads", title: "Дороги" },
    { name: "dashki:bus_stops", title: "Остановки ОТ" },
  ];

  const blocks = layers
    .map((item) => {
      const url =
        `${WMS_URL}?service=WMS&version=1.3.0&request=GetLegendGraphic` +
        `&format=image/png&layer=${encodeURIComponent(item.name)}` +
        `&legend_options=fontAntiAliasing:true;fontSize:11`;
      return `
        <div class="legend__group">
          <div class="legend__group-name">${item.title}</div>
          <img src="${url}" alt="Легенда ${item.title}">
        </div>
      `;
    })
    .join("");

  div.innerHTML = `<div class="legend__title">Условные обозначения</div>${blocks}`;
  L.DomEvent.disableClickPropagation(div);
  return div;
};

legend.addTo(map);

// 7. Клик по карте: запрос атрибутов WMS (GetFeatureInfo)
map.on("click", async (e) => {
  const activeWmsLayers = [];
  if (map.hasLayer(roadsWms)) activeWmsLayers.push("dashki:roads");
  if (map.hasLayer(buildingsWms)) activeWmsLayers.push("dashki:buildings");

  if (activeWmsLayers.length === 0) return;

  const size = map.getSize();
  const point = map.latLngToContainerPoint(e.latlng);
  const bounds = map.getBounds();
  const sw = map.options.crs.project(bounds.getSouthWest());
  const ne = map.options.crs.project(bounds.getNorthEast());
  const bbox = `${sw.x},${sw.y},${ne.x},${ne.y}`;

  const layerList = activeWmsLayers.join(",");
  const params = new URLSearchParams({
    service: "WMS",
    version: "1.1.1",
    request: "GetFeatureInfo",
    layers: layerList,
    query_layers: layerList,
    bbox,
    srs: "EPSG:3857",
    width: size.x,
    height: size.y,
    x: Math.round(point.x),
    y: Math.round(point.y),
    info_format: "application/json",
    feature_count: "2",
  });

  try {
    const response = await fetch(`${WMS_URL}?${params.toString()}`);
    if (!response.ok) return;
    const data = await response.json();

    if (!data.features || data.features.length === 0) return;

    const feature = data.features[0];
    const props = feature.properties || {};
    const id = feature.id || "";

    let html = "";
    if (id.startsWith("buildings")) {
      const address = [props["addr:street"], props["addr:housenumber"]]
        .filter(Boolean)
        .join(", ");
      html = buildPopupHtml("Здание (WMS GetFeatureInfo)", [
        ["Адрес", address || "—"],
        ["Тип", props.building || "—"],
        ["Этажность", props["building:levels"] || "—"],
        ["Название", props.name || "—"],
        ["OSM ID", props.osm_id || "—"],
      ]);
    } else if (id.startsWith("roads")) {
      html = buildPopupHtml("Дорога (WMS GetFeatureInfo)", [
        ["Улица", props.name || "Без названия"],
        ["Категория", props.highway || "—"],
        ["OSM ID", props.osm_id || "—"],
      ]);
    } else {
      const rows = Object.entries(props)
        .filter(([, value]) => value !== null && value !== "")
        .slice(0, 6);
      html = buildPopupHtml("Объект WMS", rows);
    }

    L.popup().setLatLng(e.latlng).setContent(html).openOn(map);
  } catch (err) {
    console.error("Ошибка GetFeatureInfo:", err);
  }
});

function buildPopupHtml(title, rows) {
  const trs = rows
    .map(([key, value]) => `<tr><td>${escapeHtml(key)}:</td><td>${escapeHtml(value)}</td></tr>`)
    .join("");
  return `<div class="popup-card"><h3>${escapeHtml(title)}</h3><table>${trs}</table></div>`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}