# Геоинформационный веб-сервис мкр. Дашково-Песочня (г. Рязань)

Развёртывание пространственных сервисов стандартов **OGC WMS/WFS** на базе **GeoServer** в Docker с пользовательской стилизацией **SLD** и интерактивным веб-клиентом на **Leaflet**.

![Веб-клиент Leaflet](results/04_web_client_leaflet.png)

## Архитектура и стек

Проект состоит из двух сервисов, разворачиваемых через Docker Compose:

| Компонент | Технологии | Порт | Назначение |
| :--- | :--- | :---: | :--- |
| **ГИС-сервер** | GeoServer 2.26.2 (Docker), OGC WMS/WFS, SLD | `8080` | Хранение и публикация слоёв (монтирование `data/raw`), рендеринг стилизованных тайлов (WMS), выдача векторных объектов (WFS GeoJSON) и легенды (`GetLegendGraphic`), преднастроенный CORS |
| **Веб-клиент** | Nginx (`nginx:alpine`), Leaflet, HTML/CSS/JS | `8081` | Интерактивная карта с переключением слоёв, динамической легендой и всплывающими карточками атрибутов (`WFS`+`WMS GetFeatureInfo`) |
| **Подготовка данных** | QGIS, OpenStreetMap, GeoPackage (`.gpkg`) | — | Извлечение, фильтрация, проверка геометрии и приведение слоёв к единой системе координат `EPSG:4326` |

## Структура репозитория

```text
gis-ogs-services/
├── data/
│   ├── raw/                 # Каталог для слоёв .gpkg (скачиваются из GitHub Releases)
│   └── README.md            # Ссылка на архив данных и краткое описание
├── deploy/
│   └── docker-compose.yml   # Стек GeoServer + Nginx
├── docs/
│   ├── report/              # Итоговые материалы (пояснительная записка, презентация)
│   └── tz.md                # Техническое задание и документация проекта
├── results/                 # Скриншоты проверок (WMS, QGIS, SLD, Leaflet)
│   └── README.md
├── styles/                  # Пользовательские стили SLD
├── web/                     # Исходный код веб-клиента Leaflet
│   ├── index.html
│   ├── style.css
│   └── app.js
└── README.md
```

## Опубликованные слои (workspace `dashki`)

Базовая система координат хранения данных — **EPSG:4326 (WGS 84)**, рендеринг подложки и тайлов на клиенте — **EPSG:3857 (Web Mercator)**.

| Слой | Исходный файл | Геометрия | Протокол на клиенте | Особенности стилизации и интерактива |
| :--- | :--- | :--- | :--- | :--- |
| `dashki:buildings` | `buildings.gpkg` | Полигоны | WMS (`GetMap`, `GetFeatureInfo`) | Классификация застройки (многоквартирные дома/прочие строения), просмотр атрибутов по клику |
| `dashki:roads` | `roads.gpkg` | Линии | WMS (`GetMap`, `GetFeatureInfo`) | Визуальное разделение магистральных улиц и внутриквартальных проездов, просмотр атрибутов по клику |
| `dashki:bus_stops` | `bus_stops.gpkg` | Точки (81 объект) | WFS (`GetFeature` GeoJSON) | Клиентские маркеры, всплывающие подписи при наведении, карточки с атрибутами по клику |

## Быстрый старт

### Требования
* Docker и Docker Compose (Docker Desktop или Docker Engine).

### 1. Подготовка данных

Бинарные файлы GeoPackage не хранятся в истории Git. Перед первым запуском:

1. Скачайте архив **`dashki_data_v1.0.zip`** из раздела [GitHub Releases](https://github.com/KildaMilda/gis-ogs-services/releases/tag/data-v1.0).
2. Распакуйте три файла (`buildings.gpkg`, `roads.gpkg`, `bus_stops.gpkg`) в директорию **`data/raw/`**.

### 2. Запуск стенда

Из корневой директории репозитория выполните:

```bash
docker compose -f deploy/docker-compose.yml up -d
```

После запуска (инициализация GeoServer занимает ~20–30 секунд) откройте в браузере:

* **Веб-клиент (Leaflet):** [http://localhost:8081](http://localhost:8081)
* **Админ-панель GeoServer:** [http://localhost:8080/geoserver](http://localhost:8080/geoserver) *(учётные данные по умолчанию: `admin`/`geoserver`)*

### 3. Остановка стенда

```bash
docker compose -f deploy/docker-compose.yml down
```

> **Примечание при развёртывании с чистого тома:** если контейнер GeoServer поднимается без сохранённого тома `geoserver_data`, необходимо создать рабочую область `dashki` (Namespace URI `http://dashki.local`), подключить хранилища GeoPackage из директории `/data/raw` внутри контейнера, применить стили из папки `styles/` и убедиться, что в **Security → Data** для правила `*.*.r` активна опция **Grant access to any role** (анонимный доступ на чтение для WMS/WFS).

## Основные OGC-эндпоинты и примеры запросов

* **WMS `GetCapabilities` (1.3.0):**
  ```text
  http://localhost:8080/geoserver/ows?service=WMS&version=1.3.0&request=GetCapabilities
  ```
* **WFS `GetFeature` — остановки ОТ в GeoJSON:**
  ```text
  http://localhost:8080/geoserver/wfs?service=WFS&version=1.0.0&request=GetFeature&typeName=dashki:bus_stops&outputFormat=application/json
  ```
* **WMS `GetLegendGraphic` — легенда слоя зданий:**
  ```text
  http://localhost:8080/geoserver/ows?service=WMS&version=1.3.0&request=GetLegendGraphic&format=image/png&layer=dashki:buildings
  ```

## Функциональность веб-клиента

* Ограничение области навигации границами мкр. Дашково-Песочня (`maxBounds`).
* Панель управления слоями (переключение подложки OSM, WMS-слоёв и векторного WFS-слоя).
* Динамический блок условных обозначений, запрашивающий графику легенды напрямую с GeoServer (`GetLegendGraphic`).
* Индикатор статуса загрузки WFS-слоя в шапке интерфейса.
* Просмотр атрибутивной информации объектов по клику: клиентские карточки для остановок (WFS) и запросы `WMS GetFeatureInfo` для зданий и дорог.

## Результаты проверок

Подробный отчёт со скриншотами `GetCapabilities`, подключения сервисов в QGIS, стилизации SLD и работы веб-клиента представлен в [results/README.md](results/README.md).

## Источники данных и атрибуция

* Пространственные данные и картографическая подложка: **© OpenStreetMap contributors**, распространяются по лицензии [ODbL](https://www.openstreetmap.org/copyright).