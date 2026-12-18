// ==UserScript==
// @name         WME Perfect Roundabout
// @namespace    https://github.com/Autotourist/WME-Perfect-Roundabout
// @author       Autotourist
// @version      2026.12.18.1
// @license      GPL-3.0-or-later
// @description  Bump, scale, shift, rotate, JB fit, Smart Sculpting (Virtual Brush & Fit to Nodes). ALWAYS 2m Node Spacing. Highlight Forbidden U-Turns in JB.
// @match               https://www.waze.com/*/editor*
// @match               https://www.waze.com/editor*
// @match               https://beta.waze.com/*/editor*
// @match               https://beta.waze.com/editor*
// @require      https://cdn.jsdelivr.net/npm/@turf/turf@7.2.0/turf.min.js
// @grant        unsafeWindow
// @icon         data:image/svg+xml;charset=utf-8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='%231e88e5'/><text x='32' y='34' dominant-baseline='central' text-anchor='middle' fill='white' font-family='sans-serif' font-size='34' font-weight='bold'>Ат</text></svg>
// ==/UserScript==

/* global getWmeSdk */
/* global turf */

(function () {
    'use strict';

    let sdk;
    let uiPanel;
    let statusMessage;

    let btnRound;
    let jbToolsDiv;
    let btnJB;
    let jbCopyPasteDiv;
    let btnCopyJB;
    let btnPasteJB;

    let fineTuningDiv;
    let sculptDiv;

    const LAYER_NAME = 'WME_PerfectRoundabout_Layer';
    let numberingCache = {};
    let jbBackup = null;
    let lang = 'en';

    // Global UI State
    let prState = {
        isPerfect: false,
        sausageDir: 'H', // 'H' or 'V'
        trapDir: 'U', // 'U', 'R', 'D', 'L'
        brushAngle: 0, // Угол виртуального прицела кисти
        currentJunctionId: null, // ID текущего выделенного кольца (чтобы фиксировать вектор)
        majorBearing: 90 // Вектор самой длинной стороны (азимут)
    };

    // --- СЛОВАРЬ (I18N) ---
    const dict = {
        en: {
            title: '☰ Perfect Roundabout',
            makePerfect: 'Make Perfect Roundabout',
            fitToNodes: '🔗 Fit to Nodes',
            fitToNodesDone: '<b style="color:#2ca02c">✅ Smooth shape fitted to {0} nodes!</b>',
            fitToNodesErr: '<b style="color:#d62728">⚠️ Need at least 2 junction nodes.</b>',
            jbFit: 'Fit JB to Roundabout',
            jbOffset: 'JB Boundary Offset',
            copy: '📋 Copy',
            paste: '💾 Paste',
            fineTuning: '🛠️ Basic Tuning',
            sculpting: '🎨 Sculpting (Shapes)',
            moveNodes: 'Move Nodes',
            nodeA: 'Node A',
            nodeB: 'Node B',
            scale: 'Scale (Diameter)',
            shrink: '➖ Shrink',
            expand: '➕ Expand',
            shift: 'Shift Position',
            rotate: 'Rotate Roundabout',
            left: '↺ Left',
            right: 'Right ↻',
            shapeSausage: '🌭 Sausage',
            shapeTrapezoid: '🛸 Trapezoid',
            autoAngle: 'Auto-Angle',
            stretchX: '↔️ Wider',
            squashX: '>< Narrower',
            stretchY: '↕️ Taller',
            squashY: 'v^ Shorter',
            stretchLbl: 'Proportional Stretch (Oval)',
            softBrush: 'Soft Sculpting Brush',
            brushTarget: '📍 Brush Target (°)',
            brushSize: 'Brush Diameter',
            brushAmount: 'Intensity',
            pushIn: '🔽 Push In',
            pullOut: '🔼 Pull Out',
            perfect: 'Roundabout is perfect ✅',
            limit: '⚠️ Limit! Min diameter reached.',
            jbLocked: '<b>❌ Shape locked by Waze</b><br/><span style="font-size:11px; color:#555;">1. Copy properties<br/>2. Delete this JB<br/>3. Draw new JB<br/>4. Fit and Paste</span>',
            jbNewReady: '<b style="color:#2ca02c">New JB selected!</b><br/><span style="color:#555;">Ready to fit and paste.</span>',
            jbNoRing: '<span style="color:#d62728; font-weight:bold;">No roundabout inside JB.</span><br/><span style="color:#555;">Draw JB over a roundabout.</span>',
            jbNoRingSmall: '<span style="color:#d62728; font-weight:bold;">No roundabout inside JB.</span>',
            copied: '<b style="color:#2ca02c">✅ Copied: {0} routes.</b>',
            jbNoRoutes: '<b style="color:#d62728">⚠️ No routes found!</b><br><span style="font-size:10px; color:#777;">(Omni-scan found {1} raw turns, 0 matched JB)</span>',
            pasted: '<b style="color:#2ca02c">✅ Pasted: Name and {0}/{1} routes.</b>',
            jbPasteWarning: 'Be sure to check all routes and instructions after pasting copied routes and instructions.',
            preserveSegmentsNote: 'ℹ️ When reshaping a roundabout, existing segments are used and preserved — no new segments are created.',
            jbFitted: '<b style="color:#2ca02c">✅ Smooth JB ({0}m) fitted!</b>',
            jbFitErr: '<b style="color:#d62728">⚠️ JB creation action not found.</b>',
            geometryErr: '<b style="color:#d62728">⚠️ Out of geometry points!</b>',
            virtDia: 'Virtual Ø: ~{0} m',
            angles: '<div class="pr-subtitle">EXIT ANGLES:</div>',
            nodeAnalysis: '<div class="pr-subtitle">ANALYSIS FROM SELECTED NODE:</div>',
            acute: 'Acute ⚠️',
            errCopy: '<b style="color:#d62728">⚠️ Copy Error</b>',
            errPaste: '<b style="color:#d62728">⚠️ Paste Error</b>',
            errFit: '<b style="color:#d62728">⚠️ Fit Error</b>',
            uturnForbidden: '🚫 No U-Turn',
            moreScripts: 'More scripts by Autotourist ↗'
        },
        ru: {
            title: '☰ Perfect Roundabout',
            makePerfect: 'Сделать идеальный круг',
            fitToNodes: '🔗 Построить по перекрёсткам',
            fitToNodesDone: '<b style="color:#2ca02c">✅ Гладкая фигура построена по {0} перекрёсткам!</b>',
            fitToNodesErr: '<b style="color:#d62728">⚠️ Нужно минимум 2 перекрёстка на кольце.</b>',
            jbFit: 'JB по форме кольца',
            jbOffset: 'Отступ границы JB',
            copy: '📋 Копировать',
            paste: '💾 Вставить',
            fineTuning: '🛠️ Базовая настройка',
            sculpting: '🎨 Формование (Скульптор)',
            moveNodes: 'Двигать узлы',
            nodeA: 'Узел A',
            nodeB: 'Узел Б',
            scale: 'Размер круга',
            shrink: '➖ Меньше',
            expand: '➕ Больше',
            shift: 'Сдвинуть в сторону',
            rotate: 'Вращение кольца',
            left: '↺ Влево',
            right: 'Вправо ↻',
            shapeSausage: '🌭 Сосиска',
            shapeTrapezoid: '🛸 Трапеция',
            autoAngle: 'Авто-угол',
            stretchX: '↔️ Шире',
            squashX: '>< Уже',
            stretchY: '↕️ Выше',
            squashY: 'v^ Ниже',
            stretchLbl: 'Растягивание (Овал)',
            softBrush: 'Мягкое формование (Кисть)',
            brushTarget: '📍 Точка кисти (°)',
            brushSize: 'Диаметр кисти',
            brushAmount: 'Сила (шаг)',
            pushIn: '🔽 Вдавить',
            pullOut: '🔼 Вытянуть',
            perfect: 'Круг идеальный ✅',
            limit: '⚠️ Предел! Достигнут мин. диаметр.',
            jbLocked: '<b>❌ Форма заблокирована Waze</b><br/><span style="font-size:11px; color:#555;">1. Скопируй свойства<br/>2. Удали этот JB<br/>3. Нарисуй новый<br/>4. Подгони и Вставь</span>',
            jbNewReady: '<b style="color:#2ca02c">Новый JB выбран!</b><br/><span style="color:#555;">Можно подгонять и вставлять свойства.</span>',
            jbNoRing: '<span style="color:#d62728; font-weight:bold;">Внутри JB кольцо не найдено.</span><br/><span style="color:#555;">Нарисуйте JB поверх кольца.</span>',
            jbNoRingSmall: '<span style="color:#d62728; font-weight:bold;">Внутри JB кольцо не найдено.</span>',
            copied: '<b style="color:#2ca02c">✅ Скопировано: {0} маршрутов.</b>',
            jbNoRoutes: '<b style="color:#d62728">⚠️ Маршруты не найдены!</b><br><span style="font-size:10px; color:#777;">(Omni-scan нашел {1} маневров, но ни один не подошел к JB)</span>',
            pasted: '<b style="color:#2ca02c">✅ Вставлено: Имя и {0}/{1} маршрутов.</b>',
            jbPasteWarning: 'Обязательно проверьте маршруты и указания после вставки скопированных маршрутов и указаний.',
            preserveSegmentsNote: 'ℹ️ При работе с формой кругового движения используются и сохраняются имеющиеся сегменты, новые не создаются.',
            jbFitted: '<b style="color:#2ca02c">✅ Гладкий JB ({0}м) подогнан!</b>',
            jbFitErr: '<b style="color:#d62728">⚠️ Действие создания JB не найдено.</b>',
            geometryErr: '<b style="color:#d62728">⚠️ На сегменте кончились точки!</b>',
            virtDia: 'Виртуальный Ø: ~{0} м',
            angles: '<div class="pr-subtitle">УГЛЫ СЪЕЗДОВ:</div>',
            nodeAnalysis: '<div class="pr-subtitle">АНАЛИЗ ОТ ВЫБРАННОГО УЗЛА:</div>',
            acute: 'Острый ⚠️',
            errCopy: '<b style="color:#d62728">⚠️ Ошибка копирования</b>',
            errPaste: '<b style="color:#d62728">⚠️ Ошибка вставки</b>',
            errFit: '<b style="color:#d62728">⚠️ Ошибка подгонки JB</b>',
            uturnForbidden: '🚫 Разворот запрещён',
            moreScripts: 'Другие скрипты от Autotourist ↗'
        }
    };

    function t(key, ...args) {
        let str = dict[lang][key] || dict['en'][key] || key;
        args.forEach((arg, i) => { str = str.replace(`{${i}}`, arg); });
        return str;
    }

    function setStatus(html) {
        if (html) {
            statusMessage.innerHTML = html;
            statusMessage.style.display = 'block';
        } else {
            statusMessage.innerHTML = '';
            statusMessage.style.display = 'none';
        }
    }

    const styleConfig = {
        styleContext: {
            labelText: (c) => c?.feature?.properties?.style?.labelText || '',
            labelColor: (c) => c?.feature?.properties?.style?.labelColor || '#000000',
            strokeColor: (c) => c?.feature?.properties?.style?.strokeColor || '#000000',
            fontSize: (c) => c?.feature?.properties?.style?.fontSize || '12px',
            strokeDasharray: (c) => c?.feature?.properties?.style?.strokeDasharray || 'none',
            strokeOpacity: (c) => c?.feature?.properties?.style?.strokeOpacity || 1,
            pointRadius: (c) => c?.feature?.properties?.style?.pointRadius || 0,
            fillColor: (c) => c?.feature?.properties?.style?.fillColor || '#ffffff',
            fillOpacity: (c) => c?.feature?.properties?.style?.fillOpacity || 1
        },
        styleRules: [
            { predicate: (p) => p.type === 'pr_line', style: { strokeWidth: 3, strokeColor: '${strokeColor}', strokeDasharray: '${strokeDasharray}', strokeOpacity: '${strokeOpacity}', pointRadius: 0 } },
            // ТОЛЩИНА КРАСНОЙ ЛИНИИ (strokeWidth):
            { predicate: (p) => p.type === 'pr_thick_line', style: { strokeWidth: 12, strokeColor: '${strokeColor}', strokeDasharray: '${strokeDasharray}', strokeOpacity: '${strokeOpacity}', pointRadius: 0 } },
            { predicate: (p) => p.type === 'pr_label', style: { label: '${labelText}', fontColor: '${labelColor}', labelOutlineColor: '#FFFFFF', labelOutlineWidth: 3, fontSize: '${fontSize}', fontWeight: 'bold', pointRadius: 0 } },
            { predicate: (p) => p.type === 'pr_marker', style: { pointRadius: '${pointRadius}', strokeWidth: 2, strokeColor: '${strokeColor}', fillColor: '${fillColor}', fillOpacity: '${fillOpacity}' } }
        ]
    };

    async function init() {
        await unsafeWindow.SDK_INITIALIZED;
        sdk = getWmeSdk({ scriptId: 'wme-perfect-roundabout', scriptName: 'WME Perfect Roundabout' });
        await sdk.Events.once({ eventName: 'wme-ready' });

        if (unsafeWindow.I18n && unsafeWindow.I18n.locale && unsafeWindow.I18n.locale.toLowerCase().startsWith('ru')) {
            lang = 'ru';
        }

        injectCSS();

        sdk.Map.addLayer({
            layerName: LAYER_NAME,
            styleRules: styleConfig.styleRules,
            styleContext: styleConfig.styleContext
        });

        await buildUI();

        sdk.Events.on({ eventName: 'wme-selection-changed', eventHandler: checkSelection });
        checkSelection();
    }

    function injectCSS() {
        const css = `
            #wme-perfect-ra-panel {
                position: relative;
                visibility: visible;
                background: #ffffff; border: 1px solid #d5e5eb; border-radius: 10px;
                box-shadow: 0 4px 12px rgba(0,0,0,0.08);
                width: 100%; box-sizing: border-box; display: flex; flex-direction: column;
                font-family: "Rubik", "Helvetica Neue", Helvetica, Arial, sans-serif;
                overflow: hidden;
            }
            #wme-pr-header {
                background: linear-gradient(135deg, #74b9d1 0%, #5a9cb3 100%); color: white; padding: 12px;
                font-weight: bold; user-select: none; text-align: center;
                font-size: 14px; text-shadow: 0 1px 2px rgba(0,0,0,0.2); border-radius: 10px 10px 0 0;
            }
            #wme-pr-body {
                padding: 15px; overflow-y: auto; display: flex; flex-direction: column; gap: 12px;
                flex: 1; min-height: 0;
            }
            #wme-pr-body::-webkit-scrollbar { width: 6px; }
            #wme-pr-body::-webkit-scrollbar-track { background: #f4f8fa; }
            #wme-pr-body::-webkit-scrollbar-thumb { background: #b0d0dc; border-radius: 3px; }

            .pr-btn {
                width: 100%; background: #008cc9; color: white; border: none;
                padding: 10px 12px; border-radius: 6px; cursor: pointer; font-weight: 600;
                font-size: 13px; transition: background 0.2s, transform 0.1s;
                box-shadow: 0 2px 4px rgba(0, 140, 201, 0.2);
            }
            .pr-btn:hover:not(:disabled) { background: #0076a8; }
            .pr-btn:active:not(:disabled) { transform: scale(0.98); }
            .pr-btn:disabled { background: #cccccc; color: #888; cursor: not-allowed; box-shadow: none; }
            .pr-btn-jb { background: #16a085; box-shadow: 0 2px 4px rgba(22, 160, 133, 0.2); }
            .pr-btn-jb:hover:not(:disabled) { background: #12876f; }

            .pr-btn-sm {
                background: #f4f6f8; border: 1px solid #dcdcdc; color: #333;
                padding: 6px 8px; border-radius: 6px; cursor: pointer; font-weight: 500;
                font-size: 11px; flex: 1; text-align:center; transition: all 0.2s;
            }
            .pr-btn-sm:hover:not(:disabled) { background: #e2e6ea; border-color: #b0d0dc; }
            .pr-btn-sm:active:not(:disabled) { background: #d4d8db; transform: scale(0.97); }
            .pr-btn-sm:disabled { color: #aaa; background: #fafafa; cursor: not-allowed; border-color: #eee; }

            .pr-dir-btn { flex: none; width: 32px; padding: 4px 0; font-size:14px; line-height:1;}
            .pr-dir-btn.active { background: #008cc9; color: white; border-color: #0076a8; }
            .pr-auto-lbl { font-size: 10px; color: #888; font-style: italic; display: none; align-items: center; justify-content: center; flex: 1; }

            .pr-accordion { border: 1px solid #d5e5eb; border-radius: 6px; background: #fff; }
            .pr-accordion summary {
                background: #f4f8fa; padding: 10px 12px; font-size: 13px; font-weight: 600; color: #333;
                cursor: pointer; user-select: none; outline: none; list-style: none; border-radius: 6px;
                transition: background 0.2s; display: flex; justify-content: space-between; align-items: center;
            }
            .pr-accordion summary:hover { background: #eaf1f4; }
            .pr-accordion summary::-webkit-details-marker { display: none; }
            .pr-accordion summary::after { content: '▼'; color: #74b9d1; font-size: 10px; transition: transform 0.2s; }
            .pr-accordion[open] summary::after { transform: rotate(180deg); }
            .pr-accordion[open] summary { border-bottom-left-radius: 0; border-bottom-right-radius: 0; border-bottom: 1px solid #d5e5eb; }
            .pr-accordion-content {
                padding: 12px; display: flex; flex-direction: column; gap: 15px; background: #fff;
            }

            .pr-group { display: flex; flex-direction: column; gap: 6px; }
            .pr-label { font-size: 10px; color: #777; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
            .pr-val { color: #008cc9; font-weight: 700; float: right; font-size: 12px; text-transform: none; }
            .pr-val-accent { color: #e91e63; font-weight: 700; float: right; font-size: 12px; text-transform: none; }
            .pr-flex-row { display: flex; justify-content: space-between; gap: 6px; align-items: center; }

            input[type=range] { -webkit-appearance: none; width: 100%; background: transparent; margin: 4px 0; }
            input[type=range]:focus { outline: none; }
            input[type=range]::-webkit-slider-runnable-track { width: 100%; height: 6px; cursor: pointer; background: #eaf1f4; border-radius: 3px; border: 1px solid #d5e5eb; }
            input[type=range]::-webkit-slider-thumb { border: 2px solid #fff; height: 16px; width: 16px; border-radius: 50%; background: #008cc9; cursor: pointer; -webkit-appearance: none; margin-top: -6px; box-shadow: 0 2px 4px rgba(0,0,0,0.2); }
            input[type=range]:focus::-webkit-slider-thumb { background: #0076a8; }
            input[type=range].pr-accent-slider::-webkit-slider-thumb { background: #e91e63; }
            input[type=range].pr-accent-slider:focus::-webkit-slider-thumb { background: #c2185b; }

            .pr-grid-3x3 { display: grid; grid-template-columns: repeat(3, 34px); gap: 4px; justify-content: center; margin-top: 4px; }
            .pr-grid-btn { width: 34px; height: 34px; padding: 0; display:flex; align-items:center; justify-content:center; font-size: 14px; border-radius: 6px; }

            #wme-pr-status {
                background: #fdfdfd; padding: 12px; border-radius: 6px; border: 1px solid #d5e5eb;
                font-size: 12px; color: #333; line-height: 1.5; display: none; box-shadow: inset 0 1px 3px rgba(0,0,0,0.02);
            }
            .pr-subtitle { font-weight: 700; color: #555; margin: 10px 0 4px 0; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #eee; padding-bottom: 2px; }
            .pr-dia-text { font-size: 14px; color: #008cc9; font-weight: bold; text-align: center; margin-bottom: 8px; }
            .pr-angle-row { display: flex; justify-content: space-between; margin-top: 3px; border-bottom: 1px dashed #f0f0f0; padding-bottom: 2px; }
            .pr-divider { height: 1px; background: #eee; margin: 4px 0; }
        `;
        const style = document.createElement('style');
        style.innerHTML = css;
        document.head.appendChild(style);
    }

    async function buildUI() {
        const existingPanel = document.getElementById('wme-perfect-ra-panel');
        if (existingPanel) existingPanel.remove();

        const { tabLabel, tabPane } = await sdk.Sidebar.registerScriptTab();
        tabLabel.innerText = t('title');
        tabLabel.title = t('title');

        uiPanel = document.createElement('div');
        uiPanel.id = 'wme-perfect-ra-panel';
        uiPanel.style.visibility = 'visible';

        const titleBar = document.createElement('div');
        titleBar.id = 'wme-pr-header';
        titleBar.innerHTML = t('title');
        uiPanel.appendChild(titleBar);

        const panelBody = document.createElement('div');
        panelBody.id = 'wme-pr-body';

        // 1. MAIN BTN
        btnRound = document.createElement('button');
        btnRound.className = 'pr-btn';
        btnRound.innerText = t('makePerfect');
        btnRound.onclick = processRoundabout;
        panelBody.appendChild(btnRound);

        // 2. JB TOOLS
        jbToolsDiv = document.createElement('div');
        jbToolsDiv.style.display = 'none';

        const jbOffsetWrap = document.createElement('div');
        jbOffsetWrap.className = 'pr-group';
        jbOffsetWrap.style.marginBottom = '10px';
        jbOffsetWrap.innerHTML = `<div class="pr-label">${t('jbOffset')} <span id="pr_jbOffsetLabel" class="pr-val">2.5 м</span></div>`;
        const jbOffsetSlider = document.createElement('input');
        jbOffsetSlider.id = 'pr_jbOffsetSlider';
        jbOffsetSlider.type = 'range';
        jbOffsetSlider.min = '2.0';
        jbOffsetSlider.max = '10.0';
        jbOffsetSlider.step = '0.5';
        jbOffsetSlider.value = '2.5';
        jbOffsetSlider.oninput = (e) => document.getElementById('pr_jbOffsetLabel').innerText = parseFloat(e.target.value).toFixed(1) + ' м';
        jbOffsetWrap.appendChild(jbOffsetSlider);
        jbToolsDiv.appendChild(jbOffsetWrap);

        btnJB = document.createElement('button');
        btnJB.className = 'pr-btn pr-btn-jb';
        btnJB.innerText = t('jbFit');
        btnJB.onclick = fitJBToRoundabout;
        jbToolsDiv.appendChild(btnJB);

        jbCopyPasteDiv = document.createElement('div');
        jbCopyPasteDiv.className = 'pr-flex-row';
        jbCopyPasteDiv.style.marginTop = '10px';

        btnCopyJB = document.createElement('button');
        btnCopyJB.className = 'pr-btn-sm'; btnCopyJB.innerText = t('copy'); btnCopyJB.onclick = copyJBProps;
        btnPasteJB = document.createElement('button');
        btnPasteJB.className = 'pr-btn-sm'; btnPasteJB.innerText = t('paste'); btnPasteJB.onclick = pasteJBProps;

        jbCopyPasteDiv.appendChild(btnCopyJB); jbCopyPasteDiv.appendChild(btnPasteJB);
        jbToolsDiv.appendChild(jbCopyPasteDiv);
        panelBody.appendChild(jbToolsDiv);

        // ==========================================
        // ACCORDION 1: BASIC TUNING
        // ==========================================
        fineTuningDiv = document.createElement('details');
        fineTuningDiv.className = 'pr-accordion';
        fineTuningDiv.innerHTML = `<summary>${t('fineTuning')}</summary>`;
        const ftContent = document.createElement('div');
        ftContent.className = 'pr-accordion-content';

        const moveDiv = document.createElement('div'); moveDiv.className = 'pr-group';
        moveDiv.innerHTML = `<div class="pr-label">${t('moveNodes')}</div>`;
        moveDiv.appendChild(createNodeMoveRow(t('nodeA'), () => bumpNode(true, false), () => bumpNode(true, true)));
        moveDiv.appendChild(createNodeMoveRow(t('nodeB'), () => bumpNode(false, false), () => bumpNode(false, true)));
        ftContent.appendChild(moveDiv);

        const scaleDivWrap = document.createElement('div'); scaleDivWrap.className = 'pr-group';
        scaleDivWrap.innerHTML = `<div class="pr-label">${t('scale')} <span id="pr_scaleDistLabel" class="pr-val">1.0 м</span></div>`;
        const scaleSlider = document.createElement('input');
        scaleSlider.type = 'range'; scaleSlider.min = '0.5'; scaleSlider.max = '3.0'; scaleSlider.step = '0.5'; scaleSlider.value = '1.0';
        scaleSlider.oninput = (e) => document.getElementById('pr_scaleDistLabel').innerText = parseFloat(e.target.value).toFixed(1) + ' м';
        scaleDivWrap.appendChild(scaleSlider);
        const scaleBtns = document.createElement('div'); scaleBtns.className = 'pr-flex-row';
        const btnShrink = document.createElement('button'); btnShrink.className = 'pr-btn-sm'; btnShrink.innerText = t('shrink'); btnShrink.onclick = () => scaleRoundabout(-parseFloat(scaleSlider.value));
        const btnExpand = document.createElement('button'); btnExpand.className = 'pr-btn-sm'; btnExpand.innerText = t('expand'); btnExpand.onclick = () => scaleRoundabout(parseFloat(scaleSlider.value));
        scaleBtns.appendChild(btnShrink); scaleBtns.appendChild(btnExpand);
        scaleDivWrap.appendChild(scaleBtns);
        ftContent.appendChild(scaleDivWrap);

        const rotateDivWrap = document.createElement('div'); rotateDivWrap.className = 'pr-group';
        const rotValues = [1, 3, 5, 10, 15, 20, 25, 30, 35, 40, 45];
        rotateDivWrap.innerHTML = `<div class="pr-label">${t('rotate')} <span id="pr_rotateLabel" class="pr-val">5°</span></div>`;
        const rotateSlider = document.createElement('input');
        rotateSlider.type = 'range'; rotateSlider.min = '0'; rotateSlider.max = (rotValues.length - 1).toString(); rotateSlider.step = '1'; rotateSlider.value = '2';
        rotateSlider.oninput = (e) => document.getElementById('pr_rotateLabel').innerText = rotValues[parseInt(e.target.value)] + '°';
        rotateDivWrap.appendChild(rotateSlider);
        const rotateBtns = document.createElement('div'); rotateBtns.className = 'pr-flex-row';
        const btnRotCCW = document.createElement('button'); btnRotCCW.className = 'pr-btn-sm'; btnRotCCW.innerText = t('left'); btnRotCCW.onclick = () => rotateRoundabout(-rotValues[parseInt(rotateSlider.value)]);
        const btnRotCW = document.createElement('button'); btnRotCW.className = 'pr-btn-sm'; btnRotCW.innerText = t('right'); btnRotCW.onclick = () => rotateRoundabout(rotValues[parseInt(rotateSlider.value)]);
        rotateBtns.appendChild(btnRotCCW); rotateBtns.appendChild(btnRotCW);
        rotateDivWrap.appendChild(rotateBtns);
        ftContent.appendChild(rotateDivWrap);

        const shiftDivWrap = document.createElement('div'); shiftDivWrap.className = 'pr-group';
        shiftDivWrap.innerHTML = `<div class="pr-label">${t('shift')} <span id="pr_shiftDistLabel" class="pr-val">0.6 м</span></div>`;
        const shiftSlider = document.createElement('input');
        shiftSlider.type = 'range'; shiftSlider.min = '0.3'; shiftSlider.max = '3.0'; shiftSlider.step = '0.3'; shiftSlider.value = '0.6';
        shiftSlider.oninput = (e) => document.getElementById('pr_shiftDistLabel').innerText = parseFloat(e.target.value).toFixed(1) + ' м';
        shiftDivWrap.appendChild(shiftSlider);
        const grid = document.createElement('div'); grid.className = 'pr-grid-3x3';
        const arrows = [
            { char: '↖', angle: -45 }, { char: '⬆', angle: 0 }, { char: '↗', angle: 45 },
            { char: '⬅', angle: -90 }, { char: '•', angle: null }, { char: '➡', angle: 90 },
            { char: '↙', angle: -135 }, { char: '⬇', angle: 180 }, { char: '↘', angle: 135 }
        ];
        arrows.forEach(arr => {
            const btn = document.createElement('button'); btn.innerText = arr.char; btn.className = 'pr-btn-sm pr-grid-btn';
            if (arr.angle === null) btn.style.visibility = 'hidden';
            else btn.onclick = () => shiftEntireRoundabout(arr.angle, parseFloat(shiftSlider.value));
            grid.appendChild(btn);
        });
        shiftDivWrap.appendChild(grid);
        ftContent.appendChild(shiftDivWrap);

        fineTuningDiv.appendChild(ftContent);
        panelBody.appendChild(fineTuningDiv);

        // ==========================================
        // ACCORDION 2: SCULPTING (SMART SHAPES)
        // ==========================================
        sculptDiv = document.createElement('details');
        sculptDiv.className = 'pr-accordion';
        sculptDiv.innerHTML = `<summary>${t('sculpting')}</summary>`;
        const scContent = document.createElement('div');
        scContent.className = 'pr-accordion-content';

        // 2.0 FIT TO NODES (Гладкая фигура по перекрёсткам без их сдвига)
        const fitNodesBtn = document.createElement('button');
        fitNodesBtn.className = 'pr-btn';
        fitNodesBtn.style.background = '#6c5ce7';
        fitNodesBtn.style.boxShadow = '0 2px 4px rgba(108, 92, 231, 0.25)';
        fitNodesBtn.innerText = t('fitToNodes');
        fitNodesBtn.onclick = fitShapeToNodes;
        scContent.appendChild(fitNodesBtn);

        const divdrFit = document.createElement('div');
        divdrFit.className = 'pr-divider';
        scContent.appendChild(divdrFit);

        // 2.1 SHAPE PRESETS (Smart Orientation)
        const presetsWrap = document.createElement('div'); presetsWrap.className = 'pr-group';

        // Sausage
        const sausageRow = document.createElement('div');
        sausageRow.innerHTML = `<div class="pr-label" style="margin-bottom:2px;">${t('shapeSausage')}</div>`;
        const sBox = document.createElement('div'); sBox.className = 'pr-flex-row';
        const btnSausage = document.createElement('button'); btnSausage.className = 'pr-btn-sm'; btnSausage.innerText = t('shapeSausage'); btnSausage.onclick = () => applyShape('sausage');
        btnSausage.style.flex = '2';
        const sDirH = document.createElement('button'); sDirH.id = 'sDirH'; sDirH.className = 'pr-btn-sm pr-dir-btn active'; sDirH.innerText = '↔';
        const sDirV = document.createElement('button'); sDirV.id = 'sDirV'; sDirV.className = 'pr-btn-sm pr-dir-btn'; sDirV.innerText = '↕';
        const sAuto = document.createElement('span'); sAuto.id = 'sAuto'; sAuto.className = 'pr-auto-lbl'; sAuto.innerText = t('autoAngle');

        sDirH.onclick = () => { prState.sausageDir = 'H'; sDirH.classList.add('active'); sDirV.classList.remove('active'); };
        sDirV.onclick = () => { prState.sausageDir = 'V'; sDirV.classList.add('active'); sDirH.classList.remove('active'); };

        sBox.appendChild(btnSausage); sBox.appendChild(sDirH); sBox.appendChild(sDirV); sBox.appendChild(sAuto);
        sausageRow.appendChild(sBox);
        presetsWrap.appendChild(sausageRow);

        // Trapezoid
        const trapRow = document.createElement('div'); trapRow.style.marginTop = '8px';
        trapRow.innerHTML = `<div class="pr-label" style="margin-bottom:2px;">${t('shapeTrapezoid')}</div>`;
        const tBox = document.createElement('div'); tBox.className = 'pr-flex-row';
        const btnTrapezoid = document.createElement('button'); btnTrapezoid.className = 'pr-btn-sm'; btnTrapezoid.innerText = t('shapeTrapezoid'); btnTrapezoid.onclick = () => applyShape('trapezoid');
        btnTrapezoid.style.flex = '2';
        const tDirU = document.createElement('button'); tDirU.id = 'tDirU'; tDirU.className = 'pr-btn-sm pr-dir-btn active'; tDirU.innerText = '⬆';
        const tDirR = document.createElement('button'); tDirR.id = 'tDirR'; tDirR.className = 'pr-btn-sm pr-dir-btn'; tDirR.innerText = '➡';
        const tDirD = document.createElement('button'); tDirD.id = 'tDirD'; tDirD.className = 'pr-btn-sm pr-dir-btn'; tDirD.innerText = '⬇';
        const tDirL = document.createElement('button'); tDirL.id = 'tDirL'; tDirL.className = 'pr-btn-sm pr-dir-btn'; tDirL.innerText = '⬅';
        const tAuto = document.createElement('span'); tAuto.id = 'tAuto'; tAuto.className = 'pr-auto-lbl'; tAuto.innerText = t('autoAngle');

        const setTrapDir = (dir, btn) => {
            prState.trapDir = dir;
            [tDirU, tDirR, tDirD, tDirL].forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        };
        tDirU.onclick = () => setTrapDir('U', tDirU); tDirR.onclick = () => setTrapDir('R', tDirR);
        tDirD.onclick = () => setTrapDir('D', tDirD); tDirL.onclick = () => setTrapDir('L', tDirL);

        tBox.appendChild(btnTrapezoid); tBox.appendChild(tDirU); tBox.appendChild(tDirR); tBox.appendChild(tDirD); tBox.appendChild(tDirL); tBox.appendChild(tAuto);
        trapRow.appendChild(tBox);
        presetsWrap.appendChild(trapRow);

        scContent.appendChild(presetsWrap);
        const divdr0 = document.createElement('div'); divdr0.className = 'pr-divider'; scContent.appendChild(divdr0);

        // 2.2 PROPORTIONAL STRETCH (OVALS)
        const stretchWrap = document.createElement('div'); stretchWrap.className = 'pr-group';
        stretchWrap.innerHTML = `<div class="pr-label">${t('stretchLbl')}</div>`;
        const stretchRowX = document.createElement('div'); stretchRowX.className = 'pr-flex-row';
        const btnStrX = document.createElement('button'); btnStrX.className = 'pr-btn-sm'; btnStrX.innerText = t('stretchX'); btnStrX.onclick = () => transformShape(1.1, 1.0);
        const btnSqX = document.createElement('button'); btnSqX.className = 'pr-btn-sm'; btnSqX.innerText = t('squashX'); btnSqX.onclick = () => transformShape(0.9, 1.0);
        stretchRowX.appendChild(btnSqX); stretchRowX.appendChild(btnStrX);
        const stretchRowY = document.createElement('div'); stretchRowY.className = 'pr-flex-row';
        const btnStrY = document.createElement('button'); btnStrY.className = 'pr-btn-sm'; btnStrY.innerText = t('stretchY'); btnStrY.onclick = () => transformShape(1.0, 1.1);
        const btnSqY = document.createElement('button'); btnSqY.className = 'pr-btn-sm'; btnSqY.innerText = t('squashY'); btnSqY.onclick = () => transformShape(1.0, 0.9);
        stretchRowY.appendChild(btnSqY); stretchRowY.appendChild(btnStrY);
        stretchWrap.appendChild(stretchRowX); stretchWrap.appendChild(stretchRowY);
        scContent.appendChild(stretchWrap);

        const divdr = document.createElement('div'); divdr.className = 'pr-divider'; scContent.appendChild(divdr);

        // 2.3 SOFT BRUSH (MARKER TARGET)
        const brushWrap = document.createElement('div'); brushWrap.className = 'pr-group';
        brushWrap.innerHTML = `<div class="pr-label">${t('softBrush')}</div>`;

        const targetSliderWrap = document.createElement('div');
        targetSliderWrap.innerHTML = `<div class="pr-flex-row"><span style="font-size:11px; color:#555; font-weight:bold;">${t('brushTarget')}</span> <span id="pr_brushTargetLabel" class="pr-val-accent">0°</span></div>`;
        const targetSlider = document.createElement('input');
        targetSlider.type = 'range'; targetSlider.className = 'pr-accent-slider'; targetSlider.min = '0'; targetSlider.max = '359'; targetSlider.step = '1'; targetSlider.value = '0';
        targetSlider.oninput = (e) => {
            prState.brushAngle = parseFloat(e.target.value);
            document.getElementById('pr_brushTargetLabel').innerText = prState.brushAngle + '°';
            checkAnglesAndDraw();
        };
        targetSliderWrap.appendChild(targetSlider);
        brushWrap.appendChild(targetSliderWrap);

        const brushSliderWrap = document.createElement('div');
        brushSliderWrap.innerHTML = `<div class="pr-flex-row"><span style="font-size:11px; color:#555;">${t('brushSize')}:</span> <span id="pr_brushLabel" class="pr-val">20 м</span></div>`;
        const brushSlider = document.createElement('input');
        brushSlider.type = 'range'; brushSlider.min = '10'; brushSlider.max = '50'; brushSlider.step = '5'; brushSlider.value = '20';
        brushSlider.oninput = (e) => document.getElementById('pr_brushLabel').innerText = e.target.value + ' м';
        brushSliderWrap.appendChild(brushSlider);
        brushWrap.appendChild(brushSliderWrap);

        const amtSliderWrap = document.createElement('div');
        amtSliderWrap.innerHTML = `<div class="pr-flex-row"><span style="font-size:11px; color:#555;">${t('brushAmount')}:</span> <span id="pr_brushAmtLabel" class="pr-val">2.0 м</span></div>`;
        const amtSlider = document.createElement('input');
        amtSlider.type = 'range'; amtSlider.min = '0.5'; amtSlider.max = '5.0'; amtSlider.step = '0.5'; amtSlider.value = '2.0';
        amtSlider.oninput = (e) => document.getElementById('pr_brushAmtLabel').innerText = parseFloat(e.target.value).toFixed(1) + ' м';
        amtSliderWrap.appendChild(amtSlider);
        brushWrap.appendChild(amtSliderWrap);

        const brushBtns = document.createElement('div'); brushBtns.className = 'pr-flex-row';
        const btnPush = document.createElement('button'); btnPush.className = 'pr-btn-sm'; btnPush.innerText = t('pushIn');
        btnPush.onclick = () => softSculpt(-parseFloat(amtSlider.value), parseFloat(brushSlider.value));
        const btnPull = document.createElement('button'); btnPull.className = 'pr-btn-sm'; btnPull.innerText = t('pullOut');
        btnPull.onclick = () => softSculpt(parseFloat(amtSlider.value), parseFloat(brushSlider.value));

        brushBtns.appendChild(btnPush); brushBtns.appendChild(btnPull);
        brushWrap.appendChild(brushBtns);

        scContent.appendChild(brushWrap);
        sculptDiv.appendChild(scContent);

        sculptDiv.addEventListener('toggle', (e) => {
            checkAnglesAndDraw();
        });

        panelBody.appendChild(sculptDiv);

        // STATUS AREA
        statusMessage = document.createElement('div');
        statusMessage.id = 'wme-pr-status';
        panelBody.appendChild(statusMessage);

        // Note: existing segments are preserved
        const preserveNote = document.createElement('div');
        Object.assign(preserveNote.style, {
            marginTop: '4px',
            padding: '7px 9px',
            background: '#f4f8fa',
            border: '1px solid #d5e5eb',
            borderRadius: '6px',
            fontSize: '11px',
            color: '#555',
            lineHeight: '1.35'
        });
        preserveNote.textContent = t('preserveSegmentsNote');
        panelBody.appendChild(preserveNote);

        // Author profile footer link
        const authorFooter = document.createElement('div');
        Object.assign(authorFooter.style, {
            marginTop: '4px',
            paddingTop: '10px',
            borderTop: '1px solid #e0e0e0',
            textAlign: 'center',
            fontSize: '11.5px'
        });
        const authorLink = document.createElement('a');
        authorLink.href = lang === 'ru'
            ? 'https://greasyfork.org/ru/users/1670546-autotourist'
            : 'https://greasyfork.org/en/users/1670546-autotourist';
        authorLink.target = '_blank';
        authorLink.rel = 'noopener noreferrer';
        authorLink.textContent = t('moreScripts');
        Object.assign(authorLink.style, {
            color: '#1e88e5',
            textDecoration: 'none',
            fontWeight: '500'
        });
        authorLink.addEventListener('mouseenter', () => { authorLink.style.textDecoration = 'underline'; });
        authorLink.addEventListener('mouseleave', () => { authorLink.style.textDecoration = 'none'; });
        authorFooter.appendChild(authorLink);
        panelBody.appendChild(authorFooter);

        uiPanel.appendChild(panelBody);
        tabPane.appendChild(uiPanel);
    }

    function createNodeMoveRow(label, ccwAction, cwAction) {
        const row = document.createElement('div');
        row.className = 'pr-flex-row';
        row.style.justifyContent = 'flex-start';

        const span = document.createElement('span');
        span.innerText = label;
        span.style.fontSize = '11px';
        span.style.width = '55px';

        const btnCCW = document.createElement('button');
        btnCCW.className = 'pr-btn-sm'; btnCCW.innerText = '↺'; btnCCW.style.flex = '0 0 36px'; btnCCW.onclick = ccwAction;

        const btnCW = document.createElement('button');
        btnCW.className = 'pr-btn-sm'; btnCW.innerText = '↻'; btnCW.style.flex = '0 0 36px'; btnCW.onclick = cwAction;

        row.appendChild(span);
        row.appendChild(btnCCW);
        row.appendChild(btnCW);
        return row;
    }

    // --- CORE SELECTION & MATH ---

    function getActiveRoundabout() {
        const selection = sdk.Editing.getSelection();
        if (!selection || selection.ids.length === 0) return null;

        if (selection.objectType === 'segment') {
            const seg = sdk.DataModel.Segments.getById({ segmentId: selection.ids[0] });
            if (seg && seg.junctionId) return { junctionId: seg.junctionId, type: 'segment', id: seg.id };
        } else if (selection.objectType === 'node') {
            const node = sdk.DataModel.Nodes.getById({ nodeId: selection.ids[0] });
            if (node && node.connectedSegmentIds) {
                for (let segId of node.connectedSegmentIds) {
                    const seg = sdk.DataModel.Segments.getById({ segmentId: segId });
                    if (seg && seg.junctionId) return { junctionId: seg.junctionId, type: 'node', id: node.id };
                }
            }
        }
        return null;
    }

    function getTrueJunctionCenter(segmentIds) {
        let minX = Infinity, maxX = -Infinity;
        let minY = Infinity, maxY = -Infinity;
        segmentIds.forEach(id => {
            const seg = sdk.DataModel.Segments.getById({ segmentId: id });
            seg.geometry.coordinates.forEach(c => {
                if (c[0] < minX) minX = c[0];
                if (c[0] > maxX) maxX = c[0];
                if (c[1] < minY) minY = c[1];
                if (c[1] > maxY) maxY = c[1];
            });
        });
        return [(minX + maxX) / 2, (minY + maxY) / 2];
    }

    function getStableNumbering(junctionId, segmentIds, centerCoords) {
        if (numberingCache[junctionId]) {
            let isValid = true;
            segmentIds.forEach(id => {
                let s = sdk.DataModel.Segments.getById({segmentId: id});
                if (!numberingCache[junctionId][s.fromNodeId] || !numberingCache[junctionId][s.toNodeId]) isValid = false;
            });
            if (isValid) return numberingCache[junctionId];
        }

        let adj = {};
        let nodesSet = new Set();
        segmentIds.forEach(id => {
            let s = sdk.DataModel.Segments.getById({segmentId: id});
            if (!adj[s.fromNodeId]) adj[s.fromNodeId] = [];
            if (!adj[s.toNodeId]) adj[s.toNodeId] = [];
            adj[s.fromNodeId].push(s.toNodeId);
            adj[s.toNodeId].push(s.fromNodeId);
            nodesSet.add(s.fromNodeId);
            nodesSet.add(s.toNodeId);
        });

        let nodes = Array.from(nodesSet);
        if(nodes.length === 0) return {};

        let node1 = nodes[0];
        let minBearingDiff = 360;
        nodes.forEach(id => {
            let c = sdk.DataModel.Nodes.getById({nodeId: id}).geometry.coordinates;
            let b = turf.bearing(centerCoords, c);
            if (b < 0) b += 360;
            let diff = Math.min(b, 360 - b);
            if (diff < minBearingDiff) {
                minBearingDiff = diff;
                node1 = id;
            }
        });

        let neighbors = adj[node1];
        let nA = neighbors[0];
        let nB = neighbors[1];
        let c1 = sdk.DataModel.Nodes.getById({nodeId: node1}).geometry.coordinates;
        let cA = sdk.DataModel.Nodes.getById({nodeId: nA}).geometry.coordinates;

        let b1 = turf.bearing(centerCoords, c1);
        let bA = turf.bearing(centerCoords, cA);

        let diffA = bA - b1;
        if(diffA < 0) diffA += 360;
        let isACW = (diffA > 0 && diffA < 180);

        let numbering = {};
        let current = node1;
        let prev = null;
        let count = 1;

        while (count <= nodes.length) {
            numbering[current] = count;
            let nextNeighbors = adj[current];
            let next;
            if (count === 1) {
                next = isACW ? nA : nB;
            } else {
                next = nextNeighbors[0] === prev ? nextNeighbors[1] : nextNeighbors[0];
            }
            prev = current;
            current = next;
            count++;
        }

        numberingCache[junctionId] = numbering;
        return numbering;
    }

    function isPerfectCircle(segmentIds, centerCoords) {
        let min = Infinity, max = -Infinity;
        segmentIds.forEach(id => {
            const seg = sdk.DataModel.Segments.getById({ segmentId: id });
            seg.geometry.coordinates.forEach(coord => {
                const d = turf.distance(centerCoords, coord, { units: 'meters' });
                if (d < min) min = d;
                if (d > max) max = d;
            });
        });
        return (max - min) < 0.5;
    }

    function updateUIDirectionStates() {
        const sH = document.getElementById('sDirH'), sV = document.getElementById('sDirV'), sAuto = document.getElementById('sAuto');
        const tU = document.getElementById('tDirU'), tR = document.getElementById('tDirR'), tD = document.getElementById('tDirD'), tL = document.getElementById('tDirL'), tAuto = document.getElementById('tAuto');

        if (prState.isPerfect) {
            [sH, sV, tU, tR, tD, tL].forEach(b => { if(b) b.style.display = 'block'; });
            if (sAuto) sAuto.style.display = 'none';
            if (tAuto) tAuto.style.display = 'none';
        } else {
            [sH, sV, tU, tR, tD, tL].forEach(b => { if(b) b.style.display = 'none'; });
            if (sAuto) sAuto.style.display = 'flex';
            if (tAuto) tAuto.style.display = 'flex';
        }
    }

    // --- ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ РАБОТЫ С ГРАФОМ ПОВОРОТОВ, SDK TURNS И ВЕРШИНАМИ (VERTEX) ---

    function normalizeDir(d) {
        if (d === true || d === 'fwd' || d === 1 || d === '1' || d === 'FORWARD') return 'fwd';
        if (d === false || d === 'rev' || d === 0 || d === '0' || d === 'REVERSE') return 'rev';
        return null;
    }

    function getVertexObj(W, tg, segId, dirStr) {
        const isFwd = (normalizeDir(dirStr) === 'fwd');
        const seg = W.model.segments.getObjectById(segId);

        if (seg) {
            if (isFwd && typeof seg.getFwdVertex === 'function') return seg.getFwdVertex();
            if (!isFwd && typeof seg.getRevVertex === 'function') return seg.getRevVertex();
            if (typeof seg.getVertex === 'function') {
                try {
                    let v = seg.getVertex(isFwd);
                    if (v) return v;
                } catch (e) {}
                try {
                    let v = seg.getVertex(isFwd ? 'fwd' : 'rev');
                    if (v) return v;
                } catch (e) {}
            }
        }

        if (tg && typeof tg.getVertex === 'function') {
            try {
                let v = tg.getVertex(segId, isFwd);
                if (v) return v;
            } catch (e) {}
            try {
                let v = tg.getVertex(segId, isFwd ? 'fwd' : 'rev');
                if (v) return v;
            } catch (e) {}
            if (seg) {
                try {
                    let v = tg.getVertex(seg, isFwd);
                    if (v) return v;
                } catch (e) {}
                try {
                    let v = tg.getVertex(seg, isFwd ? 'fwd' : 'rev');
                    if (v) return v;
                } catch (e) {}
            }
        }

        try {
            const VertexClass = unsafeWindow.require("Waze/Model/Graph/Vertex");
            if (VertexClass) return new VertexClass(segId, isFwd);
        } catch (e) {}

        return {
            segmentID: segId,
            direction: isFwd,
            getSegmentID: () => segId,
            getDirection: () => isFwd,
            isForward: () => isFwd,
            isReverse: () => !isFwd,
            getID: () => `${segId}${isFwd ? 'f' : 'r'}`
        };
    }

    function collectAllTurnsFromTurnGraph(W, tg, nativeJB, jbSegIds, externalSegIds) {
        const collected = new Set();
        if (!W || !W.model) return collected;

        const addTurnCandidate = (item) => {
            if (!item || typeof item !== 'object') return;
            if (typeof item.getTurnData === 'function' || item.turnData || item.attributes?.turnData) {
                collected.add(item);
            }
        };

        const scanContainer = (container, depth = 0) => {
            if (!container || depth > 3) return;
            if (Array.isArray(container)) {
                container.forEach(el => scanContainer(el, depth + 1));
            } else if (container instanceof Map || container instanceof Set) {
                for (let val of container.values()) {
                    scanContainer(val, depth + 1);
                }
            } else if (typeof container === 'object') {
                if (typeof container.getTurnData === 'function' || container.turnData || container.attributes?.turnData) {
                    addTurnCandidate(container);
                    return;
                }
                for (let k of Object.keys(container)) {
                    let val = container[k];
                    if (val && typeof val === 'object') {
                        scanContainer(val, depth + 1);
                    }
                }
            }
        };

        if (W.model.turns && W.model.turns.objects) scanContainer(Object.values(W.model.turns.objects));
        if (W.model.paths && W.model.paths.objects) scanContainer(Object.values(W.model.paths.objects));
        if (W.model.farTurns && W.model.farTurns.objects) scanContainer(Object.values(W.model.farTurns.objects));

        if (nativeJB) {
            if (typeof nativeJB.getTurns === 'function') {
                try { scanContainer(nativeJB.getTurns()); } catch (e) {}
            }
            if (typeof nativeJB.getFarTurns === 'function') {
                try { scanContainer(nativeJB.getFarTurns()); } catch (e) {}
            }
            if (nativeJB.attributes) {
                if (nativeJB.attributes.turns) scanContainer(nativeJB.attributes.turns);
                if (nativeJB.attributes.paths) scanContainer(nativeJB.attributes.paths);
                if (nativeJB.attributes.farTurns) scanContainer(nativeJB.attributes.farTurns);
            }
        }

        if (tg) {
            if (typeof tg.getAllTurns === 'function') {
                try { scanContainer(tg.getAllTurns()); } catch (e) {}
            }
            if (typeof tg.getFarTurns === 'function') {
                try { scanContainer(tg.getFarTurns()); } catch (e) {}
            }

            Object.keys(tg).forEach(k => {
                if (tg[k] && typeof tg[k] === 'object') {
                    scanContainer(tg[k], 0);
                }
            });

            const allRelevantSegIds = [...(jbSegIds || []), ...(externalSegIds || [])];
            allRelevantSegIds.forEach(sid => {
                ['fwd', 'rev'].forEach(d => {
                    const v = getVertexObj(W, tg, sid, d);
                    if (!v) return;
                    ['getOutTurns', 'getInTurns', 'getTurnsFrom', 'getTurnsTo', 'getOutEdges', 'getFarTurnsFromVertex'].forEach(fnName => {
                        if (typeof tg[fnName] === 'function') {
                            try {
                                let res = tg[fnName](v);
                                if (res) scanContainer(res, 1);
                            } catch (e) {}
                        }
                    });
                });
            });
        }

        return collected;
    }

    function queryTurnFromGraph(W, tg, fromSegId, fromDirStr, toSegId, toDirStr, precollectedTurns) {
        const fNorm = normalizeDir(fromDirStr);
        const tNorm = normalizeDir(toDirStr);
        if (!fNorm || !tNorm) return null;

        let directTurn = null;

        if (tg) {
            const fv = getVertexObj(W, tg, fromSegId, fNorm);
            const tv = getVertexObj(W, tg, toSegId, tNorm);

            if (fv && tv) {
                if (typeof tg.getFarTurn === 'function') {
                    try {
                        let turn = tg.getFarTurn(fv, tv);
                        if (turn) directTurn = turn;
                    } catch (e) {}
                }
                if (!directTurn && typeof tg.getTurn === 'function') {
                    try {
                        let turn = tg.getTurn(fv, tv);
                        if (turn) directTurn = turn;
                    } catch (e) {}
                }
                if (!directTurn && typeof tg.getTurnThroughNode === 'function') {
                    try {
                        let fSeg = W.model.segments.getObjectById(fromSegId);
                        let nodeId = fSeg ? (fNorm === 'fwd' ? fSeg.attributes.toNodeID : fSeg.attributes.fromNodeID) : null;
                        let nodeObj = nodeId ? W.model.nodes.getObjectById(nodeId) : null;
                        if (nodeObj) {
                            let turn = tg.getTurnThroughNode(nodeObj, fv, tv);
                            if (turn) directTurn = turn;
                        }
                    } catch (e) {}
                }
            }
        }

        if (precollectedTurns) {
            let bestMatch = directTurn;
            let bestScore = -1;
            if (directTurn) {
                let dExt = extractTurnDataSafely(directTurn);
                if (dExt && dExt.turnData) {
                    let td = dExt.turnData;
                    let hasPath = Array.isArray(typeof td.getPath === 'function' ? td.getPath() : td.path) && (typeof td.getPath === 'function' ? td.getPath() : td.path).length > 0;
                    let hasGuid = Boolean(typeof td.getTurnGuidance === 'function' ? td.getTurnGuidance() : td.turnGuidance);
                    let hasRestr = Array.isArray(typeof td.getRestrictions === 'function' ? td.getRestrictions() : td.restrictions) && (typeof td.getRestrictions === 'function' ? td.getRestrictions() : td.restrictions).length > 0;
                    bestScore = (hasPath ? 10 : 0) + (hasGuid ? 20 : 0) + (hasRestr ? 20 : 0);
                }
            }

            for (let turnObj of precollectedTurns) {
                let ext = extractTurnDataSafely(turnObj);
                if (ext && ext.fromSeg === fromSegId && ext.fromDir === fNorm && ext.toSeg === toSegId && ext.toDir === tNorm) {
                    let td = ext.turnData;
                    let score = 0;
                    if (td) {
                        let hasPath = Array.isArray(typeof td.getPath === 'function' ? td.getPath() : td.path) && (typeof td.getPath === 'function' ? td.getPath() : td.path).length > 0;
                        let hasGuid = Boolean(typeof td.getTurnGuidance === 'function' ? td.getTurnGuidance() : td.turnGuidance);
                        let hasRestr = Array.isArray(typeof td.getRestrictions === 'function' ? td.getRestrictions() : td.restrictions) && (typeof td.getRestrictions === 'function' ? td.getRestrictions() : td.restrictions).length > 0;
                        score = (hasPath ? 10 : 0) + (hasGuid ? 20 : 0) + (hasRestr ? 20 : 0);
                    }
                    if (!bestMatch || score > bestScore) {
                        bestMatch = turnObj;
                        bestScore = score;
                    }
                }
            }
            if (bestMatch) return bestMatch;
        }

        return directTurn;
    }

    function isTurnBelongingToJB(turnData, jbId, jbSegIdsSet) {
        if (!turnData) return false;

        let xroads = typeof turnData.getCrossroads === 'function' ? turnData.getCrossroads() : turnData.crossroads;
        if (xroads && typeof xroads.includes === 'function' && xroads.includes(jbId)) return true;

        let bigJId = typeof turnData.getBigJunctionID === 'function' ? turnData.getBigJunctionID() : (turnData.bigJunctionID || turnData.junctionID);
        if (bigJId !== undefined && bigJId !== null && bigJId === jbId) return true;

        let path = typeof turnData.getPath === 'function' ? turnData.getPath() : (turnData.path || turnData.segmentIDs || turnData.pathSegIDs || []);
        if (path && Array.isArray(path) && path.length > 0) {
            for (let p of path) {
                let pid = (typeof p === 'object' && p !== null) ? (typeof p.getSegmentID === 'function' ? p.getSegmentID() : (p.segmentID || p.id)) : p;
                if (jbSegIdsSet.has(pid)) return true;
            }
        }

        return false;
    }

    function checkTurnAllowedState(turnData) {
        if (!turnData) return false;
        if (typeof turnData.isAllowed === 'function') return Boolean(turnData.isAllowed());
        if (typeof turnData.isOpen === 'function') return Boolean(turnData.isOpen());
        if (typeof turnData.getState === 'function') {
            let st = turnData.getState();
            if (typeof st === 'string') return st.toUpperCase() === 'ALLOWED' || st.toUpperCase() === 'OPEN';
            if (typeof st === 'number') return st === 1;
        }
        if (turnData.state !== undefined) {
            if (typeof turnData.state === 'string') return turnData.state.toUpperCase() === 'ALLOWED' || turnData.state.toUpperCase() === 'OPEN';
            if (typeof turnData.state === 'number') return turnData.state === 1;
        }
        return false;
    }

    function getSdkTurnsIndex(jbNodeIds) {
        const index = new Map();
        try {
            if (!sdk || !sdk.DataModel || !sdk.DataModel.Turns) {
                return index;
            }
            let allSdkTurns = [];
            if (typeof sdk.DataModel.Turns.getAll === 'function') {
                allSdkTurns.push(...(sdk.DataModel.Turns.getAll() || []));
            }
            if (jbNodeIds && typeof sdk.DataModel.Turns.getTurnsThroughNode === 'function') {
                jbNodeIds.forEach(nid => {
                    try {
                        let nodeTurns = sdk.DataModel.Turns.getTurnsThroughNode({ nodeId: nid });
                        if (Array.isArray(nodeTurns)) allSdkTurns.push(...nodeTurns);
                    } catch (e) {}
                });
            }

            allSdkTurns.forEach(st => {
                if (!st) return;
                const fromSeg = st.fromSegmentId !== undefined ? st.fromSegmentId : st.fromSegmentID;
                const toSeg = st.toSegmentId !== undefined ? st.toSegmentId : st.toSegmentID;
                if (!fromSeg || !toSeg) return;

                let fromDir = null;
                let toDir = null;

                if (st.fromSegmentDirection !== undefined) {
                    fromDir = normalizeDir(st.fromSegmentDirection);
                } else if (st.isFromSegmentForward !== undefined) {
                    fromDir = st.isFromSegmentForward ? 'fwd' : 'rev';
                } else {
                    const fSeg = sdk.DataModel.Segments.getById({ segmentId: fromSeg });
                    if (fSeg) {
                        if (st.fromNodeId !== undefined) {
                            fromDir = (fSeg.toNodeId === st.fromNodeId) ? 'fwd' : 'rev';
                        } else if (jbNodeIds && jbNodeIds.size > 0) {
                            if (jbNodeIds.has(fSeg.toNodeId)) fromDir = 'fwd';
                            else if (jbNodeIds.has(fSeg.fromNodeId)) fromDir = 'rev';
                        }
                    }
                }

                if (st.toSegmentDirection !== undefined) {
                    toDir = normalizeDir(st.toSegmentDirection);
                } else if (st.isToSegmentForward !== undefined) {
                    toDir = st.isToSegmentForward ? 'fwd' : 'rev';
                } else {
                    const tSeg = sdk.DataModel.Segments.getById({ segmentId: toSeg });
                    if (tSeg) {
                        if (st.toNodeId !== undefined) {
                            toDir = (tSeg.fromNodeId === st.toNodeId) ? 'fwd' : 'rev';
                        } else if (jbNodeIds && jbNodeIds.size > 0) {
                            if (jbNodeIds.has(tSeg.fromNodeId)) toDir = 'fwd';
                            else if (jbNodeIds.has(tSeg.toNodeId)) toDir = 'rev';
                        }
                    }
                }

                if (fromDir && toDir) {
                    const key = `${fromSeg}_${fromDir}_${toSeg}_${toDir}`;
                    const existing = index.get(key);
                    const isJBRelated = Boolean(st.bigJunctionId || st.junctionBoxId || st.isPathTurn || (Array.isArray(st.pathSegmentIds) && st.pathSegmentIds.length > 0));
                    const hasRichProps = Boolean(st.turnGuidance || st.instructionOpcode || (Array.isArray(st.restrictions) && st.restrictions.length > 0));
                    if (!existing || isJBRelated || hasRichProps) {
                        index.set(key, st);
                    }
                }
            });
        } catch (e) {
            console.warn("WME Perfect Roundabout getSdkTurnsIndex Warning:", e);
        }
        return index;
    }

    function getJBExternalPairs(W, nativeJB) {
        const jbSegIds = nativeJB.attributes.segIDs || [];
        const jbSegIdsSet = new Set(jbSegIds);
        const jbNodeIds = new Set();

        jbSegIds.forEach(sid => {
            let s = W.model.segments.getObjectById(sid);
            if (s) {
                jbNodeIds.add(s.attributes.fromNodeID);
                jbNodeIds.add(s.attributes.toNodeID);
            }
        });

        let ingressList = [];
        let egressList = [];
        let externalSegIds = [];

        Object.values(W.model.segments.objects).forEach(seg => {
            let sid = seg.attributes.id;
            if (!jbSegIdsSet.has(sid)) {
                const toInJB = jbNodeIds.has(seg.attributes.toNodeID);
                const fromInJB = jbNodeIds.has(seg.attributes.fromNodeID);

                if (toInJB || fromInJB) {
                    externalSegIds.push(sid);
                }

                if (toInJB && !fromInJB) {
                    if (seg.attributes.fwdDirection) {
                        ingressList.push({ id: sid, dir: 'fwd', nodeId: seg.attributes.toNodeID });
                    }
                    if (seg.attributes.revDirection) {
                        egressList.push({ id: sid, dir: 'rev', nodeId: seg.attributes.toNodeID });
                    }
                } else if (fromInJB && !toInJB) {
                    if (seg.attributes.revDirection) {
                        ingressList.push({ id: sid, dir: 'rev', nodeId: seg.attributes.fromNodeID });
                    }
                    if (seg.attributes.fwdDirection) {
                        egressList.push({ id: sid, dir: 'fwd', nodeId: seg.attributes.fromNodeID });
                    }
                } else if (toInJB && fromInJB) {
                    if (seg.attributes.fwdDirection) {
                        ingressList.push({ id: sid, dir: 'fwd', nodeId: seg.attributes.toNodeID });
                        egressList.push({ id: sid, dir: 'fwd', nodeId: seg.attributes.fromNodeID });
                    }
                    if (seg.attributes.revDirection) {
                        ingressList.push({ id: sid, dir: 'rev', nodeId: seg.attributes.fromNodeID });
                        egressList.push({ id: sid, dir: 'rev', nodeId: seg.attributes.toNodeID });
                    }
                }
            }
        });

        return { jbSegIds, jbSegIdsSet, jbNodeIds, ingressList, egressList, externalSegIds };
    }

    // --- ПРАВИЛЬНАЯ ЛОГИКА ПОИСКА РАЗВОРОТОВ В JB ---
    function highlightForbiddenJBUTurns(nativeJB) {
        try {
            const W = unsafeWindow.W;
            if (!W || !W.model) return;

            const jbId = nativeJB.attributes.id;
            const { jbSegIds, jbSegIdsSet, jbNodeIds, externalSegIds } = getJBExternalPairs(W, nativeJB);
            if (jbSegIds.length === 0) return;

            let externalSegments = [];
            Object.values(W.model.segments.objects).forEach(seg => {
                if (!jbSegIdsSet.has(seg.attributes.id)) {
                    if (jbNodeIds.has(seg.attributes.fromNodeID) || jbNodeIds.has(seg.attributes.toNodeID)) {
                        if (seg.attributes.fwdDirection && seg.attributes.revDirection) {
                            externalSegments.push(seg);
                        }
                    }
                }
            });

            if (externalSegments.length === 0) return;

            const tg = W.model.getTurnGraph();
            const allTurns = collectAllTurnsFromTurnGraph(W, tg, nativeJB, jbSegIds, externalSegIds);
            const sdkTurnsMap = getSdkTurnsIndex(jbNodeIds);
            let featuresToDraw = [];

            externalSegments.forEach(seg => {
                let sid = seg.attributes.id;
                let ingressDir = null;
                let egressDir = null;
                let isToNode = false;

                if (jbNodeIds.has(seg.attributes.toNodeID) && !jbNodeIds.has(seg.attributes.fromNodeID)) {
                    ingressDir = 'fwd';
                    egressDir = 'rev';
                    isToNode = true;
                } else if (jbNodeIds.has(seg.attributes.fromNodeID) && !jbNodeIds.has(seg.attributes.toNodeID)) {
                    ingressDir = 'rev';
                    egressDir = 'fwd';
                    isToNode = false;
                } else if (jbNodeIds.has(seg.attributes.toNodeID)) {
                    ingressDir = 'fwd';
                    egressDir = 'rev';
                    isToNode = true;
                }

                if (!ingressDir) return;

                let isAllowed = false;
                let foundJBTurn = false;

                const sdkTurn = sdkTurnsMap.get(`${sid}_${ingressDir}_${sid}_${egressDir}`);
                if (sdkTurn && (sdkTurn.bigJunctionId === jbId || sdkTurn.junctionBoxId === jbId || sdkTurn.isPathTurn || (Array.isArray(sdkTurn.pathSegmentIds) && sdkTurn.pathSegmentIds.length > 0))) {
                    foundJBTurn = true;
                    isAllowed = Boolean(sdkTurn.isAllowed);
                }

                if (!foundJBTurn) {
                    let graphTurn = queryTurnFromGraph(W, tg, sid, ingressDir, sid, egressDir, allTurns);
                    if (graphTurn) {
                        let ext = extractTurnDataSafely(graphTurn);
                        if (ext && ext.turnData) {
                            let td = ext.turnData;
                            let belongsToJB = isTurnBelongingToJB(td, jbId, jbSegIdsSet);
                            let allowed = checkTurnAllowedState(td);

                            if (belongsToJB) {
                                foundJBTurn = true;
                                isAllowed = allowed;
                            } else if (allowed) {
                                let path = typeof td.getPath === 'function' ? td.getPath() : (td.path || td.segmentIDs || []);
                                if (Array.isArray(path) && path.length > 0) {
                                    foundJBTurn = true;
                                    isAllowed = true;
                                }
                            }
                        }
                    }
                }

                if (!foundJBTurn || !isAllowed) {
                    const sdkSeg = sdk.DataModel.Segments.getById({ segmentId: sid });
                    if (sdkSeg && sdkSeg.geometry && sdkSeg.geometry.coordinates && sdkSeg.geometry.coordinates.length >= 2) {
                        let sdkCoords = sdkSeg.geometry.coordinates;

                        featuresToDraw.push(turf.lineString(sdkCoords, {
                            type: 'pr_thick_line', layerName: LAYER_NAME,
                            style: { strokeColor: '#d62728', strokeOpacity: 0.7 }
                        }, { id: `forbidden_uturn_${sid}` }));

                        let labelCoords = isToNode ? sdkCoords[sdkCoords.length - 1] : sdkCoords[0];
                        try {
                            let segLine = turf.lineString(isToNode ? [...sdkCoords].reverse() : sdkCoords);
                            let segLen = turf.length(segLine, { units: 'meters' });
                            let offsetDist = Math.min(12, segLen * 0.5);
                            if (offsetDist > 1) {
                                labelCoords = turf.along(segLine, offsetDist, { units: 'meters' }).geometry.coordinates;
                            }
                        } catch (err) {}

                        featuresToDraw.push(turf.point(labelCoords, {
                            type: 'pr_label', layerName: LAYER_NAME,
                            style: { labelText: t('uturnForbidden'), labelColor: '#d62728', fontSize: '13px' }
                        }, { id: `forbidden_uturn_icon_${sid}` }));
                    }
                }
            });

            if (featuresToDraw.length > 0) {
                sdk.Map.addFeaturesToLayer({ layerName: LAYER_NAME, features: featuresToDraw });
            }
        } catch (e) {
            console.error("WME Perfect Roundabout highlightForbiddenJBUTurns Error:", e);
        }
    }
    // --------------------------------------------------------

    function checkSelection() {
        try {
            const selection = sdk.Editing.getSelection();
            setStatus('');
            sdk.Map.removeAllFeaturesFromLayer({ layerName: LAYER_NAME });

            if (btnPasteJB) btnPasteJB.disabled = !jbBackup;

            if (!selection || selection.ids.length === 0) {
                uiPanel.style.visibility = 'visible';
                btnRound.style.display = 'block';
                btnRound.disabled = true;
                btnRound.innerText = t('makePerfect');
                fineTuningDiv.style.display = 'block';
                sculptDiv.style.display = 'block';
                jbToolsDiv.style.display = 'none';
                prState.currentJunctionId = null;
                return;
            }

            const W = unsafeWindow.W;
            const firstId = selection.ids[0];

            let nativeJB = null;
            if (W && W.model && W.model.bigJunctions) {
                nativeJB = W.model.bigJunctions.getObjectById(firstId);
            }

            if (nativeJB || selection.objectType === 'junction' || selection.objectType === 'bigJunction') {
                uiPanel.style.visibility = 'visible';

                btnRound.style.display = 'none';
                fineTuningDiv.style.display = 'none';
                sculptDiv.style.display = 'none';
                jbToolsDiv.style.display = 'block';
                prState.currentJunctionId = null;

                const isNewJB = Boolean(nativeJB && nativeJB.attributes && nativeJB.attributes.id < 0);

                let hasRA = false;
                if (nativeJB && nativeJB.attributes && nativeJB.attributes.segIDs) {
                    for (let sid of nativeJB.attributes.segIDs) {
                        let nativeS = W.model.segments.getObjectById(sid);
                        if (nativeS && nativeS.attributes.junctionID) {
                            hasRA = true;
                            break;
                        }
                    }
                }

                if (hasRA) {
                    jbCopyPasteDiv.style.display = 'flex';
                } else {
                    jbCopyPasteDiv.style.display = 'none';
                }

                if (isNewJB) {
                    if (hasRA) {
                        btnJB.disabled = false;
                        setStatus(t('jbNewReady'));
                    } else {
                        btnJB.disabled = true;
                        setStatus(t('jbNoRing'));
                    }
                } else {
                    btnJB.disabled = true;
                    if (hasRA) {
                        setStatus(t('jbLocked'));
                    } else {
                        setStatus(t('jbNoRingSmall'));
                    }
                }

                if (nativeJB && hasRA) {
                    highlightForbiddenJBUTurns(nativeJB);
                }

                return;
            }

            const ra = getActiveRoundabout();
            if (ra) {
                uiPanel.style.visibility = 'visible';

                btnRound.style.display = 'block';
                fineTuningDiv.style.display = 'block';
                sculptDiv.style.display = 'block';
                jbToolsDiv.style.display = 'none';

                const junction = sdk.DataModel.Junctions.getById({ junctionId: ra.junctionId });
                const dynamicCenter = getTrueJunctionCenter(junction.segmentIds);
                const isPerfect = isPerfectCircle(junction.segmentIds, dynamicCenter);

                prState.isPerfect = isPerfect;

                if (prState.currentJunctionId !== ra.junctionId) {
                    prState.currentJunctionId = ra.junctionId;
                    if (isPerfect) {
                        prState.majorBearing = 90;
                    } else {
                        let allCoords = [];
                        junction.segmentIds.forEach(id => {
                            const seg = sdk.DataModel.Segments.getById({ segmentId: id });
                            allCoords.push(...seg.geometry.coordinates);
                        });

                        let maxDist = 0;
                        let farPtA = null;
                        let farPtB = null;

                        for (let i = 0; i < allCoords.length; i++) {
                            for (let j = i + 1; j < allCoords.length; j++) {
                                let d = turf.distance(allCoords[i], allCoords[j], { units: 'meters' });
                                if (d > maxDist) {
                                    maxDist = d;
                                    farPtA = allCoords[i];
                                    farPtB = allCoords[j];
                                }
                            }
                        }

                        prState.majorBearing = (farPtA && farPtB) ? turf.bearing(farPtA, farPtB) : 90;
                    }
                }

                updateUIDirectionStates();

                if (isPerfect) {
                    btnRound.disabled = true;
                    btnRound.innerText = t('perfect');
                } else {
                    btnRound.disabled = false;
                    btnRound.innerText = t('makePerfect');
                }
                setTimeout(checkAnglesAndDraw, 100);
                return;
            }

            uiPanel.style.visibility = 'visible';
            btnRound.style.display = 'block';
            btnRound.disabled = true;
            btnRound.innerText = t('makePerfect');
            fineTuningDiv.style.display = 'block';
            sculptDiv.style.display = 'block';
            jbToolsDiv.style.display = 'none';
            prState.currentJunctionId = null;
        } catch (e) {
            console.error("WME Perfect Roundabout checkSelection Error:", e);
        }
    }

    // --- JB TOOLS ---

    function extractTurnDataSafely(turnObj) {
        if (!turnObj) return null;

        let tData = typeof turnObj.getTurnData === 'function' ? turnObj.getTurnData() : (turnObj.turnData || turnObj.attributes?.turnData || turnObj.attributes || turnObj);
        if (!tData) return null;

        let fv = typeof turnObj.getFromVertex === 'function' ? turnObj.getFromVertex() : (turnObj.fromVertex || turnObj.attributes?.fromVertex || tData.fromVertex);
        let tv = typeof turnObj.getToVertex === 'function' ? turnObj.getToVertex() : (turnObj.toVertex || turnObj.attributes?.toVertex || tData.toVertex);

        let fromSeg = fv ? (typeof fv.getSegmentID === 'function' ? fv.getSegmentID() : (fv.segmentID !== undefined ? fv.segmentID : fv.segmentId)) : null;
        let rawFromDir = fv ? (typeof fv.getDirection === 'function' ? fv.getDirection() : (typeof fv.isForward === 'function' ? fv.isForward() : fv.direction)) : null;

        if (!fromSeg) {
            const src = turnObj.attributes || turnObj;
            fromSeg = src.fromSegmentID !== undefined ? src.fromSegmentID : (src.fromSegmentId !== undefined ? src.fromSegmentId : src.fromSeg);
            rawFromDir = src.fromDirection !== undefined ? src.fromDirection : (src.isFromSegmentForward !== undefined ? src.isFromSegmentForward : src.fromSegmentDirection);
        }

        let toSeg = tv ? (typeof tv.getSegmentID === 'function' ? tv.getSegmentID() : (tv.segmentID !== undefined ? tv.segmentID : tv.segmentId)) : null;
        let rawToDir = tv ? (typeof tv.getDirection === 'function' ? tv.getDirection() : (typeof tv.isForward === 'function' ? tv.isForward() : tv.direction)) : null;

        if (!toSeg) {
            const src = turnObj.attributes || turnObj;
            toSeg = src.toSegmentID !== undefined ? src.toSegmentID : (src.toSegmentId !== undefined ? src.toSegmentId : src.toSeg);
            rawToDir = src.toDirection !== undefined ? src.toDirection : (src.isToSegmentForward !== undefined ? src.isToSegmentForward : src.toSegmentDirection);
        }

        let fromDir = normalizeDir(rawFromDir);
        let toDir = normalizeDir(rawToDir);

        if (!fromSeg || !toSeg || !fromDir || !toDir) return null;

        return {
            turnObj: turnObj,
            turnData: tData,
            fromSeg: fromSeg,
            fromDir: fromDir,
            toSeg: toSeg,
            toDir: toDir
        };
    }

    function getUpdateObjectAction() {
        if (unsafeWindow.W && unsafeWindow.W.Action && unsafeWindow.W.Action.UpdateObject) return unsafeWindow.W.Action.UpdateObject;
        try { return unsafeWindow.require("Waze/Action/UpdateObject"); } catch(e) {}
        try { return unsafeWindow.require("Waze/Model/Graph/Actions/UpdateObject"); } catch(e) {}
        return null;
    }

    function getSetTurnAction() {
        if (unsafeWindow.W && unsafeWindow.W.Action && unsafeWindow.W.Action.SetTurn) return unsafeWindow.W.Action.SetTurn;
        try { return unsafeWindow.require("Waze/Model/Graph/Actions/SetTurn"); } catch(e) {}
        try { return unsafeWindow.require("Waze/Action/SetTurn"); } catch(e) {}
        return null;
    }

    // Извлекает все свойства из нативного TurnData (НЕ смешивая нативные инстансы WME с обертками SDK)
    function extractAllTurnProperties(td, sdkTurnObj) {
        let isAllowed = false;
        let state = 0;
        let opcode = null;
        let nativeGuidance = null;
        let nativeRestrictions = [];
        let nativeLanes = null;

        if (td) {
            isAllowed = checkTurnAllowedState(td);
            state = typeof td.getState === 'function' ? td.getState() : (td.state !== undefined ? td.state : (isAllowed ? 1 : 0));

            opcode = typeof td.getInstructionOpcode === 'function'
                ? td.getInstructionOpcode()
                : (td.instructionOpcode !== undefined ? td.instructionOpcode : (td._instructionOpcode !== undefined ? td._instructionOpcode : null));

            nativeGuidance = typeof td.getTurnGuidance === 'function'
                ? td.getTurnGuidance()
                : (td.turnGuidance !== undefined ? td.turnGuidance : (td._turnGuidance !== undefined ? td._turnGuidance : null));

            let rawRestr = typeof td.getRestrictions === 'function'
                ? td.getRestrictions()
                : (td.restrictions !== undefined ? td.restrictions : (td._restrictions !== undefined ? td._restrictions : []));
            nativeRestrictions = Array.isArray(rawRestr) ? [...rawRestr] : [];

            nativeLanes = typeof td.getLanes === 'function'
                ? td.getLanes()
                : (td.lanes !== undefined ? td.lanes : (td._lanes !== undefined ? td._lanes : null));
        }

        let sdkProps = null;
        if (sdkTurnObj) {
            if (td === null || td === undefined) {
                isAllowed = Boolean(sdkTurnObj.isAllowed);
                state = isAllowed ? 1 : 0;
            }
            if ((opcode === null || opcode === undefined) && sdkTurnObj.instructionOpcode !== undefined) {
                opcode = sdkTurnObj.instructionOpcode;
            }
            sdkProps = {
                isAllowed: Boolean(sdkTurnObj.isAllowed),
                instructionOpcode: sdkTurnObj.instructionOpcode,
                turnGuidance: sdkTurnObj.turnGuidance || null,
                restrictions: Array.isArray(sdkTurnObj.restrictions) ? [...sdkTurnObj.restrictions] : [],
                lanes: sdkTurnObj.lanes || null
            };
        }

        return {
            isAllowed: isAllowed,
            state: state,
            opcode: opcode,
            guidance: nativeGuidance,
            restrictions: nativeRestrictions,
            lanes: nativeLanes,
            rawTurnData: td || null,
            sdkProps: sdkProps
        };
    }

    function buildTurnRecord(W, ext, sdkTurnObj) {
        const fromSegObj = W.model.segments.getObjectById(ext.fromSeg);
        const toSegObj = W.model.segments.getObjectById(ext.toSeg);

        const entryNodeId = fromSegObj ? (ext.fromDir === 'fwd' ? fromSegObj.attributes.toNodeID : fromSegObj.attributes.fromNodeID) : null;
        const exitNodeId = toSegObj ? (ext.toDir === 'fwd' ? toSegObj.attributes.fromNodeID : toSegObj.attributes.toNodeID) : null;

        const props = extractAllTurnProperties(ext.turnData, sdkTurnObj);

        return {
            fromSeg: ext.fromSeg,
            fromDir: ext.fromDir,
            toSeg: ext.toSeg,
            toDir: ext.toDir,
            entryNodeId: entryNodeId,
            exitNodeId: exitNodeId,
            isAllowed: props.isAllowed,
            state: props.state,
            opcode: props.opcode,
            guidance: props.guidance,
            restrictions: props.restrictions,
            lanes: props.lanes,
            rawTurnData: props.rawTurnData,
            rawTurnObj: ext.turnObj || null,
            sdkProps: props.sdkProps
        };
    }

    function scoreTurnDataRichness(td, jbId, jbSegIdsSet) {
        if (!td) return 0;
        let score = 1;
        if (isTurnBelongingToJB(td, jbId, jbSegIdsSet)) score += 10;
        const guid = typeof td.getTurnGuidance === 'function' ? td.getTurnGuidance() : (td.turnGuidance || td._turnGuidance);
        if (guid) score += 25;
        const op = typeof td.getInstructionOpcode === 'function' ? td.getInstructionOpcode() : (td.instructionOpcode !== undefined ? td.instructionOpcode : td._instructionOpcode);
        if (op !== null && op !== undefined) score += 15;
        const restr = typeof td.getRestrictions === 'function' ? td.getRestrictions() : (td.restrictions || td._restrictions);
        if (Array.isArray(restr) && restr.length > 0) score += 25;
        const lanes = typeof td.getLanes === 'function' ? td.getLanes() : (td.lanes || td._lanes);
        if (lanes) score += 10;
        return score;
    }

    function copyJBProps() {
        try {
            const selection = sdk.Editing.getSelection();
            if (!selection || selection.ids.length === 0) return;

            const W = unsafeWindow.W;
            const nativeJB = W.model.bigJunctions.getObjectById(selection.ids[0]);
            if (!nativeJB) return;

            const jbId = nativeJB.attributes.id;
            const { jbSegIds, jbSegIdsSet, jbNodeIds, ingressList, egressList, externalSegIds } = getJBExternalPairs(W, nativeJB);

            const tg = W.model.getTurnGraph();
            const rawTurns = collectAllTurnsFromTurnGraph(W, tg, nativeJB, jbSegIds, externalSegIds);
            const sdkTurnsMap = getSdkTurnsIndex(jbNodeIds);
            const rawTurnsByKey = new Map();

            rawTurns.forEach(turnObj => {
                let ext = extractTurnDataSafely(turnObj);
                if (!ext) return;
                const key = `${ext.fromSeg}_${ext.fromDir}_${ext.toSeg}_${ext.toDir}`;
                const existing = rawTurnsByKey.get(key);

                if (!existing) {
                    rawTurnsByKey.set(key, ext);
                } else {
                    const newScore = scoreTurnDataRichness(ext.turnData, jbId, jbSegIdsSet);
                    const oldScore = scoreTurnDataRichness(existing.turnData, jbId, jbSegIdsSet);
                    if (newScore > oldScore) {
                        rawTurnsByKey.set(key, ext);
                    }
                }
            });

            let uniqueTurns = [];
            let turnKeys = new Set();

            // 1. Обходим каждую возможную пару Вход -> Выход данного JB
            ingressList.forEach(inS => {
                egressList.forEach(outS => {
                    const key = `${inS.id}_${inS.dir}_${outS.id}_${outS.dir}`;
                    if (turnKeys.has(key)) return;
                    turnKeys.add(key);

                    let ext = null;
                    let graphTurn = queryTurnFromGraph(W, tg, inS.id, inS.dir, outS.id, outS.dir, rawTurns);
                    if (graphTurn) {
                        ext = extractTurnDataSafely(graphTurn);
                    }

                    if (rawTurnsByKey.has(key)) {
                        const rawExt = rawTurnsByKey.get(key);
                        if (!ext || !ext.turnData) {
                            ext = rawExt;
                        } else if (scoreTurnDataRichness(rawExt.turnData, jbId, jbSegIdsSet) > scoreTurnDataRichness(ext.turnData, jbId, jbSegIdsSet)) {
                            ext = rawExt;
                        }
                    }

                    const sdkTurnObj = sdkTurnsMap.get(key) || null;

                    if (ext && ext.turnData) {
                        const belongs = isTurnBelongingToJB(ext.turnData, jbId, jbSegIdsSet);
                        let record = buildTurnRecord(W, ext, sdkTurnObj);
                        if (inS.id === outS.id && !belongs) {
                            let path = typeof ext.turnData.getPath === 'function' ? ext.turnData.getPath() : (ext.turnData.path || []);
                            if (!Array.isArray(path) || path.length === 0) {
                                record.isAllowed = false;
                                record.state = 0;
                            }
                        }
                        uniqueTurns.push(record);
                    } else if (sdkTurnObj) {
                        let record = buildTurnRecord(W, {
                            fromSeg: inS.id,
                            fromDir: inS.dir,
                            toSeg: outS.id,
                            toDir: outS.dir,
                            turnData: null,
                            turnObj: null
                        }, sdkTurnObj);
                        uniqueTurns.push(record);
                    } else {
                        uniqueTurns.push({
                            fromSeg: inS.id,
                            fromDir: inS.dir,
                            toSeg: outS.id,
                            toDir: outS.dir,
                            entryNodeId: inS.nodeId,
                            exitNodeId: outS.nodeId,
                            isAllowed: false,
                            state: 0,
                            opcode: null,
                            guidance: null,
                            restrictions: [],
                            lanes: null,
                            rawTurnData: null,
                            rawTurnObj: null,
                            sdkProps: null
                        });
                    }
                });
            });

            // 2. Добавляем любые дополнительные маршруты из rawTurns, принадлежащие этому JB
            rawTurnsByKey.forEach((ext, key) => {
                if (!turnKeys.has(key) && isTurnBelongingToJB(ext.turnData, jbId, jbSegIdsSet)) {
                    turnKeys.add(key);
                    uniqueTurns.push(buildTurnRecord(W, ext, sdkTurnsMap.get(key) || null));
                }
            });

            if (uniqueTurns.length === 0) {
                setStatus(t('jbNoRoutes', 0, rawTurns.size));
                return;
            }

            const statsAllowed = uniqueTurns.filter(u => u.isAllowed).length;
            const statsForbidden = uniqueTurns.filter(u => !u.isAllowed).length;
            const statsOpcode = uniqueTurns.filter(u => u.opcode !== null && u.opcode !== undefined).length;
            const statsGuidance = uniqueTurns.filter(u => Boolean(u.guidance || (u.sdkProps && u.sdkProps.turnGuidance))).length;
            const statsRestr = uniqueTurns.filter(u => (Array.isArray(u.restrictions) && u.restrictions.length > 0) || (u.sdkProps && Array.isArray(u.sdkProps.restrictions) && u.sdkProps.restrictions.length > 0)).length;
            console.log(`[WME Perfect Roundabout] Copied JB #${jbId}: total=${uniqueTurns.length}, allowed=${statsAllowed}, forbidden=${statsForbidden}, opcode=${statsOpcode}, turnGuidance=${statsGuidance}, restrictions=${statsRestr}`);

            jbBackup = {
                name: nativeJB.attributes.name,
                turns: uniqueTurns
            };

            setStatus(t('copied', uniqueTurns.length));
            if (btnPasteJB) btnPasteJB.disabled = false;

        } catch (e) {
            console.error("WME Perfect Roundabout copyJBProps Error:", e);
            setStatus(t('errCopy') + '<br><span style="font-size:10px; color:#777;">' + e.message + '</span>');
        }
    }

    function resolveSegmentAndDirByNode(W, jbSegIdsSet, origSegId, origDir, targetNodeId, isIngress) {
        let origSeg = W.model.segments.getObjectById(origSegId);
        if (origSeg && !jbSegIdsSet.has(origSegId)) {
            if (!targetNodeId || origSeg.attributes.fromNodeID === targetNodeId || origSeg.attributes.toNodeID === targetNodeId) {
                return { segId: origSegId, dir: origDir };
            }
        }

        if (!targetNodeId) return { segId: origSegId, dir: origDir };

        for (let seg of Object.values(W.model.segments.objects)) {
            let sid = seg.attributes.id;
            if (jbSegIdsSet.has(sid)) continue;

            if (seg.attributes.toNodeID === targetNodeId) {
                return { segId: sid, dir: isIngress ? 'fwd' : 'rev' };
            }
            if (seg.attributes.fromNodeID === targetNodeId) {
                return { segId: sid, dir: isIngress ? 'rev' : 'fwd' };
            }
        }

        return { segId: origSegId, dir: origDir };
    }

    // Создает чистый нативный инстанс TurnGuidance для нового JB
    function reconstructNativeTurnGuidance(W, origGuidance, fallbackSdkGuidance) {
        const source = origGuidance || fallbackSdkGuidance;
        if (!source) return null;

        let TurnGuidanceModel = null;
        try { TurnGuidanceModel = unsafeWindow.require("Waze/Model/Graph/TurnGuidance"); } catch (e) {}
        if (!TurnGuidanceModel && W && W.model && W.model.turnGuidance && typeof W.model.turnGuidance.objectClass === 'function') {
            TurnGuidanceModel = W.model.turnGuidance.objectClass;
        }
        if (!TurnGuidanceModel && origGuidance && origGuidance.constructor && origGuidance.constructor.name !== 'Object') {
            TurnGuidanceModel = origGuidance.constructor;
        }

        if (origGuidance && (typeof origGuidance.withTTS === 'function' || typeof origGuidance.withVisualInstruction === 'function' || typeof origGuidance.getTTS === 'function' || typeof origGuidance.toJSON === 'function')) {
            if (TurnGuidanceModel) {
                try {
                    const rawAttrs = typeof origGuidance.toJSON === 'function' ? origGuidance.toJSON() : (origGuidance.attributes || origGuidance);
                    const fresh = new TurnGuidanceModel(rawAttrs);
                    if (fresh) return fresh;
                } catch (e) {}
            }
            return origGuidance;
        }

        if (TurnGuidanceModel) {
            try {
                const rawAttrs = typeof source.toJSON === 'function' ? source.toJSON() : (source.attributes || source);
                return new TurnGuidanceModel(rawAttrs);
            } catch (e) {}
        }

        return origGuidance || source;
    }

    // Создает чистые нативные инстансы Restriction для нового JB
    function reconstructNativeRestrictions(origRestrictions, fallbackSdkRestrictions) {
        const sourceArr = (Array.isArray(origRestrictions) && origRestrictions.length > 0)
            ? origRestrictions
            : (Array.isArray(fallbackSdkRestrictions) ? fallbackSdkRestrictions : []);

        if (sourceArr.length === 0) return [];

        let RestrictionModel = null;
        try { RestrictionModel = unsafeWindow.require("Waze/Model/Graph/Restriction"); } catch (e) {}
        if (!RestrictionModel) {
            try { RestrictionModel = unsafeWindow.require("Waze/Model/Restriction"); } catch (e) {}
        }
        if (!RestrictionModel && sourceArr[0] && sourceArr[0].constructor && sourceArr[0].constructor.name !== 'Object') {
            RestrictionModel = sourceArr[0].constructor;
        }

        return sourceArr.map(r => {
            if (!r) return r;
            if (r.constructor && r.constructor.name !== 'Object' && (typeof r.getTimeFrame === 'function' || typeof r.getVehicleTypes === 'function' || typeof r.isEnabled === 'function' || typeof r.toJSON === 'function')) {
                return r;
            }
            if (RestrictionModel) {
                try {
                    const rawAttrs = typeof r.toJSON === 'function' ? r.toJSON() : (r.attributes || r);
                    return new RestrictionModel(rawAttrs);
                } catch (e) {}
            }
            return r;
        });
    }

    function applySavedPropsToNativeTurnData(W, targetTurnData, savedTurn, newJbId) {
        const origTd = savedTurn.rawTurnData;
        let td = targetTurnData;

        if (!td && origTd) {
            td = origTd;
            if (newJbId !== undefined) {
                if (typeof td.withCrossroads === 'function') {
                    try { td = td.withCrossroads([newJbId]); } catch (e) {}
                }
                if (typeof td.withBigJunctionID === 'function') {
                    try { td = td.withBigJunctionID(newJbId); } catch (e) {}
                }
            }
        }

        if (!td) return null;

        // 1. Статус разрешения / запрета
        const targetStateNum = savedTurn.isAllowed ? 1 : 0;
        if (typeof td.withState === 'function') {
            try {
                const curSt = typeof td.getState === 'function' ? td.getState() : td.state;
                if (typeof curSt === 'string') {
                    td = td.withState(savedTurn.isAllowed ? 'ALLOWED' : 'DISALLOWED');
                } else {
                    td = td.withState(targetStateNum);
                }
            } catch (e) {
                try { td = td.withState(targetStateNum); } catch (e2) {}
            }
        }

        if (!savedTurn.isAllowed) {
            if (typeof td.withDisabled === 'function') {
                try { td = td.withDisabled(); } catch (e) {}
            }
            return td;
        } else {
            if (typeof td.withEnabled === 'function') {
                try { td = td.withEnabled(); } catch (e) {}
            }
        }

        const opcodeVal = savedTurn.opcode !== undefined
            ? savedTurn.opcode
            : (origTd ? (typeof origTd.getInstructionOpcode === 'function' ? origTd.getInstructionOpcode() : origTd.instructionOpcode) : null);

        const rawNativeGuidance = savedTurn.guidance || (origTd ? (typeof origTd.getTurnGuidance === 'function' ? origTd.getTurnGuidance() : origTd.turnGuidance) : null);
        const guidanceVal = reconstructNativeTurnGuidance(W, rawNativeGuidance, savedTurn.sdkProps ? savedTurn.sdkProps.turnGuidance : null);

        const rawNativeRestr = (Array.isArray(savedTurn.restrictions) && savedTurn.restrictions.length > 0)
            ? savedTurn.restrictions
            : (origTd ? (typeof origTd.getRestrictions === 'function' ? origTd.getRestrictions() : origTd.restrictions) : []);
        const restrictionsVal = reconstructNativeRestrictions(rawNativeRestr, savedTurn.sdkProps ? savedTurn.sdkProps.restrictions : []);

        const lanesVal = savedTurn.lanes || (origTd ? (typeof origTd.getLanes === 'function' ? origTd.getLanes() : origTd.lanes) : null);

        // 2. Указания на выезде ("поверни направо", "развернись" и т.д. — instructionOpcode)
        if (opcodeVal !== undefined && typeof td.withInstructionOpcode === 'function') {
            try { td = td.withInstructionOpcode(opcodeVal); } catch (e) {
                console.warn("withInstructionOpcode error:", e);
            }
        }

        // 3. Текстовые и голосовые указания (turnGuidance)
        if (guidanceVal !== undefined && guidanceVal !== null && typeof td.withTurnGuidance === 'function') {
            try { td = td.withTurnGuidance(guidanceVal); } catch (e) {
                console.warn("withTurnGuidance error:", e);
            }
        }

        // 4. Ограничения по транспорту и времени (restrictions)
        if (Array.isArray(restrictionsVal) && restrictionsVal.length > 0 && typeof td.withRestrictions === 'function') {
            try { td = td.withRestrictions(restrictionsVal); } catch (e) {
                console.warn("withRestrictions error:", e);
            }
        }

        // 5. Полосы (lanes)
        if (lanesVal !== undefined && lanesVal !== null && typeof td.withLanes === 'function') {
            try { td = td.withLanes(lanesVal); } catch (e) {
                console.warn("withLanes error:", e);
            }
        }

        // 6. Страховка на случай приватных полей в TurnData
        const checkOp = typeof td.getInstructionOpcode === 'function' ? td.getInstructionOpcode() : td.instructionOpcode;
        const checkGuid = typeof td.getTurnGuidance === 'function' ? td.getTurnGuidance() : td.turnGuidance;
        const checkRestr = typeof td.getRestrictions === 'function' ? td.getRestrictions() : td.restrictions;

        const missingOp = (opcodeVal !== undefined && opcodeVal !== null && checkOp !== opcodeVal);
        const missingGuid = (guidanceVal !== null && guidanceVal !== undefined && !checkGuid);
        const missingRestr = (Array.isArray(restrictionsVal) && restrictionsVal.length > 0 && (!Array.isArray(checkRestr) || checkRestr.length === 0));

        if (missingOp || missingGuid || missingRestr) {
            try {
                const proto = Object.getPrototypeOf(td);
                const copy = Object.assign(Object.create(proto), td);
                if (missingOp) {
                    copy.instructionOpcode = opcodeVal;
                    if ('_instructionOpcode' in td) copy._instructionOpcode = opcodeVal;
                }
                if (missingGuid) {
                    copy.turnGuidance = guidanceVal;
                    if ('_turnGuidance' in td) copy._turnGuidance = guidanceVal;
                }
                if (missingRestr) {
                    copy.restrictions = restrictionsVal;
                    if ('_restrictions' in td) copy._restrictions = restrictionsVal;
                }
                if (Object.isFrozen(td)) {
                    Object.freeze(copy);
                }
                td = copy;
            } catch (e) {}
        }

        return td;
    }

    function pasteJBProps() {
        try {
            if (!jbBackup) return;
            const selection = sdk.Editing.getSelection();
            if (!selection || selection.ids.length === 0) return;

            const W = unsafeWindow.W;
            const nativeJB = W.model.bigJunctions.getObjectById(selection.ids[0]);
            if (!nativeJB) return;

            const newJbId = nativeJB.attributes.id;
            const { jbSegIds, jbSegIdsSet, jbNodeIds, externalSegIds } = getJBExternalPairs(W, nativeJB);

            // 1. Вставляем имя JB
            const UpdateObjectAction = getUpdateObjectAction();
            if (UpdateObjectAction && jbBackup.name !== undefined && jbBackup.name !== nativeJB.attributes.name) {
                W.model.actionManager.add(new UpdateObjectAction(nativeJB, { name: jbBackup.name }));
            }

            const SetTurnAction = getSetTurnAction();
            const tg = W.model.getTurnGraph();
            let restoredCount = 0;

            let rawTurns = collectAllTurnsFromTurnGraph(W, tg, nativeJB, jbSegIds, externalSegIds);
            const hasSdkCreatePathTurn = Boolean(sdk && sdk.DataModel && sdk.DataModel.Turns && typeof sdk.DataModel.Turns.createPathTurn === 'function');
            const hasSdkUpdateTurn = Boolean(sdk && sdk.DataModel && sdk.DataModel.Turns && typeof sdk.DataModel.Turns.updateTurn === 'function');

            jbBackup.turns.forEach(savedTurn => {
                const resolvedIn = resolveSegmentAndDirByNode(W, jbSegIdsSet, savedTurn.fromSeg, savedTurn.fromDir, savedTurn.entryNodeId, true);
                const resolvedOut = resolveSegmentAndDirByNode(W, jbSegIdsSet, savedTurn.toSeg, savedTurn.toDir, savedTurn.exitNodeId, false);
                const key = `${resolvedIn.segId}_${resolvedIn.dir}_${resolvedOut.segId}_${resolvedOut.dir}`;

                let turnUpdated = false;

                // 1. Ищем существующий поворот в графе нового JB
                let newTurn = queryTurnFromGraph(W, tg, resolvedIn.segId, resolvedIn.dir, resolvedOut.segId, resolvedOut.dir, rawTurns);

                // 2. Если маршрут должен быть РАЗРЕШЕН, но в новом JB он еще не создан (или его путь пуст, например у разворота) —
                // инициализируем маршрут через createPathTurn, чтобы WME построил для него валидный path внутри нового JB
                let needsPathInit = false;
                if (savedTurn.isAllowed) {
                    if (!newTurn) {
                        needsPathInit = true;
                    } else {
                        let cTd = typeof newTurn.getTurnData === 'function' ? newTurn.getTurnData() : newTurn.turnData;
                        let cPath = cTd ? (typeof cTd.getPath === 'function' ? cTd.getPath() : cTd.path) : null;
                        if (!Array.isArray(cPath) || cPath.length === 0) {
                            needsPathInit = true;
                        }
                    }
                }

                if (needsPathInit && hasSdkCreatePathTurn) {
                    try {
                        const isToNodeA = (resolvedOut.dir === 'rev');
                        sdk.DataModel.Turns.createPathTurn({
                            fromSegmentId: resolvedIn.segId,
                            toSegmentId: resolvedOut.segId,
                            isForward: isToNodeA
                        });
                        rawTurns = collectAllTurnsFromTurnGraph(W, tg, nativeJB, jbSegIds, externalSegIds);
                        let createdTurn = queryTurnFromGraph(W, tg, resolvedIn.segId, resolvedIn.dir, resolvedOut.segId, resolvedOut.dir, rawTurns);
                        if (createdTurn) newTurn = createdTurn;
                    } catch (e) {}
                }

                // 3. ГЛАВНЫЙ ШАГ: Записываем все свойства (state, instructionOpcode, turnGuidance, restrictions, lanes)
                // одним чистым атомарным SetTurnAction в TurnGraph
                if (newTurn) {
                    let currentTurnData = typeof newTurn.getTurnData === 'function' ? newTurn.getTurnData() : (newTurn.turnData || newTurn.attributes?.turnData);
                    let updatedTurnData = applySavedPropsToNativeTurnData(W, currentTurnData, savedTurn, newJbId);

                    if (updatedTurnData) {
                        let turnToSave = null;
                        if (typeof newTurn.withTurnData === 'function') {
                            turnToSave = newTurn.withTurnData(updatedTurnData);
                        } else {
                            const proto = Object.getPrototypeOf(newTurn);
                            turnToSave = Object.assign(Object.create(proto), newTurn, { turnData: updatedTurnData, _turnData: updatedTurnData });
                            if (Object.isFrozen(newTurn)) Object.freeze(turnToSave);
                        }

                        if (SetTurnAction) {
                            try {
                                W.model.actionManager.add(new SetTurnAction(tg, turnToSave));
                                turnUpdated = true;
                            } catch (e) {
                                console.warn("SetTurnAction error:", e);
                            }
                        } else if (UpdateObjectAction) {
                            try {
                                W.model.actionManager.add(new UpdateObjectAction(newTurn, { turnData: updatedTurnData }));
                                turnUpdated = true;
                            } catch (e) {}
                        }
                    }
                }

                // 4. Резервный путь через SDK ТОЛЬКО на случай, если newTurn вообще не удалось найти в нативном графе
                if (!turnUpdated && hasSdkUpdateTurn) {
                    const sdkTurnsMap = getSdkTurnsIndex(jbNodeIds);
                    const sdkTurn = sdkTurnsMap.get(key);
                    if (sdkTurn && sdkTurn.id !== undefined) {
                        try {
                            const updatePayload = {
                                turnId: sdkTurn.id,
                                isAllowed: Boolean(savedTurn.isAllowed)
                            };
                            if (savedTurn.isAllowed && savedTurn.opcode !== undefined) {
                                updatePayload.instructionOpcode = savedTurn.opcode;
                            }
                            sdk.DataModel.Turns.updateTurn(updatePayload);
                            turnUpdated = true;
                        } catch (e) {}
                    }
                }

                if (turnUpdated) {
                    restoredCount++;
                }
            });

            try {
                W.model.bigJunctions.trigger("objectschanged", [nativeJB]);
            } catch (e) {}

            sdk.Map.removeAllFeaturesFromLayer({ layerName: LAYER_NAME });
            highlightForbiddenJBUTurns(nativeJB);

            setStatus(t('pasted', restoredCount, jbBackup.turns.length) + `<div style="margin-top:6px; color:#b06000; font-weight:600;">⚠️ ${t('jbPasteWarning')}</div>`);
            alert(t('jbPasteWarning'));
        } catch (e) {
            console.error("WME Perfect Roundabout pasteJBProps Error:", e);
            setStatus(t('errPaste') + '<br><span style="font-size:10px; color:#777;">' + e.message + '</span>');
        }
    }

    function fitJBToRoundabout() {
        try {
            const selection = sdk.Editing.getSelection();
            if (!selection || selection.ids.length === 0) return;

            const W = unsafeWindow.W;
            const jbId = selection.ids[0];
            const nativeJB = W.model.bigJunctions.getObjectById(jbId);

            if (!nativeJB) return;

            let raId = null;
            let segIds = nativeJB.attributes.segIDs || [];
            for (let sid of segIds) {
                let nativeS = W.model.segments.getObjectById(sid);
                if (nativeS && nativeS.attributes.junctionID) {
                    raId = nativeS.attributes.junctionID;
                    break;
                }
            }

            if (!raId) return;

            const ra = W.model.junctions.getObjectById(raId);
            if (!ra) return;

            let allCoords = [];
            let raSegIds = ra.attributes.segIDs || [];
            raSegIds.forEach(id => {
                let s = sdk.DataModel.Segments.getById({ segmentId: id });
                if (s && s.geometry && s.geometry.coordinates) {
                    allCoords.push(s.geometry.coordinates);
                }
            });

            const raLine = turf.multiLineString(allCoords);

            let jbOffset = 2.5;
            const slider = document.getElementById('pr_jbOffsetSlider');
            if (slider) {
                jbOffset = parseFloat(slider.value);
            }

            let buffered = turf.buffer(raLine, jbOffset, { units: 'meters', steps: 64 });

            if (buffered.type === 'FeatureCollection') buffered = buffered.features[0];
            if (buffered.geometry.type === 'MultiPolygon') {
                buffered.geometry = { type: 'Polygon', coordinates: buffered.geometry.coordinates[0] };
            }
            if (buffered.geometry.type === 'Polygon') {
                buffered.geometry.coordinates = [buffered.geometry.coordinates[0]];
            }

            let polyLine = turf.polygonToLine(buffered);
            if (polyLine.type === 'FeatureCollection') polyLine = polyLine.features[0];
            if (polyLine.geometry.type === 'MultiLineString') polyLine.geometry.coordinates = polyLine.geometry.coordinates[0];

            let polyLen = turf.length(polyLine, {units: 'meters'});
            let stepsCount = Math.round(polyLen / 2.0);
            if (stepsCount < 4) stepsCount = 4;
            if (stepsCount > 150) stepsCount = 150;

            let resampledCoords = [];
            let step = polyLen / stepsCount;
            for (let i = 0; i < stepsCount; i++) {
                resampledCoords.push(turf.along(polyLine, i * step, {units: 'meters'}).geometry.coordinates);
            }
            resampledCoords.push(resampledCoords[0]);

            const geojsonGeom = { type: 'Polygon', coordinates: [resampledCoords] };
            const olGeom = W.userscripts.toOLGeometry(geojsonGeom);

            const actions = W.model.actionManager.getActions();
            const addAction = actions.find(a => a.actionName === 'ADD_BIG_JUNCTION' && a.bigJunction && a.bigJunction.attributes.id === nativeJB.attributes.id);

            if (addAction) {
                nativeJB.attributes.geoJSONGeometry = geojsonGeom;
                nativeJB.attributes.geometry = olGeom;

                const createObjectAction = addAction.getSubActions().find(a => a.actionName === 'CREATE_OBJECT');
                if (createObjectAction) {
                    createObjectAction.attributes.geoJSONGeometry = geojsonGeom;
                }

                W.model.bigJunctions.trigger("objectschanged", [nativeJB]);
                setStatus(t('jbFitted', jbOffset.toFixed(1)));
            } else {
                setStatus(t('jbFitErr'));
            }

        } catch (e) {
            console.error("WME Perfect Roundabout fitJBToRoundabout Error:", e);
            setStatus(t('errFit'));
        }
    }

    // --- ROUNDABOUT MANIPULATIONS (MATH ENGINE 8.4 + BRUSH TARGET + FIT TO NODES) ---

    function getEpicenterAtAngle(centerCoords, angle, junction) {
        let farPt = turf.destination(centerCoords, 1000, angle, {units: 'meters'});
        let ray = turf.lineString([centerCoords, farPt.geometry.coordinates]);

        let closest = null;
        let minDist = Infinity;

        junction.segmentIds.forEach(id => {
            const seg = sdk.DataModel.Segments.getById({ segmentId: id });
            if(seg.geometry.coordinates.length < 2) return;

            let line = turf.lineString(seg.geometry.coordinates);
            let hits = turf.lineIntersect(ray, line);
            if (hits.features.length > 0) {
                hits.features.forEach(f => {
                    let d = turf.distance(centerCoords, f.geometry.coordinates, {units: 'meters'});
                    if (d < minDist) {
                        minDist = d;
                        closest = f.geometry.coordinates;
                    }
                });
            }
        });

        if (closest) return closest;

        let bestPt = centerCoords;
        let minAngleDiff = Infinity;
        junction.segmentIds.forEach(id => {
            const seg = sdk.DataModel.Segments.getById({ segmentId: id });
            seg.geometry.coordinates.forEach(c => {
                let b = turf.bearing(centerCoords, c);
                if (b < 0) b += 360;
                let target = angle;
                if (target < 0) target += 360;

                let diff = Math.abs(b - target);
                if (diff > 180) diff = 360 - diff;

                if (diff < minAngleDiff) {
                    minAngleDiff = diff;
                    bestPt = c;
                }
            });
        });
        return bestPt;
    }

    function resampleSegment(origCoords, startPt, endPt, transformFn, doSmooth = false) {
        let origLine = turf.lineString(origCoords);
        let origLen = turf.length(origLine, {units: 'meters'});

        let denseCoords = [origCoords[0]];
        let numSamples = 300;
        let sampleStep = origLen / numSamples;

        for (let i = 1; i < numSamples; i++) {
            denseCoords.push(turf.along(origLine, i * sampleStep, {units: 'meters'}).geometry.coordinates);
        }
        denseCoords.push(origCoords[origCoords.length - 1]);

        let transformedDense = denseCoords.map(pt => transformFn(pt));
        transformedDense[0] = startPt;
        transformedDense[transformedDense.length - 1] = endPt;

        if (doSmooth) {
            let iterations = 2;
            for (let it = 0; it < iterations; it++) {
                let smoothed = [transformedDense[0]];
                for (let j = 0; j < transformedDense.length - 1; j++) {
                    let p0 = transformedDense[j];
                    let p1 = transformedDense[j + 1];
                    if (p0[0] === p1[0] && p0[1] === p1[1]) continue;
                    smoothed.push([p0[0] * 0.75 + p1[0] * 0.25, p0[1] * 0.75 + p1[1] * 0.25]);
                    smoothed.push([p0[0] * 0.25 + p1[0] * 0.75, p0[1] * 0.25 + p1[1] * 0.75]);
                }
                smoothed.push(transformedDense[transformedDense.length - 1]);
                transformedDense = smoothed;
            }
        }

        let cleanDense = [transformedDense[0]];
        for(let i=1; i<transformedDense.length; i++) {
            if(turf.distance(cleanDense[cleanDense.length-1], transformedDense[i], {units: 'meters'}) > 0.05) {
                cleanDense.push(transformedDense[i]);
            }
        }
        if(cleanDense.length < 2) cleanDense.push(endPt);

        let transformedLine = turf.lineString(cleanDense);
        let transformedLen = turf.length(transformedLine, {units: 'meters'});

        let stepsCount = Math.round(transformedLen / 2.0);
        if (stepsCount < 2) stepsCount = 2;
        if (stepsCount > 60) stepsCount = 60;

        let actualStep = transformedLen / stepsCount;

        let finalCoords = [startPt];
        for (let i = 1; i < stepsCount; i++) {
            finalCoords.push(turf.along(transformedLine, i * actualStep, {units: 'meters'}).geometry.coordinates);
        }
        finalCoords.push(endPt);

        return finalCoords;
    }

    function generateCleanSegment(centerCoords, startPt, endPt, isCW, avgRadius, targetLine) {
        let bFrom = turf.bearing(centerCoords, startPt);
        let bTo = turf.bearing(centerCoords, endPt);
        let diff = bTo - bFrom;
        if (isCW) { if (diff <= 0) diff += 360; }
        else { if (diff >= 0) diff -= 360; }
        let totalAngle = diff;

        let denseCoords = [startPt];
        let angularSteps = 200;
        for (let i = 1; i < angularSteps; i++) {
            let currAngle = bFrom + (totalAngle * (i / angularSteps));
            let farPt = turf.destination(centerCoords, avgRadius * 5, currAngle, {units: 'meters'});
            let ray = turf.lineString([centerCoords, farPt.geometry.coordinates]);
            let intersects = turf.lineIntersect(ray, targetLine);
            if (intersects.features.length > 0) {
                let closest = intersects.features[0];
                let minDist = turf.distance(centerCoords, closest.geometry.coordinates);
                for(let k=1; k<intersects.features.length; k++) {
                    let d = turf.distance(centerCoords, intersects.features[k].geometry.coordinates);
                    if(d < minDist) { minDist = d; closest = intersects.features[k]; }
                }
                denseCoords.push(closest.geometry.coordinates);
            } else {
                let fallbackDist = turf.distance(centerCoords, startPt) + ((turf.distance(centerCoords, endPt) - turf.distance(centerCoords, startPt)) * (i/angularSteps));
                denseCoords.push(turf.destination(centerCoords, fallbackDist, currAngle, {units:'meters'}).geometry.coordinates);
            }
        }
        denseCoords.push(endPt);

        let transformedLine = turf.lineString(denseCoords);
        let transformedLen = turf.length(transformedLine, {units: 'meters'});
        let stepsCount = Math.round(transformedLen / 2.0);
        if (stepsCount < 2) stepsCount = 2;
        if (stepsCount > 60) stepsCount = 60;

        let actualStep = transformedLen / stepsCount;
        let finalCoords = [startPt];
        for (let i = 1; i < stepsCount; i++) {
            finalCoords.push(turf.along(transformedLine, i * actualStep, {units: 'meters'}).geometry.coordinates);
        }
        finalCoords.push(endPt);
        return finalCoords;
    }

    function fitShapeToNodes() {
        const ra = getActiveRoundabout();
        if (!ra) return;

        const junction = sdk.DataModel.Junctions.getById({ junctionId: ra.junctionId });
        const segmentIds = junction.segmentIds;
        if (!segmentIds || segmentIds.length < 2) {
            setStatus(t('fitToNodesErr'));
            return;
        }

        // 1. Собираем граф кольца и обходим узлы строго по порядку контура
        const adj = new Map();
        const segById = new Map();
        segmentIds.forEach(id => {
            const seg = sdk.DataModel.Segments.getById({ segmentId: id });
            if (!seg) return;
            segById.set(id, seg);
            if (!adj.has(seg.fromNodeId)) adj.set(seg.fromNodeId, []);
            if (!adj.has(seg.toNodeId)) adj.set(seg.toNodeId, []);
            adj.get(seg.fromNodeId).push({ nextNode: seg.toNodeId, segId: id });
            adj.get(seg.toNodeId).push({ nextNode: seg.fromNodeId, segId: id });
        });

        const firstSeg = segById.get(segmentIds[0]);
        const orderedNodes = [firstSeg.fromNodeId];
        const orderedEdges = []; // { fromNode, toNode, segId }
        const usedSegs = new Set();

        let currNode = firstSeg.fromNodeId;
        while (orderedEdges.length < segmentIds.length) {
            const neighbors = adj.get(currNode) || [];
            const edge = neighbors.find(e => !usedSegs.has(e.segId));
            if (!edge) break;
            usedSegs.add(edge.segId);
            orderedEdges.push({ fromNode: currNode, toNode: edge.nextNode, segId: edge.segId });
            currNode = edge.nextNode;
            if (currNode !== orderedNodes[0]) {
                orderedNodes.push(currNode);
            }
        }

        const N = orderedNodes.length;
        if (N < 2 || orderedEdges.length !== segmentIds.length) {
            setStatus(t('fitToNodesErr'));
            return;
        }

        const nodeCoords = orderedNodes.map(nid => sdk.DataModel.Nodes.getById({ nodeId: nid }).geometry.coordinates);

        // Локальная метрическая проекция (чтобы не было искажений из-за широты)
        let lat0 = 0, lon0 = 0;
        nodeCoords.forEach(c => { lon0 += c[0]; lat0 += c[1]; });
        lon0 /= N;
        lat0 /= N;
        const cosLat = Math.cos((lat0 * Math.PI) / 180);
        const M_PER_DEG = 111320.0;

        const toXY = (c) => ({ x: (c[0] - lon0) * M_PER_DEG * cosLat, y: (c[1] - lat0) * M_PER_DEG });
        const toLonLat = (p) => [lon0 + p.x / (M_PER_DEG * cosLat), lat0 + p.y / M_PER_DEG];
        const distXY = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
        const lerpXY = (a, b, u) => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });

        const ptsXY = nodeCoords.map(toXY);

        const resampleArc = (denseLonLat, startLonLat, endLonLat) => {
            const line = turf.lineString(denseLonLat);
            const len = turf.length(line, { units: 'meters' });
            let stepsCount = Math.round(len / 2.0);
            if (stepsCount < 2) stepsCount = 2;
            if (stepsCount > 60) stepsCount = 60;

            const step = len / stepsCount;
            const res = [startLonLat];
            for (let k = 1; k < stepsCount; k++) {
                res.push(turf.along(line, k * step, { units: 'meters' }).geometry.coordinates);
            }
            res.push(endLonLat);
            return res;
        };

        // 2. Строим гладкую дугу для каждого сегмента
        if (N === 2) {
            // Особый случай: 2 перекрёстка -> окружность через оба узла как через диаметр
            const cx = (ptsXY[0].x + ptsXY[1].x) / 2;
            const cy = (ptsXY[0].y + ptsXY[1].y) / 2;
            const r = distXY({ x: cx, y: cy }, ptsXY[0]);
            const ang0 = Math.atan2(ptsXY[0].y - cy, ptsXY[0].x - cx);

            orderedEdges.forEach((edge, idx) => {
                const seg = segById.get(edge.segId);
                const startAngle = idx === 0 ? ang0 : ang0 + Math.PI;
                const dense = [];
                const samples = 48;
                for (let s = 0; s <= samples; s++) {
                    const a = startAngle + (Math.PI * s) / samples;
                    dense.push(toLonLat({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) }));
                }
                const fromCoord = sdk.DataModel.Nodes.getById({ nodeId: seg.fromNodeId }).geometry.coordinates;
                const toCoord = sdk.DataModel.Nodes.getById({ nodeId: seg.toNodeId }).geometry.coordinates;
                if (seg.fromNodeId !== edge.fromNode) dense.reverse();

                const finalCoords = resampleArc(dense, fromCoord, toCoord);
                sdk.DataModel.Segments.updateSegment({
                    segmentId: seg.id,
                    geometry: { type: 'LineString', coordinates: finalCoords }
                });
            });
        } else {
            // Замкнутый центристремительный сплайн Катмулла — Рома (alpha = 0.5)
            const samplesPerArc = 40;
            orderedEdges.forEach((edge, i) => {
                const P0 = ptsXY[(i - 1 + N) % N];
                const P1 = ptsXY[i];
                const P2 = ptsXY[(i + 1) % N];
                const P3 = ptsXY[(i + 2) % N];

                const t0 = 0;
                const t1 = t0 + Math.sqrt(Math.max(1e-4, distXY(P0, P1)));
                const t2 = t1 + Math.sqrt(Math.max(1e-4, distXY(P1, P2)));
                const t3 = t2 + Math.sqrt(Math.max(1e-4, distXY(P2, P3)));

                const dense = [];
                for (let s = 0; s <= samplesPerArc; s++) {
                    const t = t1 + ((t2 - t1) * s) / samplesPerArc;
                    const A1 = lerpXY(P0, P1, (t - t0) / (t1 - t0));
                    const A2 = lerpXY(P1, P2, (t - t1) / (t2 - t1));
                    const A3 = lerpXY(P2, P3, (t - t2) / (t3 - t2));
                    const B1 = lerpXY(A1, A2, (t - t0) / (t2 - t0));
                    const B2 = lerpXY(A2, A3, (t - t1) / (t3 - t1));
                    const C  = lerpXY(B1, B2, (t - t1) / (t2 - t1));
                    dense.push(toLonLat(C));
                }

                const seg = segById.get(edge.segId);
                const fromCoord = sdk.DataModel.Nodes.getById({ nodeId: seg.fromNodeId }).geometry.coordinates;
                const toCoord = sdk.DataModel.Nodes.getById({ nodeId: seg.toNodeId }).geometry.coordinates;
                if (seg.fromNodeId !== edge.fromNode) dense.reverse();

                const finalCoords = resampleArc(dense, fromCoord, toCoord);
                sdk.DataModel.Segments.updateSegment({
                    segmentId: seg.id,
                    geometry: { type: 'LineString', coordinates: finalCoords }
                });
            });
        }

        setTimeout(() => {
            checkAnglesAndDraw();
            setStatus(t('fitToNodesDone', N) + '<br/>' + statusMessage.innerHTML);
        }, 150);
    }

    function applyShape(type) {
        const ra = getActiveRoundabout();
        if (!ra) return;

        const junction = sdk.DataModel.Junctions.getById({ junctionId: ra.junctionId });
        const centerCoords = getTrueJunctionCenter(junction.segmentIds);

        let nodesToMove = new Set();
        let originalSegments = {};

        let minRadius = Infinity;
        let maxRadius = 0;
        let totalRadius = 0;
        let pointCount = 0;

        junction.segmentIds.forEach(id => {
            const seg = sdk.DataModel.Segments.getById({ segmentId: id });
            nodesToMove.add(seg.fromNodeId);
            nodesToMove.add(seg.toNodeId);
            originalSegments[id] = structuredClone(seg.geometry.coordinates);

            seg.geometry.coordinates.forEach(coord => {
                let dist = turf.distance(centerCoords, coord, { units: 'meters' });
                if (dist < minRadius) minRadius = dist;
                if (dist > maxRadius) maxRadius = dist;
                totalRadius += dist;
                pointCount++;
            });
        });

        let avgRadius = totalRadius / pointCount;
        let targetLine;
        let isP = prState.isPerfect;

        if (type === 'sausage') {
            let majorBearing, spineDist, baseRadius;

            if (isP) {
                majorBearing = (prState.sausageDir === 'H') ? 90 : 0;
                spineDist = avgRadius * 0.5;
                baseRadius = avgRadius * 0.75;
            } else {
                majorBearing = prState.majorBearing; // Используем найденный точный вектор
                spineDist = maxRadius - minRadius;
                if (spineDist < 0) spineDist = 0;
                baseRadius = minRadius;
            }

            const pW = turf.destination(centerCoords, spineDist, majorBearing + 180, {units: 'meters'});
            const pE = turf.destination(centerCoords, spineDist, majorBearing, {units: 'meters'});
            const spine = turf.lineString([pW.geometry.coordinates, pE.geometry.coordinates]);

            let poly = turf.buffer(spine, baseRadius, {units: 'meters', steps: 64});
            if (poly.type === 'FeatureCollection') poly = poly.features[0];
            targetLine = turf.polygonToLine(poly);
        }
        else if (type === 'trapezoid') {
            let minorBearing, baseMin, baseMax;

            if (isP) {
                switch(prState.trapDir) {
                    case 'U': minorBearing = 0; break;
                    case 'R': minorBearing = 90; break;
                    case 'D': minorBearing = 180; break;
                    case 'L': minorBearing = -90; break;
                }
                baseMin = avgRadius;
                baseMax = avgRadius;
            } else {
                minorBearing = prState.majorBearing + 90; // Малая ось перпендикулярна большой
                baseMin = minRadius;
                baseMax = maxRadius;
            }

            const rRound = baseMin * 0.4;
            const yDist = baseMin - rRound;

            const cN = turf.destination(centerCoords, yDist, minorBearing, {units: 'meters'});
            const cS = turf.destination(centerCoords, yDist, minorBearing + 180, {units: 'meters'});

            const tl = turf.destination(cN, baseMax * 0.4, minorBearing - 90, {units: 'meters'}).geometry.coordinates;
            const tr = turf.destination(cN, baseMax * 0.4, minorBearing + 90, {units: 'meters'}).geometry.coordinates;
            const br = turf.destination(cS, baseMax * 0.8, minorBearing + 90, {units: 'meters'}).geometry.coordinates;
            const bl = turf.destination(cS, baseMax * 0.8, minorBearing - 90, {units: 'meters'}).geometry.coordinates;

            const skeleton = turf.polygon([[tl, tr, br, bl, tl]]);
            let poly = turf.buffer(skeleton, rRound, {units: 'meters', steps: 64});
            if (poly.type === 'FeatureCollection') poly = poly.features[0];
            targetLine = turf.polygonToLine(poly);
        }

        const safeMaxRadius = isP ? avgRadius * 5 : maxRadius * 5;

        const transformFn = (pt) => {
            const bearing = turf.bearing(centerCoords, pt);
            const farPt = turf.destination(centerCoords, safeMaxRadius, bearing, {units: 'meters'});
            const ray = turf.lineString([centerCoords, farPt.geometry.coordinates]);
            const intersects = turf.lineIntersect(ray, targetLine);
            if (intersects.features.length > 0) {
                let closest = intersects.features[0];
                let minDist = turf.distance(centerCoords, closest.geometry.coordinates);
                for(let i=1; i<intersects.features.length; i++) {
                    let d = turf.distance(centerCoords, intersects.features[i].geometry.coordinates);
                    if(d < minDist) { minDist = d; closest = intersects.features[i]; }
                }
                return closest.geometry.coordinates;
            }
            return pt;
        };

        let newNodesMap = {};
        nodesToMove.forEach(nodeId => {
            const node = sdk.DataModel.Nodes.getById({ nodeId });
            newNodesMap[nodeId] = transformFn(node.geometry.coordinates);
            sdk.DataModel.Nodes.moveNode({ id: nodeId, geometry: {type: 'Point', coordinates: newNodesMap[nodeId]} });
        });

        junction.segmentIds.forEach(id => {
            const seg = sdk.DataModel.Segments.getById({ segmentId: id });
            let origCoords = originalSegments[id];
            let startPt = newNodesMap[seg.fromNodeId];
            let endPt = newNodesMap[seg.toNodeId];

            let totalTurn = 0;
            for (let i = 0; i < origCoords.length - 1; i++) {
                let b1 = turf.bearing(centerCoords, origCoords[i]);
                let b2 = turf.bearing(centerCoords, origCoords[i + 1]);
                let diff = b2 - b1;
                if (diff > 180) diff -= 360;
                if (diff < -180) diff += 360;
                totalTurn += diff;
            }
            let isCW = totalTurn >= 0;

            let newCoords = generateCleanSegment(centerCoords, startPt, endPt, isCW, safeMaxRadius, targetLine);
            sdk.DataModel.Segments.updateSegment({ segmentId: id, geometry: { type: 'LineString', coordinates: newCoords } });
        });

        setTimeout(checkAnglesAndDraw, 150);
    }

    function scaleRoundabout(amount) {
        const ra = getActiveRoundabout();
        if (!ra) return;

        const junction = sdk.DataModel.Junctions.getById({ junctionId: ra.junctionId });
        const centerCoords = getTrueJunctionCenter(junction.segmentIds);

        let nodesToMove = new Set();
        let originalSegments = {};
        let minRadius = Infinity;
        let maxRadius = 0;
        let allCoords = [];

        junction.segmentIds.forEach(id => {
            const seg = sdk.DataModel.Segments.getById({ segmentId: id });
            nodesToMove.add(seg.fromNodeId);
            nodesToMove.add(seg.toNodeId);
            originalSegments[id] = structuredClone(seg.geometry.coordinates);

            seg.geometry.coordinates.forEach(coord => {
                allCoords.push(coord);
            });
        });

        let totalRadius = 0;
        allCoords.forEach(coord => {
            const dist = turf.distance(centerCoords, coord, { units: 'meters' });
            if (dist < minRadius) minRadius = dist;
            if (dist > maxRadius) maxRadius = dist;
            totalRadius += dist;
        });

        const avgRadius = totalRadius / allCoords.length;
        const MIN_RADIUS = 5.0; // Понизил лимит для большей свободы (диаметр 10м)

        if (amount < 0 && (avgRadius + amount) < MIN_RADIUS) {
            setStatus(t('limit'));
            return;
        }

        // --- НОВАЯ ГЕОМЕТРИЯ: ОПРЕДЕЛЕНИЕ ВНУТРЕННЕЙ ОСИ ---
        let majorBearing = prState.isPerfect ? 90 : prState.majorBearing;
        let spineDist = maxRadius - minRadius;
        if (spineDist < 0) spineDist = 0;

        let transformFn;

        if (spineDist < 1.0) {
            // Если форма близка к круглой, используем радиальное масштабирование
            const scaleFactor = (avgRadius + amount) / avgRadius;
            transformFn = (pt) => {
                let dist = turf.distance(centerCoords, pt, { units: 'meters' });
                let bearing = turf.bearing(centerCoords, pt);
                return turf.destination(centerCoords, dist * scaleFactor, bearing, { units: 'meters' }).geometry.coordinates;
            };
        } else {
            // Строим виртуальный отрезок от центра одного радиуса до центра другого
            const pW = turf.destination(centerCoords, spineDist, majorBearing + 180, {units: 'meters'});
            const pE = turf.destination(centerCoords, spineDist, majorBearing, {units: 'meters'});
            const spine = turf.lineString([pW.geometry.coordinates, pE.geometry.coordinates]);

            // Применяем Offset curve: смещаем каждую точку перпендикулярно от ближайшей точки оси
            transformFn = (pt) => {
                let closest = turf.nearestPointOnLine(spine, pt);
                let C = closest.geometry.coordinates;
                let dist = turf.distance(C, pt, { units: 'meters' });
                let bearing = turf.bearing(C, pt);

                let newDist = dist + amount;
                if (newDist < 1.0) newDist = 1.0; // Защита от выворачивания фигуры

                return turf.destination(C, newDist, bearing, { units: 'meters' }).geometry.coordinates;
            };
        }

        let newNodesMap = {};
        nodesToMove.forEach(nodeId => {
            const node = sdk.DataModel.Nodes.getById({ nodeId });
            newNodesMap[nodeId] = transformFn(node.geometry.coordinates);
            sdk.DataModel.Nodes.moveNode({ id: nodeId, geometry: {type: 'Point', coordinates: newNodesMap[nodeId]} });
        });

        junction.segmentIds.forEach(id => {
            const seg = sdk.DataModel.Segments.getById({ segmentId: id });
            // Передаем doSmooth = true для алгоритма Чайкина, чтобы при расширении не появлялись микро-углы
            let newCoords = resampleSegment(originalSegments[id], newNodesMap[seg.fromNodeId], newNodesMap[seg.toNodeId], transformFn, true);
            sdk.DataModel.Segments.updateSegment({ segmentId: id, geometry: { type: 'LineString', coordinates: newCoords } });
        });

        setTimeout(checkAnglesAndDraw, 150);
    }

    function transformShape(scaleX, scaleY) {
        const ra = getActiveRoundabout();
        if (!ra) return;

        const junction = sdk.DataModel.Junctions.getById({ junctionId: ra.junctionId });
        const centerCoords = getTrueJunctionCenter(junction.segmentIds);

        let nodesToMove = new Set();
        let originalSegments = {};

        junction.segmentIds.forEach(id => {
            const seg = sdk.DataModel.Segments.getById({ segmentId: id });
            nodesToMove.add(seg.fromNodeId);
            nodesToMove.add(seg.toNodeId);
            originalSegments[id] = structuredClone(seg.geometry.coordinates);
        });

        const transformFn = (pt) => {
            let dist = turf.distance(centerCoords, pt, { units: 'meters' });
            let absoluteBearing = turf.bearing(centerCoords, pt);

            // Берем наш зафиксированный вектор длинной стороны
            let baseAngle = prState.majorBearing;

            // Смещаем азимут так, чтобы baseAngle стал локальной осью X
            let shiftedBearing = absoluteBearing - baseAngle + 90;
            let rad = (90 - shiftedBearing) * Math.PI / 180;

            // Теперь scaleX тянет строго вдоль вектора, а scaleY — перпендикулярно ему
            let dx = dist * Math.cos(rad) * scaleX;
            let dy = dist * Math.sin(rad) * scaleY;

            let newDist = Math.sqrt(dx*dx + dy*dy);
            let newTheta = Math.atan2(dy, dx);

            // Возвращаем углы в стандартную систему координат Waze
            let newShiftedBearing = 90 - (newTheta * 180 / Math.PI);
            let newBearing = newShiftedBearing + baseAngle - 90;

            return turf.destination(centerCoords, newDist, newBearing, { units: 'meters' }).geometry.coordinates;
        };

        let newNodesMap = {};
        nodesToMove.forEach(nodeId => {
            const node = sdk.DataModel.Nodes.getById({ nodeId });
            newNodesMap[nodeId] = transformFn(node.geometry.coordinates);
            sdk.DataModel.Nodes.moveNode({ id: nodeId, geometry: {type: 'Point', coordinates: newNodesMap[nodeId]} });
        });

        junction.segmentIds.forEach(id => {
            const seg = sdk.DataModel.Segments.getById({ segmentId: id });
            let newCoords = resampleSegment(originalSegments[id], newNodesMap[seg.fromNodeId], newNodesMap[seg.toNodeId], transformFn);
            sdk.DataModel.Segments.updateSegment({ segmentId: id, geometry: { type: 'LineString', coordinates: newCoords } });
        });

        setTimeout(checkAnglesAndDraw, 150);
    }

    function softSculpt(amount, brushDiameter) {
        const ra = getActiveRoundabout();
        if (!ra) return;

        const junction = sdk.DataModel.Junctions.getById({ junctionId: ra.junctionId });
        const centerCoords = getTrueJunctionCenter(junction.segmentIds);

        const epicenter = getEpicenterAtAngle(centerCoords, prState.brushAngle, junction);
        const actualBrushRadius = brushDiameter / 2.0;

        // Вектор от центра к эпицентру (используется для вычисления горизонта)
        const bearingCenterToEpi = turf.bearing(centerCoords, epicenter);

        // Вектор сдвига. ПАРАЛЛЕЛЬНЫЙ пуш (вдоль одной оси), чтобы исключить сплющивание и "V" углы
        const pushBearing = amount < 0 ? turf.bearing(epicenter, centerCoords) : bearingCenterToEpi;
        const absAmount = Math.abs(amount);

        let nodesToMove = new Set();
        let originalSegments = {};

        junction.segmentIds.forEach(id => {
            const seg = sdk.DataModel.Segments.getById({ segmentId: id });
            nodesToMove.add(seg.fromNodeId);
            nodesToMove.add(seg.toNodeId);
            originalSegments[id] = structuredClone(seg.geometry.coordinates);
        });

        const transformFn = (pt) => {
            let distFromEpicenter = turf.distance(epicenter, pt, { units: 'meters' });

            // 1. Отсекаем точки вне зоны кисти
            if (distFromEpicenter >= actualBrushRadius) return pt;

            // 2. ЖЕСТКОЕ ОТСЕЧЕНИЕ ПРОТИВОПОЛОЖНОЙ СТОРОНЫ
            // Если точка находится на "другой половине" кольца (разница углов больше 90) - полностью игнорируем
            let bearingPt = turf.bearing(centerCoords, pt);
            let angleDiff = Math.abs(bearingPt - bearingCenterToEpi);
            if (angleDiff > 180) angleDiff = 360 - angleDiff;

            if (angleDiff >= 90) return pt;

            // 3. Формирование гладкой дуги (Smoothstep: (1 - t^2)^2)
            // Это гарантирует, что на краях кисти переход будет совершенно плоским (без углов)
            let t = distFromEpicenter / actualBrushRadius;
            let weight = Math.pow(1 - t * t, 2);

            let moveDist = absAmount * weight;
            if (moveDist <= 0.001) return pt;

            // Двигаем точку строго по параллельному вектору
            return turf.destination(pt, moveDist, pushBearing, { units: 'meters' }).geometry.coordinates;
        };

        let newNodesMap = {};
        nodesToMove.forEach(nodeId => {
            const node = sdk.DataModel.Nodes.getById({ nodeId });
            newNodesMap[nodeId] = transformFn(node.geometry.coordinates);
            sdk.DataModel.Nodes.moveNode({ id: nodeId, geometry: {type: 'Point', coordinates: newNodesMap[nodeId]} });
        });

        junction.segmentIds.forEach(id => {
            const seg = sdk.DataModel.Segments.getById({ segmentId: id });
            // Флаг 'true' в конце включает алгоритм математического сглаживания кривой Чайкина
            let newCoords = resampleSegment(originalSegments[id], newNodesMap[seg.fromNodeId], newNodesMap[seg.toNodeId], transformFn, true);
            sdk.DataModel.Segments.updateSegment({ segmentId: id, geometry: { type: 'LineString', coordinates: newCoords } });
        });

        setTimeout(checkAnglesAndDraw, 150);
    }

    function rotateRoundabout(angleOffset) {
        const ra = getActiveRoundabout();
        if (!ra) return;

        const junction = sdk.DataModel.Junctions.getById({ junctionId: ra.junctionId });
        const centerCoords = getTrueJunctionCenter(junction.segmentIds);

        let nodesToMove = new Set();
        let originalSegments = {};

        junction.segmentIds.forEach(id => {
            const seg = sdk.DataModel.Segments.getById({ segmentId: id });
            nodesToMove.add(seg.fromNodeId);
            nodesToMove.add(seg.toNodeId);
            originalSegments[id] = structuredClone(seg.geometry.coordinates);
        });

        const transformFn = (pt) => {
            let dist = turf.distance(centerCoords, pt, { units: 'meters' });
            let bearing = turf.bearing(centerCoords, pt);
            return turf.destination(centerCoords, dist, bearing + angleOffset, { units: 'meters' }).geometry.coordinates;
        };

        let newNodesMap = {};
        nodesToMove.forEach(nodeId => {
            const node = sdk.DataModel.Nodes.getById({ nodeId });
            newNodesMap[nodeId] = transformFn(node.geometry.coordinates);
            sdk.DataModel.Nodes.moveNode({ id: nodeId, geometry: {type: 'Point', coordinates: newNodesMap[nodeId]} });
        });

        junction.segmentIds.forEach(id => {
            const seg = sdk.DataModel.Segments.getById({ segmentId: id });
            let newCoords = resampleSegment(originalSegments[id], newNodesMap[seg.fromNodeId], newNodesMap[seg.toNodeId], transformFn);
            sdk.DataModel.Segments.updateSegment({ segmentId: id, geometry: { type: 'LineString', coordinates: newCoords } });
        });

        prState.majorBearing = (prState.majorBearing + angleOffset) % 360;
        if (prState.majorBearing < 0) prState.majorBearing += 360;

        setTimeout(checkAnglesAndDraw, 200);
    }

    function bumpNode(isNodeA, moveCW) {
        const ra = getActiveRoundabout();
        if (!ra) return;

        let nodeId;
        if (ra.type === 'segment') {
            const seg = sdk.DataModel.Segments.getById({ segmentId: ra.id });
            nodeId = isNodeA ? seg.fromNodeId : seg.toNodeId;
        } else {
            if (!isNodeA) return;
            nodeId = ra.id;
        }

        const node = sdk.DataModel.Nodes.getById({ nodeId });
        const junction = sdk.DataModel.Junctions.getById({ junctionId: ra.junctionId });

        let connectedRaSegIds = node.connectedSegmentIds.filter(id => junction.segmentIds.includes(id));
        if (connectedRaSegIds.length !== 2) return;

        let sA = sdk.DataModel.Segments.getById({ segmentId: connectedRaSegIds[0] });
        let sB = sdk.DataModel.Segments.getById({ segmentId: connectedRaSegIds[1] });

        const getAdjacent = (seg) => {
            let coords = seg.geometry.coordinates;
            if (seg.fromNodeId === nodeId) return { p: coords[1], idxGeo: 1, isStart: true };
            else return { p: coords[coords.length - 2], idxGeo: coords.length - 2, isStart: false };
        };

        let adj1 = getAdjacent(sA);
        let adj2 = getAdjacent(sB);
        let P0 = node.geometry.coordinates;

        const center = getTrueJunctionCenter(junction.segmentIds);
        let bN = turf.bearing(center, P0);
        let b1 = turf.bearing(center, adj1.p);

        let diff1 = b1 - bN;
        if (diff1 > 180) diff1 -= 360;
        if (diff1 < -180) diff1 += 360;
        let s1IsCW = diff1 > 0;

        let segTarget, adjTarget, segSource;

        if (moveCW) {
            if (s1IsCW) { segTarget = sA; adjTarget = adj1; segSource = sB; }
            else { segTarget = sB; adjTarget = adj2; segSource = sA; }
        } else {
            if (!s1IsCW) { segTarget = sA; adjTarget = adj1; segSource = sB; }
            else { segTarget = sB; adjTarget = adj2; segSource = sA; }
        }

        if (segTarget.geometry.coordinates.length <= 2) {
            setStatus(t('geometryErr'));
            return;
        }

        let P1 = adjTarget.p;
        let coordsTarget = structuredClone(segTarget.geometry.coordinates);
        coordsTarget.splice(adjTarget.idxGeo, 1);
        sdk.DataModel.Segments.updateSegment({ segmentId: segTarget.id, geometry: {type: 'LineString', coordinates: coordsTarget} });

        sdk.DataModel.Nodes.moveNode({ id: nodeId, geometry: {type: 'Point', coordinates: P1} });

        let coordsSource = structuredClone(segSource.geometry.coordinates);
        if (segSource.fromNodeId === nodeId) {
            coordsSource[0] = P1;
            coordsSource.splice(1, 0, P0);
        } else {
            coordsSource[coordsSource.length - 1] = P1;
            coordsSource.splice(coordsSource.length - 1, 0, P0);
        }
        sdk.DataModel.Segments.updateSegment({ segmentId: segSource.id, geometry: {type: 'LineString', coordinates: coordsSource} });

        setTimeout(checkAnglesAndDraw, 150);
    }

    function processRoundabout() {
        const ra = getActiveRoundabout();
        if (!ra) return;

        const junction = sdk.DataModel.Junctions.getById({ junctionId: ra.junctionId });
        const segmentIds = junction.segmentIds;
        const centerCoords = getTrueJunctionCenter(segmentIds);

        let sumRadius = 0, pointsCount = 0;
        let nodesToMove = new Set();

        segmentIds.forEach(id => {
            const seg = sdk.DataModel.Segments.getById({ segmentId: id });
            nodesToMove.add(seg.fromNodeId);
            nodesToMove.add(seg.toNodeId);
            seg.geometry.coordinates.forEach(c => {
                sumRadius += turf.distance(centerCoords, c, { units: 'meters' });
                pointsCount++;
            });
        });

        const avgRadius = sumRadius / pointsCount;
        let newNodesMap = {};

        nodesToMove.forEach(nodeId => {
            const node = sdk.DataModel.Nodes.getById({ nodeId });
            const nodeBearing = turf.bearing(centerCoords, node.geometry.coordinates);
            const newNodePoint = turf.destination(centerCoords, avgRadius, nodeBearing, { units: 'meters' });
            newNodesMap[nodeId] = newNodePoint.geometry.coordinates;
        });

        nodesToMove.forEach(nodeId => {
            let newNodeGeo = structuredClone(sdk.DataModel.Nodes.getById({ nodeId }).geometry);
            newNodeGeo.coordinates = newNodesMap[nodeId];
            sdk.DataModel.Nodes.moveNode({ id: nodeId, geometry: newNodeGeo });
        });

        junction.segmentIds.forEach(segId => {
            const seg = sdk.DataModel.Segments.getById({ segmentId: segId });

            let actualFrom = newNodesMap[seg.fromNodeId];
            let actualTo = newNodesMap[seg.toNodeId];

            let bFrom = turf.bearing(centerCoords, actualFrom);
            let bTo = turf.bearing(centerCoords, actualTo);

            let origCoords = seg.geometry.coordinates;
            let totalTurn = 0;
            for (let i = 0; i < origCoords.length - 1; i++) {
                let b1 = turf.bearing(centerCoords, origCoords[i]);
                let b2 = turf.bearing(centerCoords, origCoords[i + 1]);
                let diff = b2 - b1;
                if (diff > 180) diff -= 360;
                if (diff < -180) diff += 360;
                totalTurn += diff;
            }
            let isCW = totalTurn >= 0;

            let diff = bTo - bFrom;
            if (isCW) { if (diff <= 0) diff += 360; }
            else { if (diff >= 0) diff -= 360; }
            let totalAngle = diff;

            let arcLengthMeters = 2 * Math.PI * avgRadius * (Math.abs(totalAngle) / 360);
            let stepsCount = Math.max(3, Math.round(arcLengthMeters / 2.0));
            if (stepsCount > 60) stepsCount = 60;

            let arcCoords = [actualFrom];
            for (let i = 1; i < stepsCount; i++) {
                let currentAngle = bFrom + (totalAngle * (i / stepsCount));
                let pt = turf.destination(centerCoords, avgRadius, currentAngle, { units: 'meters' });
                arcCoords.push(pt.geometry.coordinates);
            }
            arcCoords.push(actualTo);

            sdk.DataModel.Segments.updateSegment({ segmentId: segId, geometry: { type: 'LineString', coordinates: arcCoords } });
        });

        btnRound.disabled = true;
        btnRound.innerText = t('perfect');

        setTimeout(checkAnglesAndDraw, 200);
    }

    function shiftEntireRoundabout(angle, distance) {
        const ra = getActiveRoundabout();
        if (!ra) return;

        const junction = sdk.DataModel.Junctions.getById({ junctionId: ra.junctionId });
        let nodesToMove = new Set();
        let originalSegments = {};

        junction.segmentIds.forEach(id => {
            const seg = sdk.DataModel.Segments.getById({ segmentId: id });
            nodesToMove.add(seg.fromNodeId);
            nodesToMove.add(seg.toNodeId);
            originalSegments[id] = structuredClone(seg.geometry.coordinates);
        });

        const transformFn = (pt) => {
            return turf.destination(pt, distance, angle, { units: 'meters' }).geometry.coordinates;
        };

        let newNodesMap = {};
        nodesToMove.forEach(nodeId => {
            const node = sdk.DataModel.Nodes.getById({ nodeId });
            newNodesMap[nodeId] = transformFn(node.geometry.coordinates);
            sdk.DataModel.Nodes.moveNode({ id: nodeId, geometry: {type: 'Point', coordinates: newNodesMap[nodeId]} });
        });

        junction.segmentIds.forEach(id => {
            const seg = sdk.DataModel.Segments.getById({ segmentId: id });
            let newCoords = resampleSegment(originalSegments[id], newNodesMap[seg.fromNodeId], newNodesMap[seg.toNodeId], transformFn);
            sdk.DataModel.Segments.updateSegment({ segmentId: id, geometry: { type: 'LineString', coordinates: newCoords } });
        });

        setTimeout(checkAnglesAndDraw, 200);
    }

    function checkAnglesAndDraw() {
        const ra = getActiveRoundabout();
        if (!ra) return;

        const junction = sdk.DataModel.Junctions.getById({ junctionId: ra.junctionId });
        const segmentIds = junction.segmentIds;
        const centerCoords = getTrueJunctionCenter(segmentIds);

        let maxRadius = 0;
        segmentIds.forEach(id => {
            const seg = sdk.DataModel.Segments.getById({ segmentId: id });
            seg.geometry.coordinates.forEach(c => {
                const d = turf.distance(centerCoords, c, { units: 'meters' });
                if (d > maxRadius) maxRadius = d;
            });
        });
        let virtualDiameter = (maxRadius * 2).toFixed(1);

        sdk.Map.removeAllFeaturesFromLayer({ layerName: LAYER_NAME });

        let nodesData = [];
        let numbering = getStableNumbering(junction.id, segmentIds, centerCoords);

        segmentIds.forEach(id => {
            const seg = sdk.DataModel.Segments.getById({ segmentId: id });
            [seg.fromNodeId, seg.toNodeId].forEach(nodeId => {
                if (!nodesData.find(n => n.id === nodeId)) {
                    const node = sdk.DataModel.Nodes.getById({ nodeId });
                    let bearing = turf.bearing(centerCoords, node.geometry.coordinates);
                    if (bearing < 0) bearing += 360;
                    const dNode = turf.distance(centerCoords, node.geometry.coordinates, { units: 'meters' });

                    nodesData.push({
                        id: nodeId,
                        coords: node.geometry.coordinates,
                        bearing: bearing,
                        dist: dNode,
                        number: numbering[nodeId]
                    });
                }
            });
        });

        nodesData.sort((a, b) => a.number - b.number);

        let featuresToDraw = [];
        let resultsHTML = `<div class="pr-dia-text">${t('virtDia', virtualDiameter)}</div>`;

        // ВИЗУАЛЬНЫЙ ПРИЦЕЛ КИСТИ
        if (sculptDiv && sculptDiv.open) {
            let targetCoords = getEpicenterAtAngle(centerCoords, prState.brushAngle, junction);
            featuresToDraw.push(turf.point(targetCoords, {
                type: 'pr_marker', layerName: LAYER_NAME,
                style: { pointRadius: 6, strokeColor: '#FFFFFF', fillColor: '#e91e63', fillOpacity: 1 }
            }, { id: `brush_target` }));
        }

        let virtualCirclePolygon = turf.circle(centerCoords, maxRadius, { steps: 360, units: 'meters' });
        let virtualCircleLine = turf.polygonToLine(virtualCirclePolygon);
        virtualCircleLine.properties = { type: 'pr_line', style: { strokeColor: '#1f77b4', strokeDasharray: '5, 10', strokeOpacity: 0.5 } };
        virtualCircleLine.id = `virtual_circle_${junction.id}`;
        featuresToDraw.push(virtualCircleLine);

        nodesData.forEach(n => {
            let numberPoint = turf.destination(centerCoords, maxRadius + 15, n.bearing, { units: 'meters' });
            featuresToDraw.push(turf.point(numberPoint.geometry.coordinates, {
                type: 'pr_label', layerName: LAYER_NAME,
                style: { labelText: n.number.toString(), labelColor: '#1f77b4', fontSize: '14px' }
            }, { id: `num_${n.id}` }));
        });

        if (ra.type === 'segment') {
            resultsHTML += t('angles');
            for (let i = 0; i < nodesData.length; i++) {
                let nodeA = nodesData[i];
                let nodeB = nodesData[(i + 1) % nodesData.length];

                featuresToDraw.push(turf.lineString([centerCoords, nodeA.coords], {
                    type: 'pr_line', layerName: LAYER_NAME, style: { strokeColor: '#1f77b4' }
                }, { id: `line_${nodeA.id}` }));

                let distLabelPt = turf.destination(centerCoords, nodeA.dist * 0.7, nodeA.bearing, { units: 'meters' });
                featuresToDraw.push(turf.point(distLabelPt.geometry.coordinates, {
                    type: 'pr_label', layerName: LAYER_NAME,
                    style: { labelText: `${nodeA.dist.toFixed(1)}m`, labelColor: '#555', fontSize: '10px' }
                }, { id: `dist_${nodeA.id}` }));

                let diff = nodeB.bearing - nodeA.bearing;
                if (diff < 0) diff += 360;

                let isOk = (diff >= 75 && diff <= 105) || (diff >= 165 && diff <= 195) || (diff >= 255 && diff <= 285);
                let color = isOk ? '#2ca02c' : '#d62728';
                let statusText = isOk ? 'OK' : (diff < 60 ? t('acute') : '⚠️');

                resultsHTML += `<div class="pr-angle-row"><span style="color:#555;"><b>${nodeA.number} ➔ ${nodeB.number}:</b></span> <span style="color:${color}; font-weight:bold;">${Math.round(diff)}° (${statusText})</span></div>`;

                let labelPoint = turf.destination(centerCoords, maxRadius * 0.5, nodeA.bearing + (diff / 2), { units: 'meters' });
                featuresToDraw.push(turf.point(labelPoint.geometry.coordinates, {
                    type: 'pr_label', layerName: LAYER_NAME,
                    style: { labelText: `${nodeA.number}-${nodeB.number}: ${Math.round(diff)}°`, labelColor: color, fontSize: '12px' }
                }, { id: `angle_${nodeA.id}_${nodeB.id}` }));
            }
        } else if (ra.type === 'node') {
            resultsHTML += t('nodeAnalysis');
            let sel = nodesData.find(n => n.id === ra.id);
            if (sel) {
                nodesData.forEach(other => {
                    if (other.id === sel.id) return;
                    let diff = other.bearing - sel.bearing;
                    if (diff < 0) diff += 360;

                    let isOk = (diff >= 75 && diff <= 105) || (diff >= 165 && diff <= 195) || (diff >= 255 && diff <= 285);
                    let color = isOk ? '#2ca02c' : '#d62728';

                    resultsHTML += `<div class="pr-angle-row"><span style="color:#555;"><b>${sel.number} ➔ ${other.number}:</b></span> <span style="color:${color}; font-weight:bold;">${Math.round(diff)}° (${isOk ? 'OK' : '⚠️'})</span></div>`;

                    featuresToDraw.push(turf.lineString([sel.coords, other.coords], {
                        type: 'pr_line', layerName: LAYER_NAME, style: { strokeColor: color }
                    }, { id: `line_${sel.id}_${other.id}` }));

                    let midPoint = turf.midpoint(turf.point(sel.coords), turf.point(other.coords));
                    featuresToDraw.push(turf.point(midPoint.geometry.coordinates, {
                        type: 'pr_label', layerName: LAYER_NAME,
                        style: { labelText: `${sel.number}-${other.number}: ${Math.round(diff)}°`, labelColor: color, fontSize: '12px' }
                    }, { id: `angle_${sel.id}_${other.id}` }));
                });
            }
        }

        sdk.Map.addFeaturesToLayer({ layerName: LAYER_NAME, features: featuresToDraw });
        setStatus(resultsHTML);
    }

    init();

})();
