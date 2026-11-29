# Результаты проверки сервисов и стилизации (этап П2)

## 1. Проверка метаданных WMS (`GetCapabilities`)
![WMS GetCapabilities](01_wms_getcapabilities.png)

Фрагмент XML-ответа GeoServer на запрос `WMS GetCapabilities` (версия 1.3.0) со списком опубликованных слоёв рабочей области `dashki` и их границами.

## 2. Проверка WMS и WFS в настольном клиенте QGIS
![Проверка WMS и WFS в QGIS](02_qgis_wms_wfs_check.jpg)

Подключение опубликованных слоёв в QGIS: растровый слой `buildings` (WMS) и векторные слои `roads`, `bus_stops` (WFS) поверх подложки OpenStreetMap (проекция `EPSG:3857`).

## 3. Пользовательская стилизация слоёв (SLD)
![Стилизованные слои в GeoServer](03_sld_styled_layers.png)

Результат пользовательской стилизации SLD (WMS `GetMap`): совместное отображение слоёв `buildings`, `roads` и `bus_stops` с классификацией застройки, выделением магистральных улиц и масштабными подписями остановок.

---
*Картографическая основа и исходные данные: © OpenStreetMap contributors, лицензия [ODbL](https://www.openstreetmap.org/copyright).*