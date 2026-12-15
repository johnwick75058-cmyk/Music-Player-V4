import{r as e}from"./index-BYHezWK8.js";var t=`cap-native-navigation-navbar`,n=`cap-native-navigation-navbar-style`,r=`cap-native-navigation-tabbar`,i=`cap-native-navigation-tabbar-style`,a=`cap-native-navigation-edge-blur`,o=`cap-native-navigation-search`,s=`cap-native-navigation-search-style`,c=`http://www.w3.org/2000/svg`,l=new Set([`svg`,`g`,`path`,`circle`,`ellipse`,`rect`,`line`,`polyline`,`polygon`,`defs`,`lineargradient`,`radialgradient`,`stop`,`clippath`,`mask`,`title`]),u=new Map([[`viewbox`,`viewBox`],[`preserveaspectratio`,`preserveAspectRatio`],[`fill`,`fill`],[`fill-opacity`,`fill-opacity`],[`fill-rule`,`fill-rule`],[`stroke`,`stroke`],[`stroke-width`,`stroke-width`],[`stroke-linecap`,`stroke-linecap`],[`stroke-linejoin`,`stroke-linejoin`],[`stroke-miterlimit`,`stroke-miterlimit`],[`stroke-dasharray`,`stroke-dasharray`],[`stroke-dashoffset`,`stroke-dashoffset`],[`stroke-opacity`,`stroke-opacity`],[`opacity`,`opacity`],[`d`,`d`],[`cx`,`cx`],[`cy`,`cy`],[`r`,`r`],[`rx`,`rx`],[`ry`,`ry`],[`x`,`x`],[`y`,`y`],[`x1`,`x1`],[`y1`,`y1`],[`x2`,`x2`],[`y2`,`y2`],[`width`,`width`],[`height`,`height`],[`points`,`points`],[`transform`,`transform`],[`clip-rule`,`clip-rule`],[`clip-path`,`clip-path`],[`mask`,`mask`],[`id`,`id`],[`offset`,`offset`],[`stop-color`,`stop-color`],[`stop-opacity`,`stop-opacity`],[`gradientunits`,`gradientUnits`],[`gradienttransform`,`gradientTransform`]]),d={"ios:label":`light-dark(#111827, #f8fafc)`,"system:label":`light-dark(#111827, #f8fafc)`,"ios:secondaryLabel":`light-dark(#64748b, #94a3b8)`,"system:secondaryLabel":`light-dark(#64748b, #94a3b8)`,"ios:systemBackground":`light-dark(#ffffff, #141821)`,"system:background":`light-dark(#ffffff, #141821)`,"ios:secondarySystemBackground":`light-dark(#f1f5f9, #1e293b)`,"system:secondaryBackground":`light-dark(#f1f5f9, #1e293b)`},f=/^(rgba?|hsla?)\(\s*[0-9.%,\s/+-]+\)$/i,p=/^[a-z]{3,24}$/i,m=/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i,h=/^data:image\/(png|jpeg|jpg|webp|gif|avif);/i,g=/^url\(#([-_a-zA-Z0-9]+)\)$/i,_=0;function v(e){if(!e)return;let t=e.trim();if(!t)return;if(t in d)return d[t];let n=m.exec(t);if(n){let e=n[1];if(e.length===8){let t=parseInt(e.slice(0,2),16)/255;return`rgba(${parseInt(e.slice(2,4),16)}, ${parseInt(e.slice(4,6),16)}, ${parseInt(e.slice(6,8),16)}, ${Number(t.toFixed(3))})`}return`#${e}`}if(f.test(t)||p.test(t))return t}function y(e,t){if(!e)return;let n=Math.max(0,Math.min(1,t));if(n>=.999)return e;let r=/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(e);if(r){let e=r[1],t=e.length===3?`${e[0]}${e[0]}${e[1]}${e[1]}${e[2]}${e[2]}`:e;return`rgba(${parseInt(t.slice(0,2),16)}, ${parseInt(t.slice(2,4),16)}, ${parseInt(t.slice(4,6),16)}, ${Number(n.toFixed(3))})`}let i=/^rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([0-9.]+)\s*\)$/i.exec(e);if(i){let e=Math.max(0,Math.min(1,Number(i[4])*n));return`rgba(${i[1]}, ${i[2]}, ${i[3]}, ${Number(e.toFixed(3))})`}return`color-mix(in srgb, ${e} ${Math.round(n*100)}%, transparent)`}function b(e){let t=e.trim();return t?t.startsWith(`/`)||t.startsWith(`./`)||t.startsWith(`../`)?!t.startsWith(`//`):h.test(t)||/^https?:\/\//i.test(t)?!0:!/^[a-z][a-z0-9+.-]*:/i.test(t):!1}function x(e,t){let n=e.localName.toLowerCase();if(!l.has(n))return null;let r=document.createElementNS(c,n===`lineargradient`?`linearGradient`:n===`radialgradient`?`radialGradient`:n===`clippath`?`clipPath`:n);for(let n of Array.from(e.attributes)){let e=n.name.toLowerCase(),i=u.get(e);if(!i)continue;let a=n.value.trim();if(a){if(e===`id`)a=`${t}${a}`;else if((e===`clip-path`||e===`mask`||e===`fill`||e===`stroke`)&&a.toLowerCase().includes(`url(`)){let e=g.exec(a);if(!e)continue;a=`url(#${t}${e[1]})`}r.setAttribute(i,a)}}for(let n of Array.from(e.children)){let e=x(n,t);e&&r.append(e)}return r}function S(e){if(typeof DOMParser>`u`||typeof document>`u`)return null;let t=e.trim();if(!t||!t.toLowerCase().includes(`<svg`))return null;try{let e=new DOMParser().parseFromString(t,`image/svg+xml`);if(e.querySelector(`parsererror`))return null;let n=e.documentElement;if(!n||n.localName.toLowerCase()!==`svg`)return null;let r=x(n,`cap-nn-svg-${++_}-`);return r?(r.setAttribute(`aria-hidden`,`true`),r.setAttribute(`focusable`,`false`),r):null}catch{return null}}function C(e,t=`auto`,n=24){if(!e||typeof document>`u`)return null;let r=e.svg??(t===`ios`?e.ios?.svg??e.android?.svg:e.android?.svg??e.ios?.svg),i=e.width&&e.width>0?e.width:n,a=e.height&&e.height>0?e.height:n;if(r){let e=S(r);if(e){let t=document.createElement(`span`);return t.className=`cap-nn-icon`,t.setAttribute(`aria-hidden`,`true`),t.style.width=`${i}px`,t.style.height=`${a}px`,t.append(e),t}}if(e.src&&b(e.src)){let t=document.createElement(`span`);t.className=`cap-nn-icon`,t.setAttribute(`aria-hidden`,`true`),t.style.width=`${i}px`,t.style.height=`${a}px`;let n=document.createElement(`img`);return n.src=e.src.trim(),n.alt=``,n.draggable=!1,n.setAttribute(`aria-hidden`,`true`),t.append(n),t}return null}function w(e){return S(e===`close`?`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`)}function T(e,t){if(!e||e.length===0)return[];let n=[];return e.forEach((e,r)=>{e.hidden&&e.id!==t||n.push({tab:e,sourceIndex:r})}),n}function E(e){if(e==null)return null;if(typeof e==`number`)return e>0?String(e):null;let t=e.trim();return t.length>0?t:null}function D(e,t,n,r){if(n&&r)return!1;let i=e.labelVisibilityMode;return i===`labeled`?!0:i===`unlabeled`?!r:i===`selected`?t||!r:e.labels!==!1||!r}var O=class{constructor(){this.tabbarHideTimer=null}ensureTabbarStyles(){if(typeof document>`u`||document.getElementById(`cap-native-navigation-tabbar-style`))return;let e=document.createElement(`style`);e.id=i,e.textContent=`
      #${a} {
        position: fixed;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 29;
        pointer-events: none;
        -webkit-backdrop-filter: blur(14px);
        backdrop-filter: blur(14px);
        -webkit-mask-image: linear-gradient(to top, #000 0%, #000 55%, transparent 100%);
        mask-image: linear-gradient(to top, #000 0%, #000 55%, transparent 100%);
        transition: opacity 180ms cubic-bezier(0.23, 1, 0.32, 1);
      }
      #${r} {
        --cap-nn-tint: #0a84ff;
        --cap-nn-inactive: light-dark(#64748b, #94a3b8);
        --cap-nn-bg: light-dark(rgba(255, 255, 255, 0.88), rgba(20, 24, 33, 0.86));
        --cap-nn-border: light-dark(rgba(17, 24, 39, 0.08), rgba(255, 255, 255, 0.12));
        --cap-nn-shadow: 0 18px 42px rgba(15, 23, 42, 0.18);
        --cap-nn-indicator: color-mix(in srgb, var(--cap-nn-tint) 14%, transparent);
        --cap-nn-badge-bg: #ff3b30;
        --cap-nn-badge-text: #ffffff;
        --cap-nn-blur: 18px;
        --cap-nn-bar-height: 64px;
        --cap-nn-radius: 32px;
        --cap-nn-margin: 24px;
        --cap-nn-max-width: 430px;
        --cap-nn-bottom-gap: 10px;
        --cap-nn-center-diameter: 56px;
        --cap-nn-center-lift: 28px;
        --cap-nn-center-bg: var(--cap-nn-tint);
        --cap-nn-center-fg: #ffffff;
        position: fixed;
        z-index: 30;
        box-sizing: border-box;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
        color: var(--cap-nn-inactive);
        pointer-events: none;
        user-select: none;
        -webkit-user-select: none;
        transition: opacity 180ms cubic-bezier(0.23, 1, 0.32, 1), transform 200ms cubic-bezier(0.23, 1, 0.32, 1);
      }
      #${r} * {
        box-sizing: border-box;
      }
      #${r}.is-hiding {
        opacity: 0;
        transform: translateY(12px);
        pointer-events: none;
      }
      #${r}.is-hiding * {
        pointer-events: none !important;
      }
      #${r}.shape-floating {
        left: 0;
        right: 0;
        bottom: calc(env(safe-area-inset-bottom, 0px) + var(--cap-nn-bottom-gap));
        display: flex;
        justify-content: center;
        padding-left: max(var(--cap-nn-margin), env(safe-area-inset-left, 0px));
        padding-right: max(var(--cap-nn-margin), env(safe-area-inset-right, 0px));
      }
      #${r}.shape-floating.align-start {
        justify-content: flex-start;
      }
      #${r}.shape-floating.align-end {
        justify-content: flex-end;
      }
      #${r}.shape-floating .cap-nn-tabbar-track {
        display: flex;
        align-items: stretch;
        gap: 10px;
        width: min(100%, var(--cap-nn-max-width));
        height: var(--cap-nn-bar-height);
        pointer-events: none;
        transition: height 180ms cubic-bezier(0.23, 1, 0.32, 1);
      }
      #${r}.shape-floating.is-minimized .cap-nn-tabbar-track {
        height: max(46px, calc(var(--cap-nn-bar-height) - 14px));
      }
      #${r}.shape-floating .cap-nn-tabbar-capsule {
        flex: 1 1 auto;
        min-width: 0;
        display: grid;
        grid-template-columns: repeat(var(--cap-nn-tab-count, 1), minmax(0, 1fr));
        align-items: stretch;
        gap: 2px;
        padding: 4px;
        border-radius: var(--cap-nn-radius);
        background: var(--cap-nn-bg);
        box-shadow: var(--cap-nn-shadow), inset 0 0 0 1px var(--cap-nn-border);
        -webkit-backdrop-filter: blur(var(--cap-nn-blur));
        backdrop-filter: blur(var(--cap-nn-blur));
        pointer-events: auto;
      }
      #${r}.shape-floating .cap-nn-tab-item.is-detached {
        flex: 0 0 var(--cap-nn-bar-height);
        width: var(--cap-nn-bar-height);
        height: 100%;
        border-radius: 999px;
        background: var(--cap-nn-bg);
        box-shadow: var(--cap-nn-shadow), inset 0 0 0 1px var(--cap-nn-border);
        -webkit-backdrop-filter: blur(var(--cap-nn-blur));
        backdrop-filter: blur(var(--cap-nn-blur));
        color: var(--cap-nn-tint);
        pointer-events: auto;
      }
      #${r}.shape-floating.is-minimized .cap-nn-tab-item.is-detached {
        flex-basis: max(46px, calc(var(--cap-nn-bar-height) - 14px));
        width: max(46px, calc(var(--cap-nn-bar-height) - 14px));
      }
      #${r}.shape-sidebar {
        top: max(12px, env(safe-area-inset-top, 0px));
        bottom: max(12px, env(safe-area-inset-bottom, 0px));
        right: max(12px, env(safe-area-inset-right, 0px));
        left: auto;
        width: 84px;
        display: flex;
      }
      #${r}.shape-sidebar[dir="rtl"] {
        right: auto;
        left: max(12px, env(safe-area-inset-left, 0px));
      }
      #${r}.shape-sidebar .cap-nn-tabbar-track {
        display: flex;
        flex: 1;
        width: 100%;
        min-height: 0;
      }
      #${r}.shape-sidebar .cap-nn-tabbar-capsule {
        flex: 1;
        display: flex;
        flex-direction: column;
        justify-content: flex-start;
        gap: 4px;
        min-height: 0;
        overflow-y: auto;
        padding: 8px;
        border-radius: 28px;
        background: var(--cap-nn-bg);
        box-shadow: var(--cap-nn-shadow), inset 0 0 0 1px var(--cap-nn-border);
        -webkit-backdrop-filter: blur(var(--cap-nn-blur));
        backdrop-filter: blur(var(--cap-nn-blur));
        pointer-events: auto;
      }
      #${r}.shape-sidebar .cap-nn-tab-item {
        flex: 0 0 auto;
        min-height: 52px;
        padding: 6px 4px;
        border-radius: 16px;
      }
      #${r}.shape-sidebar .cap-nn-tab-item:first-child {
        margin-top: auto;
      }
      #${r}.shape-sidebar .cap-nn-tab-item:last-child {
        margin-bottom: auto;
      }
      #${r}.shape-curve {
        left: 0;
        right: 0;
        bottom: var(--cap-nn-bottom-gap);
        display: flex;
        justify-content: center;
      }
      #${r}.shape-curve .cap-nn-tabbar-track {
        position: relative;
        width: var(--cap-nn-curve-width, 100%);
        padding-top: var(--cap-nn-center-lift);
        pointer-events: none;
        filter: drop-shadow(0 -10px 24px rgba(15, 23, 42, 0.12));
      }
      #${r}.shape-curve .cap-nn-tabbar-capsule {
        position: relative;
        display: grid;
        grid-template-columns: repeat(var(--cap-nn-tab-count, 1), minmax(0, 1fr));
        align-items: center;
        min-height: calc(var(--cap-nn-bar-height) + env(safe-area-inset-bottom, 0px));
        padding: 4px max(10px, env(safe-area-inset-right, 0px)) calc(4px + env(safe-area-inset-bottom, 0px))
          max(10px, env(safe-area-inset-left, 0px));
        border-radius: var(--cap-nn-radius);
        background: var(--cap-nn-bg);
        box-shadow: inset 0 1px 0 var(--cap-nn-border);
        -webkit-backdrop-filter: blur(var(--cap-nn-blur));
        backdrop-filter: blur(var(--cap-nn-blur));
        pointer-events: auto;
      }
      #${r}.shape-curve .cap-nn-curve-cradle {
        position: absolute;
        left: var(--cap-nn-center-x, 50%);
        top: calc(var(--cap-nn-center-lift) - (var(--cap-nn-center-diameter) / 2) - 4px);
        width: calc(var(--cap-nn-center-diameter) + 12px);
        height: calc((var(--cap-nn-center-diameter) + 12px) / 2);
        border-radius: 999px 999px 0 0;
        background: var(--cap-nn-bg);
        transform: translateX(-50%);
        pointer-events: none;
        z-index: 0;
      }
      #${r} .cap-nn-tab-item {
        position: relative;
        z-index: 1;
        appearance: none;
        -webkit-appearance: none;
        border: 0;
        margin: 0;
        padding: 4px 6px;
        min-width: 0;
        border-radius: calc(var(--cap-nn-radius) - 4px);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 3px;
        background: transparent;
        color: var(--cap-nn-inactive);
        font: inherit;
        cursor: pointer;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
        transition:
          color 150ms cubic-bezier(0.23, 1, 0.32, 1),
          background-color 150ms cubic-bezier(0.23, 1, 0.32, 1),
          transform 120ms cubic-bezier(0.23, 1, 0.32, 1);
      }
      #${r}.shape-curve .cap-nn-tab-item:not(.is-center) {
        border-radius: 12px;
      }
      #${r} .cap-nn-tab-item:not(.is-center) .cap-nn-icon {
        max-width: 24px;
        max-height: 24px;
      }
      #${r}.is-compact .cap-nn-tab-item:not(.is-center) .cap-nn-icon {
        max-width: 20px;
        max-height: 20px;
      }
      #${r}.is-compact .cap-nn-tab-item {
        padding: 2px 6px;
        gap: 2px;
      }
      #${r}.is-compact .cap-nn-tab-label {
        font-size: 10px;
      }
      #${r} .cap-nn-tab-item:active:not(:disabled) {
        transform: scale(0.95);
      }
      #${r} .cap-nn-tab-item:focus-visible {
        outline: 2px solid var(--cap-nn-tint);
        outline-offset: -2px;
      }
      #${r} .cap-nn-tab-item:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }
      #${r} .cap-nn-tab-item.is-selected:not(.is-center) {
        color: var(--cap-nn-tint);
        background: var(--cap-nn-indicator);
      }
      #${r}.no-indicator .cap-nn-tab-item.is-selected:not(.is-center) {
        background: transparent;
      }
      #${r} .cap-nn-tab-item.is-detached.is-selected {
        background: var(--cap-nn-bg);
        box-shadow:
          var(--cap-nn-shadow),
          inset 0 0 0 2px var(--cap-nn-tint);
      }
      #${r} .cap-nn-tab-item.is-center {
        width: var(--cap-nn-center-diameter);
        height: var(--cap-nn-center-diameter);
        padding: 4px;
        border-radius: 50%;
        justify-self: center;
        align-self: start;
        margin-top: calc(-1 * var(--cap-nn-center-lift));
        background: var(--cap-nn-center-bg);
        color: var(--cap-nn-center-fg);
        box-shadow: 0 8px 20px rgba(15, 23, 42, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.28);
      }
      #${r} .cap-nn-tab-item.is-center .cap-nn-tab-label {
        color: var(--cap-nn-center-fg);
        font-size: 10px;
      }
      #${r} .cap-nn-icon-wrap {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: 0 0 auto;
      }
      #${r} .cap-nn-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        line-height: 0;
      }
      #${r} .cap-nn-icon svg,
      #${r} .cap-nn-icon img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        display: block;
      }
      #${r} .cap-nn-tab-label {
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 11px;
        font-weight: 600;
        line-height: 1.1;
      }
      #${r} .cap-nn-tab-badge {
        position: absolute;
        top: -5px;
        inset-inline-end: -10px;
        min-width: 17px;
        height: 17px;
        padding: 0 5px;
        border-radius: 999px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: var(--cap-nn-badge-bg);
        color: var(--cap-nn-badge-text);
        font-size: 10px;
        font-weight: 700;
        line-height: 1;
        font-variant-numeric: tabular-nums;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
      }
      @media (prefers-reduced-motion: reduce) {
        #${a},
        #${r},
        #${r} .cap-nn-tabbar-track,
        #${r} .cap-nn-tab-item {
          transition: none;
        }
      }
    `,document.head.append(e)}ensureNavbarStyles(){if(typeof document>`u`||document.getElementById(`cap-native-navigation-navbar-style`))return;let e=document.createElement(`style`);e.id=n,e.textContent=`
      #${t} {
        --cap-nn-nav-tint: #0a84ff;
        --cap-nn-nav-fg: light-dark(#111827, #f8fafc);
        --cap-nn-nav-muted: light-dark(#64748b, #94a3b8);
        --cap-nn-nav-bg: light-dark(rgba(255, 255, 255, 0.86), rgba(16, 19, 26, 0.86));
        --cap-nn-nav-border: light-dark(rgba(17, 24, 39, 0.08), rgba(255, 255, 255, 0.1));
        --cap-nn-nav-blur: 18px;
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        z-index: 31;
        box-sizing: border-box;
        padding-top: env(safe-area-inset-top, 0px);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
        color: var(--cap-nn-nav-fg);
        background: var(--cap-nn-nav-bg);
        box-shadow: inset 0 -1px 0 var(--cap-nn-nav-border);
        -webkit-backdrop-filter: blur(var(--cap-nn-nav-blur));
        backdrop-filter: blur(var(--cap-nn-nav-blur));
        transition: transform 200ms cubic-bezier(0.23, 1, 0.32, 1), opacity 180ms cubic-bezier(0.23, 1, 0.32, 1);
      }
      #${t} * {
        box-sizing: border-box;
      }
      #${t}.is-collapsed {
        transform: translateY(-100%);
        opacity: 0;
        pointer-events: none;
      }
      #${t} .cap-nn-nav-bar {
        position: relative;
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
        align-items: center;
        gap: 8px;
        height: 44px;
        padding-left: max(12px, env(safe-area-inset-left, 0px));
        padding-right: max(12px, env(safe-area-inset-right, 0px));
      }
      #${t} .cap-nn-nav-leading,
      #${t} .cap-nn-nav-trailing {
        display: flex;
        align-items: center;
        gap: 4px;
        min-width: 0;
      }
      #${t} .cap-nn-nav-leading {
        justify-content: flex-start;
      }
      #${t} .cap-nn-nav-trailing {
        justify-content: flex-end;
      }
      #${t} .cap-nn-nav-center {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        min-width: 0;
        max-width: min(56vw, 320px);
        text-align: center;
      }
      #${t} .cap-nn-nav-title {
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 17px;
        font-weight: 600;
        line-height: 1.2;
      }
      #${t} .cap-nn-nav-subtitle {
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 11px;
        font-weight: 500;
        line-height: 1.15;
        color: var(--cap-nn-nav-muted);
      }
      #${t} .cap-nn-nav-btn {
        appearance: none;
        -webkit-appearance: none;
        border: 0;
        margin: 0;
        padding: 6px 8px;
        min-height: 36px;
        min-width: 36px;
        border-radius: 10px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        background: transparent;
        color: var(--cap-nn-nav-tint);
        font: inherit;
        font-size: 15px;
        font-weight: 500;
        line-height: 1;
        cursor: pointer;
        white-space: nowrap;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
        transition: background-color 140ms ease, opacity 140ms ease;
      }
      #${t} .cap-nn-nav-btn:hover:not(:disabled) {
        background: color-mix(in srgb, var(--cap-nn-nav-tint) 10%, transparent);
      }
      #${t} .cap-nn-nav-btn:focus-visible {
        outline: 2px solid var(--cap-nn-nav-tint);
        outline-offset: 1px;
      }
      #${t} .cap-nn-nav-btn:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }
      #${t} .cap-nn-nav-btn.is-prominent {
        background: var(--cap-nn-nav-tint);
        color: #ffffff;
        font-weight: 600;
        padding-inline: 12px;
        border-radius: 999px;
      }
      #${t} .cap-nn-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        line-height: 0;
        flex: 0 0 auto;
      }
      #${t} .cap-nn-icon svg,
      #${t} .cap-nn-icon img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        display: block;
      }
      #${t} .cap-nn-nav-large {
        display: flex;
        flex-direction: column;
        justify-content: center;
        height: 48px;
        padding: 2px max(16px, env(safe-area-inset-right, 0px)) 6px max(16px, env(safe-area-inset-left, 0px));
      }
      #${t} .cap-nn-nav-large.has-subtitle {
        height: 56px;
      }
      #${t} .cap-nn-nav-large-title {
        margin: 0;
        font-size: 28px;
        font-weight: 700;
        letter-spacing: -0.02em;
        line-height: 1.15;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      #${t} .cap-nn-nav-search-slot {
        display: flex;
        align-items: center;
        height: 52px;
        padding-left: max(16px, env(safe-area-inset-left, 0px));
        padding-right: max(16px, env(safe-area-inset-right, 0px));
      }
      #${t} .cap-nn-nav-search-slot #${o} {
        position: static;
        width: 100%;
        height: 100%;
        top: auto;
        left: auto;
        right: auto;
      }
      #${t} .cap-nn-nav-segments {
        display: flex;
        flex-direction: column;
      }
      #${t} .cap-nn-segment-row {
        display: flex;
        align-items: center;
        height: 44px;
        padding: 4px max(16px, env(safe-area-inset-right, 0px)) 6px max(16px, env(safe-area-inset-left, 0px));
      }
      #${t} .cap-nn-segment-control {
        display: grid;
        grid-auto-flow: column;
        grid-auto-columns: minmax(0, 1fr);
        width: 100%;
        padding: 2px;
        border-radius: 10px;
        background: light-dark(rgba(120, 120, 128, 0.14), rgba(120, 120, 128, 0.28));
      }
      #${t} .cap-nn-segment-scroll {
        display: flex;
        align-items: center;
        gap: 6px;
        width: 100%;
        overflow-x: auto;
        scrollbar-width: none;
        -webkit-overflow-scrolling: touch;
      }
      #${t} .cap-nn-segment-scroll::-webkit-scrollbar {
        display: none;
      }
      #${t} .cap-nn-segment-item {
        appearance: none;
        -webkit-appearance: none;
        border: 0;
        margin: 0;
        min-width: 0;
        height: 30px;
        padding: 0 12px;
        border-radius: 8px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        background: transparent;
        color: var(--cap-nn-nav-fg);
        font: inherit;
        font-size: 13px;
        font-weight: 500;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        cursor: pointer;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
      }
      #${t} .cap-nn-segment-scroll .cap-nn-segment-item {
        flex: 0 0 auto;
        border-radius: 999px;
        background: light-dark(rgba(120, 120, 128, 0.12), rgba(120, 120, 128, 0.24));
      }
      #${t} .cap-nn-segment-item.is-selected {
        background: light-dark(#ffffff, rgba(255, 255, 255, 0.16));
        color: var(--cap-nn-nav-tint);
        font-weight: 600;
        box-shadow: 0 1px 3px rgba(15, 23, 42, 0.12);
      }
      #${t} .cap-nn-segment-scroll .cap-nn-segment-item.is-selected {
        background: var(--cap-nn-nav-tint);
        color: #ffffff;
        box-shadow: none;
      }
      #${t} .cap-nn-segment-item:focus-visible {
        outline: 2px solid var(--cap-nn-nav-tint);
        outline-offset: 1px;
      }
      #${t} .cap-nn-segment-item:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }
      @media (prefers-reduced-motion: reduce) {
        #${t} {
          transition: none;
        }
      }
    `,document.head.append(e)}clearTabbarHideTimer(){this.tabbarHideTimer!==null&&(clearTimeout(this.tabbarHideTimer),this.tabbarHideTimer=null)}removeEdgeBlur(){var e;typeof document<`u`&&((e=document.getElementById(`cap-native-navigation-edge-blur`))==null||e.remove())}syncTabbar(e){if(typeof document>`u`)return;let{visible:t,tabbar:n,colors:i,glass:o,platformStyle:s,minimized:c,barHeight:l,bottomGap:u,totalHeight:d,onSelect:f}=e,p=T(n.tabs,n.selectedId),m=t&&p.length>0,h=document.getElementById(r);if(!m){if(this.removeEdgeBlur(),!h)return;this.clearTabbarHideTimer(),n.animated?(h.classList.add(`is-hiding`),this.setInert(h,!0),this.tabbarHideTimer=setTimeout(()=>{var e;this.tabbarHideTimer=null,(e=document.getElementById(`cap-native-navigation-tabbar`))==null||e.remove()},180)):h.remove();return}this.clearTabbarHideTimer(),this.ensureTabbarStyles();let g=n.style??{},_=g.shape===`curve`,b=!_&&g.placement===`sidebar`,x=b?`shape-sidebar`:_?`shape-curve`:`shape-floating`,S=g.alignment??`center`,w=h;w||(w=document.createElement(`nav`),w.id=r,w.setAttribute(`role`,`tablist`),w.setAttribute(`aria-label`,`Tab bar`),document.body.append(w));let O=document.activeElement,k=O&&w.contains(O)?O.dataset?.tabId??null:null,A=b?w.querySelector(`.cap-nn-tabbar-capsule`)?.scrollTop??0:0;this.setInert(w,!1),w.className=x,w.classList.toggle(`is-compact`,!b&&!_&&l<56),w.classList.toggle(`is-minimized`,!b&&!_&&c),w.classList.toggle(`no-indicator`,n.disableIndicator===!0),!b&&!_&&w.classList.add(`align-${S}`),n.layoutDirection===`rtl`||n.layoutDirection===`ltr`?w.setAttribute(`dir`,n.layoutDirection):w.removeAttribute(`dir`),w.setAttribute(`aria-orientation`,b?`vertical`:`horizontal`);let j=v(i.tint),M=v(i.inactiveTint),N=v(i.background),P=v(n.indicatorColor??i.indicator),F=v(n.badgeBackgroundColor??i.badgeBackground),I=v(n.badgeTextColor??i.badgeText),L=(o.effect??(_?`none`:`liquidGlass`))===`liquidGlass`,R=o.surfaceAlpha??(L?.86:1),z=L?o.blurRadius??18:0,B=N?L?y(N,R):N:void 0;this.setCssVar(w,`--cap-nn-tint`,j),this.setCssVar(w,`--cap-nn-inactive`,M),this.setCssVar(w,`--cap-nn-bg`,B),this.setCssVar(w,`--cap-nn-indicator`,P),this.setCssVar(w,`--cap-nn-badge-bg`,F),this.setCssVar(w,`--cap-nn-badge-text`,I),w.style.setProperty(`--cap-nn-blur`,`${z}px`),w.style.setProperty(`--cap-nn-bar-height`,`${l}px`),w.style.setProperty(`--cap-nn-bottom-gap`,`${u}px`);let V=_?0:Math.round(l/2),H=g.cornerRadius===void 0?V:g.cornerRadius;w.style.setProperty(`--cap-nn-radius`,`${H}px`);let U=g.horizontalMargin===void 0?_?0:24:g.horizontalMargin;w.style.setProperty(`--cap-nn-margin`,`${U}px`);let W=g.maxWidth!==void 0&&g.maxWidth>0?g.maxWidth:_?0:430;w.style.setProperty(`--cap-nn-max-width`,W>0?`${W}px`:`100%`),w.style.setProperty(`--cap-nn-curve-width`,W>0?`min(100%, ${W}px)`:`100%`);let G=g.centerButtonDiameter??56,ee=g.centerButtonLift??Math.round(G/2);w.style.setProperty(`--cap-nn-center-diameter`,`${G}px`),w.style.setProperty(`--cap-nn-center-lift`,`${ee}px`),this.setCssVar(w,`--cap-nn-center-bg`,v(g.centerButtonColor)??j),this.setCssVar(w,`--cap-nn-center-fg`,v(g.centerButtonIconColor));let K=null;if(!b&&!_)for(let e=p.length-1;e>=0;--e){let t=p[e].tab.role;if(t===`search`||t===`prominent`){K=p[e];break}}let q=K?p.filter(e=>e!==K):p,J=null,Y=-1;if(_&&q.length>0&&(g.centerItemId&&(Y=q.findIndex(e=>e.tab.id===g.centerItemId)),Y<0&&(Y=Math.floor(q.length/2)),J=q[Y]??null),w.style.setProperty(`--cap-nn-tab-count`,String(Math.max(1,q.length))),_&&Y>=0&&q.length>0){let e=this.isRtlElement(w)?(q.length-.5-Y)/q.length:(Y+.5)/q.length;w.style.setProperty(`--cap-nn-center-x`,`calc(max(10px, env(safe-area-inset-left, 0px)) + (100% - max(10px, env(safe-area-inset-left, 0px)) - max(10px, env(safe-area-inset-right, 0px))) * ${e})`)}let te=l<56?20:22,X=[],ne=(e,t)=>{let{tab:r}=e,i=r.id===n.selectedId,a=r.enabled!==!1,o=document.createElement(`button`);o.type=`button`,o.className=`cap-nn-tab-item`,i&&o.classList.add(`is-selected`),t.isCenter&&o.classList.add(`is-center`),t.isDetached&&o.classList.add(`is-detached`),o.dataset.tabId=r.id,o.setAttribute(`role`,`tab`),o.setAttribute(`aria-selected`,i?`true`:`false`),o.tabIndex=i&&a?0:-1;let l=E(r.badge),u=r.title||r.id;o.setAttribute(`aria-label`,l?`${u}, ${l}`:u),a||(o.disabled=!0,o.setAttribute(`aria-disabled`,`true`));let d=i&&r.selectedIcon?r.selectedIcon:r.icon,p=t.isCenter?Math.min(30,Math.round(G*.52)):te,m=n.icons===!1?null:C(d,s,p);if(m||l){let e=document.createElement(`span`);if(e.className=`cap-nn-icon-wrap`,m&&e.append(m),l){let t=document.createElement(`span`);t.className=`cap-nn-tab-badge`,t.textContent=l,t.setAttribute(`aria-hidden`,`true`),e.append(t)}o.append(e)}if((!t.isCenter||!m)&&(!t.isDetached||!m)&&D(n,i,!b&&!_&&c,!!m)&&(r.title||!m)){let e=document.createElement(`span`);e.className=`cap-nn-tab-label`,e.textContent=r.title||r.id,o.append(e)}return o.addEventListener(`click`,()=>{a&&f(e)}),X.push(o),o},Z=document.createElement(`div`);if(Z.className=`cap-nn-tabbar-track`,_&&J){let e=document.createElement(`div`);e.className=`cap-nn-curve-cradle`,e.setAttribute(`aria-hidden`,`true`),Z.append(e)}let Q=document.createElement(`div`);Q.className=`cap-nn-tabbar-capsule`;for(let e of q)Q.append(ne(e,{isCenter:e===J,isDetached:!1}));Z.append(Q),K&&Z.append(ne(K,{isCenter:!1,isDetached:!0}));let $=X.filter(e=>!e.disabled);if($.length>0&&!$.some(e=>e.tabIndex===0)&&($[0].tabIndex=0),Z.addEventListener(`keydown`,e=>{let t=!b&&this.isRtlElement(w),n=b?`ArrowUp`:t?`ArrowRight`:`ArrowLeft`,r=b?`ArrowDown`:t?`ArrowLeft`:`ArrowRight`;if(e.key!==n&&e.key!==r&&e.key!==`Home`&&e.key!==`End`)return;let i=X.filter(e=>!e.disabled);if(i.length===0)return;let a=i.indexOf(document.activeElement),o=0;o=e.key===`Home`?0:e.key===`End`?i.length-1:e.key===r?a<0?0:(a+1)%i.length:a<=0?i.length-1:a-1,e.preventDefault(),i.forEach((e,t)=>{e.tabIndex=t===o?0:-1}),i[o].focus()}),w.replaceChildren(Z),b&&A>0&&(Q.scrollTop=A),k){let e=$.find(e=>e.dataset.tabId===k)??$.find(e=>e.tabIndex===0)??null;e&&($.forEach(t=>{t.tabIndex=t===e?0:-1}),e.focus({preventScroll:!0}))}if(n.edgeBlur&&!b){let e=document.getElementById(a);e||(e=document.createElement(`div`),e.id=a,e.setAttribute(`aria-hidden`,`true`),document.body.append(e)),e.style.height=`calc(env(safe-area-inset-bottom, 0px) + ${d+24}px)`}else this.removeEdgeBlur()}syncNavbar(e){if(typeof document>`u`)return;let{visible:n,collapsed:r,navbar:i,colors:a,glass:o,platformStyle:s,sidebarEdges:c,searchElement:l,onBack:u,onItemTap:d,onSegmentSelect:f}=e,p=document.getElementById(t);if(!n){p?.remove();return}this.ensureNavbarStyles();let m=p;m||(m=document.createElement(`header`),m.id=t,m.setAttribute(`role`,`banner`),document.body.append(m)),m.classList.toggle(`is-collapsed`,r),this.setInert(m,r),m.style.left=c.left>0?`max(${c.left}px, calc(env(safe-area-inset-left, 0px) + ${Math.max(0,c.left-12)}px))`:`0px`,m.style.right=c.right>0?`max(${c.right}px, calc(env(safe-area-inset-right, 0px) + ${Math.max(0,c.right-12)}px))`:`0px`;let h=v(a.tint),g=v(a.foreground),_=v(a.background),b=i.transparent===!0,x=o.effect===`liquidGlass`||b,S=o.surfaceAlpha??(b?.78:x?.86:1),T=x?o.blurRadius??18:0,E=_?x?y(_,S):_:void 0;this.setCssVar(m,`--cap-nn-nav-tint`,h),this.setCssVar(m,`--cap-nn-nav-fg`,g),this.setCssVar(m,`--cap-nn-nav-bg`,E),m.style.setProperty(`--cap-nn-nav-blur`,`${T}px`);let D=m.querySelector(`.cap-nn-nav-top-region`),O=m.querySelector(`.cap-nn-nav-search-slot`),k=m.querySelector(`.cap-nn-nav-segments-region`);D||(D=document.createElement(`div`),D.className=`cap-nn-nav-top-region`,m.append(D)),k||(k=document.createElement(`div`),k.className=`cap-nn-nav-segments-region`,m.append(k));let A=[],j=document.activeElement,M=null;j&&D.contains(j)&&(j.classList.contains(`cap-nn-nav-back`)?M={kind:`back`}:j.dataset?.navItemId&&(M={kind:`item`,id:j.dataset.navItemId,placement:j.dataset.navItemPlacement??``}));let N=document.createElement(`div`);N.className=`cap-nn-nav-bar`;let P=document.createElement(`div`);P.className=`cap-nn-nav-leading`;let F=null,I=[];if(i.backButton?.visible){let e=document.createElement(`button`);e.type=`button`,e.className=`cap-nn-nav-btn cap-nn-nav-back`;let t=i.backButton.role??`back`,n=i.backButton.title,r=i.backButton.display===`title`||i.backButton.display!==`icon`&&t!==`close`&&n!==``,a=n??`Back`;e.setAttribute(`aria-label`,a||(t===`close`?`Close`:`Back`));let o=w(t);if(o){let t=document.createElement(`span`);t.className=`cap-nn-icon`,t.style.width=`20px`,t.style.height=`20px`,t.append(o),e.append(t)}if(r&&a){let t=document.createElement(`span`);t.textContent=a,e.append(t)}e.addEventListener(`click`,u),F=e,P.append(e)}let L=(e,t)=>{let n=document.createElement(`button`);n.type=`button`,n.className=`cap-nn-nav-btn`,e.dock===`prominent`&&n.classList.add(`is-prominent`),n.dataset.navItemId=e.id,n.dataset.navItemPlacement=t;let r=e.accessibilityLabel||e.title||e.id;n.setAttribute(`aria-label`,r);let i=e.enabled!==!1;i||(n.disabled=!0,n.setAttribute(`aria-disabled`,`true`));let a=C(e.icon,s,20);if(a&&n.append(a),e.title&&(!a||e.dock===`prominent`)){let t=document.createElement(`span`);t.textContent=e.title,n.append(t)}else if(!a){let t=document.createElement(`span`);t.textContent=e.id,n.append(t)}return n.addEventListener(`click`,()=>{i&&d(e,t)}),I.push(n),n};for(let e of i.leftItems??[])P.append(L(e,`left`));let R=document.createElement(`div`);R.className=`cap-nn-nav-center`;let z=i.large===!0&&!!i.title;if(!z&&i.title){let e=document.createElement(`div`);e.className=`cap-nn-nav-title`,e.textContent=i.title,R.append(e)}if(!z&&i.subtitle){let e=document.createElement(`div`);e.className=`cap-nn-nav-subtitle`,e.textContent=i.subtitle,R.append(e)}let B=document.createElement(`div`);B.className=`cap-nn-nav-trailing`;for(let e of i.rightItems??[])B.append(L(e,`right`));if(N.append(P,R,B),A.push(N),z&&i.title){let e=document.createElement(`div`);e.className=i.subtitle?`cap-nn-nav-large has-subtitle`:`cap-nn-nav-large`;let t=document.createElement(`div`);if(t.className=`cap-nn-nav-large-title`,t.textContent=i.title,e.append(t),i.subtitle){let t=document.createElement(`div`);t.className=`cap-nn-nav-subtitle`,t.textContent=i.subtitle,e.append(t)}A.push(e)}if(D.replaceChildren(...A),M&&!r){if(M.kind===`back`)F?.focus({preventScroll:!0});else{let{id:e,placement:t}=M;I.find(n=>!n.disabled&&n.dataset.navItemId===e&&n.dataset.navItemPlacement===t)?.focus({preventScroll:!0})}}if(l){let e=document.activeElement&&l.contains(document.activeElement)?document.activeElement:null,t=e?.selectionStart??null,n=e?.selectionEnd??null;if(O||(O=document.createElement(`div`),O.className=`cap-nn-nav-search-slot`,typeof m.insertBefore==`function`?m.insertBefore(O,k):m.append(O)),l.parentElement!==O&&O.replaceChildren(l),e&&document.activeElement!==e&&!r&&(e.focus({preventScroll:!0}),t!==null&&n!==null))try{e.setSelectionRange(t,n)}catch{}}else O&&O.remove();let V=document.activeElement,H=V&&k.contains(V)?V.dataset?.segmentGroupId??null:null,U=V&&k.contains(V)?V.dataset?.segmentId??null:null,W=new Map;k.querySelectorAll(`.cap-nn-segment-scroll`).forEach(e=>{let t=e,n=t.dataset?.segmentGroupId;n&&W.set(n,t.scrollLeft)});let G=(i.segments??[]).filter(e=>e.items&&e.items.length>0);if(G.length>0){let e=document.createElement(`div`);e.className=`cap-nn-nav-segments`;let t=[],n=[];for(let r of G){let i=document.createElement(`div`);i.className=`cap-nn-segment-row`;let a=r.style===`segmented`||r.style===`scroll`?r.style:r.items.length<=4?`segmented`:`scroll`,o=document.createElement(`div`);o.className=a===`scroll`?`cap-nn-segment-scroll`:`cap-nn-segment-control`,o.setAttribute(`role`,`tablist`),o.dataset.segmentGroupId=r.id,a===`scroll`&&n.push({groupId:r.id,el:o}),r.items.forEach((e,n)=>{let i=r.selectedId===e.id,a=e.enabled!==!1,c=document.createElement(`button`);c.type=`button`,c.className=`cap-nn-segment-item`,i&&c.classList.add(`is-selected`),c.dataset.segmentGroupId=r.id,c.dataset.segmentId=e.id,c.setAttribute(`role`,`tab`),c.setAttribute(`aria-selected`,i?`true`:`false`);let l=e.accessibilityLabel||e.title||e.id;c.setAttribute(`aria-label`,l),a||(c.disabled=!0,c.setAttribute(`aria-disabled`,`true`));let u=C(e.icon,s,15);if(u&&c.append(u),e.title||!u){let t=document.createElement(`span`);t.textContent=e.title||e.id,c.append(t)}c.addEventListener(`click`,()=>{a&&f(r,e.id,n)}),t.push(c),o.append(c)}),i.append(o),e.append(i)}k.replaceChildren(e);for(let{groupId:e,el:t}of n){let n=W.get(e);n!==void 0&&(t.scrollLeft=n)}H&&U&&!r&&t.find(e=>!e.disabled&&e.dataset.segmentGroupId===H&&e.dataset.segmentId===U)?.focus({preventScroll:!0})}else k.replaceChildren()}isRtlElement(e){let t=(e?.getAttribute(`dir`))?.toLowerCase();return t===`rtl`?!0:t===`ltr`?!1:typeof window<`u`&&typeof window.getComputedStyle==`function`&&e?window.getComputedStyle(e).direction===`rtl`:typeof document<`u`&&document.documentElement.getAttribute(`dir`)?.toLowerCase()===`rtl`}setInert(e,t){e.inert=t,t?(e.setAttribute(`inert`,``),e.setAttribute(`aria-hidden`,`true`)):(e.removeAttribute(`inert`),e.removeAttribute(`aria-hidden`))}setCssVar(e,t,n){n?e.style.setProperty(t,n):e.style.removeProperty(t)}},k=44,A=52,j=44,M=49,N=350,P=class extends e{constructor(){super(...arguments),this.config={contentInsetMode:`css`,enabled:!0,platformStyle:`auto`,webChrome:!1},this.navbar={hidden:!0},this.tabbar={hidden:!0},this.activeTransition=null,this.navbarScrollCollapsed=!1,this.tabbarMinimized=!1,this.scrollSamples=new Map,this.scrollListeners=[],this.viewportListeners=[],this.lastMeasuredSafeArea=null,this.searchApplying=!1,this.lastSuppliedSearchText=null,this.chrome=new O}async configure(e={}){return this.config=Object.assign(Object.assign(Object.assign({},this.config),e),{colors:Object.assign(Object.assign({},this.config.colors),e.colors),glass:Object.assign(Object.assign({},this.config.glass),e.glass)}),this.configureScrollListeners(),this.configureViewportListeners(),this.applyInsets()}async setNavbar(e){e.resetScrollCollapsed&&(this.navbarScrollCollapsed=!1);let t=e.colors===void 0?`colors`in e?void 0:this.navbar.colors:Object.assign({},e.colors),n=e.glass===void 0?`glass`in e?void 0:this.navbar.glass:Object.assign({},e.glass);return this.navbar=Object.assign(Object.assign(Object.assign({},this.navbar),e),{hidden:e.hidden??!1,colors:t,glass:n}),this.configureScrollListeners(),this.configureViewportListeners(),this.applyInsets()}async reportNavbarScroll(e){this.applyScrollSample(e.offsetY,e.deltaY),await this.applyInsets()}async setPullToRefresh(e){}async endPullToRefresh(){}async setTabbar(e){let t=e.colors===void 0?`colors`in e?void 0:this.tabbar.colors:Object.assign({},e.colors),n=e.style===void 0?`style`in e?void 0:this.tabbar.style:Object.assign({},e.style),r=e.glass===void 0?`glass`in e?void 0:this.tabbar.glass:Object.assign({},e.glass);return this.tabbar=Object.assign(Object.assign(Object.assign({},this.tabbar),e),{hidden:e.hidden??!1,tabs:e.tabs??[],colors:t,style:n,glass:r}),this.canMinimizeTabbar()||(this.tabbarMinimized=!1),this.configureScrollListeners(),this.configureViewportListeners(),this.applyInsets()}async beginTransition(e={}){let t=this.createTransition(e.id,e.direction,e.duration);return this.activeTransition=t,this.notifyListeners(`transitionStart`,t),this.dispatchWindowEvent(`transitionStart`,t),t}async finishTransition(e={}){let t=this.activeTransition&&(!e.id||e.id===this.activeTransition.id)?Object.assign(Object.assign({},this.activeTransition),{direction:e.direction??this.activeTransition.direction,duration:e.duration??this.activeTransition.duration}):this.createTransition(e.id,e.direction,e.duration);return this.activeTransition=null,this.notifyListeners(`transitionEnd`,t),this.dispatchWindowEvent(`transitionEnd`,t),t}async getPluginVersion(){return{version:`web`}}isWebNavbarEnabled(){let e=this.config.webChrome;return e?e===!0||e.navbar!==!1:!1}isWebTabbarEnabled(){let e=this.config.webChrome;return e?e===!0||e.tabbar!==!1:!1}canMinimizeTabbar(){return this.config.enabled!==!1&&this.isWebTabbarEnabled()&&this.tabbar.hidden!==!0&&this.tabbar.minimizeBehavior===`onScrollDown`&&this.tabbar.style?.shape!==`curve`&&this.tabbar.style?.placement!==`sidebar`&&this.tabbar.icons!==!1}createTransition(e,t,n){return e===void 0&&(e=`transition-${Date.now()}`),t===void 0&&(t=`forward`),n===void 0&&(n=this.config.animationDuration??N),{id:e,direction:t,duration:n}}largeTitleHeight(){return!this.isWebNavbarEnabled()||!this.navbar.large||!this.navbar.title?0:this.navbar.subtitle?56:48}segmentRowsHeight(){return this.isWebNavbarEnabled()?(this.navbar.segments??[]).filter(e=>e.items&&e.items.length>0).length*j:0}navbarContentHeight(){return k+this.largeTitleHeight()+this.searchRowHeight()+this.segmentRowsHeight()}searchRowHeight(){let e=this.navbar.search;return!e||e.hidden?0:A}tabbarMetrics(){let e=this.tabbar.style;if(!e&&!this.isWebTabbarEnabled())return{barHeight:M,bottomGap:0,centerButtonLift:0,totalHeight:M};let t=e?.shape===`curve`?76:e?.shape===`floating`?64:M,n=e?.height??t,r=e?.bottomGap??(e?.shape===`curve`?0:10),i=e?.shape===`curve`?e.centerButtonLift??(e.centerButtonDiameter??56)/2:0;return{barHeight:n,bottomGap:r,centerButtonLift:i,totalHeight:Math.ceil(n+r+i)}}tabbarEdges(){let e=this.tabbar.style?.placement,t=this.tabbar.style?.shape;if(e===`sidebar`&&t!==`curve`){let e=this.tabbar.layoutDirection===`rtl`;return{left:e?96:0,right:e?0:96,bottom:0,cross:96}}return{left:0,right:0,bottom:this.tabbarMetrics().totalHeight,cross:0}}ensureSearchStyles(){if(document.getElementById(`cap-native-navigation-search-style`))return;let e=document.createElement(`style`);e.id=s,e.textContent=`
      #${o} {
        position: fixed;
        z-index: 30;
        display: flex;
        align-items: center;
        box-sizing: border-box;
        margin: 0;
        padding: 0;
        pointer-events: auto;
      }
      #${o} input {
        width: 100%;
        height: 36px;
        border: 0;
        border-radius: 10px;
        padding: 0 12px;
        font: inherit;
        font-size: 17px;
        color: #111827;
        background: rgba(120, 120, 128, 0.16);
        color: light-dark(#111827, #f8fafc);
        background: light-dark(rgba(120, 120, 128, 0.16), rgba(120, 120, 128, 0.32));
        -webkit-appearance: none;
        appearance: none;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
        transition: background-color 160ms cubic-bezier(0.23, 1, 0.32, 1);
      }
      #${o} input::placeholder {
        color: rgba(60, 60, 67, 0.6);
        color: light-dark(rgba(60, 60, 67, 0.6), rgba(235, 235, 245, 0.6));
        opacity: 1;
      }
      #${o} input:focus {
        background: rgba(120, 120, 128, 0.24);
        background: light-dark(rgba(120, 120, 128, 0.24), rgba(120, 120, 128, 0.4));
      }
      #${o} input:focus-visible {
        outline: 2px solid #0a84ff;
        outline-offset: 1px;
      }
      #${o} input:disabled {
        opacity: 0.5;
      }
      @media (prefers-reduced-motion: reduce) {
        #${o} input {
          transition: none;
        }
      }
    `,document.head.append(e)}prepareSearchElement(e){if(typeof document>`u`)return null;let t=document.getElementById(o);if(!e)return t?.remove(),this.lastSuppliedSearchText=null,null;this.ensureSearchStyles();let n=t;if(!n){n=document.createElement(`form`),n.id=o,n.setAttribute(`role`,`search`);let e=document.createElement(`input`);e.type=`search`,e.enterKeyHint=`search`,e.autocomplete=`off`,e.setAttribute(`aria-label`,`Search`),e.addEventListener(`input`,()=>{this.searchApplying||this.emitSearch(e.value,`input`)}),e.addEventListener(`search`,()=>{e.value===``&&this.emitSearch(``,`cancel`)}),n.addEventListener(`submit`,e=>{e.preventDefault();let t=n?.querySelector(`input`);this.emitSearch(t?.value??``,`submit`)}),n.addEventListener(`click`,e=>{var t;e.target===n&&((t=n?.querySelector(`input`))==null||t.focus())}),n.append(e)}let r=n.querySelector(`input`);if(r){let e=this.navbar.search;r.placeholder=e?.placeholder||`Search`,r.disabled=e?.enabled===!1;let t=e?.text??``,n=document.activeElement===r,i=t!==this.lastSuppliedSearchText;this.lastSuppliedSearchText=t,r.value!==t&&(!n||i)&&(this.searchApplying=!0,r.value=t,this.searchApplying=!1)}return n}syncStandaloneSearchChrome(e,t){if(typeof document>`u`)return;let n=e>0&&this.searchRowHeight()>0,r=this.prepareSearchElement(n);if(!r)return;r.parentElement!==document.body&&document.body.append(r);let i=this.searchRowHeight();r.style.top=`calc(env(safe-area-inset-top, 0px) + ${Math.max(0,e-i)}px)`,r.style.height=`${i}px`,r.style.left=`calc(env(safe-area-inset-left, 0px) + ${16+t.left}px)`,r.style.right=`calc(env(safe-area-inset-right, 0px) + ${16+t.right}px)`}emitSearch(e,t){let n={text:e,reason:t};this.notifyListeners(`navbarSearch`,n),this.dispatchWindowEvent(`navbarSearch`,n)}handleTabSelect(e){this.tabbar=Object.assign(Object.assign({},this.tabbar),{selectedId:e.tab.id}),this.tabbarMinimized=!1,this.syncWebChrome(this.currentTabbarEdges(),this.currentNavbarChromeHeight());let t={id:e.tab.id,index:e.sourceIndex,title:e.tab.title};this.notifyListeners(`tabSelect`,t),this.dispatchWindowEvent(`tabSelect`,t)}handleNavbarBack(){let e={source:`navbar`};this.notifyListeners(`navbarBack`,e),this.dispatchWindowEvent(`navbarBack`,e)}handleNavbarItemTap(e,t){let n={id:e.id,title:e.title,placement:t};this.notifyListeners(`navbarItemTap`,n),this.dispatchWindowEvent(`navbarItemTap`,n)}handleNavbarSegmentSelect(e,t,n){this.navbar.segments&&(this.navbar=Object.assign(Object.assign({},this.navbar),{segments:this.navbar.segments.map(n=>n.id===e.id?Object.assign(Object.assign({},n),{selectedId:t}):n)}),this.syncWebChrome(this.currentTabbarEdges(),this.currentNavbarChromeHeight()));let r={groupId:e.id,id:t,index:n};this.notifyListeners(`navbarSegmentSelect`,r),this.dispatchWindowEvent(`navbarSegmentSelect`,r)}configureViewportListeners(){if(typeof window>`u`)return;for(let e of this.viewportListeners)e.target.removeEventListener(e.event,e.listener);if(this.viewportListeners=[],!(this.config.enabled!==!1&&(this.isWebNavbarEnabled()&&this.navbar.hidden!==!0||this.isWebTabbarEnabled()&&this.tabbar.hidden!==!0))){this.lastMeasuredSafeArea=null;return}let e=()=>{let e=this.readSafeAreaInsets(),t=this.lastMeasuredSafeArea;t&&t.top===e.top&&t.right===e.right&&t.bottom===e.bottom&&t.left===e.left||this.applyInsets()},t=(t,n)=>{t&&typeof t.addEventListener==`function`&&(t.addEventListener(n,e,{passive:!0}),this.viewportListeners.push({target:t,event:n,listener:e}))};t(window,`resize`),t(window,`orientationchange`),t(window.visualViewport,`resize`)}configureScrollListeners(){if(typeof window>`u`)return;for(let e of this.scrollListeners)e.target.removeEventListener(`scroll`,e.listener);this.scrollListeners=[],this.scrollSamples.clear();let e=this.config.enabled!==!1&&this.navbar.hidden!==!0&&(this.navbar.scrollBehavior??`none`)!==`none`,t=this.canMinimizeTabbar();if(e||(this.navbarScrollCollapsed=!1),t||(this.tabbarMinimized=!1),!e&&!t)return;let n=(e,t,n)=>{let r=()=>{let t=n(),r=t-(this.scrollSamples.get(e)??t);this.scrollSamples.set(e,t),this.applyScrollSample(t,r)&&this.applyInsets()};t.addEventListener(`scroll`,r,{passive:!0}),this.scrollListeners.push({target:t,listener:r})},r=e=>{if(e===window){let e=window.scrollY,t=Math.max(0,document.documentElement.scrollHeight-window.innerHeight);return Math.min(Math.max(0,e),t)}let t=e,n=t.scrollTop,r=Math.max(0,t.scrollHeight-t.clientHeight);return Math.min(Math.max(0,n),r)};n(`window`,window,()=>r(window));let i=document.getElementById(`app`);i&&n(`app`,i,()=>r(i)),document.querySelectorAll(`[data-cap-native-navigation-scroll]`).forEach((e,t)=>{e instanceof HTMLElement&&n(`scroll-root-${t}`,e,()=>r(e))})}applyScrollSample(e,t){let n=this.navbar.scrollThreshold??8,r=e<=n,i=!1,a=this.navbar.scrollBehavior??`none`;if(this.config.enabled!==!1&&this.navbar.hidden!==!0&&a!==`none`){let e=this.navbarScrollCollapsed;r&&e?e=!1:t>n?(a===`hideOnScrollDown`||a===`both`)&&(e=!0):t<-n&&(a===`revealOnScrollUp`||a===`both`)&&(e=!1),e!==this.navbarScrollCollapsed&&(this.navbarScrollCollapsed=e,i=!0)}if(this.canMinimizeTabbar()){let e=this.tabbarMinimized;r&&e?e=!1:t>n?e=!0:t<-n&&(e=!1),e!==this.tabbarMinimized&&(this.tabbarMinimized=e,i=!0)}return i}mergedColors(e){return Object.assign(Object.assign({},this.config.colors),e)}mergedGlass(e){return Object.assign(Object.assign({},this.config.glass),e)}currentTabbarEdges(){let e=!this.isWebTabbarEnabled()||T(this.tabbar.tabs,this.tabbar.selectedId).length>0;return this.config.enabled!==!1&&this.tabbar.hidden!==!0&&e?this.tabbarEdges():{left:0,right:0,bottom:0,cross:0}}currentNavbarChromeHeight(){return this.config.enabled!==!1&&this.navbar.hidden!==!0&&!this.navbarScrollCollapsed?this.navbarContentHeight():0}syncWebChrome(e,t){let n=this.config.enabled!==!1,r=n&&this.navbar.hidden!==!0,i=n&&this.tabbar.hidden!==!0,a=this.config.platformStyle??`auto`,o=this.tabbarMetrics();if(this.isWebNavbarEnabled()){let t=r&&this.searchRowHeight()>0?this.prepareSearchElement(!0):this.prepareSearchElement(!1);this.chrome.syncNavbar({visible:r,collapsed:this.navbarScrollCollapsed,navbar:this.navbar,colors:this.mergedColors(this.navbar.colors),glass:this.mergedGlass(this.navbar.glass),platformStyle:a,sidebarEdges:{left:e.left,right:e.right},searchElement:t,onBack:()=>this.handleNavbarBack(),onItemTap:(e,t)=>this.handleNavbarItemTap(e,t),onSegmentSelect:(e,t,n)=>this.handleNavbarSegmentSelect(e,t,n)})}else this.chrome.syncNavbar({visible:!1,collapsed:!1,navbar:this.navbar,colors:{},glass:{},platformStyle:a,sidebarEdges:{left:0,right:0},searchElement:null,onBack:()=>void 0,onItemTap:()=>void 0,onSegmentSelect:()=>void 0}),this.syncStandaloneSearchChrome(t,{left:e.left,right:e.right});this.chrome.syncTabbar({visible:i&&this.isWebTabbarEnabled(),tabbar:this.tabbar,colors:this.mergedColors(this.tabbar.colors),glass:this.mergedGlass(this.tabbar.glass),platformStyle:a,minimized:this.tabbarMinimized,barHeight:o.barHeight,bottomGap:o.bottomGap,totalHeight:o.totalHeight,onSelect:e=>this.handleTabSelect(e)})}readSafeAreaInsets(){if(typeof document>`u`||typeof window>`u`||typeof window.getComputedStyle!=`function`||!document.body)return{top:0,right:0,bottom:0,left:0};let e=document.createElement(`div`);e.style.position=`fixed`,e.style.visibility=`hidden`,e.style.pointerEvents=`none`,e.style.paddingTop=`env(safe-area-inset-top, 0px)`,e.style.paddingRight=`env(safe-area-inset-right, 0px)`,e.style.paddingBottom=`env(safe-area-inset-bottom, 0px)`,e.style.paddingLeft=`env(safe-area-inset-left, 0px)`,document.body.append(e);let t=window.getComputedStyle(e),n=e=>{let t=Number.parseFloat(e);return Number.isFinite(t)&&t>0?Math.ceil(t):0},r={top:n(t.paddingTop),right:n(t.paddingRight),bottom:n(t.paddingBottom),left:n(t.paddingLeft)};return e.remove(),r}applyInsets(){let e=this.currentNavbarChromeHeight(),t=this.currentTabbarEdges(),n=this.isWebNavbarEnabled(),r=this.isWebTabbarEnabled(),i=n||r?this.readSafeAreaInsets():{top:0,right:0,bottom:0,left:0};(n||r)&&(this.lastMeasuredSafeArea=i);let a=e>0&&n?e+i.top:e,o=t.bottom>0&&r?t.bottom+i.bottom:t.bottom,s=t.left>0&&r?Math.max(t.left,i.left+Math.max(0,t.left-12)):t.left,c=t.right>0&&r?Math.max(t.right,i.right+Math.max(0,t.right-12)):t.right,l=s||c||o,u={top:a,right:c,bottom:o,left:s,navbarHeight:a,tabbarHeight:l,systemTabbarHeight:l,verticalBarEdge:null,reservedRegions:[],hinge:null};if(this.config.contentInsetMode!==`none`&&typeof document<`u`){let i=document.documentElement,a=e>0&&n?`calc(env(safe-area-inset-top, 0px) + ${e}px)`:`${e}px`,o=t.bottom>0&&r?`calc(env(safe-area-inset-bottom, 0px) + ${t.bottom}px)`:`${t.bottom}px`,s=t.right>0&&r?`max(${t.right}px, calc(env(safe-area-inset-right, 0px) + ${Math.max(0,t.right-12)}px))`:`${t.right}px`,c=t.left>0&&r?`max(${t.left}px, calc(env(safe-area-inset-left, 0px) + ${Math.max(0,t.left-12)}px))`:`${t.left}px`,l=t.left>0?c:t.right>0?s:o;i.style.setProperty(`--cap-native-navigation-top`,a),i.style.setProperty(`--cap-native-navigation-right`,s),i.style.setProperty(`--cap-native-navigation-bottom`,o),i.style.setProperty(`--cap-native-navigation-left`,c),i.style.setProperty(`--cap-native-navbar-height`,a),i.style.setProperty(`--cap-native-tabbar-height`,l),i.style.setProperty(`--cap-native-system-tabbar-height`,l),i.style.setProperty(`--cap-native-navigation-vertical-bar-edge`,u.verticalBarEdge??``),i.style.setProperty(`--cap-native-navigation-division-x`,`0px`),i.style.setProperty(`--cap-native-navigation-division-width`,`0px`),this.navbar.scrollBehavior&&this.navbar.scrollBehavior!==`none`?i.classList.toggle(`cap-native-navbar-scroll-collapsed`,this.navbarScrollCollapsed):i.classList.remove(`cap-native-navbar-scroll-collapsed`)}this.syncWebChrome(t,e);let d={insets:u};return this.notifyListeners(`safeAreaChanged`,d),this.dispatchWindowEvent(`safeAreaChanged`,d),{insets:u}}dispatchWindowEvent(e,t){typeof window<`u`&&window.dispatchEvent(new CustomEvent(`capNativeNavigation:${e}`,{detail:t}))}};export{P as NativeNavigationWeb};