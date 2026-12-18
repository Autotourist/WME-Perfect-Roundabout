# WME Perfect Roundabout

**Language / Язык:** [English](#english) | [Русский](#русский)

[![Install from Greasy Fork](https://img.shields.io/badge/Install-Greasy%20Fork-670000?style=for-the-badge&logo=greasyfork&logoColor=white)](https://greasyfork.org/en/scripts/609372-wme-perfect-roundabout) [![Установить с Greasy Fork](https://img.shields.io/badge/%D0%A3%D1%81%D1%82%D0%B0%D0%BD%D0%BE%D0%B2%D0%B8%D1%82%D1%8C-Greasy%20Fork-670000?style=for-the-badge&logo=greasyfork&logoColor=white)](https://greasyfork.org/ru/scripts/609372-wme-perfect-roundabout)

| Basic operations | Sculpting |
| :---: | :---: |
| <a href="https://raw.githubusercontent.com/Autotourist/WME-Perfect-Roundabout/e348fcfa10cc8688b6f08e8effce653970155877/PRA-basic_tuning.png"><img src="https://raw.githubusercontent.com/Autotourist/WME-Perfect-Roundabout/e348fcfa10cc8688b6f08e8effce653970155877/PRA-basic_tuning.png" width="100%"></a> | <a href="https://raw.githubusercontent.com/Autotourist/WME-Perfect-Roundabout/e348fcfa10cc8688b6f08e8effce653970155877/PRA-sculpting.png"><img src="https://raw.githubusercontent.com/Autotourist/WME-Perfect-Roundabout/e348fcfa10cc8688b6f08e8effce653970155877/PRA-sculpting.png" width="100%"></a> |
| **Working with JB** | **Example of a shaped roundabout with JB** |
| <a href="https://raw.githubusercontent.com/Autotourist/WME-Perfect-Roundabout/e348fcfa10cc8688b6f08e8effce653970155877/PRA-JB_works.png"><img src="https://raw.githubusercontent.com/Autotourist/WME-Perfect-Roundabout/e348fcfa10cc8688b6f08e8effce653970155877/PRA-JB_works.png" width="100%"></a> | <a href="https://raw.githubusercontent.com/Autotourist/WME-Perfect-Roundabout/e348fcfa10cc8688b6f08e8effce653970155877/PRA-8.png"><img src="https://raw.githubusercontent.com/Autotourist/WME-Perfect-Roundabout/e348fcfa10cc8688b6f08e8effce653970155877/PRA-8.png" width="100%"></a> |
| **Angles check** | |
| <a href="https://raw.githubusercontent.com/Autotourist/WME-Perfect-Roundabout/371e60146fe8816b5e9c6ac2fd7b703732de5783/PRA-angles.png"><img src="https://raw.githubusercontent.com/Autotourist/WME-Perfect-Roundabout/371e60146fe8816b5e9c6ac2fd7b703732de5783/PRA-angles.png" width="100%"></a> | |

## 🇬🇧 English

**WME Perfect Roundabout** is a userscript for **Waze Map Editor (WME)** that helps you easily fix, reshape, analyze, and fine-tune roundabouts and Junction Boxes (JB). It automatically maintains clean **2-meter node spacing** and supports both English and Russian interfaces (detected automatically from your WME language).

> ℹ️ **Note:** When reshaping a roundabout, the script uses and preserves existing segments — no new segments are created.

### Key Features

* **One-Click Perfect Circle:** Instantly turns crooked or irregular roundabouts into a clean circle using the average radius and even 2m node spacing.
* **Basic Tuning:** Slide individual junction nodes along the ring without breaking geometry, scale the diameter (works for both circles and ovals), rotate, or shift the entire roundabout in 8 directions.
* **Smart Sculpting (Shapes, Fit to Nodes & Virtual Brush):** Smoothly fit the roundabout curve through all existing junction nodes without moving them (**Fit to Nodes**), apply **Sausage** or **Trapezoid** presets (with manual direction or automatic angle detection), stretch/squash into an oval, or sculpt locally with a **Soft Sculpting Brush** guided by a live target marker on the map.
* **Real-Time Node & Angle Analysis:** Displays virtual diameter, a blue dashed reference circle, node distances from the center, and color-coded exit angles (**Green** for standard Waze prompt ranges, **Red** for acute or non-standard angles).
* **Junction Box (JB) Tools:** Shrink-wrap a newly drawn JB around a roundabout with a custom boundary offset (`2.0m`–`10.0m`), and **Copy / Paste** JB properties (name, turn permissions, voice/text guidance, instruction opcodes, restrictions, and lanes) when replacing locked JBs.
* **Forbidden U-Turn Highlighting:** When a JB containing a roundabout is selected, the script automatically highlights external two-way segments where U-turns are forbidden with a thick red line and a **🚫 No U-Turn** label.

### How to Install

1. Install a userscript manager extension in your browser:
   * **Chrome / Edge / Brave:** [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/)
   * **Firefox:** [Tampermonkey](https://addons.mozilla.org/firefox/addon/tampermonkey/) or [Violentmonkey](https://violentmonkey.github.io/)
2. Click the button below to open the script page on Greasy Fork and click **Install this script**:

   [![Install from Greasy Fork](https://img.shields.io/badge/Install-Greasy%20Fork-670000?style=for-the-badge&logo=greasyfork&logoColor=white)](https://greasyfork.org/en/scripts/609372-wme-perfect-roundabout)

   Direct link: <https://greasyfork.org/en/scripts/609372-wme-perfect-roundabout>

3. Confirm the installation in your extension and open or refresh **Waze Map Editor**. The **☰ Perfect Roundabout** tab will appear in the left sidebar under **Scripts**.

### How to Use

Open the **☰ Perfect Roundabout** tab in the left sidebar and click on any **segment**, **node**, or **Junction Box** of a roundabout on the map.

#### 1. Make a Perfect Circle

* Select any roundabout segment or node and click the blue **Make Perfect Roundabout** button.
* The script calculates the average radius and rebuilds the roundabout into a smooth circle with 2m node spacing.

#### 2. Basic Tuning (`🛠️ Basic Tuning`)

* **Move Nodes:** Use **↺** (counter-clockwise) or **↻** (clockwise) next to **Node A** or **Node B** to slide a connection node along the ring.
* **Scale (Diameter):** Set the step (`0.5m`–`3.0m`) and click **➖ Shrink** or **➕ Expand** (minimum diameter is `10m`).
* **Rotate Roundabout:** Set the angle (`1°`–`45°`) and click **↺ Left** or **Right ↻**.
* **Shift Position:** Set the distance (`0.3m`–`3.0m`) and click any arrow in the 8-way grid to nudge the entire roundabout.

#### 3. Sculpting (`🎨 Sculpting (Shapes)`)

* **🔗 Fit to Nodes:** Automatically builds a smooth, kink-free closed curve (Centripetal Catmull-Rom spline) passing through all existing junction nodes of the roundabout **without changing their positions**, keeping clean 2m node spacing. Ideal for irregular roundabouts where exits are already placed accurately.
* **Shape Presets:** Click **🌭 Sausage** or **🛸 Trapezoid**. For perfect circles, choose the orientation with the arrow buttons; for elongated shapes, the script detects the angle automatically (**Auto-Angle**).
* **Proportional Stretch (Oval):** Use **↔️ Wider**, **>< Narrower**, **↕️ Taller**, and **v^ Shorter** to stretch or squash the ring.
* **Soft Sculpting Brush:** Move the **📍 Brush Target (°)** slider to aim the pink marker on the map, set **Brush Diameter** (`10m`–`50m`) and **Intensity** (`0.5m`–`5.0m`), then click **🔽 Push In** or **🔼 Pull Out**.

#### 4. Node & Angle Analysis

* **Segment selected:** Numbers all nodes, shows their distance from the center, and checks angles between adjacent exits. **Green (OK)** means standard ranges (`75°–105°`, `165°–195°`, `255°–285°`); **Red (⚠️ / Acute)** warns about non-standard angles.
* **Node selected:** Compares angles from the selected node to **all other** nodes on the roundabout with color-coded lines.

#### 5. Working with Junction Boxes (JB)

When you select a JB over a roundabout, the panel automatically switches to JB tools (and highlights any forbidden U-turns in red):

1. Select the old (locked) JB and click **📋 Copy** to save its name and routing rules.
2. Delete the old JB from the map.
3. Draw a new rough JB covering the roundabout.
4. Select the new JB, adjust **JB Boundary Offset** (`2.0m`–`10.0m`, default `2.5m`), and click **Fit JB to Roundabout**.
5. Click **💾 Paste** to restore the name, turns, guidance, lanes, and restrictions.

> ⚠️ **Important:** Be sure to check all routes and instructions after pasting copied routes and instructions.

## 🇷🇺 Русский

**WME Perfect Roundabout** — это пользовательский скрипт для **Waze Map Editor (WME)**, который помогает быстро выравнивать, менять форму, анализировать и настраивать кольца (Roundabouts) и перекрёстки Junction Box (JB). Скрипт автоматически поддерживает ровный шаг точек в **2 метра** и сам переключается на русский или английский язык в зависимости от настроек WME.

> ℹ️ **Примечание:** При работе с формой кругового движения используются и сохраняются имеющиеся сегменты, новые не создаются.

### Основные возможности

* **Идеальный круг в один клик:** мгновенно превращает кривое или неровное кольцо в правильную окружность по среднему радиусу с шагом точек 2 метра.
* **Базовая настройка:** сдвиг отдельных узлов примыкания вдоль кольца без поломки геометрии, изменение размера (работает и для кругов, и для овалов), вращение и сдвиг всего кольца в 8 направлениях.
* **Умное формование (Скульптор, По перекрёсткам и Кисть):** построение гладкой фигуры строго через все имеющиеся перекрёстки без их смещения (**Построить по перекрёсткам**), готовые формы **Сосиска** и **Трапеция** (с выбором направления или автоопределением угла), растягивание в овал и **Мягкая кисть** с визуальным прицелом на карте.
* **Анализ узлов и углов в реальном времени:** показывает виртуальный диаметр, синюю пунктирную эталонную окружность, расстояния узлов от центра и цветовые индикаторы углов (**зелёный** — норма, **красный** — острый или нестандартный угол).
* **Инструменты для Junction Box (JB):** аккуратная подгонка нового JB по контуру кольца с настраиваемым отступом (`2.0`–`10.0 м`), а также **Копирование / Вставка** свойств (название, разрешения поворотов, голосовые/текстовые подсказки, инструкции, ограничения и полосы) при замене старого JB.
* **Подсветка запрещённых разворотов в JB:** при выборе JB с кольцом скрипт автоматически выделяет внешние двусторонние сегменты с запрещённым разворотом толстой красной линией и подписью **🚫 Разворот запрещён**.

### Как установить

1. Установите в браузер расширение для запуска пользовательских скриптов:
   * **Chrome / Edge / Яндекс.Браузер / Brave:** [Tampermonkey](https://www.tampermonkey.net/) или [Violentmonkey](https://violentmonkey.github.io/)
   * **Firefox:** [Tampermonkey](https://addons.mozilla.org/firefox/addon/tampermonkey/) или [Violentmonkey](https://violentmonkey.github.io/)
2. Нажмите на кнопку ниже, чтобы перейти на страницу скрипта на Greasy Fork, и нажмите **Установить этот скрипт**:

   [![Установить с Greasy Fork](https://img.shields.io/badge/%D0%A3%D1%81%D1%82%D0%B0%D0%BD%D0%BE%D0%B2%D0%B8%D1%82%D1%8C-Greasy%20Fork-670000?style=for-the-badge&logo=greasyfork&logoColor=white)](https://greasyfork.org/ru/scripts/609372-wme-perfect-roundabout)

   Прямая ссылка: <https://greasyfork.org/ru/scripts/609372-wme-perfect-roundabout>

3. Подтвердите установку в расширении и откройте или обновите **Waze Map Editor**. В левой панели во вкладке скриптов появится раздел **☰ Perfect Roundabout**.

### Как пользоваться

Откройте вкладку **☰ Perfect Roundabout** в левой панели и кликните по любому **сегменту**, **узлу** или **Junction Box** кольца на карте.

#### 1. Сделать идеальный круг

* Выделите любой сегмент или узел кольца и нажмите большую синюю кнопку **Сделать идеальный круг**.
* Скрипт рассчитает средний радиус и перестроит кольцо в ровную окружность с шагом узлов 2 метра.

#### 2. Базовая настройка (`🛠️ Базовая настройка`)

* **Двигать узлы:** нажимайте **↺** (против часовой) или **↻** (по часовой) рядом с **Узлом A** или **Узлом Б**, чтобы плавно двигать точку примыкания вдоль кольца.
* **Размер круга:** выберите шаг (`0.5`–`3.0 м`) и нажимайте **➖ Меньше** или **➕ Больше** (минимальный диаметр — `10 м`).
* **Вращение кольца:** выберите угол (`1°`–`45°`) и нажимайте **↺ Влево** или **Вправо ↻**.
* **Сдвинуть в сторону:** задайте шаг (`0.3`–`3.0 м`) и нажимайте стрелки направлений, чтобы сдвинуть всё кольцо целиком.

#### 3. Формование (`🎨 Формование (Скульптор)`)

* **🔗 Построить по перекрёсткам:** автоматически строит гладкий замкнутый контур без изломов (центристремительный сплайн Катмулла — Рома) через все имеющиеся перекрёстки кольца, **не изменяя их местоположения**, с ровным шагом точек 2 метра. Удобно для колец нестандартной формы, где съезды уже выставлены точно.
* **Пресеты форм:** нажмите **🌭 Сосиска** или **🛸 Трапеция**. Для идеального круга направление задаётся кнопками со стрелками; для вытянутого кольца угол определяется автоматически (**Авто-угол**).
* **Растягивание (Овал):** используйте кнопки **↔️ Шире**, **>< Уже**, **↕️ Выше**, **v^ Ниже**.
* **Мягкое формование (Кисть):** ползунком **📍 Точка кисти (°)** наведите розовый маркер на нужное место кольца, выберите **Диаметр кисти** (`10`–`50 м`) и **Силу (шаг)** (`0.5`–`5.0 м`), затем нажмите **🔽 Вдавить** или **🔼 Вытянуть**.

#### 4. Анализ узлов и углов

* **Выбран сегмент:** нумерует все узлы, показывает их расстояние от центра и проверяет углы между соседними съездами. **Зелёный (OK)** — стандартные диапазоны (`75°–105°`, `165°–195°`, `255°–285°`); **Красный (⚠️ / Острый)** — предупреждение о нестандартном угле.
* **Выбран узел:** строит цветные линии и показывает углы от выбранного узла до **всех остальных** узлов кольца.

#### 5. Работа с Junction Box (JB)

При выделении JB с кольцом панель автоматически переключается на инструменты JB (и подсвечивает запрещённые развороты красным):

1. Выделите старый (заблокированный) JB и нажмите **📋 Копировать**, чтобы сохранить его название и все маршруты.
2. Удалите старый JB с карты.
3. Нарисуйте новый черновой JB поверх кольца.
4. Выделите новый JB, при необходимости настройте **Отступ границы JB** (`2.0`–`10.0 м`, по умолчанию `2.5 м`) и нажмите **JB по форме кольца**.
5. Нажмите **💾 Вставить**, чтобы перенести название, повороты, подсказки, полосы и ограничения.

> ⚠️ **Важно:** Обязательно проверьте маршруты и указания после вставки скопированных маршрутов и указаний.

### Author / Автор

Autotourist
