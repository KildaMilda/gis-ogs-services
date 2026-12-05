# Результаты проверки сервисов и веб-клиента (этапы П2–П3)

## 1. Проверка метаданных WMS (`GetCapabilities`)
![WMS GetCapabilities](01_wms_getcapabilities.png)

Фрагмент XML-ответа GeoServer на запрос `WMS GetCapabilities` (версия 1.3.0) со списком опубликованных слоёв рабочей области `dashki` и их границами.

## 2. Проверка WMS и WFS в настольном клиенте QGIS
![Проверка WMS и WFS в QGIS](02_qgis_wms_wfs_check.jpg)

Подключение опубликованных слоёв в QGIS: растровый слой `buildings` (WMS) и векторные слои `roads`, `bus_stops` (WFS) поверх подложки OpenStreetMap (проекция `EPSG:3857`).

## 3. Пользовательская стилизация слоёв (SLD)
![Стилизованные слои в GeoServer](03_sld_styled_layers.png)

Результат пользовательской стилизации SLD (WMS `GetMap`): совместное отображение слоёв `buildings`, `roads` и `bus_stops` с классификацией застройки, выделением магистральных улиц и масштабными подписями остановок.

## 4. Интерактивный веб-клиент (Leaflet + WMS/WFS)
![Веб-клиент Leaflet](04_web_client_leaflet.png)

Веб-клиент для мкр. Дашково-Песочня на базе Leaflet: подложка OpenStreetMap, слои `buildings` и `roads` (WMS с пользовательскими SLD-стилями и запросом атрибутов `GetFeatureInfo`), векторный слой остановок `bus_stops` (WFS GeoJSON — 81 объект с интерактивными карточками), панель переключения слоёв и динамическая легенда (`GetLegendGraphic`).

---
*Картографическая основа и исходные данные: © OpenStreetMap contributors, лицензия [ODbL](https://www.openstreetmap.org/copyright).*