/*! energy-flow-card 0.12.0 | MIT License | https://github.com/BieleckiLtd/energy-flow-card */
(() => {
"use strict";
const VERSION = "0.12.0";
const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 1170 1408\" class=\"ef\" data-weather=\"rain\" role=\"img\" aria-label=\"Energy flow between solar, batteries, home and grid\">\n<defs>\n<style><![CDATA[\n.ef-cap{font:400 32px \"SF Pro Display\",-apple-system,system-ui,\"Segoe UI\",Roboto,\"Helvetica Neue\",Arial,sans-serif;letter-spacing:1.6px;fill:#aeb2b8}\n.ef-val{font:500 47px \"SF Pro Display\",-apple-system,system-ui,\"Segoe UI\",Roboto,\"Helvetica Neue\",Arial,sans-serif;letter-spacing:.6px;fill:#f4f4f4}\n.ef-idle{fill:#a4a6aa}\n#ef-labels text,#ef-labels tspan{transition:fill .42s ease-in-out}\n#ef-labels text{filter:drop-shadow(1.5px 1.5px .6px #000)}\n.ef-extras{pointer-events:none;height:100%;overflow:hidden;display:flex;flex-direction:column;\n  font:400 26px/38px \"SF Pro Display\",-apple-system,system-ui,\"Segoe UI\",Roboto,\"Helvetica Neue\",Arial,sans-serif;letter-spacing:.6px}\n.ef-extra{pointer-events:auto;display:grid;grid-template-columns:1fr 1fr;column-gap:14px;white-space:nowrap;flex:none;height:38px;\n  transition:height .5s cubic-bezier(.3,.7,.2,1),opacity .4s ease .12s,transform .5s cubic-bezier(.3,.7,.2,1)}\n.ef-extra:first-child{margin-top:auto}\n.ef-extra.ef-extra-off{height:0;opacity:0;transform:translateY(10px);\n  transition:height .5s cubic-bezier(.3,.7,.2,1) .1s,opacity .25s ease,transform .35s ease}\n#ef-labels,#ef-labels *{cursor:default;-webkit-user-select:none;user-select:none}\n.ef-extra-name{text-align:right;color:#8f939a}\n.ef-extra span{transition:color .42s ease-in-out;text-shadow:1.2px 1.2px .5px #000}\n.ef-extra-val{color:#e6e8eb;font-weight:500}\n.ef-extra.ef-extra-edge .ef-extra-name{color:rgb(143 147 154/.3)}\n.ef-extra.ef-extra-edge .ef-extra-val{color:rgb(230 232 235/.3)}\n.ef-extra.ef-extra-edge span{text-shadow:none}\n.ef-dir{font-size:28px;letter-spacing:0}\n.ef-lead{fill:none;stroke:#fff;stroke-opacity:.34;stroke-width:3.2;stroke-linecap:round}\n.ef-lane{fill:none;stroke:#343434;stroke-width:13}\n.ef-pipe-shade{fill:none;stroke:#000;stroke-opacity:.3;stroke-width:4.2;transform:translate(.9px,4.2px)}\n.ef-grid-pipe .ef-pipe-shade{transform:translate(-4px,2.2px)}\n.ef-offgrid .ef-grid-pipe{clip-path:url(#ef-grid-gap)}\n#ef-grid-switch{display:none}\n.ef-offgrid #ef-grid-switch{display:inline}\n.ef-grid-outage #ef-grid-switch path:first-child{stroke:#831e19}\n.ef-grid-outage #ef-grid-switch path:last-child{stroke:#ff453a}\n.ef-pv-skylight{opacity:1}\n.ef[data-time=night] .ef-pv-skylight{opacity:.1}\n.ef-pv-cell-detail{opacity:.86}\n.ef[data-time=night] .ef-pv-cell-detail{opacity:.4}\n:is(.ef-grid-pipe .ef-flow,.ef-flow[style*=\"--ef-turns\"]){animation-name:ef-grid-beat;animation-duration:calc(var(--ef-cycle-period,4.8s) * var(--ef-turns,1))}\n.ef-reflection{opacity:.2}\n.ef[data-weather=drizzle] .ef-reflection,.ef[data-weather=rain] .ef-reflection,.ef[data-weather=heavy] .ef-reflection,.ef[data-weather=storm] .ef-reflection{opacity:.38}\n.ef-line .ef-lane{stroke:#4c4c4c;stroke-opacity:.55}\n.ef-line .ef-pipe-shade{stroke:#fff;stroke-opacity:.09;transform:translate(-7.5px,-2.65px)}\n.ef-front{stroke-width:10.8}\n.ef-grid-top{stroke-width:9}\n.ef-grid-side{stroke-width:4}\n.ef-solar-front{stroke-width:9}\n.ef-solar-side{stroke-width:4}\n.ef-top{stroke-width:2.2;stroke:var(--ef-flow-color,var(--ef-source-color))}\n.ef-line{transition:transform .55s cubic-bezier(.3,.7,.2,1),opacity .4s ease,visibility 0s}\n.ef-line.ef-gone{opacity:0;visibility:hidden;transition:transform .55s cubic-bezier(.3,.7,.2,1),opacity .4s ease,visibility 0s .55s}\n.ef-still .ef-line,.ef-swap .ef-line{transition:none!important}\n.ef-shared :is(.ef-lane,.ef-pipe-shade){visibility:hidden}\n@property --ef-beat{syntax:\"<number>\";inherits:true;initial-value:0}\n.ef{--ef-cycle-distance:480}\n.ef-flow{animation:ef-flow-beat var(--ef-cycle-period,4.8s) linear infinite;fill:none;stroke:var(--ef-flow-color,var(--ef-source-color));stroke-width:13;stroke-linecap:butt;\n  --ef-direction:-1;--ef-leading-edge:1}\n.ef-flow[data-flow=in]{--ef-direction:1;--ef-leading-edge:0}\n.ef-flow[data-flow=off]{display:none}\n.ef-gl .ef-pulse{display:none}\n.ef-gl .ef-flow{animation:none}\n.ef-pulse{stroke-dasharray:var(--ef-length) calc(var(--ef-cycle-distance) * var(--ef-turns,1) - var(--ef-length));\n  stroke-dashoffset:calc(var(--ef-leading-edge) * var(--ef-length) + var(--ef-direction) * var(--ef-beat,0) - var(--ef-junction,0) + var(--ef-turn,0) * var(--ef-cycle-distance))}\n.ef-p1{--ef-length:148;opacity:0.0003}\n.ef-p2{--ef-length:145.5;opacity:0.0027}\n.ef-p3{--ef-length:143;opacity:0.0055}\n.ef-p4{--ef-length:140.5;opacity:0.0081}\n.ef-p5{--ef-length:138;opacity:0.0107}\n.ef-p6{--ef-length:135.5;opacity:0.0132}\n.ef-p7{--ef-length:133;opacity:0.0156}\n.ef-p8{--ef-length:130.5;opacity:0.0177}\n.ef-p9{--ef-length:128;opacity:0.0196}\n.ef-p10{--ef-length:125.5;opacity:0.0210}\n.ef-p11{--ef-length:123;opacity:0.0220}\n.ef-p12{--ef-length:120.5;opacity:0.0222}\n.ef-p13{--ef-length:118;opacity:0.0216}\n.ef-p14{--ef-length:115.5;opacity:0.0199}\n.ef-p15{--ef-length:113;opacity:0.0168}\n.ef-p16{--ef-length:110.5;opacity:0.0124}\n.ef-p17{--ef-length:108;opacity:0.0115}\n.ef-p18{--ef-length:105.5;opacity:0.0121}\n.ef-p19{--ef-length:103;opacity:0.0128}\n.ef-p20{--ef-length:100.5;opacity:0.0135}\n.ef-p21{--ef-length:98;opacity:0.0143}\n.ef-p22{--ef-length:95.5;opacity:0.0152}\n.ef-p23{--ef-length:93;opacity:0.0161}\n.ef-p24{--ef-length:90.5;opacity:0.0171}\n.ef-p25{--ef-length:88;opacity:0.0181}\n.ef-p26{--ef-length:85.5;opacity:0.0193}\n.ef-p27{--ef-length:83;opacity:0.0205}\n.ef-p28{--ef-length:80.5;opacity:0.0219}\n.ef-p29{--ef-length:78;opacity:0.0234}\n.ef-p30{--ef-length:75.5;opacity:0.0250}\n.ef-p31{--ef-length:73;opacity:0.0267}\n.ef-p32{--ef-length:70.5;opacity:0.0287}\n.ef-p33{--ef-length:68;opacity:0.0308}\n.ef-p34{--ef-length:65.5;opacity:0.0332}\n.ef-p35{--ef-length:63;opacity:0.0359}\n.ef-p36{--ef-length:60.5;opacity:0.0388}\n.ef-p37{--ef-length:58;opacity:0.0422}\n.ef-p38{--ef-length:55.5;opacity:0.0460}\n.ef-p39{--ef-length:53;opacity:0.0503}\n.ef-p40{--ef-length:50.5;opacity:0.0553}\n.ef-p41{--ef-length:48;opacity:0.0612}\n.ef-p42{--ef-length:45.5;opacity:0.0680}\n.ef-p43{--ef-length:43;opacity:0.0762}\n.ef-p44{--ef-length:40.5;opacity:0.0861}\n.ef-p45{--ef-length:38;opacity:0.0984}\n.ef-p46{--ef-length:35.5;opacity:0.1139}\n.ef-p47{--ef-length:33;opacity:0.1342}\n.ef-p48{--ef-length:30.5;opacity:0.1619}\n.ef-p49{--ef-length:28;opacity:0.2016}\n.ef-p50{--ef-length:25.5;opacity:0.3178}\n.ef-p51{--ef-length:22;opacity:0.2831}\n#ef-rain,#ef-heavy,#ef-snow,#ef-flash{display:none}\n#ef-clouds,#ef-fog{opacity:0;transition:opacity 2s}\n#ef-night,#ef-clear,#ef-twilight,#ef-dusk,#ef-dusk-veil,#ef-stars,.ef-celestial{opacity:0;transition:opacity .65s ease-out}\n.ef-still #ef-night,.ef-still #ef-clear,.ef-still #ef-twilight,.ef-still #ef-dusk,.ef-still #ef-dusk-veil,.ef-still #ef-stars,.ef-still .ef-celestial{transition:none}\n.ef:not([data-time=night]) #ef-moon,.ef[data-time=night] #ef-sun{visibility:hidden}\n#ef-glow{opacity:calc(.74 - .39 * var(--ef-darkness,0));transition:opacity .65s ease-out}\n.ef[data-weather=cloudy] #ef-clouds,.ef[data-weather=drizzle] #ef-clouds,.ef[data-weather=heavy] #ef-clouds,.ef[data-weather=fog] #ef-clouds,.ef[data-weather=rain] #ef-clouds,.ef[data-weather=snow] #ef-clouds,.ef[data-weather=storm] #ef-clouds{opacity:1}\n.ef[data-weather=fog] #ef-fog{opacity:1}\n.ef[data-weather=clear] #ef-clear{opacity:calc(1 - var(--ef-darkness,0))}\n.ef[data-weather=clear] #ef-glow{opacity:0}\n#ef-night{opacity:var(--ef-darkness,0)}\n#ef-twilight{opacity:var(--ef-twilight,0)}\n.ef:not(.ef-light) #ef-clear{fill:url(#ef-clear-deep)}\n#ef-dusk{opacity:calc(var(--ef-dusk,0) * .9)}\n#ef-dusk-veil{opacity:calc(var(--ef-dusk-veil,0) * .6)}\n.ef[data-weather=clear] #ef-stars{opacity:var(--ef-starlight,0)}\n.ef[data-weather=rain] #ef-rain,.ef[data-weather=drizzle] #ef-rain,.ef[data-weather=heavy] #ef-rain,.ef[data-weather=heavy] #ef-heavy,.ef[data-weather=storm] #ef-rain,.ef[data-weather=storm] #ef-heavy,.ef[data-weather=storm] #ef-flash{display:inline}\n.ef[data-weather=snow]:not(.ef-gl-snow) #ef-snow{display:inline}\n.ef-gl-clouds #ef-clouds,.ef-gl-rain #ef-rain .ef-streaks,.ef-gl-rain #ef-ripples{display:none}\n.ef:not(.ef-low):not(.ef-gl-clouds):is([data-weather=cloudy],[data-weather=drizzle],[data-weather=heavy],[data-weather=fog],[data-weather=rain],[data-weather=snow],[data-weather=storm]) #ef-drift{animation:ef-drift 150s linear infinite}\n.ef:not(.ef-low)[data-weather=fog] #ef-fog ellipse{animation:ef-sway 46s ease-in-out infinite alternate}\n.ef:not(.ef-low)[data-weather=fog] #ef-fog ellipse+ellipse{animation-duration:61s;animation-direction:alternate-reverse}\n.ef:not(.ef-gl-rain):is([data-weather=rain],[data-weather=drizzle],[data-weather=heavy],[data-weather=storm]) #ef-rain>.ef-streaks:not(#ef-heavy) path{animation:ef-fall 1.2s linear infinite}\n.ef:not(.ef-gl-rain):is([data-weather=heavy],[data-weather=storm]) #ef-heavy path{animation:ef-fall 1.2s linear infinite}\n.ef:not(.ef-low):not(.ef-gl-rain):is([data-weather=rain],[data-weather=drizzle],[data-weather=heavy],[data-weather=storm]) #ef-ripples ellipse{transform-box:fill-box;transform-origin:center;vector-effect:non-scaling-stroke;animation:ef-ripple 2s ease-out infinite}\n.ef[data-weather=snow]:not(.ef-gl-snow) #ef-snow circle{animation:ef-snow-a 10s linear infinite}\n.ef[data-weather=snow]:not(.ef-gl-snow) #ef-snow .ef-sb{animation-name:ef-snow-b}\n.ef:not(.ef-low)[data-weather=clear][data-time=night] #ef-stars circle{animation:ef-twinkle 4s ease-in-out infinite alternate}\n.ef[data-weather=storm] #ef-flash{animation:ef-flash 7s linear infinite}\n.ef.ef-lite #ef-rain .ef-streaks path:nth-child(2n),.ef.ef-lite #ef-ripples ellipse:nth-child(2n),.ef.ef-lite #ef-snow circle:nth-child(2n){display:none;animation:none}\n.ef.ef-low #ef-rain .ef-streaks path:nth-child(4n+3),.ef.ef-low #ef-snow circle:nth-child(4n+3){display:none;animation:none}\n.ef.ef-low :is(#ef-night,#ef-clear,#ef-twilight,#ef-dusk,#ef-dusk-veil,#ef-stars,#ef-glow,#ef-moon,#ef-sun,.ef-garage-lamp,.ef-snowcap){transition:none}\n.ef.ef-low #ef-ripples{display:none}\n.ef[data-weather=drizzle] #ef-rain .ef-streaks path:nth-child(2n),.ef[data-weather=drizzle] #ef-ripples ellipse:nth-child(2n){display:none;animation:none}\n@keyframes ef-flow-beat{from{--ef-beat:0}to{--ef-beat:var(--ef-cycle-distance)}}\n@keyframes ef-grid-beat{from{--ef-beat:0}to{--ef-beat:calc(var(--ef-cycle-distance) * var(--ef-turns,1))}}\n@keyframes ef-drift{to{transform:translateX(1170px)}}\n@keyframes ef-sway{from{transform:translateX(-90px)}to{transform:translateX(90px)}}\n@keyframes ef-fall{to{transform:translateY(1520px)}}\n@keyframes ef-ripple{0%{transform:scale(.15);opacity:0}8%{opacity:.42}55%,100%{transform:scale(1);opacity:0}}\n@keyframes ef-snow-a{to{transform:translate(80px,1460px)}}\n@keyframes ef-snow-b{to{transform:translate(-60px,1460px)}}\n@keyframes ef-twinkle{from{opacity:.25}to{opacity:.95}}\n@keyframes ef-flash{0%,8%,100%{opacity:0}1%{opacity:.5}3%{opacity:.08}4.5%{opacity:.36}}\n.ef-paused,.ef-paused *{animation-play-state:paused!important}\n.ef-restart .ef-flow{animation-name:none}\n.ef-xmas-glow circle,.ef-xmas-bulbs circle,.ef-xmas-bokeh{fill-opacity:0;transition:fill-opacity .12s}\n.ef-xmas-lit:not(.ef-xmas-off) :is(.ef-xmas-glow circle,.ef-xmas-bulbs circle,.ef-xmas-bokeh){fill-opacity:1;transition-delay:calc(var(--i,0) * 24ms)}\n.ef-xmas-off :is(.ef-xmas-glow circle,.ef-xmas-bulbs circle,.ef-xmas-bokeh){transition-delay:calc(var(--i,0) * 16ms)}\n:is(#ef-xmas-tree,.ef-xmas-wire){transition:opacity .6s ease}\n.ef-xmas-off :is(#ef-xmas-tree,.ef-xmas-wire){opacity:0;transition-delay:.9s}\n.ef-still :is(#ef-xmas-tree,.ef-xmas-wire,.ef-xmas-glow circle,.ef-xmas-bulbs circle,.ef-xmas-bokeh,.ef-xmas-wash){transition:none!important}\n@media (prefers-reduced-motion:reduce){.ef,.ef *{animation-play-state:paused!important}#ef-labels text,#ef-labels tspan{transition:none}}\n.ef-no-solar :is(#ef-solar-drop,#ef-solar-label,#ef-solar-lead),\n:is(#ef-solar-label,#ef-solar-lead,#ef-grid-label,#ef-grid-lead){transition:transform .7s cubic-bezier(.3,.7,.2,1),stroke-dashoffset .7s cubic-bezier(.3,.7,.2,1)}\n#ef-grid-lead{stroke-dasharray:60 60;stroke-dashoffset:48}\n.ef:not(.ef-ev-on) :is(#ef-solar-label,#ef-solar-lead){transform:translateX(-99px)}\n.ef-no-b1 :is(#ef-grid-label,#ef-grid-lead){transform:translateX(-135px)}\n.ef-no-b1 #ef-grid-lead{stroke-dashoffset:0}\n.ef-still :is(#ef-solar-label,#ef-solar-lead,#ef-grid-label,#ef-grid-lead){transition:none}\n.ef-no-b1 :is(#ef-b1-battery,#ef-b1-reflection,#ef-l-b1,#ef-b1-label,#ef-b1-lead){display:none}\n.ef-no-b2 :is(#ef-b2-battery,#ef-b2-reflection,#ef-l-b2,#ef-b2-label,#ef-b2-lead){display:none}\n#ef-shutter-slide{transition:transform 1.4s cubic-bezier(.45,0,.25,1) .2s}\n.ef-garage-open #ef-shutter-slide{transform:translateY(-238px);transition-delay:0s}\n#ef-shutter-shade{transition:transform .39s cubic-bezier(.35,0,.7,.2) .2s}\n.ef-garage-open #ef-shutter-shade{transform:translateY(-60px);transition:transform .66s cubic-bezier(.3,.85,.7,1) .74s}\n.ef-baked :is(#ef-garage,#ef-shutter,.ef-open-jamb,.ef-window-wall-bounce){visibility:visible}\n.ef-garage-moving #ef-ev-drop .ef-flow{display:none}\n#ef-ev-lead{transform-origin:102px 796px;transform:scaleY(0);visibility:hidden;\n  transition:transform .18s ease-in .05s,visibility 0s .23s}\n#ef-ev-label{transform-origin:102px 330px;transform:scale(.3);opacity:0;visibility:hidden;\n  transition:transform .18s ease-in,opacity .15s ease-in,visibility 0s .18s}\n.ef-ev-on #ef-ev-lead{transform:none;visibility:visible;transition:transform .32s cubic-bezier(.3,.7,.2,1) 1.15s,visibility 0s 1.15s}\n.ef-ev-on #ef-ev-label{transform:none;opacity:1;visibility:visible;\n  transition:transform .45s cubic-bezier(.3,1.45,.5,1) 1.37s,opacity .2s ease 1.37s,visibility 0s 1.37s}\n#ef-room-dark{opacity:0;transition:opacity .4s ease}\n.ef-lights-off #ef-room-dark{opacity:.94}\n#ef-window-reflection{transition:opacity .4s ease}\n.ef-lights-off #ef-window-reflection{opacity:.03}\n.ef-still :is(#ef-room-dark,#ef-window-reflection){transition:none}\n.ef-tap{fill:transparent;pointer-events:all;cursor:default;-webkit-tap-highlight-color:transparent}\n.ef-relabel :is(#ef-b1-label text,#ef-b2-label text,#ef-grid-name,#ef-grid){\n  transition:transform .55s cubic-bezier(.3,.7,.2,1),fill .42s ease-in-out,filter .42s ease-in-out}\n.ef-ev-on:not(.ef-garage-open) #ef-ev-lead{transition-delay:0s,0s}\n.ef-ev-on:not(.ef-garage-open) #ef-ev-label{transition-delay:.22s,.22s,.22s}\n.ef-still :is(#ef-shutter-slide,#ef-shutter-shade,#ef-ev-lead,#ef-ev-label){transition:none!important}\n@media (prefers-reduced-motion:reduce){:is(#ef-shutter-slide,#ef-shutter-shade,#ef-ev-lead,#ef-ev-label){transition:none!important}}\n.ef-garage-lamp{opacity:calc(.5 + .5 * var(--ef-darkness,0));transition:opacity .65s ease-out}\n.ef-ev-led{fill:#3ddc97}\n.ef-snowcap{fill:#e6ebf1;opacity:0;transition:opacity 1.8s ease}\n.ef[data-weather=snow] .ef-snowcap{opacity:calc(.9 - .45 * var(--ef-darkness,0))}\n.ef-xmas{display:none}\n.ef-christmas .ef-xmas{display:inline}\n.ef-xmas-wire{fill:none;stroke:#1a1a1a;stroke-width:.9}\n.ef-xmas-glow{fill:url(#ef-xmas-warm)}\n.ef-xmas-bulbs circle{fill:#fff4d6}\n.ef-xmas-wash{opacity:0;transition:opacity .4s}\n.ef-xmas-lit:not(.ef-xmas-off) .ef-xmas-wash{opacity:.6;transition-delay:.6s}\n.ef-xmas-room{opacity:calc(.55 + .45 * var(--ef-darkness,0))}\n.ef-light #ef-xmas-tree{clip-path:url(#ef-light-panes-clip)}\n.ef.ef-christmas.ef-xmas-lit:not(.ef-xmas-off):not(.ef-low) .ef-twinkle{animation:ef-twinkle 2.4s ease-in-out infinite}\n.ef.ef-christmas.ef-xmas-lit:not(.ef-xmas-off):not(.ef-low) .ef-xmas-bokeh{animation-name:ef-glimmer}\n.ef.ef-christmas.ef-xmas-lit:not(.ef-xmas-off):not(.ef-low) .ef-xmas-spark{animation-name:ef-twinkle}\n@keyframes ef-twinkle{0%{opacity:1}18%{opacity:.35}30%{opacity:1}52%{opacity:.85}64%{opacity:.15}78%{opacity:1}100%{opacity:1}}\n@keyframes ef-glimmer{0%,100%{opacity:1}40%{opacity:.55}70%{opacity:.9}}\n@media (prefers-reduced-motion:reduce){.ef-twinkle{animation:none}.ef-extra{transition:none!important}}\n.ef-baked .ef-bake{visibility:hidden}\n.ef-frost{opacity:0;transition:opacity 2.4s ease;pointer-events:none}\n.ef-frosty .ef-frost{opacity:calc(var(--ef-frost,1) * (.95 - .4 * var(--ef-darkness,0)))}\n.ef-light{--ef-wall-1:#ededec;--ef-wall-2:#e7e8e8;--ef-gable-1:#c8cad4;--ef-gable-2:#bcbfca;--ef-garage-wall:#bcbfca;--ef-jamb:#5d5f62;--ef-door:#eceef0;--ef-door-line:#cdd0d4;\n  --ef-roof-1:#a3a2ad;--ef-roof-2:#878590;--ef-roof-3:#626674;--ef-roof-back-1:#94979c;--ef-roof-back-2:#8a8d92;\n  --ef-roof-edge:#a4a7ab;--ef-roof-line:#7c7f84;--ef-fascia:#393b42;--ef-roof-ridge:#b8bbbf;\n  --ef-grid-color:#8a9097}\n.ef-light #ef-sky stop:nth-child(1){stop-color:#c9d0d8}\n.ef-light #ef-sky stop:nth-child(2){stop-color:#d1d7de}\n.ef-light #ef-sky stop:nth-child(3){stop-color:#d8dde3}\n.ef-light #ef-sky stop:nth-child(4){stop-color:#dde1e6}\n.ef-light #ef-sky stop:nth-child(5){stop-color:#e3e6ea}\n.ef-light #ef-sky stop:nth-child(6){stop-color:#e8eaed}\n.ef-light #ef-sky stop:nth-child(7){stop-color:#ebedf0}\n.ef-light #ef-sky stop:nth-child(8){stop-color:#eff1f3}\n.ef-light #ef-sky stop:nth-child(9){stop-color:#f2f3f5}\n.ef-light #ef-sky stop:nth-child(10){stop-color:#f4f5f6}\n.ef-light #ef-sun circle:nth-child(1){opacity:.85}\n.ef-light #ef-sun circle:nth-child(2){opacity:.85;transform:scale(1.3)}\n.ef-light #ef-sun circle:nth-child(3){transform:scale(1.2)}\n.ef-light #ef-clear-g stop:nth-child(1){stop-color:#6b9fe0;stop-opacity:.78}\n.ef-light #ef-clear-g stop:nth-child(2){stop-color:#98c2ef;stop-opacity:.5}\n.ef-light #ef-clear-g stop:nth-child(3){stop-color:#9cc6f0}\n.ef-light #ef-grid-fade stop{stop-color:#f2f3f5}\n.ef-light .ef-grid-pipe{mask:url(#ef-grid-fade-mask)}\n.ef-light #ef-grid-end{opacity:0}\n.ef-light.ef-masking #ef-grid-end{opacity:1;stroke-width:34}\n.ef-light [fill=\"url(#ef-gable-shade)\"]{opacity:.16}\n.ef-light{--ef-door-seam-width:2}\n.ef-light [style*=\"--ef-roof-ridge\"]{stroke-opacity:.52}\n.ef-light [fill=\"url(#ef-roof)\"]{fill:url(#ef-roof-enamel)}\n.ef-light :is(#ef-b1-battery,#ef-b2-battery){filter:drop-shadow(-3px 2.4px 2.4px rgb(16 17 24/.26))}\n.ef-light #ef-ev-charger .ef-ev-led{fill:#4ae862}\n.ef-light{--ef-b1-strip-1:#a6fa9c;--ef-b1-strip-2:#52d85e;--ef-b2-strip-1:#82dcff;--ef-b2-strip-2:#2294f8}\n.ef-light #ef-garage-wall-right stop{stop-color:#15171c}.ef-light #ef-garage-wall-right stop:last-child{stop-opacity:.6}\n.ef-light[data-time=night]:not(.ef-lights-off) #ef-garage-wall-right stop:last-child{stop-color:#150f0a;stop-opacity:.46}\n.ef-light #ef-ev-body stop:nth-child(2){stop-color:#262830}\n.ef-light #ef-ev-charger{filter:drop-shadow(-1.8px 2.4px 1.8px rgb(10 11 15/.34))}\n.ef-light #ef-ev-face stop:first-child{stop-color:#676a71}.ef-light #ef-ev-face stop:last-child{stop-color:#45474e}\n.ef-light[data-time=night] #ef-garage-floor stop:first-child{stop-color:#92806e}\n.ef-light #ef-b1-body{--ef-b1-body-side:#626674;--ef-b1-body-top:#f1f2f5;--ef-b1-body-rim:#e8eaf0}\n.ef-light[data-time=night] #ef-b1-body{--ef-b1-body-side:#585f74}\n.ef:not(.ef-garage-open) .ef-open-jamb{display:none}\n.ef-light.ef-garage-open #ef-shutter-slide{transform:translateY(-236.5px)}\n.ef-light #ef-b2-body{--ef-b2-body-top:#474a54;--ef-b2-body-rim:#9ea2b0;--ef-b2-body-side:#18191f}\n.ef-light [fill=\"#141414\"]{fill:url(#ef-window-casing)}\n.ef-light [fill=\"#0c0c0c\"]{fill:#303237}\n.ef-light[data-time=night] #ef-eave-shade stop:first-child{stop-color:#131b3a;stop-opacity:.78}\n.ef-light[data-time=night] #ef-eave-shade stop:nth-child(2){stop-color:#1c2648;stop-opacity:.42}\n.ef-light{--ef-plinth-end:#6c6e74;--ef-plinth-shade:#606268;--ef-plinth-shadow:#585a60;--ef-plinth-mid:#6e7076;--ef-plinth-jamb:#5c5f68;--ef-plinth-side:#6c707a}\n.ef-light[data-time=night]{--ef-plinth-end:#474a52;--ef-plinth-shade:#41444d;--ef-plinth-shadow:#3a3d46;--ef-plinth-mid:#474a52;--ef-plinth-jamb:#363942;--ef-plinth-side:#41444d}\n.ef-light[data-time=night] #ef-rake-metal stop:nth-child(1){stop-color:#546286}\n.ef-light[data-time=night] #ef-rake-metal stop:nth-child(2){stop-color:#68779c}\n.ef-light[data-time=night] #ef-rake-metal stop:nth-child(3){stop-color:#445173}\n.ef-light[data-time=night] #ef-fascia-metal stop:nth-child(1){stop-color:#606f94}\n.ef-light[data-time=night] #ef-fascia-metal stop:nth-child(2){stop-color:#4a587c}\n.ef-light[data-time=night] #ef-fascia-metal stop:nth-child(3){stop-color:#3f4d70}\n.ef-light[data-time=night] #ef-fascia-metal stop:nth-child(4){stop-color:#2c3754}\n.ef-light{--ef-slab-near:#c5cbd8;--ef-slab-mid:#e0e6f3;--ef-slab-far:#dfe6f5}\n.ef-light[data-time=night]{--ef-slab-near:#90a0cf;--ef-slab-mid:#b4c4eb;--ef-slab-far:#a9bce8}\n.ef-light.ef-lights-off [fill=\"url(#ef-pane)\"]{fill:#30323a}\n.ef-light.ef-lights-off[data-time=night] [fill=\"url(#ef-pane)\"]{fill:#101216}\n.ef:not(.ef-lights-off){--ef-cabin-tint:calc(var(--ef-darkness,0)*100%)}\n.ef-car-pic{filter:brightness(calc(var(--ef-car-light,.95)*(1 - .5*var(--ef-darkness,0)))) sepia(calc(var(--ef-cabin-tint,0%)*.45)) saturate(calc(1 + .2*var(--ef-darkness,0)))}\n.ef-light{--ef-car-light:1}\n.ef-light .ef-car-shadow{opacity:.55}\n.ef-light #ef-meter-face stop:nth-child(1){stop-color:#d9dbde}\n.ef-light #ef-meter-face stop:nth-child(2){stop-color:#c9cbce}\n.ef-light #ef-meter-face stop:nth-child(3){stop-color:#b9bbbe}\n.ef-light #ef-meter-side stop:nth-child(1){stop-color:#a9abae}\n.ef-light #ef-meter-side stop:nth-child(2){stop-color:#96989b}\n.ef-light [fill=\"#6d6d6f\"]{fill:#b2b4b7}\n.ef-light[data-time=night]:not(.ef-lights-off) #ef-ev-face stop:first-child{stop-color:#f6e2c8}\n.ef-light[data-time=night]:not(.ef-lights-off) #ef-ev-face stop:last-child{stop-color:#d0b89c}\n.ef-light #ef-garage-lintel-shade stop:nth-child(1){stop-opacity:.22}\n.ef-light #ef-ev-charger{transform:matrix(.96,-.213,0,.92,46,789.5)}\n.ef-light #ef-ev-body stop:first-child{stop-color:#3a3c44}\n.ef-light[data-time=night]:not(.ef-lights-off) #ef-ev-body stop:first-child{stop-color:#4a3b2f}\n.ef-light[data-time=night]:not(.ef-lights-off) #ef-ev-body stop:nth-child(2){stop-color:#2b221a}\n.ef-light .ef-jamb-r{fill:#5d606a}\n.ef-light #ef-garage-side stop:nth-child(1){stop-color:#848284}\n.ef-light #ef-garage-side stop:nth-child(2){stop-color:#6d6c71}\n.ef-light #ef-garage-floor stop:nth-child(1){stop-color:#6c6d74}\n.ef-light #ef-garage-floor stop:nth-child(2){stop-color:#94959c}\n.ef-light #ef-garage [stroke=\"#0b0b0c\"]{stroke:#8d9198}\n.ef-light #ef-garage-slat stop:nth-child(1){stop-color:#d8dadd}\n.ef-light #ef-garage-slat stop:nth-child(2){stop-color:#c4c6c9}\n.ef-light #ef-garage-slat stop:nth-child(3){stop-color:#a9abaf}\n.ef-light .ef-cap{fill:#45484d}\n.ef-light .ef-val{fill:#1b1c1e}\n.ef-light .ef-idle{fill:#5b5e63}\n.ef-light #ef-labels text{filter:drop-shadow(1.5px 1.5px .6px #fff)}\n.ef-light .ef-extra-name{color:#55595f}\n.ef-light .ef-extra-val{color:#1b1c1e}\n.ef-light .ef-extra span{text-shadow:1.2px 1.2px .5px #fff}\n.ef-light .ef-extra.ef-extra-edge .ef-extra-name{color:rgb(85 89 95/.3)}\n.ef-light .ef-extra.ef-extra-edge .ef-extra-val{color:rgb(27 28 30/.3)}\n.ef-light .ef-extra.ef-extra-edge span{text-shadow:none}\n.ef-light .ef-lead{stroke:#3a3d42;stroke-opacity:.5}\n.ef-light :is(#ef-solar-lead,#ef-home-lead,#ef-ev-lead){stroke:#fff;stroke-opacity:.82}\n.ef-light :is(.ef-lane,.ef-drop-pipe){stroke:#c4c7cb}\n.ef-light .ef-pipe-shade,.ef-light path[stroke=\"#000\"][stroke-width=\"4.2\"][transform]{stroke:#2a2f3c;stroke-opacity:.16}\n.ef-light .ef-line .ef-lane{stroke:#c4c7cb;stroke-opacity:1}\n.ef-light .ef-line .ef-pipe-shade{stroke:#fff;stroke-opacity:calc(.7 - .5 * var(--ef-darkness,0))}\n.ef-light #ef-rain{stroke:#4f5964}\n.ef-light :is(.ef-lane,.ef-drop-pipe),.ef-light[data-time=night] :is(.ef-lane,.ef-drop-pipe){stroke-opacity:.88}\n.ef-light .ef-line .ef-lane,.ef-light[data-time=night] .ef-line .ef-lane{stroke-opacity:.6}\n.ef-light #ef-snow{stroke:#8d97a2;stroke-width:.8;stroke-opacity:.55}\n.ef-light{--ef-window-1:#ecd3a0;--ef-window-2:#d9b77c;--ef-window-mirror:#f5e1c8}\n.ef-light[data-time=night]{--ef-window-1:#fad082;--ef-window-2:#eba758;--ef-window-mirror:#ffe2ba}\n.ef-light.ef-lights-off:not([data-time=night]){--ef-window-1:#908e87;--ef-window-2:#84827c;--ef-window-mirror:#898780}\n.ef-light{--ef-n-wall:#7288cc;--ef-n-wall-p:33%;--ef-n-roof:#3f558c;--ef-n-roof-p:48%;--ef-n-door:#8e9cc4;--ef-n-door-p:26%;\n  --ef-n-sky:#94a9dc;--ef-n-sky-p:78%}\n.ef-light:is([data-weather=cloudy],[data-weather=fog],[data-weather=drizzle],[data-weather=rain],[data-weather=heavy],[data-weather=snow],[data-weather=storm]){--ef-n-wall:#6f768b;--ef-n-wall-p:40%;--ef-n-roof:#262b3a;--ef-n-roof-p:62%;--ef-n-door:#434959;--ef-n-door-p:64%;\n  --ef-n-sky:#e0e3ec;--ef-n-sky-p:60%}\n.ef-light #ef-night-g stop:nth-child(1){stop-color:#0f2457;stop-opacity:.95}\n.ef-light #ef-night-g stop:nth-child(2){stop-color:#4c68b4;stop-opacity:.46}\n.ef-light #ef-night-g stop:nth-child(3){stop-color:#93a8dc}\n.ef-light:is([data-weather=cloudy],[data-weather=fog],[data-weather=drizzle],[data-weather=rain],[data-weather=heavy],[data-weather=snow],[data-weather=storm]) #ef-night-g stop:nth-child(1){stop-color:#3c4866;stop-opacity:.95}\n.ef-light:is([data-weather=cloudy],[data-weather=fog],[data-weather=drizzle],[data-weather=rain],[data-weather=heavy],[data-weather=snow],[data-weather=storm]) #ef-night-g stop:nth-child(2){stop-color:#9399ab;stop-opacity:.42}\n.ef-light:is([data-weather=cloudy],[data-weather=fog],[data-weather=drizzle],[data-weather=rain],[data-weather=heavy],[data-weather=snow],[data-weather=storm]) #ef-night-g stop:nth-child(3){stop-color:#aab0c1}\n.ef-light[data-time=night] .ef-lead{stroke:#fff;stroke-opacity:.75}\n.ef-light[data-time=night]:is([data-weather=cloudy],[data-weather=fog],[data-weather=drizzle],[data-weather=rain],[data-weather=heavy],[data-weather=snow],[data-weather=storm]) .ef-lead{stroke:#3a3d45;stroke-opacity:.55}\n.ef-light[data-time=night]:is([data-weather=cloudy],[data-weather=fog],[data-weather=drizzle],[data-weather=rain],[data-weather=heavy],[data-weather=snow],[data-weather=storm]) :is(.ef-lane,.ef-line .ef-lane,.ef-drop-pipe){stroke:#7e8393}\n.ef-light[data-time=night]:is([data-weather=cloudy],[data-weather=fog],[data-weather=drizzle],[data-weather=rain],[data-weather=heavy],[data-weather=snow],[data-weather=storm]) #ef-meter-face stop:nth-child(1){stop-color:#9a9eaa}\n.ef-light[data-time=night]:is([data-weather=cloudy],[data-weather=fog],[data-weather=drizzle],[data-weather=rain],[data-weather=heavy],[data-weather=snow],[data-weather=storm]) #ef-meter-face stop:nth-child(2){stop-color:#8a8e9a}\n.ef-light[data-time=night]:is([data-weather=cloudy],[data-weather=fog],[data-weather=drizzle],[data-weather=rain],[data-weather=heavy],[data-weather=snow],[data-weather=storm]) #ef-meter-face stop:nth-child(3){stop-color:#7b7f8b}\n.ef-light[data-time=night]:is([data-weather=cloudy],[data-weather=fog],[data-weather=drizzle],[data-weather=rain],[data-weather=heavy],[data-weather=snow],[data-weather=storm]) #ef-meter-side stop{stop-color:#646875}\n.ef-light[data-time=night]:is([data-weather=cloudy],[data-weather=fog],[data-weather=drizzle],[data-weather=rain],[data-weather=heavy],[data-weather=snow],[data-weather=storm]) [fill=\"#6d6d6f\"]{fill:#80848f}\n.ef-light[data-time=night]:is([data-weather=cloudy],[data-weather=fog],[data-weather=drizzle],[data-weather=rain],[data-weather=heavy],[data-weather=snow],[data-weather=storm]) #ef-garage-slat stop:nth-child(1){stop-color:#7a8090}\n.ef-light[data-time=night]:is([data-weather=cloudy],[data-weather=fog],[data-weather=drizzle],[data-weather=rain],[data-weather=heavy],[data-weather=snow],[data-weather=storm]) #ef-garage-slat stop:nth-child(2){stop-color:#6a7080}\n.ef-light[data-time=night]:is([data-weather=cloudy],[data-weather=fog],[data-weather=drizzle],[data-weather=rain],[data-weather=heavy],[data-weather=snow],[data-weather=storm]) #ef-garage-slat stop:nth-child(3){stop-color:#555a68}\n@supports (color:color-mix(in srgb,red,blue 10%)){\n.ef-light{--ef-moonlit:calc(var(--ef-darkness,0) * var(--ef-n-wall-p));--ef-moonroof:calc(var(--ef-darkness,0) * var(--ef-n-roof-p));\n  --ef-moondoor:calc(var(--ef-darkness,0) * var(--ef-n-door-p));--ef-moonsky:calc(var(--ef-darkness,0) * var(--ef-n-sky-p));\n  --ef-wall-1:color-mix(in srgb,#eeefee,var(--ef-n-wall) var(--ef-moonlit));--ef-wall-2:color-mix(in srgb,#e7e7e6,var(--ef-n-wall) var(--ef-moonlit));--ef-gable-1:color-mix(in srgb,#c2c5d3,var(--ef-n-wall) var(--ef-moonlit));--ef-gable-2:color-mix(in srgb,#b6bac8,var(--ef-n-wall) var(--ef-moonlit));--ef-garage-wall:color-mix(in srgb,#b7bbc9,var(--ef-n-wall) var(--ef-moonlit));--ef-jamb:color-mix(in srgb,#555860,var(--ef-n-wall) var(--ef-moonlit));\n  --ef-door:color-mix(in srgb,#eceef0,var(--ef-n-door) var(--ef-moondoor));--ef-door-line:color-mix(in srgb,#cdd0d4,var(--ef-n-door) var(--ef-moondoor));\n  --ef-roof-1:color-mix(in srgb,#5e6577,var(--ef-n-roof) var(--ef-moonroof));--ef-roof-2:color-mix(in srgb,#818696,var(--ef-n-roof) var(--ef-moonroof));--ef-roof-3:color-mix(in srgb,#7f8496,var(--ef-n-roof) var(--ef-moonroof));--ef-roof-back-1:color-mix(in srgb,#6d788e,var(--ef-n-roof) var(--ef-moonroof));--ef-roof-back-2:color-mix(in srgb,#979ba8,var(--ef-n-roof) var(--ef-moonroof));--ef-roof-edge:color-mix(in srgb,#6a7892,var(--ef-n-roof) var(--ef-moonroof));--ef-roof-line:color-mix(in srgb,#4a4948,var(--ef-n-roof) var(--ef-moonroof));--ef-fascia:color-mix(in srgb,#393b42,var(--ef-n-roof) var(--ef-moonroof));--ef-roof-ridge:color-mix(in srgb,#8c9ab4,var(--ef-n-roof) var(--ef-moonroof))}\n.ef-light #ef-garage-side stop:nth-child(1){stop-color:color-mix(in srgb,#757376,var(--ef-n-door) var(--ef-moondoor))}\n.ef-light #ef-garage-side stop:nth-child(2){stop-color:color-mix(in srgb,#5c5b60,var(--ef-n-door) var(--ef-moondoor))}\n.ef-light #ef-garage-floor stop:nth-child(1){stop-color:color-mix(in srgb,#53545b,var(--ef-n-door) var(--ef-moondoor))}\n.ef-light #ef-garage-floor stop:nth-child(2){stop-color:color-mix(in srgb,#777880,var(--ef-n-door) var(--ef-moondoor))}\n.ef-light #ef-sky stop:nth-child(1){stop-color:color-mix(in srgb,#c9d0d8,var(--ef-n-sky) var(--ef-moonsky))}\n.ef-light #ef-sky stop:nth-child(2){stop-color:color-mix(in srgb,#d1d7de,var(--ef-n-sky) var(--ef-moonsky))}\n.ef-light #ef-sky stop:nth-child(3){stop-color:color-mix(in srgb,#d8dde3,var(--ef-n-sky) var(--ef-moonsky))}\n.ef-light #ef-sky stop:nth-child(4){stop-color:color-mix(in srgb,#dde1e6,var(--ef-n-sky) var(--ef-moonsky))}\n.ef-light #ef-sky stop:nth-child(5){stop-color:color-mix(in srgb,#c4d5ee,var(--ef-n-sky) var(--ef-moonsky))}\n.ef-light #ef-sky stop:nth-child(6){stop-color:color-mix(in srgb,#cbd9ee,var(--ef-n-sky) var(--ef-moonsky))}\n.ef-light #ef-sky stop:nth-child(7){stop-color:color-mix(in srgb,#d3d8e3,var(--ef-n-sky) var(--ef-moonsky))}\n.ef-light #ef-sky stop:nth-child(8){stop-color:color-mix(in srgb,#dadde7,var(--ef-n-sky) var(--ef-moonsky))}\n.ef-light #ef-sky stop:nth-child(9){stop-color:color-mix(in srgb,#dde0e8,var(--ef-n-sky) var(--ef-moonsky))}\n.ef-light #ef-sky stop:nth-child(10){stop-color:color-mix(in srgb,#dfe1e8,var(--ef-n-sky) var(--ef-moonsky))}\n}\n.ef-light-only,.ef-light .ef-dark-only{display:none}\n.ef-light #ef-drift{opacity:calc(1 - .6 * var(--ef-darkness,0))}\n.ef-light #ef-night{transform:scaleY(.84)}\n.ef-light #ef-b1-reflection{clip-path:url(#ef-b1-floor)}\n.ef-light #ef-b2-reflection{clip-path:url(#ef-b2-floor)}\n.ef-light #ef-window-reflection>g{filter:url(#ef-reflection-soft)}\n.ef.ef-light .ef-light-only{display:inline}\n.ef-light #ef-shadow{display:none}\n.ef-light .ef-reflection{opacity:.18}\n.ef-light :is(#ef-b1-reflection,#ef-b2-reflection){opacity:calc(.40 + .24 * var(--ef-darkness,0))}\n.ef-light :is(#ef-b1-reflection,#ef-b2-reflection)>g:first-child{opacity:.95}\n.ef-light #ef-b1-battery>path[fill=\"#fff\"]{opacity:.34}\n.ef-light #ef-b2-battery>path[fill=\"#fff\"]{opacity:.075}\n.ef-light .ef-garage-wash{opacity:calc(.02 + .92 * var(--ef-darkness,0))}\n.ef-light #ef-garage-side stop:first-child{stop-color:#93949a}\n.ef-light #ef-garage-side stop:last-child{stop-color:#74757a}\n.ef-light #ef-garage-floor stop:first-child{stop-color:#797a82}\n.ef-light #ef-garage-floor stop:last-child{stop-color:#9b9ca4}\n.ef-light #ef-garage [stroke=\"#0b0b0c\"]{stroke:#5e5e66}\n.ef-light[data-time=night]:not(.ef-lights-off) #ef-garage-floor stop:first-child{stop-color:#7a6c60}\n.ef-light[data-time=night]:not(.ef-lights-off) #ef-garage-floor stop:last-child{stop-color:#bfab94}\n.ef-light[data-time=night]:not(.ef-lights-off) #ef-garage-side stop:first-child{stop-color:#d0ae82}\n.ef-light[data-time=night]:not(.ef-lights-off) #ef-garage-side stop:last-child{stop-color:#8a6a4c}\n.ef-light .ef-garage-lamp{opacity:calc(.12 + .88 * var(--ef-darkness,0))}\n.ef-light.ef-lights-off .ef-garage-lamp{opacity:0}\n.ef-light .ef-garage-spill{opacity:0;transition:opacity 1.4s cubic-bezier(.45,0,.25,1) .2s}\n.ef-light.ef-garage-open .ef-garage-spill{opacity:1;transition-delay:0s}\n.ef-still .ef-garage-spill{transition:none}\n.ef-light.ef-lights-off :is(.ef-garage-wash,.ef-garage-spill,.ef-pane-spill,.ef-pane-glow,.ef-window-wall-bounce){display:none}\n.ef-light .ef-pane-glow{opacity:calc(.94 + .06 * var(--ef-darkness,0))}\n.ef-light #ef-window-reflection{opacity:0}\n.ef-light[data-time=night] #ef-window-reflection{opacity:0}\n.ef-light{--ef-b1-face-1:#dfe1e6;--ef-b1-face-2:#cfd2da;--ef-b2-face-1:#2e3037;--ef-b2-face-2:#1b1d23;--ef-b2-mirror:#3d404c}\n.ef-light[data-time=night]{--ef-b1-face-1:#ced2e2;--ef-b1-face-2:#bcc1d5;--ef-b2-face-1:#30333e;--ef-b2-face-2:#1d1f29;--ef-b2-mirror:#363a48}\n.ef-no-b1 #ef-b1-wall-shadow,.ef-no-b2 #ef-b2-wall-shadow{display:none}\n.ef-light :is(#ef-b1-reflection,#ef-b2-reflection)>g.ef-light-only{opacity:1}\n.ef-no-b1 .ef-b1-contact,.ef-no-b2 .ef-b2-contact{display:none}\n.ef-no-solar .ef-solar-wall-shadow{display:none}\n.ef-light :is(#ef-window-reflection-fade,#ef-b1-reflection-fade,#ef-b2-reflection-fade) stop:nth-child(2){stop-opacity:.56}\n.ef-light :is(#ef-b1-reflection-fade,#ef-b2-reflection-fade) stop:nth-child(2){stop-opacity:calc(.56 + .18 * var(--ef-darkness,0))}\n.ef-light #ef-window-reflection-fade stop:nth-child(3){stop-opacity:.12}\n#ef-window-spill{opacity:0}\n.ef-light{--ef-room-dark-d:path(\"M769.5 743.5 837.5 728.88 837.5 787.28 769.5 801.9ZM851.5 725.87 919 711.3575 919 769.7575 851.5 784.27ZM769.5 814.1 837.5 799.48 837.5 858.18 769.5 872.8ZM851.5 796.47 919 781.9575 919 840.6575 851.5 855.17Z\")}\n#ef-b1-glow{opacity:calc(.25 + .6 * var(--ef-darkness,0))}\n.ef-light #ef-b1-glow{opacity:calc(.08 + .26 * var(--ef-darkness,0))}\n.ef-light #ef-b2-glow{opacity:calc(.06 + .20 * var(--ef-darkness,0))}\n.ef-light #ef-b1-spill{opacity:calc(.18 + .30 * var(--ef-darkness,0))}\n.ef-light #ef-b2-spill{opacity:calc(.16 + .30 * var(--ef-darkness,0))}\n.ef-lights-off #ef-window-spill,.ef-no-b1 :is(#ef-b1-spill,#ef-b1-ao,#ef-b1-glow,#ef-b1-plinth-bounce),.ef-no-b2 :is(#ef-b2-ao,#ef-b2-glow,#ef-b2-spill,#ef-b2-plinth-bounce){display:none}\n.ef-light #ef-window-reflection{clip-path:url(#ef-floor-plane)}\n.ef-light.ef-lights-off #ef-window-reflection{display:none}\n.ef-light{--ef-room-dark-d:path(\"M770.5 744.3075 836.5 730.1175 836.5 786.4175 770.5 800.6075ZM852.5 726.6775 918 712.595 918 768.895 852.5 782.9775ZM770.5 815.6075 836.5 801.4175 836.5 857.6175 770.5 871.8075ZM852.5 797.9775 918 783.895 918 840.095 852.5 854.1775Z\")}\n.ef-light.ef-lights-off #ef-room-dark{opacity:1;fill:#30323a}\n.ef-light.ef-lights-off[data-time=night] #ef-room-dark{fill:#101216}\n.ef-light.ef-lights-off .ef-sash{stroke:#babec6 !important;opacity:.88}\n.ef-light.ef-lights-off[data-time=night] .ef-sash{stroke:#2b2e35 !important;opacity:.38}\n.ef-light.ef-lights-off .ef-sash2{stroke:#cfc8bc !important}\n.ef-light.ef-lights-off[data-time=night] .ef-sash2{stroke:#2b2e35 !important}\n.ef.ef-light.ef-lights-off .ef-warm-bead{display:none}\n.ef-light.ef-lights-off #ef-pane-reveal stop:first-child{stop-color:#222429}\n.ef-light.ef-lights-off[data-time=night] #ef-pane-reveal stop:first-child{stop-color:#0d0f12}\n.ef-light.ef-lights-off #ef-pane-reveal stop:nth-child(2){stop-color:#40434a}\n.ef-light.ef-lights-off[data-time=night] #ef-pane-reveal stop:nth-child(2){stop-color:#16181d}\n.ef-light.ef-lights-off #ef-pane-reveal stop:last-child{stop-color:#55575e}\n.ef-light.ef-lights-off[data-time=night] #ef-pane-reveal stop:last-child{stop-color:#1c1e24}\n.ef-light.ef-lights-off:not([data-time=night]) [fill=\"#141414\"]{fill:#7a7b79}\n.ef-light.ef-lights-off:not([data-time=night]) [fill=\"#0c0c0c\"]{fill:#727472}\n.ef{--ef-b1-body-top:#2b2d31;--ef-b1-body-rim:#585b61;--ef-b1-body-side:#161616;--ef-b2-body-top:#2d2f33;--ef-b2-body-rim:#5a5d63;--ef-b2-body-side:#18191b}\n.ef-light{--ef-b1-body-top:#d3d7df;--ef-b1-body-rim:#e3e6eb;--ef-b1-body-side:#737988;--ef-b2-body-top:#b4b8c1;--ef-b2-body-rim:#c9ccd3;--ef-b2-body-side:#5d6270}\n@supports (color:color-mix(in srgb,red,blue 10%)){\n.ef-light #ef-b1-body{--ef-b1-body-side:color-mix(in srgb,#626674,#585f74 calc(var(--ef-darkness,0)*100%))}\n.ef-light{--ef-plinth-end:color-mix(in srgb,#6c6e74,#474a52 calc(var(--ef-darkness,0)*100%));--ef-plinth-shade:color-mix(in srgb,#606268,#41444d calc(var(--ef-darkness,0)*100%));--ef-plinth-shadow:color-mix(in srgb,#585a60,#3a3d46 calc(var(--ef-darkness,0)*100%));--ef-plinth-mid:color-mix(in srgb,#6e7076,#474a52 calc(var(--ef-darkness,0)*100%));--ef-plinth-jamb:color-mix(in srgb,#5c5f68,#363942 calc(var(--ef-darkness,0)*100%));--ef-plinth-side:color-mix(in srgb,#6c707a,#41444d calc(var(--ef-darkness,0)*100%));\n  --ef-slab-near:color-mix(in srgb,#c5cbd8,#90a0cf calc(var(--ef-darkness,0)*100%));--ef-slab-mid:color-mix(in srgb,#e0e6f3,#b4c4eb calc(var(--ef-darkness,0)*100%));--ef-slab-far:color-mix(in srgb,#dfe6f5,#a9bce8 calc(var(--ef-darkness,0)*100%));\n  --ef-window-1:color-mix(in srgb,#ecd3a0,#fad082 calc(var(--ef-darkness,0)*100%));--ef-window-2:color-mix(in srgb,#d9b77c,#eba758 calc(var(--ef-darkness,0)*100%));--ef-window-mirror:color-mix(in srgb,#f5e1c8,#ffe2ba calc(var(--ef-darkness,0)*100%));\n  --ef-b1-face-1:color-mix(in srgb,#dfe1e6,#ced2e2 calc(var(--ef-darkness,0)*100%));--ef-b1-face-2:color-mix(in srgb,#cfd2da,#bcc1d5 calc(var(--ef-darkness,0)*100%));--ef-b2-face-1:color-mix(in srgb,#2e3037,#30333e calc(var(--ef-darkness,0)*100%));--ef-b2-face-2:color-mix(in srgb,#1b1d23,#1d1f29 calc(var(--ef-darkness,0)*100%));--ef-b2-mirror:color-mix(in srgb,#3d404c,#363a48 calc(var(--ef-darkness,0)*100%))}\n.ef-light.ef-lights-off:not([data-time=night]){--ef-window-1:#908e87;--ef-window-2:#84827c;--ef-window-mirror:#898780}\n.ef-top{stroke:color-mix(in srgb,var(--ef-flow-color,var(--ef-source-color)) 80%,#fff)}\n.ef-light.ef-lights-off [fill=\"url(#ef-pane)\"]{fill:color-mix(in srgb,#30323a,#101216 calc(var(--ef-darkness,0)*100%))}\n.ef-light.ef-lights-off #ef-room-dark{fill:color-mix(in srgb,#30323a,#101216 calc(var(--ef-darkness,0)*100%))}\n.ef-light.ef-lights-off .ef-sash{stroke:color-mix(in srgb,#babec6,#2b2e35 calc(var(--ef-darkness,0)*100%)) !important;opacity:calc(.88 - .5 * var(--ef-darkness,0))}\n.ef-light.ef-lights-off .ef-sash2{stroke:color-mix(in srgb,#cfc8bc,#2b2e35 calc(var(--ef-darkness,0)*100%)) !important}\n.ef-light.ef-lights-off #ef-pane-reveal stop:first-child{stop-color:color-mix(in srgb,#222429,#0d0f12 calc(var(--ef-darkness,0)*100%))}\n.ef-light.ef-lights-off #ef-pane-reveal stop:nth-child(2){stop-color:color-mix(in srgb,#40434a,#16181d calc(var(--ef-darkness,0)*100%))}\n.ef-light.ef-lights-off #ef-pane-reveal stop:last-child{stop-color:color-mix(in srgb,#55575e,#1c1e24 calc(var(--ef-darkness,0)*100%))}\n.ef-pv-skylight{opacity:calc(1 - .90 * var(--ef-darkness,0))}\n.ef-pv-cell-detail{opacity:calc(.86 - .46 * var(--ef-darkness,0))}\n#ef-slab-right-tint stop:nth-child(2){stop-color:color-mix(in srgb,#d2dff6,#90aae3 calc(var(--ef-darkness,0)*100%))}\n#ef-slab-right-tint stop:nth-child(3){stop-color:color-mix(in srgb,#d8e4f8,#88a3e0 calc(var(--ef-darkness,0)*100%))}\n#ef-ground-sheen-r stop:nth-child(1){stop-color:color-mix(in srgb,#f4f7ff,#d6e3ff calc(var(--ef-darkness,0)*100%))}\n#ef-ground-sheen-r stop:nth-child(2){stop-color:color-mix(in srgb,#eef2fc,#ccd9fb calc(var(--ef-darkness,0)*100%))}\n#ef-window-mirror-a stop:nth-child(1){stop-color:color-mix(in srgb,#f6e2c4,#fbe0bc calc(var(--ef-darkness,0)*100%))}\n#ef-window-mirror-a stop:nth-child(2){stop-color:color-mix(in srgb,#f6e2c4,#fbe0bc calc(var(--ef-darkness,0)*100%))}\n#ef-window-mirror-a stop:nth-child(3){stop-color:color-mix(in srgb,#f6e2c4,#fbe0bc calc(var(--ef-darkness,0)*100%))}\n#ef-window-mirror-a stop:nth-child(4){stop-color:color-mix(in srgb,#f6e2c4,#fbe0bc calc(var(--ef-darkness,0)*100%))}\n#ef-window-mirror-b stop:nth-child(1){stop-color:color-mix(in srgb,#f6e2c4,#fbe0bc calc(var(--ef-darkness,0)*100%))}\n#ef-window-mirror-b stop:nth-child(2){stop-color:color-mix(in srgb,#f6e2c4,#fbe0bc calc(var(--ef-darkness,0)*100%))}\n#ef-window-mirror-b stop:nth-child(3){stop-color:color-mix(in srgb,#f6e2c4,#fbe0bc calc(var(--ef-darkness,0)*100%))}\n#ef-window-mirror-b stop:nth-child(4){stop-color:color-mix(in srgb,#f6e2c4,#fbe0bc calc(var(--ef-darkness,0)*100%))}\n#ef-window-mirror-c stop:nth-child(1){stop-color:color-mix(in srgb,#f6e2c4,#fbe0bc calc(var(--ef-darkness,0)*100%))}\n#ef-window-mirror-c stop:nth-child(2){stop-color:color-mix(in srgb,#f6e2c4,#fbe0bc calc(var(--ef-darkness,0)*100%))}\n#ef-window-mirror-c stop:nth-child(3){stop-color:color-mix(in srgb,#f6e2c4,#fbe0bc calc(var(--ef-darkness,0)*100%))}\n#ef-window-floor-pool stop:nth-child(1){stop-color:color-mix(in srgb,#f3e2c4,#fbddb0 calc(var(--ef-darkness,0)*100%))}\n#ef-window-floor-pool stop:nth-child(2){stop-color:color-mix(in srgb,#ecdcc2,#efc9a0 calc(var(--ef-darkness,0)*100%))}\n#ef-window-floor-pool stop:nth-child(3){stop-color:color-mix(in srgb,#dce1ec,#c4bccc calc(var(--ef-darkness,0)*100%))}\n#ef-floor-light-fade stop:nth-child(1){stop-color:color-mix(in srgb,#fbe7c6,#fff0d6 calc(var(--ef-darkness,0)*100%))}\n#ef-floor-light-fade stop:nth-child(2){stop-color:color-mix(in srgb,#fdebcd,#fff2da calc(var(--ef-darkness,0)*100%))}\n#ef-floor-light-fade stop:nth-child(3){stop-color:color-mix(in srgb,#fdebcd,#fff2da calc(var(--ef-darkness,0)*100%))}\n#ef-floor-light-fade stop:nth-child(4){stop-color:color-mix(in srgb,#f6e0bd,#f6dcb8 calc(var(--ef-darkness,0)*100%))}\n#ef-floor-light-fade stop:nth-child(5){stop-color:color-mix(in srgb,#f0dcbc,#f0d2b0 calc(var(--ef-darkness,0)*100%))}\n#ef-floor-light-fade stop:nth-child(6){stop-color:color-mix(in srgb,#e1cbb6,#e4bda2 calc(var(--ef-darkness,0)*100%))}\n#ef-floor-light-fade stop:nth-child(7){stop-color:color-mix(in srgb,#dce1ec,#d0c0d4 calc(var(--ef-darkness,0)*100%))}\n#ef-window-core-fade stop:nth-child(1){stop-color:color-mix(in srgb,#fdeccf,#ffebd0 calc(var(--ef-darkness,0)*100%))}\n#ef-window-core-fade stop:nth-child(2){stop-color:color-mix(in srgb,#fce6c4,#ffe6c6 calc(var(--ef-darkness,0)*100%))}\n#ef-window-core-fade stop:nth-child(3){stop-color:color-mix(in srgb,#fce6c4,#ffe6c6 calc(var(--ef-darkness,0)*100%))}\n#ef-window-core-fade stop:nth-child(4){stop-color:color-mix(in srgb,#eed6ba,#fbd0a2 calc(var(--ef-darkness,0)*100%))}\n#ef-window-core-fade stop:nth-child(5){stop-color:color-mix(in srgb,#e8d0b8,#f2c8a2 calc(var(--ef-darkness,0)*100%))}\n#ef-window-core-fade stop:nth-child(6){stop-color:color-mix(in srgb,#dce1ec,#d8c4d0 calc(var(--ef-darkness,0)*100%))}\n#ef-reflected-light stop:nth-child(1){stop-color:color-mix(in srgb,#fcf7f0,#fff4dc calc(var(--ef-darkness,0)*100%))}\n#ef-reflected-light stop:nth-child(2){stop-color:color-mix(in srgb,#f2eae0,#f8dcba calc(var(--ef-darkness,0)*100%))}\n#ef-reflected-light stop:nth-child(3){stop-color:color-mix(in srgb,#e6e0da,#e9c6a4 calc(var(--ef-darkness,0)*100%))}\n#ef-reflected-light stop:nth-child(4){stop-color:color-mix(in srgb,#dfe2ec,#dfb998 calc(var(--ef-darkness,0)*100%))}\n.ef-sash1{stroke:color-mix(in srgb,#babec6,#ffe3ae calc(var(--ef-darkness,0)*100%))}\n.ef-sash2{stroke:color-mix(in srgb,#cfc8bc,#ffe8b8 calc(var(--ef-darkness,0)*100%))}\n}\n.ef.ef-low :is([fill=\"url(#ef-stucco-relief)\"],[fill=\"url(#ef-render-grain)\"],[fill=\"url(#ef-polished-grain)\"],.ef-frost,.ef-reflection,.ef-garage-spill,.ef-pane-spill){display:none}\n.ef.ef-low :is([filter=\"url(#ef-floor-soft)\"],[filter=\"url(#ef-cast-shadow)\"],[filter=\"url(#ef-eave-penumbra)\"],[filter=\"url(#ef-wall-shadow)\"],[filter=\"url(#ef-ao-blur)\"],[filter=\"url(#ef-rim-shadow)\"],[filter=\"url(#ef-pane-inner-shade)\"]){display:none}\n.ef.ef-low :is([filter=\"url(#ef-contact-shadow)\"],[filter=\"url(#ef-array-shadow)\"]){filter:none}\n.ef.ef-low :is(#ef-b1-battery,#ef-b2-battery,#ef-ev-charger){filter:none}\n.ef.ef-low #ef-rain .ef-streaks path,.ef.ef-low #ef-snow circle{animation-play-state:paused!important}\n.ef.ef-low.ef-no-gl .ef-pulse{display:none}\n.ef.ef-low.ef-no-gl :is(.ef-p10,.ef-p25,.ef-p40,.ef-p51){display:inline}\n.ef.ef-low.ef-no-gl .ef-p10{opacity:.15}\n.ef.ef-low.ef-no-gl .ef-p25{opacity:.25}\n.ef.ef-low.ef-no-gl .ef-p40{opacity:.38}\n.ef.ef-low.ef-no-gl .ef-p51{opacity:.75}\n]]></style>\n<linearGradient id=\"ef-sky\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\">\n<stop offset=\"0\" stop-color=\"#536580\"/><stop offset=\".107\" stop-color=\"#43536b\"/><stop offset=\".213\" stop-color=\"#364357\"/>\n<stop offset=\".32\" stop-color=\"#2e3849\"/><stop offset=\".46\" stop-color=\"#242a35\"/><stop offset=\".57\" stop-color=\"#151618\"/>\n<stop offset=\".64\" stop-color=\"#101012\"/><stop offset=\".72\" stop-color=\"#17181a\"/><stop offset=\".82\" stop-color=\"#1b1c1e\"/>\n<stop offset=\"1\" stop-color=\"#161719\"/>\n</linearGradient>\n<linearGradient id=\"ef-clear-g\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#6f93bd\" stop-opacity=\".62\"/><stop offset=\".55\" stop-color=\"#5b7594\" stop-opacity=\".22\"/><stop offset=\"1\" stop-color=\"#5b7594\" stop-opacity=\"0\"/></linearGradient>\n<linearGradient id=\"ef-clear-deep\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#3f73c0\" stop-opacity=\".8\"/><stop offset=\".3\" stop-color=\"#5f8ccc\" stop-opacity=\".56\"/><stop offset=\".6\" stop-color=\"#7d9fcc\" stop-opacity=\".26\"/><stop offset=\"1\" stop-color=\"#7d9fcc\" stop-opacity=\"0\"/></linearGradient>\n<linearGradient id=\"ef-dusk-g\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#4b4f9a\" stop-opacity=\".1\"/><stop offset=\".22\" stop-color=\"#6a64b0\" stop-opacity=\".3\"/><stop offset=\".48\" stop-color=\"#b487b8\" stop-opacity=\".38\"/><stop offset=\".7\" stop-color=\"#ee9f92\" stop-opacity=\".42\"/><stop offset=\"1\" stop-color=\"#f3b48c\" stop-opacity=\"0\"/></linearGradient>\n<linearGradient id=\"ef-flash-g\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#dbe6ff\"/><stop offset=\".6\" stop-color=\"#dbe6ff\" stop-opacity=\".55\"/><stop offset=\"1\" stop-color=\"#dbe6ff\" stop-opacity=\"0\"/></linearGradient>\n<linearGradient id=\"ef-night-g\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#060b24\" stop-opacity=\".8\"/><stop offset=\".7\" stop-color=\"#0a0f2a\" stop-opacity=\".45\"/><stop offset=\"1\" stop-color=\"#0a0f2a\" stop-opacity=\"0\"/></linearGradient>\n<radialGradient id=\"ef-twilight-g\"><stop offset=\"0\" stop-color=\"#e49968\" stop-opacity=\".43\"/><stop offset=\".38\" stop-color=\"#c47b6b\" stop-opacity=\".26\"/><stop offset=\".72\" stop-color=\"#956780\" stop-opacity=\".12\"/><stop offset=\"1\" stop-color=\"#956780\" stop-opacity=\"0\"/></radialGradient>\n<radialGradient id=\"ef-c1\"><stop offset=\"0\" stop-color=\"#8b929a\" stop-opacity=\"1.00\"/><stop offset=\"0.25\" stop-color=\"#8b929a\" stop-opacity=\"0.75\"/><stop offset=\"0.5\" stop-color=\"#8b929a\" stop-opacity=\"0.50\"/><stop offset=\"0.75\" stop-color=\"#8b929a\" stop-opacity=\"0.17\"/><stop offset=\"0.9\" stop-color=\"#8b929a\" stop-opacity=\"0.04\"/><stop offset=\"1\" stop-color=\"#8b929a\" stop-opacity=\"0.00\"/></radialGradient><radialGradient id=\"ef-c2\"><stop offset=\"0\" stop-color=\"#d6dbdf\" stop-opacity=\"1.00\"/><stop offset=\"0.25\" stop-color=\"#d6dbdf\" stop-opacity=\"0.75\"/><stop offset=\"0.5\" stop-color=\"#d6dbdf\" stop-opacity=\"0.50\"/><stop offset=\"0.75\" stop-color=\"#d6dbdf\" stop-opacity=\"0.17\"/><stop offset=\"0.9\" stop-color=\"#d6dbdf\" stop-opacity=\"0.04\"/><stop offset=\"1\" stop-color=\"#d6dbdf\" stop-opacity=\"0.00\"/></radialGradient><radialGradient id=\"ef-c3\"><stop offset=\"0\" stop-color=\"#80878f\" stop-opacity=\"1.00\"/><stop offset=\"0.25\" stop-color=\"#80878f\" stop-opacity=\"0.72\"/><stop offset=\"0.5\" stop-color=\"#80878f\" stop-opacity=\"0.45\"/><stop offset=\"0.75\" stop-color=\"#80878f\" stop-opacity=\"0.15\"/><stop offset=\"0.9\" stop-color=\"#80878f\" stop-opacity=\"0.04\"/><stop offset=\"1\" stop-color=\"#80878f\" stop-opacity=\"0.00\"/></radialGradient><radialGradient id=\"ef-c4\"><stop offset=\"0\" stop-color=\"#c9cac4\" stop-opacity=\"1.00\"/><stop offset=\"0.25\" stop-color=\"#c9cac4\" stop-opacity=\"0.71\"/><stop offset=\"0.5\" stop-color=\"#c9cac4\" stop-opacity=\"0.42\"/><stop offset=\"0.75\" stop-color=\"#c9cac4\" stop-opacity=\"0.14\"/><stop offset=\"0.9\" stop-color=\"#c9cac4\" stop-opacity=\"0.03\"/><stop offset=\"1\" stop-color=\"#c9cac4\" stop-opacity=\"0.00\"/></radialGradient>\n<radialGradient id=\"ef-c5\"><stop offset=\"0\" stop-color=\"#a2a9b0\" stop-opacity=\"1.00\"/><stop offset=\"0.25\" stop-color=\"#a2a9b0\" stop-opacity=\"0.78\"/><stop offset=\"0.5\" stop-color=\"#a2a9b0\" stop-opacity=\"0.55\"/><stop offset=\"0.75\" stop-color=\"#a2a9b0\" stop-opacity=\"0.18\"/><stop offset=\"0.9\" stop-color=\"#a2a9b0\" stop-opacity=\"0.04\"/><stop offset=\"1\" stop-color=\"#a2a9b0\" stop-opacity=\"0.00\"/></radialGradient><radialGradient id=\"ef-c6\"><stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\"1.00\"/><stop offset=\"0.25\" stop-color=\"#ffffff\" stop-opacity=\"0.70\"/><stop offset=\"0.5\" stop-color=\"#ffffff\" stop-opacity=\"0.40\"/><stop offset=\"0.75\" stop-color=\"#ffffff\" stop-opacity=\"0.13\"/><stop offset=\"0.9\" stop-color=\"#ffffff\" stop-opacity=\"0.03\"/><stop offset=\"1\" stop-color=\"#ffffff\" stop-opacity=\"0.00\"/></radialGradient><radialGradient id=\"ef-c7\"><stop offset=\"0\" stop-color=\"#fff1cc\" stop-opacity=\"1.00\"/><stop offset=\"0.25\" stop-color=\"#fff1cc\" stop-opacity=\"0.68\"/><stop offset=\"0.5\" stop-color=\"#fff1cc\" stop-opacity=\"0.35\"/><stop offset=\"0.75\" stop-color=\"#fff1cc\" stop-opacity=\"0.12\"/><stop offset=\"0.9\" stop-color=\"#fff1cc\" stop-opacity=\"0.03\"/><stop offset=\"1\" stop-color=\"#fff1cc\" stop-opacity=\"0.00\"/></radialGradient>\n<linearGradient id=\"ef-sh-g0\" gradientUnits=\"userSpaceOnUse\" x1=\"290\" y1=\"1071\" x2=\"249.2\" y2=\"1185.8\"><stop offset=\"0\" stop-opacity=\".4\"/><stop offset=\".3\" stop-opacity=\".22\"/><stop offset=\".65\" stop-opacity=\".07\"/><stop offset=\"1\" stop-opacity=\"0\"/></linearGradient><linearGradient id=\"ef-sh-f0\" gradientUnits=\"userSpaceOnUse\" x1=\"290\" y1=\"1071\" x2=\"323\" y2=\"1201.7\"><stop offset=\"0\" stop-opacity=\".4\"/><stop offset=\".3\" stop-opacity=\".22\"/><stop offset=\".65\" stop-opacity=\".07\"/><stop offset=\"1\" stop-opacity=\"0\"/></linearGradient><linearGradient id=\"ef-sh-g1\" gradientUnits=\"userSpaceOnUse\" x1=\"290\" y1=\"1071\" x2=\"252.4\" y2=\"1177\"><stop offset=\"0\" stop-opacity=\".4\"/><stop offset=\".3\" stop-opacity=\".22\"/><stop offset=\".65\" stop-opacity=\".07\"/><stop offset=\"1\" stop-opacity=\"0\"/></linearGradient><linearGradient id=\"ef-sh-f1\" gradientUnits=\"userSpaceOnUse\" x1=\"290\" y1=\"1071\" x2=\"324.7\" y2=\"1208.4\"><stop offset=\"0\" stop-opacity=\".4\"/><stop offset=\".3\" stop-opacity=\".22\"/><stop offset=\".65\" stop-opacity=\".07\"/><stop offset=\"1\" stop-opacity=\"0\"/></linearGradient><linearGradient id=\"ef-sh-g2\" gradientUnits=\"userSpaceOnUse\" x1=\"290\" y1=\"1071\" x2=\"255.7\" y2=\"1167.5\"><stop offset=\"0\" stop-opacity=\".4\"/><stop offset=\".3\" stop-opacity=\".22\"/><stop offset=\".65\" stop-opacity=\".07\"/><stop offset=\"1\" stop-opacity=\"0\"/></linearGradient><linearGradient id=\"ef-sh-f2\" gradientUnits=\"userSpaceOnUse\" x1=\"290\" y1=\"1071\" x2=\"326.5\" y2=\"1215.5\"><stop offset=\"0\" stop-opacity=\".4\"/><stop offset=\".3\" stop-opacity=\".22\"/><stop offset=\".65\" stop-opacity=\".07\"/><stop offset=\"1\" stop-opacity=\"0\"/></linearGradient>\n<radialGradient id=\"ef-sun-disc\"><stop offset=\".55\" stop-color=\"#fffae6\"/><stop offset=\".9\" stop-color=\"#fff0c4\"/><stop offset=\"1\" stop-color=\"#ffe3a4\"/></radialGradient>\n<radialGradient id=\"ef-moon-disc\" cx=\".36\" cy=\".3\" r=\".71\"><stop offset=\"0\" stop-color=\"#f2f3eb\"/><stop offset=\".74\" stop-color=\"#d4d9dc\"/><stop offset=\"1\" stop-color=\"#a7b3c2\"/></radialGradient>\n<clipPath id=\"ef-moon-lit\"><path id=\"ef-moon-phase\"/></clipPath>\n<radialGradient id=\"ef-xmas-warm\"><stop offset=\"0\" stop-color=\"#ffd58a\" stop-opacity=\".9\"/><stop offset=\".3\" stop-color=\"#ffc061\" stop-opacity=\".32\"/><stop offset=\"1\" stop-color=\"#ffb347\" stop-opacity=\"0\"/></radialGradient>\n<linearGradient id=\"ef-xmas-wash\" gradientUnits=\"userSpaceOnUse\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"46\"><stop offset=\"0\" stop-color=\"#ffbe62\" stop-opacity=\".55\"/><stop offset=\"1\" stop-color=\"#ffbe62\" stop-opacity=\"0\"/></linearGradient>\n<linearGradient id=\"ef-pv-silicon\" x1=\"0\" y1=\"1\" x2=\".85\" y2=\"0\">\n  <stop style=\"stop-color:var(--ef-glass-3,#090b0e)\"/>\n  <stop offset=\".52\" style=\"stop-color:var(--ef-glass-2,#111419)\"/>\n  <stop offset=\"1\" style=\"stop-color:var(--ef-glass-1,#191e25)\"/>\n</linearGradient>\n<linearGradient id=\"ef-pv-skylight\" x1=\".08\" y1=\".13\" x2=\".92\" y2=\".81\">\n  <stop stop-color=\"#7794b6\" stop-opacity=\".035\"/>\n  <stop offset=\".24\" stop-color=\"#819ab9\" stop-opacity=\".12\"/>\n  <stop offset=\".44\" stop-color=\"#7b98c0\" stop-opacity=\".21\"/>\n  <stop offset=\".61\" stop-color=\"#56739b\" stop-opacity=\".10\"/>\n  <stop offset=\"1\" stop-color=\"#243953\" stop-opacity=\".025\"/>\n</linearGradient>\n<linearGradient id=\"ef-pv-satin\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\".8\">\n  <stop stop-color=\"#202326\"/><stop offset=\".58\" stop-color=\"#191b1e\"/><stop offset=\"1\" stop-color=\"#111315\"/>\n</linearGradient>\n<g id=\"ef-pv-cell-bank\" fill=\"none\">\n  <path d=\"M2.6 .35v72.8 M7.75 .35v72.8 M12.9 .35v72.8 M18.1 .35v72.8 M23.25 .35v72.8 M28.4 .35v72.8\n           M33.6 .35v72.8 M38.75 .35v72.8 M43.9 .35v72.8 M49.1 .35v72.8 M54.25 .35v72.8 M59.4 .35v72.8\n           M64.6 .35v72.8 M69.75 .35v72.8 M74.9 .35v72.8 M80.1 .35v72.8 M85.25 .35v72.8 M90.4 .35v72.8\"\n        stroke=\"#a8b3c5\" stroke-width=\".44\" stroke-opacity=\".26\" stroke-dasharray=\"11.55 .7\"/>\n  <path d=\"M15.5 0v73.5 M31 0v73.5 M46.5 0v73.5 M62 0v73.5 M77.5 0v73.5\n           M0 12.25h93 M0 24.5h93 M0 36.75h93 M0 49h93 M0 61.25h93\"\n        stroke=\"#020305\" stroke-width=\".64\" stroke-opacity=\".60\"/>\n</g>\n<g id=\"ef-pv-module\">\n  <g class=\"ef-pv-cell-detail\">\n    <use href=\"#ef-pv-cell-bank\" x=\"3.5\" y=\"3.7\"/>\n    <use href=\"#ef-pv-cell-bank\" x=\"3.5\" y=\"78.8\"/>\n  </g>\n  <path d=\"M3.5 78h93\" stroke=\"#090b10\" stroke-width=\".9\"/>\n  <path d=\"M0 0h100v156H0Z M2.35 2.6h95.3v150.8H2.35Z\"\n        fill=\"url(#ef-pv-satin)\" fill-rule=\"evenodd\"/>\n  <path d=\"M.6 155.25h98.7V.7\" fill=\"none\" stroke=\"#050608\" stroke-width=\"1.35\"/>\n  <path d=\"M2.35 153.4V2.6h95.3\" fill=\"none\" stroke=\"#030405\" stroke-opacity=\".85\" stroke-width=\".72\"/>\n</g>\n<g id=\"ef-pv-row\">\n  <use href=\"#ef-pv-module\"/><use href=\"#ef-pv-module\" x=\"100\"/><use href=\"#ef-pv-module\" x=\"200\"/>\n  <use href=\"#ef-pv-module\" x=\"300\"/><use href=\"#ef-pv-module\" x=\"400\"/><use href=\"#ef-pv-module\" x=\"500\"/>\n</g>\n<g id=\"ef-pv-field\">\n  <rect width=\"600\" height=\"624\" fill=\"url(#ef-pv-silicon)\"/>\n  <rect class=\"ef-pv-skylight\" width=\"600\" height=\"624\" fill=\"url(#ef-pv-skylight)\"/>\n  <use href=\"#ef-pv-row\"/><use href=\"#ef-pv-row\" y=\"156\"/><use href=\"#ef-pv-row\" y=\"312\"/><use href=\"#ef-pv-row\" y=\"468\"/>\n</g>\n<radialGradient id=\"ef-slab\" cx=\".47\" cy=\".13\" r=\".94\">\n  <stop stop-color=\"var(--ef-slab-near,#b8b8bd)\"/><stop offset=\".56\" stop-color=\"var(--ef-slab-mid,#d3d5df)\"/>\n  <stop offset=\"1\" stop-color=\"var(--ef-slab-far,#e2e7f2)\"/>\n</radialGradient>\n<linearGradient id=\"ef-slab-right-tint\" x1=\".25\" y1=\".2\" x2=\"1\" y2=\".85\">\n  <stop offset=\"0\" stop-color=\"#89a2de\" stop-opacity=\"0\"/>\n  <stop offset=\".55\" stop-color=\"#d2dff6\" style=\"stop-opacity:calc(.08 + .18 * var(--ef-darkness,0))\"/>\n  <stop offset=\"1\" stop-color=\"#d8e4f8\" style=\"stop-opacity:calc(.10 + .26 * var(--ef-darkness,0))\"/>\n</linearGradient>\n<radialGradient id=\"ef-ground-sheen-r\" cx=\".5\" cy=\".5\" r=\".5\">\n  <stop offset=\"0\" stop-color=\"#f4f7ff\" style=\"stop-opacity:calc(.14 + .16 * var(--ef-darkness,0))\"/>\n  <stop offset=\".55\" stop-color=\"#eef2fc\" style=\"stop-opacity:calc(.06 + .07 * var(--ef-darkness,0))\"/>\n  <stop offset=\"1\" stop-color=\"#d6e3ff\" stop-opacity=\"0\"/>\n</radialGradient>\n<radialGradient id=\"ef-corner-shadow-tail\" cx=\".38\" cy=\".5\" r=\".62\">\n  <stop offset=\"0\" stop-color=\"#2c3552\" stop-opacity=\".26\"/>\n  <stop offset=\".52\" stop-color=\"#353f5e\" stop-opacity=\".13\"/>\n  <stop offset=\"1\" stop-color=\"#404b6a\" stop-opacity=\"0\"/>\n</radialGradient>\n<radialGradient id=\"ef-slab-shade\">\n  <stop stop-color=\"#2c3348\" stop-opacity=\".22\"/><stop offset=\".55\" stop-color=\"#353d54\" stop-opacity=\".13\"/>\n  <stop offset=\"1\" stop-color=\"#404860\" stop-opacity=\"0\"/>\n</radialGradient>\n<filter id=\"ef-floor-soft\" filterUnits=\"userSpaceOnUse\" x=\"-60\" y=\"866\" width=\"1100\" height=\"350\"><feGaussianBlur stdDeviation=\"19\"/></filter>\n<filter id=\"ef-polished-reflection\" filterUnits=\"userSpaceOnUse\" x=\"-90\" y=\"859\" width=\"1140\" height=\"400\" color-interpolation-filters=\"sRGB\">\n  <feTurbulence type=\"fractalNoise\" baseFrequency=\".028 .33\" numOctaves=\"2\" seed=\"8\" result=\"grain\"/>\n  <feColorMatrix in=\"grain\" type=\"matrix\" values=\"0 0 0 0 1   0 0 0 0 1   0 0 0 0 1   .08 .16 .08 0 .82\" result=\"roughness\"/>\n  <feComposite in=\"SourceGraphic\" in2=\"roughness\" operator=\"in\"/>\n</filter>\n<linearGradient id=\"ef-window-mirror-a\" gradientUnits=\"userSpaceOnUse\" x1=\"0\" y1=\"1230\" x2=\"0\" y2=\"1362\" gradientTransform=\"matrix(1 -.2173 0 1 0 0)\"><stop offset=\"0\" stop-color=\"#f6e2c4\" stop-opacity=\".5\"/><stop offset=\".35\" stop-color=\"#f6e2c4\" stop-opacity=\".2\"/><stop offset=\".65\" stop-color=\"#f6e2c4\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#f6e2c4\" stop-opacity=\"0\"/></linearGradient>\n<linearGradient id=\"ef-window-mirror-b\" gradientUnits=\"userSpaceOnUse\" x1=\"0\" y1=\"1230\" x2=\"0\" y2=\"1362\" gradientTransform=\"matrix(1 -.2173 0 1 0 0)\"><stop offset=\"0\" stop-color=\"#f6e2c4\" stop-opacity=\".26\"/><stop offset=\".4\" stop-color=\"#f6e2c4\" stop-opacity=\".17\"/><stop offset=\".8\" stop-color=\"#f6e2c4\" stop-opacity=\".04\"/><stop offset=\"1\" stop-color=\"#f6e2c4\" stop-opacity=\"0\"/></linearGradient>\n<linearGradient id=\"ef-window-mirror-c\" gradientUnits=\"userSpaceOnUse\" x1=\"0\" y1=\"1230\" x2=\"0\" y2=\"1362\" gradientTransform=\"matrix(1 -.2173 0 1 0 0)\"><stop offset=\"0\" stop-color=\"#f6e2c4\" stop-opacity=\".16\"/><stop offset=\".5\" stop-color=\"#f6e2c4\" stop-opacity=\".1\"/><stop offset=\"1\" stop-color=\"#f6e2c4\" stop-opacity=\"0\"/></linearGradient>\n<filter id=\"ef-pane-mirror-a\" x=\"-30%\" y=\"-30%\" width=\"160%\" height=\"160%\"><feGaussianBlur stdDeviation=\"6 9\"/></filter>\n<filter id=\"ef-pane-mirror-b\" x=\"-40%\" y=\"-40%\" width=\"180%\" height=\"180%\"><feGaussianBlur stdDeviation=\"12 18\"/></filter>\n<filter id=\"ef-pane-mirror-c\" x=\"-50%\" y=\"-50%\" width=\"200%\" height=\"200%\"><feGaussianBlur stdDeviation=\"22 34\"/></filter>\n<filter id=\"ef-spill-blur-a\" x=\"-50%\" y=\"-50%\" width=\"200%\" height=\"200%\"><feGaussianBlur stdDeviation=\"5 6\"/></filter>\n<filter id=\"ef-spill-blur-b\" x=\"-50%\" y=\"-50%\" width=\"200%\" height=\"200%\"><feGaussianBlur stdDeviation=\"11 13\"/></filter>\n<filter id=\"ef-spill-blur-c\" x=\"-50%\" y=\"-50%\" width=\"200%\" height=\"200%\"><feGaussianBlur stdDeviation=\"20 24\"/></filter>\n<linearGradient id=\"ef-window-dark-a\" gradientUnits=\"userSpaceOnUse\" x1=\"0\" y1=\"1230\" x2=\"0\" y2=\"1362\" gradientTransform=\"matrix(1 -.2173 0 1 0 0)\"><stop offset=\"0\" style=\"stop-color:var(--ef-window-mirror,#cfccc3)\" stop-opacity=\".9\"/><stop offset=\".35\" style=\"stop-color:var(--ef-window-mirror,#cfccc3)\" stop-opacity=\".36\"/><stop offset=\".65\" style=\"stop-color:var(--ef-window-mirror,#cfccc3)\" stop-opacity=\"0\"/><stop offset=\"1\" style=\"stop-color:var(--ef-window-mirror,#cfccc3)\" stop-opacity=\"0\"/></linearGradient>\n<linearGradient id=\"ef-window-dark-b\" gradientUnits=\"userSpaceOnUse\" x1=\"0\" y1=\"1230\" x2=\"0\" y2=\"1362\" gradientTransform=\"matrix(1 -.2173 0 1 0 0)\"><stop offset=\"0\" style=\"stop-color:var(--ef-window-mirror,#cfccc3)\" stop-opacity=\".5\"/><stop offset=\".4\" style=\"stop-color:var(--ef-window-mirror,#cfccc3)\" stop-opacity=\".34\"/><stop offset=\".8\" style=\"stop-color:var(--ef-window-mirror,#cfccc3)\" stop-opacity=\".07\"/><stop offset=\"1\" style=\"stop-color:var(--ef-window-mirror,#cfccc3)\" stop-opacity=\"0\"/></linearGradient>\n<linearGradient id=\"ef-window-dark-c\" gradientUnits=\"userSpaceOnUse\" x1=\"0\" y1=\"1230\" x2=\"0\" y2=\"1362\" gradientTransform=\"matrix(1 -.2173 0 1 0 0)\"><stop offset=\"0\" style=\"stop-color:var(--ef-window-mirror,#cfccc3)\" stop-opacity=\".3\"/><stop offset=\".5\" style=\"stop-color:var(--ef-window-mirror,#cfccc3)\" stop-opacity=\".2\"/><stop offset=\"1\" style=\"stop-color:var(--ef-window-mirror,#cfccc3)\" stop-opacity=\"0\"/></linearGradient>\n<filter id=\"ef-pane-floor-blur\" x=\"-50%\" y=\"-30%\" width=\"200%\" height=\"165%\"><feGaussianBlur stdDeviation=\"12 14\"/></filter>\n<filter id=\"ef-pane-floor-core-blur\" x=\"-50%\" y=\"-30%\" width=\"200%\" height=\"165%\"><feGaussianBlur stdDeviation=\"11 10\"/></filter>\n<filter id=\"ef-pane-inner-shade\" x=\"-30%\" y=\"-30%\" width=\"160%\" height=\"160%\"><feGaussianBlur stdDeviation=\"2.6\"/></filter>\n<radialGradient id=\"ef-window-floor-pool\" cx=\".5\" cy=\".5\" r=\".5\">\n  <stop offset=\"0\" stop-color=\"#f3e2c4\" stop-opacity=\".70\"/>\n  <stop offset=\".50\" stop-color=\"#ecdcc2\" stop-opacity=\".36\"/>\n  <stop offset=\"1\" stop-color=\"#dce1ec\" stop-opacity=\"0\"/>\n</radialGradient>\n<linearGradient id=\"ef-floor-light-fade\" gradientUnits=\"userSpaceOnUse\" x1=\"0\" y1=\"1130\" x2=\"0\" y2=\"1370\" gradientTransform=\"matrix(1 -.2173 0 1 0 0)\">\n  <stop offset=\"0\" stop-color=\"#fbe7c6\" stop-opacity=\"0\"/>\n  <stop offset=\".02\" stop-color=\"#fdebcd\" stop-opacity=\".3\"/>\n  <stop offset=\".12\" stop-color=\"#fdebcd\" stop-opacity=\"1\"/>\n  <stop offset=\".42\" stop-color=\"#f6e0bd\" stop-opacity=\".78\"/>\n  <stop offset=\".64\" stop-color=\"#f0dcbc\" stop-opacity=\".68\"/>\n  <stop offset=\".84\" stop-color=\"#e1cbb6\" stop-opacity=\".30\"/>\n  <stop offset=\"1\" stop-color=\"#dce1ec\" stop-opacity=\"0\"/>\n</linearGradient>\n<linearGradient id=\"ef-window-core-fade\" gradientUnits=\"userSpaceOnUse\" x1=\"0\" y1=\"1130\" x2=\"0\" y2=\"1348\" gradientTransform=\"matrix(1 -.2173 0 1 0 0)\">\n  <stop offset=\"0\" stop-color=\"#fdeccf\" stop-opacity=\"0\"/>\n  <stop offset=\".05\" stop-color=\"#fce6c4\" stop-opacity=\".12\"/>\n  <stop offset=\".16\" stop-color=\"#fce6c4\" stop-opacity=\"1\"/>\n  <stop offset=\".46\" stop-color=\"#eed6ba\" stop-opacity=\".64\"/>\n  <stop offset=\".76\" stop-color=\"#e8d0b8\" stop-opacity=\".48\"/>\n  <stop offset=\"1\" stop-color=\"#dce1ec\" stop-opacity=\"0\"/>\n</linearGradient>\n<radialGradient id=\"ef-reflected-light\">\n  <stop stop-color=\"#fcf7f0\" stop-opacity=\".98\"/>\n  <stop offset=\".26\" stop-color=\"#f2eae0\" stop-opacity=\".88\"/>\n  <stop offset=\".60\" stop-color=\"#e6e0da\" stop-opacity=\".46\"/>\n  <stop offset=\"1\" stop-color=\"#dfe2ec\" stop-opacity=\"0\"/>\n</radialGradient>\n<path id=\"ef-pv-apertures\" d=\"M2.35 2.6h95.3v150.8h-95.3Z M102.35 2.6h95.3v150.8h-95.3Z M202.35 2.6h95.3v150.8h-95.3Z M302.35 2.6h95.3v150.8h-95.3Z M402.35 2.6h95.3v150.8h-95.3Z M502.35 2.6h95.3v150.8h-95.3Z\n  M2.35 158.6h95.3v150.8h-95.3Z M102.35 158.6h95.3v150.8h-95.3Z M202.35 158.6h95.3v150.8h-95.3Z M302.35 158.6h95.3v150.8h-95.3Z M402.35 158.6h95.3v150.8h-95.3Z M502.35 158.6h95.3v150.8h-95.3Z\n  M2.35 314.6h95.3v150.8h-95.3Z M102.35 314.6h95.3v150.8h-95.3Z M202.35 314.6h95.3v150.8h-95.3Z M302.35 314.6h95.3v150.8h-95.3Z M402.35 314.6h95.3v150.8h-95.3Z M502.35 314.6h95.3v150.8h-95.3Z\n  M2.35 470.6h95.3v150.8h-95.3Z M102.35 470.6h95.3v150.8h-95.3Z M202.35 470.6h95.3v150.8h-95.3Z M302.35 470.6h95.3v150.8h-95.3Z M402.35 470.6h95.3v150.8h-95.3Z M502.35 470.6h95.3v150.8h-95.3Z\"/>\n<clipPath id=\"ef-pv-glass\"><use href=\"#ef-pv-apertures\" transform=\"matrix(1 -.215 1 1.33 147 522) scale(0.995 0.2675)\"/></clipPath>\n<linearGradient id=\"ef-pv-residue-g\" gradientUnits=\"userSpaceOnUse\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"156\" spreadMethod=\"repeat\">\n  <stop offset=\"0\" stop-color=\"#eef2f7\" stop-opacity=\".6\"/><stop offset=\".1\" stop-color=\"#eef2f7\" stop-opacity=\"0\"/>\n  <stop offset=\".62\" stop-color=\"#eef2f7\" stop-opacity=\"0\"/><stop offset=\".86\" stop-color=\"#eef2f7\" stop-opacity=\".55\"/>\n  <stop offset=\".983\" stop-color=\"#eef2f7\" stop-opacity=\".95\"/><stop offset=\"1\" stop-color=\"#eef2f7\" stop-opacity=\".95\"/>\n</linearGradient>\n<g id=\"ef-pv-residue\">\n  <use href=\"#ef-pv-apertures\" fill=\"#f4f7fb\" opacity=\".06\"/>\n  <g fill=\"url(#ef-pv-residue-g)\"><rect x=\"2.4\" y=\"2.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.2\"/><rect x=\"102.3\" y=\"2.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.2\"/><rect x=\"202.3\" y=\"2.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.3\"/><rect x=\"302.4\" y=\"2.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.2\"/><rect x=\"402.4\" y=\"2.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.2\"/><rect x=\"502.4\" y=\"2.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.3\"/><rect x=\"2.4\" y=\"158.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.3\"/><rect x=\"102.3\" y=\"158.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.3\"/><rect x=\"202.3\" y=\"158.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.2\"/><rect x=\"302.4\" y=\"158.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.2\"/><rect x=\"402.4\" y=\"158.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.2\"/><rect x=\"502.4\" y=\"158.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.1\"/><rect x=\"2.4\" y=\"314.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.2\"/><rect x=\"102.3\" y=\"314.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.2\"/><rect x=\"202.3\" y=\"314.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.3\"/><rect x=\"302.4\" y=\"314.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.3\"/><rect x=\"402.4\" y=\"314.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.2\"/><rect x=\"502.4\" y=\"314.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.2\"/><rect x=\"2.4\" y=\"470.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.3\"/><rect x=\"102.3\" y=\"470.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.2\"/><rect x=\"202.3\" y=\"470.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.3\"/><rect x=\"302.4\" y=\"470.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.2\"/><rect x=\"402.4\" y=\"470.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.2\"/><rect x=\"502.4\" y=\"470.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.3\"/></g>\n  <g stroke=\"#f4f7fb\" stroke-linecap=\"round\"><path d=\"M29.1 63.1h0M361.8 73.4h0M214.6 97.9h0M301.8 193.3h0M115.1 156.4h0M376.5 7.9h0M134.6 174.5h0M546.1 101.7h0M378.1 233.4h0M480.1 279.3h0M221.9 407.3h0M186.8 566.6h0M132.4 409.5h0M442.3 230.3h0M133.9 37.8h0M340.2 601.2h0M201.4 171.7h0M537.8 54.5h0M592.6 234.8h0M193.2 243.4h0M283 455.1h0M545.7 468.9h0M350.1 565.8h0M188.3 124.5h0M544.8 583.2h0M240.1 136.8h0M479.6 240.7h0M393.9 149.3h0M522.9 563.2h0M342.8 112.5h0M491.6 526.6h0M51.1 169.4h0M472.4 260.5h0M24.2 258.2h0M65 246.4h0M391.7 9.7h0M512.2 525.6h0M121.2 455.5h0M80.3 392.8h0M109.2 251.4h0M21.3 614.2h0M459 511.1h0M395.5 379.3h0M157.4 119h0M153.3 336.1h0M590.1 321.9h0M464.9 86.5h0M174 558.1h0M454 227.1h0M112.6 341.7h0M272.8 252.1h0M247.6 22.5h0M202.4 83.5h0M340.5 207.9h0M242.3 310.5h0M282.1 257.1h0M541.5 328.1h0M193.1 35.9h0M76.2 279.1h0M326.8 409.2h0M526.3 621.6h0M389.1 263.4h0M540.4 63.1h0M75.8 335.3h0M29.4 21.3h0M319.7 148.5h0M389.5 191.8h0M399.6 173.6h0M264.4 329.5h0M148.6 175h0M590.7 22.8h0M555.8 311.9h0M40.2 483.6h0M310 315.5h0M68.8 272.1h0M364.5 379.3h0M45.2 564.5h0M298.1 410.6h0M88.2 284.3h0M581.1 423.5h0M178.2 75.7h0M251.3 55.3h0M218.9 211h0M288.2 250.1h0M516.2 128.8h0M311.3 461.8h0M93.5 582.7h0M14.2 201.7h0M308.3 81.1h0M188.1 264.9h0M232.4 538.9h0M63.2 231.7h0M447.3 301.3h0M484 606.9h0M334.6 221.1h0M571.3 540.4h0M468.9 162.9h0M444.7 564.7h0M287.1 161.3h0M461.8 391h0M166.6 516.4h0M481.1 425.7h0M91.3 121.3h0M155.9 138.4h0M188.8 445.9h0M493.3 100.9h0M548.8 459.3h0M591.5 509.1h0M372.5 257.9h0\" stroke-width=\"1.6\" opacity=\".35\"/><path d=\"M430.6 157.6h0M265.9 416.1h0M360.2 398.5h0M439.6 149.8h0M365.4 451.5h0M255.4 388.5h0M213 211.7h0M445.9 521.9h0M254.9 162h0M48.8 53.5h0M180.1 482.8h0M220.4 74.8h0M275.1 139.2h0M495.8 17h0M324.2 520.6h0M527 176.5h0M458.2 325.4h0M237.1 211.4h0M402.7 308.1h0M499 553h0M547.7 154.3h0M388.2 483.1h0M131.5 148h0M112.3 176.3h0M510.6 302.6h0M546.9 214.1h0M476.9 444.2h0M88.3 565h0M95.9 517.8h0M190.4 253.4h0M447 488.3h0M426.2 296.7h0M338.2 286h0M376.2 583.2h0M333.1 55.9h0M186.6 171.8h0M433.4 207.6h0M57 89.3h0M355.3 57.9h0M244.5 47.1h0M554.4 88.2h0M289.7 573.2h0M389.8 67.9h0M124.1 208.3h0M493.8 381.1h0M328.8 220.6h0M345.6 434.2h0M56.7 543h0M278 78.9h0M102.4 464.3h0M360.5 78h0M450 303.2h0M501.6 532.1h0M493.8 74.8h0M358.1 468.2h0M528 545.8h0M416.2 328.3h0M2.3 153.2h0M16.3 108.6h0M535.5 507.6h0M86.2 431.2h0M185.5 311h0M525.7 127.7h0M538 11.9h0M575 171.8h0M427 85.6h0M49.1 140.4h0M73.9 430.5h0M109.9 148h0M548.2 364.6h0M193.2 301.8h0M326.3 530.6h0M522.2 113.6h0M302.2 450.3h0M255.5 433.3h0M280.2 435.2h0M452.2 374.5h0M532.5 89.8h0M333.4 294.6h0M340.2 567.4h0M559.5 134.3h0M467.7 135.5h0M148.9 493.8h0M294.2 390.5h0M251.8 31.2h0M218.2 172.2h0M83.7 151.3h0M270.2 531.8h0M195.8 479.8h0M320.8 280.6h0M395.6 43.5h0M73.4 307.6h0M230.5 205.5h0M421.2 139.4h0M122.3 478.3h0M398.5 150.7h0M73.7 566h0M164.1 235.8h0M45.1 23.9h0M533.5 352.7h0M487.8 552h0M20.5 440.5h0M229.6 566h0M185.9 225.4h0M4.1 341.1h0M159.4 66.4h0M222.2 179.1h0M33.9 159.4h0\" stroke-width=\"2.4\" opacity=\".55\"/><path d=\"M544 91.5h0M250.6 75.1h0M252 484.3h0M487.8 86.9h0M374.5 224.7h0M354.6 394.5h0M547.8 546.8h0M501.4 478.7h0M195.9 342.1h0M494.4 116h0M222.1 62.2h0M340.5 507.5h0M50.7 190.4h0M457.4 205.3h0M264.8 370.8h0M546.4 273.6h0M535.3 155.9h0M237.8 242.3h0M107.7 57.6h0M503.6 264.1h0M327.9 490.6h0M391.5 62.4h0M253.5 443.6h0M481.6 46.9h0M547.3 256.6h0M210.1 4.4h0M383.6 326.8h0M8 70.2h0M176 603.3h0M283.3 317.3h0M328.7 508.6h0M461.9 59.3h0M475.6 482h0M523.4 259.8h0M80.1 461.8h0M160.8 333.4h0M316.7 553.6h0M281.3 594.4h0M325.9 315.7h0M56.2 514.3h0M184.2 291.7h0M42 48.1h0M125.2 384h0M179.7 211.2h0M11.2 250.4h0M191.4 491h0M308 358h0M423.3 582.3h0M565.2 390.8h0M82.8 562.5h0M327.5 41.4h0M84.4 470.8h0M542.2 383.4h0M481.1 12.1h0M232.3 355.1h0M469.3 449.4h0M546.2 352.2h0M312.3 262.6h0M369.3 270.6h0M522.3 605h0M578 414.7h0M253.2 501.3h0M536.5 123.2h0M526.3 619.2h0M572.3 484.9h0M178.1 171.4h0M314.5 73.8h0M138.5 188.6h0M400 288.9h0M542.8 6.3h0M171.6 157.6h0M54 178.8h0M19.2 492h0M409.8 324.7h0M105.7 485.4h0M264.5 481.3h0M473.5 148.3h0M299.4 23.9h0M580.5 34.6h0M383.4 361.3h0M143.8 92.7h0M442.1 486h0M299 405h0M104.3 160h0M470.9 39.9h0M580.4 28.1h0M589.4 4.1h0M456.9 457.1h0M132.1 101.5h0M389.3 38.3h0M552.7 111.9h0M280.8 193.3h0M236.2 574.6h0M131.7 66.1h0M400.9 189.4h0M144 27.3h0M415.6 322.5h0M157.2 451.8h0M226.7 547.7h0M130.6 27.2h0M185.9 569h0M180.8 447.9h0M281.7 383.5h0M325.5 381.9h0M2.6 339.2h0M458.1 51h0M529 430.5h0M238.2 99h0M412.8 501.1h0M400.1 311h0M150.6 203.5h0M186.9 528.4h0M462.2 300h0\" stroke-width=\"3.2\" opacity=\".75\"/></g>\n  <path fill=\"url(#ef-pv-residue-g)\" d=\"M2.4 153.4V110.1Q3.4 143.8 13 146.8Q21 147.6 31.4 142.2Q42.5 138.5 49.8 140.6Q56.2 133.6 68.2 138.3Q80.2 140.7 86.6 148.1Q96.6 145.1 97.6 96.3V153.4Z M102.3 153.4V130.3Q103.3 137.4 112.8 140.4Q124.6 135.5 130.4 142.4Q141.2 138.2 148 140.1Q155.7 143.3 165.6 143Q173.2 147.5 183.2 145.5Q196.6 142.5 197.6 113.8V153.4Z M202.3 153.4V99.2Q203.3 141.1 210.4 144.1Q215.3 145.7 222.5 139.5Q227.9 136.3 234.5 143.5Q238.3 139.4 246.5 141.5Q249.6 143.4 258.5 146.6Q264.4 140.5 270.5 140Q274.7 141.2 282.5 144.7Q296.6 141.7 297.6 131.4V153.4Z M302.4 153.4V93.8Q303.4 132.4 317 135.4Q320.7 144.8 330 149.1Q336.1 151.9 343 146.8Q350.1 136.8 355.9 135.5Q361.7 141.5 368.9 141Q373.7 138.8 381.9 141.3Q396.7 138.3 397.7 131.4V153.4Z M402.4 153.4V126.6Q403.4 143.8 416.7 146.8Q425.5 149.1 428.9 147.2Q437.8 137.1 441.2 136.7Q448 137.1 453.5 138Q457.2 145.5 465.8 145.9Q474.7 147.9 478 146.7Q485.4 144.3 490.3 139Q496.7 136 497.7 109.1V153.4Z M502.4 153.4V128.8Q503.4 142.5 513.9 145.5Q524.1 140.6 537 136.6Q545.9 143.8 560.1 146.5Q570.8 146.1 583.1 149.2Q596.6 146.2 597.6 122.7V153.4Z M2.4 309.4V250.1Q3.4 294.1 15.3 297.1Q21.3 292.8 32.9 292.5Q39.2 298.9 50.5 298.8Q58.2 302.2 68.2 300.4Q74.4 300.2 85.8 301Q96.6 298 97.6 262.4V309.4Z M102.3 309.4V259.4Q103.3 292.8 118 295.8Q131.4 289.7 141.4 292.8Q153.5 290.7 164.8 293.2Q175.8 294.6 188.2 299.6Q196.6 296.6 197.6 282.5V309.4Z M202.3 309.4V259.5Q203.3 295.1 212.8 298.1Q221.6 292.6 236.3 298.2Q245.7 295.8 259.8 301.1Q272.5 301.8 283.3 304.2Q296.6 301.2 297.6 265.3V309.4Z M302.4 309.4V252Q303.4 299.6 310.8 302.6Q318.9 301.8 326.1 299.4Q331.6 295.8 341.5 294.1Q351.2 288.9 356.9 292.6Q365.8 287.3 372.2 293.1Q378.6 298.9 387.6 300Q396.7 297 397.7 268.5V309.4Z M402.4 309.4V268.6Q403.4 297.9 416.7 300.9Q423.1 295.7 427.6 293.8Q433.9 297.6 438.4 301.5Q442 295.5 449.3 296.9Q453.3 292.6 460.1 295.9Q467.3 292.8 471 301.5Q474.1 303.9 481.8 300.4Q496.7 297.4 497.7 275.4V309.4Z M502.4 309.4V256.1Q503.4 299.9 515.5 302.9Q527 300.1 538.4 301.6Q551.3 301.1 561.2 300.6Q574.4 293 584.1 295.6Q596.6 292.6 597.6 277.7V309.4Z M2.4 465.4V419.6Q3.4 451.9 12.1 454.9Q20.8 455.5 26.9 452.3Q36.7 449.6 41.7 458.5Q51.9 453.5 56.4 451.3Q65.6 451.4 71.2 449.9Q81 446.6 86 452.4Q96.6 449.4 97.6 408.8V465.4Z M102.3 465.4V422.5Q103.3 452.4 113.2 455.4Q128.7 457.4 139.3 460.9Q155.3 452.4 165.3 453.9Q178.5 450.1 191.4 451.8Q196.6 448.8 197.6 414.2V465.4Z M202.3 465.4V426.7Q203.3 451.1 216.7 454.1Q227.4 446.8 234 449.6Q240.9 447.1 251.3 453.6Q262.8 454.1 268.7 457Q277.8 458.5 286 456.1Q296.6 453.1 297.6 422.2V465.4Z M302.4 465.4V423.8Q303.4 457.1 316.4 460.1Q320.6 458.6 328 459.1Q332.8 448.7 339.6 448.4Q348 446.5 351.2 455Q357.1 454.7 362.8 448.5Q368.1 453.1 374.4 450.2Q378.8 449.9 386 455.7Q396.7 452.7 397.7 428.2V465.4Z M402.4 465.4V415.9Q403.4 446.5 413.3 449.5Q427.8 454.8 437.8 452.7Q450.8 447.8 462.2 451.4Q475.1 450.1 486.7 451.6Q496.7 448.6 497.7 434.1V465.4Z M502.4 465.4V421.1Q503.4 445.8 517.5 448.8Q526.6 455.5 531.1 457Q536.3 453.7 544.6 457Q550 455.8 558.2 448.5Q567 453.2 571.8 458.3Q580.3 455.6 585.4 447.4Q596.6 444.4 597.6 438.2V465.4Z M2.4 621.4V564.8Q3.4 607.4 9.5 610.4Q17.5 607.9 24.9 607.8Q33 613.8 40.3 614.8Q46.2 617.5 55.8 616.4Q65.5 610.3 71.2 615.9Q81.4 619.4 86.6 616.9Q96.6 613.9 97.6 562.6V621.4Z M102.3 621.4V581.7Q103.3 605.5 112.7 608.5Q124 613 137 616.8Q151.7 613.7 161.3 614.6Q171 609.2 185.6 611.7Q196.6 608.7 197.6 579.8V621.4Z M202.3 621.4V566.1Q203.3 607.3 217.7 610.3Q227.7 603.2 234.8 603.6Q245.2 604.8 251.8 606.1Q262.8 605.2 268.9 613.8Q278.6 605.5 286 604.6Q296.6 601.6 297.6 564.9V621.4Z M302.4 621.4V581.6Q303.4 611.2 311.9 614.2Q325.1 607.5 336.4 604.2Q348.8 606.2 360.8 608.1Q376 607.9 385.3 612.7Q396.7 609.7 397.7 599V621.4Z M402.4 621.4V571.3Q403.4 605.3 412.4 608.3Q422.5 612.6 432.1 617.2Q442 611.1 451.8 613.8Q459.2 613.2 471.5 613.5Q482.2 611.6 491.1 612.6Q496.7 609.6 497.7 589.6V621.4Z M502.4 621.4V578.8Q503.4 607 512.6 610Q518.8 606.4 527.5 609Q533.6 614.5 542.3 612.3Q548.1 616.4 557.1 613.4Q562.4 607.3 571.9 608.2Q578.6 603.9 586.7 609.6Q596.6 606.6 597.6 576.7V621.4Z\"/>\n  <path fill=\"url(#ef-pv-residue-g)\" d=\"M2.4 2.6H7.8Q4 5.1 2.4 10.9Z M97.6 2.6H93.1Q96.3 6 97.6 14Z M102.3 2.6H110Q104.6 9.6 102.3 25.8Z M202.3 2.6H213.3Q205.6 7.3 202.3 18.1Z M402.4 2.6H411.7Q405.2 6.6 402.4 15.9Z M102.3 158.6H107.1Q103.8 164.5 102.3 178.1Z M197.6 158.6H185.7Q194.1 164.9 197.6 179.7Z M202.3 158.6H209.7Q204.5 161.8 202.3 169.2Z M297.6 158.6H289Q295.1 165.1 297.6 180.2Z M302.4 158.6H308.8Q304.3 162.2 302.4 170.5Z M402.4 158.6H412.1Q405.3 163 402.4 173.2Z M597.6 158.6H587.1Q594.5 161.7 597.6 168.9Z M197.6 314.6H188.4Q194.9 320.7 197.6 335Z M202.3 314.6H210.9Q204.9 320.3 202.3 333.5Z M302.4 314.6H306.7Q303.6 317.8 302.4 325.4Z M402.4 314.6H411.2Q405 318.2 402.4 326.5Z M597.6 314.6H593.5Q596.4 318.1 597.6 326.2Z M97.6 470.6H89.5Q95.2 477.1 97.6 492.4Z M202.3 470.6H210Q204.6 476.9 202.3 491.6Z M302.4 470.6H313.2Q305.6 478.3 302.4 496.2Z M402.4 470.6H414.9Q406.1 475.1 402.4 485.6Z M497.7 470.6H490.2Q495.4 478.2 497.7 496.1Z M502.4 470.6H506.8Q503.7 478.3 502.4 496.4Z M597.6 470.6H593Q596.3 477.9 597.6 494.9Z\"/>\n</g>\n<g id=\"ef-pv-residue-back\">\n  <use href=\"#ef-pv-apertures\" fill=\"#f4f7fb\" opacity=\".06\"/>\n  <g fill=\"url(#ef-pv-residue-g)\"><rect x=\"2.4\" y=\"2.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.2\"/><rect x=\"102.3\" y=\"2.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.2\"/><rect x=\"202.3\" y=\"2.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.2\"/><rect x=\"302.4\" y=\"2.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.2\"/><rect x=\"402.4\" y=\"2.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.3\"/><rect x=\"502.4\" y=\"2.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.1\"/><rect x=\"2.4\" y=\"158.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.2\"/><rect x=\"102.3\" y=\"158.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.1\"/><rect x=\"202.3\" y=\"158.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.2\"/><rect x=\"302.4\" y=\"158.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.2\"/><rect x=\"402.4\" y=\"158.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.3\"/><rect x=\"502.4\" y=\"158.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.1\"/><rect x=\"2.4\" y=\"314.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.3\"/><rect x=\"102.3\" y=\"314.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.1\"/><rect x=\"202.3\" y=\"314.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.1\"/><rect x=\"302.4\" y=\"314.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.3\"/><rect x=\"402.4\" y=\"314.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.1\"/><rect x=\"502.4\" y=\"314.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.3\"/><rect x=\"2.4\" y=\"470.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.2\"/><rect x=\"102.3\" y=\"470.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.3\"/><rect x=\"202.3\" y=\"470.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.2\"/><rect x=\"302.4\" y=\"470.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.3\"/><rect x=\"402.4\" y=\"470.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.2\"/><rect x=\"502.4\" y=\"470.6\" width=\"95.3\" height=\"150.8\" opacity=\"0.3\"/></g>\n  <g stroke=\"#f4f7fb\" stroke-linecap=\"round\"><path d=\"M34.9 588.3h0M139.1 126.7h0M208.9 202.3h0M517.9 208.2h0M533.4 114.9h0M148.6 419.1h0M467.8 173.2h0M55.2 109.5h0M2.4 139.4h0M13.8 617.8h0M199 44.3h0M592.3 384.4h0M443.2 610.8h0M424.1 350.9h0M327 176.3h0M455.3 572.1h0M96.9 607.3h0M179.9 102.1h0M509.1 519.3h0M402.7 433h0M31.4 271.4h0M229.8 17.1h0M339.6 170.1h0M515.2 259.1h0M506 443.4h0M287.1 474.8h0M175.4 472.9h0M591.4 128.1h0M438.8 350.8h0M425.6 457.5h0M308 153.4h0M21.8 226.1h0M298.7 74.6h0M75.2 348.6h0M497.5 139.5h0M144.9 388.3h0M273.4 454.9h0M493.9 145.4h0M172.4 101h0M159.4 579.8h0M60 287.9h0M268.7 553.7h0M200.3 307.7h0M534.6 61.8h0M300.8 377.1h0M299.5 125.8h0M444 364.7h0M270.7 538.2h0M404.6 545.9h0M284.3 127.1h0M447.8 293.2h0M262.5 423.1h0M70.2 49.3h0M576.9 10.2h0M110.2 360.1h0M76.7 349h0M201.5 380.8h0M452.3 74.8h0M459.9 156.3h0M547.5 396.6h0M502.5 76.5h0M415.4 344.8h0M154.9 33.2h0M363.3 62.1h0M53.6 398h0M533.3 152.3h0M163.9 524h0M371.5 109.9h0M436 601.9h0M488.8 415.2h0M43.4 516.4h0M504 399.4h0M126.1 10.5h0M161.2 548.4h0M445.9 223.7h0M162.6 388.4h0M581.1 539.2h0M332.5 190.4h0M125.3 423h0M328.6 340.8h0M515.8 508.6h0M288.8 388h0M29.3 450.2h0M584.3 132.2h0M402.1 198.2h0M398.2 432h0M136.2 48.5h0M590.8 122.6h0M247 391.5h0M538.4 457.9h0M197.5 206.3h0M515.3 48.1h0M213.5 10.5h0M514.5 230h0M75.2 342.5h0M142 316.3h0M72.1 397.8h0M399.4 411.3h0M593.5 350.2h0M293.1 357.8h0M540.1 407.1h0M268.7 588.6h0M126.1 6.6h0M511 52.3h0\" stroke-width=\"1.6\" opacity=\".35\"/><path d=\"M486 99.6h0M349.1 18.2h0M441.4 29.8h0M413.8 435h0M471.7 394.2h0M385.7 158.6h0M581.5 350.3h0M32 527h0M341.5 414h0M242.1 49.2h0M583.1 202.9h0M273.6 354.9h0M305.9 63.9h0M594.9 615h0M499.8 529.8h0M18.4 584.3h0M597.4 276.1h0M510 531.2h0M518.5 43.3h0M358.9 149.3h0M320 437.3h0M592.8 313.2h0M591.3 265.5h0M582.2 34.1h0M104.2 216.4h0M356 357.7h0M560 255.7h0M314.6 452.6h0M271.7 228.8h0M568.5 551.9h0M206.2 581.8h0M437.9 459.1h0M97.3 184.6h0M315.6 348.2h0M185.4 371.4h0M267.5 107.4h0M227.7 424.3h0M408.4 240.4h0M251.6 50.3h0M298.6 133.2h0M127.5 64.9h0M57 485.9h0M203.9 612.3h0M126.5 6h0M486.6 531.3h0M501.2 600.9h0M284.6 412.1h0M592.3 423h0M573.1 162h0M274 73.8h0M237.1 124.6h0M305.7 442.7h0M307.7 579.6h0M34.4 595.5h0M63.2 108.5h0M105.1 577.7h0M446.5 305.7h0M115.1 81.6h0M458.4 160h0M465.8 485.8h0M313.9 461.9h0M469.7 102.5h0M376.6 130.9h0M79.6 315.9h0M234.3 550.1h0M516.7 474h0M127.2 575.9h0M575.7 329.1h0M551.3 598.9h0M304.2 190.9h0M485.2 247.9h0M240.2 141h0M200.4 98.6h0M422.8 8.7h0M464.6 59.1h0M411.9 180.1h0M3.4 484.8h0M298.4 84.2h0M38.1 583h0M440.7 580h0M371.6 525.4h0M42.9 593.4h0M515.1 60.5h0M226.9 587.1h0M246.7 444.9h0M146.1 611.7h0M43.5 297.6h0M197.9 402.9h0M532 400h0M500.1 173.2h0M177.3 195h0M314.9 567.3h0M80.6 379.7h0M272.6 426.6h0M516 520.7h0M238 423.5h0M493.5 296.2h0M211.9 84.5h0M465.4 546.5h0M242 355.1h0M23.6 617.6h0M502.2 332.2h0M153.8 313.9h0M377.3 420.7h0M319.2 194.5h0M296.6 523h0M193.6 228.7h0M272.4 42.4h0M509.1 508.9h0M388.8 97.1h0M99.4 426.3h0\" stroke-width=\"2.4\" opacity=\".55\"/><path d=\"M261.6 304.6h0M503.6 335.8h0M10.9 596.7h0M176.9 446.7h0M277.7 261.6h0M568.9 323.1h0M144.3 538.3h0M94.2 474.6h0M275.6 270.9h0M452.7 572.5h0M517.9 8.4h0M493.7 113.2h0M173.2 253.3h0M267.8 88.6h0M180.5 576.9h0M421.8 438.2h0M285 61.5h0M408.5 182.9h0M240.9 35.9h0M161.9 420.5h0M255.4 340.4h0M99.7 274h0M500.1 106.6h0M17.1 444.8h0M396.6 85.8h0M256.3 326.4h0M535.3 450.7h0M421.7 6h0M341.3 591.6h0M210.7 187.3h0M207.8 557.5h0M323.3 73.8h0M300.1 304.7h0M367.3 236h0M92.8 419.5h0M526.3 557.2h0M325.1 517.7h0M117.9 159.5h0M172.9 124.8h0M551.8 193.9h0M430.1 511.3h0M216.1 587.9h0M216.7 90.3h0M585.8 444.3h0M265.9 195.3h0M348 489.9h0M518.9 349.9h0M203 598.3h0M505.9 608h0M404.4 565.6h0M220.6 19.2h0M406.2 531.5h0M398.9 476.2h0M378.2 384.1h0M43.1 128.6h0M447.4 332.9h0M513.4 325.4h0M436.1 82.8h0M406.3 417.5h0M159.9 248.7h0M36.8 612.3h0M408.2 359.1h0M91.4 117.1h0M528.4 558.8h0M449.5 462.5h0M561.4 342h0M115.5 362.1h0M563 69.4h0M85.9 278.1h0M187.7 232.6h0M325.4 91.8h0M537.5 506.9h0M145.8 155.6h0M468.5 305h0M127.3 39.8h0M179.7 439.8h0M490.1 463h0M542.4 369.7h0M296 492.3h0M74.4 431.2h0M60.6 431.5h0M469.3 81.4h0M178.9 360.4h0M402.5 137.9h0M232.4 269.8h0M251.2 88.9h0M151.2 163h0M323.6 410.5h0M48.4 93.1h0M229.4 227.3h0M51.1 176.3h0M580.1 506.7h0M42.8 121.3h0M590.6 524h0M320.7 35.1h0M192.2 493.5h0M478.9 446.4h0M267.9 455.2h0M142.8 551h0M316.4 78.4h0M224.9 395.6h0M139 545h0M122.6 210.4h0M586.4 491.8h0M131.8 512.8h0M421.4 529.8h0M537.1 46.9h0M483.2 103.2h0M364 364.8h0M88 449h0M44.2 82.5h0M117.8 408.4h0M533.1 126.4h0M223.3 197.6h0M384.7 263.2h0\" stroke-width=\"3.2\" opacity=\".75\"/></g>\n  <path fill=\"url(#ef-pv-residue-g)\" d=\"M2.4 153.4V118.3Q3.4 140.9 11.2 143.9Q16.3 145.5 26.3 149.1Q36.3 147.6 41.4 148.9Q50.9 145.2 56.4 137.5Q66.8 140.7 71.5 140.3Q80.7 136.5 86.5 138.2Q96.6 135.2 97.6 99.3V153.4Z M102.3 153.4V102.9Q103.3 135.9 117.9 138.9Q127.3 135.1 135.2 138.8Q141.4 134.6 152.4 141.2Q160.3 143.4 169.7 140.4Q176.2 142.7 186.9 143.8Q196.6 140.8 197.6 100.3V153.4Z M202.3 153.4V106.5Q203.3 136 217.7 139Q225.5 142.1 231.2 137.6Q239.4 136.7 244.6 135.8Q250.9 136.7 258.1 140.5Q264.5 140.9 271.6 139.2Q275.4 134.8 285.1 140Q296.6 137 297.6 113.7V153.4Z M302.4 153.4V126.8Q303.4 139.2 313.5 142.2Q324.8 149.5 339.4 149.3Q350.5 147.1 365.2 147Q375.9 147.9 391.1 143.1Q396.7 140.1 397.7 95.6V153.4Z M402.4 153.4V98.5Q403.4 133.2 414.7 136.2Q424.4 142.7 431.7 146.2Q438.7 141.9 448.8 137.9Q460.1 138.7 465.8 149.4Q473.8 146.8 482.9 147.8Q496.7 144.8 497.7 123.7V153.4Z M502.4 153.4V129.4Q503.4 140.9 516.2 143.9Q522.7 140.2 531.3 147.3Q541.2 145.5 546.3 144.6Q552.1 145.4 561.3 142.8Q571.4 143.8 576.3 140.4Q584.8 135.4 591.4 135.4Q596.6 132.4 597.6 115.8V153.4Z M2.4 309.4V285.4Q3.4 301.6 18.1 304.6Q22.9 300.5 31.9 292.4Q40.5 298.1 45.6 302.1Q51.7 304.7 59.4 302.3Q64.5 298.3 73.2 302.7Q79.7 292.7 87 293.4Q96.6 290.4 97.6 266.5V309.4Z M102.3 309.4V283.1Q103.3 301.4 114.2 304.4Q124.4 295 128.6 294.1Q137.4 295.3 142.9 304Q149 301.8 157.3 292.9Q165.3 295.3 171.7 302.5Q180.9 304.3 186 304.8Q196.6 301.8 197.6 281.2V309.4Z M202.3 309.4V267Q203.3 296.2 213.6 299.2Q227.1 295 237.3 301Q248.5 301.9 261 302.4Q272.9 296.6 284.6 299.3Q296.6 296.3 297.6 282.4V309.4Z M302.4 309.4V267.2Q303.4 290.8 310.9 293.8Q318.9 290.9 329.2 295.3Q339.5 293.7 347.6 302Q356.3 301.9 365.9 296.6Q373.7 294.3 384.3 298.8Q396.7 295.8 397.7 266.2V309.4Z M402.4 309.4V283.2Q403.4 290 411.3 293Q418.6 295.3 427.1 297.8Q432.5 299.4 442.8 303.1Q450 301.4 458.5 300.3Q464.5 299.4 474.2 303.2Q482.7 300.9 489.9 304.8Q496.7 301.8 497.7 263.7V309.4Z M502.4 309.4V266Q503.4 294.4 511.1 297.4Q525.1 297 535.5 297.5Q548.7 292.2 559.8 297.8Q574.8 293.3 584.1 294.5Q596.6 291.5 597.6 274.6V309.4Z M2.4 465.4V443.3Q3.4 450.3 12 453.3Q22.2 455.3 26.9 451.6Q37 450.8 41.8 458.1Q47.6 458.6 56.8 455.1Q64.2 455.2 71.7 453Q78 450.3 86.6 447.7Q96.6 444.7 97.6 407.3V465.4Z M102.3 465.4V408.6Q103.3 449.7 109.7 452.7Q119.7 451.8 129.3 461.4Q137 459 148.9 449.9Q159.5 453.3 168.5 451Q180.5 456.2 188.1 458.4Q196.6 455.4 197.6 437.9V465.4Z M202.3 465.4V440.5Q203.3 455.6 216.6 458.6Q224.5 456.4 233.1 456.1Q243.4 446.4 249.7 448.2Q258.3 446.9 266.2 457.4Q273.1 455.4 282.7 451.8Q296.6 448.8 297.6 434.2V465.4Z M302.4 465.4V437.6Q303.4 447.2 315.5 450.2Q320.5 446.1 327.2 451.1Q333.9 453.9 338.8 459.1Q346 458.1 350.5 452.3Q354.4 450.2 362.2 448.5Q367.5 455.7 373.9 461Q377.5 455.8 385.5 455.6Q396.7 452.6 397.7 411V465.4Z M402.4 465.4V440.5Q403.4 452 409 455Q415.5 453.9 423.8 448.4Q433.2 450.9 438.7 450.4Q443.2 451.3 453.5 451Q459.7 455.1 468.4 461Q478.3 455.6 483.2 460.7Q496.7 457.7 497.7 414.2V465.4Z M502.4 465.4V437.1Q503.4 449.1 510.5 452.1Q517.8 458.1 528.6 460.8Q540.2 451.9 546.8 448.3Q556.7 454.9 565 459.6Q576.9 461.5 583.1 456.4Q596.6 453.4 597.6 419V465.4Z M2.4 621.4V565.7Q3.4 608 10.8 611Q18.1 610.2 25.4 615.6Q35.1 611.2 39.9 612Q50.1 604.9 54.5 604.8Q62.1 603.8 69 610.2Q78.9 608.7 83.5 617.2Q96.6 614.2 97.6 595.1V621.4Z M102.3 621.4V593.5Q103.3 610.2 108.6 613.2Q116.7 610.9 128.1 606.2Q138.9 601.9 147.6 605.4Q156.7 609.1 167.1 606.5Q179.3 602.9 186.6 609.5Q196.6 606.5 197.6 579V621.4Z M202.3 621.4V569.6Q203.3 600.9 216.9 603.9Q220.2 607 228.8 612.1Q235.1 611 240.7 614.1Q245.6 607.8 252.5 603.7Q257.5 609.6 264.4 609.8Q272 611.8 276.3 609.2Q280.8 611.8 288.1 612.1Q296.6 609.1 297.6 586.7V621.4Z M302.4 621.4V599.1Q303.4 612.9 312 615.9Q319.2 612.8 325 613.1Q329 612.6 338.1 608.6Q343.8 607.5 351.1 610.2Q356.8 609.7 364.1 605.3Q371.7 607.2 377.2 613.6Q384.7 611.6 390.2 616.3Q396.7 613.3 397.7 593.7V621.4Z M402.4 621.4V572.3Q403.4 603.1 413.3 606.1Q420 602.3 432.5 610.3Q443.8 616.6 451.7 616.6Q462.4 612.9 470.9 606.8Q477.6 602.5 490.2 607.9Q496.7 604.9 497.7 597.6V621.4Z M502.4 621.4V571.3Q503.4 608.6 509 611.6Q517.3 616.4 521.2 614.1Q525.8 612.6 533.4 608Q542.3 608.3 545.6 612.6Q550.3 610.3 557.7 608.6Q563.4 612.9 569.9 614.5Q576 616.3 582.1 614.4Q596.6 611.4 597.6 588.7V621.4Z\"/>\n  <path fill=\"url(#ef-pv-residue-g)\" d=\"M2.4 2.6H11.1Q5 7.9 2.4 20.4Z M97.6 158.6H90.8Q95.6 163.5 97.6 174.9Z M102.3 158.6H110.1Q104.7 161.7 102.3 168.8Z M197.6 158.6H191.1Q195.7 165.6 197.6 181.9Z M297.6 158.6H289.6Q295.2 162.9 297.6 173Z M302.4 158.6H312.1Q305.3 163.1 302.4 173.7Z M397.7 158.6H393Q396.3 161.5 397.7 168.2Z M497.7 158.6H491.4Q495.8 162.5 497.7 171.5Z M597.6 158.6H591.8Q595.9 164.3 597.6 177.6Z M2.4 314.6H11.2Q5 317.2 2.4 323.2Z M102.3 314.6H109.4Q104.5 321.7 102.3 338.2Z M302.4 314.6H312.2Q305.3 318.5 302.4 327.6Z M397.7 314.6H389.7Q395.3 319.9 397.7 332.4Z M402.4 314.6H408.6Q404.2 318.9 402.4 328.9Z M497.7 314.6H487.2Q494.5 318.7 497.7 328.1Z M597.6 314.6H593.2Q596.3 319.9 597.6 332.3Z M97.6 470.6H88.8Q95 477.1 97.6 492.2Z M102.3 470.6H114.9Q106.1 473.1 102.3 479Z M202.3 470.6H213.1Q205.6 473.6 202.3 480.5Z M297.6 470.6H288.3Q294.9 477.7 297.6 494.3Z M402.4 470.6H407.4Q403.9 474.4 402.4 483.2Z M497.7 470.6H491.5Q495.8 476.2 497.7 489.1Z M502.4 470.6H509.9Q504.6 475.2 502.4 486Z\"/>\n</g>\n<g id=\"ef-pv-snow\">\n  <path d=\"M0 624v-3q23-13 53-9t58 1q31-11 63-6t71 0q34-10 64-5t62 2q22-7 48-4t58 1q25-8 52-4t71-3v30Z\"/>\n  <path d=\"M0 0h600v3q-36 5-75 2t-82 2q-55-3-105 0t-89 0q-43 4-85 1t-80 1Q42 4 0 9Z\"/>\n</g>\n<path id=\"ef-pv-cast-shadow\" d=\"M145.2 529.5 742.2 401.145 909.12 623.1486 312.12 751.5036Z\" fill=\"#08090b\" opacity=\".52\" filter=\"url(#ef-array-shadow)\"/>\n<g id=\"ef-pv-array\">\n  <path d=\"M147 522 313.92 744.0036 910.92 615.6486 910.92 620.2486 313.92 748.6036 147 526.6Z\" fill=\"#111315\"/>\n  <path d=\"M147 522 313.92 744.0036 313.92 748.6036 147 526.6Z\" fill=\"#191b1c\"/>\n  <use href=\"#ef-pv-field\" transform=\"matrix(1 -.215 1 1.33 147 522) scale(0.995 0.2675)\"/>\n</g>\n<g id=\"ef-pv-frost\" clip-path=\"url(#ef-pv-glass)\"><path d=\"M147 522 744 393.645 910.92 615.6486 313.92 744.0036Z\" fill=\"url(#ef-frost-sheet)\" filter=\"url(#ef-frost-ice)\"/></g>\n<g id=\"ef-pv-frost-back\" clip-path=\"url(#ef-pv-glass)\"><path d=\"M147 522 744 393.645 910.92 615.6486 313.92 744.0036Z\" fill=\"url(#ef-frost-sheet)\" filter=\"url(#ef-frost-ice-back)\"/></g>\n<g id=\"ef-pv-snowfall\" transform=\"matrix(1 -.215 1 1.33 147 522) scale(0.995 0.2675)\"><use href=\"#ef-pv-residue\"/><use href=\"#ef-pv-snow\"/></g>\n<g id=\"ef-pv-snowfall-back\" transform=\"matrix(1 -.215 1 1.33 147 522) scale(0.995 0.2675)\"><use href=\"#ef-pv-residue-back\"/><use href=\"#ef-pv-snow\" transform=\"matrix(-1 0 0 1 600 0)\"/></g>\n<clipPath id=\"ef-solar-exit\"><path d=\"M313.92 748.6036 910.92 620.2486 910.92 1000 313.92 1000Z\"/></clipPath>\n<radialGradient id=\"ef-sun-coating\">\n  <stop stop-color=\"#fffef9\" stop-opacity=\".94\"/><stop offset=\".24\" stop-color=\"#f2f2f7\" stop-opacity=\".72\"/>\n  <stop offset=\".54\" stop-color=\"#dce2f0\" stop-opacity=\".36\"/><stop offset=\".80\" stop-color=\"#cbd4e6\" stop-opacity=\".12\"/><stop offset=\"1\" stop-color=\"#c8d2e6\" stop-opacity=\"0\"/>\n</radialGradient>\n<radialGradient id=\"ef-moon-coating\">\n  <stop stop-color=\"#f0f5ff\" stop-opacity=\".95\"/><stop offset=\".24\" stop-color=\"#cedeff\" stop-opacity=\".74\"/>\n  <stop offset=\".54\" stop-color=\"#9cb5f2\" stop-opacity=\".38\"/><stop offset=\".80\" stop-color=\"#7c98de\" stop-opacity=\".12\"/><stop offset=\"1\" stop-color=\"#7d97d6\" stop-opacity=\"0\"/>\n</radialGradient>\n<g id=\"ef-sun-coating-glint\" opacity=\"0\" fill=\"url(#ef-sun-coating)\">\n  <circle r=\"1\" transform=\"matrix(275 -58 100 195 -12 12)\" opacity=\".74\"/>\n</g>\n<g id=\"ef-sun-fold-glint\" opacity=\"0\"><circle r=\"1\" transform=\"matrix(165 -34 0 48 0 0)\" fill=\"url(#ef-sun-coating)\"/></g>\n<g id=\"ef-moon-coating-glint\" opacity=\"0\" fill=\"url(#ef-moon-coating)\">\n  <circle r=\"1\" transform=\"matrix(275 -58 100 195 -12 12)\" opacity=\".78\"/>\n</g>\n<g id=\"ef-moon-fold-glint\" opacity=\"0\"><circle r=\"1\" transform=\"matrix(165 -34 0 48 0 0)\" fill=\"url(#ef-moon-coating)\"/></g>\n<clipPath id=\"ef-front-roof-plane\"><path d=\"M68 511 763 361.575 981 651.515 286 800.94Z\"/></clipPath>\n<clipPath id=\"ef-back-roof-plane\"><path d=\"M0 268.605 505 160.03 672 382.14 75 510.495 63.5 512.5 0 553.5Z\"/></clipPath>\n<radialGradient id=\"ef-sun-reflection\" gradientUnits=\"userSpaceOnUse\" cx=\"0\" cy=\"0\" r=\"180\">\n  <stop offset=\"0\" stop-color=\"#fff8ed\" stop-opacity=\".29\"/><stop offset=\".09\" stop-color=\"#fff6e7\" stop-opacity=\".22\"/>\n  <stop offset=\".20\" stop-color=\"#fff3dd\" stop-opacity=\".13\"/><stop offset=\".40\" stop-color=\"#ffeed0\" stop-opacity=\".05\"/>\n  <stop offset=\".75\" stop-color=\"#ffeccd\" stop-opacity=\".012\"/><stop offset=\"1\" stop-color=\"#ffeccd\" stop-opacity=\"0\"/>\n</radialGradient>\n<radialGradient id=\"ef-sun-sheen\" gradientUnits=\"userSpaceOnUse\" cx=\"0\" cy=\"0\" r=\"250\">\n  <stop offset=\"0\" stop-color=\"#fff2d7\" stop-opacity=\".085\"/><stop offset=\".48\" stop-color=\"#fff2d7\" stop-opacity=\".038\"/><stop offset=\"1\" stop-color=\"#fff2d7\" stop-opacity=\"0\"/>\n</radialGradient>\n<radialGradient id=\"ef-moon-reflection\" gradientUnits=\"userSpaceOnUse\" cx=\"0\" cy=\"0\" r=\"320\">\n  <stop offset=\"0\" stop-color=\"#e1eeff\" stop-opacity=\".48\"/><stop offset=\".21\" stop-color=\"#bad6fa\" stop-opacity=\".31\"/><stop offset=\".59\" stop-color=\"#9fbbe7\" stop-opacity=\".12\"/><stop offset=\"1\" stop-color=\"#9fbbe7\" stop-opacity=\"0\"/>\n</radialGradient>\n<g id=\"ef-sun-shine\" opacity=\"0\">\n  <rect width=\"1170\" height=\"900\" fill=\"url(#ef-sun-sheen)\"/>\n  <rect width=\"1170\" height=\"900\" fill=\"url(#ef-sun-reflection)\"/>\n</g>\n<rect id=\"ef-moon-shine\" width=\"1170\" height=\"900\" fill=\"url(#ef-moon-reflection)\" opacity=\"0\"/>\n<linearGradient id=\"ef-roof-enamel\" href=\"#ef-roof\" gradientUnits=\"userSpaceOnUse\" x1=\"103\" y1=\"522\" x2=\"875\" y2=\"385\"/>\n<linearGradient id=\"ef-roof\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" style=\"stop-color:var(--ef-roof-1,#333333)\"/><stop offset=\".55\" style=\"stop-color:var(--ef-roof-2,#2c2c2c)\"/><stop offset=\"1\" style=\"stop-color:var(--ef-roof-3,#292929)\"/></linearGradient>\n<linearGradient id=\"ef-roof-back\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop offset=\"0\" style=\"stop-color:var(--ef-roof-back-1,#363636)\"/><stop offset=\"1\" style=\"stop-color:var(--ef-roof-back-2,#303032)\"/></linearGradient>\n<linearGradient id=\"ef-gable-shade\" gradientUnits=\"userSpaceOnUse\" x1=\"20\" y1=\"552.4\" x2=\"48.2\" y2=\"588.7\"><stop offset=\"0\" stop-opacity=\"1\"/><stop offset=\".25\" stop-opacity=\".8\"/><stop offset=\".5\" stop-opacity=\".5\"/><stop offset=\".75\" stop-opacity=\".2\"/><stop offset=\"1\" stop-opacity=\"0\"/></linearGradient>\n<linearGradient id=\"ef-gable\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" style=\"stop-color:var(--ef-gable-1,#272727)\"/><stop offset=\"1\" style=\"stop-color:var(--ef-gable-2,#1c1c1c)\"/></linearGradient>\n<linearGradient id=\"ef-wall\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" style=\"stop-color:var(--ef-wall-1,#0a0a0a)\"/><stop offset=\"1\" style=\"stop-color:var(--ef-wall-2,#0f0f0f)\"/></linearGradient>\n<linearGradient id=\"ef-pane\" x1=\"0\" y1=\"0\" x2=\".35\" y2=\"1\"><stop offset=\"0\" style=\"stop-color:var(--ef-window-1,#d6d3ca)\"/><stop offset=\"1\" style=\"stop-color:var(--ef-window-2,#aeaba3)\"/></linearGradient>\n<linearGradient id=\"ef-b1-body\" gradientUnits=\"userSpaceOnUse\" x1=\"343.5\" y1=\"896.2\" x2=\"342.2\" y2=\"901.0\"><stop offset=\"0\" style=\"stop-color:var(--ef-b1-body-top)\"/><stop offset=\".4\" style=\"stop-color:var(--ef-b1-body-rim)\"/><stop offset=\"1\" style=\"stop-color:var(--ef-b1-body-side)\"/></linearGradient>\n<linearGradient id=\"ef-b2-body\" gradientUnits=\"userSpaceOnUse\" x1=\"454.0\" y1=\"890.1\" x2=\"452.5\" y2=\"894.9\"><stop offset=\"0\" style=\"stop-color:var(--ef-b2-body-top)\"/><stop offset=\".4\" style=\"stop-color:var(--ef-b2-body-rim)\"/><stop offset=\"1\" style=\"stop-color:var(--ef-b2-body-side)\"/></linearGradient>\n<linearGradient id=\"ef-b1-face\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" style=\"stop-color:var(--ef-b1-face-1,#eeeeee)\"/><stop offset=\"1\" style=\"stop-color:var(--ef-b1-face-2,#cdcdcd)\"/></linearGradient>\n<linearGradient id=\"ef-b1-strip\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" style=\"stop-color:var(--ef-b1-strip-1,#8ac7a7)\"/><stop offset=\"1\" style=\"stop-color:var(--ef-b1-strip-2,#76b698)\"/></linearGradient>\n<linearGradient id=\"ef-b2-face\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" style=\"stop-color:var(--ef-b2-face-1,#4b4e54)\"/><stop offset=\"1\" style=\"stop-color:var(--ef-b2-face-2,#2e3034)\"/></linearGradient>\n<linearGradient id=\"ef-b2-strip\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" style=\"stop-color:var(--ef-b2-strip-1,#84c1f6)\"/><stop offset=\"1\" style=\"stop-color:var(--ef-b2-strip-2,#5aa6e6)\"/></linearGradient>\n<linearGradient id=\"ef-meter-face\" x1=\"0\" y1=\"0\" x2=\".35\" y2=\"1\"><stop offset=\"0\" stop-color=\"#666668\"/><stop offset=\".55\" stop-color=\"#555557\"/><stop offset=\"1\" stop-color=\"#454547\"/></linearGradient>\n<linearGradient id=\"ef-meter-side\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#3c3c3e\"/><stop offset=\"1\" stop-color=\"#2a2a2c\"/></linearGradient>\n<linearGradient id=\"ef-meter-bezel\" x1=\"0\" y1=\"0\" x2=\".6\" y2=\"1\"><stop offset=\"0\" stop-color=\"#c9c9cb\"/><stop offset=\"1\" stop-color=\"#6b6b6d\"/></linearGradient>\n<radialGradient id=\"ef-meter-glass\" cx=\".4\" cy=\".35\" r=\".7\"><stop offset=\"0\" stop-color=\"#e4e4e6\"/><stop offset=\".7\" stop-color=\"#a6a6a8\"/><stop offset=\"1\" stop-color=\"#7c7c7e\"/></radialGradient>\n<linearGradient id=\"ef-grid-fade\" gradientUnits=\"userSpaceOnUse\" x1=\"850\" y1=\"1087.5\" x2=\"938\" y2=\"1119.5\"><stop offset=\"0\" stop-color=\"#1a1b1d\" stop-opacity=\"0\"/><stop offset=\".5\" stop-color=\"#1a1b1d\" stop-opacity=\".72\"/><stop offset=\"1\" stop-color=\"#1a1b1d\"/></linearGradient>\n<linearGradient id=\"ef-grid-fade-alpha\" gradientUnits=\"userSpaceOnUse\" x1=\"850\" y1=\"1087.5\" x2=\"938\" y2=\"1119.5\"><stop offset=\"0\" stop-color=\"#fff\"/><stop offset=\".5\" stop-color=\"#474747\"/><stop offset=\"1\" stop-color=\"#000\"/></linearGradient>\n<mask id=\"ef-grid-fade-mask\" maskUnits=\"userSpaceOnUse\" x=\"-200\" y=\"-200\" width=\"1600\" height=\"1800\"><rect x=\"-200\" y=\"-200\" width=\"1600\" height=\"1800\" fill=\"url(#ef-grid-fade-alpha)\"/></mask>\n<path id=\"ef-rail-b1\" d=\"M423.5 889.4925L583 855.2\"/>\n<path id=\"ef-rail-b2\" d=\"M527 886.24L583 874.2\"/>\n<path id=\"ef-rail-house\" d=\"M583 855.2L761 816.93\"/>\n<path id=\"ef-rail-grid\" d=\"M580.5 901V974Q580.5 989.5 594 994.4L960 1127.5\"/>\n<clipPath id=\"ef-grid-gap\"><path d=\"M0 0H675V1408H0Z M746 0H1170V1408H746Z\"/></clipPath>\n<path id=\"ef-route-b1\" d=\"M423.5 980.545H562.5\"/>\n<path id=\"ef-route-b2\" d=\"M529 999.545H562.5\"/>\n<path id=\"ef-route-house\" d=\"M597 980.545H757\"/>\n<path id=\"ef-route-solar\" d=\"M561.3 689L563.9 694.4C572.6 712.4 580 728 580 750V827.2\"/>\n<path id=\"ef-route-solar-eave\" d=\"M561.3 689L563.9 694.4C572.6 712.4 580 728 580 750\"/>\n<path id=\"ef-route-solar-front\" d=\"M-2 2H77.2\"/>\n<path id=\"ef-route-solar-side\" d=\"M-1 -4.5H78.6\"/>\n<clipPath id=\"ef-solar-seam\"><rect x=\"550\" y=\"750\" width=\"50\" height=\"90\"/></clipPath>\n<path id=\"ef-route-grid\" d=\"M580.5 903V974Q580.5 989.5 594 994.4L938 1119.5\"/>\n<path id=\"ef-route-grid-riser\" d=\"M580.5 903V974Q580.5 989.5 594 994.4L594.28 994.5\"/>\n<path id=\"ef-route-grid-top\" d=\"M-11 -2H380\"/>\n<path id=\"ef-route-grid-side\" d=\"M-3 4.5H380\"/>\n<clipPath id=\"ef-grid-seam\"><path d=\"M604.25 966.21 583.75 1022.59 1053.65 1193.48 1074.15 1137.1Z\"/></clipPath>\n<g id=\"ef-house-pulse\" transform=\"matrix(1 -.215 0 1 0 0)\">\n  <g class=\"ef-front\" transform=\"translate(0 1.1)\">\n    \n    \n    \n    \n    \n    \n    \n    \n    \n    <use class=\"ef-pulse ef-p10\" href=\"#ef-route-house\"/>\n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    <use class=\"ef-pulse ef-p25\" href=\"#ef-route-house\"/>\n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    <use class=\"ef-pulse ef-p40\" href=\"#ef-route-house\"/>\n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    <use class=\"ef-pulse ef-p51\" href=\"#ef-route-house\"/>\n  </g>\n  <g class=\"ef-top\" transform=\"translate(0 976.10) matrix(1 0 1.76 1 0 0) translate(0 -981.50)\">\n    \n    \n    \n    \n    \n    \n    \n    \n    \n    <use class=\"ef-pulse ef-p10\" href=\"#ef-route-house\"/>\n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    <use class=\"ef-pulse ef-p25\" href=\"#ef-route-house\"/>\n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    <use class=\"ef-pulse ef-p40\" href=\"#ef-route-house\"/>\n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    <use class=\"ef-pulse ef-p51\" href=\"#ef-route-house\"/>\n  </g>\n</g>\n<g id=\"ef-cloudset\">\n<ellipse cx=\"90\" cy=\"46\" rx=\"330\" ry=\"92\" fill=\"url(#ef-c1)\" opacity=\".62\"/>\n<ellipse cx=\"1010\" cy=\"6\" rx=\"250\" ry=\"30\" fill=\"url(#ef-c2)\" opacity=\".8\"/>\n<ellipse cx=\"900\" cy=\"64\" rx=\"360\" ry=\"70\" fill=\"url(#ef-c3)\" opacity=\".42\"/>\n<ellipse cx=\"470\" cy=\"150\" rx=\"300\" ry=\"60\" fill=\"url(#ef-c3)\" opacity=\".22\"/>\n</g>\n<filter id=\"ef-frost-ice\" primitiveUnits=\"userSpaceOnUse\" x=\"-2%\" y=\"-2%\" width=\"104%\" height=\"104%\" color-interpolation-filters=\"sRGB\">\n  <feTurbulence type=\"fractalNoise\" baseFrequency=\".09\" numOctaves=\"3\" seed=\"11\" result=\"patch\"/>\n  <feComposite in=\"SourceGraphic\" in2=\"patch\" operator=\"arithmetic\" k2=\"1.25\" k3=\".5\" k4=\"-.48\" result=\"reach\"/>\n  <feComponentTransfer in=\"reach\" result=\"edge\"><feFuncA type=\"linear\" slope=\"2.2\" intercept=\"-.12\"/></feComponentTransfer>\n  <feTurbulence type=\"fractalNoise\" baseFrequency=\".9\" numOctaves=\"2\" seed=\"4\" result=\"grain\"/>\n  <feColorMatrix in=\"grain\" type=\"matrix\" values=\"0 0 0 0 .9  0 0 0 0 .94  0 0 0 0 .98  1.5 0 0 0 -.72\" result=\"crystals\"/>\n  <feComposite in=\"crystals\" in2=\"edge\" operator=\"in\" result=\"sparkle\"/>\n  <feFlood flood-color=\"#dfe9f3\" flood-opacity=\".3\"/>\n  <feComposite in2=\"edge\" operator=\"in\" result=\"veil\"/>\n  <feMerge><feMergeNode in=\"veil\"/><feMergeNode in=\"sparkle\"/></feMerge>\n</filter>\n<filter id=\"ef-frost-ice-back\" primitiveUnits=\"userSpaceOnUse\" x=\"-2%\" y=\"-2%\" width=\"104%\" height=\"104%\" color-interpolation-filters=\"sRGB\">\n  <feTurbulence type=\"fractalNoise\" baseFrequency=\".09\" numOctaves=\"3\" seed=\"17\" result=\"patch\"/>\n  <feComposite in=\"SourceGraphic\" in2=\"patch\" operator=\"arithmetic\" k2=\"1.25\" k3=\".5\" k4=\"-.48\" result=\"reach\"/>\n  <feComponentTransfer in=\"reach\" result=\"edge\"><feFuncA type=\"linear\" slope=\"2.2\" intercept=\"-.12\"/></feComponentTransfer>\n  <feTurbulence type=\"fractalNoise\" baseFrequency=\".9\" numOctaves=\"2\" seed=\"9\" result=\"grain\"/>\n  <feColorMatrix in=\"grain\" type=\"matrix\" values=\"0 0 0 0 .9  0 0 0 0 .94  0 0 0 0 .98  1.5 0 0 0 -.72\" result=\"crystals\"/>\n  <feComposite in=\"crystals\" in2=\"edge\" operator=\"in\" result=\"sparkle\"/>\n  <feFlood flood-color=\"#dfe9f3\" flood-opacity=\".3\"/>\n  <feComposite in2=\"edge\" operator=\"in\" result=\"veil\"/>\n  <feMerge><feMergeNode in=\"veil\"/><feMergeNode in=\"sparkle\"/></feMerge>\n</filter>\n<radialGradient id=\"ef-frost-roof\" cx=\".5\" cy=\".5\" r=\".7\"><stop offset=\"0\" stop-color=\"#fff\" stop-opacity=\".42\"/><stop offset=\"1\" stop-color=\"#fff\" stop-opacity=\".7\"/></radialGradient>\n<linearGradient id=\"ef-frost-front-foot\" gradientUnits=\"userSpaceOnUse\" x1=\"0\" y1=\"1144\" x2=\"0\" y2=\"1096\" gradientTransform=\"matrix(1 -.2525 0 1 0 0)\"><stop offset=\"0\" stop-color=\"#fff\" stop-opacity=\".5\"/><stop offset=\"1\" stop-color=\"#fff\" stop-opacity=\"0\"/></linearGradient>\n<linearGradient id=\"ef-frost-gable-foot\" gradientUnits=\"userSpaceOnUse\" x1=\"0\" y1=\"968\" x2=\"0\" y2=\"925\" gradientTransform=\"matrix(1 .355 0 1 0 0)\"><stop offset=\"0\" stop-color=\"#fff\" stop-opacity=\".55\"/><stop offset=\"1\" stop-color=\"#fff\" stop-opacity=\"0\"/></linearGradient>\n<linearGradient id=\"ef-frost-ground\" gradientUnits=\"userSpaceOnUse\" x1=\"0\" y1=\"860\" x2=\"0\" y2=\"1408\"><stop offset=\"0\" stop-color=\"#fff\" stop-opacity=\"0\"/><stop offset=\".22\" stop-color=\"#fff\" stop-opacity=\".9\"/><stop offset=\".55\" stop-color=\"#fff\" stop-opacity=\".5\"/><stop offset=\"1\" stop-color=\"#fff\" stop-opacity=\".2\"/></linearGradient>\n<filter id=\"ef-frost-rime\" primitiveUnits=\"userSpaceOnUse\" x=\"0\" y=\"0\" width=\"100%\" height=\"100%\" color-interpolation-filters=\"sRGB\">\n  <feTurbulence type=\"fractalNoise\" baseFrequency=\".0075 .028\" numOctaves=\"4\" seed=\"21\" result=\"patch\"/>\n  <feComposite in=\"SourceGraphic\" in2=\"patch\" operator=\"arithmetic\" k2=\"1\" k3=\"1.3\" k4=\"-1.02\" result=\"reach\"/>\n  <feComponentTransfer in=\"reach\" result=\"edge\"><feFuncA type=\"linear\" slope=\"1.6\" intercept=\"0\"/></feComponentTransfer>\n  <feFlood flood-color=\"#dde7f1\" flood-opacity=\".2\"/>\n  <feComposite in2=\"edge\" operator=\"in\" result=\"veil\"/>\n  <feTurbulence type=\"fractalNoise\" baseFrequency=\".5 1.4\" numOctaves=\"1\" seed=\"5\" result=\"grain\"/>\n  <feColorMatrix in=\"grain\" type=\"matrix\" values=\"0 0 0 0 .95  0 0 0 0 .97  0 0 0 0 1  6 0 0 0 -4.1\" result=\"glints\"/>\n  <feComposite in=\"glints\" in2=\"edge\" operator=\"in\" result=\"sparkle\"/>\n  <feMerge><feMergeNode in=\"veil\"/><feMergeNode in=\"sparkle\"/></feMerge>\n</filter>\n<radialGradient id=\"ef-frost-dot\"><stop offset=\"0\" stop-color=\"#fff\"/><stop offset=\".45\" stop-color=\"#fff\" stop-opacity=\".75\"/><stop offset=\"1\" stop-color=\"#fff\" stop-opacity=\"0\"/></radialGradient>\n<radialGradient id=\"ef-frost-sheet\" cx=\".5\" cy=\".42\" r=\".62\"><stop offset=\"0\" stop-color=\"#fff\" stop-opacity=\".12\"/><stop offset=\".72\" stop-color=\"#fff\" stop-opacity=\".18\"/><stop offset=\"1\" stop-color=\"#fff\" stop-opacity=\".5\"/></radialGradient>\n<clipPath id=\"ef-garage-opening\"><path d=\"M0 714 235 797.5 235 1047.5 0 964Z\"/></clipPath>\n<path id=\"ef-route-ev\" d=\"M89 905.45C79 906.77 72.5 904.77 68 898.32C62.5 889.59 60.7 872.01 60.7 845.01L60.7 834.01L60 815V740\"/>\n<path id=\"ef-route-ev-cable\" d=\"M89 905.45C79 906.77 72.5 904.77 68 898.32C62.5 889.59 60.7 872.01 60.7 845.01L60.7 834.01\"/>\n<path id=\"ef-route-ev-pipe\" d=\"M60 815V740\"/>\n<linearGradient id=\"ef-garage-side\" gradientUnits=\"userSpaceOnUse\" x1=\"0\" y1=\"0\" x2=\"240\" y2=\"0\"><stop offset=\"0\" stop-color=\"#202124\"/><stop offset=\"1\" stop-color=\"#141517\"/></linearGradient>\n<linearGradient id=\"ef-garage-floor\" gradientUnits=\"userSpaceOnUse\" x1=\"150\" y1=\"925\" x2=\"175\" y2=\"1015\"><stop offset=\"0\" stop-color=\"#17181a\"/><stop offset=\"1\" stop-color=\"#2b2c30\"/></linearGradient>\n<radialGradient id=\"ef-garage-vignette\" gradientUnits=\"userSpaceOnUse\" cx=\"95\" cy=\"835\" r=\"200\"><stop offset=\"0\" stop-color=\"#1a1008\" stop-opacity=\"0\"/><stop offset=\".42\" stop-color=\"#1a1008\" stop-opacity=\".04\"/><stop offset=\"1\" stop-color=\"#140e0a\" stop-opacity=\".66\"/></radialGradient>\n<linearGradient id=\"ef-garage-ceiling\" gradientUnits=\"userSpaceOnUse\" x1=\"0\" y1=\"715\" x2=\"0\" y2=\"850\"><stop offset=\"0\" stop-color=\"#0c0d12\" stop-opacity=\".62\"/><stop offset=\"1\" stop-color=\"#0c0d12\" stop-opacity=\"0\"/></linearGradient>\n<linearGradient id=\"ef-garage-wall-down\" gradientUnits=\"userSpaceOnUse\" x1=\"0\" y1=\"740\" x2=\"0\" y2=\"960\"><stop offset=\"0\" stop-color=\"#000\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#000\" stop-opacity=\".14\"/></linearGradient>\n<linearGradient id=\"ef-garage-wall-right\" gradientUnits=\"userSpaceOnUse\" x1=\"96\" y1=\"0\" x2=\"236\" y2=\"0\"><stop offset=\"0\" stop-color=\"#14100d\" stop-opacity=\"0\"/><stop offset=\".44\" stop-color=\"#14100d\" stop-opacity=\".46\"/><stop offset=\"1\" stop-color=\"#14100d\" stop-opacity=\".88\"/></linearGradient>\n<linearGradient id=\"ef-garage-lintel-shade\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-opacity=\".7\"/><stop offset=\"1\" stop-opacity=\"0\"/></linearGradient>\n<radialGradient id=\"ef-garage-lamp\"><stop offset=\"0\" stop-color=\"#ffe9c4\" stop-opacity=\".2\"/><stop offset=\".55\" stop-color=\"#ffe9c4\" stop-opacity=\".06\"/><stop offset=\"1\" stop-color=\"#ffe9c4\" stop-opacity=\"0\"/></radialGradient>\n<linearGradient id=\"ef-garage-slat\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#46484c\"/><stop offset=\".6\" stop-color=\"#36383b\"/><stop offset=\"1\" stop-color=\"#202124\"/></linearGradient>\n<linearGradient id=\"ef-ev-body\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#a3a7ad\"/><stop offset=\".18\" stop-color=\"#7c8086\"/><stop offset=\".6\" stop-color=\"#55595e\"/><stop offset=\"1\" stop-color=\"#2f3236\"/></linearGradient>\n<linearGradient id=\"ef-ev-face\" x1=\"0\" y1=\"0\" x2=\".5\" y2=\"1\"><stop offset=\"0\" stop-color=\"#eceef0\"/><stop offset=\"1\" stop-color=\"#b9bcc1\"/></linearGradient>\n<linearGradient id=\"ef-ev-glass\" x1=\"0\" y1=\"0\" x2=\".4\" y2=\"1\"><stop offset=\"0\" stop-color=\"#2a2d33\"/><stop offset=\"1\" stop-color=\"#15161a\"/></linearGradient>\n<linearGradient id=\"ef-window-reflection-fade\" gradientUnits=\"userSpaceOnUse\" x1=\"844\" y1=\"935\" x2=\"844\" y2=\"1195\"><stop offset=\"0\" stop-color=\"#fff\" stop-opacity=\".16\"/><stop offset=\".20\" stop-color=\"#fff\"/><stop offset=\".62\" stop-color=\"#fff\" stop-opacity=\".46\"/><stop offset=\"1\" stop-color=\"#fff\" stop-opacity=\"0\"/></linearGradient>\n<mask id=\"ef-window-reflection-mask\" maskUnits=\"userSpaceOnUse\" x=\"720\" y=\"890\" width=\"250\" height=\"320\"><rect x=\"720\" y=\"890\" width=\"250\" height=\"320\" fill=\"url(#ef-window-reflection-fade)\"/></mask>\n<linearGradient id=\"ef-lintel-shade\" gradientUnits=\"userSpaceOnUse\" x1=\"112\" y1=\"756\" x2=\"97.3\" y2=\"797.5\"><stop offset=\"0\" stop-color=\"#151926\" stop-opacity=\".62\"/><stop offset=\".35\" stop-color=\"#151926\" stop-opacity=\".2\"/><stop offset=\"1\" stop-color=\"#151926\" stop-opacity=\"0\"/></linearGradient>\n<linearGradient id=\"ef-corner-shade\" gradientUnits=\"userSpaceOnUse\" x1=\"290\" y1=\"0\" x2=\"345\" y2=\"0\"><stop offset=\"0\" stop-color=\"#26241f\" stop-opacity=\".08\"/><stop offset=\"1\" stop-color=\"#26241f\" stop-opacity=\"0\"/></linearGradient>\n<filter id=\"ef-array-shadow\" x=\"-.1\" y=\"-.1\" width=\"1.2\" height=\"1.2\"><feGaussianBlur stdDeviation=\"2.25\"/></filter>\n<filter id=\"ef-material-noise\" x=\"0\" y=\"0\" width=\"100%\" height=\"100%\" color-interpolation-filters=\"sRGB\">\n  <feTurbulence type=\"fractalNoise\" baseFrequency=\".68\" numOctaves=\"2\" stitchTiles=\"stitch\"/>\n  <feColorMatrix type=\"saturate\" values=\"0\"/>\n</filter>\n<filter id=\"ef-stucco\" x=\"0\" y=\"0\" width=\"100%\" height=\"100%\" color-interpolation-filters=\"sRGB\">\n  <feTurbulence type=\"fractalNoise\" baseFrequency=\"1.05 1.35\" numOctaves=\"2\" seed=\"19\" stitchTiles=\"stitch\"/>\n  <feDiffuseLighting surfaceScale=\"1.15\" diffuseConstant=\"1.06\" lighting-color=\"#e6e7f0\"><feDistantLight azimuth=\"244\" elevation=\"45\"/></feDiffuseLighting>\n</filter>\n<pattern id=\"ef-stucco-relief\" patternUnits=\"userSpaceOnUse\" width=\"160\" height=\"160\">\n  <rect width=\"160\" height=\"160\" filter=\"url(#ef-stucco)\"/>\n</pattern>\n<pattern id=\"ef-render-grain\" patternUnits=\"userSpaceOnUse\" width=\"96\" height=\"96\">\n  <rect width=\"96\" height=\"96\" filter=\"url(#ef-material-noise)\"/>\n</pattern>\n<pattern id=\"ef-polished-grain\" href=\"#ef-render-grain\" patternTransform=\"scale(3.8 .56)\"/>\n<radialGradient id=\"ef-garage-light\">\n  <stop stop-color=\"#fff0cc\"/><stop offset=\".38\" stop-color=\"#f5d2a4\" stop-opacity=\".86\"/>\n  <stop offset=\".72\" stop-color=\"#dbb082\" stop-opacity=\".40\"/><stop offset=\"1\" stop-color=\"#ce9f72\" stop-opacity=\"0\"/>\n</radialGradient>\n<linearGradient id=\"ef-window-casing\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\".8\">\n  <stop stop-color=\"#4e5056\"/><stop offset=\".32\" stop-color=\"#35373c\"/><stop offset=\".78\" stop-color=\"#43454b\"/><stop offset=\"1\" stop-color=\"#2c2e33\"/>\n</linearGradient>\n<linearGradient id=\"ef-pane-reveal\" x1=\"0\" y1=\"0\" x2=\".72\" y2=\"1\">\n  <stop stop-color=\"#1b1c20\"/><stop offset=\".46\" stop-color=\"#584e44\"/><stop offset=\"1\" stop-color=\"#e8d4b2\"/>\n</linearGradient>\n<linearGradient id=\"ef-wall-bounce\" x1=\"0\" y1=\".2\" x2=\".94\" y2=\".8\">\n  <stop stop-color=\"#fff\" stop-opacity=\".09\"/><stop offset=\".46\" stop-color=\"#fff\" stop-opacity=\"0\"/>\n  <stop offset=\"1\" stop-color=\"#76798d\" stop-opacity=\".07\"/>\n</linearGradient>\n<clipPath id=\"ef-facade-clip\"><path d=\"M289 806 946 664.745 947.5 922 290 1071Z\"/></clipPath>\n<linearGradient id=\"ef-plinth-front\" gradientUnits=\"userSpaceOnUse\" x1=\"290\" y1=\"0\" x2=\"948\" y2=\"0\">\n  <stop stop-color=\"var(--ef-plinth-end,#6c6e74)\"/><stop offset=\".14\" stop-color=\"var(--ef-plinth-shade,#606268)\"/>\n  <stop offset=\".43\" stop-color=\"var(--ef-plinth-shadow,#585a60)\"/><stop offset=\".67\" stop-color=\"var(--ef-plinth-mid,#6e7076)\"/>\n  <stop offset=\".83\" stop-color=\"var(--ef-plinth-mid,#686a70)\"/><stop offset=\"1\" stop-color=\"var(--ef-plinth-end,#72747a)\"/>\n</linearGradient>\n<linearGradient id=\"ef-plinth-return\" x2=\"1\" y2=\".35\">\n  <stop stop-color=\"var(--ef-plinth-jamb,#5c5f68)\"/><stop offset=\".32\" stop-color=\"var(--ef-plinth-side,#6c707a)\"/>\n  <stop offset=\"1\" stop-color=\"var(--ef-plinth-side,#727680)\"/>\n</linearGradient>\n<linearGradient id=\"ef-cast-fade\" gradientUnits=\"userSpaceOnUse\" x1=\"845\" y1=\"0\" x2=\"960\" y2=\"0\">\n  <stop stop-color=\"white\"/><stop offset=\".55\" stop-color=\"#d3d3d3\"/><stop offset=\"1\" stop-color=\"black\"/>\n</linearGradient>\n<mask id=\"ef-cast-mask\" maskUnits=\"userSpaceOnUse\" x=\"536\" y=\"878\" width=\"430\" height=\"275\">\n  <rect x=\"536\" y=\"878\" width=\"430\" height=\"275\" fill=\"url(#ef-cast-fade)\"/>\n</mask>\n<filter id=\"ef-contact-shadow\" x=\"-15%\" y=\"-30%\" width=\"130%\" height=\"160%\"><feGaussianBlur stdDeviation=\"1.0\"/></filter>\n<filter id=\"ef-cast-shadow\" filterUnits=\"userSpaceOnUse\" x=\"220\" y=\"655\" width=\"805\" height=\"530\"><feGaussianBlur stdDeviation=\"3.2\"/></filter>\n<filter id=\"ef-wall-shadow\" filterUnits=\"userSpaceOnUse\" x=\"245\" y=\"645\" width=\"750\" height=\"465\"><feGaussianBlur stdDeviation=\"4.0\"/></filter>\n<clipPath id=\"ef-floor-plane\"><path d=\"M0 967 290 1072 948 929Q1035 907 1170 909V1408H0Z\"/></clipPath>\n<filter id=\"ef-eave-penumbra\" x=\"-10%\" y=\"-40%\" width=\"120%\" height=\"180%\"><feGaussianBlur stdDeviation=\"6.8\"/></filter>\n<filter id=\"ef-glazing-shadow\" x=\"-25%\" y=\"-25%\" width=\"150%\" height=\"150%\"><feGaussianBlur stdDeviation=\"1.8\"/></filter>\n<linearGradient id=\"ef-pane-day-grad\" gradientUnits=\"userSpaceOnUse\" x1=\"912\" y1=\"714\" x2=\"774\" y2=\"870\">\n  <stop offset=\"0\" stop-color=\"#fae8c5\"/>\n  <stop offset=\".34\" stop-color=\"#f5dfb4\"/>\n  <stop offset=\".68\" stop-color=\"#e8cfa6\"/>\n  <stop offset=\"1\" stop-color=\"#dac098\"/>\n</linearGradient>\n<radialGradient id=\"ef-pane-night-grad\" gradientUnits=\"userSpaceOnUse\" cx=\"844\" cy=\"788\" r=\"126\">\n  <stop offset=\"0\" stop-color=\"#fffbe0\"/>\n  <stop offset=\".38\" stop-color=\"#ffeab0\"/>\n  <stop offset=\".74\" stop-color=\"#fad398\"/>\n  <stop offset=\"1\" stop-color=\"#f4c78d\"/>\n</radialGradient>\n<radialGradient id=\"ef-pane-night-lift\" gradientUnits=\"userSpaceOnUse\" cx=\"888\" cy=\"738\" r=\"78\">\n  <stop offset=\"0\" stop-color=\"#fff8dc\" stop-opacity=\".48\"/>\n  <stop offset=\"1\" stop-color=\"#ffe9b2\" stop-opacity=\"0\"/>\n</radialGradient>\n<clipPath id=\"ef-light-panes-clip\"><path d=\"M769.5 743.5 837.5 728.88 837.5 787.28 769.5 801.9ZM851.5 725.87 919 711.3575 919 769.7575 851.5 784.27ZM769.5 814.1 837.5 799.48 837.5 858.18 769.5 872.8ZM851.5 796.47 919 781.9575 919 840.6575 851.5 855.17Z\"/></clipPath>\n<linearGradient id=\"ef-floor-fade\" x2=\"0\" y2=\"1\">\n  <stop offset=\"0\" stop-color=\"white\" stop-opacity=\"0\"/><stop offset=\".18\" stop-color=\"white\" stop-opacity=\".22\"/>\n  <stop offset=\".38\" stop-color=\"white\" stop-opacity=\".78\"/><stop offset=\".54\" stop-color=\"white\"/>\n</linearGradient>\n<mask id=\"ef-floor-horizon\" maskUnits=\"userSpaceOnUse\" x=\"0\" y=\"680\" width=\"1170\" height=\"728\">\n  <rect y=\"680\" width=\"1170\" height=\"728\" fill=\"url(#ef-floor-fade)\"/>\n</mask>\n<linearGradient id=\"ef-grain-fade\" x2=\"0\" y2=\"1\">\n  <stop stop-color=\"#fff\" stop-opacity=\"0\"/><stop offset=\".25\" stop-color=\"#fff\"/>\n  <stop offset=\".7\" stop-color=\"#fff\" stop-opacity=\".6\"/><stop offset=\"1\" stop-color=\"#fff\" stop-opacity=\"0\"/>\n</linearGradient>\n<mask id=\"ef-ground-grain-fade\" x=\"0\" y=\"0\" width=\"100%\" height=\"100%\"><rect y=\"880\" width=\"1170\" height=\"528\" fill=\"url(#ef-grain-fade)\"/></mask>\n<linearGradient id=\"ef-garage-sill\" gradientUnits=\"userSpaceOnUse\" x2=\"0\" y2=\"4.2\" gradientTransform=\"matrix(1 .35532 0 1 0 963.2)\">\n  <stop stop-color=\"#f2f4fa\"/><stop offset=\".25\" stop-color=\"#c9ccd6\"/><stop offset=\".8\" stop-color=\"#a2a5b0\"/><stop offset=\"1\" stop-color=\"#d8dbe4\"/>\n</linearGradient>\n<linearGradient id=\"ef-rake-metal\" x2=\"1\" y2=\".4\">\n  <stop stop-color=\"#5c5f6a\"/><stop offset=\".4\" stop-color=\"#707480\"/><stop offset=\"1\" stop-color=\"#4c4f5a\"/>\n</linearGradient>\n<linearGradient id=\"ef-fascia-metal\" gradientUnits=\"userSpaceOnUse\" x2=\"0\" y2=\"10\" gradientTransform=\"matrix(1 -.22334 0 1 0 864.4)\">\n  <stop stop-color=\"#6b6e78\"/><stop offset=\".16\" stop-color=\"#545762\"/><stop offset=\".74\" stop-color=\"#484b56\"/><stop offset=\"1\" stop-color=\"#32353f\"/>\n</linearGradient>\n<linearGradient id=\"ef-jamb-return\"><stop stop-color=\"#8b8d96\"/><stop offset=\".53\" stop-color=\"#585a64\"/><stop offset=\"1\" stop-color=\"#74767e\"/></linearGradient>\n<linearGradient id=\"ef-wall-foot-fade\" gradientUnits=\"userSpaceOnUse\" x1=\"430\" y1=\"0\" x2=\"640\" y2=\"0\"><stop offset=\"0\" stop-color=\"#fff\"/><stop offset=\"1\" stop-color=\"#fff\" stop-opacity=\"0\"/></linearGradient>\n<mask id=\"ef-wall-foot-mask\" maskUnits=\"userSpaceOnUse\" x=\"280\" y=\"650\" width=\"680\" height=\"430\"><rect x=\"280\" y=\"650\" width=\"680\" height=\"430\" fill=\"url(#ef-wall-foot-fade)\"/></mask>\n<linearGradient id=\"ef-wall-foot\" gradientUnits=\"userSpaceOnUse\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"270\" gradientTransform=\"matrix(1 -.2207 0 1 0 806)\"><stop offset=\"0\" stop-color=\"#2c3040\" stop-opacity=\"0\"/><stop offset=\".5\" stop-color=\"#2c3040\" stop-opacity=\".04\"/><stop offset=\"1\" stop-color=\"#2c3040\" stop-opacity=\".14\"/></linearGradient>\n<linearGradient id=\"ef-wall-right\" gradientUnits=\"userSpaceOnUse\" x1=\"560\" y1=\"0\" x2=\"946\" y2=\"0\"><stop offset=\"0\" stop-color=\"#2a2c36\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#2a2c36\" stop-opacity=\".1\"/></linearGradient>\n<filter id=\"ef-ao-blur\" x=\"-10%\" y=\"-60%\" width=\"120%\" height=\"220%\"><feGaussianBlur stdDeviation=\"2.8\"/></filter>\n<linearGradient id=\"ef-eave-shade\" gradientUnits=\"userSpaceOnUse\" x1=\"620\" y1=\"731\" x2=\"627.5\" y2=\"766\"><stop offset=\"0\" stop-color=\"#141620\" stop-opacity=\".64\"/><stop offset=\".26\" stop-color=\"#202230\" stop-opacity=\".34\"/><stop offset=\".60\" stop-color=\"#242533\" stop-opacity=\".11\"/><stop offset=\"1\" stop-color=\"#26241f\" stop-opacity=\"0\"/></linearGradient>\n<linearGradient id=\"ef-rake-shade\" gradientUnits=\"userSpaceOnUse\" x1=\"180\" y1=\"660\" x2=\"169\" y2=\"668.4\"><stop offset=\"0\" stop-color=\"#1c1e28\" stop-opacity=\".50\"/><stop offset=\".35\" stop-color=\"#232530\" stop-opacity=\".22\"/><stop offset=\"1\" stop-color=\"#26241f\" stop-opacity=\"0\"/></linearGradient><linearGradient id=\"ef-rake-shade-l\" gradientUnits=\"userSpaceOnUse\" x1=\"35\" y1=\"540.8\" x2=\"40.5\" y2=\"547.8\"><stop offset=\"0\" stop-color=\"#1c1e28\" stop-opacity=\".46\"/><stop offset=\".35\" stop-color=\"#232530\" stop-opacity=\".20\"/><stop offset=\"1\" stop-color=\"#26241f\" stop-opacity=\"0\"/></linearGradient>\n<radialGradient id=\"ef-window-spill-g\" cx=\".5\" cy=\".5\" r=\".5\"><stop offset=\"0\" stop-color=\"#ffdfa8\" stop-opacity=\".76\"/><stop offset=\".48\" stop-color=\"#f4be82\" stop-opacity=\".38\"/><stop offset=\"1\" stop-color=\"#e2a46c\" stop-opacity=\"0\"/></radialGradient>\n<radialGradient id=\"ef-strip-spill\" cx=\".5\" cy=\".5\" r=\".5\"><stop offset=\"0\" style=\"stop-color:var(--ef-b1-color,#84e88a)\" stop-opacity=\".36\"/><stop offset=\".50\" style=\"stop-color:var(--ef-b1-color,#84e88a)\" stop-opacity=\".14\"/><stop offset=\"1\" style=\"stop-color:var(--ef-b1-color,#84e88a)\" stop-opacity=\"0\"/></radialGradient>\n<radialGradient id=\"ef-strip-spill-b2\" cx=\".5\" cy=\".5\" r=\".5\"><stop offset=\"0\" style=\"stop-color:var(--ef-b2-color,#64b8ff)\" stop-opacity=\".34\"/><stop offset=\".50\" style=\"stop-color:var(--ef-b2-color,#64b8ff)\" stop-opacity=\".13\"/><stop offset=\"1\" style=\"stop-color:var(--ef-b2-color,#64b8ff)\" stop-opacity=\"0\"/></radialGradient>\n<filter id=\"ef-led-reflection\" x=\"-150%\" y=\"-40%\" width=\"400%\" height=\"180%\"><feGaussianBlur stdDeviation=\"3.4 9.0\"/></filter>\n<filter id=\"ef-led-bloom\" x=\"-200%\" y=\"-40%\" width=\"500%\" height=\"180%\"><feGaussianBlur stdDeviation=\"7 14\"/></filter>\n<filter id=\"ef-rim-shadow\" x=\"-25%\" y=\"-25%\" width=\"150%\" height=\"150%\"><feGaussianBlur stdDeviation=\"2.2\"/></filter>\n<filter id=\"ef-reflection-soft\" x=\"-60%\" y=\"-60%\" width=\"220%\" height=\"220%\"><feGaussianBlur stdDeviation=\"6.2 16\"/></filter>\n<filter id=\"ef-reflection-blur\" x=\"-40%\" y=\"-40%\" width=\"180%\" height=\"180%\"><feGaussianBlur stdDeviation=\"5 9.5\"/></filter>\n</defs>\n<g id=\"ef-scene\">\n<g class=\"ef-bake\">\n<rect width=\"1170\" height=\"1408\" fill=\"url(#ef-sky)\"/>\n<rect id=\"ef-clear\" width=\"1170\" height=\"900\" fill=\"url(#ef-clear-g)\"/>\n<rect id=\"ef-night\" width=\"1170\" height=\"1000\" fill=\"url(#ef-night-g)\"/>\n<rect id=\"ef-dusk\" width=\"1170\" height=\"820\" fill=\"url(#ef-dusk-g)\"/>\n<ellipse id=\"ef-twilight\" cx=\"0\" cy=\"187\" rx=\"510\" ry=\"240\" fill=\"url(#ef-twilight-g)\"/>\n</g>\n<g id=\"ef-stars\" fill=\"#fff\"><circle cx=\"260.0\" cy=\"92.9\" r=\"1.3\" style=\"animation-duration:4.1s;animation-delay:-0.6s\"/><circle cx=\"202.1\" cy=\"140.5\" r=\"1.3\" style=\"animation-duration:5.3s;animation-delay:-0.4s\"/><circle cx=\"167.5\" cy=\"78.3\" r=\"1.3\" style=\"animation-duration:4.9s;animation-delay:-1.8s\"/><circle cx=\"112.7\" cy=\"83.2\" r=\"1.2\" style=\"animation-duration:3.2s;animation-delay:-1.6s\"/><circle cx=\"70.0\" cy=\"23.5\" r=\"1.0\" style=\"animation-duration:3.1s;animation-delay:-1.4s\"/><circle cx=\"688.2\" cy=\"41.2\" r=\"1.4\" style=\"animation-duration:3.2s;animation-delay:-0.3s\"/><circle cx=\"690.0\" cy=\"102.3\" r=\"1.3\" style=\"animation-duration:4.5s;animation-delay:-3.7s\"/><circle cx=\"602.7\" cy=\"122.8\" r=\"1.3\" style=\"animation-duration:3.4s;animation-delay:-0.8s\"/><circle cx=\"578.4\" cy=\"78.3\" r=\"1.0\" style=\"animation-duration:5.2s;animation-delay:-4.9s\"/><circle cx=\"518.5\" cy=\"68.9\" r=\"1.4\" style=\"animation-duration:5.0s;animation-delay:-2.0s\"/><circle cx=\"470.5\" cy=\"57.3\" r=\"1.3\" style=\"animation-duration:6.4s;animation-delay:-0.3s\"/><circle cx=\"400.0\" cy=\"88.8\" r=\"1.4\" style=\"animation-duration:6.0s;animation-delay:-1.7s\"/><circle cx=\"806.3\" cy=\"63.4\" r=\"1.2\" style=\"animation-duration:3.5s;animation-delay:-0.4s\"/><circle cx=\"786.0\" cy=\"66.1\" r=\"1.0\" style=\"animation-duration:4.1s;animation-delay:-3.3s\"/><circle cx=\"838.2\" cy=\"63.0\" r=\"0.9\" style=\"animation-duration:3.6s;animation-delay:-2.1s\"/><circle cx=\"826.6\" cy=\"49.5\" r=\"0.9\" style=\"animation-duration:5.2s;animation-delay:-1.9s\"/><circle cx=\"820.1\" cy=\"71.7\" r=\"0.8\" style=\"animation-duration:4.9s;animation-delay:-0.3s\"/><circle cx=\"833.8\" cy=\"44.3\" r=\"0.8\" style=\"animation-duration:3.2s;animation-delay:-0.7s\"/><circle cx=\"844.0\" cy=\"53.7\" r=\"0.7\" style=\"animation-duration:5.4s;animation-delay:-2.3s\"/><circle cx=\"975.9\" cy=\"124.8\" r=\"1.8\" style=\"animation-duration:4.1s;animation-delay:-2.4s\"/><circle cx=\"1063.2\" cy=\"137.5\" r=\"1.5\" style=\"animation-duration:4.6s;animation-delay:-1.4s\"/><circle cx=\"1034.3\" cy=\"95.0\" r=\"1.0\" style=\"animation-duration:5.8s;animation-delay:-4.0s\"/><circle cx=\"1017.9\" cy=\"234.2\" r=\"1.4\" style=\"animation-duration:3.9s;animation-delay:-2.2s\"/><circle cx=\"1030.9\" cy=\"225.6\" r=\"1.5\" style=\"animation-duration:4.8s;animation-delay:-4.2s\"/><circle cx=\"1043.3\" cy=\"215.1\" r=\"1.3\" style=\"animation-duration:5.6s;animation-delay:-1.6s\"/><circle cx=\"1033.4\" cy=\"280.4\" r=\"1.2\" style=\"animation-duration:6.4s;animation-delay:-0.8s\"/><circle cx=\"997.5\" cy=\"325.0\" r=\"1.4\" style=\"animation-duration:4.5s;animation-delay:-3.4s\"/><circle cx=\"1094.1\" cy=\"307.8\" r=\"1.9\" style=\"animation-duration:3.5s;animation-delay:-1.7s\"/></g>\n<g class=\"ef-bake\">\n<g id=\"ef-moon\" class=\"ef-celestial\">\n  <title id=\"ef-moon-title\">Moon</title>\n  <circle id=\"ef-moon-halo\" r=\"105\" fill=\"url(#ef-c6)\" opacity=\"0\"/>\n  <circle r=\"22\" fill=\"#333e51\" opacity=\".52\"/>\n  <g clip-path=\"url(#ef-moon-lit)\">\n    <circle r=\"22\" fill=\"url(#ef-moon-disc)\"/>\n    <path d=\"M-18-5Q-19-12-12-13L-6-10-1-11 4-7 1-2-5 1-12-2ZM8-2 14 0 16 5 13 9 8 8 4 4ZM-9 5-4 3 1 6 0 10-5 13-10 10Z\" fill=\"#69768a\" opacity=\".32\"/>\n    <g fill=\"#758296\" opacity=\".45\"><circle cx=\"9\" cy=\"-12\" r=\"2.3\"/><circle cx=\"12\" cy=\"11\" r=\"2.5\"/><circle cx=\"-12\" cy=\"12\" r=\"1.7\"/><circle cx=\"1\" cy=\"15\" r=\"2\"/></g>\n  </g>\n</g>\n<g id=\"ef-sun\" class=\"ef-celestial\">\n  <circle r=\"172\" fill=\"url(#ef-c7)\" opacity=\".56\"/>\n  <circle r=\"52\" fill=\"url(#ef-c7)\" opacity=\".55\"/>\n  <circle r=\"22\" fill=\"url(#ef-sun-disc)\"/>\n</g>\n<ellipse id=\"ef-glow\" cx=\"748\" cy=\"16\" rx=\"270\" ry=\"104\" fill=\"url(#ef-c4)\" opacity=\".74\"/>\n</g>\n<g id=\"ef-clouds\"><g id=\"ef-drift\">\n<use href=\"#ef-cloudset\" x=\"-2340\"/><use href=\"#ef-cloudset\" x=\"-1170\"/><use href=\"#ef-cloudset\"/><use href=\"#ef-cloudset\" x=\"1170\"/>\n</g></g>\n<rect id=\"ef-dusk-veil\" width=\"1170\" height=\"820\" fill=\"url(#ef-dusk-g)\"/>\n<rect id=\"ef-flash\" width=\"1170\" height=\"900\" fill=\"url(#ef-flash-g)\"/>\n<g class=\"ef-light-only ef-bake\" mask=\"url(#ef-floor-horizon)\">\n  <rect y=\"680\" width=\"1170\" height=\"728\" fill=\"url(#ef-slab)\"/>\n  <rect y=\"680\" width=\"1170\" height=\"728\" fill=\"url(#ef-slab-right-tint)\"/>\n  <ellipse cx=\"1015\" cy=\"1075\" rx=\"280\" ry=\"175\" transform=\"rotate(-12 1015 1075)\" fill=\"url(#ef-ground-sheen-r)\"/>\n  <g>\n    <ellipse cx=\"520\" cy=\"1005\" rx=\"680\" ry=\"192\" transform=\"rotate(-8 520 1005)\" fill=\"url(#ef-slab-shade)\"/>\n    <ellipse cx=\"860\" cy=\"952\" rx=\"185\" ry=\"52\" transform=\"rotate(-12 860 952)\" fill=\"url(#ef-slab-shade)\" opacity=\".52\"/>\n    <ellipse cx=\"990\" cy=\"935\" rx=\"108\" ry=\"30\" transform=\"rotate(-14 990 935)\" fill=\"url(#ef-corner-shadow-tail)\" opacity=\"0.75\" style=\"opacity:calc(.75 + .25 * var(--ef-darkness,0))\"/>\n    <path d=\"M-25 956 288 1072 948 926\" fill=\"none\" stroke=\"#2c2e36\" stroke-opacity=\".17\" stroke-width=\"30\" filter=\"url(#ef-floor-soft)\"/>\n  </g>\n</g>\n<g class=\"ef-frost\"><rect y=\"860\" width=\"1170\" height=\"548\" fill=\"url(#ef-frost-ground)\" filter=\"url(#ef-frost-rime)\"/></g>\n<g id=\"ef-shadow\" class=\"ef-bake\"><polygon points=\"-100,932.5 290,1071 306,1206 -84,1067.5\" fill=\"url(#ef-sh-g0)\"/><polygon points=\"290,1071 947.5,905 963.5,1040 306,1206\" fill=\"url(#ef-sh-f0)\"/><polygon points=\"-100,932.5 290,1071 334,1206 -56,1067.5\" fill=\"url(#ef-sh-g1)\"/><polygon points=\"290,1071 947.5,905 991.5,1040 334,1206\" fill=\"url(#ef-sh-f1)\"/><polygon points=\"-100,932.5 290,1071 364,1206 -26,1067.5\" fill=\"url(#ef-sh-g2)\"/><polygon points=\"290,1071 947.5,905 1021.5,1040 364,1206\" fill=\"url(#ef-sh-f2)\"/></g>\n<g class=\"ef-light-only ef-bake\">\n  <g clip-path=\"url(#ef-floor-plane)\">\n    <path d=\"M-16 964 229 1052 290 1073 948 929\" stroke=\"#303446\" stroke-width=\"38\" opacity=\".26\" fill=\"none\" filter=\"url(#ef-floor-soft)\"/>\n    <path d=\"M231 1052 290 1073 948 929\" fill=\"none\" stroke=\"#2f3548\" stroke-width=\"24\" opacity=\".20\" filter=\"url(#ef-floor-soft)\"/>\n  </g>\n  <g class=\"ef-garage-spill\" clip-path=\"url(#ef-floor-plane)\">\n    <g filter=\"url(#ef-polished-reflection)\">\n      <ellipse cx=\"96\" cy=\"1112\" rx=\"150\" ry=\"125\" fill=\"url(#ef-reflected-light)\" filter=\"url(#ef-spill-blur-c)\" opacity=\"0.07\" style=\"opacity:calc(.07 + .20 * var(--ef-darkness,0))\"/>\n      <ellipse cx=\"92\" cy=\"1076\" rx=\"82\" ry=\"68\" fill=\"url(#ef-reflected-light)\" filter=\"url(#ef-spill-blur-b)\" opacity=\"0.12\" style=\"opacity:calc(.12 + .28 * var(--ef-darkness,0))\"/>\n      <ellipse cx=\"90\" cy=\"1046\" rx=\"38\" ry=\"30\" fill=\"url(#ef-reflected-light)\" filter=\"url(#ef-spill-blur-a)\" opacity=\"0.22\" style=\"opacity:calc(.22 + .36 * var(--ef-darkness,0))\"/>\n    </g>\n  </g>\n  <g class=\"ef-pane-spill\" clip-path=\"url(#ef-floor-plane)\">\n    <g filter=\"url(#ef-polished-reflection)\">\n      <ellipse cx=\"846\" cy=\"1105\" rx=\"120\" ry=\"52\" fill=\"url(#ef-window-floor-pool)\" opacity=\"0.1\" style=\"opacity:calc(.10 + .20 * var(--ef-darkness,0))\"/>\n      <path d=\"M771 1190 836.5 1175.9175 836.5 1119.6175 771 1133.7ZM852.5 1172.4775 917.5 1158.5025 917.5 1102.2025 852.5 1116.1775ZM771 1118.7 836.5 1104.6175 836.5 1048.4175 771 1062.5ZM852.5 1101.1775 917.5 1087.2025 917.5 1031.0025 852.5 1044.9775Z\" fill=\"url(#ef-window-mirror-a)\" filter=\"url(#ef-pane-mirror-a)\" opacity=\"0.55\" style=\"opacity:calc(.55 + .45 * var(--ef-darkness,0))\"/>\n      <path d=\"M771 1190 836.5 1175.9175 836.5 1119.6175 771 1133.7ZM852.5 1172.4775 917.5 1158.5025 917.5 1102.2025 852.5 1116.1775ZM771 1118.7 836.5 1104.6175 836.5 1048.4175 771 1062.5ZM852.5 1101.1775 917.5 1087.2025 917.5 1031.0025 852.5 1044.9775Z\" fill=\"url(#ef-window-mirror-b)\" filter=\"url(#ef-pane-mirror-b)\" opacity=\"0.55\" style=\"opacity:calc(.55 + .45 * var(--ef-darkness,0))\"/>\n      <path d=\"M771 1190 836.5 1175.9175 836.5 1119.6175 771 1133.7ZM852.5 1172.4775 917.5 1158.5025 917.5 1102.2025 852.5 1116.1775ZM771 1118.7 836.5 1104.6175 836.5 1048.4175 771 1062.5ZM852.5 1101.1775 917.5 1087.2025 917.5 1031.0025 852.5 1044.9775Z\" fill=\"url(#ef-window-mirror-c)\" filter=\"url(#ef-pane-mirror-c)\" opacity=\"0.55\" style=\"opacity:calc(.55 + .45 * var(--ef-darkness,0))\"/>\n    </g>\n  </g>\n  <path d=\"M-60 908 290 1036 947 887Q1035 858 1170 888V1408H-60Z\" fill=\"url(#ef-polished-grain)\" mask=\"url(#ef-ground-grain-fade)\" opacity=\".074\"/>\n</g>\n<g class=\"ef-light-only ef-bake\" clip-path=\"url(#ef-floor-plane)\" fill=\"none\" stroke-linejoin=\"round\">\n  <path d=\"M234 1052 290 1072 948 929\" stroke=\"#1a1f30\" stroke-width=\"13\" opacity=\".32\" filter=\"url(#ef-cast-shadow)\"/>\n  <path d=\"M234 1052 290 1072 948 929\" stroke=\"#11131d\" stroke-width=\"4.2\" opacity=\".84\" filter=\"url(#ef-contact-shadow)\"/>\n</g>\n<g class=\"ef-bake\">\n<path d=\"M0 261.605 505 153.03 505 160.03 0 268.605Z\" style=\"fill:var(--ef-roof-edge,#2c2c2e)\"/>\n<path d=\"M0 268.605 505 160.03 672 382.14 75 510.495 63.5 512.5 0 553.5Z\" fill=\"url(#ef-roof-back)\"/>\n<g class=\"ef-light-only\" clip-path=\"url(#ef-back-roof-plane)\"><g transform=\"translate(-145 -125)\" opacity=\".36\">\n  <use href=\"#ef-sun-coating-glint\"/><use href=\"#ef-moon-coating-glint\"/>\n</g></g>\n<g class=\"ef-frost\"><path d=\"M0 268.605 505 160.03 672 382.14 75 510.495 63.5 512.5 0 553.5Z\" fill=\"url(#ef-frost-roof)\" filter=\"url(#ef-frost-ice)\"/></g>\n<path d=\"M0 505 24.54 537.6382 0 553.5Z\" style=\"fill:var(--ef-roof-edge,#2b2b2b)\"/>\n<path d=\"M0 268.605 505 160.03 672 382.14\" fill=\"none\" style=\"stroke:var(--ef-roof-line,#1d1d1f)\" stroke-width=\"1.5\"/>\n<g transform=\"translate(-258 -201.545)\">\n  <use href=\"#ef-pv-cast-shadow\"/>\n  <use id=\"ef-back-pv\" href=\"#ef-pv-array\"/>\n  <g clip-path=\"url(#ef-pv-glass)\"><g transform=\"translate(258 -55.47)\">\n    <use href=\"#ef-sun-shine\" opacity=\".73\"/><use href=\"#ef-moon-shine\"/>\n  </g></g>\n  <use class=\"ef-frost\" href=\"#ef-pv-frost-back\"/><use class=\"ef-snowcap\" href=\"#ef-pv-snowfall-back\"/>\n</g>\n<path d=\"M0 553.5 63.5 512.5 70 513.5 0 568Z\" style=\"fill:var(--ef-roof-edge,#272727)\"/>\n<path d=\"M0 560.2 63.5 516\" fill=\"none\" style=\"stroke:var(--ef-roof-line,#141414)\" stroke-width=\"1.4\"/>\n<path d=\"M0 568 70 513.5 289 806 290 1071 0 968Z\" fill=\"url(#ef-gable)\"/>\n<path class=\"ef-light-only\" d=\"M0 568 70 513.5 289 806 290 1071 0 968Z\" fill=\"url(#ef-stucco-relief)\" opacity=\".13\"/>\n<path d=\"M0 568 70 513.5 289 806 290 1071 0 968Z\" fill=\"url(#ef-gable-shade)\"/>\n<g class=\"ef-frost\"><path d=\"M0 568 70 513.5 289 806 290 1071 0 968Z\" fill=\"url(#ef-frost-gable-foot)\" filter=\"url(#ef-frost-ice)\"/></g>\n<path d=\"M0 701.3 244 788 244 1055 0 968.3Z\" style=\"fill:var(--ef-garage-wall,#191919)\"/>\n<g id=\"ef-garage-door\">\n<polygon points=\"0,714 235,797.5 235,1047.5 0,964\" style=\"fill:var(--ef-door,#2b2b2b)\"/>\n<path id=\"ef-door-slats\" d=\"M0 725.9L235 809.4M0 737.8L235 821.3M0 749.7L235 833.2M0 761.6L235 845.1M0 773.5L235 857M0 785.4L235 868.9M0 797.3L235 880.8M0 809.2L235 892.7M0 821.1L235 904.6M0 833L235 916.5M0 844.9L235 928.4M0 856.8L235 940.3M0 868.7L235 952.2M0 880.6L235 964.1M0 892.5L235 976M0 904.4L235 987.9M0 916.3L235 999.8M0 928.2L235 1011.7M0 940.1L235 1023.6M0 952L235 1035.5\" style=\"stroke:var(--ef-door-line,#1e1e1e);stroke-width:var(--ef-door-seam-width,1.3)\" fill=\"none\"/>\n<g transform=\"matrix(1 .35532 0 1 0 714)\">\n  <rect x=\"0\" y=\"238\" width=\"235\" height=\"6\" fill=\"url(#ef-garage-slat)\"/>\n  <rect x=\"0\" y=\"244\" width=\"235\" height=\"4.5\" fill=\"#595c61\"/>\n  <path d=\"M0 244.4H235\" stroke=\"#9a9da2\" stroke-opacity=\".7\" stroke-width=\".9\"/>\n  <rect x=\"0\" y=\"248.5\" width=\"235\" height=\"1.6\" fill=\"#0d0d0e\"/>\n</g>\n</g>\n<g id=\"ef-garage\" clip-path=\"url(#ef-garage-opening)\">\n  <rect x=\"-5\" y=\"700\" width=\"250\" height=\"360\" fill=\"url(#ef-garage-side)\"/>\n  <rect class=\"ef-light-only\" x=\"-5\" y=\"700\" width=\"250\" height=\"270\" fill=\"url(#ef-garage-wall-down)\"/>\n  <path d=\"M-5 930 245 872V1060H-5Z\" fill=\"url(#ef-garage-floor)\"/>\n  <rect class=\"ef-light-only\" x=\"-5\" y=\"700\" width=\"250\" height=\"360\" fill=\"url(#ef-garage-vignette)\" opacity=\"0.38\" style=\"opacity:calc(.38 + .22 * var(--ef-darkness,0))\"/>\n  <rect class=\"ef-light-only\" x=\"-5\" y=\"700\" width=\"250\" height=\"160\" fill=\"url(#ef-garage-ceiling)\"/>\n  <ellipse class=\"ef-garage-lamp\" cx=\"95\" cy=\"830\" rx=\"150\" ry=\"115\" fill=\"url(#ef-garage-lamp)\"/>\n  <ellipse class=\"ef-garage-lamp\" cx=\"140\" cy=\"985\" rx=\"125\" ry=\"32\" fill=\"url(#ef-garage-lamp)\" opacity=\".5\"/>\n  <path d=\"M-5 930 245 872\" stroke=\"#0b0b0c\" stroke-width=\"2\"/>\n  <path d=\"M-5 927.6 245 869.6\" stroke=\"#fff\" stroke-opacity=\".05\" stroke-width=\"1\"/>\n  <g class=\"ef-light-only\">\n    <path d=\"M-5 930.9L235 874.3\" fill=\"none\" stroke=\"#2a272a\" stroke-width=\"2.4\" opacity=\".42\"/>\n    <path d=\"M-5 928.6L140 894.6\" fill=\"none\" stroke=\"#d8d6dc\" stroke-width=\".9\" opacity=\".26\"/>\n    <g class=\"ef-garage-wash\" fill=\"url(#ef-garage-light)\">\n      <ellipse cx=\"62\" cy=\"792\" rx=\"124\" ry=\"138\"/>\n      <ellipse cx=\"90\" cy=\"984\" rx=\"130\" ry=\"44\" opacity=\".55\"/>\n    </g>\n    <path d=\"M96 700 245 700 245 872 96 906.6Z\" fill=\"url(#ef-garage-wall-right)\"/>\n    <path d=\"M-5 931 235 874.8V1050L-5 965.2Z\" fill=\"url(#ef-polished-grain)\" opacity=\".072\"/>\n    <path d=\"M0 964 235 1047.5\" stroke=\"#b9bac1\" stroke-width=\".7\"/>\n  </g>\n  <g id=\"ef-ev-drop\" fill=\"none\" stroke-width=\"13\">\n    <path class=\"ef-drop-pipe\" d=\"M60 815V740\" stroke=\"#4c4c4c\"/>\n    <g transform=\"matrix(1 -.2317 0 1 37 795.5)\">\n      <path d=\"M23.7 44V55C23.7 82 25.5 100 31 110C35.5 117.5 42 121 52 122\" stroke=\"#0e0f11\" stroke-width=\"3.4\" stroke-linecap=\"round\"/>\n      <path d=\"M23 50V56C23 82 24.8 99 30 108.5C33.5 114.5 38 118 44 120\" stroke=\"#4a4d53\" stroke-opacity=\".7\" stroke-width=\".9\"/>\n    </g>\n    <g id=\"ef-f-ev\" class=\"ef-flow\" data-route=\"ef-route-ev\" data-junction-end=\"\" data-flow=\"off\" style=\"--ef-source-color:var(--ef-ev-color,#9b7bea)\">\n     <g stroke-width=\"3.6\" data-junction-shift=\"-50.8\">\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p10\" href=\"#ef-route-ev-cable\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p25\" href=\"#ef-route-ev-cable\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p40\" href=\"#ef-route-ev-cable\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p51\" href=\"#ef-route-ev-cable\"/>\n     </g>\n     <g data-junction-shift=\"-109.75\">\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p10\" href=\"#ef-route-ev-pipe\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p25\" href=\"#ef-route-ev-pipe\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p40\" href=\"#ef-route-ev-pipe\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p51\" href=\"#ef-route-ev-pipe\"/>\n     </g>\n    </g>\n    <g id=\"ef-f-ev2\" class=\"ef-flow\" data-route=\"ef-route-ev\" data-junction-end=\"\" data-flow=\"off\" style=\"--ef-source-color:var(--ef-ev-color,#9b7bea)\">\n     <g stroke-width=\"3.6\" data-junction-shift=\"-50.8\">\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p10\" href=\"#ef-route-ev-cable\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p25\" href=\"#ef-route-ev-cable\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p40\" href=\"#ef-route-ev-cable\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p51\" href=\"#ef-route-ev-cable\"/>\n     </g>\n     <g data-junction-shift=\"-109.75\">\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p10\" href=\"#ef-route-ev-pipe\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p25\" href=\"#ef-route-ev-pipe\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p40\" href=\"#ef-route-ev-pipe\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p51\" href=\"#ef-route-ev-pipe\"/>\n     </g>\n    </g>\n    <g id=\"ef-f-ev3\" class=\"ef-flow\" data-route=\"ef-route-ev\" data-junction-end=\"\" data-flow=\"off\" style=\"--ef-source-color:var(--ef-ev-color,#9b7bea)\">\n     <g stroke-width=\"3.6\" data-junction-shift=\"-50.8\">\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p10\" href=\"#ef-route-ev-cable\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p25\" href=\"#ef-route-ev-cable\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p40\" href=\"#ef-route-ev-cable\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p51\" href=\"#ef-route-ev-cable\"/>\n     </g>\n     <g data-junction-shift=\"-109.75\">\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p10\" href=\"#ef-route-ev-pipe\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p25\" href=\"#ef-route-ev-pipe\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p40\" href=\"#ef-route-ev-pipe\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p51\" href=\"#ef-route-ev-pipe\"/>\n     </g>\n    </g>\n    <g id=\"ef-f-ev4\" class=\"ef-flow\" data-route=\"ef-route-ev\" data-junction-end=\"\" data-flow=\"off\" style=\"--ef-source-color:var(--ef-ev-color,#9b7bea)\">\n     <g stroke-width=\"3.6\" data-junction-shift=\"-50.8\">\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p10\" href=\"#ef-route-ev-cable\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p25\" href=\"#ef-route-ev-cable\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p40\" href=\"#ef-route-ev-cable\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p51\" href=\"#ef-route-ev-cable\"/>\n     </g>\n     <g data-junction-shift=\"-109.75\">\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p10\" href=\"#ef-route-ev-pipe\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p25\" href=\"#ef-route-ev-pipe\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p40\" href=\"#ef-route-ev-pipe\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p51\" href=\"#ef-route-ev-pipe\"/>\n     </g>\n    </g>\n    <path d=\"M60 815V740\" transform=\"translate(-4.4 .9)\" stroke=\"#000\" stroke-opacity=\".3\" stroke-width=\"4.2\"/>\n  </g>\n  <g id=\"ef-ev-charger\" transform=\"matrix(1 -.2317 0 1 45 793.64)\">\n    <rect x=\"1\" y=\"4\" width=\"35\" height=\"51\" rx=\"11\" fill=\"#000\" opacity=\".14\"/>\n    <rect x=\"2.5\" y=\"5.5\" width=\"31\" height=\"47\" rx=\"9\" fill=\"#000\" opacity=\".22\"/>\n    <path d=\"M26.05 1.1 34.75 6.2A8 8 0 0 1 38.7 13.1V43.1A8 8 0 0 1 30.7 51.1H16.7A8 8 0 0 1 12.65 50L3.95 44.9A8 8 0 0 1 0 38V8A8 8 0 0 1 8 0H22A8 8 0 0 1 26.05 1.1Z\" fill=\"url(#ef-ev-body)\"/>\n    <rect x=\"8.7\" y=\"5.1\" width=\"30\" height=\"46\" rx=\"8\" fill=\"url(#ef-ev-face)\"/>\n    <path d=\"M9.4 45V13.1Q9.4 5.8 16.7 5.8H31\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".55\" stroke-width=\".8\"/>\n    <rect x=\"12.7\" y=\"9.6\" width=\"22\" height=\"22\" rx=\"3.2\" fill=\"url(#ef-ev-glass)\"/>\n    <path d=\"M14.2 11H33.2L15 29.6Z\" fill=\"#fff\" opacity=\".07\"/>\n    <path d=\"M25.4 14.1 20.4 21.8H23.9L22.2 28.1 27.4 20H23.9Z\" class=\"ef-ev-led\"/>\n    <rect x=\"13.7\" y=\"36.6\" width=\"20\" height=\"5\" rx=\"2.5\" class=\"ef-ev-led\" opacity=\".28\"/>\n    <rect x=\"15.2\" y=\"38\" width=\"17\" height=\"2.2\" rx=\"1.1\" class=\"ef-ev-led\"/>\n    <g class=\"ef-light-only\">\n      <rect x=\"8.7\" y=\"5.1\" width=\"30\" height=\"46\" rx=\"7.5\" fill=\"url(#ef-ev-face)\"/>\n      <path d=\"M9.4 45V12.6Q9.4 5.8 16.2 5.8H31.5\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".75\" stroke-width=\".95\"/>\n      <rect x=\"13\" y=\"9.5\" width=\"21.4\" height=\"23.4\" rx=\"3.2\" fill=\"#14161b\"/>\n      <path d=\"M14.2 10.7H33.2L14.8 30.8Z\" fill=\"#fff\" opacity=\".07\"/>\n      <path d=\"M25.2 13.8 20.6 21.3H23.7L22.4 28.4 27.1 20.3H24Z\" fill=\"#4ce868\" filter=\"drop-shadow(0 0 .8px rgb(76 232 104/.55))\"/>\n      <rect x=\"15.2\" y=\"39.4\" width=\"17\" height=\"2.6\" rx=\"1.3\" fill=\"#78ec8b\" opacity=\".20\"/>\n      <rect x=\"16.6\" y=\"40.1\" width=\"14.2\" height=\"1.3\" rx=\".65\" fill=\"#a2f4ae\" opacity=\".52\"/>\n    </g>\n  </g>\n  <g id=\"ef-car\">\n    <g data-car=\"sedan\">\n      <image class=\"ef-car-shadow\" href=\"data:image/webp;base64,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\" x=\"52\" y=\"903.44\" width=\"192\" height=\"138\"/>\n      <image class=\"ef-car-pic\" href=\"data:image/webp;base64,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\" width=\"334\" height=\"340\" transform=\"matrix(.5 .06 0 .5 69 793.88)\"/>\n    </g>\n    <g data-car=\"suv\" display=\"none\">\n      <image class=\"ef-car-shadow\" href=\"data:image/webp;base64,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\" x=\"52\" y=\"902.03\" width=\"192\" height=\"145\"/>\n      <image class=\"ef-car-pic\" href=\"data:image/webp;base64,UklGRupdAABXRUJQVlA4WAoAAAAQAAAATQEAWAEAQUxQSAAMAAAR8Ids//un/f9dFzeCYAikRBBDQF9DEFGwuyIVRHkNqSDpgOVr7/3q8IXoe4gob+kevLqHrz0UfK0uBalgCFJCh0WwA6RIEEMFEQNPblzXH89n4szjeaPvfyJiAtDdkxERmHL2vOXr7tv64O6DYydbUrardWJ09xqAMU2SRD0yIoiOHFiy9keP7R37ZMIXuLVpNs6b0ZEkuz9GBDrOWrTuew//8+iEp5YyU9J0pLQ/PfDXv/3pqY0/+NE3h29evHiQmDajnWQ3RkYQ7fNWfvvht46nOyszJfkCSz7PMx8dOfj7Fx/euGHd9V8c7MHUjIhuioxA+9w1m//6zhl3VGZKvujKacrT19mP3vnbE1vuWLt4XqCLJiMAoGfJHS+OfeZ2Zabky1JSdvY0dfbY6J6d93ZDZAQAzLr6e384KttWpuQroyRlZsqdux5GAMCsZd/7/TG3Z0q+EkvKzOxuGAGAi7/3+49tW5mSr/DdCxkEMPCV3x6RbWXKM2GXwggAWPS9PadsO1OeKbsRBgHE0h2jLdtKyTNo18EggHnrHzsi25nyDNtdMAhg8Nt7J2w7Jc+8XQSDAOZt2HvGtlKembsFRgCYu2HvaduZ8ozdHTAAXLVhz2e2M+WZvAtgEOhZ++K47Ux5hm96DAK4fsdR25nyzN/sIgB8+VcHbSvlRtjgGAT6hvectZ1yU2xsDADLnz5uO9MNspkxCMz90SHbmXKjbGIMANc/NmEr5abZuBgE5vzogO2UG2jDYgBY+vBJ2yk30ibFINAz/KrsTDfV5hQBYOGWo7ZTbq4NiUFgzk/emLSVbrSNiAFgxfOnbKfccBtQBNC/Yb/tTLnxNh0GgSUPjttKuQk3GwaAr+5p2ZluyE2GAcz+7iHbKTfm5sIA5m06aivlBt1UGMCCJ07ZKTfrZsIAlj512k65aTcRBrB0V8tOuXk3Dwaw8OWWnXITbxoMYOGus3bKzbxZMIDBHaftlJt6oyAw9H8TdsrNvUkQPf8zYafc5BsEY+CQnXKzbxCBP3lSbvrNIXCzWm7+jYEx6wNnHQU2Ol1G5PxTqToK7HK6jAK3uOUyIgc+TdVRD3a55TLqwTqnyyiw4ESqjHqw4GPLRURi5bjTRRTg1nS6iALz37LkGmJg5XG35BoKYGM63V3OXAzM2WPJNUTgtk+ccg0Fep+2093nzMQeLD7slGuIwJ2nne5KZ6LAVU/Z6Rpi4MZjllxDAdw36XTXOtME5v/TlmuIxIaTTrmGAthhp7vamSQwf59TriESq8ed7nZnjAA3yekiCgztt+QaYmD1cae74RkhgE1yuogC/bssuYZIrPrIKddQABtbTnfNV7pA/25LriEGVh1zyjVEYFM63VVfyQKz/2DJRRRYMOJ0t33FIrH6pNNFRGBjOl1EgZ5dllxEgaGDTrmGGBged7o7vwIR+LmdLqJA71OWXESBBW875RpiYNW4W+7iryxB3JtOlxAj0POEJRcQgwCuP+SUq4cRALDgB6/L6W7/8mMAwNJNB87almuHAaBn9c53ZDtTrhwGAVy/44htZ8olePkwACzccti2UnIVXiYMAr13vjFpO+VKvCwYAJbsPG475WK8DBhAz7o9aWfK5XjJBYH5m4/aTrkiL7EgsPSxM7ZSrslLiQFgxZ60Uy7LSygArt1nO+XCvGQCiDtHbaVcmpdIELxzzFa6Oi+JIHDHYTvl+rwEGMDaETvlCr1oDGDFq3bKNXqxAli025ZcpReHgblPnLPSdXpRCAwft9OVejGIvqfslGuIHHrHKRfrxcDrbrlcL1zg5kxX0usupMDgpFRGAe51uooC/f9yuoqIBWNOVxGx7KTTddQz5pbLKHC15Ur6ibKUnnchkTxiFRKGzlVS4CuWK2mjs5R2lRKxv5KInmNWJS1oVVLgXqfriNhXSUTPJ1YdBZemCon4l9NlFLzRciFhr7OOgtdKLiTscdYRMX9SqqPAw06XEdnzkVRIGJp0IQWGna6k/ymmZ4vpX8X0eiWRfNsqJPSdqKX+U7W0uFVJgZWWK2ldMW10ltL2YnqqmP5ZSsRbtRRjlUT0fmpV0lUTtTT3XC0NTVZSYLnlSlpRTF8pplucpfSTYtpeTC+WEjFi1RHRd6KWFmQlBdZYrqTNzkIi9lUSMe+cVUfB25wuJOypJGLuaauOAr9yuo7II5UUWGO5jogDzjoKrLJcR8QBZx0F1liuI/Kws44CdzpdRmT/camOAtucLmNy8LRUR4FdTtcx5pyVKukOpyvpN6qlp11Lu4vpn8V02KqkOFJLvZ9+nml2MfV+rml2MfWP19KyVi2ttPz/5VYU08rPNa0ops3OUhqxSmm0mEaK6Z1iGi+md4pppJgOFNOLzlLaWky3WaW0pOVSnn3cqiS87iylncX0zWJa1FIpxQdWIQVedJbScCkR/aesSsIHtcSPamnwTC0tciUTi0spsNoqJGKpK5mYd8aqIxCHVUmBnzsLiRw4KdURAt91S3WEwMPOVBkxsN12SjUEEjf/K21npgoICGDpltEztq1U/SAIYGj95t+/bTtVPgCDaP/KX9PO+gHAiABw9YsTLqGOEcC8/0mpiAAGsM1ZRkDEUFp1BPKAs5AC9xXTCmlaUu0QV31mTaFMW6UD8qCyTZm2J09YpRP4lSczM223RnYs6nvVWTlk39tuPzeycREA9I1bhQNi9oZnd29dPx8Ag4G1ShUOiM4MAkBgo1sqHDDaiSkDO5wqnPMP/MbOOmJg3biVVQQE5v/BTlURAli9304VEUhgwwd2Zg0BQfTed9RWqoSAAHru3Gc7UxUEBoDljx23nSoggEGgf/0/03aqfgAwACzZNGpbmSofgEEANz74gW0rUxdIqSIBwCAQy7fuP+X2zJQ0DSlTtpVSjQBgAMDAmv85MO7Oyo5yx4nRT2w7UzUCMIIA0H/9dx979ciEPKXOHNuz5atzMPvmnWOynSlVSDsjiI5zvrxq/W133D68bvXCwQAAAsDSn/zrjG1nqkTayQjiPCOCYAQADA4/OzZp2ymVSGcypiSJqRkEgC/f8dt3bDtTVXIRGYH267cdTtuZqp12RgDA4p/vP2db5dPOAIAvf/PFI1YFAWAQAB901hAARg/mnrOqCAB52Hk+UuEEHjyflO1Mlc1yaSpl2v70lG0rpYIhZp1I2ZZStk+/Otw7cP2v3jhl25lSsSDwtJWZtn3ib99bgM4Dax4cPWvbmalKIQd3n7WtwztX9QFgkBEEgKH1Tx9L21amqqR94catG5YAQATRmREEEIvu3LlvwraVKZUIAx0jiPNkBNoHVm89dMbtqhCAEUFcWDKCADC4+t7dH026Ri46IwgAs7+4y1lA7YwIYpV1Hsp2FUw7OfeMNZ1MT5mZqheQB5SdpLR9/Inbfr7r0El3zMyUKiXwc7dkS2lbrw/3or3/6m/uPHTSnZWZUo2QQ+dspW2PbbsWQEQE0d539d2b//DWeMsdlZkpFQeIdaOf2JOHtywDwCDayQiiY+/ClT94cP+JljsrM1MqCxCYvfKrXwSAIKZPRgTRsXfhV767/a8j4y1PmVNKutQkZWb3AhLtQVxgMiKIzv0LVt+x7eWRo2c97bxUpGz35dmkAEYQF5uMiCA6c97Vwxs27Xzs+T8ceufYOTt1MSRlZkrurBPv7Hv696ku5lImIyKIaXPRy7aVKbWpPacpT/PUkVf/sPN76xf1AcBBqQKmJBmdCQArd590R8kX8LPjY3ufvvfbX7l6AFNzFn/kLITzZABzbnl69ORZt+v0iU8O7dv3zz9t33Tvj25bvnRgFqZmRAQJkH0npKIAIgCgb3DZ9TdevWzxQO8snG+0k5hu4G63ygJgBDFdxjRJ4kKScdhZF+0kI9gRl2Dg2larNi71wH1uFRIDu9yqI5Ax4lYdgZz3nlt1BGLuO26pjBDo/6udZQQCvzrtVBWBxMJ/2coiAgJYd9B2qoZAAmv3tmylKggIAkt2HLOtTNUPEARmrX7smG0rpeoBGAB6lm8/OGHbypRKB2AEAMxZs23kjNuVKdUNAEYQAIbWb3vjE3dWpqSaaWcEAaBn8brNfxv7zJ3rpp0RRMehFXdveX7f6ChWUDggxFEAAPAJAZ0BKk4BWQE+PRqLRCIhoRMpFnQgA8Szt3C2JxWMel9FqxhMyn885F2/29RzS/f++36Qucj6bv796Cv2y9dr0sf7/1AP6l/lusl9AD9o/Wc/9v7xfDL/df+x+6XtIf+n2AP/j6gHAZfg3+sf87+oHll+X/JHz3/I/rP8f/gP21/vXuc5x+2DUp+Zfhz9z/gv8x/4faT/e/mh/k/UP5F/1X9u/eT/A/IR+JfyD+4/2r++f8f/F+/78x/5P8t4rOjf6H/wf6/2CPVb5Z/h/7n/lv9//cf3r/AX5fzN/s/9Z/yvcB/zP9y/1P5gf3z///en/G8BvzX2AP5T/Zf9R/i/3m/sXxxf6n+a/1X7Oe6T88/v3/F/wv+r/93+W////2/RL+T/0v/Qf3H/M/9b/Gf///2feR7XP1l9nn9evvyQSxZoB0h3SqZzln/e7L+3n069DqgUoL0D8U5slGXSpQ+x6uSV51+Yhj35a5XXofUlrJMhOzhrod7pZn7aYuM0WXw3/aSfknMS4H/7BdkSdCqLdf2Q+YwwjYw4xHj59xbTV+KhCRYsz5CEAV8L2Y1+8F9rFf/4pkySyWFDpSQMzM4jTFZsBdfYbM9pHyeI85KzYC2JKQvuA3E3ZFeMUFurdIvQebSmsep79MPV1HCj4sgWXr6pmkryLpEUSZBNLQI2tsReDxSkul1gSaT+Hek6FEdXIgjrQcR4iDtKbIMX5vdo20gvjJHjIE4WZ+2mRh4TynswkJR94aoDmu6eAKrftm8Gpk3DyupxCG7fcNWYFd4SrmfkuaqItkHnnIZ8N1mluIiDXM4a7M5jDCDV5pqcAx+ZFJ9cbKiG6+sIFb71A+P5FFFmeXdbGbTT7mV6hOQ2kJvEjYbnMfCGK7vg0frgDQYlqL007ECNCV4G5QRW4Fw9zgN01nMi3gTXTIo2rDwKKkxZZXzb68AEUgo77PUO+TsAO7ET2xuUtta+QJhyqAnXdmNniFNRUQHNscigD/Lp7eG+FFCrSsgQy30/GqbmucF99r/NmTCF9CXe2bJr9GrMLthEcFJSVWf37knF5f++Tx3WSpBvUPBvfJRc6gg3LcyhELK0oUZ3GPpU6WO3/pqA3KJ8mZ/+NN/J7gdSV0D2yVoVddziN06PPiF/V63usWDqvxq4tz3nfe0CXiuiMAgbqaOTf9J404lNgxpV5nq58a+ZvGulLg5o/EL6Za8c1gkMMuWcBmA30WWdnuwj15glEPrduVYfklP89KppGIA+uZhKoVYhQVX4bFO0tkzYcCJ07usVktAuzJy7q3VCUvhHUqMtazV6F0VU3cfsTfF3DneaNesqjkuA85YbIdfe1z1RKYrgVI3Lfhn9L67Y0fMy22rR2aouAVJ0AzuhT8F6nRrGFujLvbsE3v/4AMuAbvzlTUjMocc5U0HN5RK8vcGfLM3UrY1C2UCbV7VaEmp0ni4WNkBAPrYeGRHiiek5ea/fS68kJiy4ta6gskqqFjxcf9z+zVfccE0VMFHFt7GANplVfLt6lrl/Pt9yIFHVSyk9m0Q4MaaxlnVsopQFbqihruJMWi0ULAIDZ0jWloEnzDpOSopaY9nGcpUq++St+rQww8dPg++fIip+k6F1lgsXtGQsNX3rsBqiPVeLpLaLIu+E3+qkI+Vl5xUVaYUqvyR0P6HXwK1pmd70WGQMq40ZDuhku8/Z0dGRqeZiDXnF8QcwWJ9HE9HLXZTkqIBEx/y39NZ83m+SBN4Qx3V+li1tRTUpPBxY6ZaorbI0XBz6GQfBWK49fBKewnE+5URMnHgtLTYpMggjcm+IJPlNx3r9+ax8IXIa4oarkl6byNLeqNTfUut2aEFPuVm59XKgWR1fLoG72vEzrJXFqurLfYpnkClGYsssgt8XqKFl0NbD2uT2a5iLD2UDxZm3kQKYzfBm6iRH1oynjnNwWfYNc9nepjpWufA0jU/oVFzPXoVCaZHUH5JhHpN7D0VREk8mMa4sO825fnyhp8PMbksAy+mlyXyDf5pa9q+qlxjJZ30PYDiTzQUMWOmQFTySYy7MLrI8Li2I1pYChYqkEmdlF8ULmrJxUndxW9zxHktu4A5xQK0saRfcx+8KWiLeA/AGv5RE+7t+/s2s3NYt4acEmbVO5HTaOskzm/+Z21ACLf6NgSWOiB8XlWtC+bwDiS99Mw8D2tJKmbycy7B+B0cKiUz29cULQyvgtZTLJcjIQR8TSJzMrxEd+WwAX4cWmoajBQw4aU9pUJerewOwqTBDmaVIzoLp/+wUFI5N0Du9FsqIxbEeRfxq6zQk6DsH6Y8uEyNeQ5vfb/tglWfidbLiN2+YV38Rt08rpMf6PrbMkj17NsxAFgPo5Py9lJLbm2aALJUsQnxLvWBEzqEPMKzYSXnAN8e0eZCroaQ5mDXnOmwmHQj2BTdHLeEtKWBS53VV5Nat7TfDt8P02h5Fm+UimlBFi8zI43OnuBPiZtK2Q5GxkZoQ3o9ufK67DRR0wY0cOOovB22lL31j1iS/x165Mo9CuNfG2JGEi1UVOVXtVDBZHOXpfdeSp739ufCwTNMxpPnQWlmpNlDxmLjm81vIy7jLRQrsHKrW5B/b50XQ/6Cx7gq690oT4fAvOnmJsx4rAlvOlVsz0z8HGYzQs/hkk3LS/3k2b33ME6RYsxtXcfIeB9cl4RyX3FL314MKJmiX5wKaQdJaOho0O3Snthrhs7C/XxUylrFvQORUZb0YBmAIQUbSkhYz31JM8SD9mgHSHc4A+fYlaCt1uzwiYds53f+6u3Gr7OamJhfyQDb/+1na0kct5JuLAtUqMKAWtQwk7SEixZoB0h3SzP23msPzQmpN25PvYScwAAD++v/QAAAwv50zOfkeZqnecpUfI4VLMfsNjB+cZak4wJu+UxAXGnGjah45Hs9JCXFLjbin2vWc7MSAcKwpuMPeInBlpNbM1Zot/LiyV1ZRDtCxtzThtOLcoSb4n/8mIZVduCxiY+/h42/b5cXPeqeNknnEyXYZp5WZVntde5aKQHPr83LAKQOW3LT/pa+sRmYDb8U0MbHLPgnwk6zcpj/4dpwhdUbew8J0EoAwd2q6arAIzRsAgZ5faT5Jp9Mv8XxivX/eXZT+cV5ioVTfSdqvUg2y+kO9VPqYMnAoErXar8aD2vfIgFc7D9ZBNOR0HI9+0aEcqwNpOW4ZbcuuBs15/mMUt4M+icDG5MVy+/ABWib1ArxhLPeHgHPgevJxzp8/a/sJNWwayJctX0WQr/oHCfPXzrWRnFP5HkvXKJlbewY9SGZblJtXpPO6rGJRqBm8+ZxumL/1XiCJrZbqtQaTlRC5CjBKzMcsJWLGNwjDY1ff5hhl/VoojCQ83yvNnWWJy1foPrqIS3sUo0DZUiAFEPR0ja/pK40uouic0hSFjrNxqZggBa4ZfG1Zi3gouVELLiGk3JPyUREcmBPdn8xau54xFx3YIthWoglpcf4IkmTD1r0Q4nyLlKD4hXz8LKjM2nIDZhow5J1nTt/ps3OBm9CiUBMlfIIDt4gMR+42znGd+ZuOtBY5iba1QqaGRfrKruqtqCQW4+eqwBUdW7Xz0pQ0a/TZe0VhefGMpp3/rjNra4MnY8rAqRfbYJY14RARM1l9IE+Qve3pkd46NOiHj0URmyTm2N8yog0o/T0tuYT81R0wgML5uuwqpDyRWW3IjmCjWJDYuNJ0lyE+CeRFAI8sTMC8Na0pAAAAFj/OmAPgnB4kc/CuV9J/idbe4Kl+EfHsMAc/ue+ooFoAlqImW/gelLu+9gqBrfVXVzSsh/10092wn4EorxBrqiOB/GWN5mWyfrO1piA4T/eaW09JafM7S9KrThEtvA62ueMk5Ltygnjq4xFusN9WiXn5xVK9w3yllEm1Tn4lKHOvjGTh32mr1bY6narni6UD1daQumorLpWknEvI4rPr6PrI834zDOU3Ustdojn7tQmjAHKMmFuP+/9B9dDkdbstaVP0WC/c+ChFQ9Cmg6z2aVbtj8ADANcnsFotbMF6oA++r54EEnnweCXwzcYEY3TG9SW4/b4hVV66Zg5ydtAeLVClDmEExuSdopxelvuShZ/uNFZFiBogcmjQ/844sRaceN8BQ2MxsAD1mqniAyU4lyRSo/t1tNF4097FntAzASOl/5TxtYVogkpGgHaqEc2UUSpGxixacH6AXt/fgR+PIX5/UEVRBXvUqZ0KTcAAOf+I0QVdQnsVa3BhNjg74JT5BTMWX3j97edeRFrAHpCwc14Gjl7IwmL1RSSGpwNbYdNL5nzY7rRxJFfisFPPOOhu6xK+MH+dk/Fx++jCI/+3k3PNTT5mOIIDlPSKkarJ4hyJJn9PEqSmEjwOGPmCMingBAXMl7DsDDDefTpOB8O8Z6pS+hcwSb6/5ZcHDuecTz/VdzqK8BjpJoLpG+xulZm+Qrz1/IieNGR6GSNP1967eD38dP5RUkvOAR4mED7ptBZGaeW0Su9Ut+JilYxrpsESySe/ToKCsQvhe86tVvSzMnKMLnFyW2DjE9r3MLVOL/8DiC31qb7dYYF5aD6FmheKH0q8FYcjQIlDvworG3iWrB2CWQQLsUzb6KDYCEmv+/0yCfMZPFwVjg+SAV5+WQUJ8Dv9S88//DasEfUFFI2Fi8woQPYLjiBfTbYu0MYHoVwzWoeqJqyPdMT3zmS2qyTPyrZOHaN8AXcPDxnSyS+4MLECB2/Cr6yIL0sa9G27spRibkI37I2lm0J/qdyz01YTA7Evz3Okx4f82WqcU5B7kh3LtG7blwtGjUc7aNWXny5ypFQ7QU/gK2v8n3trk5I7u2ZZk1X72RX2dxuxNNTJHyPidS2Y9QKxbCNHn/5g0sSK2CPsSh9B4el+w25MPfK0b0Y38mm4KCXvRjkSWOqE+nFGexWU11LiIRHh7eemuTFRL/BMs8kg1TSMbWSi9sAD3/mBZUCxy/g2BpQWhL+oNgw5Pm2sM/+GNZZvDBVHKK8a9QJfD9obyxy7OEbuNTrzZSe4vWNoma4NPXtGqtfr6pKisHiq7AxrLd258XSnC50Feg1CfVQEjesOtmZcQ3HWy6vl7ZU6YN4i1druW8LdQvX5btk87ee/H0TL3W3Q6++yzIA3mqrWru9yhSRLc3hvABFxEo5HuXIiWSTSF4C1GskifEtJFs0SI3rT97Jj3V+kfLp/eFagO31XpOMpZqDFsTSuMD/5eDlCOwGBVd9/CH3tAqeQ4kyGR66J6kILGKeHfeVGiNJFGtfUcptM0WOkWdMbIJ+Zb6k3xDNBZzjA7XpycTKjDsb5mY+MmP3L1OCVm+zYqGfQXRW5gQ8yHHJpbJwtfLoULjvnKUYcLHN7ap5nGrQsXDiFw0YbGUzpgbruW3sRqr4WroZDUP/3ct8su0084Z8ds8KGe9we7D2Ws8IJC93a411U1qPvliAUiutESpJbeGpc5tsywZ1t/pmaS/NtwcJ/PFfeTb1uXWxUXWYGyLa/xN9kPQNXl0pyHRfrvZwEWDNpjOB7GpEfZ17HbiVUgh4PAX/r5MFbbl82qHGHQMT+NJzZK5ooQV3hEyLCNI8QJRwbYU7gtvW4yA54vPrGNHqvGSxE84DGEoLCU/CMNtFEGrRLjof2hAR3S2QsY+PpKLbIOYwPES/V03HiV5RyKTwjdpRyLbmqZ2hWmvQeU3gDc6ZFj9FArAQkFFFwV54XYLnbnz67it87FBXMKnqSYT1quVCJQAPZKK2XCJzz7pw+eqMdx73avOpuKWqPpVqlqi220LNRcGPwevB/uaEr+14HSm2O2i7WTlElHEIuNuT2b4/gT1/Rf5afiWbu2VozK+tlPytpQkC9d7vmrXN0SQFtLOQR2z60sGma+pNa2kMVs2Rhy0ADzWpMLPgwXvtXCkl9MpdNFspU5YuMSzBFTfVEK2SOgcNxGJ9FblVFCWRFxV2OR6Ob6TnVTvqKassFwyMdAMEzlE+PilM6yuUdRYNKT03AaW1tiNFXZsfZWxfY9bXfnda/LQZb1l3o2ovtnYZ8OoqekvmWf4+YbvpPBeqFZam+yl2Hh81nUPzTK93fISRmIl7RPXdtQBKLu6X42dn/rixoBfCuRhBkT9wA0f5PlEPpA0EYJgaa5Y/uIc6RidH44cKj5gNg/VxwIWM+bbjQUfttoJJWMplMxIxnhGZCC5u+W1NojTYvaI3ABIOrPBrXBnOKJVfdQW87s1GFhcu3NC/5VWCF1Q9DJc+tYUUDmzn50iwRum8PasZz41mwyHdi/yLoqDetbCJEO00Zv9J4ixz6FW80m79fySyHVFA2jz44qZcXnFkjGCOQpETQkevuJEJ/vtRrI+mQuHFiLbFEHNIW54HAfYQzfJx552brnSnCQxxCX7vIZzka9Fr0NZFC8XI8VmpKLrjG17OWwblN90VP4hC3B227qxFmJYiNrLMsh51m1TgQ9hLCpenPf6V+zihQvDov9I3FW4VIGOMQg1KBT7QCPkmszwyngEGyPNBo6Lgfx8cpMhfXreXEmtcxGPIk2OFFh/NVlUl5X18v4WzdK8LAcj2dT3Zou1sXEQelHy2dxwQXVNOREVgB00WF2ucUl1D4zLeryj9jN7aJpWearhfWIp4TwjG8Uhng+EnVpAebO/BSprzDSoA/eFRoV8QDPFMAfbiZ7+c7lSxqmJv6a0s6ocqehO8qVW03AArS2otV0bWvQg9ePGSZ8EaTF4INZ+YeBmQIsofLtyhOA0+mx5kXRhIZPkt6iM5mjWSWMK3GWPd3tra5npt7ySqM/HmEdJN0Sv7JG4TJ2PBzVUa8qDqf5tKVtFhyFlRYZC14754k6DtuCilUvoo1Eh6wjrNPun88/JulKDYEVo3JROhDa1B8VSuMtE+dHh1a2US5rMaNPamORL204audBRRZiETJKJVDv4AqJQrRHY9sMZLJS9vApYCwRWbJ7dfLMCD3RWE9AkXYX5f73IuDp9YcYrec8n7li6HfFGajGcA2rqiiFfthTdrrylB5tLVCy99QYdiA3cHcYzFTQEjItNZ27KmrYr7PttqR4yRQKcaYWLwo9ENuq6Y7vb8BDwFwC4jSwqWePfRZs01O29TG3njZ7yABaLH6wAXmsRHn3m159B4Krb+TQNGWQVyaU+CPTaMiqXKSNIewJvh78f7yVbow3JyPVXld5zggK6TNrPXDMCe3O/Dnh3bL8fyvDx7B1naTc9jtu4WhuvPgf+B1Wqm4If3/ADgJ+Bi1xrnfignTztHxbav+NS1jhTMt/GR1wZv6tGAHKGrSU++AKMQ37tnsDzCU4yZExfxBmRmbUScKhHtKFPb7fARtoGnWPZTyno2nX8t2lELqCgc/8fCiiuhpohVIwtT/CpnjozPS/Up4a5U5OKHHCG7tL+u0+OkubFznGNiXjlzhZAu3fXHZ8zTSSbZerDF+oUCn96FiLfkeTL0o8RjHmd9VKlHRQH5lKhD9zkxoVSoh7wywWS6ooxx83I5IgW49KEB88RfXW4RF8pjzCIsktchLu9yGO4l193aXR0wGaDe8l/3rKYy7FAP7Wj+Xo23GAErdeA7ypW7XbcGh0vC8w2YD9VcZ6t3bod49Zui1Q+euWQ41CusGbcjcncBvhFVNYHjofvyzeXYG2fEUhbeHUb5qoBqBKHsxAr8Tz9lmV8kWO1UYnRNxA159RpdOeOqtcHWxYVkWry7CTmEljUe3/LyHG48ndHg2XXYp4sshuVdiOE3aaYVwiqKoXOjqhx4M8b2LiupbjMbGb2DX8e6RkSNp8hxvLE+JaS5IJEYbMjZlAh6phkERgSg8/+OGbaMXhQTvWRGnWHUNwY9TbwxPppwxVVyXeZFKHYP4+xKpKaaXyiqB4J05oDv4GrkcvlqrKG6tq+muQ9ZcJ9n5KpK7QOMSs/ZcF8/9X8/+46uofpQ1C5pjDJlcrc6oNgZj7Kf3rmm47wPzIDZKCu5JQx0oIAzpqpf+Acus6afZwtDFersqK2K1+hL40WN6ljWCOYbE29GkCVs9V3qL19dN2edX0dysVyBIf+NfdvpX11/2pQokLu92/LrBRWpLsix//M3oSqtx3EheWDgr/Pixz/JTyTRUPkTgFOfjBzSmfm3YU9FXpXmhp+gGTBWQ6ddIFK7051gX7lsACNzgf2C7d7sw0P6hnTU4JxER/Qufuhw8WTcq0t+gRQ9bPCb4t7UHZ653foUFWu0GhkJ1luxdGyJ7jGLqEwTH7XEsEXsUBLJ5/IC3EGfm4Qgh+x6hM554pfnX7AYMEq27I2CyfwkCEUGI79xa+CM93/67QJxZFGrkHQgdsPzeSYXHvNFqNYrKhHF4orHPV4LrKjgNtgRNbP6+CXdcs9J6cL9o3XkQUTrq2bvcjehQSXTpM0NfrNBUaXi1OHdLbCsO4R/pZkdOPPk72Q962RDdGVfFg03WjkmfXoaOwflclJXECVJOqjAIJiE2p3Ju5e2h5pXdSgYpIJSI6PZlsNyjhoPEBkyU2XhQftlDRxJqAr5K5V7+Wl36veS9dTh/id2VTHoNe7GC0wlsivkIlYuzwjI/zOkuJZtTvVRi/awehnLwN/1sUEWquSg34daliZaS37DspHGFQzZIsGFMbQMvGgxR1F5Cvhah5PaV/uvMo1WrJ5hV2gM1YCDIPtuEDq43MG4j2Esgqupap1ozjq2FJuMSPvIsHv4kgf8wLKq72DQgPe4+js6EZiQEkB2d1bwsbgxBzsObDZ+Wm+sOEES66TT31GcJc0p+Ik9BMqtzuaSzwSGyXugr5pNDYnk8v8JzP5iU+P3Y1T9AyJjVOgGxNiS13ZpxQx5HgBqLVODUCspOKpY0/An/dJnVs7hTgd8OXyKJYbj5RXZEyNs6c4zKHSOmmTTDr6IEMoCnUD+vf3Vhsk8C/OMl7KrhXaxjtgNBDhMXD2kovI7gpkm2k/WRj22woZWsydkFNK3oSquWUFhCMhXKpTcNCh/kFE2XSXlCEI6jMJiaEmyxkwalN2psZoJf1dBype4LRENWBIQpyXBvXRXeS+YUa1VEKWIdROswLGL+xebb0VyEqpPBWL3d/mn4P+ToYVu71GvIkrUuZyvFN1GUzi8uKAVjTyiZYoQ5ao5uQ2TfLbtZ1Sn3gHc5IzP2tWaRmOIhqs56mmGg7SYA8rO6OPkacDK9PREzoWLUTcV27txERj3Q+fFwXWEW0Eb3Hn+ApmABu11LR18t116U1A/OdyfI2ukYDxfekhqpVWPdcAUS/Ppni47phpwa9tKvvLrqlvJmA+pnu4fuWjWSdCoQcGZc078Wq8xMEQyBOS4kXSuVNK2WqYpWe/kB1ACWL2mRWUl4VJQ5Ovy95j1UBLMOwcu4tVkzYokaZHFWk3+L0TJjNWRtexg3tImJJ3prhxoQEDcZRKG7oRre6k03YSoh4X0ZJXtZavbkCXCVNDoupPmpnfKOO38Zd9xHnSpNfoyKFpQsbS3mUBbc9Jj+Zt19X8iu18LIAtx70LfloGheBZCceApAMZkzAqIIZgig3cxsMA5ghSYX7J3knp8wq5W8xHFc0c8bS6rpQgE0FKTk5OBkUD6biJ9sUhmK2dVa8v25uRF7zjpLeilTxFpexWZEToiT33oxKiMQW1rGq0A8+ShnQ4PzlKOCnxXfSEAgXBdvm/2o/7nyoLlovlYVubaK/teBu0uvblyx0SZZM0usJsGFkGmTgKkYHyDWQri5hIpYqRs/7L3BKFfNxEQ2f86h8/04Z8TFebMMtm/PDeQI8gX0gWg06bshToLlc2Z94ijiuWecZpCG23MznW9590rsXx7C2kTHmz9iy0lI7/toaB2AApNB15bGFyvaazBOmPWyIWdWjearPbgJtkSUNv3q9BvzuL2MjybbplrcjQL9FdFvwA0MlBaYyUXbQaiRp1CRG9h/JfVQXG6EuXJ4qI4nlzyncPwBuIYYEOKyvWpu12uxN8Qj4Lt+usM6foi162qzbfQIDc6WI9hjEKf8WKN8jCaKXTcvHwEmXYmJO1g6JIH4GwupftApUOKanPjcXFpnXjm+EtY+vk2n5G6c/8h38CSKLYgsDp1ghElnUD6Y1gDawN8rWgwyvDbwXtZq0Vm6KX6AX7fNCswqmfW3c9owcmEPdaLE+dHeYLs8/qWcnsXMt1M7mAfl2fzK4VjR5YJDNYPKwHu/nHXhEXkVaae0hGUJICuoluHdIhbjMB5l1IcGBBgrzHvr2P+P/FXst8VQExtDG8lBv8HK9ZOOM7gGxnNnXc1YW0GhBpSc49rS/J/E6wwyYVgkQFvBBQjzNINS86jGd6kDITuXoOiETe1FP1mdG5SO1KH9wWRvEzwPB7yjlG647RuIBYESQ67vmH0n6IH4uDqsV3m0MqBqj4JIGyHR3MLOrsdgve9+jpQg+ApAfH54d7VaHu/Xw6MGRi3EYM6x3NjpGzaNsKr8K74wx6T+P4bqlgD+oV30uDcG8bgu2evHvYNL5NNBWTLYR7Fnnue5wWz+wOOL7fG+ALxmFXfhvvMtybkAk2Q7VRP3N3rl1MotK4mcWDwfEieGHsxPd8woIRrtV3dsnymXPTRViTViiPkHSoYlYOEuMXiAkwKUzqyAiCql5APO1TIU/FtS2otjvpcLKOkL7HLp8fQUlcfa/L4i7AhfO39Oc6ugIP39viQKI3fauVNhfjtnC0g4yCUIR4/MNEdJLwJ4ExwwifCR1fJB+lKuiZYVq7Lgoo9DR0h0oCgJERMX2rSoGHG63H4APfaUgv8iP2lJtYNmL4VG5dWnNx7FZzNc0KyhJp1l0dT9m3rhidqbvroFPTB+dhjrl7foFTDJHhnQ4KeJlJk+vjm8EKdfxtC1X9clW9ZtROv2GMaY7Kn80RhPV6iOdlFWJNTJUGJ0JWpUso8KAXGCG9V8tS4FdDzegUiAcuFfOMenJHoVfoJpw0gu4XqspUp/8ai+Fxcg91ieCfs7qh88KdrfsvcXt6/mnxUKzVkAeynS4EKnfkNoL6ZLbH1HEKF/9tTHU/gpWXFdCIBIehcpvWzWETTqL6e/OrVdldc2tTptK98v7ysuuAlcWjkMOPuUq5AYXuUz9OMrVe24vQCPDtAdVs4ewgClCAEzI12VHqKcI1CZo+DHfUE9ObVjMLIf1TcmVi1uOqSfzltqruV3693eYgDBpW95/qBnHgd8S5Mm/PaNjED2x8ZQ7e66rjlWjTYGZ97gPErVuNB35e43C37Peqq0aJ8jCGxGBtjGgsYxlgy/XWTcS8i/WgRXN/QOtMHpQeXAgVhd4n8LHF78b5EFrcvsZ49OBJdjQjKvsy/fWKhsU/btNF4/Xxe/hyEvBpAQErpQNnjG9KkCfBamyp1QJ0pC3MCou+IPuwmUQdLMT1XhelF5utRGKcD+e08Ifw4R8dC/gTDm5kLyU2hsXVHIlbVLNGWQ8SYQ1coQuoZMFzQTojPD8YweVpJly+JQjEnhwKcx7uze03yg++7pYSfYDj1AIkW5GrQ6W8bLDfTf59LLlOS2jOPjgLsLcirQqh8YBPkKK9zN7ZUC6sUutupWkhFmELGF5r9PC37jE4HfKYs3+Pyns0vWWF6zX4BifLpVTBuunLozJ2eJTbkBdhwTw/hPsTvLd11ftzT5DXUGJr3Gln94AiXrzC6hFmzMydXBFjlN2M+6roaBqd4JUzZuc7PuXGZ/rwTk1hL7/cIYO98XQujjHlfI476PZUgJnQAYRPReEwBrFQP5j2K4p8Ccdoh25hPNkhFEdKhd2Od8vFTng+cIuMm3nHPf1rlG/Wegqh8JU/beSzSIF+G6umPp+4I7CVMWyhZ4nkI9iK1h8b5lSkiuzc8eMF92LhyidkV4FoEtuFsX6L9xlL6jIldNhy3JIJti6TDLkhjfBhcT5w3VsixQ53o+K8N0u/fBqWl2BSmbN02jFfOVp/nb+Qd+ap+wh4D49GKb0aCWhpTpK/AbwrsSVVMfOSE4jMSU+Z/yS0e7CcaNmuMmRXr1/gf4ebljvhlkGlJANEysg+YFugA/Qr8UQFGhCGpw3lSa635I6ffNpG68guX6bHLugEDbJ52yF6DqZE82P9iSVnZQIFR/UpUo4FrPwpzMWfu8ZBcb1UkwT8Ng9jE6dCI7ASGP8LSLgAY9RBLMQRyKbZWyBhjFgmm/iTXfwfR43HRE8l/RfHGIG1j8sipCScbtBDM25stK5YTv8InFl6lKmHkEXP6H2wttA9R1760xxOAE6eg76I3aDCvzDEbGAP2wpMEVlaiHgWpSLusTWwp1iLhoaryISK6PY+Lpb0ZVpxxcWBRKfcalQvIi9kA+6iKn01g3/cVCQr71q8OW6D1k0wv4Hpu16nrbFGn/LCzvWMR1tuRSRBlmT5QIUkESwOs+NSXb3eMV1EMTEBW3rg3HoyKCp46LSi5dyb+/M4ybeMUMmn7FF9Tbm0ELGjd9IWzNpWGngYrnPvjGXRrcdUqrjRdP638gTIERy7twbd7OrZcW+cgxK37KThbUqA35i1sqHcKhW4hj26u8fP/f8h71T8A4nglmbEdOH2ylK8GXfbPpXQPG0xMLhgPagykTu7UOBi8qfV1+GZbtxQGY9ZNKWnwO4QQEBHb/2U4acGYTrIiVEyRYea/ftTcxVUyZEeSdSTvjwzPaREr8HzwczLNQhVnJbHKYi0WVAaoKV4axF0HVs9wgMaiGxGUlCaCBG10cKqX7DolRPyjxy8US1g+/MtkViLL0d1ksLPHPcqKFhc3BECt+Kq2ejUs4ODDsEhDyoWW9XpmdEs3Y79yp0gosuKjL6CfZlyuW+jDpwp4X9w3Ze1SlejKNvlL0DDb/9mr8ji5Jyh68z/Cl0kDa9eu5/ACj9vxLDk5a8/PhA5tEb7tMtw7WXiqB61PyAuZtG+kT6dRvbKc7DCp+4eFMakBeduzAfcdkU3pL4O2mLUqrLRmBsACfymnERqzFuARNzCkX+qwn0w1uksEIxqYMSF1GMQSmMXTI+a8QdLOsunswcpUxm6DAwchkQiFEiNJAw1FKe8a3yo+Gio/koqH+7K+679hmZHl+2pAEYfOTJat0dFV4gJ5gpFsHY8lw/sdN+lgb3vFg6Cg7jr6fpUo2rKPm/cQOkqqduNvUqLe/bOqrbx3o84yoJmKqQR8X4CPSx72XCqMSaPVoNTnceK4UHuMfVt4ZUo7CK+schw4ZBggWmdSUu9PHD+dK6mX+Q2NhuxvIA8LeifHr73HnzBrQQ9fP7+fw0+Ihw71u/73X2Thyc0jBfJejUQjMhaynHpF+2Rph2bjsFTJ3Aqa+FiPEcrEeQLtXxSfydyIXYGtY15L1FKoor49StMEm2QP5zE2hw/Sc3QOJXWz9qzgbTdyBZgAxlGpKtk/z5FeItBOE6q7OUAaJjIzFtDvZgnQTk2Xo3cBE5iN/9yzDH/LNFyiAwHzhayICxPqMPSNSBXbMLCLGKfJERTI5CTD5/OcSawU+oxlhBPbyHzbcAinHQ/SVCoI/v35pt+Cb6jKocehOXgdjF3A8Rggg3miXll/Mk5LfIJwoJFad+acc7ogo3UIANjraQqt3xnvTlDMpNn5HE6w2o2i7iDyrwfHy/uJyhHGF/ulh4D/wMAQ29/DNH7kN6vqetFcXVgvtfwuSYVoqZckp+of7HuA+zNZAGXsQIy4MXnVm8aRS8y6iaOSDYE+r1l19G3t7GKjZ3R+yT4GFaDJkQXLjKnLtxGgH1tSTCaRc7ojozKAxb9fvBYExJLIC4L0cYRyNO+r4JPstxYWRsrh8K9Ot4y2JjGcVXMTh2e7ZnMmWuhz0HTwqXygg93PHtACNQz3Dy8hnPNmTXOXzPVdDv5YbehwWv9amm+iDdVnpoxgo193j+NNzZqNxlmsiLvlEpzbRmxGCzyW2yHHkqqwTMOgg02rJ7puNFEGSBUI0ZqcgGAlUwOoLtKKgLoOe8WDWx2lTjEulUb5hCn+8W1Rb6JpWqGZUziF0McNVXmuoWwt8asUEu4iSOCKOgGRtbafdYJEmZTyROHDNLhDr1ItYxKQTzQvxTtfIJ+lHeAPIGH6xIH08KNuzvLnrDSlduSdzSv6EbfawyOi5yhykDLLVrEzBQm9UI1OXlDtSIPLNw4j/XvcAm3rXdOBrQj8Rzc+JwgoBjAzo32qc3EX3pqJ7Mk+vrdffodh9nGcpYXF6vvIAgxDh3lranahJZn7E6GFLTy9geXVHouj1PXwCXgplDqpUVEpJJFuqbQVM0Q2yQ88u25wPFj0UqUR7s29QrMmgVmFBun2nw1GhbIKPHPFC78d86VCfZMPZv2TgzH7SMzymKKQnxLrC7VjPmWeeyQSZyreIRDftFH/MUiO2KMG1/9LBEstr/R7z14u5G+0hHWJGgbnAdiDzQZG+yetr5Ntk25fO9C+0HH8efdB4cmuZPvjGumTYUUKzXVmO0zWkTb1xK8wp23QTksqI2FPuLyMe4/VLCE1yQuax37C+F+EH4ryfsN25e99NHsjJMjJSSlXgF3EBk+8v39FepNs+Mt+NSy6YxaOPdqqmN0XbMOveip6LiZHoiWsYdVBfh6N5A0lY72sdVvpUsdfpPB3wPaDvYf9vsfsybRdABG6iTvHinGUXKtg+vsR38ppwx/Sk3NQzIGjr95fMYD43s4JinSYjCSwa9sgyoTCff+eA8BErCtzHfZ9NdHOTliRlNlHjBNS3XaE6IlucA7nkIPp7ZecSS40J/qH4fIBTJgIy58RFka3nfHHLlf1qwQKdbqDkshcm40lQXmRyh6PQnWIoDIwFeDQw+N+7MeK9RPWkWHKE5NdTy9ZY8qC0HZa/n1d0VLbeLEBwsT3gFqugHXgQPp8o/jbluhcfcJnwA+LKqbzQ/CD81CU1QBWQfIdeuNFF+07FFNfv7yadcGpzPdz1SypFFcddp7JUtEqt2LJ6Cas4+mR2yfdH9FHUWKwkY2rmt56FYzBy44jcXCkBGK6rojqzlXZ5QxSW0faer+c19Z8C9XUxN2Z1n+zgj7QItmU8tZeyYJAxAISaNmYvZHJpXmXLxtsXgYifoyaK24PQWkA3GpdIXTZ3gyrMSMjJqlSw/xTLQq+efgviBFVHXEuY2bsZuvSTnGTK7MwDG0pePn2QKukmWrtpfTWD/PQst69+vyjWGFG9KTdBJZI6ekd96tzOTtlCLQOxocrrMwuGo9fCcW3A/9wQCKBOX0hsrmk5wutXCaH/kGYJRTxhdTR256Y0JMJejTsz5tFdTloj0+UjHZB3kgT2dOP7gx6eygOFpTiyMyOaj2YWHH1F0wFE8cbBck9QJTkhipB258niY6NhfQEQrDYKT9k1AFnDS5Fg3ew6s+VCmvrfPQx3ZcN7jzcbGcffLPqeocEwc5SJgUSyLUCTF5WRjT5awLPq0Nk8AF+uVrGjcc9pfXlzkpJbHWajgfTbUk4jbPoiPJUPDnvgnbOR3aGYbPAHhPLBSF3fX7G90Q6+KuZFWsF8ybCWU/emVWz4u8sP2tS+/Gmm5IpLo7Yo2xAjkhYy8fqaguVe24qN1/FxMrOsG1Dokt7X9ycwyuT80Kxz7WKFf1E1asTHn3Nx6hF4BTuEH+z8szqE72Tlyb6f2sbNuFIqSO1iwQpLckmUuQDKyz9xweyEuMZXfDHh4UhASchDlysubk512M7uFs/vQxD5RKPQyzhtvFvmXd9i2nd5UI6gh6WSKi91tblj58Tp7FZ98y12/iy/yT6GlV7SAk0cFFApivnLxfTq7Z39JTY2jmOinZaPRMQlKmI8o4gvg3NB09FiRQZTwxyv7s5QIUnBRE/WXDA+A2RDyorq/VkWI4NgIPElqRuKZkyvU0jPFb9gP33oUlrMCUMMIfNb/iMatr4wAg1DqxDBWvBVXIfmwLGBR+hE9ccF+gBU9pAJh9D7NlneS4w0CJllA1+Amw7ykbMWGPwrKvkiTrf4nigWZGU6monNAK9v4mpqCGZ09DndiLq312WjMR7TWbBJIAzaWyDANb/6syg4UiQV9LnCSlKA+De69kyPdhE3+S/C5yW7LTzPViWuWPaJXWAKbogc/6/FRAtk1K5oc2gNtYFHOO4ykexK0N0u/D8KiXskg01ffd66vDhJMoSiKJKD1Rv5tHhuURK+xSMVrSt/khZaUYrUHvPutsywbdGC64xvKjomIHh2HjDAVk4Pf3CuFdrps1hs3o0qJ7jf/4FxXXiIAqB2NfDLZcKmmTdd+g81DY0fSYevh/j2hzs0wI2VRmjNnBZCGmQv33/RyD8E3ocj+Sg7Qx7eLPxbQMcrXjsHIkHBoEYfqGQp68fwM7YxqlPtDkMwi8y7sqreHXuGPWqPhAzKIZyIIbeHwi6xzFk9b1a/5qzwMQdK3KPHqqKO9Y0BIllfcJQU81FK9eO7CAgZ3ucvkvld3LouUDKvhbxq6MxE0sIsUQsQ4c3+5nHONI1TKcUSn1CSi2IX+QE7XEb105HeyquUYcDGukqYbQvJ2muamfCa2LUOK2nf/HmDNIfUvi55t1wjwqPFfC9dqYfCBrzQEjzWsdjlq1/6KK0t29tp0LQKg/nXS/opNZWjTSQJxdc/VxfI1LmEwXFPYFZ3t6ULTXin4WVg2D2Qd/KuANoRm0Nhq3PB1yFLpIH7JimXQlvhpuYDCnFw7wagEIpv7dI8JYOioDx2XBomQnKwfq+rKCf+g/jZ9PGCOZfEaRE9uaF7tZyd3UJN4q5q0dBYcm2IKbsZhhgVPKRiT5dlnjRPliyPkkmTGaLId2hR+HjERzd8CUrRqKglurFdYIpsygwXgSzzwAr4KJdL7rJhVUfzIVVJ41oVaQnjm8FCm/1K5lWqMDUtM0BKzT/40QQd3Ny3keGswO3DOnJA0fhLv0soRDl4DZ8Fadc1ldoKoW40akaogd9N/y3frSuoDlndfDF5X1K4cGvic2YQyHOJV0FYT/LI6o5cX7o3r+wO1h3GuVsc7hFA8kcltN4OqH+pkpUHGUxkNeMx3I9GEfJz2UEH/IrSWQhrwBNVWCFMKuPEDqo3JiBQGNoaU3i+JVOvY+bwe12wl4zBcOCGzuYg6A54i0DGySYfmH7tVpSzDLhigPmfa3rY7bC6yEWhyEPkdJycyUZg0YpV6pl6Xd9vPP9B1FR/w+wlZEqVtWAREsoZqhyCZnfL9MA85TvfM7N9YWZ5eWyEmUwqzeVZMwikVKpe+65rozWoas2VJKNv+VPk/HpHB/MLJH+7DALjq9H84Lc5pWrtFWv08HReO+jeR+YXGpjpv+aHBkqG0YAnyTF+Vu3VnjEowe17hrWXDc7NO64gi1HENx842DRlKQTSP7rl5Urhq0YvlrhLrVhCR7Y1c/RIaR/5NCbU/DCi3oFAIN1ryuCGIFBE5AentOnAzKEBqTykG36K3NuJCbx87ReEf0kV2Dkst7cHEMF7MP7hwq7r/OubLKrWzGcqziPXUaqNnuWqni0uvLf8iibXUKeVK0LLrObIuR35dVFbAufK5z+M5hFhA6ffq8prTzvBtweGGwKzxNi09/L+iPU4xacxVLogGwa/2mL9T11vWW9yN1eQdtyxGaxlKWf/lTLJPt3s5/6or+PiFz8sYIBVU4dPkR6+XzRv4GTsnhrb4eJRkLLhbDRNjQ7YW0sZH/AmMGfSvqpsyfogP4jnDdwogHvolB0BWQu5/uZ9QP/wwGRA1s9OzUZP/8E0tgXS+nj2+Hw8iOjAQDZIKUITp+1WTQaT36hctbIFLBAr8QFdygd0JmYT0abp2ftPTdVHxt/i0SLz7W/2if8wMimGeVbIkekOwRrhKlKllUiaDVnOFZEbbFEJDZBEkEwRhBPa11qaZkRwtreCMptzmnOsaQvfR9Wokhkz0PE8LiGKMA/liKF0wXcNNl0n94e5u66lYg4QWX3U+ducswbYaTSFzzJ4U9HW4mhej8e67LNEviqwoJBXOYakq/pzvTQi6je6eg++cb6Rk989Y/k5/rJmXIzdLcaJwxV20hPg0eLqmODkwhhhiEHa0EpUAVvel0xdnnmNUOAUNaya58zTNlg0lduqDjBYV7ed1s1UfcUCrrYnDigaFdzhWQH2lOyVNWleH6VpzEVqYabI6tDsXonXOgwfAi/U/ttH9wDXQ2/zpFvxEzsUCm/oUMlMF9UZHVfAnd/ZiQfVs0t8fIQu0Op987WDwqLX2As5jK2tvI3UY+f9o11vsdAKwSJickRfV40x8Da7ZLbGzNsHONElQTt60+8bpzqTNSUu5CnCALYx60QBfM2vhXwxqqtLogQJe645/PYWjlzz1Q270D8qb31OYl0lCIH8iRwosidfc266aP2Wb5nq2MqmjX25RCFwfGh9UbaZJ9t7AAPA7MOWD9P8Ja5j7gIQK2mKb5CbZ1zCA+3eLYP7wTu58bPvKUbKPlqytSDRdjc3XpnwNdV5s2QIquua/aJWK3gJ5yp91r5MiFFjgm8+LqDzxNFgKsfqgfkr8GRism6L1V/IRKCs5AlCkYNAGURAyBbX5QW3nlxDw1YCeApuepqLxfxVdrc3kgSFmdK+55m4gghP2ZSJEMTTmSyM6cRVxWwtsExk1Zee3QqROgkgLB4IHABE19PeYZvLmlargRGUm1isGihcHBIJFlrN5nsJVmK6DeiUp7ITNNBeV4hhFfsKP45tbpYR6cf8t44/iKbz/HVL1d4dV+hf/zlUXQS1aXGicaW7YhyTjwCEn+stKwcWmyx73O4ppYXlYeUIHdPl6P80Z1+Mo0tw4DBqQciLa/H153c6l6FPhzdCNGjBvdDvotG6ZTAD0h2wbM60ZfoB6gYGTOV2aF76C/GV1YQ8OcWlf2YV50xKEwZFAF7wchXI94pIcSYMMoHFLUHOz9h7YnGvKT2Mfpn/evOMq2P7/K8Lz3OrdRiA55yhApohhr16RivbjrfdnfBYZx/zeiQDkiGyjK2rwz5UkS2u86tBuy18xnArjrv//AQJB1hIJ6UUqrkgAZdgMQY9wRrfo+gfPKgxAqyq7zbOHt3zgNOv//woa3sJztD41tDYamcHtVlN3ejpjtrU9di0jGNOF9XPeqXqLKrjv94vi+1a3AfLuXkEh9tKZ5c+YyZBH92Dqp2BD+u9EIRhffTeEvtPO7/3uOyh82ICYI6vq/zVh1Lm2Y4BEEKRWFLy9UJloT94KEf1yueeMwdXNIJ+y8fojaCSTiPRNQ8sedegT5z9bLQ4d8ntDaeBPv1yF6lPfel+X+lqSV2dmjG0IpGvqRdoGI24oOHwmH+Zfh7r8ji3ZrPflPGDuDKCNH5zp1duZl9nxd8oJ2AIk14lE26nhYxc4Dd5jW0ahBJX4OjBrZaPPsFTcop84r5ovTycrIA7vcjnC8VH/JE594gpjAteY8KtXioJ6us2fCckVaTxOyitB4egSEEROz1RX6t9Pg5WzUeUHNySDYsJEGntJ1VObK1u56aMqWbMUPkywBvnl5MSwrkyEMFf0XruijHrljKogxTsLN+lMqGgJubT+BTLObNZfn+ghDSvmNAwu3rWXkQdM07++2pokuMBQaAo+YgNKesfVK6O4IZTrtYwN7o7hzLtzJgumpQk+qqqfPVsWoq5Dpm86FzYAulLF0+oBHRle8ci5gEuWDdwN+IX0bVCwxMwWshlewWXO6tE+2pfMP+pkTnTsEMoeasXihkPjY4kg70lR7DR6vg8kFVxGI6erSqp/l56YJbRvkK8ryaLp3yfM5CUi9hY1KArzFHExXhlx7T5yVbaP46EWciz2L9hEhSycae9gTeVxdlEkihbzIKrDrecocrvy6tEzu9PSxtFtFdEo0nBddfXqah1+17Zg6PiEd2oIeCLTVOy0HC54F8JNJTAl62jZAE60wyeNfeF8z8gA75jm0E6CPWl9Rs1rQPAKGcc9PzF5pQwI/Pg+9z30iuvBQbgmsgciZG484FEpwjT/XvVLsx1FJq0t1XQoJth31jCN09AWvWjL1Rx65QOPH6hUnyvrAu6j6A8Ri4n+KBnDZe9hgBG9og5C7WvhTiKUv/VU0+TX0MB3zkD2N+TMLNbhIpiaugMt0JFeX4RI/ZWy9qD5ZcR7tvUEGRnmdweqe6dQyIMJgVJ/YmMoZaF85JMppMtAAnZou+a9xc6jC7ajM76gk1RZMyiTuEMXHhThY4NaNIWwEEj4zoI2a86kUyDC34krv4Rv00izPQPN2Ekg81zBqa3YN3bYIlE233Wom4qgKOtFJ7JdmCjWLjg/pVLmNjlpaa+hleK5UI+xV3AlSgecjW2wcCruM8x3GQvBz/eICfvYGz69POWbr9Vz9tldDcSgl2ISzFTTGPEqaSBvMvw92Qz6fEetqvQC5KykW03cZ9lhXH26aGkRIFr8LD2PN8Ab9k/wA+IIDWZ4akDHYF0jDqT28YIeGgIUb0yb0PdyH+r5ou67kgRCOvKN706PZ6EoVaY9Y+ve5DxnlNt55yjEIT0zj07o9UKfWm98v4ZbmEdQgSLExxj55HrWg9AD8EJJaU0JKOA+PRmz6Jtgsy81pVWTxHTZBU56MVPMlO8r9B32A3cI5Lvfv0sHhA2nII366kPOdBQEJk2jlqnDVIOu7J4TXlWBfFyv6nrmwKt5Bew7NKvLffFPJDu3V2Q/dVeTmmkWzEfIs9kQO/ahdfk3xipxOsNQpO3u4u1nk6gqaAZfwSNKC66wtrGfDFTu4m80OMyoAwi2D/71y+0t4ukhTsxsrSe/sMFKz2vakYNIqtZtC74k2a7FO9pJX/St9yXnrmMYp/2bqrXM7RABestPjiDElwMwO+/YTgCyTefRa0MiZGg2c0nd7RkBkOp3SR7Wu7aQMfx3vP/m/0KDmLtF7+RhMusOXZcYqPD9T3OmWMeHX5095aS2nyDuDoSeYQ84sMv9Jx8mmHLF/Hhv2GY9uQ9tsWUW6c0ot2H0KBYOFxVArNMatMicAIzkJOS5b9t9ZRpRNeUNM3S9rkn8L9lrUhPwWWh9GyJd8TzjIOqkfxk+OSSnM1ipiW1iZToJMVsEgEc3QeTngJxg/vCSQfdKjkRgIkzNRCZSFtCz5fnsPR0OndUxbPMJnDkrbyVDEBnsBDHTVdTJDn57UHt5+R5BDgcPT1ePIW9HTJho22DqctmdOfnd4lbVcCcGDPyQnGqldkr2rwEkTr9JLm/5dpEB1583ygSw0DR2LD0xvMJZTyFL4JegSJ84ofbpMc6bBk+p7AJ2MHvaTFWLI3XwcEOhDJlFV8zHXsz0KW72V3IsuZQVv2ckMduiobkOIhaF+rvLWni5UwGYfhAyRYgkddRLi/Rbm82bf/R8vFNoAqDJrICYN7dbzgcTONhVfJMvdu1t8xrp5F3iuPTBolP166o1vf1ZjOw91/ZNU8VNYnLnfbiD3q+hJecBatY+noi4TMxaF0RtpNLumwTWFM865On76zWDnKunhFQKKkPgZ+HzfHFfpGlN8HBDyqnlyFw9Re83aXGuHCxvDTSk2xhnufidhihK+VVH6LSxLB7XAKRkM8Ipf3INbE0F4k5UCTToGxN9V9X0mAZnnj9nyzyG/tk9/hWNS4PrZzF0cAZHgifYQFOc9wVUm2IvRhml6dGxJ7M8GSYjrO8GCiKYbEVNC0VsI80z983m4/VpAkbXvOPK4sJf2ORU2Pg3AhU7WkD70ftXhNPuyB68ApcFyo/Td7qPT1Scfzh6WmnDV1Q9P3xX94PmVTK+wCupUpy2RA+28eRaC5DxwegARQfYzSqqYSjBLZLhdxwtivLkwtmzPOb6sKy1KAZI7SLtmiyp/XRcQHIaZIn6od+TdTM6Cdp6h2iiiqjjXwRewK7vz/XTec2tATNQ5TjJAs5yQliYC8rNmPvSZ+SFMJwR+EuRZgrDB0LSewn3X/baUV9mfKZ9h42DTDA8k1jVulzNBY+enIm6/1MRLerTV5zArW4fJUk8ziBJe0gwk2H25SCq6JSwRe5kHhEoq9YLhyQ9HG2CZS4unyc13dvVb2zvhzD0ZzGySmx2CztbVEYQ8XoWK6ZXzCAE/FGE7sjK/Aa7fFHOpD4eBr+2Kq/DvIHqhUSyYQ5WAZAdzOhNl6DH0UW38txUB8iy4m8paIvdhTREkZw3mHKzL48KTW2EmKLvH2Rp+0TaNTuz8h8nVEiHMqBV4FrrDABqDN3KVNkiOlakivRO96jwR1XADpNtN3NTtwO3v59XOWMR6seKHd2kiRUvv/VHeRgn9KCtX/V2gpP+Nqy+nED6//CLRt6+pbf8FzXHlVtAXK0Os7BUi7Dgzb5oMAeTS0oqHarO+sYcgPR/69HdBeP8cCuUOPrJidzi1NSXkUPrwkfXlmwbtnZdleRgWasGxw3L82PRNaIybMFJbtrSBPHY3T3V5Np/AnbZKykwFd/gT6fpiN+zsOWEcKAlb9adzzNKDkHSKodiYn347wB8sKWSGt4UjY6w40z4ozXgvWxTpnc3oGrV5OekNJTl3LZlHfWT1vgKV22qllL29qWWSeewE4ap44tHme8u2+TDLlQPHfFUJcbjX8EqZPWO1ZJ6HGbZyX0sCF1RxdyA7A1+BSRtmeNZb1edVWvFlXlQr/YNATK9jp4jSfANi277IWeosuKZnNn9OXjwdTf7yYrfWTKD5dXU01tcb8fDnty9L05J44AnbDCuAWShf7t+b31gi7AUCF5d0m2r+FN4PTwHk2KRujdZOUy7WJY2pntSGjmGBYDE9RCayiFBftnMuxhA1XhT/9dKnRcGFY7x3HbhrdCzt/I7u63PdagEts8g4VSe2XDcHBemnFlu8pQaMfNxHsnW4wCzlGgYo8jD5AjthraGz2lRRkKSqQYsoS1tY9+4bFLJyNC93Ff8Q5HZ7E0sNHaELC88abqkvO9JT8eySY8k7YtOa2leELwYu/Fff1qArvZ9Jy36/78d/BpgGHxLbIW1g7qx8goIricOdAy092Ahfkfzo4sKdrCzddoL6BpdBb9BR37vjUui+6Tfz6f8ygMpsp5sYbAGXVkGMDqsRU+kIWdtzDRvAw+TYC3UITn6IPn61Logq3XzNEezux0nz9DTWsqYQ152NKZ2fRKqjuFGcOXYM3kejwUN21WtzxPQLevCYo6D6NvuWSYLDTXE0ew/zjj3Gh+382nCuRRfx7ROmFXeByihke12hjgswxO44UwhEy8StAG+7zvf9GFPBuUKe/Dc33LsF0VcGGwqNQQTGNjKNFmafOrVSLRir9aiTTeJVHBtZn7JxhINTvV5UMfhQu5CepZgl4vruoq5U2Xr5tMHi4e9b4RHOZ7UXtAuRJRRKJgacPFS+WtKGq42Vw94r/KWu+yQc3CE/NbLh/Ayajk18g5Xjzdf57QXmA92NsqQcD/FDUu0FUudWxsmjvW7MCg7WQqOT1XVaZO8CFYHQK7+BoRiXQw5cag6gjb55WltcNYEg3VYiocPvBgMM00nBcE1Dkmyim6UBXUT1mRt7K7vpE2cgIHSaa9jQAvzIXr2j/6hQm1Y3sK4pwD1NYzplirhyQN+HkTrl5NinvPjAwUSNHJab9tGCCd9Nyn5Ii3KAcrDCU6IwbHYWsnCLI+vZZHYDzbFoYnLxgw6ULvKdzaujQfeJoFc2d4QDCAG+nMafxxW6Clw2/zSNcnPbFdm4zDr/wI7bF+QdU9wYzMKTP0+W75w/Uw4u7vy7dFGXi3ZtxMXHcDBXduufpEUAx5t4UJqtqLw2X9g3yvITv3HcW1kC2s1c4KrEBEtuZPCGOvi9o34XfojZFGoHcQEdkGYeWzk8yTIwdhgoUe07FFFz97uTBOTdv5Vq0SDsTQhA6o/YCIPew2tvwnRQoq9Wh3xCl2Y6wh+wf8HvvLeAuxFcyF5iKS1f/tWKq7xV9nMZEoT68SDscdSqSDXKkTXQ8tfyShIPIjCnXYR2g3HjPZba6+meSf9U/5Re/xzcc5xj5soWpmk6eHQfismYBpxFuOzNA/5EtQHFprSx/fY9LHOP5JbnulmPMFTIcxJON65X3FV2MJ/yGplyHB3ab3P/X9VktZieGMzgNoVu0vLnfl8MJZaBBdObl6mFPZ7cvyvA48SL8Q3KL2K8G3SWyQQYTFLyo44T37BmTQNOCu5EQTgOzSWkVk2F452DdARlsHEHQZkFhslBb35bPHSnVxl6pW1YwgxQBHtlgM/7fbg3UJEgBAULo4HxBBm7RL6BCOHQmFDK5epeWdbJeG5sDb0jsxMbuqeO2RPqupBs3Oas1ITKLqFzpdske34vFmRWazh3sxOFGW0nTAp+tg0xghlZK6zu56UXcdeblVWutUzUjDN2wzu+Ywnhu+hU9z4mHpLOSyTg+9OLj1QiVj3prIb2UqrMi6k7f6Yd3uo/2cPcw5JbwGaErB3HaSKXbadJw9SrfqW5ivdoRO0g0TnazQ+csGhQzcQHZtGOPn+My7XOmqwHrjScjtbwoFOpADakcuJkMaoz20UqEMSoArnLYo+sBTfD0Yyn1S1NvF+FgiELITtQXS18Db+wIi64Zhc1/lUBA5wnD+BOXP0e1CvKBJL/pcgBNjIBWT640ZSeJLQ0b8ftxfekf+7YLQJM102BW9IM/VOWcrye2tV8YZadnpSb2OfFrcJ6N58te1YRkcnr03nq76LbRwfz4mqHOyFr0g+qiIzknFmsFxS+PTIWY2MQ0cWK/VR0evEoq1AlzPqwJgG5Lr+4cpr/T0Ixbz5WrJulvTrf3DciytZn6sktnnX9uVDSl69EKYTg1I9Motn+RVSNJatnLxo1tv5/4SaCYrT6CtgDCgD2vZIPGp+2Igrz7pFoAa3Q+WrzN26qZfabaqGcU8+acTYiv+pBVCkAk+AVPWUqcmgOxh8VW4rz46McszGxNf55Uq6fq7qQdBQ7525sjwGHxMB18cmI3EERKdkjNtyFB7li1hZvuvzbWHobc/m9vjjKZACj67iPCLsbftExqst7Nvfy0v/uMciCum1xE+5zSpRcUzB27S86DtQQv+6qEbddFr9ERkiSMADzZoVt/9Cy5Hz0pqFFykTIwoldesBTQLXDGT/CVqM+vY6EFD2wTxvz/ftYwyR7eo19NlMPoauGFXTPLpR8KED6QDNPfCgpsHs5HmUAyHfoZb/XnDphqG/P5VRcvvSbvrbguL7rSWwpkLkHXhLjCGN7pVl580da7UPRlE94IjVg10/QU14wdjLujnHhsEQsc1dZeuMlpNd4OnJnITyN5mNSNN9nu0ValRwFWD9sENHsZ16Zu6GZDoFlwmFve3AKGSFZCyYW6T+FKg21Lz3EXWTUm2ZeW2KSD12TQAS57r44P24zoT0gvgIsP1WVeguIxp2ElG8VQODF3ohVBsVSbj6YdzGhb3ZsbIv5C5quMRp396I2fxbctfLZ6j/f5vTLiPpzQCFQ4W5e23r1nAyQCpBROsqZZZvfWXoxqo3reoDKdmYyjfLzAAEtRvigQFEX3MT0/S1uAD4X0TFnkqKcIMAXnyRUsg2pbSpakPikOXfY0abbwLETflLzGrCXzJWg2We3q1paSWzjRtUXvv5OSaAAoaTZtk9ik72xvHU1rMucBohOv7ElPbYv/W95oD1ToBt/6CsB0+rEZRlbekWA/FyYq5eQzQhg4OFO6JfQN+scO5U9wBzDbSdpbulSwP0vmh00LAMWdoGwwhvsj9icZNXRI716HCQBvsbQ2U4wBvtCdj0UeK1b4MKGf6X06EyfZWfjFp5hbJkCarV0Cs18go5t1QS/rdtpf8rmq13E8/tajdnLYhITwnguaX+cPw4rEah/pUvQMWvr3n/KCwk2nOKgUqTOcK1ulPwJU1loyeog08AJCPh8pPLVN9V6iTGszf9wBxdS6p7MLbDdpzz3KIey56POw9THDOAcNSijsRhmSqYCjMiaI+b5nk7G6RfbbF+LzcVF7qMsC9iZcea5OcMV1zpymHKa6lqtHkDmxM5yFB+/j4QwwNgGG8ME+5pgWeThv3e7xxvbGhB++TTXczpj7GG5D9GYWPLY55ZFXP37JS1hP+Se/VK7EoO9IrTGK0kN5fVKQSAKLgarRbfXWqpOXVtYYN7/6CJnBlOm1V/wp4N2eZsWelLIMryInhxhXACNOPYhdPtPQqhubfk67sF50S8ij6dR7BeDZZNL0cxg4Po0rP6ba00xuZvFDnrK5VWYXJ6oXOZltCsm+Map6sEEW4r7TFoqJt1cJhmYBG1E84LlhnZJt/xg0wfd+f8ySB0KQ8Cch4OPV3vu93ovTpGH2e8XM+d7FLSKe2Ow9zxlN+Ci37/R9fd/uu/JA7x0ci5gMQ+DSUjoY9gRfKjbDbB63hlagmXZrfbjamm9jzL+zmKrPHx2ZWUuGN9CXuWgc+BMQH/EDbJFyLM2NItP7zQano+r2E8jzusLBctVNupGZhAGeRNw9Wvc/A6QWEfHYhhejDs9PPF1J+Z7SaEiLPQhcmnwdi+++6er8g9yg8mzO+vwzcFzLRYo9IBUol1VaXekVOQxbf3PKRGPaTJcAS4qEwL4YrdxevdjXKwpLwAAAaIYiZKwSjw+aN1V+o9LYqWivO71uNqns/Bwk+H+7N3B7pq7Lu5bW6NG/5br6BaqjuvBdNxqzqnWGg2nIt7oqrzrnMH2HMf5U4k2UeclhPT2QVvcT18V4LBgUc5lgOE9/8Ed27K81BS1U66+Jm3vPvOKgxZl2Ul9z8tCWJZV33Reg/mtrnKtE/lF3taGcgXxLAC+1A6kD+rPY/1X9LJ7Z1bZo4Ix7cElRuUXSbSX+HpMBGeDTYXyvoCD6oTXYR+XGhSXae8+jz7n67Vu9UkDX6PQG1dAZ00UqD1FxW8HoDl+mzW2C/HZMmtc2zQoIM3qH9q5hEGjOLhjVIyc4wVEcOXoNwGLahivQx2T2rZlfusPrDmBs6uQ2U8sw5BFlzbtKtcCtmE5FIgn5G2pKQ0yVtzmZDvuqSX56Kty87EnoQj+RasajGO+Hsa7TGUAQDtIlrjCysLdUgnKxu2zVYmh2r/mh1HX5amu/th+aKJrwNwiGaK33X5cyyK49z8uPXRwvEct8QzdkhL8+TkMSUuUOLHYyXFdpqLqqr9/goWmEQ0DYUAFgz8YPUX1HXlXAwgJqfufdsCsVTiZW0S8Tresunh46sMnjRnAc5VkGADHEfw1AqSAHY2nC0AXZamDRiGVV4qHp5ITE1Ve1zMUC3D2w/3WH08yn7MbPeqW8ovcwuyjStZSpB1Zf5NbeSydk1AXJK76mIWrY0WprkLhGMXmX46c+G79YRjGJGFmS6WtG4a37AFjbIlSdfV+9aAAADFuCSB5m37J/YUuIfIn+G1OEWBFX3fpuhUWOtIPlcuiW+WNVzuLCdwifQVMmylA0eXR4zq1WnOl6HSkt4XEPzzDemZN/rq/4S4AUd7u6Br5t9l7/dKcnbqkaFlz2/ZVOebWkJlHMgbdf9XWpuSeZgaRHqY9+r5rNpb2Phbj0/eFgGvnvGTaQOXx76Zlbt/Y9rodkDRCIscvNEDJtn+bWuF9ZO7TLz4xxJdo/00LN8T2ZxYf1Pek9zBWH6N3bJtfQLSMwabKyp2yIBNuYl15Gb7HYhSQC+roweEseF1MjTJc6J736l3knHlsff+UuNAg/35tbvK/tpSYVucxSLLguXajXe8O1fgbacZFcbeIsVUme/KXZ17F2cgzlwX2Sb5uWDZEMiTPzRqlFaTVsZV/UrD6ldMnWrBd8KXEjpa/rN1gVvHGDkadiJ9qa2GUYw/hVH3TCYv0oBjcdBpyaEYgGTM69khGQtMWQtmwYKsZ/Xxq4ThItWHYWyL8LWOqGeYdOoNIDGcjuq9nkJHk2lglVhq+ywi1PpFRsfrP8LuSKwZTt27u+OIOUlEQziQ5+c1fRVhYwN2JZuWSpc5OGmzrnW2gk+izL8hVQFFqd6ZcarGs5BEBpuxuoBinIfCFgcJiFRqYv2Z+y73IflUM4Upu2HWPo6kOn70bAFkAAAAAAACcaixGgvuvq8hqL6M0vS5sZsyqZcRAVh9cwth2VYhiyAU1R/jtlCbSm5AXjYYPp5Hm0QAAA=\" width=\"334\" height=\"345\" transform=\"matrix(.5 .06 0 .5 69 791.31)\"/>\n    </g>\n  </g>\n  <g transform=\"matrix(1 .35532 0 1 0 714)\">\n    <rect class=\"ef-jamb-r\" x=\"230.5\" y=\"0\" width=\"4.5\" height=\"250\" fill=\"#232528\"/>\n    <path d=\"M231.2 0V250\" stroke=\"#fff\" stroke-opacity=\".18\" stroke-width=\"1\"/>\n    <rect x=\"0\" y=\"0\" width=\"235\" height=\"62\" fill=\"url(#ef-garage-lintel-shade)\"/>\n  </g>\n</g>\n<g id=\"ef-shutter\" clip-path=\"url(#ef-garage-opening)\"><g id=\"ef-shutter-slide\"><use href=\"#ef-garage-door\"/>\n</g>\n<g class=\"ef-light-only\"><path id=\"ef-shutter-shade\" d=\"M0 714 235 797.5 235 857.5 0 774Z\" fill=\"url(#ef-lintel-shade)\"/></g></g>\n<path d=\"M235 797.5 244 788 244 1055 235 1047.5Z\" style=\"fill:var(--ef-jamb,#0f0f0f)\"/>\n<g class=\"ef-light-only\">\n  <path class=\"ef-open-jamb\" d=\"M0 963.2 235 1046.7V1050.4L0 966.9Z\" fill=\"url(#ef-garage-sill)\"/>\n</g>\n<g class=\"ef-snowcap\"><path id=\"ef-garage-snow\" d=\"M0 714L0 714 6.7 714.9 13.4 715.9 20.1 717.9 26.9 720.1 33.6 722.5 40.3 724.9 47 727.4 53.7 729.9 60.4 732.3 67.1 734.7 73.9 737.1 80.6 739.5 87.3 741.9 94 744.3 100.7 746.7 107.4 749.2 114.1 751.6 120.9 754 127.6 756.5 134.3 759.1 141 761.6 147.7 764 154.4 766.4 161.1 768.7 167.9 771.1 174.6 773.4 181.3 775.7 188 777.8 194.7 779.9 201.4 782 208.1 784.4 214.9 787.1 221.6 790 228.3 793.8 235 797.5L235 797.5Z\"/><path d=\"M0 968L0 968 8.3 970.9 16.6 974.3 24.9 978.8 33.1 983 41.4 986.3 49.7 990 58 993.8 66.3 997.5 74.6 1000.7 82.9 1001.7 91.1 1000.8 99.4 1003.3 107.7 1006.3 116 1009.2 124.3 1012.1 132.6 1015.1 140.9 1019 149.1 1022.4 157.4 1027.4 165.7 1033.4 174 1038.8 182.3 1042.5 190.6 1044.4 198.9 1045.2 207.1 1046 215.4 1047.8 223.7 1050.1 232 1051.2 240.3 1053.3 248.6 1056.3 256.9 1059.2 265.1 1062.2 273.4 1065.8 281.7 1070 290 1071L290 1071Z\"/></g>\n<g>\n<path d=\"M289 806 946 664.745 947.5 905 290 1071Z\" fill=\"url(#ef-wall)\"/>\n<path class=\"ef-light-only\" d=\"M289 806 946 664.745 947.5 922 290 1071Z\" fill=\"url(#ef-wall)\"/>\n<path class=\"ef-light-only\" d=\"M289 806 946 664.745 947.5 922 290 1071Z\" fill=\"url(#ef-stucco-relief)\" opacity=\".14\"/>\n<path class=\"ef-light-only\" d=\"M289 806 946 664.745 947.5 922 290 1071Z\" fill=\"url(#ef-wall-foot)\" mask=\"url(#ef-wall-foot-mask)\"/>\n<path class=\"ef-light-only\" d=\"M289 806 946 664.745 947.5 922 290 1071Z\" fill=\"url(#ef-wall-right)\" opacity=\".28\"/>\n<path class=\"ef-light-only\" d=\"M289 806 946 664.745 947.5 922 290 1071Z\" fill=\"url(#ef-wall-bounce)\"/>\n<g class=\"ef-light-only ef-window-wall-bounce\" clip-path=\"url(#ef-facade-clip)\">\n  <ellipse cx=\"844\" cy=\"878\" rx=\"112\" ry=\"42\" transform=\"rotate(-13 844 878)\" fill=\"url(#ef-window-spill-g)\" opacity=\"0\" style=\"opacity:calc(.42 * var(--ef-darkness,0))\"/>\n</g>\n<g class=\"ef-light-only\" clip-path=\"url(#ef-facade-clip)\">\n  <path d=\"M282 811 953 666.735\" fill=\"none\" stroke=\"#181a26\" stroke-width=\"15\" stroke-opacity=\".40\" filter=\"url(#ef-eave-penumbra)\"/>\n</g>\n<g class=\"ef-light-only\"><path d=\"M289 806 946 664.745 946.3 735.7235 289.2 877Z\" fill=\"url(#ef-eave-shade)\"/>\n<path d=\"M289 807.4 946 666.145\" fill=\"none\" stroke=\"#141620\" stroke-opacity=\".42\" stroke-width=\"2.6\"/>\n<path d=\"M70 513.5 289 806 289 818 60.5 520.5Z\" fill=\"url(#ef-rake-shade)\"/>\n<path d=\"M0 568 70 513.5 75.8 521 0 580Z\" fill=\"url(#ef-rake-shade-l)\"/>\n<path d=\"M0 569.4 70 515 289 807.4\" fill=\"none\" stroke=\"#181a24\" stroke-opacity=\".34\" stroke-width=\"2.4\" stroke-linejoin=\"round\" transform=\"translate(-.6 1.4)\"/>\n<path d=\"M289 806 345 793.6 345.5 1056.8 290 1071Z\" fill=\"url(#ef-corner-shade)\"/>\n<path d=\"M289.2 807 290 1070\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".28\" stroke-width=\"1.1\"/></g>\n</g>\n<g class=\"ef-light-only\" id=\"ef-plinth\">\n  <path d=\"M237 1034.9 290 1054.1V1072L237 1052.8Z\" fill=\"url(#ef-plinth-return)\"/>\n  <path d=\"M290 1054.1 947.5 911.3V929.1L290 1072Z\" fill=\"url(#ef-plinth-front)\"/>\n  <path d=\"M237 1034.9 290 1054.1 947.5 911.3V929.1L290 1072 237 1052.8Z\" fill=\"url(#ef-render-grain)\" opacity=\".13\"/>\n  <ellipse id=\"ef-b1-plinth-bounce\" cx=\"342\" cy=\"1056.6\" rx=\"14\" ry=\"10\" fill=\"url(#ef-strip-spill)\" opacity=\"0.16\" style=\"opacity:calc(.16 + .24 * var(--ef-darkness,0))\"/>\n  <ellipse id=\"ef-b2-plinth-bounce\" cx=\"454\" cy=\"1030.6\" rx=\"12\" ry=\"9\" fill=\"url(#ef-strip-spill-b2)\" opacity=\"0.14\" style=\"opacity:calc(.14 + .24 * var(--ef-darkness,0))\"/>\n  <path d=\"M237 1034.5 290 1053.7 947.5 910.9\" fill=\"none\" stroke=\"#f6f8fd\" stroke-opacity=\".6\" stroke-width=\"1.1\"/>\n  <path d=\"M237 1035.9 290 1055.1 947.5 912.3\" fill=\"none\" stroke=\"#161822\" stroke-opacity=\".54\" stroke-width=\"1.05\"/>\n  <path d=\"M289.6 1054.3V1070.6\" fill=\"none\" stroke=\"#141620\" stroke-opacity=\".68\" stroke-width=\"1.15\"/>\n</g>\n<g class=\"ef-light-only\" fill=\"none\">\n  <g clip-path=\"url(#ef-facade-clip)\">\n    <path d=\"M561 828 591 822 594 901 564 908Z\" transform=\"translate(-4 4)\" fill=\"#272736\" opacity=\".51\" filter=\"url(#ef-wall-shadow)\"/>\n  </g>\n</g>\n<g class=\"ef-frost\"><path d=\"M289 806 946 664.745 947.5 905 290 1071Z\" fill=\"url(#ef-frost-front-foot)\" filter=\"url(#ef-frost-ice)\"/></g>\n<g class=\"ef-snowcap\"><path d=\"M290 1071L290 1071 308.8 1071.9 327.6 1066 346.4 1058.8 365.1 1052.2 383.9 1047.8 402.7 1045.5 421.5 1044.5 440.3 1042.9 459.1 1039 477.9 1031.5 496.6 1021.2 515.4 1014.1 534.2 1009.3 553 1004.6 571.8 999.9 590.6 999.5 609.4 998.1 628.1 993.9 646.9 989.5 665.7 985.4 684.5 981.1 703.3 976.5 722.1 972 740.9 968 759.6 964 778.4 959.4 797.2 953.5 816 945.2 834.8 936.3 853.6 928.7 872.4 924 891.1 919.2 909.9 914.5 928.7 909.7 947.5 905L947.5 905Z\"/></g>\n</g>\n<g id=\"ef-lines\">\n  <g id=\"ef-l-b2\" class=\"ef-line\">\n    <use href=\"#ef-rail-b2\" class=\"ef-lane\"/>\n    <use href=\"#ef-rail-b2\" class=\"ef-pipe-shade\"/>\n    <g id=\"ef-f-b2\" transform=\"matrix(1 -.215 0 1 0 0)\" class=\"ef-flow\" data-route=\"ef-route-b2\" data-junction-end=\"\" data-flow=\"out\" style=\"--ef-source-color:var(--ef-b2-color,#4aa5f2)\">\n      <g class=\"ef-front\" transform=\"translate(0 1.1)\">\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p10\" href=\"#ef-route-b2\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p25\" href=\"#ef-route-b2\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p40\" href=\"#ef-route-b2\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p51\" href=\"#ef-route-b2\"/>\n      </g>\n      <g class=\"ef-top\" transform=\"translate(0 995.05) matrix(1 0 1.76 1 0 0) translate(0 -1000.45)\">\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p10\" href=\"#ef-route-b2\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p25\" href=\"#ef-route-b2\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p40\" href=\"#ef-route-b2\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p51\" href=\"#ef-route-b2\"/>\n      </g>\n    </g>\n    <g id=\"ef-f-b2-2\" transform=\"matrix(1 -.215 0 1 0 0)\" class=\"ef-flow\" data-route=\"ef-route-b2\" data-junction-end=\"\" data-flow=\"out\" style=\"--ef-source-color:var(--ef-b2-color,#4aa5f2)\">\n      <g class=\"ef-front\" transform=\"translate(0 1.1)\">\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p10\" href=\"#ef-route-b2\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p25\" href=\"#ef-route-b2\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p40\" href=\"#ef-route-b2\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p51\" href=\"#ef-route-b2\"/>\n      </g>\n      <g class=\"ef-top\" transform=\"translate(0 995.05) matrix(1 0 1.76 1 0 0) translate(0 -1000.45)\">\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p10\" href=\"#ef-route-b2\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p25\" href=\"#ef-route-b2\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p40\" href=\"#ef-route-b2\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p51\" href=\"#ef-route-b2\"/>\n      </g>\n    </g>\n    <g id=\"ef-f-b2-3\" transform=\"matrix(1 -.215 0 1 0 0)\" class=\"ef-flow\" data-route=\"ef-route-b2\" data-junction-end=\"\" data-flow=\"out\" style=\"--ef-source-color:var(--ef-b2-color,#4aa5f2)\">\n      <g class=\"ef-front\" transform=\"translate(0 1.1)\">\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p10\" href=\"#ef-route-b2\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p25\" href=\"#ef-route-b2\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p40\" href=\"#ef-route-b2\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p51\" href=\"#ef-route-b2\"/>\n      </g>\n      <g class=\"ef-top\" transform=\"translate(0 995.05) matrix(1 0 1.76 1 0 0) translate(0 -1000.45)\">\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p10\" href=\"#ef-route-b2\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p25\" href=\"#ef-route-b2\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p40\" href=\"#ef-route-b2\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p51\" href=\"#ef-route-b2\"/>\n      </g>\n    </g>\n    <g id=\"ef-f-b2-4\" transform=\"matrix(1 -.215 0 1 0 0)\" class=\"ef-flow\" data-route=\"ef-route-b2\" data-junction-end=\"\" data-flow=\"out\" style=\"--ef-source-color:var(--ef-b2-color,#4aa5f2)\">\n      <g class=\"ef-front\" transform=\"translate(0 1.1)\">\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p10\" href=\"#ef-route-b2\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p25\" href=\"#ef-route-b2\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p40\" href=\"#ef-route-b2\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p51\" href=\"#ef-route-b2\"/>\n      </g>\n      <g class=\"ef-top\" transform=\"translate(0 995.05) matrix(1 0 1.76 1 0 0) translate(0 -1000.45)\">\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p10\" href=\"#ef-route-b2\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p25\" href=\"#ef-route-b2\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p40\" href=\"#ef-route-b2\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p51\" href=\"#ef-route-b2\"/>\n      </g>\n    </g>\n  </g>\n  <g id=\"ef-l-h1\" class=\"ef-line\" style=\"transform:translateY(0px)\">\n    <use href=\"#ef-rail-house\" class=\"ef-lane\"/>\n    <use href=\"#ef-rail-house\" class=\"ef-pipe-shade\"/>\n    <use id=\"ef-f-h1\" class=\"ef-flow\" data-route=\"ef-route-house\" data-flow=\"out\" href=\"#ef-house-pulse\" style=\"--ef-source-color:var(--ef-b1-color,#4dbd80)\"/>\n  </g>\n  <g id=\"ef-l-h2\" class=\"ef-line\" style=\"transform:translateY(-19px)\">\n    <use href=\"#ef-rail-house\" class=\"ef-lane\"/>\n    <use href=\"#ef-rail-house\" class=\"ef-pipe-shade\"/>\n    <use id=\"ef-f-h2\" class=\"ef-flow\" data-route=\"ef-route-house\" data-flow=\"out\" href=\"#ef-house-pulse\" style=\"--ef-source-color:var(--ef-solar-color,#d6a62c)\"/>\n  </g>\n  <g id=\"ef-l-h3\" class=\"ef-line\" style=\"transform:translateY(19px)\">\n    <use href=\"#ef-rail-house\" class=\"ef-lane\"/>\n    <use href=\"#ef-rail-house\" class=\"ef-pipe-shade\"/>\n    <use id=\"ef-f-h3\" class=\"ef-flow\" data-route=\"ef-route-house\" data-flow=\"out\" href=\"#ef-house-pulse\" style=\"--ef-source-color:var(--ef-b2-color,#4aa5f2)\"/>\n  </g>\n  <g id=\"ef-l-h4\" class=\"ef-line ef-gone\" style=\"transform:translateY(28.5px)\">\n    <use href=\"#ef-rail-house\" class=\"ef-lane\"/>\n    <use href=\"#ef-rail-house\" class=\"ef-pipe-shade\"/>\n    <use id=\"ef-f-h4\" class=\"ef-flow\" data-route=\"ef-route-house\" data-flow=\"out\" href=\"#ef-house-pulse\" style=\"--ef-source-color:var(--ef-grid-color,#cfd3d6)\"/>\n  </g>\n  <g id=\"ef-l-h5\" class=\"ef-line ef-gone\" style=\"transform:translateY(47.5px)\">\n    <use href=\"#ef-rail-house\" class=\"ef-lane\"/>\n    <use href=\"#ef-rail-house\" class=\"ef-pipe-shade\"/>\n    <use id=\"ef-f-h5\" class=\"ef-flow\" data-route=\"ef-route-house\" data-flow=\"out\" href=\"#ef-house-pulse\" style=\"--ef-source-color:var(--ef-ev-color,#9b7bea)\"/>\n  </g>\n</g>\n<g class=\"ef-grid-pipe\">\n  <use href=\"#ef-rail-grid\" class=\"ef-lane\"/>\n  <g id=\"ef-f-grid\" class=\"ef-flow\" data-route=\"ef-route-grid\" data-flow=\"off\" style=\"--ef-source-color:var(--ef-grid-color,#cfd3d6)\">\n    <g data-head-skew=\"-6.5:14.34 2.5:0 6.5:1.46\" data-head-ramp=\"26\">\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p10\" href=\"#ef-route-grid-riser\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p25\" href=\"#ef-route-grid-riser\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p40\" href=\"#ef-route-grid-riser\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p51\" href=\"#ef-route-grid-riser\"/>\n    </g>\n    <g clip-path=\"url(#ef-grid-seam)\">\n      <g class=\"ef-grid-top\" style=\"--ef-junction:-82.34\" transform=\"matrix(0.9398 0.34177 -1.8398 0.395 594 994.4)\">\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p10\" href=\"#ef-route-grid-top\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p25\" href=\"#ef-route-grid-top\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p40\" href=\"#ef-route-grid-top\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p51\" href=\"#ef-route-grid-top\"/>\n      </g>\n      <g class=\"ef-grid-side\" style=\"--ef-junction:-95.24\" transform=\"matrix(0.9398 0.34177 0 1.06406 594 994.4)\">\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p10\" href=\"#ef-route-grid-side\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p25\" href=\"#ef-route-grid-side\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p40\" href=\"#ef-route-grid-side\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p51\" href=\"#ef-route-grid-side\"/>\n      </g>\n    </g>\n  </g>\n  <g id=\"ef-f-grid2\" class=\"ef-flow\" data-route=\"ef-route-grid\" data-flow=\"off\" style=\"--ef-source-color:var(--ef-grid-color,#cfd3d6)\">\n    <g data-head-skew=\"-6.5:14.34 2.5:0 6.5:1.46\" data-head-ramp=\"26\">\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p10\" href=\"#ef-route-grid-riser\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p25\" href=\"#ef-route-grid-riser\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p40\" href=\"#ef-route-grid-riser\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p51\" href=\"#ef-route-grid-riser\"/>\n    </g>\n    <g clip-path=\"url(#ef-grid-seam)\">\n      <g class=\"ef-grid-top\" style=\"--ef-junction:-82.34\" transform=\"matrix(0.9398 0.34177 -1.8398 0.395 594 994.4)\">\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p10\" href=\"#ef-route-grid-top\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p25\" href=\"#ef-route-grid-top\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p40\" href=\"#ef-route-grid-top\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p51\" href=\"#ef-route-grid-top\"/>\n      </g>\n      <g class=\"ef-grid-side\" style=\"--ef-junction:-95.24\" transform=\"matrix(0.9398 0.34177 0 1.06406 594 994.4)\">\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p10\" href=\"#ef-route-grid-side\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p25\" href=\"#ef-route-grid-side\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p40\" href=\"#ef-route-grid-side\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p51\" href=\"#ef-route-grid-side\"/>\n      </g>\n    </g>\n  </g>\n  <g id=\"ef-f-grid3\" class=\"ef-flow\" data-route=\"ef-route-grid\" data-flow=\"off\" style=\"--ef-source-color:var(--ef-grid-color,#cfd3d6)\">\n    <g data-head-skew=\"-6.5:14.34 2.5:0 6.5:1.46\" data-head-ramp=\"26\">\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p10\" href=\"#ef-route-grid-riser\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p25\" href=\"#ef-route-grid-riser\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p40\" href=\"#ef-route-grid-riser\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p51\" href=\"#ef-route-grid-riser\"/>\n    </g>\n    <g clip-path=\"url(#ef-grid-seam)\">\n      <g class=\"ef-grid-top\" style=\"--ef-junction:-82.34\" transform=\"matrix(0.9398 0.34177 -1.8398 0.395 594 994.4)\">\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p10\" href=\"#ef-route-grid-top\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p25\" href=\"#ef-route-grid-top\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p40\" href=\"#ef-route-grid-top\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p51\" href=\"#ef-route-grid-top\"/>\n      </g>\n      <g class=\"ef-grid-side\" style=\"--ef-junction:-95.24\" transform=\"matrix(0.9398 0.34177 0 1.06406 594 994.4)\">\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p10\" href=\"#ef-route-grid-side\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p25\" href=\"#ef-route-grid-side\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p40\" href=\"#ef-route-grid-side\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p51\" href=\"#ef-route-grid-side\"/>\n      </g>\n    </g>\n  </g>\n  <g id=\"ef-f-grid4\" class=\"ef-flow\" data-route=\"ef-route-grid\" data-flow=\"off\" style=\"--ef-source-color:var(--ef-grid-color,#cfd3d6)\">\n    <g data-head-skew=\"-6.5:14.34 2.5:0 6.5:1.46\" data-head-ramp=\"26\">\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p10\" href=\"#ef-route-grid-riser\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p25\" href=\"#ef-route-grid-riser\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p40\" href=\"#ef-route-grid-riser\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p51\" href=\"#ef-route-grid-riser\"/>\n    </g>\n    <g clip-path=\"url(#ef-grid-seam)\">\n      <g class=\"ef-grid-top\" style=\"--ef-junction:-82.34\" transform=\"matrix(0.9398 0.34177 -1.8398 0.395 594 994.4)\">\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p10\" href=\"#ef-route-grid-top\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p25\" href=\"#ef-route-grid-top\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p40\" href=\"#ef-route-grid-top\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p51\" href=\"#ef-route-grid-top\"/>\n      </g>\n      <g class=\"ef-grid-side\" style=\"--ef-junction:-95.24\" transform=\"matrix(0.9398 0.34177 0 1.06406 594 994.4)\">\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p10\" href=\"#ef-route-grid-side\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p25\" href=\"#ef-route-grid-side\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p40\" href=\"#ef-route-grid-side\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p51\" href=\"#ef-route-grid-side\"/>\n      </g>\n    </g>\n  </g>\n  <use href=\"#ef-rail-grid\" class=\"ef-pipe-shade\"/>\n</g>\n<path id=\"ef-grid-end\" d=\"M850 1087.5L962 1128.2\" fill=\"none\" stroke=\"url(#ef-grid-fade)\" stroke-width=\"15\"/>\n<g id=\"ef-grid-switch\" transform=\"translate(710 1037)\" fill=\"none\" stroke-linecap=\"round\">\n  <path d=\"M-31 3L31 5 M3 -9L-2 16\" stroke=\"#81430c\" stroke-width=\"9\"/>\n  <path d=\"M-31 -1L31 1 M3 -13L-2 12\" stroke=\"#ffa32a\" stroke-width=\"6\"/>\n</g>\n<path class=\"ef-light-only\" d=\"M757 893.8L931.8 856.218\" fill=\"none\" stroke=\"#22252e\" stroke-width=\"1.35\" opacity=\".55\"/>\n<path d=\"M757 734.5 931.5 696.9825 931.5 855.4825 757 893Z\" fill=\"#141414\"/>\n<path d=\"M760.5 736.2 928 700.1875 928 853.3875 760.5 889.4Z\" fill=\"#0c0c0c\"/>\n<g class=\"ef-light-only\" fill=\"none\">\n  <path d=\"M757.5 892.2V734.8L931.2 697.4545\" stroke=\"#7d818b\" stroke-width=\".85\"/>\n  <path d=\"M757.2 892.4L931.2 854.99V697.39\" stroke=\"#b6bcc8\" stroke-width=\"1.15\"/>\n  <path d=\"M761 888.4V736.8L927.5 701.0025\" stroke=\"#1b1d24\" stroke-width=\"1.2\"/>\n  <path d=\"M761.2 888.4L927.5 852.6455V701.0455\" stroke=\"#9aa0ac\" stroke-width=\"1.05\"/>\n  <path d=\"M844.5 716.8V869.4\" stroke=\"#14161b\" stroke-width=\"1.45\"/>\n  <path d=\"M846.0 717.5V866.5\" stroke=\"#8a8f9b\" stroke-width=\".75\" opacity=\".86\"/>\n  <path d=\"M843.0 718.2V867.2\" stroke=\"#747984\" stroke-width=\".65\" opacity=\".78\"/>\n  <path class=\"ef-sash ef-sash1\" d=\"M769.2 802.4L837.8 787.651M851.2 784.77L919.3 770.1285\" stroke=\"#babec6\" stroke-width=\"1.15\" opacity=\".88\"/>\n  <path class=\"ef-sash ef-sash2\" d=\"M769.2 873.3L837.8 858.551M851.2 855.67L919.3 841.0285M838 728.7725V787.1725M919.5 711.25V769.65M838 799.3725V858.0725M919.5 781.85V840.55\" stroke=\"#cfc8bc\" stroke-width=\"1.05\" opacity=\".58\" style=\"opacity:calc(.58 + .32 * var(--ef-darkness,0))\"/>\n</g>\n<g fill=\"url(#ef-pane)\">\n<path d=\"M771 744.2 836.5 730.1175 836.5 786.4175 771 800.5Z\"/>\n<path d=\"M852.5 726.6775 917.5 712.7025 917.5 769.0025 852.5 782.9775Z\"/>\n<path d=\"M771 815.5 836.5 801.4175 836.5 857.6175 771 871.7Z\" opacity=\".92\"/>\n<path d=\"M852.5 797.9775 917.5 784.0025 917.5 840.2025 852.5 854.1775Z\" opacity=\".95\"/>\n</g>\n<g class=\"ef-light-only\">\n  <g fill=\"url(#ef-pane)\">\n    <path d=\"M769.5 743.5 837.5 728.88 837.5 787.28 769.5 801.9Z\"/>\n    <path d=\"M851.5 725.87 919 711.3575 919 769.7575 851.5 784.27Z\"/>\n    <path d=\"M769.5 814.1 837.5 799.48 837.5 858.18 769.5 872.8Z\"/>\n    <path d=\"M851.5 796.47 919 781.9575 919 840.6575 851.5 855.17Z\"/>\n  </g>\n  <g class=\"ef-pane-glow\">\n    <g clip-path=\"url(#ef-light-panes-clip)\">\n      <rect x=\"766\" y=\"706\" width=\"156\" height=\"172\" fill=\"url(#ef-pane-day-grad)\" opacity=\"1\" style=\"opacity:calc(1 - var(--ef-darkness,0))\"/>\n      <path d=\"M769.5 801.9V743.5L837.5 728.88M851.5 784.27V725.87L919 711.3575M769.5 872.8V814.1L837.5 799.48M851.5 855.17V796.47L919 781.9575\" fill=\"none\" stroke=\"#987e56\" stroke-width=\"5.2\" filter=\"url(#ef-pane-inner-shade)\" opacity=\"0.62\" style=\"opacity:calc(.62 * (1 - var(--ef-darkness,0)))\"/>\n      <rect x=\"766\" y=\"706\" width=\"156\" height=\"172\" fill=\"url(#ef-pane-night-grad)\" opacity=\"var(--ef-darkness,0)\"/>\n      <rect x=\"766\" y=\"706\" width=\"156\" height=\"172\" fill=\"url(#ef-pane-night-lift)\" opacity=\"var(--ef-darkness,0)\"/>\n    </g>\n    <path d=\"M769.5 801.9 837.5 787.28V728.88M851.5 784.27V725.87M769.5 814.1 837.5 799.48V858.18M851.5 855.17V796.47L919 781.9575\" fill=\"none\" stroke=\"#ffe7a8\" stroke-width=\"2.4\" filter=\"url(#ef-pane-inner-shade)\" opacity=\"0\" style=\"opacity:calc(.44 * var(--ef-darkness,0))\"/>\n  </g>\n</g>\n<path id=\"ef-room-dark\" d=\"M771 744.2 836.5 730.1175 836.5 786.4175 771 800.5ZM852.5 726.6775 917.5 712.7025 917.5 769.0025 852.5 782.9775ZM771 815.5 836.5 801.4175 836.5 857.6175 771 871.7ZM852.5 797.9775 917.5 784.0025 917.5 840.2025 852.5 854.1775Z\" style=\"d:var(--ef-room-dark-d,revert-layer)\" fill=\"#14161b\"/>\n<clipPath id=\"ef-window-panes\"><path d=\"M771 744.2 836.5 730.1175 836.5 786.4175 771 800.5ZM852.5 726.6775 917.5 712.7025 917.5 769.0025 852.5 782.9775ZM771 815.5 836.5 801.4175 836.5 857.6175 771 871.7ZM852.5 797.9775 917.5 784.0025 917.5 840.2025 852.5 854.1775Z\"/></clipPath>\n<radialGradient id=\"ef-xmas-bulb\"><stop offset=\"0\" stop-color=\"#fffaf0\"/><stop offset=\".22\" stop-color=\"#ffe6a8\" stop-opacity=\".95\"/><stop offset=\".5\" stop-color=\"#ffc56a\" stop-opacity=\".38\"/><stop offset=\"1\" stop-color=\"#ffb050\" stop-opacity=\"0\"/></radialGradient>\n<g class=\"ef-xmas\" id=\"ef-xmas-tree\" clip-path=\"url(#ef-window-panes)\">\n  <image class=\"ef-xmas-room\" href=\"data:image/webp;base64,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\" x=\"766\" y=\"706\" width=\"156\" height=\"170\"/>\n  <g fill=\"url(#ef-xmas-bulb)\"><circle cx=\"797.8\" cy=\"743.7\" r=\"3.78\" class=\"ef-twinkle ef-xmas-bokeh\" style=\"--i:0;animation-duration:3.96s;animation-delay:-2.22s\"/><circle cx=\"799\" cy=\"754.5\" r=\"2.4\" class=\"ef-twinkle ef-xmas-bokeh\" style=\"--i:2;animation-duration:5.37s;animation-delay:-2.5s\"/><circle cx=\"790.8\" cy=\"764.7\" r=\"3.09\" class=\"ef-twinkle ef-xmas-bokeh ef-xmas-spark\" style=\"--i:4;animation-duration:4.12s;animation-delay:-2.42s\"/><circle cx=\"804.1\" cy=\"763.3\" r=\"2.75\" class=\"ef-twinkle ef-xmas-bokeh\" style=\"--i:6;animation-duration:3.15s;animation-delay:-1.61s\"/><circle cx=\"785.5\" cy=\"771.5\" r=\"2.25\" class=\"ef-twinkle ef-xmas-bokeh\" style=\"--i:8;animation-duration:4.49s;animation-delay:-3.56s\"/><circle cx=\"809.4\" cy=\"768.7\" r=\"3.44\" class=\"ef-twinkle ef-xmas-bokeh\" style=\"--i:10;animation-duration:2.88s;animation-delay:-0.87s\"/><circle cx=\"801.8\" cy=\"772.2\" r=\"3.09\" class=\"ef-twinkle ef-xmas-bokeh ef-xmas-spark\" style=\"--i:12;animation-duration:2.87s;animation-delay:-2.32s\"/><circle cx=\"782.7\" cy=\"782.5\" r=\"3.44\" class=\"ef-twinkle ef-xmas-bokeh\" style=\"--i:14;animation-duration:4.68s;animation-delay:-0.2s\"/><circle cx=\"791.3\" cy=\"780.5\" r=\"3.44\" class=\"ef-twinkle ef-xmas-bokeh\" style=\"--i:16;animation-duration:5.55s;animation-delay:-5.35s\"/><circle cx=\"815\" cy=\"777.5\" r=\"2.4\" class=\"ef-twinkle ef-xmas-bokeh\" style=\"--i:18;animation-duration:4.56s;animation-delay:-2.81s\"/><circle cx=\"806.7\" cy=\"786.0\" r=\"2.75\" class=\"ef-twinkle ef-xmas-bokeh ef-xmas-spark\" style=\"--i:20;animation-duration:3.07s;animation-delay:-0.05s\"/><circle cx=\"776.0\" cy=\"797.8\" r=\"3.44\" class=\"ef-twinkle ef-xmas-bokeh\" style=\"--i:22;animation-duration:4.19s;animation-delay:-0.25s\"/><circle cx=\"813.9\" cy=\"787.5\" r=\"3.44\" class=\"ef-twinkle ef-xmas-bokeh\" style=\"--i:24;animation-duration:3.17s;animation-delay:-0.77s\"/><circle cx=\"794.3\" cy=\"793.4\" r=\"3.09\" class=\"ef-twinkle ef-xmas-bokeh\" style=\"--i:26;animation-duration:2.69s;animation-delay:-1.25s\"/><circle cx=\"803\" cy=\"797.5\" r=\"2.25\" class=\"ef-twinkle ef-xmas-bokeh ef-xmas-spark\" style=\"--i:28;animation-duration:3.92s;animation-delay:-3.3s\"/><circle cx=\"820\" cy=\"795.5\" r=\"2.25\" class=\"ef-twinkle ef-xmas-bokeh\" style=\"--i:30;animation-duration:4.16s;animation-delay:-2.66s\"/><circle cx=\"780\" cy=\"821\" r=\"2.55\" class=\"ef-twinkle ef-xmas-bokeh\" style=\"--i:32;animation-duration:4.1s;animation-delay:-2.72s\"/><circle cx=\"793\" cy=\"817.5\" r=\"2.4\" class=\"ef-twinkle ef-xmas-bokeh\" style=\"--i:34;animation-duration:3.97s;animation-delay:-1.1s\"/><circle cx=\"814.5\" cy=\"816\" r=\"2.4\" class=\"ef-twinkle ef-xmas-bokeh ef-xmas-spark\" style=\"--i:36;animation-duration:5.59s;animation-delay:-5.57s\"/><circle cx=\"805.5\" cy=\"822\" r=\"2.4\" class=\"ef-twinkle ef-xmas-bokeh\" style=\"--i:38;animation-duration:5.12s;animation-delay:-3.62s\"/><circle cx=\"786.5\" cy=\"829\" r=\"2.25\" class=\"ef-twinkle ef-xmas-bokeh\" style=\"--i:40;animation-duration:3.55s;animation-delay:-0.82s\"/><circle cx=\"821.8\" cy=\"824.2\" r=\"3.09\" class=\"ef-twinkle ef-xmas-bokeh\" style=\"--i:42;animation-duration:3.47s;animation-delay:-0.24s\"/><circle cx=\"826.1\" cy=\"830.5\" r=\"3.44\" class=\"ef-twinkle ef-xmas-bokeh ef-xmas-spark\" style=\"--i:44;animation-duration:4.9s;animation-delay:-1.96s\"/></g>\n</g>\n<g class=\"ef-snowcap\"><path transform=\"matrix(1 0.02944444 0 1 0 -22.40722222)\" d=\"M761 889L761 889 765.8 885.2 770.5 882 775.3 880.7 780 879.5 784.8 878.3 789.5 877.3 794.3 876.3 799.1 875.3 803.8 874.2 808.6 872.9 813.3 871.5 818.1 870.1 822.8 868.9 827.6 867.8 832.4 866.8 837.1 865.8 841.9 864.7 846.6 863.6 851.4 862.6 856.1 861.8 860.9 860.9 865.7 859.8 870.4 858.7 875.2 857.7 879.9 856.7 884.7 855.6 889.4 854.4 894.2 853 899 851.5 903.7 850.1 908.5 848.9 913.2 848.1 918 847.4 922.7 847.9 927.5 848.3L927.5 848.3Z\"/><path transform=\"matrix(1 0.01858779 0 1 0 -14.33118321)\" d=\"M771 800.5L771 793.7 772.9 794 774.7 794.3 776.6 794.6 778.5 794.7 780.4 794.8 782.2 795 784.1 795.2 786 795.2 787.8 795 789.7 794.7 791.6 794.3 793.5 793.9 795.3 793.6 797.2 793.3 799.1 793.1 800.9 792.8 802.8 792.5 804.7 792.1 806.6 791.6 808.4 791 810.3 790.3 812.2 789.8 814 789.1 815.9 788.5 817.8 787.7 819.7 786.9 821.5 786.2 823.4 785.6 825.3 785 827.1 784.3 829 783.5 830.9 782.6 832.8 781.5 834.6 780.4 836.5 779.3L836.5 785.2Z\"/><path transform=\"matrix(1 0.01730769 0 1 0 -13.17730769)\" d=\"M852.5 781.4L852.5 776.1 854.4 776.1 856.2 775.9 858.1 775.7 859.9 775.6 861.8 775.7 863.6 775.9 865.5 776 867.4 776 869.2 775.9 871.1 775.6 872.9 775.2 874.8 774.8 876.6 774.5 878.5 774.2 880.4 773.8 882.2 773.4 884.1 773 885.9 772.6 887.8 772.2 889.6 771.8 891.5 771.4 893.4 770.9 895.2 770.4 897.1 769.7 898.9 768.9 900.8 768.1 902.6 767.4 904.5 766.8 906.4 766.2 908.2 765.5 910.1 764.7 911.9 764 913.8 763.4 915.6 762.8 917.5 762L917.5 766.3Z\"/><path transform=\"matrix(1 0.02774809 0 1 0 -21.39377863)\" d=\"M771 871.7L771 868 772.9 868 774.7 867.8 776.6 867.7 778.5 867.6 780.4 867.3 782.2 866.8 784.1 866.2 786 865.8 787.8 865.5 789.7 865.5 791.6 865.5 793.5 865.3 795.3 865 797.2 864.6 799.1 864.2 800.9 863.7 802.8 863.3 804.7 862.8 806.6 862.3 808.4 861.8 810.3 861.2 812.2 860.7 814 860.1 815.9 859.5 817.8 859 819.7 858.3 821.5 857.6 823.4 856.9 825.3 856.1 827.1 855.2 829 854.4 830.9 853.7 832.8 853.2 834.6 852.6 836.5 851.9L836.5 855.8Z\"/><path transform=\"matrix(1 0.02653846 0 1 0 -20.34653846)\" d=\"M852.5 851.9L852.5 847.1 854.4 847.2 856.2 847.4 858.1 847.5 859.9 847.5 861.8 847.3 863.6 847 865.5 846.6 867.4 846.3 869.2 846.1 871.1 845.9 872.9 845.6 874.8 845.3 876.6 845 878.5 844.7 880.4 844.2 882.2 843.7 884.1 843.3 885.9 842.8 887.8 842.5 889.6 842.1 891.5 841.8 893.4 841.3 895.2 840.6 897.1 839.8 898.9 838.9 900.8 838 902.6 837.2 904.5 836.4 906.4 835.5 908.2 834.6 910.1 833.6 911.9 832.7 913.8 831.9 915.6 831 917.5 830L917.5 836.2Z\"/></g>\n<g class=\"ef-frost\" clip-path=\"url(#ef-window-panes)\"><g fill=\"url(#ef-frost-dot)\" filter=\"url(#ef-frost-ice)\"><circle cx=\"771\" cy=\"744.2\" r=\"29\"/><circle cx=\"836.5\" cy=\"730.1175\" r=\"15\"/><circle cx=\"836.5\" cy=\"786.4175\" r=\"24\"/><circle cx=\"771\" cy=\"800.5\" r=\"24\"/><circle cx=\"852.5\" cy=\"726.6775\" r=\"15\"/><circle cx=\"917.5\" cy=\"712.7025\" r=\"29\"/><circle cx=\"917.5\" cy=\"769.0025\" r=\"24\"/><circle cx=\"852.5\" cy=\"782.9775\" r=\"24\"/><circle cx=\"771\" cy=\"815.5\" r=\"15\"/><circle cx=\"836.5\" cy=\"801.4175\" r=\"15\"/><circle cx=\"836.5\" cy=\"857.6175\" r=\"24\"/><circle cx=\"771\" cy=\"871.7\" r=\"38\"/><circle cx=\"852.5\" cy=\"797.9775\" r=\"15\"/><circle cx=\"917.5\" cy=\"784.0025\" r=\"15\"/><circle cx=\"917.5\" cy=\"840.2025\" r=\"38\"/><circle cx=\"852.5\" cy=\"854.1775\" r=\"24\"/></g></g>\n<g class=\"ef-bake\">\n<path d=\"M63.5 512.5 68 511 286 800.94 286 807.94 281.5 809.44Z\" style=\"fill:var(--ef-roof-edge,#212121)\"/>\n<path d=\"M63.5 512.5 281.5 802.44\" fill=\"none\" style=\"stroke:var(--ef-roof-line,#1b1b1b)\" stroke-width=\"1.3\"/>\n<path d=\"M286 800.94 981 651.515 981 658.515 286 807.94Z\" style=\"fill:var(--ef-fascia,#141414)\"/>\n<path d=\"M68 511 763 361.575 981 651.515 286 800.94Z\" fill=\"url(#ef-roof)\"/>\n<use href=\"#ef-pv-cast-shadow\"/>\n<g class=\"ef-frost\"><path d=\"M68 511 763 361.575 981 651.515 286 800.94Z\" fill=\"url(#ef-frost-roof)\" filter=\"url(#ef-frost-ice)\"/></g>\n<path d=\"M286 800.94 981 651.515 763 361.575\" fill=\"none\" style=\"stroke:var(--ef-roof-ridge,#3a3a3a)\" stroke-width=\"1.4\"/>\n<path d=\"M68 511 763 361.575\" fill=\"none\" style=\"stroke:var(--ef-roof-line,#1a1a1a)\" stroke-width=\"1.5\"/>\n<g class=\"ef-light-only\">\n  <path d=\"M63.5 512.5 68 511 286 800.94 286 809.94 281.5 809.44Z\" fill=\"url(#ef-rake-metal)\"/>\n  <path d=\"M286 800.94 981 651.515 981 660.515 286 809.94Z\" fill=\"url(#ef-fascia-metal)\"/>\n</g>\n<g class=\"ef-light-only\" clip-path=\"url(#ef-front-roof-plane)\">\n  <g opacity=\".33\"><use href=\"#ef-sun-coating-glint\"/><use href=\"#ef-moon-coating-glint\"/></g>\n  <g opacity=\".44\"><use href=\"#ef-sun-fold-glint\"/><use href=\"#ef-moon-fold-glint\"/></g>\n</g>\n<g class=\"ef-snowcap\"><path transform=\"matrix(1 -0.0178777 0 1 0 5.21568345)\" d=\"M68 507L68 507 89.8 505.7 110.1 502.4 130.2 498.8 150.3 495.2 170.4 491.6 190.7 488.3 211.2 485.2 231.6 482 251.7 478.4 271.5 474.6 291.3 470.5 311.1 466.5 330.9 462.5 350.8 458.6 370.6 454.6 390.3 450.5 410.1 446.5 429.9 442.5 449.6 438.4 469.2 434.2 488.9 430 508.6 426 528.5 422.1 548.5 418.4 568.5 414.6 588.4 410.7 608 406.6 627.6 402.2 647 397.7 666.5 393.4 686.2 389.2 706.1 385.3 726 381.5 745.5 377.2 763 370L763 370Z\"/><path transform=\"matrix(1.00460829 0.06423963 0 1 -3.51612903 -57.43983871)\" d=\"M980 646L980 646 971.9 639.6 965 632.3 958.2 624.8 951.6 617.3 945.2 609.6 939.1 601.6 933.4 593.3 927.5 585.2 921.4 577.2 915.1 569.4 908.8 561.6 902.6 553.8 896.3 545.9 889.9 538.2 883 530.9 876 523.6 869.3 516.1 863 508.3 857 500.2 851.1 492.1 845.2 484 839.1 476.1 833.1 468 827.3 459.8 821.6 451.6 815.6 443.5 809.4 435.6 803 427.8 796.6 420.2 790.3 412.3 784.3 404.3 778.6 396 773 387.6 767.5 379.2 763 370L763 370Z\"/><path transform=\"matrix(1.00144092 0.00803314 0 1 -0.41210375 -2.35747839)\" d=\"M286 801L286 801 300.2 789 319 783.1 338.4 778.2 357.9 773.3 377.2 768.2 396.5 763.1 415.9 758 435.3 753 454.8 748.2 474.7 743.8 495 739.9 515.2 736.1 535.2 731.9 555 727.5 575.1 723.3 595.2 719.2 615.2 715.1 634.9 710.5 653.6 704.5 671.7 697.8 690.2 691.6 709.7 686.7 729.7 682.5 749.6 678.1 769.5 673.8 789.6 669.7 810.1 666.2 831.3 663.7 852.8 661.5 874 658.8 894.4 655.2 914.3 651 934.3 646.7 955 643.4 980 646L980 646Z\"/><path transform=\"matrix(1.00144092 0.00803314 0 1 -0.41210375 -2.35747839)\" d=\"M286 801L286 801 305.8 797.6 325.7 794.2 345.5 790 365.3 785.7 385.1 781.3 405 776.7 424.8 772.1 444.6 767.5 464.5 763 484.3 758.5 504.1 753.9 523.9 749.2 543.8 744.7 563.6 740.3 583.4 735.9 603.3 731.5 623.1 727 642.9 722.6 662.7 718.2 682.6 713.8 702.4 709.3 722.2 704.9 742.1 700.6 761.9 696.4 781.7 692.2 801.5 687.9 821.4 683.4 841.2 678.9 861 674.4 880.9 669.8 900.7 665.4 920.5 661.1 940.3 656.9 960.2 651.7 980 646L980 646Z\"/></g>\n</g>\n<g class=\"ef-xmas\" id=\"ef-xmas-lights\" transform=\"matrix(1.00144092 0.00803314 0 1 -0.41210375 -2.35747839)\"><path d=\"M290 808 978 653 978 699 290 854Z\" fill=\"url(#ef-xmas-wash)\" class=\"ef-xmas-wash\"/><path d=\"M290 811.2Q296.4 812 302.7 808.3Q309.1 809.1 315.5 805.5Q321.9 806.2 328.2 802.6Q334.6 803.4 341 799.7Q347.3 800.5 353.7 796.8Q360.1 797.6 366.4 794Q372.8 794.7 379.2 791.1Q385.6 791.9 391.9 788.2Q398.3 789 404.7 785.4Q411 786.1 417.4 782.5Q423.8 783.3 430.1 779.6Q436.5 780.4 442.9 776.8Q449.3 777.5 455.6 773.9Q462 774.7 468.4 771Q474.7 771.8 481.1 768.1Q487.5 768.9 493.9 765.3Q500.2 766 506.6 762.4Q513 763.2 519.3 759.5Q525.7 760.3 532.1 756.7Q538.4 757.4 544.8 753.8Q551.2 754.6 557.6 750.9Q563.9 751.7 570.3 748.1Q576.7 748.8 583 745.2Q589.4 745.9 595.8 742.3Q602.1 743.1 608.5 739.4Q614.9 740.2 621.3 736.6Q627.6 737.3 634 733.7Q640.4 734.5 646.7 730.8Q653.1 731.6 659.5 728Q665.9 728.7 672.2 725.1Q678.6 725.9 685 722.2Q691.3 723 697.7 719.3Q704.1 720.1 710.4 716.5Q716.8 717.2 723.2 713.6Q729.6 714.4 735.9 710.7Q742.3 711.5 748.7 707.9Q755 708.6 761.4 705Q767.8 705.8 774.1 702.1Q780.5 702.9 786.9 699.3Q793.3 700 799.6 696.4Q806 697.2 812.4 693.5Q818.7 694.3 825.1 690.6Q831.5 691.4 837.9 687.8Q844.2 688.5 850.6 684.9Q857 685.7 863.3 682Q869.7 682.8 876.1 679.2Q882.4 679.9 888.8 676.3Q895.2 677.1 901.6 673.4Q907.9 674.2 914.3 670.6Q920.7 671.3 927 667.7Q933.4 668.4 939.8 664.8Q946.1 665.6 952.5 661.9Q958.9 662.7 965.3 659.1Q971.6 659.8 978 656.2\" class=\"ef-xmas-wire\"/><g class=\"ef-xmas-glow\"><circle cx=\"296.4\" cy=\"812.5\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:0;animation-duration:1.40s;animation-delay:-0.10s\"/><circle cx=\"309.1\" cy=\"809.6\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:1;animation-duration:2.23s;animation-delay:-2.20s\"/><circle cx=\"321.9\" cy=\"806.7\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:2;animation-duration:1.96s;animation-delay:-0.14s\"/><circle cx=\"334.6\" cy=\"803.9\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:3;animation-duration:1.58s;animation-delay:-2.46s\"/><circle cx=\"347.3\" cy=\"801\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:4;animation-duration:2.77s;animation-delay:-1.99s\"/><circle cx=\"360.1\" cy=\"798.1\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:5;animation-duration:3.21s;animation-delay:-3.79s\"/><circle cx=\"372.8\" cy=\"795.2\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:6;animation-duration:1.65s;animation-delay:-3.18s\"/><circle cx=\"385.6\" cy=\"792.4\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:7;animation-duration:1.91s;animation-delay:-0.73s\"/><circle cx=\"398.3\" cy=\"789.5\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:8;animation-duration:2.36s;animation-delay:-0.71s\"/><circle cx=\"411\" cy=\"786.6\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:9;animation-duration:3.20s;animation-delay:-2.15s\"/><circle cx=\"423.8\" cy=\"783.8\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:10;animation-duration:2.72s;animation-delay:-3.18s\"/><circle cx=\"436.5\" cy=\"780.9\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:11;animation-duration:2.60s;animation-delay:-1.60s\"/><circle cx=\"449.3\" cy=\"778\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:12;animation-duration:2.42s;animation-delay:-0.48s\"/><circle cx=\"462\" cy=\"775.2\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:13;animation-duration:1.65s;animation-delay:-0.16s\"/><circle cx=\"474.7\" cy=\"772.3\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:14;animation-duration:2.65s;animation-delay:-0.51s\"/><circle cx=\"487.5\" cy=\"769.4\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:15;animation-duration:3.46s;animation-delay:-2.12s\"/><circle cx=\"500.2\" cy=\"766.5\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:16;animation-duration:1.48s;animation-delay:-0.37s\"/><circle cx=\"513\" cy=\"763.7\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:17;animation-duration:3.45s;animation-delay:-2.20s\"/><circle cx=\"525.7\" cy=\"760.8\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:18;animation-duration:2.61s;animation-delay:-1.59s\"/><circle cx=\"538.4\" cy=\"757.9\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:19;animation-duration:3.15s;animation-delay:-1.61s\"/><circle cx=\"551.2\" cy=\"755.1\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:20;animation-duration:2.90s;animation-delay:-2.39s\"/><circle cx=\"563.9\" cy=\"752.2\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:21;animation-duration:2.77s;animation-delay:-1.31s\"/><circle cx=\"576.7\" cy=\"749.3\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:22;animation-duration:3.57s;animation-delay:-2.69s\"/><circle cx=\"589.4\" cy=\"746.4\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:23;animation-duration:2.56s;animation-delay:-1.39s\"/><circle cx=\"602.1\" cy=\"743.6\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:24;animation-duration:2.00s;animation-delay:-0.15s\"/><circle cx=\"614.9\" cy=\"740.7\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:25;animation-duration:2.78s;animation-delay:-3.95s\"/><circle cx=\"627.6\" cy=\"737.8\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:26;animation-duration:2.43s;animation-delay:-1.29s\"/><circle cx=\"640.4\" cy=\"735\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:27;animation-duration:1.98s;animation-delay:-3.32s\"/><circle cx=\"653.1\" cy=\"732.1\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:28;animation-duration:1.82s;animation-delay:-2.58s\"/><circle cx=\"665.9\" cy=\"729.2\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:29;animation-duration:3.41s;animation-delay:-1.57s\"/><circle cx=\"678.6\" cy=\"726.4\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:30;animation-duration:3.18s;animation-delay:-2.42s\"/><circle cx=\"691.3\" cy=\"723.5\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:31;animation-duration:3.32s;animation-delay:-1.35s\"/><circle cx=\"704.1\" cy=\"720.6\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:32;animation-duration:2.92s;animation-delay:-1.45s\"/><circle cx=\"716.8\" cy=\"717.7\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:33;animation-duration:1.67s;animation-delay:-0.35s\"/><circle cx=\"729.6\" cy=\"714.9\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:34;animation-duration:3.16s;animation-delay:-2.78s\"/><circle cx=\"742.3\" cy=\"712\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:35;animation-duration:2.54s;animation-delay:-3.34s\"/><circle cx=\"755\" cy=\"709.1\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:36;animation-duration:2.22s;animation-delay:-0.07s\"/><circle cx=\"767.8\" cy=\"706.3\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:37;animation-duration:1.81s;animation-delay:-2.73s\"/><circle cx=\"780.5\" cy=\"703.4\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:38;animation-duration:2.81s;animation-delay:-0.61s\"/><circle cx=\"793.3\" cy=\"700.5\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:39;animation-duration:2.53s;animation-delay:-2.86s\"/><circle cx=\"806\" cy=\"697.7\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:40;animation-duration:1.49s;animation-delay:-3.53s\"/><circle cx=\"818.7\" cy=\"694.8\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:41;animation-duration:2.20s;animation-delay:-3.34s\"/><circle cx=\"831.5\" cy=\"691.9\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:42;animation-duration:3.53s;animation-delay:-1.92s\"/><circle cx=\"844.2\" cy=\"689\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:43;animation-duration:3.45s;animation-delay:-2.74s\"/><circle cx=\"857\" cy=\"686.2\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:44;animation-duration:3.57s;animation-delay:-1.75s\"/><circle cx=\"869.7\" cy=\"683.3\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:45;animation-duration:2.20s;animation-delay:-0.18s\"/><circle cx=\"882.4\" cy=\"680.4\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:46;animation-duration:1.56s;animation-delay:-3.22s\"/><circle cx=\"895.2\" cy=\"677.6\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:47;animation-duration:2.71s;animation-delay:-1.83s\"/><circle cx=\"907.9\" cy=\"674.7\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:48;animation-duration:2.45s;animation-delay:-1.42s\"/><circle cx=\"920.7\" cy=\"671.8\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:49;animation-duration:1.83s;animation-delay:-2.22s\"/><circle cx=\"933.4\" cy=\"668.9\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:50;animation-duration:2.19s;animation-delay:-3.05s\"/><circle cx=\"946.1\" cy=\"666.1\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:51;animation-duration:2.73s;animation-delay:-0.41s\"/><circle cx=\"958.9\" cy=\"663.2\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:52;animation-duration:2.58s;animation-delay:-0.59s\"/><circle cx=\"971.6\" cy=\"660.3\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:53;animation-duration:2.40s;animation-delay:-3.04s\"/></g><g class=\"ef-xmas-bulbs\"><circle cx=\"296.4\" cy=\"812.5\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:0;animation-duration:1.40s;animation-delay:-0.10s\"/><circle cx=\"309.1\" cy=\"809.6\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:1;animation-duration:2.23s;animation-delay:-2.20s\"/><circle cx=\"321.9\" cy=\"806.7\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:2;animation-duration:1.96s;animation-delay:-0.14s\"/><circle cx=\"334.6\" cy=\"803.9\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:3;animation-duration:1.58s;animation-delay:-2.46s\"/><circle cx=\"347.3\" cy=\"801\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:4;animation-duration:2.77s;animation-delay:-1.99s\"/><circle cx=\"360.1\" cy=\"798.1\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:5;animation-duration:3.21s;animation-delay:-3.79s\"/><circle cx=\"372.8\" cy=\"795.2\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:6;animation-duration:1.65s;animation-delay:-3.18s\"/><circle cx=\"385.6\" cy=\"792.4\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:7;animation-duration:1.91s;animation-delay:-0.73s\"/><circle cx=\"398.3\" cy=\"789.5\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:8;animation-duration:2.36s;animation-delay:-0.71s\"/><circle cx=\"411\" cy=\"786.6\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:9;animation-duration:3.20s;animation-delay:-2.15s\"/><circle cx=\"423.8\" cy=\"783.8\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:10;animation-duration:2.72s;animation-delay:-3.18s\"/><circle cx=\"436.5\" cy=\"780.9\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:11;animation-duration:2.60s;animation-delay:-1.60s\"/><circle cx=\"449.3\" cy=\"778\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:12;animation-duration:2.42s;animation-delay:-0.48s\"/><circle cx=\"462\" cy=\"775.2\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:13;animation-duration:1.65s;animation-delay:-0.16s\"/><circle cx=\"474.7\" cy=\"772.3\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:14;animation-duration:2.65s;animation-delay:-0.51s\"/><circle cx=\"487.5\" cy=\"769.4\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:15;animation-duration:3.46s;animation-delay:-2.12s\"/><circle cx=\"500.2\" cy=\"766.5\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:16;animation-duration:1.48s;animation-delay:-0.37s\"/><circle cx=\"513\" cy=\"763.7\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:17;animation-duration:3.45s;animation-delay:-2.20s\"/><circle cx=\"525.7\" cy=\"760.8\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:18;animation-duration:2.61s;animation-delay:-1.59s\"/><circle cx=\"538.4\" cy=\"757.9\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:19;animation-duration:3.15s;animation-delay:-1.61s\"/><circle cx=\"551.2\" cy=\"755.1\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:20;animation-duration:2.90s;animation-delay:-2.39s\"/><circle cx=\"563.9\" cy=\"752.2\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:21;animation-duration:2.77s;animation-delay:-1.31s\"/><circle cx=\"576.7\" cy=\"749.3\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:22;animation-duration:3.57s;animation-delay:-2.69s\"/><circle cx=\"589.4\" cy=\"746.4\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:23;animation-duration:2.56s;animation-delay:-1.39s\"/><circle cx=\"602.1\" cy=\"743.6\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:24;animation-duration:2.00s;animation-delay:-0.15s\"/><circle cx=\"614.9\" cy=\"740.7\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:25;animation-duration:2.78s;animation-delay:-3.95s\"/><circle cx=\"627.6\" cy=\"737.8\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:26;animation-duration:2.43s;animation-delay:-1.29s\"/><circle cx=\"640.4\" cy=\"735\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:27;animation-duration:1.98s;animation-delay:-3.32s\"/><circle cx=\"653.1\" cy=\"732.1\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:28;animation-duration:1.82s;animation-delay:-2.58s\"/><circle cx=\"665.9\" cy=\"729.2\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:29;animation-duration:3.41s;animation-delay:-1.57s\"/><circle cx=\"678.6\" cy=\"726.4\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:30;animation-duration:3.18s;animation-delay:-2.42s\"/><circle cx=\"691.3\" cy=\"723.5\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:31;animation-duration:3.32s;animation-delay:-1.35s\"/><circle cx=\"704.1\" cy=\"720.6\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:32;animation-duration:2.92s;animation-delay:-1.45s\"/><circle cx=\"716.8\" cy=\"717.7\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:33;animation-duration:1.67s;animation-delay:-0.35s\"/><circle cx=\"729.6\" cy=\"714.9\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:34;animation-duration:3.16s;animation-delay:-2.78s\"/><circle cx=\"742.3\" cy=\"712\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:35;animation-duration:2.54s;animation-delay:-3.34s\"/><circle cx=\"755\" cy=\"709.1\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:36;animation-duration:2.22s;animation-delay:-0.07s\"/><circle cx=\"767.8\" cy=\"706.3\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:37;animation-duration:1.81s;animation-delay:-2.73s\"/><circle cx=\"780.5\" cy=\"703.4\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:38;animation-duration:2.81s;animation-delay:-0.61s\"/><circle cx=\"793.3\" cy=\"700.5\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:39;animation-duration:2.53s;animation-delay:-2.86s\"/><circle cx=\"806\" cy=\"697.7\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:40;animation-duration:1.49s;animation-delay:-3.53s\"/><circle cx=\"818.7\" cy=\"694.8\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:41;animation-duration:2.20s;animation-delay:-3.34s\"/><circle cx=\"831.5\" cy=\"691.9\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:42;animation-duration:3.53s;animation-delay:-1.92s\"/><circle cx=\"844.2\" cy=\"689\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:43;animation-duration:3.45s;animation-delay:-2.74s\"/><circle cx=\"857\" cy=\"686.2\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:44;animation-duration:3.57s;animation-delay:-1.75s\"/><circle cx=\"869.7\" cy=\"683.3\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:45;animation-duration:2.20s;animation-delay:-0.18s\"/><circle cx=\"882.4\" cy=\"680.4\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:46;animation-duration:1.56s;animation-delay:-3.22s\"/><circle cx=\"895.2\" cy=\"677.6\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:47;animation-duration:2.71s;animation-delay:-1.83s\"/><circle cx=\"907.9\" cy=\"674.7\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:48;animation-duration:2.45s;animation-delay:-1.42s\"/><circle cx=\"920.7\" cy=\"671.8\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:49;animation-duration:1.83s;animation-delay:-2.22s\"/><circle cx=\"933.4\" cy=\"668.9\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:50;animation-duration:2.19s;animation-delay:-3.05s\"/><circle cx=\"946.1\" cy=\"666.1\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:51;animation-duration:2.73s;animation-delay:-0.41s\"/><circle cx=\"958.9\" cy=\"663.2\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:52;animation-duration:2.58s;animation-delay:-0.59s\"/><circle cx=\"971.6\" cy=\"660.3\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:53;animation-duration:2.40s;animation-delay:-3.04s\"/></g><path d=\"M62.5 515Q66.4 522.5 70.3 525.5Q74.1 533 78 536Q81.9 543.5 85.8 546.5Q89.6 554 93.5 557Q97.4 564.5 101.3 567.5Q105.1 575 109 578Q112.9 585.5 116.8 588.5Q120.6 596 124.5 599Q128.4 606.5 132.3 609.5Q136.1 617 140 620Q143.9 627.5 147.8 630.5Q151.6 638 155.5 641Q159.4 648.5 163.3 651.5Q167.1 659 171 662Q174.9 669.5 178.8 672.5Q182.6 680 186.5 683Q190.4 690.5 194.3 693.5Q198.1 701 202 704Q205.9 711.5 209.8 714.5Q213.6 722 217.5 725Q221.4 732.5 225.3 735.5Q229.1 743 233 746Q236.9 753.5 240.8 756.5Q244.6 764 248.5 767Q252.4 774.5 256.3 777.5Q260.1 785 264 788Q267.9 795.5 271.8 798.5Q275.6 806 279.5 809\" class=\"ef-xmas-wire\"/><g class=\"ef-xmas-glow\"><circle cx=\"66.4\" cy=\"523\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:0;animation-duration:2.04s;animation-delay:-1.86s\"/><circle cx=\"74.1\" cy=\"533.5\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:1;animation-duration:3.54s;animation-delay:-0.84s\"/><circle cx=\"81.9\" cy=\"544\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:2;animation-duration:3.06s;animation-delay:-1.95s\"/><circle cx=\"89.6\" cy=\"554.5\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:3;animation-duration:2.22s;animation-delay:-1.47s\"/><circle cx=\"97.4\" cy=\"565\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:4;animation-duration:2.88s;animation-delay:-3.57s\"/><circle cx=\"105.1\" cy=\"575.5\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:5;animation-duration:2.36s;animation-delay:-4.00s\"/><circle cx=\"112.9\" cy=\"586\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:6;animation-duration:1.60s;animation-delay:-1.26s\"/><circle cx=\"120.6\" cy=\"596.5\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:7;animation-duration:1.55s;animation-delay:-2.11s\"/><circle cx=\"128.4\" cy=\"607\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:8;animation-duration:2.76s;animation-delay:-1.30s\"/><circle cx=\"136.1\" cy=\"617.5\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:9;animation-duration:2.66s;animation-delay:-2.07s\"/><circle cx=\"143.9\" cy=\"628\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:10;animation-duration:1.75s;animation-delay:-1.21s\"/><circle cx=\"151.6\" cy=\"638.5\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:11;animation-duration:2.28s;animation-delay:-3.99s\"/><circle cx=\"159.4\" cy=\"649\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:12;animation-duration:2.41s;animation-delay:-2.68s\"/><circle cx=\"167.1\" cy=\"659.5\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:13;animation-duration:3.32s;animation-delay:-3.67s\"/><circle cx=\"174.9\" cy=\"670\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:14;animation-duration:2.49s;animation-delay:-1.57s\"/><circle cx=\"182.6\" cy=\"680.5\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:15;animation-duration:2.51s;animation-delay:-1.79s\"/><circle cx=\"190.4\" cy=\"691\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:16;animation-duration:2.66s;animation-delay:-3.90s\"/><circle cx=\"198.1\" cy=\"701.5\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:17;animation-duration:3.14s;animation-delay:-1.63s\"/><circle cx=\"205.9\" cy=\"712\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:18;animation-duration:2.76s;animation-delay:-1.61s\"/><circle cx=\"213.6\" cy=\"722.5\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:19;animation-duration:1.98s;animation-delay:-3.97s\"/><circle cx=\"221.4\" cy=\"733\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:20;animation-duration:3.16s;animation-delay:-0.94s\"/><circle cx=\"229.1\" cy=\"743.5\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:21;animation-duration:2.88s;animation-delay:-0.42s\"/><circle cx=\"236.9\" cy=\"754\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:22;animation-duration:3.38s;animation-delay:-2.38s\"/><circle cx=\"244.6\" cy=\"764.5\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:23;animation-duration:2.15s;animation-delay:-1.89s\"/><circle cx=\"252.4\" cy=\"775\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:24;animation-duration:3.41s;animation-delay:-3.92s\"/><circle cx=\"260.1\" cy=\"785.5\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:25;animation-duration:2.05s;animation-delay:-1.88s\"/><circle cx=\"267.9\" cy=\"796\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:26;animation-duration:2.94s;animation-delay:-3.83s\"/><circle cx=\"275.6\" cy=\"806.5\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:27;animation-duration:3.50s;animation-delay:-2.70s\"/></g><g class=\"ef-xmas-bulbs\"><circle cx=\"66.4\" cy=\"523\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:0;animation-duration:2.04s;animation-delay:-1.86s\"/><circle cx=\"74.1\" cy=\"533.5\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:1;animation-duration:3.54s;animation-delay:-0.84s\"/><circle cx=\"81.9\" cy=\"544\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:2;animation-duration:3.06s;animation-delay:-1.95s\"/><circle cx=\"89.6\" cy=\"554.5\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:3;animation-duration:2.22s;animation-delay:-1.47s\"/><circle cx=\"97.4\" cy=\"565\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:4;animation-duration:2.88s;animation-delay:-3.57s\"/><circle cx=\"105.1\" cy=\"575.5\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:5;animation-duration:2.36s;animation-delay:-4.00s\"/><circle cx=\"112.9\" cy=\"586\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:6;animation-duration:1.60s;animation-delay:-1.26s\"/><circle cx=\"120.6\" cy=\"596.5\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:7;animation-duration:1.55s;animation-delay:-2.11s\"/><circle cx=\"128.4\" cy=\"607\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:8;animation-duration:2.76s;animation-delay:-1.30s\"/><circle cx=\"136.1\" cy=\"617.5\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:9;animation-duration:2.66s;animation-delay:-2.07s\"/><circle cx=\"143.9\" cy=\"628\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:10;animation-duration:1.75s;animation-delay:-1.21s\"/><circle cx=\"151.6\" cy=\"638.5\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:11;animation-duration:2.28s;animation-delay:-3.99s\"/><circle cx=\"159.4\" cy=\"649\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:12;animation-duration:2.41s;animation-delay:-2.68s\"/><circle cx=\"167.1\" cy=\"659.5\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:13;animation-duration:3.32s;animation-delay:-3.67s\"/><circle cx=\"174.9\" cy=\"670\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:14;animation-duration:2.49s;animation-delay:-1.57s\"/><circle cx=\"182.6\" cy=\"680.5\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:15;animation-duration:2.51s;animation-delay:-1.79s\"/><circle cx=\"190.4\" cy=\"691\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:16;animation-duration:2.66s;animation-delay:-3.90s\"/><circle cx=\"198.1\" cy=\"701.5\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:17;animation-duration:3.14s;animation-delay:-1.63s\"/><circle cx=\"205.9\" cy=\"712\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:18;animation-duration:2.76s;animation-delay:-1.61s\"/><circle cx=\"213.6\" cy=\"722.5\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:19;animation-duration:1.98s;animation-delay:-3.97s\"/><circle cx=\"221.4\" cy=\"733\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:20;animation-duration:3.16s;animation-delay:-0.94s\"/><circle cx=\"229.1\" cy=\"743.5\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:21;animation-duration:2.88s;animation-delay:-0.42s\"/><circle cx=\"236.9\" cy=\"754\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:22;animation-duration:3.38s;animation-delay:-2.38s\"/><circle cx=\"244.6\" cy=\"764.5\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:23;animation-duration:2.15s;animation-delay:-1.89s\"/><circle cx=\"252.4\" cy=\"775\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:24;animation-duration:3.41s;animation-delay:-3.92s\"/><circle cx=\"260.1\" cy=\"785.5\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:25;animation-duration:2.05s;animation-delay:-1.88s\"/><circle cx=\"267.9\" cy=\"796\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:26;animation-duration:2.94s;animation-delay:-3.83s\"/><circle cx=\"275.6\" cy=\"806.5\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:27;animation-duration:3.50s;animation-delay:-2.70s\"/></g><path d=\"M-9 577.2Q-4.2 575.6 0.6 569.7Q5.4 568.1 10.3 562.2Q15.1 560.6 19.9 554.6Q24.7 553.1 29.5 547.1Q34.3 545.5 39.1 539.6Q43.9 538 48.8 532.1Q53.6 530.5 58.4 524.5Q63.2 523 68 517\" class=\"ef-xmas-wire\"/><g class=\"ef-xmas-glow\"><circle cx=\"-4.2\" cy=\"576.1\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:0;animation-duration:2.84s;animation-delay:-2.95s\"/><circle cx=\"5.4\" cy=\"568.6\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:1;animation-duration:3.18s;animation-delay:-1.07s\"/><circle cx=\"15.1\" cy=\"561.1\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:2;animation-duration:3.14s;animation-delay:-1.75s\"/><circle cx=\"24.7\" cy=\"553.6\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:3;animation-duration:1.44s;animation-delay:-1.48s\"/><circle cx=\"34.3\" cy=\"546\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:4;animation-duration:1.66s;animation-delay:-2.92s\"/><circle cx=\"43.9\" cy=\"538.5\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:5;animation-duration:2.80s;animation-delay:-1.61s\"/><circle cx=\"53.6\" cy=\"531\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:6;animation-duration:3.20s;animation-delay:-0.43s\"/><circle cx=\"63.2\" cy=\"523.5\" r=\"7.5\" class=\"ef-twinkle\" style=\"--i:7;animation-duration:1.43s;animation-delay:-1.89s\"/></g><g class=\"ef-xmas-bulbs\"><circle cx=\"-4.2\" cy=\"576.1\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:0;animation-duration:2.84s;animation-delay:-2.95s\"/><circle cx=\"5.4\" cy=\"568.6\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:1;animation-duration:3.18s;animation-delay:-1.07s\"/><circle cx=\"15.1\" cy=\"561.1\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:2;animation-duration:3.14s;animation-delay:-1.75s\"/><circle cx=\"24.7\" cy=\"553.6\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:3;animation-duration:1.44s;animation-delay:-1.48s\"/><circle cx=\"34.3\" cy=\"546\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:4;animation-duration:1.66s;animation-delay:-2.92s\"/><circle cx=\"43.9\" cy=\"538.5\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:5;animation-duration:2.80s;animation-delay:-1.61s\"/><circle cx=\"53.6\" cy=\"531\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:6;animation-duration:3.20s;animation-delay:-0.43s\"/><circle cx=\"63.2\" cy=\"523.5\" r=\"1.7\" class=\"ef-twinkle\" style=\"--i:7;animation-duration:1.43s;animation-delay:-1.89s\"/></g></g>\n<g id=\"ef-solar-drop\" clip-path=\"url(#ef-solar-exit)\">\n<g fill=\"none\" stroke-width=\"13\">\n<path class=\"ef-drop-pipe\" d=\"M561.3 689L563.9 694.4C572.6 712.4 580 728 580 750V873.4\" stroke=\"#4c4c4c\"/>\n<g id=\"ef-f-solar\" class=\"ef-flow\" data-route=\"ef-route-solar\" data-junction-end=\"\" data-flow=\"out\" style=\"--ef-source-color:var(--ef-solar-color,#d6a62c)\">\n  <g>\n    \n    \n    \n    \n    \n    \n    \n    \n    \n    <use class=\"ef-pulse ef-p10\" href=\"#ef-route-solar-eave\"/>\n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    <use class=\"ef-pulse ef-p25\" href=\"#ef-route-solar-eave\"/>\n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    <use class=\"ef-pulse ef-p40\" href=\"#ef-route-solar-eave\"/>\n    \n    \n    \n    \n    \n    \n    \n    \n    \n    \n    <use class=\"ef-pulse ef-p51\" href=\"#ef-route-solar-eave\"/>\n  </g>\n  <g clip-path=\"url(#ef-solar-seam)\">\n    <g class=\"ef-solar-front\" data-junction-shift=\"-63.01\" transform=\"matrix(0 1 1 -0.21469 580 750)\">\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p10\" href=\"#ef-route-solar-front\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p25\" href=\"#ef-route-solar-front\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p40\" href=\"#ef-route-solar-front\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p51\" href=\"#ef-route-solar-front\"/>\n    </g>\n    <g class=\"ef-solar-side\" data-junction-shift=\"-62.59\" transform=\"matrix(0 1 1 0.35106 580 750)\">\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p10\" href=\"#ef-route-solar-side\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p25\" href=\"#ef-route-solar-side\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p40\" href=\"#ef-route-solar-side\"/>\n      \n      \n      \n      \n      \n      \n      \n      \n      \n      \n      <use class=\"ef-pulse ef-p51\" href=\"#ef-route-solar-side\"/>\n    </g>\n  </g>\n</g>\n<path d=\"M561.3 689L563.9 694.4C572.6 712.4 580 728 580 750V873.4\" transform=\"translate(-4.4 .9)\" stroke=\"#000\" stroke-opacity=\".3\" stroke-width=\"4.2\"/>\n</g>\n</g>\n<g class=\"ef-bake\">\n<use id=\"ef-front-pv\" href=\"#ef-pv-array\"/>\n<g clip-path=\"url(#ef-pv-glass)\"><use href=\"#ef-sun-shine\"/><use href=\"#ef-moon-shine\"/></g>\n<use class=\"ef-frost\" href=\"#ef-pv-frost\"/><use class=\"ef-snowcap\" href=\"#ef-pv-snowfall\"/>\n</g>\n<path d=\"M562.5 827.3 569 829.5 569 905.5 562.5 903.3Z\" fill=\"url(#ef-meter-side)\"/>\n<path d=\"M562.5 827.3 590.5 821.3 597 823.5 569 829.5Z\" fill=\"#6d6d6f\"/>\n<g class=\"ef-snowcap\"><path d=\"M562.5 827.3L562.5 827.3 563.5 825.5 564.5 824.1 565.5 823.8 566.4 823.6 567.4 823.4 568.4 823.2 569.4 823.1 570.4 822.9 571.4 822.7 572.4 822.7 573.3 822.8 574.3 822.9 575.3 822.9 576.3 822.7 577.3 822.6 578.3 822.4 579.3 822.2 580.2 822 581.2 821.8 582.2 821.5 583.2 821.2 584.2 821 585.2 820.8 586.2 820.5 587.1 820.3 588.1 820 589.1 819.8 590.1 819.4 591.1 818.9 592.1 818.5 593.1 818.3 594 818.2 595 818.1 596 819.2 597 820.5L597 820.5Z\"/></g>\n<path d=\"M569 829.5 597 823.5 597 899.5 569 905.5Z\" fill=\"url(#ef-meter-face)\"/>\n<path d=\"M569.6 830.6 596.4 824.8M569.6 830.6V904.6\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".16\" stroke-width=\".9\"/>\n<path d=\"M569.4 849.2 596.6 843.4\" fill=\"none\" stroke=\"#2c2c2e\" stroke-width=\"1\"/>\n<path d=\"M569.4 850.2 596.6 844.4\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".09\" stroke-width=\".8\"/>\n<g transform=\"translate(583 888.7) matrix(1 -.2143 0 1 0 0)\">\n  <circle r=\"7.6\" fill=\"#2d2d2f\"/>\n  <circle r=\"6.6\" fill=\"url(#ef-meter-bezel)\"/>\n  <circle r=\"5\" fill=\"url(#ef-meter-glass)\"/>\n  <ellipse cx=\"-1.6\" cy=\"-1.9\" rx=\"2.4\" ry=\"1.3\" fill=\"#fff\" opacity=\".55\" transform=\"rotate(-30 -1.6 -1.9)\"/>\n</g>\n<g class=\"ef-light-only\">\n  <ellipse id=\"ef-b1-glow\" cx=\"338\" cy=\"985\" rx=\"30\" ry=\"96\" fill=\"url(#ef-strip-spill)\"/>\n  <ellipse id=\"ef-b2-glow\" cx=\"449\" cy=\"984\" rx=\"22\" ry=\"74\" fill=\"url(#ef-strip-spill-b2)\"/>\n</g>\n<g class=\"ef-light-only\" filter=\"url(#ef-ao-blur)\">\n  <path id=\"ef-b1-ao\" d=\"M342 1063.5 424 1047.5\" fill=\"none\" stroke=\"#222531\" stroke-opacity=\".50\" stroke-width=\"5.5\"/>\n  <path id=\"ef-b2-ao\" d=\"M454 1038.5 530 1023\" fill=\"none\" stroke=\"#222531\" stroke-opacity=\".46\" stroke-width=\"5\"/>\n</g>\n<g class=\"ef-light-only\" filter=\"url(#ef-rim-shadow)\">\n  <path class=\"ef-b1-contact\" d=\"M332 899 399 882 416 1049 333 1062Z\" transform=\"translate(-3.5 2)\" fill=\"#343647\" opacity=\".12\" filter=\"url(#ef-wall-shadow)\"/>\n  <path class=\"ef-b2-contact\" d=\"M446 891 515 877 524 1023 446 1038Z\" transform=\"translate(-3 2)\" fill=\"#282a38\" opacity=\".12\" filter=\"url(#ef-wall-shadow)\"/>\n  <path id=\"ef-b1-wall-shadow\" d=\"M335 895 420 879 423 1049 336 1063Z\" fill=\"#23252f\" opacity=\".30\" transform=\"translate(-3.8 2)\"/>\n  <path id=\"ef-b2-wall-shadow\" d=\"M446 889 527 874 530 1024 446 1039Z\" fill=\"#20222a\" opacity=\".32\" transform=\"translate(-3 2)\"/>\n</g>\n<g class=\"ef-light-only\" fill=\"none\" stroke=\"#10121c\" filter=\"url(#ef-contact-shadow)\" transform=\"translate(-1 1.6)\">\n  <path class=\"ef-b1-contact\" d=\"M343 1061.5 351 1064.5 423.5 1048.5\" stroke-width=\"3.6\" opacity=\".82\"/>\n  <path class=\"ef-b2-contact\" d=\"M453 1036.5 461 1039.5 529.5 1024.5\" stroke-width=\"3.4\" opacity=\".82\"/>\n</g>\n<g class=\"ef-light-only\" fill=\"none\" stroke=\"#0b0d14\" filter=\"url(#ef-contact-shadow)\">\n  <path class=\"ef-b1-contact\" d=\"M338 1059.5 350.5 1064.5 423.5 1048.8\" stroke-width=\"2.4\" opacity=\".92\"/>\n  <path class=\"ef-b2-contact\" d=\"M448.5 1034.5 461 1039.5 529.5 1024.8\" stroke-width=\"2.4\" opacity=\".90\"/>\n</g>\n<g id=\"ef-b1-battery\">\n<path d=\"M335 897Q335 894 337.9 893.4L406.1 879.1Q409 878.5 411.7 879.8L417.8 882.7Q420.5 884 420.5 887L420.5 1045Q420.5 1048 417.6 1048.7L352.9 1063.3Q350 1064 347.2 1063L338.8 1060Q336 1059 336 1056Z\" fill=\"url(#ef-b1-body)\"/>\n<polygon id=\"ef-b1-level\" data-full=\"338,1055.7 346.5,1058.8 346.5,902.1 338,899.1\" points=\"338,1055.7 346.5,1058.8 346.5,958.5 338.0,955.5\" fill=\"url(#ef-b1-strip)\"/>\n<path d=\"M352 898.4 420 884.1Q423 883.5 423 886.5L423.5 1044.5Q423.5 1047.5 420.6 1048.2L353 1063.3Q350 1064 350 1061L349 902Q349 899 352 898.4Z\" fill=\"url(#ef-b1-face)\"/>\n<path d=\"M356.5 898 420 884.1Q423 883.5 423 886.5L423.4 1040Z\" fill=\"#fff\" opacity=\".28\"/>\n<g class=\"ef-snowcap\"><path d=\"M336 894L336 894 338.1 891.8 340.2 890.2 342.3 889.9 344.3 889.6 346.4 889.2 348.5 888.7 350.6 888.2 352.7 887.7 354.8 887.3 356.9 887 358.9 886.7 361 886.5 363.1 886.1 365.2 885.6 367.3 884.9 369.4 884.1 371.5 883.4 373.5 882.9 375.6 882.7 377.7 882.5 379.8 882.2 381.9 881.9 384 881.5 386.1 881.2 388.1 880.9 390.2 880.5 392.3 880.1 394.4 879.4 396.5 878.7 398.6 878 400.7 877.5 402.7 877.2 404.8 876.8 406.9 877.5 409 878.5L409 878.5Z\"/><path d=\"M349 899.5L349 899.5 351.1 897.6 353.2 895.9 355.3 895.3 357.5 894.7 359.6 894.2 361.7 893.6 363.8 892.8 365.9 892.2 368 891.7 370.1 891.4 372.3 891.3 374.4 891.2 376.5 891 378.6 890.6 380.7 890.2 382.8 890 384.9 889.6 387.1 889.2 389.2 888.4 391.3 887.5 393.4 886.7 395.5 886.1 397.6 885.6 399.7 885.2 401.9 884.8 404 884.3 406.1 883.9 408.2 883.5 410.3 883.1 412.4 882.8 414.5 882.3 416.7 882.1 418.8 882 420.9 883 423 884L423 884Z\"/></g>\n</g>\n<g id=\"ef-b2-battery\">\n<path d=\"M447 890.9Q447 887.9 449.9 887.3L512.1 873.9Q515 873.3 517.7 874.6L523.8 877.5Q526.5 878.8 526.5 881.8L526.5 1021Q526.5 1024 523.6 1024.7L463.9 1038.3Q461 1039 458.2 1038L449.8 1035Q447 1034 447 1031Z\" fill=\"url(#ef-b2-body)\"/>\n<polygon id=\"ef-b2-level\" data-full=\"450,1031.1 458,1033.9 458,895.8 450,893\" points=\"450,1031.1 458,1033.9 458.0,967.6 450.0,964.8\" fill=\"url(#ef-b2-strip)\"/>\n<path d=\"M461 895.9Q461 892.9 463.9 892.3L526.1 878.9Q529 878.3 529 881.3L529 1020.8Q529 1023.8 526.1 1024.4L463.9 1038.3Q461 1039 461 1036Z\" fill=\"url(#ef-b2-face)\"/>\n<path d=\"M469 891.2L529 879.4L529 1015.8Z\" fill=\"#fff\" opacity=\".065\"/>\n<g class=\"ef-snowcap\"><path d=\"M447 888L447 888 448.9 886.3 450.9 885 452.8 884.6 454.8 884.2 456.7 883.7 458.7 883.3 460.6 882.8 462.5 882.4 464.5 881.9 466.4 881.3 468.4 880.5 470.3 879.8 472.3 879.2 474.2 878.8 476.1 878.5 478.1 878.2 480 877.9 482 877.5 483.9 877.1 485.9 876.8 487.8 876.4 489.7 876 491.7 875.6 493.6 875.3 495.6 875 497.5 874.6 499.5 874.2 501.4 873.7 503.3 873.2 505.3 872.8 507.2 872.3 509.2 871.9 511.1 871.6 513.1 872.3 515 873.3L515 873.3Z\"/><path d=\"M461 894.5L461 894.5 462.9 892.2 464.9 890.8 466.8 890.9 468.8 890.8 470.7 890.3 472.7 889.5 474.6 888.6 476.5 887.7 478.5 887.2 480.4 886.8 482.4 886.4 484.3 886 486.3 885.6 488.2 885.3 490.1 885.3 492.1 885.4 494 885.4 496 885 497.9 884.2 499.9 883.2 501.8 882.4 503.7 881.8 505.7 881.5 507.6 881.3 509.6 881.1 511.5 880.8 513.5 880.3 515.4 879.8 517.3 879.3 519.3 878.9 521.2 878.4 523.2 878.3 525.1 878.3 527.1 879.2 529 880L529 880Z\"/></g>\n</g>\n<clipPath id=\"ef-b1-line-span\"><rect x=\"423.5\" y=\"780\" width=\"139\" height=\"160\"/></clipPath>\n<g clip-path=\"url(#ef-b1-line-span)\">\n  <g id=\"ef-l-b1\" class=\"ef-line\">\n    <use href=\"#ef-rail-b1\" class=\"ef-lane\"/>\n    <use href=\"#ef-rail-b1\" class=\"ef-pipe-shade\"/>\n    <g id=\"ef-f-b1\" transform=\"matrix(1 -.215 0 1 0 0)\" class=\"ef-flow\" data-route=\"ef-route-b1\" data-junction-end=\"\" data-flow=\"out\" style=\"--ef-source-color:var(--ef-b1-color,#4dbd80)\">\n      <g class=\"ef-front\" transform=\"translate(0 1.1)\">\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p10\" href=\"#ef-route-b1\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p25\" href=\"#ef-route-b1\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p40\" href=\"#ef-route-b1\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p51\" href=\"#ef-route-b1\"/>\n      </g>\n      <g class=\"ef-top\" transform=\"translate(0 976.13) matrix(1 0 1.76 1 0 0) translate(0 -981.53)\">\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p10\" href=\"#ef-route-b1\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p25\" href=\"#ef-route-b1\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p40\" href=\"#ef-route-b1\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p51\" href=\"#ef-route-b1\"/>\n      </g>\n    </g>\n    <g id=\"ef-f-b1-2\" transform=\"matrix(1 -.215 0 1 0 0)\" class=\"ef-flow\" data-route=\"ef-route-b1\" data-junction-end=\"\" data-flow=\"out\" style=\"--ef-source-color:var(--ef-b1-color,#4dbd80)\">\n      <g class=\"ef-front\" transform=\"translate(0 1.1)\">\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p10\" href=\"#ef-route-b1\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p25\" href=\"#ef-route-b1\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p40\" href=\"#ef-route-b1\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p51\" href=\"#ef-route-b1\"/>\n      </g>\n      <g class=\"ef-top\" transform=\"translate(0 976.13) matrix(1 0 1.76 1 0 0) translate(0 -981.53)\">\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p10\" href=\"#ef-route-b1\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p25\" href=\"#ef-route-b1\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p40\" href=\"#ef-route-b1\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p51\" href=\"#ef-route-b1\"/>\n      </g>\n    </g>\n    <g id=\"ef-f-b1-3\" transform=\"matrix(1 -.215 0 1 0 0)\" class=\"ef-flow\" data-route=\"ef-route-b1\" data-junction-end=\"\" data-flow=\"out\" style=\"--ef-source-color:var(--ef-b1-color,#4dbd80)\">\n      <g class=\"ef-front\" transform=\"translate(0 1.1)\">\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p10\" href=\"#ef-route-b1\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p25\" href=\"#ef-route-b1\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p40\" href=\"#ef-route-b1\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p51\" href=\"#ef-route-b1\"/>\n      </g>\n      <g class=\"ef-top\" transform=\"translate(0 976.13) matrix(1 0 1.76 1 0 0) translate(0 -981.53)\">\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p10\" href=\"#ef-route-b1\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p25\" href=\"#ef-route-b1\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p40\" href=\"#ef-route-b1\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p51\" href=\"#ef-route-b1\"/>\n      </g>\n    </g>\n    <g id=\"ef-f-b1-4\" transform=\"matrix(1 -.215 0 1 0 0)\" class=\"ef-flow\" data-route=\"ef-route-b1\" data-junction-end=\"\" data-flow=\"out\" style=\"--ef-source-color:var(--ef-b1-color,#4dbd80)\">\n      <g class=\"ef-front\" transform=\"translate(0 1.1)\">\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p10\" href=\"#ef-route-b1\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p25\" href=\"#ef-route-b1\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p40\" href=\"#ef-route-b1\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p51\" href=\"#ef-route-b1\"/>\n      </g>\n      <g class=\"ef-top\" transform=\"translate(0 976.13) matrix(1 0 1.76 1 0 0) translate(0 -981.53)\">\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p10\" href=\"#ef-route-b1\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p25\" href=\"#ef-route-b1\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p40\" href=\"#ef-route-b1\"/>\n        \n        \n        \n        \n        \n        \n        \n        \n        \n        \n        <use class=\"ef-pulse ef-p51\" href=\"#ef-route-b1\"/>\n      </g>\n    </g>\n  </g>\n</g>\n<g id=\"ef-window-reflection\" class=\"ef-reflection\">\n<path d=\"M771 1190 836.5 1175.9175 836.5 1119.6175 771 1133.7ZM852.5 1172.4775 917.5 1158.5025 917.5 1102.2025 852.5 1116.1775ZM771 1118.7 836.5 1104.6175 836.5 1048.4175 771 1062.5ZM852.5 1101.1775 917.5 1087.2025 917.5 1031.0025 852.5 1044.9775Z\" fill=\"url(#ef-window-dark-a)\" filter=\"url(#ef-pane-mirror-a)\"/>\n<path d=\"M771 1190 836.5 1175.9175 836.5 1119.6175 771 1133.7ZM852.5 1172.4775 917.5 1158.5025 917.5 1102.2025 852.5 1116.1775ZM771 1118.7 836.5 1104.6175 836.5 1048.4175 771 1062.5ZM852.5 1101.1775 917.5 1087.2025 917.5 1031.0025 852.5 1044.9775Z\" fill=\"url(#ef-window-dark-b)\" filter=\"url(#ef-pane-mirror-b)\"/>\n<path d=\"M771 1190 836.5 1175.9175 836.5 1119.6175 771 1133.7ZM852.5 1172.4775 917.5 1158.5025 917.5 1102.2025 852.5 1116.1775ZM771 1118.7 836.5 1104.6175 836.5 1048.4175 771 1062.5ZM852.5 1101.1775 917.5 1087.2025 917.5 1031.0025 852.5 1044.9775Z\" fill=\"url(#ef-window-dark-c)\" filter=\"url(#ef-pane-mirror-c)\"/>\n</g>\n<clipPath id=\"ef-b1-floor\"><path d=\"M295 1048 336 1061 350 1066 424 1050 470 1040V1285H295Z\"/></clipPath>\n<linearGradient id=\"ef-b1-reflection-fade\" gradientUnits=\"userSpaceOnUse\" x1=\"386\" y1=\"1055.9\" x2=\"408\" y2=\"1158\"><stop offset=\"0\" stop-color=\"#fff\"/><stop offset=\".38\" stop-color=\"#fff\" stop-opacity=\".42\"/><stop offset=\"1\" stop-color=\"#fff\" stop-opacity=\"0\"/></linearGradient>\n<mask id=\"ef-b1-reflection-mask\" maskUnits=\"userSpaceOnUse\" x=\"300\" y=\"1020\" width=\"170\" height=\"260\"><rect x=\"300\" y=\"1020\" width=\"170\" height=\"260\" fill=\"url(#ef-b1-reflection-fade)\"/></mask>\n<g id=\"ef-b1-reflection\" class=\"ef-reflection\" mask=\"url(#ef-b1-reflection-mask)\"><g filter=\"url(#ef-reflection-blur)\">\n  <path d=\"M352 898.4 420 884.1Q423 883.5 423 886.5L423.5 1044.5Q423.5 1047.5 420.6 1048.2L353 1063.3Q350 1064 350 1061L349 902Q349 899 352 898.4Z\" style=\"fill:var(--ef-b1-mirror,#e2e2e2)\" transform=\"matrix(1 -0.4467 0 -1 0 2284.30)\"/>\n  <use href=\"#ef-b1-level\" transform=\"matrix(1 0.7143 0 -1 0 1878.00)\"/>\n</g>\n  <g class=\"ef-light-only\" opacity=\".52\" filter=\"url(#ef-led-bloom)\"><use href=\"#ef-b1-level\" transform=\"matrix(1 0.7143 0 -1 0 1878.00)\"/></g>\n  <g class=\"ef-light-only\" opacity=\".76\" filter=\"url(#ef-led-reflection)\"><use href=\"#ef-b1-level\" transform=\"matrix(1 0.7143 0 -1 0 1878.00)\"/></g>\n</g>\n<clipPath id=\"ef-b2-floor\"><path d=\"M410 1023 447 1036 461 1041 530 1026 580 1016V1260H410Z\"/></clipPath>\n<linearGradient id=\"ef-b2-reflection-fade\" gradientUnits=\"userSpaceOnUse\" x1=\"495\" y1=\"1031.3\" x2=\"518\" y2=\"1142\"><stop offset=\"0\" stop-color=\"#fff\"/><stop offset=\".42\" stop-color=\"#fff\" stop-opacity=\".46\"/><stop offset=\"1\" stop-color=\"#fff\" stop-opacity=\"0\"/></linearGradient>\n<mask id=\"ef-b2-reflection-mask\" maskUnits=\"userSpaceOnUse\" x=\"410\" y=\"1000\" width=\"160\" height=\"250\"><rect x=\"410\" y=\"1000\" width=\"160\" height=\"250\" fill=\"url(#ef-b2-reflection-fade)\"/></mask>\n<g id=\"ef-b2-reflection\" class=\"ef-reflection\" mask=\"url(#ef-b2-reflection-mask)\"><g filter=\"url(#ef-reflection-blur)\">\n  <path d=\"M461 895.9Q461 892.9 463.9 892.3L526.1 878.9Q529 878.3 529 881.3L529 1020.8Q529 1023.8 526.1 1024.4L463.9 1038.3Q461 1039 461 1036Z\" style=\"fill:var(--ef-b2-mirror,#6d7179)\" transform=\"matrix(1 -0.4469 0 -1 0 2283.94)\"/>\n  <use href=\"#ef-b2-level\" transform=\"matrix(1 0.7143 0 -1 0 1748.71)\"/>\n</g>\n  <g class=\"ef-light-only\" opacity=\".52\" filter=\"url(#ef-led-bloom)\"><use href=\"#ef-b2-level\" transform=\"matrix(1 0.7143 0 -1 0 1748.71)\"/></g>\n  <g class=\"ef-light-only\" opacity=\".76\" filter=\"url(#ef-led-reflection)\"><use href=\"#ef-b2-level\" transform=\"matrix(1 0.7143 0 -1 0 1748.71)\"/></g>\n</g>\n<g class=\"ef-light-only\">\n  <g clip-path=\"url(#ef-floor-plane)\">\n  <ellipse id=\"ef-window-spill\" cx=\"860\" cy=\"978\" rx=\"126\" ry=\"54\" transform=\"rotate(-14 860 978)\" fill=\"url(#ef-window-spill-g)\"/>\n  <ellipse id=\"ef-b1-spill\" cx=\"342\" cy=\"1076\" rx=\"22\" ry=\"30\" fill=\"url(#ef-strip-spill)\"/>\n  <ellipse id=\"ef-b2-spill\" cx=\"454\" cy=\"1050\" rx=\"20\" ry=\"28\" fill=\"url(#ef-strip-spill-b2)\"/>\n  </g>\n</g>\n<g id=\"ef-fog\"><ellipse cx=\"420\" cy=\"640\" rx=\"1000\" ry=\"260\" fill=\"url(#ef-c5)\" opacity=\".5\"/><ellipse cx=\"800\" cy=\"900\" rx=\"1050\" ry=\"280\" fill=\"url(#ef-c5)\" opacity=\".4\"/></g>\n<g id=\"ef-rain\" fill=\"none\" stroke=\"#fff\">\n<g class=\"ef-streaks\" stroke-width=\"1.6\" stroke-linecap=\"round\" opacity=\".16\"><path d=\"M337.5 -60v27\" style=\"animation-duration:1.16s;animation-delay:-0.15s\"/><path d=\"M763.5 -60v19\" style=\"animation-duration:1.08s;animation-delay:-0.13s\"/><path d=\"M174 -60v18\" style=\"animation-duration:1.33s;animation-delay:-0.29s\"/><path d=\"M222 -60v32\" style=\"animation-duration:1.04s;animation-delay:-0.32s\"/><path d=\"M86.5 -60v13\" style=\"animation-duration:1.27s;animation-delay:-0.44s\"/><path d=\"M825 -60v19\" style=\"animation-duration:1.18s;animation-delay:-0.32s\"/><path d=\"M1037 -60v26\" style=\"animation-duration:1.03s;animation-delay:-0.27s\"/><path d=\"M1036 -60v33\" style=\"animation-duration:1.25s;animation-delay:-0.43s\"/><path d=\"M951 -60v16\" style=\"animation-duration:1.02s;animation-delay:-0.37s\"/><path d=\"M916 -60v15\" style=\"animation-duration:1.22s;animation-delay:-0.46s\"/><path d=\"M903.5 -60v24\" style=\"animation-duration:1.03s;animation-delay:-0.42s\"/><path d=\"M1010 -60v26\" style=\"animation-duration:1.05s;animation-delay:-0.61s\"/><path d=\"M1055 -60v38\" style=\"animation-duration:1.21s;animation-delay:-0.72s\"/><path d=\"M925 -60v26\" style=\"animation-duration:1.41s;animation-delay:-0.81s\"/><path d=\"M754 -60v19\" style=\"animation-duration:1.06s;animation-delay:-0.59s\"/><path d=\"M622.5 -60v18\" style=\"animation-duration:1.11s;animation-delay:-0.57s\"/><path d=\"M688 -60v16\" style=\"animation-duration:1.31s;animation-delay:-0.67s\"/><path d=\"M141 -60v36\" style=\"animation-duration:1.47s;animation-delay:-0.81s\"/><path d=\"M673.7 -60v35.5\" style=\"animation-duration:1.02s;animation-delay:-0.40s\"/><path d=\"M997.2 -60v17.2\" style=\"animation-duration:1.06s;animation-delay:-0.30s\"/><path d=\"M364.8 -60v18\" style=\"animation-duration:1.29s;animation-delay:-1.01s\"/><path d=\"M744.8 -60v26.1\" style=\"animation-duration:1.03s;animation-delay:-0.38s\"/><path d=\"M78.5 -60v29\" style=\"animation-duration:1.21s;animation-delay:-0.25s\"/><path d=\"M371.3 -60v24\" style=\"animation-duration:1.15s;animation-delay:-0.65s\"/><path d=\"M923.5 -60v19.4\" style=\"animation-duration:1.29s;animation-delay:-0.87s\"/><path d=\"M614 -60v30\" style=\"animation-duration:1.14s;animation-delay:-0.96s\"/><path d=\"M1137.2 -60v23.2\" style=\"animation-duration:1.38s;animation-delay:-0.17s\"/><path d=\"M184.8 -60v14.9\" style=\"animation-duration:1.33s;animation-delay:-0.64s\"/><path d=\"M889.3 -60v33.3\" style=\"animation-duration:1.16s;animation-delay:-0.64s\"/><path d=\"M809.6 -60v26.8\" style=\"animation-duration:1.23s;animation-delay:-0.71s\"/></g>\n<g id=\"ef-heavy\" class=\"ef-streaks\" stroke-width=\"1.8\" stroke-linecap=\"round\" opacity=\".2\"><path d=\"M982.8 -60v37.3\" style=\"animation-duration:0.90s;animation-delay:-0.82s\"/><path d=\"M71 -60v42.1\" style=\"animation-duration:1.00s;animation-delay:-0.68s\"/><path d=\"M961.7 -60v34.8\" style=\"animation-duration:0.90s;animation-delay:-0.25s\"/><path d=\"M26.4 -60v28.7\" style=\"animation-duration:0.74s;animation-delay:-0.33s\"/><path d=\"M69 -60v27.6\" style=\"animation-duration:0.77s;animation-delay:-0.57s\"/><path d=\"M457.4 -60v26.3\" style=\"animation-duration:0.83s;animation-delay:-0.70s\"/><path d=\"M642.8 -60v46.9\" style=\"animation-duration:0.96s;animation-delay:-0.82s\"/><path d=\"M325.8 -60v34\" style=\"animation-duration:0.97s;animation-delay:-0.39s\"/><path d=\"M1120.5 -60v28.9\" style=\"animation-duration:0.77s;animation-delay:-0.12s\"/><path d=\"M273 -60v40.5\" style=\"animation-duration:0.78s;animation-delay:-0.37s\"/><path d=\"M4.8 -60v34.3\" style=\"animation-duration:0.87s;animation-delay:-0.36s\"/><path d=\"M1115.1 -60v38.4\" style=\"animation-duration:0.89s;animation-delay:-0.59s\"/><path d=\"M791.2 -60v49.2\" style=\"animation-duration:0.93s;animation-delay:-0.06s\"/><path d=\"M1023.2 -60v35\" style=\"animation-duration:0.82s;animation-delay:-0.63s\"/><path d=\"M121.1 -60v25.7\" style=\"animation-duration:0.72s;animation-delay:-0.44s\"/><path d=\"M244.3 -60v33.5\" style=\"animation-duration:0.72s;animation-delay:-0.12s\"/><path d=\"M0.3 -60v26.8\" style=\"animation-duration:0.81s;animation-delay:-0.13s\"/><path d=\"M29.8 -60v41.2\" style=\"animation-duration:0.74s;animation-delay:-0.63s\"/><path d=\"M295.1 -60v34.2\" style=\"animation-duration:0.74s;animation-delay:-0.25s\"/><path d=\"M993.3 -60v37\" style=\"animation-duration:0.85s;animation-delay:-0.81s\"/><path d=\"M100.5 -60v33.6\" style=\"animation-duration:0.78s;animation-delay:-0.09s\"/><path d=\"M969.8 -60v24.6\" style=\"animation-duration:0.99s;animation-delay:-0.16s\"/><path d=\"M618.1 -60v39.2\" style=\"animation-duration:0.71s;animation-delay:-0.11s\"/><path d=\"M617.9 -60v48.2\" style=\"animation-duration:0.91s;animation-delay:-0.85s\"/><path d=\"M305.5 -60v28.7\" style=\"animation-duration:0.93s;animation-delay:-0.34s\"/><path d=\"M623.1 -60v33.2\" style=\"animation-duration:0.77s;animation-delay:-0.58s\"/><path d=\"M949.5 -60v47.9\" style=\"animation-duration:0.94s;animation-delay:-0.89s\"/><path d=\"M957.4 -60v30.3\" style=\"animation-duration:0.86s;animation-delay:-0.61s\"/><path d=\"M416 -60v24.8\" style=\"animation-duration:0.78s;animation-delay:-0.03s\"/><path d=\"M303.2 -60v50.8\" style=\"animation-duration:0.83s;animation-delay:-0.56s\"/><path d=\"M1096.3 -60v50.7\" style=\"animation-duration:0.81s;animation-delay:-0.77s\"/><path d=\"M257.9 -60v29.5\" style=\"animation-duration:0.76s;animation-delay:-0.17s\"/><path d=\"M730.2 -60v47.5\" style=\"animation-duration:0.84s;animation-delay:-0.73s\"/><path d=\"M764 -60v26.4\" style=\"animation-duration:0.90s;animation-delay:-0.69s\"/><path d=\"M1064.4 -60v45\" style=\"animation-duration:0.84s;animation-delay:-0.64s\"/><path d=\"M208.9 -60v33.3\" style=\"animation-duration:0.94s;animation-delay:-0.72s\"/><path d=\"M1136.8 -60v35.2\" style=\"animation-duration:0.98s;animation-delay:-0.38s\"/><path d=\"M848 -60v27.6\" style=\"animation-duration:0.75s;animation-delay:-0.13s\"/><path d=\"M1058.7 -60v28.1\" style=\"animation-duration:0.95s;animation-delay:-0.74s\"/><path d=\"M1147 -60v33.8\" style=\"animation-duration:0.86s;animation-delay:-0.55s\"/><path d=\"M153.3 -60v51.2\" style=\"animation-duration:0.89s;animation-delay:-0.02s\"/><path d=\"M616.1 -60v36.1\" style=\"animation-duration:0.96s;animation-delay:-0.86s\"/><path d=\"M966.6 -60v31.1\" style=\"animation-duration:0.79s;animation-delay:-0.17s\"/><path d=\"M281.4 -60v31.3\" style=\"animation-duration:0.83s;animation-delay:-0.47s\"/><path d=\"M153.4 -60v33.9\" style=\"animation-duration:0.84s;animation-delay:-0.73s\"/><path d=\"M682.5 -60v35.8\" style=\"animation-duration:0.98s;animation-delay:-0.85s\"/></g>\n<g id=\"ef-ripples\" stroke-width=\"1\"><ellipse cx=\"145\" cy=\"273\" rx=\"6\" ry=\"2.3\" style=\"animation-duration:2.10s;animation-delay:-1.12s\"/><ellipse cx=\"204\" cy=\"305\" rx=\"6\" ry=\"2.3\" style=\"animation-duration:2.13s;animation-delay:-0.04s\"/><ellipse cx=\"321\" cy=\"349\" rx=\"6\" ry=\"2.3\" style=\"animation-duration:2.03s;animation-delay:-0.37s\"/><ellipse cx=\"39\" cy=\"388\" rx=\"6\" ry=\"2.3\" style=\"animation-duration:1.50s;animation-delay:-1.20s\"/><ellipse cx=\"411\" cy=\"262\" rx=\"6\" ry=\"2.3\" style=\"animation-duration:1.71s;animation-delay:-0.81s\"/><ellipse cx=\"450\" cy=\"451\" rx=\"6\" ry=\"2.3\" style=\"animation-duration:2.37s;animation-delay:-1.32s\"/><ellipse cx=\"418\" cy=\"659\" rx=\"6\" ry=\"2.3\" style=\"animation-duration:1.89s;animation-delay:-0.98s\"/><ellipse cx=\"482\" cy=\"554\" rx=\"6\" ry=\"2.3\" style=\"animation-duration:2.17s;animation-delay:-1.70s\"/><ellipse cx=\"716\" cy=\"553\" rx=\"6\" ry=\"2.3\" style=\"animation-duration:1.63s;animation-delay:-0.91s\"/><ellipse cx=\"557\" cy=\"507\" rx=\"6\" ry=\"2.3\" style=\"animation-duration:1.80s;animation-delay:-0.50s\"/><ellipse cx=\"807\" cy=\"1168\" rx=\"6\" ry=\"2.3\" style=\"animation-duration:2.43s;animation-delay:-1.23s\"/><ellipse cx=\"899\" cy=\"935\" rx=\"6\" ry=\"2.3\" style=\"animation-duration:2.17s;animation-delay:-1.65s\"/><ellipse cx=\"799\" cy=\"973\" rx=\"6\" ry=\"2.3\" style=\"animation-duration:2.59s;animation-delay:-1.15s\"/><ellipse cx=\"700\" cy=\"1262\" rx=\"6\" ry=\"2.3\" style=\"animation-duration:2.24s;animation-delay:-1.13s\"/><ellipse cx=\"236\" cy=\"1296\" rx=\"6\" ry=\"2.3\" style=\"animation-duration:2.11s;animation-delay:-1.46s\"/><ellipse cx=\"1050\" cy=\"1190\" rx=\"6\" ry=\"2.3\" style=\"animation-duration:2.04s;animation-delay:-1.09s\"/><ellipse cx=\"962\" cy=\"1330\" rx=\"6\" ry=\"2.3\" style=\"animation-duration:2.07s;animation-delay:-1.95s\"/><ellipse cx=\"640\" cy=\"470\" rx=\"6\" ry=\"2.3\" style=\"animation-duration:2.34s;animation-delay:-2.05s\"/><ellipse cx=\"300\" cy=\"600\" rx=\"6\" ry=\"2.3\" style=\"animation-duration:2.63s;animation-delay:-0.68s\"/><ellipse cx=\"820\" cy=\"600\" rx=\"6\" ry=\"2.3\" style=\"animation-duration:2.17s;animation-delay:-2.05s\"/><ellipse cx=\"90\" cy=\"1120\" rx=\"6\" ry=\"2.3\" style=\"animation-duration:2.51s;animation-delay:-0.34s\"/><ellipse cx=\"1100\" cy=\"1040\" rx=\"6\" ry=\"2.3\" style=\"animation-duration:1.65s;animation-delay:-0.73s\"/></g>\n</g>\n<g id=\"ef-snow\" fill=\"#fff\"><circle class=\"ef-sa\" cx=\"484\" cy=\"-20\" r=\"2.5\" opacity=\"0.59\" style=\"animation-duration:7.4s;animation-delay:-0.9s\"/><circle class=\"ef-sb\" cx=\"121.6\" cy=\"-20\" r=\"3.9\" opacity=\"0.89\" style=\"animation-duration:11.7s;animation-delay:-2.6s\"/><circle class=\"ef-sb\" cx=\"1063.9\" cy=\"-20\" r=\"2.4\" opacity=\"0.75\" style=\"animation-duration:12.7s;animation-delay:-2.8s\"/><circle class=\"ef-sb\" cx=\"370.7\" cy=\"-20\" r=\"2.4\" opacity=\"0.59\" style=\"animation-duration:11.2s;animation-delay:-8.1s\"/><circle class=\"ef-sb\" cx=\"499.4\" cy=\"-20\" r=\"2.0\" opacity=\"0.60\" style=\"animation-duration:7.1s;animation-delay:-4.4s\"/><circle class=\"ef-sa\" cx=\"83.3\" cy=\"-20\" r=\"4.0\" opacity=\"0.55\" style=\"animation-duration:10.1s;animation-delay:-8.8s\"/><circle class=\"ef-sb\" cx=\"-9.7\" cy=\"-20\" r=\"3.7\" opacity=\"0.57\" style=\"animation-duration:7.5s;animation-delay:-1.0s\"/><circle class=\"ef-sb\" cx=\"455.6\" cy=\"-20\" r=\"3.2\" opacity=\"0.68\" style=\"animation-duration:9.5s;animation-delay:-4.7s\"/><circle class=\"ef-sb\" cx=\"13.1\" cy=\"-20\" r=\"3.5\" opacity=\"0.64\" style=\"animation-duration:9.0s;animation-delay:-0.6s\"/><circle class=\"ef-sa\" cx=\"958.1\" cy=\"-20\" r=\"2.2\" opacity=\"0.84\" style=\"animation-duration:12.6s;animation-delay:-0.8s\"/><circle class=\"ef-sb\" cx=\"-45.3\" cy=\"-20\" r=\"4.2\" opacity=\"0.64\" style=\"animation-duration:12.2s;animation-delay:-11.1s\"/><circle class=\"ef-sa\" cx=\"609.2\" cy=\"-20\" r=\"2.5\" opacity=\"0.50\" style=\"animation-duration:10.7s;animation-delay:-1.7s\"/><circle class=\"ef-sa\" cx=\"1124\" cy=\"-20\" r=\"3.4\" opacity=\"0.69\" style=\"animation-duration:7.3s;animation-delay:-1.5s\"/><circle class=\"ef-sa\" cx=\"283.6\" cy=\"-20\" r=\"3.8\" opacity=\"0.90\" style=\"animation-duration:9.7s;animation-delay:-0.4s\"/><circle class=\"ef-sa\" cx=\"593.1\" cy=\"-20\" r=\"2.5\" opacity=\"0.65\" style=\"animation-duration:7.1s;animation-delay:-4.7s\"/><circle class=\"ef-sb\" cx=\"633.3\" cy=\"-20\" r=\"4.0\" opacity=\"0.89\" style=\"animation-duration:10.9s;animation-delay:-3.4s\"/><circle class=\"ef-sa\" cx=\"375.2\" cy=\"-20\" r=\"3.8\" opacity=\"0.77\" style=\"animation-duration:8.3s;animation-delay:-5.3s\"/><circle class=\"ef-sb\" cx=\"1187\" cy=\"-20\" r=\"3.8\" opacity=\"0.46\" style=\"animation-duration:9.4s;animation-delay:-5.9s\"/><circle class=\"ef-sb\" cx=\"147.3\" cy=\"-20\" r=\"2.2\" opacity=\"0.83\" style=\"animation-duration:12.3s;animation-delay:-10.7s\"/><circle class=\"ef-sb\" cx=\"700.4\" cy=\"-20\" r=\"3.5\" opacity=\"0.47\" style=\"animation-duration:11.0s;animation-delay:-2.0s\"/><circle class=\"ef-sa\" cx=\"274.3\" cy=\"-20\" r=\"4.1\" opacity=\"0.89\" style=\"animation-duration:8.6s;animation-delay:-4.7s\"/><circle class=\"ef-sb\" cx=\"216.7\" cy=\"-20\" r=\"2.4\" opacity=\"0.60\" style=\"animation-duration:8.5s;animation-delay:-0.7s\"/><circle class=\"ef-sa\" cx=\"255.2\" cy=\"-20\" r=\"3.7\" opacity=\"0.49\" style=\"animation-duration:8.7s;animation-delay:-7.1s\"/><circle class=\"ef-sa\" cx=\"440.4\" cy=\"-20\" r=\"2.7\" opacity=\"0.73\" style=\"animation-duration:7.9s;animation-delay:-0.7s\"/><circle class=\"ef-sa\" cx=\"775.1\" cy=\"-20\" r=\"3.6\" opacity=\"0.85\" style=\"animation-duration:12.7s;animation-delay:-5.0s\"/><circle class=\"ef-sb\" cx=\"129.8\" cy=\"-20\" r=\"3.6\" opacity=\"0.74\" style=\"animation-duration:9.0s;animation-delay:-0.4s\"/><circle class=\"ef-sb\" cx=\"872\" cy=\"-20\" r=\"3.8\" opacity=\"0.51\" style=\"animation-duration:12.0s;animation-delay:-6.3s\"/><circle class=\"ef-sa\" cx=\"989.5\" cy=\"-20\" r=\"3.3\" opacity=\"0.85\" style=\"animation-duration:10.0s;animation-delay:-6.8s\"/><circle class=\"ef-sa\" cx=\"48.1\" cy=\"-20\" r=\"2.1\" opacity=\"0.74\" style=\"animation-duration:11.2s;animation-delay:-10.7s\"/><circle class=\"ef-sb\" cx=\"649.3\" cy=\"-20\" r=\"3.4\" opacity=\"0.73\" style=\"animation-duration:9.3s;animation-delay:-6.3s\"/><circle class=\"ef-sa\" cx=\"520.3\" cy=\"-20\" r=\"2.2\" opacity=\"0.87\" style=\"animation-duration:9.9s;animation-delay:-8.9s\"/><circle class=\"ef-sa\" cx=\"887.1\" cy=\"-20\" r=\"3.0\" opacity=\"0.81\" style=\"animation-duration:7.6s;animation-delay:-6.4s\"/><circle class=\"ef-sa\" cx=\"233\" cy=\"-20\" r=\"3.4\" opacity=\"0.66\" style=\"animation-duration:8.4s;animation-delay:-7.1s\"/><circle class=\"ef-sb\" cx=\"914.1\" cy=\"-20\" r=\"3.4\" opacity=\"0.74\" style=\"animation-duration:7.5s;animation-delay:-0.6s\"/><circle class=\"ef-sb\" cx=\"767.4\" cy=\"-20\" r=\"3.5\" opacity=\"0.73\" style=\"animation-duration:7.9s;animation-delay:-1.1s\"/><circle class=\"ef-sb\" cx=\"281.3\" cy=\"-20\" r=\"3.5\" opacity=\"0.76\" style=\"animation-duration:9.9s;animation-delay:-6.7s\"/><circle class=\"ef-sb\" cx=\"530.1\" cy=\"-20\" r=\"3.0\" opacity=\"0.50\" style=\"animation-duration:8.7s;animation-delay:-7.8s\"/><circle class=\"ef-sa\" cx=\"1129\" cy=\"-20\" r=\"2.0\" opacity=\"0.66\" style=\"animation-duration:8.2s;animation-delay:-6.7s\"/><circle class=\"ef-sb\" cx=\"1202.3\" cy=\"-20\" r=\"2.9\" opacity=\"0.86\" style=\"animation-duration:12.8s;animation-delay:-11.9s\"/><circle class=\"ef-sa\" cx=\"120\" cy=\"-20\" r=\"3.2\" opacity=\"0.88\" style=\"animation-duration:7.4s;animation-delay:-1.0s\"/><circle class=\"ef-sb\" cx=\"1066.3\" cy=\"-20\" r=\"3.5\" opacity=\"0.55\" style=\"animation-duration:11.9s;animation-delay:-10.7s\"/><circle class=\"ef-sa\" cx=\"142\" cy=\"-20\" r=\"4.1\" opacity=\"0.76\" style=\"animation-duration:9.9s;animation-delay:-4.0s\"/><circle class=\"ef-sb\" cx=\"376.8\" cy=\"-20\" r=\"2.7\" opacity=\"0.83\" style=\"animation-duration:11.4s;animation-delay:-0.0s\"/><circle class=\"ef-sb\" cx=\"92.5\" cy=\"-20\" r=\"4.0\" opacity=\"0.77\" style=\"animation-duration:11.5s;animation-delay:-10.4s\"/><circle class=\"ef-sb\" cx=\"22.5\" cy=\"-20\" r=\"2.9\" opacity=\"0.84\" style=\"animation-duration:8.7s;animation-delay:-0.7s\"/><circle class=\"ef-sb\" cx=\"1024.9\" cy=\"-20\" r=\"2.6\" opacity=\"0.47\" style=\"animation-duration:12.6s;animation-delay:-8.3s\"/><circle class=\"ef-sa\" cx=\"256.6\" cy=\"-20\" r=\"2.6\" opacity=\"0.68\" style=\"animation-duration:10.8s;animation-delay:-2.1s\"/><circle class=\"ef-sb\" cx=\"1063\" cy=\"-20\" r=\"3.8\" opacity=\"0.73\" style=\"animation-duration:9.2s;animation-delay:-8.4s\"/><circle class=\"ef-sa\" cx=\"853.9\" cy=\"-20\" r=\"2.1\" opacity=\"0.78\" style=\"animation-duration:12.6s;animation-delay:-5.7s\"/><circle class=\"ef-sb\" cx=\"556.7\" cy=\"-20\" r=\"4.0\" opacity=\"0.70\" style=\"animation-duration:11.5s;animation-delay:-2.0s\"/><circle class=\"ef-sb\" cx=\"318.2\" cy=\"-20\" r=\"3.6\" opacity=\"0.89\" style=\"animation-duration:9.5s;animation-delay:-2.5s\"/><circle class=\"ef-sb\" cx=\"553.6\" cy=\"-20\" r=\"3.5\" opacity=\"0.50\" style=\"animation-duration:10.9s;animation-delay:-7.0s\"/><circle class=\"ef-sb\" cx=\"639\" cy=\"-20\" r=\"3.0\" opacity=\"0.60\" style=\"animation-duration:7.5s;animation-delay:-5.7s\"/><circle class=\"ef-sa\" cx=\"250\" cy=\"-20\" r=\"2.4\" opacity=\"0.70\" style=\"animation-duration:9.6s;animation-delay:-3.1s\"/><circle class=\"ef-sa\" cx=\"1066.8\" cy=\"-20\" r=\"3.6\" opacity=\"0.64\" style=\"animation-duration:9.2s;animation-delay:-3.8s\"/><circle class=\"ef-sb\" cx=\"283.2\" cy=\"-20\" r=\"3.7\" opacity=\"0.67\" style=\"animation-duration:10.1s;animation-delay:-5.8s\"/><circle class=\"ef-sa\" cx=\"57.6\" cy=\"-20\" r=\"4.0\" opacity=\"0.62\" style=\"animation-duration:9.2s;animation-delay:-5.9s\"/><circle class=\"ef-sb\" cx=\"1017.8\" cy=\"-20\" r=\"3.9\" opacity=\"0.46\" style=\"animation-duration:9.6s;animation-delay:-0.3s\"/></g>\n</g>\n<path class=\"ef-lead\" id=\"ef-solar-lead\" d=\"M540 244V585\"/>\n<path class=\"ef-lead\" id=\"ef-home-lead\" d=\"M844.5 369V722\"/>\n<path class=\"ef-lead\" id=\"ef-b1-lead\" d=\"M388 1068V1132\"/>\n<path class=\"ef-lead\" id=\"ef-b2-lead\" d=\"M495 1043.4V1132\"/>\n<path class=\"ef-lead\" id=\"ef-grid-lead\" d=\"M895 1132V1072\"/>\n<path class=\"ef-lead\" id=\"ef-ev-lead\" d=\"M102 369V796\"/>\n<path id=\"ef-tap-sky\" class=\"ef-tap\" d=\"M0 0 H1170 V420 L981 420 L763 361.575 L672 382.14 L505 160.03 L0 268.605 Z\"/>\n<path id=\"ef-tap-garage\" class=\"ef-tap\" d=\"M0 714 235 797.5 235 1047.5 0 964Z\"/>\n<path id=\"ef-tap-window\" class=\"ef-tap\" d=\"M757 734.5 931.5 696.9825 931.5 855.4825 757 893Z\"/>\n<g id=\"ef-labels\">\n<g id=\"ef-solar-label\">\n<text x=\"540.5\" y=\"174\" class=\"ef-cap\" text-anchor=\"middle\" id=\"ef-solar-name\">SOLAR</text>\n<text x=\"540.5\" y=\"228\" class=\"ef-val\" text-anchor=\"middle\" id=\"ef-solar\">0.3 kW</text>\n</g>\n<g id=\"ef-home-label\">\n<text x=\"844.5\" y=\"299.5\" class=\"ef-cap\" text-anchor=\"middle\" id=\"ef-home-name\">HOME</text>\n<text x=\"844.5\" y=\"353\" class=\"ef-val\" text-anchor=\"middle\" id=\"ef-home\">1.0 kW</text>\n</g>\n<foreignObject id=\"ef-extras\" x=\"534\" y=\"252\" width=\"621\" height=\"0\" display=\"none\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"ef-extras\"></div></foreignObject>\n<g id=\"ef-ev-label\">\n<text x=\"98.5\" y=\"299.5\" class=\"ef-cap\" id=\"ef-ev-name\">EV</text>\n<text x=\"98\" y=\"353\" class=\"ef-val\"><tspan id=\"ef-ev\">3.7 kW</tspan><tspan id=\"ef-ev-dir\" class=\"ef-dir\" style=\"fill:var(--ef-ev-dir,#b49cef)\" dx=\"8\" dy=\"-6\">▲</tspan><tspan id=\"ef-ev-soc\" dx=\"7\" dy=\"6\">64%</tspan></text>\n</g>\n<g id=\"ef-b1-label\">\n<text x=\"391.5\" y=\"1168\" class=\"ef-cap\" text-anchor=\"end\" id=\"ef-b1-name\">BATTERY 1</text>\n<text x=\"390.5\" y=\"1222\" class=\"ef-val\" text-anchor=\"end\"><tspan id=\"ef-b1\">0.5 kW</tspan><tspan id=\"ef-b1-dir\" class=\"ef-dir\" style=\"fill:var(--ef-b1-dir,#6ade93)\" dx=\"8\" dy=\"-6\">▼</tspan><tspan id=\"ef-b1-soc\" dx=\"7\" dy=\"6\">68%</tspan></text>\n</g>\n<g id=\"ef-b2-label\">\n<text x=\"492.5\" y=\"1168\" class=\"ef-cap\" id=\"ef-b2-name\">BATTERY 2</text>\n<text x=\"492\" y=\"1222\" class=\"ef-val\" text-anchor=\"start\"><tspan id=\"ef-b2\">0.2 kW</tspan><tspan id=\"ef-b2-dir\" class=\"ef-dir\" style=\"fill:var(--ef-b2-dir,#62b4f7)\" dx=\"8\" dy=\"-6\">▼</tspan><tspan id=\"ef-b2-soc\" dx=\"7\" dy=\"6\">54%</tspan></text>\n</g>\n<g id=\"ef-grid-label\">\n<text x=\"892.5\" y=\"1168\" class=\"ef-cap\" id=\"ef-grid-name\">GRID</text>\n<text x=\"892\" y=\"1222\" class=\"ef-val ef-idle\" id=\"ef-grid\">0 kW</text>\n</g>\n</g>\n</svg>\n";
const PULSE_PROFILE = {"lengths":[148,145.5,143,140.5,138,135.5,133,130.5,128,125.5,123,120.5,118,115.5,113,110.5,108,105.5,103,100.5,98,95.5,93,90.5,88,85.5,83,80.5,78,75.5,73,70.5,68,65.5,63,60.5,58,55.5,53,50.5,48,45.5,43,40.5,38,35.5,33,30.5,28,25.5,22],"opacities":[0.0003,0.0027,0.0055,0.0081,0.0107,0.0132,0.0156,0.0177,0.0196,0.021,0.022,0.0222,0.0216,0.0199,0.0168,0.0124,0.0115,0.0121,0.0128,0.0135,0.0143,0.0152,0.0161,0.0171,0.0181,0.0193,0.0205,0.0219,0.0234,0.025,0.0267,0.0287,0.0308,0.0332,0.0359,0.0388,0.0422,0.046,0.0503,0.0553,0.0612,0.068,0.0762,0.0861,0.0984,0.1139,0.1342,0.1619,0.2016,0.3178,0.2831]};
const PULSE_WORKER = "const PULSE_SPEED = 125;  // SVG units per second on every wire\nfunction compileProgram(gl, vertex, fragment) {\n  const shader = (type, source) => {\n    const s = gl.createShader(type);\n    gl.shaderSource(s, source);\n    gl.compileShader(s);\n    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;\n  };\n  const vs = shader(gl.VERTEX_SHADER, vertex), fs = shader(gl.FRAGMENT_SHADER, fragment);\n  if (!vs || !fs) return null;\n  const program = gl.createProgram();\n  gl.attachShader(program, vs);\n  gl.attachShader(program, fs);\n  gl.linkProgram(program);\n  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;\n}\n\n// Energy pulses on the GPU. In the svg each pulse is ~50 stacked dashes that all end at its head, so their opacities\n// add up to a smooth tail; moving 918 of them by CSS made the browser restyle every one on every frame, which phones\n// and tablets could not keep up with. Here each piece of a pulse is one strip along its route, and the shader works\n// out the same stacked dashes per pixel from the beat. The canvas sits over the picture; what the svg draws over\n// the pulses (meter box, panels, batteries, pipe edges, fog...) is rasterized into masks that cut them out again.\n// The stacked dashes repeat along the route, so their coverage over one period is worked out once per piece (after a\n// reading, or when the canvas changes size) into a 1-pixel-high texture: each pixel then reads one value instead of\n// adding up every dash. The strip's long edges are smoothed here too (a_out: -1 left edge, 1 right edge, pushed out by\n// a pixel), so the canvas needs no multisampling.\nconst PULSE_VERTEX = `attribute vec2 a_pos,a_n,a_e;attribute float a_s,a_out;\nuniform mat3 u_m;uniform float u_aa;varying float v_s;varying vec2 v_svg,v_e;\nvoid main(){float o=u_aa;vec3 p=u_m*vec3(a_pos+a_n*a_out*o,1.);v_svg=p.xy;v_s=a_s;v_e=a_e+vec2(a_out,-a_out)*o;\ngl_Position=vec4(p.x/585.-1.,1.-p.y/704.,0.,1.);}`;\nconst PULSE_FRAGMENT = `precision highp float;\nuniform float u_shift,u_period,u_aa,u_alpha,u_clipOn;\nuniform vec3 u_color;\nuniform vec2 u_clip[4];\nuniform vec4 u_box;\nuniform sampler2D u_mask,u_pattern;\nvarying float v_s;varying vec2 v_svg,v_e;\nfloat edge(vec2 a,vec2 b){vec2 d=normalize(b-a);return (v_svg-a).y*d.x-(v_svg-a).x*d.y;}\nvoid main(){\n  float a=texture2D(u_pattern,vec2(fract((v_s+u_shift)/u_period),.5)).a*u_alpha;\n  a*=clamp(min(v_e.x,v_e.y)/u_aa+.5,0.,1.);\n  if(u_clipOn>0.){\n    float d=min(min(edge(u_clip[0],u_clip[1]),edge(u_clip[1],u_clip[2])),min(edge(u_clip[2],u_clip[3]),edge(u_clip[3],u_clip[0])));\n    a*=clamp(d/u_aa+.5,0.,1.);\n  }\n  a*=1.-texture2D(u_mask,(v_svg-u_box.xy)/u_box.zw).a;\n  gl_FragColor=vec4(u_color*a,a);\n}`;\n// One piece's dashes over one period, as alpha: what the shader worked out per pixel before (a dash of length L\n// starts lead*L ahead of the beat, its ends smoothed over aa), sampled finely enough for the texture's linear filter.\nfunction dashPattern(lengths, opacities, lead, period, aa, size) {\n  const out = new Uint8Array(size), dashes = [];\n  for (let i = 0; i < lengths.length; i++) if (opacities[i] > 0) dashes.push([lengths[i], opacities[i]]);\n  for (let k = 0; k < size; k++) {\n    const x = (k + .5) / size * period;\n    let keep = 1;\n    for (const [L, o] of dashes) {\n      const u = ((x + lead * L) % period + period) % period;\n      const c = Math.max(Math.min(Math.max(Math.min(u, L - u) / aa + .5, 0), 1), Math.min(Math.max((u - period) / aa + .5, 0), 1));\n      keep *= 1 - o * c;\n    }\n    out[k] = Math.round((1 - keep) * 255);\n  }\n  return out;\n}\nconst PULSE_BOX = [0, 640, 1000, 520];  // x, y, width, height: where pulses can be, in the picture's units\n// A wire whose flow turns round, stops, starts or changes colour cross-fades rather than cutting to the new pulses:\n// the old ones run on at full speed the way they went while they fade, the new ones fade in.\nconst PULSE_FADE = 900;  // ms\n// fade: [start (ms, on performance.timeOrigin's clock), duration, out (1) or in (0), level the fade-out starts at]\nfunction fadeLevel(fade, time) {\n  if (!fade) return 1;\n  const k = Math.min(1, Math.max(0, (time - fade[0]) / fade[1])), s = k * k * (3 - 2 * k);\n  return fade[2] ? fade[3] * (1 - s) : s;\n}\n// The GPU receives the same route geometry, masks and scene on either thread.\nclass PulsePainter {\n  constructor(canvas, profile) {\n    this.canvas = canvas;\n    this.profile = profile;\n    this.routes = [];\n    this.masks = [];\n    const gl = this.gl = canvas.getContext(\"webgl\", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });\n    if (!gl || gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS) < 16 || !this.build()) throw new Error(\"Pulse WebGL unavailable\");\n  }\n\n  build() {\n    const gl = this.gl, program = compileProgram(gl, PULSE_VERTEX, PULSE_FRAGMENT);\n    if (!program) return false;\n    gl.useProgram(program);\n    this.a = {};\n    for (const n of [\"pos\", \"n\", \"e\", \"s\", \"out\"]) { this.a[n] = gl.getAttribLocation(program, `a_${n}`); gl.enableVertexAttribArray(this.a[n]); }\n    this.u = {};\n    for (const n of [\"u_m\", \"u_shift\", \"u_period\", \"u_aa\", \"u_alpha\", \"u_clipOn\", \"u_color\", \"u_clip\", \"u_box\", \"u_mask\", \"u_pattern\"]) {\n      this.u[n] = gl.getUniformLocation(program, n);\n    }\n    gl.uniform1i(this.u.u_mask, 0);\n    gl.uniform1i(this.u.u_pattern, 1);\n    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);\n    this.maxPattern = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048);\n    gl.enable(gl.BLEND);\n    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);\n    this.blank = this.texture(new Uint8Array([0, 0, 0, 0]));\n    return true;\n  }\n\n  texture(pixel) {\n    const gl = this.gl, t = gl.createTexture();\n    gl.bindTexture(gl.TEXTURE_2D, t);\n    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);\n    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);\n    if (pixel) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixel);\n    return t;\n  }\n\n  resize(w, h) {\n    this.canvas.width = w;\n    this.canvas.height = h;\n    this.gl.viewport(0, 0, w, h);\n  }\n\n  geometry(id, data) {\n    const gl = this.gl, buffer = gl.createBuffer();\n    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);\n    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);\n    this.routes[id] = { buffer, count: data.length / 8 };\n  }\n\n  mask(id, image) {\n    const gl = this.gl;\n    if (!image) {\n      if (this.masks[id]) gl.deleteTexture(this.masks[id]);\n      this.masks[id] = null;\n      return;\n    }\n    this.masks[id] ??= this.texture();\n    gl.activeTexture(gl.TEXTURE0);\n    gl.bindTexture(gl.TEXTURE_2D, this.masks[id]);\n    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);\n  }\n\n  // Binds the piece's dash pattern, worked out again when its dashes, beat or the pixel size changed. A route keeps\n  // its last few, so a wire drawn twice while it cross-fades (old way out, new way in) does not work one out per frame.\n  pattern(piece, resource, aa) {\n    const gl = this.gl, key = `${piece.lead}|${piece.period}|${aa}`, patterns = resource.patterns ??= new Map();\n    let t = patterns.get(key);\n    if (t) {\n      patterns.delete(key);  // most recently used last\n      patterns.set(key, t);\n      gl.bindTexture(gl.TEXTURE_2D, t);\n      return;\n    }\n    if (patterns.size >= 3) {\n      const [oldest, texture] = patterns.entries().next().value;\n      gl.deleteTexture(texture);\n      patterns.delete(oldest);\n    }\n    patterns.set(key, t = this.texture());\n    // two texels to a pixel at least; a power of two, so the texture can repeat\n    let size = 64;\n    while (size < piece.period / aa * 2 && size < this.maxPattern) size *= 2;\n    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);\n    gl.texImage2D(gl.TEXTURE_2D, 0, gl.ALPHA, size, 1, 0, gl.ALPHA, gl.UNSIGNED_BYTE,\n      dashPattern(this.profile.lengths, this.profile.opacities, piece.lead, piece.period, aa, size));\n  }\n\n  // time: ms on performance.timeOrigin's clock, for the fades. A piece's skew puts it on the beat it had when it was\n  // drawn on (a fading old flow keeps its place when the beat is retimed).\n  paint(pieces, beat, time) {\n    const gl = this.gl, u = this.u, aa = 1170 / this.canvas.width;\n    gl.clearColor(0, 0, 0, 0);\n    gl.clear(gl.COLOR_BUFFER_BIT);\n    gl.uniform1f(u.u_aa, aa);\n    gl.uniform4f(u.u_box, ...PULSE_BOX);\n    for (const piece of pieces) {\n      const alpha = piece.alpha * fadeLevel(piece.fade, time);\n      if (alpha <= 0) continue;\n      const resource = this.routes[piece.id];\n      gl.uniformMatrix3fv(u.u_m, false, piece.matrix);\n      gl.uniform1f(u.u_shift, piece.direction * ((beat + (piece.skew || 0)) % piece.period) + piece.fixed);\n      gl.uniform1f(u.u_period, piece.period);\n      gl.uniform1f(u.u_alpha, alpha);\n      gl.uniform3fv(u.u_color, piece.color);\n      gl.uniform1f(u.u_clipOn, piece.clip ? 1 : 0);\n      if (piece.clip) gl.uniform2fv(u.u_clip, piece.clip);\n      gl.activeTexture(gl.TEXTURE1);\n      this.pattern(piece, resource, aa);\n      gl.activeTexture(gl.TEXTURE0);\n      gl.bindTexture(gl.TEXTURE_2D, this.masks[piece.level] || this.blank);\n      gl.bindBuffer(gl.ARRAY_BUFFER, resource.buffer);\n      const at = this.a;\n      gl.vertexAttribPointer(at.pos, 2, gl.FLOAT, false, 32, 0);\n      gl.vertexAttribPointer(at.n, 2, gl.FLOAT, false, 32, 8);\n      gl.vertexAttribPointer(at.e, 2, gl.FLOAT, false, 32, 16);\n      gl.vertexAttribPointer(at.s, 1, gl.FLOAT, false, 32, 24);\n      gl.vertexAttribPointer(at.out, 1, gl.FLOAT, false, 32, 28);\n      gl.drawArrays(gl.TRIANGLES, 0, resource.count);\n    }\n  }\n}\n\n// The page supplies route changes. This clock keeps the last scene moving while Lovelace handles other work.\n\nlet painter, scene, raf = 0, nextFrame = 0;\nfunction paint(now) {\n  const beat = (performance.timeOrigin + now - scene.origin) * PULSE_SPEED / 1000;\n  painter.paint(scene.pieces, beat, performance.timeOrigin + now);\n}\nfunction frame(now) {\n  raf = 0;\n  if (!scene?.fps) return;\n  if (now >= nextFrame - 1) {\n    paint(now);\n    const interval = 1000 / scene.fps;\n    if (now - nextFrame >= interval) nextFrame = now;\n    nextFrame += interval;\n  }\n  raf = requestAnimationFrame(frame);\n}\nself.onmessage = ({ data }) => {\n  switch (data.type) {\n    case \"init\":\n      if (typeof requestAnimationFrame !== \"function\") throw new Error(\"Worker animation frames unavailable\");\n      painter = new PulsePainter(data.surface, data.profile);\n      data.surface.addEventListener(\"webglcontextlost\", () => postMessage(\"lost\"));\n      break;\n    case \"resize\": painter.resize(data.w, data.h); break;\n    case \"geometry\": painter.geometry(data.id, data.vertices); break;\n    case \"mask\":\n      painter.mask(data.id, data.image);\n      data.image?.close();\n      break;\n    case \"scene\":\n      scene = data;\n      if (scene.fps) {\n        if (!raf) { nextFrame = 0; raf = requestAnimationFrame(frame); }\n      } else {\n        cancelAnimationFrame(raf);\n        raf = 0;\n        paint(performance.now());\n      }\n      break;\n  }\n};\n";
const PULSE_SPEED = 125;  // SVG units per second on every wire
function compileProgram(gl, vertex, fragment) {
  const shader = (type, source) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const vs = shader(gl.VERTEX_SHADER, vertex), fs = shader(gl.FRAGMENT_SHADER, fragment);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

// Energy pulses on the GPU. In the svg each pulse is ~50 stacked dashes that all end at its head, so their opacities
// add up to a smooth tail; moving 918 of them by CSS made the browser restyle every one on every frame, which phones
// and tablets could not keep up with. Here each piece of a pulse is one strip along its route, and the shader works
// out the same stacked dashes per pixel from the beat. The canvas sits over the picture; what the svg draws over
// the pulses (meter box, panels, batteries, pipe edges, fog...) is rasterized into masks that cut them out again.
// The stacked dashes repeat along the route, so their coverage over one period is worked out once per piece (after a
// reading, or when the canvas changes size) into a 1-pixel-high texture: each pixel then reads one value instead of
// adding up every dash. The strip's long edges are smoothed here too (a_out: -1 left edge, 1 right edge, pushed out by
// a pixel), so the canvas needs no multisampling.
const PULSE_VERTEX = `attribute vec2 a_pos,a_n,a_e;attribute float a_s,a_out;
uniform mat3 u_m;uniform float u_aa;varying float v_s;varying vec2 v_svg,v_e;
void main(){float o=u_aa;vec3 p=u_m*vec3(a_pos+a_n*a_out*o,1.);v_svg=p.xy;v_s=a_s;v_e=a_e+vec2(a_out,-a_out)*o;
gl_Position=vec4(p.x/585.-1.,1.-p.y/704.,0.,1.);}`;
const PULSE_FRAGMENT = `precision highp float;
uniform float u_shift,u_period,u_aa,u_alpha,u_clipOn;
uniform vec3 u_color;
uniform vec2 u_clip[4];
uniform vec4 u_box;
uniform sampler2D u_mask,u_pattern;
varying float v_s;varying vec2 v_svg,v_e;
float edge(vec2 a,vec2 b){vec2 d=normalize(b-a);return (v_svg-a).y*d.x-(v_svg-a).x*d.y;}
void main(){
  float a=texture2D(u_pattern,vec2(fract((v_s+u_shift)/u_period),.5)).a*u_alpha;
  a*=clamp(min(v_e.x,v_e.y)/u_aa+.5,0.,1.);
  if(u_clipOn>0.){
    float d=min(min(edge(u_clip[0],u_clip[1]),edge(u_clip[1],u_clip[2])),min(edge(u_clip[2],u_clip[3]),edge(u_clip[3],u_clip[0])));
    a*=clamp(d/u_aa+.5,0.,1.);
  }
  a*=1.-texture2D(u_mask,(v_svg-u_box.xy)/u_box.zw).a;
  gl_FragColor=vec4(u_color*a,a);
}`;
// One piece's dashes over one period, as alpha: what the shader worked out per pixel before (a dash of length L
// starts lead*L ahead of the beat, its ends smoothed over aa), sampled finely enough for the texture's linear filter.
function dashPattern(lengths, opacities, lead, period, aa, size) {
  const out = new Uint8Array(size), dashes = [];
  for (let i = 0; i < lengths.length; i++) if (opacities[i] > 0) dashes.push([lengths[i], opacities[i]]);
  for (let k = 0; k < size; k++) {
    const x = (k + .5) / size * period;
    let keep = 1;
    for (const [L, o] of dashes) {
      const u = ((x + lead * L) % period + period) % period;
      const c = Math.max(Math.min(Math.max(Math.min(u, L - u) / aa + .5, 0), 1), Math.min(Math.max((u - period) / aa + .5, 0), 1));
      keep *= 1 - o * c;
    }
    out[k] = Math.round((1 - keep) * 255);
  }
  return out;
}
const PULSE_BOX = [0, 640, 1000, 520];  // x, y, width, height: where pulses can be, in the picture's units
// A wire whose flow turns round, stops, starts or changes colour cross-fades rather than cutting to the new pulses:
// the old ones run on at full speed the way they went while they fade, the new ones fade in.
const PULSE_FADE = 900;  // ms
// fade: [start (ms, on performance.timeOrigin's clock), duration, out (1) or in (0), level the fade-out starts at]
function fadeLevel(fade, time) {
  if (!fade) return 1;
  const k = Math.min(1, Math.max(0, (time - fade[0]) / fade[1])), s = k * k * (3 - 2 * k);
  return fade[2] ? fade[3] * (1 - s) : s;
}
// The GPU receives the same route geometry, masks and scene on either thread.
class PulsePainter {
  constructor(canvas, profile) {
    this.canvas = canvas;
    this.profile = profile;
    this.routes = [];
    this.masks = [];
    const gl = this.gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    if (!gl || gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS) < 16 || !this.build()) throw new Error("Pulse WebGL unavailable");
  }

  build() {
    const gl = this.gl, program = compileProgram(gl, PULSE_VERTEX, PULSE_FRAGMENT);
    if (!program) return false;
    gl.useProgram(program);
    this.a = {};
    for (const n of ["pos", "n", "e", "s", "out"]) { this.a[n] = gl.getAttribLocation(program, `a_${n}`); gl.enableVertexAttribArray(this.a[n]); }
    this.u = {};
    for (const n of ["u_m", "u_shift", "u_period", "u_aa", "u_alpha", "u_clipOn", "u_color", "u_clip", "u_box", "u_mask", "u_pattern"]) {
      this.u[n] = gl.getUniformLocation(program, n);
    }
    gl.uniform1i(this.u.u_mask, 0);
    gl.uniform1i(this.u.u_pattern, 1);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.maxPattern = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.blank = this.texture(new Uint8Array([0, 0, 0, 0]));
    return true;
  }

  texture(pixel) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
    if (pixel) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    return t;
  }

  resize(w, h) {
    this.canvas.width = w;
    this.canvas.height = h;
    this.gl.viewport(0, 0, w, h);
  }

  geometry(id, data) {
    const gl = this.gl, buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    this.routes[id] = { buffer, count: data.length / 8 };
  }

  mask(id, image) {
    const gl = this.gl;
    if (!image) {
      if (this.masks[id]) gl.deleteTexture(this.masks[id]);
      this.masks[id] = null;
      return;
    }
    this.masks[id] ??= this.texture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.masks[id]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  }

  // Binds the piece's dash pattern, worked out again when its dashes, beat or the pixel size changed. A route keeps
  // its last few, so a wire drawn twice while it cross-fades (old way out, new way in) does not work one out per frame.
  pattern(piece, resource, aa) {
    const gl = this.gl, key = `${piece.lead}|${piece.period}|${aa}`, patterns = resource.patterns ??= new Map();
    let t = patterns.get(key);
    if (t) {
      patterns.delete(key);  // most recently used last
      patterns.set(key, t);
      gl.bindTexture(gl.TEXTURE_2D, t);
      return;
    }
    if (patterns.size >= 3) {
      const [oldest, texture] = patterns.entries().next().value;
      gl.deleteTexture(texture);
      patterns.delete(oldest);
    }
    patterns.set(key, t = this.texture());
    // two texels to a pixel at least; a power of two, so the texture can repeat
    let size = 64;
    while (size < piece.period / aa * 2 && size < this.maxPattern) size *= 2;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.ALPHA, size, 1, 0, gl.ALPHA, gl.UNSIGNED_BYTE,
      dashPattern(this.profile.lengths, this.profile.opacities, piece.lead, piece.period, aa, size));
  }

  // time: ms on performance.timeOrigin's clock, for the fades. A piece's skew puts it on the beat it had when it was
  // drawn on (a fading old flow keeps its place when the beat is retimed).
  paint(pieces, beat, time) {
    const gl = this.gl, u = this.u, aa = 1170 / this.canvas.width;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(u.u_aa, aa);
    gl.uniform4f(u.u_box, ...PULSE_BOX);
    for (const piece of pieces) {
      const alpha = piece.alpha * fadeLevel(piece.fade, time);
      if (alpha <= 0) continue;
      const resource = this.routes[piece.id];
      gl.uniformMatrix3fv(u.u_m, false, piece.matrix);
      gl.uniform1f(u.u_shift, piece.direction * ((beat + (piece.skew || 0)) % piece.period) + piece.fixed);
      gl.uniform1f(u.u_period, piece.period);
      gl.uniform1f(u.u_alpha, alpha);
      gl.uniform3fv(u.u_color, piece.color);
      gl.uniform1f(u.u_clipOn, piece.clip ? 1 : 0);
      if (piece.clip) gl.uniform2fv(u.u_clip, piece.clip);
      gl.activeTexture(gl.TEXTURE1);
      this.pattern(piece, resource, aa);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.masks[piece.level] || this.blank);
      gl.bindBuffer(gl.ARRAY_BUFFER, resource.buffer);
      const at = this.a;
      gl.vertexAttribPointer(at.pos, 2, gl.FLOAT, false, 32, 0);
      gl.vertexAttribPointer(at.n, 2, gl.FLOAT, false, 32, 8);
      gl.vertexAttribPointer(at.e, 2, gl.FLOAT, false, 32, 16);
      gl.vertexAttribPointer(at.s, 1, gl.FLOAT, false, 32, 24);
      gl.vertexAttribPointer(at.out, 1, gl.FLOAT, false, 32, 28);
      gl.drawArrays(gl.TRIANGLES, 0, resource.count);
    }
  }
}

// Where the Sun and Moon stand for a place and moment, as the picture needs them: how far along their arc across
// the sky (0 = rising in the east, 1 = setting in the west), their altitude, the Moon's lit fraction and the angle
// of its lit side. Low-precision formulas (a few arc-minutes for the Sun, a fraction of a degree for the Moon),
// plenty for a picture and small enough to ship inside a card.

const RAD = Math.PI / 180;
const sinD = (x) => Math.sin(x * RAD);
const cosD = (x) => Math.cos(x * RAD);
const wrap360 = (x) => ((x % 360) + 360) % 360;

// Atmospheric refraction in degrees for a geometric altitude, fading out below the horizon.
function refraction(altitude) {
  if (altitude < -90 || altitude > 90) return 0;
  const h = Math.max(-1, altitude);
  let r = 1.02 / Math.tan((h + 10.3 / (h + 5.11)) * RAD) / 60;
  if (altitude < -1) r *= (altitude + 90) / 89;
  return r;
}

function sunEcliptic(d) {
  const w = 282.9404 + 4.70935e-5 * d;
  const M = wrap360(356.047 + 0.9856002585 * d);
  const e = 0.016709 - 1.151e-9 * d;
  const E = M + (e / RAD) * sinD(M) * (1 + e * cosD(M));
  const x = cosD(E) - e, y = Math.sqrt(1 - e * e) * sinD(E);
  return { lon: wrap360(Math.atan2(y, x) / RAD + w), lat: 0, dist: Math.hypot(x, y) * 23455, M, L: wrap360(M + w) };
}

function moonEcliptic(d, sun) {
  const N = 125.1228 - 0.0529538083 * d, i = 5.1454, w = 318.0634 + 0.1643573223 * d;
  const a = 60.2666, e = 0.0549, M = wrap360(115.3654 + 13.0649929509 * d);
  let E = M + (e / RAD) * sinD(M) * (1 + e * cosD(M));
  for (let k = 0; k < 5; k++) E -= (E - (e / RAD) * sinD(E) - M) / (1 - e * cosD(E));
  const xv = a * (cosD(E) - e), yv = a * Math.sqrt(1 - e * e) * sinD(E);
  const v = Math.atan2(yv, xv) / RAD, r = Math.hypot(xv, yv);
  const xh = r * (cosD(N) * cosD(v + w) - sinD(N) * sinD(v + w) * cosD(i));
  const yh = r * (sinD(N) * cosD(v + w) + cosD(N) * sinD(v + w) * cosD(i));
  const zh = r * sinD(v + w) * sinD(i);
  let lon = Math.atan2(yh, xh) / RAD, lat = Math.atan2(zh, Math.hypot(xh, yh)) / RAD, dist = r;
  const Ms = sun.M, Lm = M + w + N, D = Lm - sun.L, F = Lm - N;
  lon += -1.274 * sinD(M - 2 * D) + 0.658 * sinD(2 * D) - 0.186 * sinD(Ms) - 0.059 * sinD(2 * M - 2 * D)
    - 0.057 * sinD(M - 2 * D + Ms) + 0.053 * sinD(M + 2 * D) + 0.046 * sinD(2 * D - Ms) + 0.041 * sinD(M - Ms)
    - 0.035 * sinD(D) - 0.031 * sinD(M + Ms) - 0.015 * sinD(2 * F - 2 * D) + 0.011 * sinD(M - 4 * D);
  lat += -0.173 * sinD(F - 2 * D) - 0.055 * sinD(M - F - 2 * D) - 0.046 * sinD(M + F - 2 * D)
    + 0.033 * sinD(F + 2 * D) + 0.017 * sinD(2 * M + F);
  dist += -0.58 * cosD(M - 2 * D) - 0.46 * cosD(2 * D);
  return { lon: wrap360(lon), lat, dist };
}

function equatorial({ lon, lat }, obliquity) {
  const x = cosD(lon) * cosD(lat);
  const y = cosD(obliquity) * sinD(lon) * cosD(lat) - sinD(obliquity) * sinD(lat);
  const z = sinD(obliquity) * sinD(lon) * cosD(lat) + cosD(obliquity) * sinD(lat);
  return { ra: wrap360(Math.atan2(y, x) / RAD), dec: Math.atan2(z, Math.hypot(x, y)) / RAD };
}

function energySky(latitude, longitude, ms) {
  const jd = ms / 86400000 + 2440587.5;
  const d = jd - 2451543.5;  // days from 2000 Jan 0.0, the formulas' epoch
  const obliquity = 23.4393 - 3.563e-7 * d;
  const sidereal = wrap360(280.46061837 + 360.98564736629 * (jd - 2451545)) + longitude;

  const sunEcl = sunEcliptic(d);
  const moonEcl = moonEcliptic(d, sunEcl);

  function position({ ra, dec }, parallax = 0) {
    let hourAngle = wrap360(sidereal - ra + 180) - 180;
    if (parallax) {
      // Seen from the ground, not the Earth's centre (matters for the Moon only).
      const sp = sinD(parallax);
      const shift = Math.atan2(-cosD(latitude) * sp * sinD(hourAngle), cosD(dec) - cosD(latitude) * sp * cosD(hourAngle)) / RAD;
      dec = Math.atan2((sinD(dec) - sinD(latitude) * sp) * cosD(shift), cosD(dec) - cosD(latitude) * sp * cosD(hourAngle)) / RAD;
      hourAngle -= shift;
    }
    const sinAlt = sinD(latitude) * sinD(dec) + cosD(latitude) * cosD(dec) * cosD(hourAngle);
    const altitude = Math.asin(Math.max(-1, Math.min(1, sinAlt))) / RAD;
    const azimuth = wrap360(Math.atan2(sinD(hourAngle), cosD(hourAngle) * sinD(latitude) - Math.tan(dec * RAD) * cosD(latitude)) / RAD + 180);
    // Project the visible arc from east to west. A circumpolar body uses a full rotation.
    // -0.83° accounts for typical horizon refraction and the radius of the Sun or Moon.
    const horizon = (sinD(-0.83) - sinD(latitude) * sinD(dec)) / Math.max(1e-9, cosD(latitude) * cosD(dec));
    const halfArc = Math.max(1, Math.acos(Math.max(-1, Math.min(1, horizon))) / RAD);
    const progress = Math.max(0, Math.min(1, (hourAngle / halfArc + 1) / 2));
    return { progress, altitude: altitude + refraction(altitude), geometric: altitude, azimuth };
  }

  const sun = position(equatorial(sunEcl, obliquity));
  const moon = position(equatorial(moonEcl, obliquity), Math.asin(1 / moonEcl.dist) / RAD);

  // Project the direction to the Sun onto the Moon's disk, relative to the local vertical.
  const dAz = (sun.azimuth - moon.azimuth) * RAD;
  const sa = sun.geometric * RAD, ma = moon.geometric * RAD;
  const right = Math.cos(sa) * Math.sin(dAz);
  const up = Math.sin(sa) * Math.cos(ma) - Math.cos(sa) * Math.sin(ma) * Math.cos(dAz);
  const elongation = Math.acos(cosD(moonEcl.lon - sunEcl.lon) * cosD(moonEcl.lat));
  const phaseAngle = Math.atan2(Math.sin(elongation), moonEcl.dist / 23455 - Math.cos(elongation));
  const round = (x, n) => Math.round(x * 10 ** n) / 10 ** n;
  // How the starry sky stands for the 3D scene: J2000 directions turned to the local horizon (north, west, up), nine
  // numbers column by column. Precession, a fraction of a degree since 2000, is left out.
  const L = sidereal * RAD, sl = Math.sin(L), cl = Math.cos(L), sp = sinD(latitude), cp = cosD(latitude);
  const horizon = [-sp * cl, sl, cp * cl, -sp * sl, -cl, cp * sl, cp, 0, sp].map((v) => round(v, 5));
  return {
    horizon,
    sun: { progress: round(sun.progress, 5), altitude: round(sun.altitude, 3) },
    moon: {
      progress: round(moon.progress, 5), altitude: round(moon.altitude, 3),
      tilt: round(Math.atan2(-up, right) / RAD, 2),
      illuminated: round((1 + Math.cos(phaseAngle)) / 2, 5),
    },
  };
}

// Expected solar generation (PVWatts v8 / Perez 1990 / Sandia cell temp / physical glass reflectance)
// and Open-Meteo weather forecast shaping. Ported directly from FiveArnhemCorner's solar.py & weather.py.

const SOLAR_ALBEDO = 0.2;
const SOLAR_GAMMA = -0.0037;
const SOLAR_SAPM_A = -3.344;
const SOLAR_SAPM_B = -0.0594;
const SOLAR_SAPM_DT = 3.0;
const SOLAR_INV_EFF = 0.96;
const SOLAR_INV_EFF_REF = 0.9637;
const SOLAR_GLASS_N = 1.526;
const SOLAR_GLASS_K = 4.0;
const SOLAR_GLASS_L = 0.002;
const SOLAR_COS_85 = Math.cos((85 * Math.PI) / 180);
const SOLAR_DEG = 180 / Math.PI;
const SOLAR_RAD = Math.PI / 180;
const SOLAR_WIND_TO_MS = { mph: 0.44704, kmh: 1 / 3.6, "km/h": 1 / 3.6, ms: 1.0, "m/s": 1.0 };
const SOLAR_WIND_LABELS = { mph: "mph", kmh: "km/h", ms: "m/s" };

const SOLAR_EPS_EDGES = [1.065, 1.23, 1.5, 1.95, 2.8, 4.5, 6.2];
const SOLAR_PEREZ_F1 = [
  [-0.0083117, 0.5877285, -0.0620636], [0.1299457, 0.6825954, -0.1513752],
  [0.3296958, 0.4868735, -0.2210958], [0.5682053, 0.1874525, -0.295129],
  [0.873028, -0.3920403, -0.3616149], [1.1326077, -1.2367284, -0.4118494],
  [1.0601591, -1.5999137, -0.3589221], [0.677747, -0.3272588, -0.2504286],
];
const SOLAR_PEREZ_F2 = [
  [-0.0596012, 0.0721249, -0.0220216], [-0.0189325, 0.065965, -0.0288748],
  [0.055414, -0.0639588, -0.0260542], [0.1088631, -0.1519229, -0.0139754],
  [0.2255647, -0.4620442, 0.0012448], [0.2877813, -0.8230357, 0.0558651],
  [0.2642124, -1.127234, 0.1310694], [0.1561313, -1.3765031, 0.2506212],
];

const WMO_CODES = {
  0: ["Clear", "clear"], 1: ["Mostly clear", "clear"], 2: ["Partly cloudy", "partly"], 3: ["Overcast", "cloud"],
  45: ["Fog", "fog"], 48: ["Freezing fog", "fog"],
  51: ["Light drizzle", "drizzle"], 53: ["Drizzle", "drizzle"], 55: ["Heavy drizzle", "drizzle"],
  56: ["Freezing drizzle", "sleet"], 57: ["Freezing drizzle", "sleet"],
  61: ["Light rain", "rain-light"], 63: ["Rain", "rain"], 65: ["Heavy rain", "rain-heavy"],
  66: ["Freezing rain", "sleet"], 67: ["Freezing rain", "sleet"],
  71: ["Light snow", "snow"], 73: ["Snow", "snow"], 75: ["Heavy snow", "snow"], 77: ["Snow grains", "snow"],
  80: ["Light showers", "rain-light"], 81: ["Showers", "rain"], 82: ["Heavy showers", "rain-heavy"],
  85: ["Snow showers", "snow"], 86: ["Heavy snow showers", "snow"],
  95: ["Thunderstorm", "thunder"], 96: ["Thunderstorm, hail", "thunder"], 99: ["Thunderstorm, hail", "thunder"],
};
const HA_WX_TO_ICON = {
  sunny: ["Clear", "clear"], "clear-night": ["Clear", "clear"], partlycloudy: ["Partly cloudy", "partly"],
  cloudy: ["Overcast", "cloud"], fog: ["Fog", "fog"], rainy: ["Rain", "rain"], pouring: ["Heavy rain", "rain-heavy"],
  snowy: ["Snow", "snow"], "snowy-rainy": ["Sleet", "sleet"], hail: ["Hail", "sleet"],
  lightning: ["Thunderstorm", "thunder"], "lightning-rainy": ["Thunderstorm", "thunder"],
  windy: ["Windy", "partly"], "windy-variant": ["Windy", "cloud"], exceptional: ["Weather", "cloud"],
};
const SOLAR_COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast";
const OPEN_METEO_TTL = 15 * 60 * 1000;
const OPEN_METEO_CACHE = new Map();

const solarMod = (x, m) => ((x % m) + m) % m;
const solarNum = (v, fallback = null) => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
const solarRound = (v, digits = 0) => {
  const n = solarNum(v);
  if (n === null) return null;
  if (digits === 0) return Math.round(n);
  const f = 10 ** digits;
  return Math.round(n * f) / f;
};
const solarCompass = (deg) => (typeof deg === "number" && Number.isFinite(deg) ? SOLAR_COMPASS[solarMod(Math.round(deg / 45), 8)] : null);
const describeWmo = (code) => (typeof code === "number" && WMO_CODES[code] ? WMO_CODES[code] : ["", "cloud"]);

// Tilt takes degrees (0..90) or a roof pitch such as "4/12".
function parseTilt(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : NaN;
  const text = String(value ?? "").trim();
  const pitch = /^(\d+(?:\.\d+)?)\s*\/\s*12$/.exec(text);
  if (pitch) return Math.atan(Number(pitch[1]) / 12) * SOLAR_DEG;
  const cleaned = text.replace(/°/g, "").trim();
  return cleaned === "" ? NaN : Number(cleaned);
}

function normalizeSolarArrays(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (let i = 0; i < raw.length; i++) {
    const a = raw[i];
    if (!a || typeof a !== "object") continue;
    const size = Number(a.size);
    const tilt = parseTilt(a.tilt ?? a.pitch ?? 30);
    const azimuth = Number(a.azimuth ?? a.facing ?? 180);
    const dc_ac = Number(a.dc_ac ?? 1.2);
    const losses = Number(a.losses ?? 14);
    if (!(size > 0) || !(tilt >= 0 && tilt <= 90) || !Number.isFinite(azimuth)) continue;
    out.push({
      name: String(a.name || `Array ${i + 1}`).trim() || `Array ${i + 1}`,
      size,
      tilt,
      azimuth: solarMod(azimuth, 360),
      dc_ac: Number.isFinite(dc_ac) && dc_ac >= 0.1 && dc_ac <= 3 ? dc_ac : 1.2,
      losses: Number.isFinite(losses) && losses >= 0 && losses <= 99 ? losses : 14,
    });
  }
  return out;
}

// NOAA solar position equations: (zenith, compass azimuth) in degrees at epoch seconds.
function solarSunPosition(latitude, longitude, tsSec) {
  const t = (tsSec / 86400 + 2440587.5 - 2451545) / 36525;
  const l0 = solarMod(280.46646 + t * (36000.76983 + t * 0.0003032), 360);
  const m = (357.52911 + t * (35999.05029 - 0.0001537 * t)) * SOLAR_RAD;
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const c = Math.sin(m) * (1.914602 - t * (0.004817 + 0.000014 * t))
    + Math.sin(2 * m) * (0.019993 - 0.000101 * t)
    + Math.sin(3 * m) * 0.000289;
  const omega = (125.04 - 1934.136 * t) * SOLAR_RAD;
  const lam = (l0 + c - 0.00569 - 0.00478 * Math.sin(omega)) * SOLAR_RAD;
  const eps = (23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60
    + 0.00256 * Math.cos(omega)) * SOLAR_RAD;
  const decl = Math.asin(Math.sin(eps) * Math.sin(lam));
  const y = Math.tan(eps / 2) ** 2;
  const l0r = l0 * SOLAR_RAD;
  const eot = 4 * SOLAR_DEG * (
    y * Math.sin(2 * l0r) - 2 * e * Math.sin(m) + 4 * e * y * Math.sin(m) * Math.cos(2 * l0r)
    - 0.5 * y * y * Math.sin(4 * l0r) - 1.25 * e * e * Math.sin(2 * m)
  );
  const solarMinutes = solarMod((solarMod(tsSec, 86400) / 60) + eot + 4 * longitude, 1440);
  const ha = (solarMinutes / 4 - 180) * SOLAR_RAD;
  const lat = latitude * SOLAR_RAD;
  const cosZ = Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(ha);
  const zenith = Math.acos(Math.max(-1, Math.min(1, cosZ))) * SOLAR_DEG;
  const azimuth = solarMod(
    Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(lat) - Math.tan(decl) * Math.cos(lat)) * SOLAR_DEG + 180,
    360,
  );
  return [zenith, azimuth];
}

function solarPerezParts(tilt, dhi, dni, zenith, cosAoi, dayOfYear) {
  if (dhi <= 0) return [0, 0, 0];
  const z = zenith * SOLAR_RAD;
  const i0 = 1367 * (1 + 0.033 * Math.cos((2 * Math.PI * dayOfYear) / 365));
  const airmass = 1 / (Math.cos(z) + 0.50572 * (96.07995 - zenith) ** -1.6364);
  const z3 = 1.041 * z * z * z;
  const eps = ((dhi + dni) / dhi + z3) / (1 + z3);
  const delta = (dhi * airmass) / i0;
  let k = 0;
  while (k < SOLAR_EPS_EDGES.length && eps >= SOLAR_EPS_EDGES[k]) k++;
  const [f11, f12, f13] = SOLAR_PEREZ_F1[k];
  const [f21, f22, f23] = SOLAR_PEREZ_F2[k];
  const f1 = Math.max(0, f11 + f12 * delta + f13 * z);
  const f2 = f21 + f22 * delta + f23 * z;
  const t = tilt * SOLAR_RAD;
  return [
    (dhi * (1 - f1) * (1 + Math.cos(t))) / 2,
    (dhi * f1 * Math.max(0, cosAoi)) / Math.max(SOLAR_COS_85, Math.cos(z)),
    dhi * f2 * Math.sin(t),
  ];
}

function solarGlass(aoi) {
  if (aoi >= 90) return 0;
  if (aoi < 1e-3) return 1;
  const th = aoi * SOLAR_RAD;
  const thr = Math.asin(Math.sin(th) / SOLAR_GLASS_N);
  const tau = Math.exp((-SOLAR_GLASS_K * SOLAR_GLASS_L) / Math.cos(thr)) * (
    1 - 0.5 * ((Math.sin(thr - th) / Math.sin(thr + th)) ** 2 + (Math.tan(thr - th) / Math.tan(thr + th)) ** 2)
  );
  const tau0 = Math.exp(-SOLAR_GLASS_K * SOLAR_GLASS_L) * (1 - ((SOLAR_GLASS_N - 1) / (SOLAR_GLASS_N + 1)) ** 2);
  return tau / tau0;
}

function solarLight(a, h, zenith, azimuth, dayOfYear) {
  const ghi = Math.max(0, h.ghi);
  const tilt = a.tilt * SOLAR_RAD;
  const ground = (ghi * SOLAR_ALBEDO * (1 - Math.cos(tilt))) / 2;
  const dhi = Math.min(Math.max(0, h.dhi), ghi);
  if (zenith >= 90) return [0, 0, (ghi * (1 + Math.cos(tilt))) / 2 + ground];
  const cosZ = Math.cos(zenith * SOLAR_RAD);
  const dni = Math.min(Math.max(0, h.dni), cosZ > 0.01 ? (ghi - dhi) / cosZ : 0);
  const cosAoi = cosZ * Math.cos(tilt)
    + Math.sin(zenith * SOLAR_RAD) * Math.sin(tilt) * Math.cos((azimuth - a.azimuth) * SOLAR_RAD);
  const beam = dni * Math.max(0, cosAoi);
  const [even, rawRing, band] = solarPerezParts(a.tilt, dhi, dni, zenith, cosAoi, dayOfYear);
  const sky = Math.max(0, even + rawRing + band);
  const ring = Math.min(Math.max(0, rawRing), sky);
  const aoi = Math.acos(Math.max(-1, Math.min(1, cosAoi))) * SOLAR_DEG;
  return [beam + ring, beam * solarGlass(aoi) + ring, sky - ring + ground];
}

function solarAc(a, h, poa, effective) {
  const cell = poa * Math.exp(SOLAR_SAPM_A + SOLAR_SAPM_B * Math.max(0, h.wind)) + h.temp + (poa / 1000) * SOLAR_SAPM_DT;
  const size = a.size * 1000;
  const dc = size * (effective / 1000) * (1 + SOLAR_GAMMA * (cell - 25)) * (1 - a.losses / 100);
  if (dc <= 0) return 0;
  const acMax = size / a.dc_ac;
  const zeta = dc / (acMax / SOLAR_INV_EFF);
  const eff = (SOLAR_INV_EFF / SOLAR_INV_EFF_REF) * (-0.0162 * zeta - 0.0059 / zeta + 0.9858);
  return Math.max(0, Math.min(eff * dc, acMax));
}

function solarArrayWatts(a, h, zenith, azimuth, dayOfYear) {
  if (Math.max(0, h.ghi) <= 0 || a.size <= 0) return 0;
  const [poaDirect, cellsDirect, rest] = solarLight(a, h, zenith, azimuth, dayOfYear);
  return solarAc(a, h, poaDirect + rest, cellsDirect + rest);
}

function utcDayOfYear(tsSec) {
  const d = new Date(tsSec * 1000);
  return Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000) + 1;
}

function solarEstimate(arrays, latitude, longitude, hours) {
  const out = arrays.map(() => []);
  for (const h of hours) {
    const mid = h.end - 1800;
    const [zenith, azimuth] = solarSunPosition(latitude, longitude, mid);
    const doy = utcDayOfYear(mid);
    for (let i = 0; i < arrays.length; i++) {
      out[i].push(h.ghi > 0 ? solarArrayWatts(arrays[i], h, zenith, azimuth, doy) : 0);
    }
  }
  return out;
}

function solarWattsAt(points, tsSec) {
  if (!points?.length || tsSec < points[0][0] - 1800 || tsSec > points[points.length - 1][0] + 1800) return null;
  let lo = 0, hi = points.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (points[mid][0] <= tsSec) lo = mid + 1; else hi = mid;
  }
  if (lo === 0) return Number(points[0][1]);
  if (lo === points.length) return Number(points[points.length - 1][1]);
  const [t0, w0] = points[lo - 1], [t1, w1] = points[lo];
  return t1 > t0 ? w0 + ((w1 - w0) * (tsSec - t0)) / (t1 - t0) : Number(w0);
}

// Convert Open-Meteo's local "YYYY-MM-DDTHH:MM" string in `timeZone` to epoch seconds, handling DST accurately.
function parseZoneIso(iso, timeZone, fallbackOffsetSec = 0) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(String(iso || ""));
  if (!m) return NaN;
  const [, yr, mo, da, hr, mi, sc = "0"] = m;
  const utcGuess = Date.UTC(Number(yr), Number(mo) - 1, Number(da), Number(hr), Number(mi), Number(sc));
  if (timeZone) {
    try {
      const fmt = new Intl.DateTimeFormat("en-US", {
        timeZone, hour12: false, year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", second: "2-digit",
      });
      const offsetAt = (ms) => {
        const parts = Object.fromEntries(fmt.formatToParts(new Date(ms)).map((p) => [p.type, p.value]));
        const h = Number(parts.hour) % 24;
        return Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), h, Number(parts.minute), Number(parts.second)) - ms;
      };
      const off1 = offsetAt(utcGuess);
      const off2 = offsetAt(utcGuess - off1);
      return (utcGuess - off2) / 1000;
    } catch { /* fall back to utc_offset_seconds */ }
  }
  return (utcGuess / 1000) - (fallbackOffsetSec || 0);
}

function dateYmdAdd(ymd, deltaDays) {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

function ymdPartsDate(ymd) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

// Build the full weather + solar forecast view matching FiveArnhemCorner's weather.py.
function buildWeatherForecast(raw, { windUnit = "kmh", arrays = [], latitude, longitude, panelsLatitude, panelsLongitude } = {}) {
  const tz = raw?.timezone || "";
  const utcOffset = solarNum(raw?.utc_offset_seconds, 0) || 0;
  const cur = raw?.current || {};
  const nowStr = String(cur.time || "");
  const code = cur.weather_code;
  const [text, icon] = describeWmo(code);
  const current = {
    temperature: solarRound(cur.temperature_2m, 1),
    feelsLike: solarRound(cur.apparent_temperature),
    humidity: solarRound(cur.relative_humidity_2m),
    wind: solarRound(cur.wind_speed_10m),
    gusts: solarRound(cur.wind_gusts_10m),
    windFrom: solarCompass(cur.wind_direction_10m),
    precipitation: solarRound(cur.precipitation, 1),
    code, text, icon, day: cur.is_day !== 0,
  };

  const hourly = raw?.hourly || {};
  const times = Array.isArray(hourly.time) ? hourly.time : [];
  const thisHour = nowStr.slice(0, 13);
  let startIdx = 0;
  if (thisHour) {
    startIdx = times.findIndex((t) => String(t).slice(0, 13) >= thisHour);
    if (startIdx < 0) startIdx = times.length;
  }
  const hours = [];
  for (let i = startIdx; i < Math.min(startIdx + 12, times.length); i++) {
    const tStr = String(times[i]);
    const hcode = hourly.weather_code?.[i];
    hours.push({
      time: tStr.slice(11, 16),
      epoch: parseZoneIso(tStr, tz, utcOffset),
      temperature: solarRound(hourly.temperature_2m?.[i]),
      rain: solarRound(hourly.precipitation_probability?.[i]),
      code: hcode,
      icon: describeWmo(hcode)[1],
      day: hourly.is_day?.[i] !== 0,
    });
  }

  const daily = raw?.daily || {};
  const today = nowStr.slice(0, 10) || new Date().toISOString().slice(0, 10);
  const shortDay = new Intl.DateTimeFormat([], { weekday: "short" });
  const longWeekday = new Intl.DateTimeFormat([], { weekday: "long" });
  const shortMon = new Intl.DateTimeFormat([], { month: "short" });

  const allDays = [];
  const precipSum = {};
  const dailyTimes = Array.isArray(daily.time) ? daily.time : [];
  for (let i = 0; i < dailyTimes.length; i++) {
    const dStr = String(dailyTimes[i]);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dStr)) continue;
    const dcode = daily.weather_code?.[i];
    const [dtext, dicon] = describeWmo(dcode);
    const dt = ymdPartsDate(dStr);
    const sr = String(daily.sunrise?.[i] || "").slice(11, 16) || null;
    const ss = String(daily.sunset?.[i] || "").slice(11, 16) || null;
    precipSum[dStr] = solarRound(daily.precipitation_sum?.[i], 1);
    allDays.push({
      date: dStr,
      label: dStr === today ? "Today" : shortDay.format(dt),
      high: solarRound(daily.temperature_2m_max?.[i]),
      low: solarRound(daily.temperature_2m_min?.[i]),
      rain: solarRound(daily.precipitation_probability_max?.[i]),
      code: dcode, text: dtext, icon: dicon,
      sunrise: sr, sunset: ss,
      sunriseEpoch: sr ? parseZoneIso(`${dStr}T${sr}`, tz, utcOffset) : NaN,
      sunsetEpoch: ss ? parseZoneIso(`${dStr}T${ss}`, tz, utcOffset) : NaN,
    });
  }
  const days = allDays.filter((d) => d.date >= today).slice(0, 6);

  // Day pages: 3 days back to 1 day ahead, each with hourly sky = [epoch, cloudCover%, icon, isDay].
  const byDate = Object.fromEntries(allDays.map((d) => [d.date, d]));
  const skyByDay = {};
  const stamps = [];
  for (let i = 0; i < times.length; i++) {
    const tStr = String(times[i]);
    const at = parseZoneIso(tStr, tz, utcOffset);
    stamps.push(Number.isFinite(at) ? Math.round(at) : null);
    if (!Number.isFinite(at)) continue;
    const dKey = tStr.slice(0, 10);
    const hcode = hourly.weather_code?.[i];
    (skyByDay[dKey] ??= []).push([
      Math.round(at),
      solarRound(hourly.cloud_cover?.[i]),
      describeWmo(hcode)[1],
      hourly.is_day?.[i] === 0 ? 0 : 1,
    ]);
  }

  const dayPages = [];
  for (let k = -3; k <= 1; k++) {
    const key = dateYmdAdd(today, k);
    const d = byDate[key];
    if (!d) continue;
    const dt = ymdPartsDate(key);
    const label = k === 0 ? "Today" : k === -1 ? "Yesterday" : k === 1 ? "Tomorrow" : longWeekday.format(dt);
    const long = `${shortDay.format(dt)} ${dt.getDate()} ${shortMon.format(dt)}`;
    dayPages.push({ ...d, label, long, offset: k, precip: precipSum[key] ?? null, sky: skyByDay[key] || [] });
  }

  // Solar forecast (PVWatts model) when arrays are configured.
  const normArrays = normalizeSolarArrays(arrays);
  const pLat = panelsLatitude ?? latitude ?? raw?.latitude;
  const pLon = panelsLongitude ?? longitude ?? raw?.longitude;
  let solar = null;
  if (normArrays.length && Number.isFinite(pLat) && Number.isFinite(pLon)) {
    const toMs = SOLAR_WIND_TO_MS[windUnit] ?? 1.0;
    const rows = [];
    for (let i = 0; i < times.length; i++) {
      const ghi = solarNum(hourly.shortwave_radiation?.[i]);
      const end = stamps[i];
      if (ghi === null || end === null) continue;
      const dni = solarNum(hourly.direct_normal_irradiance?.[i], 0) || 0;
      const dhi = solarNum(hourly.diffuse_radiation?.[i], ghi);
      const temp = solarNum(hourly.temperature_2m?.[i], 10);
      const wind = (solarNum(hourly.wind_speed_10m?.[i], 0) || 0) * toMs;
      // Local date of the hour's midpoint (30 min before end).
      const tStr = String(times[i]);
      const hr = Number(tStr.slice(11, 13));
      const dayKey = hr === 0 ? dateYmdAdd(tStr.slice(0, 10), -1) : tStr.slice(0, 10);
      rows.push({ dayKey, hour: { end, ghi, dni, dhi, temp, wind } });
    }
    if (rows.length) {
      const perArray = solarEstimate(normArrays, pLat, pLon, rows.map((r) => r.hour));
      const dayTotals = {};
      const allPoints = [];
      for (let i = 0; i < rows.length; i++) {
        let total = 0;
        for (const w of perArray) total += w[i];
        const dk = rows[i].dayKey;
        dayTotals[dk] = (dayTotals[dk] || 0) + total / 1000;
        allPoints.push([Math.round(rows[i].hour.end - 1800), Math.round(total), dk]);
      }
      const roundedDays = Object.fromEntries(Object.entries(dayTotals).map(([k, v]) => [k, solarRound(v, 1)]));
      for (const d of days) d.solar = roundedDays[d.date] ?? null;
      for (const p of dayPages) p.solar = roundedDays[p.date] ?? null;
      solar = {
        size: solarRound(normArrays.reduce((s, a) => s + a.size, 0), 2),
        days: roundedDays,
        points: allPoints, // [epochSec, watts, localDate]
      };
    }
  }

  // Ahead series for Trend charts (past now -> dashed forecast line).
  const ahead = {};
  const aheadMap = [
    ["temperature", "temperature_2m"],
    ["feelsLike", "apparent_temperature"],
    ["humidity", "relative_humidity_2m"],
    ["wind", "wind_speed_10m"],
    ["cloud", "cloud_cover"],
  ];
  let aheadUntil = 0;
  for (const [name, field] of aheadMap) {
    const col = hourly[field] || [];
    const pts = [];
    for (let i = 0; i < stamps.length; i++) {
      const ts = stamps[i], v = solarNum(col[i]);
      if (ts !== null && v !== null) {
        pts.push([ts, v]);
        if (ts > aheadUntil) aheadUntil = ts;
      }
    }
    if (pts.length) ahead[name] = pts;
  }
  if (solar?.points?.length) {
    ahead.solar = solar.points.map(([t, w]) => [t, w]);
    const lastT = solar.points[solar.points.length - 1][0];
    if (lastT > aheadUntil) aheadUntil = lastT;
  }

  return {
    source: "open-meteo",
    timezone: tz,
    utcOffset,
    current,
    hours,
    days,
    dayPages,
    windUnit: SOLAR_WIND_LABELS[windUnit] || windUnit,
    solar,
    ahead,
    aheadUntil: aheadUntil || null,
  };
}

async function fetchOpenMeteoForecast({ latitude, longitude, panelsLatitude, panelsLongitude, arrays = [], windUnit = "kmh", tempUnit = "C" }) {
  const lat = Number(panelsLatitude ?? latitude);
  const lon = Number(panelsLongitude ?? longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) throw new Error("Location not set");
  const normArrays = normalizeSolarArrays(arrays);
  const hasArrays = normArrays.length > 0;
  const omWind = windUnit === "mph" ? "mph" : windUnit === "ms" || windUnit === "m/s" ? "ms" : "kmh";
  const key = `${lat.toFixed(2)},${lon.toFixed(2)}|${hasArrays ? 1 : 0}|${omWind}|${tempUnit}`;
  const cached = OPEN_METEO_CACHE.get(key);
  if (cached?.raw && Date.now() - cached.at < OPEN_METEO_TTL) {
    return buildWeatherForecast(cached.raw, { windUnit: omWind, arrays: normArrays, latitude, longitude, panelsLatitude, panelsLongitude });
  }
  if (cached?.promise) {
    const raw = await cached.promise;
    return buildWeatherForecast(raw, { windUnit: omWind, arrays: normArrays, latitude, longitude, panelsLatitude, panelsLongitude });
  }
  const hourlyFields = [
    "temperature_2m", "precipitation_probability", "weather_code", "is_day",
    "cloud_cover", "apparent_temperature", "relative_humidity_2m", "wind_speed_10m",
    ...(hasArrays ? ["shortwave_radiation", "direct_normal_irradiance", "diffuse_radiation"] : []),
  ].join(",");
  const params = new URLSearchParams({
    latitude: lat.toFixed(2),
    longitude: lon.toFixed(2),
    current: "temperature_2m,apparent_temperature,relative_humidity_2m,is_day,weather_code,precipitation,wind_speed_10m,wind_gusts_10m,wind_direction_10m",
    hourly: hourlyFields,
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,sunrise,sunset",
    timezone: "auto",
    forecast_days: "16",
    past_days: "3",
    wind_speed_unit: omWind,
  });
  const promise = fetch(`${OPEN_METEO_URL}?${params}`)
    .then(async (r) => {
      if (!r.ok) throw new Error(`Open-Meteo answered ${r.status}`);
      return r.json();
    })
    .then((raw) => {
      OPEN_METEO_CACHE.set(key, { raw, at: Date.now() });
      return raw;
    })
    .catch((err) => {
      OPEN_METEO_CACHE.delete(key);
      throw err;
    });
  OPEN_METEO_CACHE.set(key, { promise, at: Date.now() });
  const raw = await promise;
  return buildWeatherForecast(raw, { windUnit: omWind, arrays: normArrays, latitude, longitude, panelsLatitude, panelsLongitude });
}

// Offline/fallback weather builder from Home Assistant's weather entity + weather.get_forecasts.
async function buildHaWeatherFallback(hass, weatherEntity) {
  const s = weatherEntity && hass?.states?.[weatherEntity];
  if (!s) return null;
  const attrs = s.attributes || {};
  const [text, icon] = HA_WX_TO_ICON[s.state] || [s.state || "Weather", "cloud"];
  const isF = /F/i.test(attrs.temperature_unit || hass.config?.unit_system?.temperature || "");
  const toC = (v) => (typeof v === "number" && Number.isFinite(v) ? (isF ? ((v - 32) * 5) / 9 : v) : null);
  const current = {
    temperature: solarRound(toC(attrs.temperature), 1),
    feelsLike: solarRound(toC(attrs.apparent_temperature)),
    humidity: solarRound(attrs.humidity),
    wind: solarRound(attrs.wind_speed),
    gusts: solarRound(attrs.wind_gust_speed),
    windFrom: solarCompass(attrs.wind_bearing),
    precipitation: null,
    code: null, text, icon, day: s.state !== "clear-night",
  };
  const callForecast = async (type) => {
    try {
      const res = await hass.callWS({
        type: "call_service", domain: "weather", service: "get_forecasts",
        service_data: { type }, target: { entity_id: weatherEntity }, return_response: true,
      });
      return res?.response?.[weatherEntity]?.forecast || [];
    } catch { return []; }
  };
  const [hourlyList, dailyList] = await Promise.all([callForecast("hourly"), callForecast("daily")]);
  const hours = hourlyList.slice(0, 12).map((item) => {
    const dt = new Date(item.datetime);
    const [, ic] = HA_WX_TO_ICON[item.condition] || ["", "cloud"];
    return {
      time: `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`,
      epoch: Math.round(dt.getTime() / 1000),
      temperature: solarRound(toC(item.temperature)),
      rain: solarRound(item.precipitation_probability),
      code: null, icon: ic, day: item.condition !== "clear-night",
    };
  });
  const shortDay = new Intl.DateTimeFormat([], { weekday: "short" });
  const today = new Date();
  const todayYmd = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const days = dailyList.slice(0, 6).map((item) => {
    const dt = new Date(item.datetime);
    const ymd = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
    const [tx, ic] = HA_WX_TO_ICON[item.condition] || ["", "cloud"];
    return {
      date: ymd, label: ymd === todayYmd ? "Today" : shortDay.format(dt),
      high: solarRound(toC(item.temperature)), low: solarRound(toC(item.templow)),
      rain: solarRound(item.precipitation_probability), code: null, text: tx, icon: ic,
      sunrise: null, sunset: null, sunriseEpoch: NaN, sunsetEpoch: NaN, solar: null,
    };
  });
  return {
    source: "ha",
    timezone: "", utcOffset: 0,
    current, hours, days, dayPages: [],
    windUnit: attrs.wind_speed_unit || "km/h",
    solar: null, ahead: {}, aheadUntil: null,
  };
}

// Weather drawn with WebGL on a canvas of its own over the picture: the snow, the rain and the clouds. The svg's own
// weather is moved by CSS, and every frame of it made the browser paint the picture again under each raindrop, flake
// or cloud; a layer here is one draw call a frame and no script per drop.
//
// A layer comes and goes with a fade, draws only while the picture may move, at most at its own rate (none: drawn
// once and held still), and once more when it stops. A subclass builds its program (build), puts its canvas in place
// (attach), sizes it (fit), says what a still frame shows (look) and draws a frame (paint).

// How hard the wind blows the rain, the drops and the snow sideways: 0 in a breeze, 1 (or −1, to the left) in a gale. wind:
// { speed (m/s), from (degrees) }; a westerly blows to the right.
function windPush(wind) {
  if (!wind || !Number.isFinite(wind.speed)) return 0;
  const strength = Math.min(1, Math.max(0, (wind.speed - 4) / 14));
  return Math.round((Math.sin((wind.from ?? 270) * Math.PI / 180) > 0 ? -1 : 1) * strength * 10) / 10;
}

// A new wind is eased to, not jumped to: the snow, the rain and the clouds move on at its pace over a few seconds.
// The ease's time constant (s).
const WIND_EASE = 2.5;

// How far past a gale the wind is: 0 up to about 45 km/h, 1 from about 90 km/h (a storm), where snow turns to a
// blizzard. Gusts (wind.gust, m/s, when the weather gives them) count for a little.
function windStorm(wind) {
  if (!wind || !Number.isFinite(wind.speed)) return 0;
  const gust = Number.isFinite(wind.gust) ? Math.max(0, wind.gust - wind.speed) : 0;
  const k = Math.min(1, Math.max(0, (wind.speed + .3 * gust - 12.5) / 12.5));
  return Math.round(k * k * (3 - 2 * k) * 10) / 10;
}

// How gusty the wind is, from the gusts over its mean speed: 0 (steady, or no gusts given) to 1 (8 m/s or more over).
function windGusts(wind) {
  if (!wind || !Number.isFinite(wind.speed) || !Number.isFinite(wind.gust)) return 0;
  return Math.round(Math.min(1, Math.max(0, (wind.gust - wind.speed) / 8)) * 10) / 10;
}

class GpuLayer {
  constructor(view, fade) {
    this.view = view;
    this.svg = view.svg;
    this.fadeTime = fade;
    this.raf = this.wait = 0;
    this.fade = 0;
    this.target = 0;
    this.fadeAt = 0;
    const canvas = this.canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:absolute;pointer-events:none;visibility:hidden";
    const gl = this.gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    if (!gl || !this.build(gl)) { this.failed = true; gl?.getExtension("WEBGL_lose_context")?.loseContext(); return; }
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      if (this.dead) return;  // let go of on purpose (see destroy)
      this.destroy();
      this.lost();
    });
    this.frame = (now) => {
      this.raf = 0;
      const start = performance.now();
      this.draw(now);
      if (this.running()) this.next(start);
    };
    this.resizer = typeof ResizeObserver === "function" ? new ResizeObserver(() => this.place()) : null;
  }

  program(vertex, fragment, uniforms) {
    const gl = this.gl, program = compileProgram(gl, vertex, fragment);
    if (!program) return null;
    gl.useProgram(program);
    this.u = Object.fromEntries(uniforms.map((n) => [n, gl.getUniformLocation(program, n)]));
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    return program;
  }

  // Frames a second while the picture moves: on High every screen refresh, else the pulses' rate. 0: held still.
  fps() { return this.level === "high" ? Infinity : 30; }
  lost() {}  // the GPU took the context back
  gone() {}  // faded away
  look() { return ""; }  // what a still frame shows, past the fade and the size: drawn again only when it changes

  show(on, level) {
    if (this.failed) return;
    const relevel = this.level !== undefined && level !== this.level;
    this.level = level;
    if (relevel) this.place();  // a new density cap
    const target = on ? 1 : 0;
    if (target !== this.target) {
      this.target = target;
      this.fadeFrom = this.fade;
      // still (off screen, Reduce Motion or held still), it comes or goes at once
      this.fadeAt = this.view.pulsesRun() && this.fps() ? performance.now() : 0;
      if (!this.fadeAt) this.fade = target;
    }
    if (on && !this.canvas.isConnected) {
      this.attach();
      this.resizer?.observe(this.svg);
      this.width = 0;
      this.place();
    }
    this.sync();
  }

  place() {
    if (this.failed || !this.canvas.isConnected) return;
    const size = this.fit();
    if (!size || !size.w || !size.h || (size.w === this.canvas.width && size.h === this.canvas.height && this.width)) return;
    this.canvas.width = this.width = size.w;
    this.canvas.height = size.h;
    this.gl.viewport(0, 0, size.w, size.h);
    this.drawn = null;
    this.draw(performance.now());
  }

  running() {
    return !this.failed && this.fps() > 0 && this.view.pulsesRun() && (this.target > 0 || this.fade > 0);
  }

  // At once at every refresh, else on a timer (so the page is not woken every screen refresh).
  next(drawnAt) {
    if (this.raf || this.wait) return;
    const fps = this.fps();
    if (fps === Infinity) { this.raf = requestAnimationFrame(this.frame); return; }
    const spent = drawnAt ? Math.max(0, performance.now() - drawnAt) : 0;
    this.wait = setTimeout(() => { this.wait = 0; this.raf = requestAnimationFrame(this.frame); }, Math.max(0, 1000 / fps - spent - 10));
  }

  stopFrames() {
    cancelAnimationFrame(this.raf);
    clearTimeout(this.wait);
    this.raf = this.wait = 0;
  }

  sync() {
    if (this.failed) return;
    if (this.running()) { this.drawn = null; this.next(); return; }
    this.stopFrames();
    if (this.fadeAt) { this.fade = this.target; this.fadeAt = 0; }
    // held still: drawn again only when it would look different (readings come in far more often than that)
    const drawn = `${this.fade}|${this.width}|${this.look()}`;
    if (drawn === this.drawn) return;
    this.drawn = drawn;
    this.draw(performance.now());
  }

  draw(now) {
    if (this.failed || !this.width) return;
    if (this.fadeAt) {
      const k = Math.min(1, (now - this.fadeAt) / this.fadeTime);
      this.fade = this.fadeFrom + (this.target - this.fadeFrom) * k * k * (3 - 2 * k);
      if (k >= 1) this.fadeAt = 0;
    }
    const gl = this.gl;
    gl.clear(gl.COLOR_BUFFER_BIT);
    const shown = this.fade > 0;
    if (shown !== this.shown) {
      this.shown = shown;
      this.canvas.style.visibility = shown ? "inherit" : "hidden";  // inherit: hidden with its host
    }
    if (!shown) {
      if (!this.target) this.gone();
      return;
    }
    this.paint(now);
  }

  destroy() {
    if (this.dead) return;
    this.dead = true;
    this.stopFrames();
    this.failed = true;
    this.resizer?.disconnect();
    this.gl?.getExtension("WEBGL_lose_context")?.loseContext();
    this.canvas.remove();
  }
}

// Winter, drawn on the GPU and on small canvases instead of in the svg. The snow on Medium and High (Low keeps the
// svg's own flakes, held still); the frost on the glass at every level.
//
// Snow. The svg's flakes are circles moved by CSS, and every frame of them made the browser paint the picture again
// under each flake. Here a flake is a quad whose whole path (fall, sway, gusts, spin and a glint now and then) the
// vertex shader works out from the clock, so a frame is one draw call and no script per flake. Flakes come at three
// depths: many small far ones, the middle ones (in still air some of them six-armed crystals, no two alike, that rock,
// flutter and now and then tumble over as they fall, catching the light) and a few large ones close to the eye, out of
// focus. Every path repeats exactly over SNOW_PERIOD, so the clock wraps unseen.
//
// Blizzard. Past a gale (see windStorm) the snow turns to a blizzard: two to three times the flakes, driven nearly
// level and streaking, swirled by wilder eddies and coming in bands, thick then thin, that sweep across with the wind;
// and, on a layer of its own under the flakes (Blizzard), the blown snow itself: sheets of it streaming past, a thin
// whiteout over everything and snow running low and fast over the ground. The sheets thicken with the flakes' bands
// and with each gust. Medium and High only, as the GPU snow.
//
// Frost on the glass. When it freezes, rime creeps in from the corners of the picture, as on a cold window, and
// reaches further the colder it gets. It is drawn once (per size, reach and theme) onto four small canvases at the
// corners, which the browser then keeps as still layers: nothing about them is drawn again while the picture moves.

const TAU = Math.PI * 2;
const SNOW_PERIOD = 3600;  // s: every flake's path repeats in this time
const SNOW_FADE = 1400;  // ms for the snow to come or go
const SNOW_MARGIN = 64;  // picture units round the picture where flakes leave and come back
const SNOW_SPAN = [1170 + 2 * SNOW_MARGIN, 1408 + 2 * SNOW_MARGIN];
// Gusts: the whole fall leans one way and then the other, the near flakes most (parallax). Whole cycles per period.
// In a wind they blow harder and quicker, and eddies swirl the flakes along (never back up: snow does not climb).
const GUSTS = [[56, 25, 0], [22, 97, 1.3]];  // [units, cycles, phase]
const GALE_GUSTS = [[60, 311, .4], [26, 853, 2.1]];  // added in a wind, scaled by its strength
// snow is light: in a gale (push 1) it is carried across nearly three times as fast as it falls
const SNOW_CARRY = 2.6;
// and in a blizzard (storm 1) about six times: driven nearly level, and down faster too
const BLIZZARD_CARRY = 3.4, BLIZZARD_FALL = .35;
// The wind is not baked into the flakes: the shader is told how far the snow has been carried and has fallen (clocks
// that run at the wind's pace), how thick it is and how hard it blows, and those ease to a new wind (see WIND_EASE),
// so a change of wind picks the same flakes up and carries them on.
// The most flakes, as a share of still air's: a gale drives more past, a blizzard two to three times as many. All of
// them are laid out once; the wind shows more or fewer.
const SNOW_DENSE = 1 + .8 + 1.6;
// The share of the laid-out flakes that show in a wind (see windPush, windStorm).
const snowDensity = (push, storm) => (1 + .8 * Math.abs(push) + 1.6 * storm) / SNOW_DENSE;
// A blizzard's bands of thick and thin snow: whole waves across and down the span (they lean, the top ahead, as the
// wind is stronger aloft) and whole passes in the period, about 600 units a second.
const BAND = [2, 1], BAND_TURNS = 3300;
// The bands' phase at a moment (ms): 0 to 1. The flakes and the blown snow's sheets read the same, so they thicken
// together.
const blizzardBand = (now) => { const t = (now / 1000 % SNOW_PERIOD) / SNOW_PERIOD; return BAND_TURNS * t % 1; };

// A small seeded generator, so the snow and the frost look the same on every device and every load.
function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// count at High; half the quad's width, alpha, fall (units/s), sway (units, Hz), softness (1 out of focus), parallax,
// the share that are crystals and the share that glint now and then
const SNOW_LAYERS = [
  { count: 140, size: [2.2, 3.4], alpha: [.35, .6], fall: [42, 68], sway: [3, 9], hz: [.12, .3], soft: .35, parallax: .45, crystal: 0, glint: .05 },
  { count: 80, size: [4, 6.2], alpha: [.6, .9], fall: [72, 115], sway: [8, 22], hz: [.08, .22], soft: .2, parallax: .75, crystal: .22, glint: .12 },
  { count: 10, size: [16, 28], alpha: [.09, .16], fall: [135, 190], sway: [18, 40], hz: [.05, .14], soft: 1, parallax: 1.25, crystal: 0, glint: 0 },
];
const SNOW_STRIDE = 32;  // floats per vertex

// A crystal of its own: side branches [where on the arm, how long] twice, then [the middle plate, the arms' width,
// their length, the plates at their tips], all as shares of its radius. Three habits, as snow grows them: ferny
// dendrites (long thin arms, two pairs of branches), stellar plates (a small hexagon, broad arms ending in little
// plates) and sectored plates (one wide hexagon ridged by its arms).
function crystalShape(rnd) {
  const pick = (a, b) => a + (b - a) * rnd(), habit = rnd();
  if (habit < .45) return [pick(.26, .42), pick(.2, .36), pick(.54, .7), pick(.12, .26), pick(.06, .13), pick(.04, .058), pick(.86, .96), 0];
  if (habit < .75) return [pick(.34, .5), rnd() < .5 ? pick(.07, .16) : 0, .7, 0, pick(.13, .24), pick(.055, .08), pick(.7, .86), pick(.08, .14)];
  return [pick(.3, .45), 0, .7, 0, pick(.4, .56), pick(.032, .048), pick(.74, .9), rnd() < .5 ? pick(.05, .09) : 0];
}

// The flakes as vertices (four per flake, far ones first so the near ones blend over them) and the quads' indices.
// share: the part of each layer drawn (Medium draws fewer). Laid out for the thickest snow; each flake's rank in its
// layer says from what thickness on it shows (see snowDensity), so still air shows the first share of each layer.
function snowflakes(share = 1, seed = 7) {
  // the crystals' shapes and tumbles from a generator of their own, so the flakes' paths stay as they were
  const rnd = seeded(seed), pick = ([a, b]) => a + (b - a) * rnd(), habit = seeded(seed * 31 + 5);
  const cycles = (perSecond) => Math.round(perSecond * SNOW_PERIOD);
  const flakes = [];
  for (const layer of SNOW_LAYERS) {
    const n = Math.max(1, Math.round(layer.count * share * SNOW_DENSE));
    for (let i = 0; i < n; i++) {
      const crystal = rnd() < layer.crystal;  // crystals only in still air: the shader fades them out in a wind
      const speed = pick(layer.fall) * (crystal ? .8 : 1);  // a crystal is light for its size
      // across for each unit down in still air, and how readily the wind carries it (at a carry of one)
      const slant = .07 + (rnd() - .5) * .06, carry = .85 + .3 * habit();
      const fall = Math.max(1, cycles(speed / SNOW_SPAN[1]));
      const spin = crystal ? (rnd() < .5 ? -1 : 1) * Math.max(1, cycles(.03 + .09 * rnd())) : 0;
      const glint = rnd() < layer.glint ? Math.max(1, cycles(.05 + .07 * rnd())) : 0;
      flakes.push([
        rnd(), rnd(), crystal ? 10 + 7 * rnd() : pick(layer.size), crystal ? .75 + .2 * rnd() : pick(layer.alpha),
        fall, Math.max(1, cycles(pick(layer.hz))), pick(layer.sway), rnd() * TAU,
        crystal ? 0 : layer.soft, crystal ? 1 : 0, spin, layer.parallax,
        cycles(slant * speed / SNOW_SPAN[0]), glint,
        ...(crystal ? crystalShape(habit) : [0, 0, .7, 0, 0, 0, 0, 0]),
        // its tumble: it rocks with its sway (radians), turns right over whole times in the period (most never), the
        // axis it tilts about (from upright) and a quick flutter (whole cycles)
        ...(crystal ? [.45 + .8 * habit(), habit() < .3 ? (habit() < .5 ? -1 : 1) * Math.max(1, cycles(.08 + .17 * habit())) : 0,
          (habit() - .5) * 1.6, Math.max(1, cycles(.5 + .5 * habit()))] : [0, 0, 0, 0]),
        // carried across in a wind (whole cycles in the period at a carry of one) and its rank in the layer
        cycles(carry * speed / SNOW_SPAN[0]), (i + .5) / n,
      ]);
    }
  }
  const vertices = new Float32Array(flakes.length * 4 * SNOW_STRIDE), indices = new Uint16Array(flakes.length * 6);
  flakes.forEach((f, i) => {
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([cx, cy], k) => {
      const o = (i * 4 + k) * SNOW_STRIDE;
      vertices.set(f.slice(0, 12), o);
      vertices.set([cx, cy, f[12], f[13]], o + 12);
      vertices.set(f.slice(14, 26), o + 16);
      vertices.set([f[26], f[27], 0, 0], o + 28);
    });
    indices.set([0, 1, 2, 1, 3, 2].map((k) => i * 4 + k), i * 6);
  });
  return { vertices, indices, count: flakes.length };
}

// Where a flake is at a time t (0 to 1 through the period), with the gust's shift, how far the wind has carried the
// snow and how far it has fallen (the shader's clocks, 0 to 1): the vertex shader's sums, for the tests. f: its first
// twelve numbers, then its drift, glints and carry (as the vertices hold them).
function flakeAt(f, t, wind = 0, carry = 0, fall = t) {
  const fract = (v) => v - Math.floor(v);
  const sway = f[6] * Math.sin(TAU * f[5] * t + f[7]);
  return [fract(f[0] + f[12] * t + (f[14] || 0) * carry + (sway + wind * f[11]) / SNOW_SPAN[0]) * SNOW_SPAN[0] - SNOW_MARGIN,
    fract(f[1] + f[4] * fall) * SNOW_SPAN[1] - SNOW_MARGIN];
}

function gust(t, gale = 0) {
  const sum = (list) => list.reduce((s, [units, n, phase]) => s + units * Math.sin(TAU * n * t + phase), 0);
  return sum(GUSTS) * (1 + 1.5 * gale) + gale * sum(GALE_GUSTS);
}

const SNOW_VERTEX = `
attribute vec4 a_a;  // where it starts (0 to 1 across and down), half its quad's width, alpha
attribute vec4 a_b;  // falls and sways (whole cycles in the period), sway (units), phase
attribute vec4 a_c;  // softness, crystal, turns in the period, parallax
attribute vec4 a_d;  // the quad's corner, drift across (whole cycles), glints (whole cycles)
attribute vec4 a_e;  // a crystal's side branches: where on the arm, how long, twice
attribute vec4 a_f;  // its middle plate, arms' width, arms' length, tip plates
attribute vec4 a_g;  // its tumble: rocking (radians), turns over (whole), tilt axis, flutter (whole cycles)
attribute vec4 a_h;  // carried in a wind (whole cycles in the period at a carry of one), its rank in the layer
uniform float u_t, u_wind, u_unit;  // through the period (0 to 1), the gust's shift now, picture units per pixel
uniform float u_fall, u_carry;  // how far the snow has fallen and been carried: clocks at the wind's pace (0 to 1)
uniform vec2 u_rate;  // how fast it is carried across and falls now (the carry, the fall's pace)
uniform float u_density;  // the share of the flakes that show (more in a wind)
uniform float u_gale;  // the wind's strength (0 to 1): eddies, wilder sway and tumbling
uniform float u_storm;  // past a gale (0 to 1): a blizzard, with wilder eddies and bands of thick and thin snow
uniform vec2 u_band;  // the bands' phase now (0 to 1) and the way the wind blows (1 to the right, -1 to the left)
varying vec2 v_uv;
varying vec4 v_f;  // softness, crystal, alpha, angle
varying vec2 v_g;  // a pixel in the quad's units, glint
varying vec4 v_s, v_k;  // a crystal's shape (a_e, a_f)
varying vec3 v_t;  // how much of its face it shows, the tilt axis, the light off its face
const float TAU = 6.2831853;
const vec2 SPAN = vec2(${SNOW_SPAN[0]}., ${SNOW_SPAN[1]}.);
void main() {
  // in a wind more flakes show, and crystals break up (a flake past the snow's thickness is not drawn at all)
  float shown = 1. - smoothstep(u_density - .04, u_density, a_h.y);
  if (a_c.y > .5) shown *= 1. - smoothstep(.03, .15, u_gale);
  if (shown <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float ys = fract(a_a.y + a_b.x * u_fall), fx = fract(a_a.x + a_d.z * u_t + a_h.x * u_carry);
  // eddies in a wind swirl it along, faster and slower (whole cycles in the period and round the span, so nothing
  // jumps); they never lift it back up
  float eddy = u_gale * (1. + 1.2 * u_storm) * a_c.w;
  float swirl = eddy * 26. * sin(TAU * (3. * ys - 211. * u_t) + a_b.w * 2.);
  float y = ys * SPAN.y - ${SNOW_MARGIN}.;
  float sway = a_b.z * (1. + 1.5 * u_gale) * sin(TAU * a_b.y * u_t + a_b.w);
  float xs = fract(fx + (sway + swirl + u_wind * a_c.w) / SPAN.x), x = xs * SPAN.x - ${SNOW_MARGIN}.;
  // never less than two pixels across: a smaller flake is drawn bigger and fainter instead of flickering
  float size = max(a_a.z, 2. * u_unit);
  float alpha = a_a.w * a_a.z * a_a.z / (size * size) * shown;
  // in a blizzard, the band it is in: thick or thin snow sweeping past (on average as many flakes as without)
  float band = .5 + .5 * sin(TAU * (${BAND[0]}. * xs + u_band.y * (${BAND[1]}. * ys - u_band.x)));
  alpha *= mix(1., .2 + 1.6 * band, u_storm);
  float glint = a_d.w > 0. ? pow(max(0., sin(TAU * a_d.w * u_t + a_b.w * 3.)), 40.) : 0.;
  float reach = 1. + glint * 2.;  // the quad grows to hold the glint's rays
  // carried fast by the wind, a flake blurs into a short streak along its path (a crystal keeps its shape)
  vec2 vel = vec2((a_d.z + a_h.x * u_rate.x) * SPAN.x, a_b.x * u_rate.y * SPAN.y) / ${SNOW_PERIOD}.;  // units a second
  float streak = (1. - a_c.y) * u_gale * length(vel) / 28.;
  vec2 along = streak > 0. ? normalize(vel) : vec2(0., 1.), across = vec2(along.y, -along.x);
  alpha *= sqrt(size / (size + streak));  // the light spread along it, a little brighter than a true blur
  v_uv = a_d.xy * reach;
  v_f = vec4(a_c.x, a_c.y, alpha, TAU * a_c.z * u_t + a_b.w);
  v_g = vec2(u_unit / size, glint);
  // tilted, a crystal shows its face foreshortened, edge on a thin sliver; turned to the light it flashes
  float tilt = a_g.x * (1. + u_gale) * cos(TAU * a_b.y * u_t + a_b.w) + .22 * sin(TAU * a_g.w * u_t + a_b.w * 2.) + TAU * a_g.y * u_t;
  v_s = a_e;
  v_k = a_f;
  v_t = vec3(max(abs(cos(tilt)), .08), a_g.z, a_c.y * pow(max(0., cos(tilt - .7)), 30.));
  vec2 p = vec2(x, y) + across * a_d.x * size * reach + along * a_d.y * (size * reach + streak);
  gl_Position = vec4(p.x / 585. - 1., 1. - p.y / 704., 0., 1.);
}`;
const SNOW_FRAGMENT = `
precision mediump float;
varying vec2 v_uv;
varying vec4 v_f;
varying vec2 v_g;
varying vec4 v_s, v_k;
varying vec3 v_t;
uniform vec3 u_ink, u_rim;
uniform float u_alpha;
const vec2 BRANCH = vec2(.5, .866);  // side branches leave an arm at 60 degrees
float line(float d, float w, float e) { return 1. - smoothstep(w - e, w + e, d); }
// how far q is from a side branch that leaves the arm at x = at and runs len along BRANCH
float branch(vec2 q, float at, float len) { vec2 b = q - vec2(at, 0.); return length(b - BRANCH * clamp(dot(b, BRANCH), 0., len)); }
void main() {
  float r = length(v_uv), e = max(v_g.x, .02), a, rim = 0.;
  if (v_f.y > .5) {
    // undo the tilt: squashed across its axis, so stretch the pixel back out to find it on the flat crystal
    float ca = cos(v_t.y), sa = sin(v_t.y);
    vec2 p = vec2(ca * v_uv.x + sa * v_uv.y, (ca * v_uv.y - sa * v_uv.x) / v_t.x);
    r = length(p);
    e /= sqrt(v_t.x);
    // six arms folded onto one: q.x along the arm, q.y off it
    float th = atan(p.y, p.x) + v_f.w;
    float seg = mod(th + .5236, 1.0472) - .5236;
    vec2 q = r * vec2(cos(seg), abs(sin(seg)));
    float w = v_k.y;
    a = line(q.y, w, e) * (1. - smoothstep(v_k.z - .08, v_k.z, q.x));
    if (v_s.y > 0.) a = max(a, line(branch(q, v_s.x, v_s.y), w * .8, e));
    if (v_s.w > 0.) a = max(a, line(branch(q, v_s.z, v_s.w), w * .7, e));
    // the middle plate, a hexagon with its corners on the arms: a faint face inside a brighter rim
    float hex = dot(q, vec2(.866, .5));
    a = max(a, max(.4 * line(hex, v_k.x, e), .8 * line(abs(hex - v_k.x), w * .45, e)));
    if (v_k.x > .3) a = max(a, .5 * line(abs(hex - v_k.x * .6), w * .4, e));  // a broad plate grew in rings
    a = max(a, line(r, .09, e));
    if (v_k.w > 0.) {  // a little plate at each arm's tip
      vec2 d = abs(q - vec2(v_k.z - v_k.w, 0.));
      a = max(a, line(max(d.y, dot(d, vec2(.866, .5))), v_k.w, e));
    }
    a = max(a, .16 * (1. - smoothstep(0., 1., r)));  // a faint halo
    a = min(1., a * (1. + 1.6 * v_t.z) + .5 * v_t.z * (1. - r));  // its face turned to the light
  } else {
    // a bright core that softens outwards; out of focus it is all soft, with a faint rim
    float c = mix(.5, 0., v_f.x);
    a = max(line(r, c, e), mix(.4, 1., v_f.x) * (1. - r) * (1. - r));
    a += v_f.x * .12 * smoothstep(.62, .86, r) * (1. - smoothstep(.86, 1., r));
    rim = smoothstep(.2, 1., r);
  }
  a *= 1. - smoothstep(1. - e, 1., r);
  if (v_g.y > 0.) {
    // a glint: the flake catches the light, with four thin rays
    vec2 d = abs(v_uv);
    float rays = (line(d.y, .06, e) + line(d.x, .06, e)) * max(0., 1. - r / 3.);
    a = max(a, v_g.y * max(rays, 1. - smoothstep(0., 1.2, r)));
  }
  a = clamp(a * v_f.z, 0., 1.) * u_alpha;
  gl_FragColor = vec4(mix(u_ink, u_rim, rim) * a, a);
}`;

// The snow's canvas over the picture (and its pulses).
class WinterSnow extends GpuLayer {
  constructor(view) {
    super(view, SNOW_FADE);
    this.share = 0;
  }

  build(gl) {
    const program = this.program(SNOW_VERTEX, SNOW_FRAGMENT, ["u_t", "u_fall", "u_carry", "u_rate", "u_density", "u_wind", "u_gale",
      "u_storm", "u_band", "u_unit", "u_ink", "u_rim", "u_alpha"]);
    if (!program) return false;
    this.buffer = gl.createBuffer();
    this.elements = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.elements);
    ["a_a", "a_b", "a_c", "a_d", "a_e", "a_f", "a_g", "a_h"].forEach((name, i) => {
      const at = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 4, gl.FLOAT, false, SNOW_STRIDE * 4, i * 16);
    });
    return true;
  }

  // Snowing or not, and in what wind (eased to over a few seconds, see paint); fewer flakes on Medium.
  show(on, level, wind) {
    if (this.failed) return;
    const share = level === "high" ? 1 : .6;
    if (on) {
      this.aim = { push: windPush(wind), storm: windStorm(wind) };
      this.gusts = windGusts(wind);
    }
    if (share !== this.share) {
      const { vertices, indices, count } = snowflakes(share, 7);
      const gl = this.gl;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      this.count = count;
      this.share = share;
      this.drawn = null;
    }
    // read here, after each reading, not on every frame
    this.dark = parseFloat(this.svg.style.getPropertyValue("--ef-darkness")) || 0;
    this.light = this.svg.classList.contains("ef-light");
    super.show(on, level);
  }

  attach() { this.view.overlay(this.canvas, 1); }
  // Soft flakes need no more than twice the CSS pixels, and Medium less.
  fit() { return this.view.fit(this.canvas, Math.min(this.view.densityCap, 2), this.level === "high" ? 2048 : 1280); }
  look() { return `${this.share}|${this.aim?.push}|${this.aim?.storm}|${this.dark}|${this.light}`; }
  lost() { this.view.snowLost(); }
  gone() { this.view.snowGone(); }

  paint(now) {
    const gl = this.gl, u = this.u, aim = this.aim || { push: 0, storm: 0 };
    // the wind now, easing to the reading's (at once while held still); its way (−1 to 1) keeps the last when calm
    const live = this.running(), w = this.blow ??= { push: aim.push, storm: aim.storm, dir: Math.sign(aim.push || 1) };
    const dt = live && this.clockAt !== undefined ? Math.min(.25, Math.max(0, now - this.clockAt) / 1000) : 0;
    this.clockAt = now;
    const k = live ? 1 - Math.exp(-dt / WIND_EASE) : 1;
    if (aim.push) this.way = Math.sign(aim.push);
    w.push += (aim.push - w.push) * k;
    w.storm += (aim.storm - w.storm) * k;
    w.dir += ((this.way || 1) - w.dir) * k;
    // the clocks: how far the snow has fallen (faster in a blizzard) and been carried across
    const pace = 1 + BLIZZARD_FALL * w.storm, carry = w.push * (SNOW_CARRY + BLIZZARD_CARRY * w.storm) * pace;
    this.fallen = ((this.fallen ?? now / 1000 % SNOW_PERIOD) + dt * pace) % SNOW_PERIOD;
    this.carried = (((this.carried ?? 0) + dt * carry) % SNOW_PERIOD + SNOW_PERIOD) % SNOW_PERIOD;
    const t = (now / 1000 % SNOW_PERIOD) / SNOW_PERIOD;
    gl.uniform1f(u.u_t, t);
    gl.uniform1f(u.u_fall, this.fallen / SNOW_PERIOD);
    gl.uniform1f(u.u_carry, this.carried / SNOW_PERIOD);
    gl.uniform2f(u.u_rate, carry, pace);
    gl.uniform1f(u.u_density, snowDensity(w.push, w.storm));
    const gale = Math.abs(w.push);
    // a gusty wind (the weather's gusts well over its mean) swings the fall further
    gl.uniform1f(u.u_wind, gust(t, gale) * w.dir * (1 + .6 * (this.gusts || 0)));
    gl.uniform1f(u.u_gale, gale);
    gl.uniform1f(u.u_storm, w.storm);
    gl.uniform2f(u.u_band, blizzardBand(now), w.dir < 0 ? -1 : 1);
    gl.uniform1f(u.u_unit, 1170 / this.width);
    gl.uniform3f(u.u_ink, .96, .98, 1);
    // on a pale sky the flakes take a grey edge, as the svg's do
    if (this.light) gl.uniform3f(u.u_rim, .55, .6, .66); else gl.uniform3f(u.u_rim, .86, .9, .96);
    gl.uniform1f(u.u_alpha, this.fade * (1 - .3 * this.dark));
    gl.drawElements(gl.TRIANGLES, this.count * 6, gl.UNSIGNED_SHORT, 0);
  }
}

// ---- The blizzard's blown snow

const BLIZZARD_FADE = 2400;  // ms
// Whole turns of the noise texture in the period, along the wind: the big sheets across and down, the fine ones
// across and down (about 450 and 650 units a second across), and the snow streaming over the ground (about 800).
const SHEET_TURNS = [620, 140, 1800, 380], GROUND_TURNS = [3000, 40];
// what the blown snow catches of the light: by day and by night, in the dark and the light picture
const BLIZZARD_INKS = { dark: [[.74, .77, .82], [.3, .34, .42]], light: [[.95, .965, .98], [.5, .55, .64]] };
const BLIZZARD_VERTEX = `attribute vec2 a;varying vec2 v_p;
void main(){v_p=vec2((a.x*.5+.5)*1170.,(.5-a.y*.5)*1408.);gl_Position=vec4(a,0.,1.);}`;
const BLIZZARD_FRAGMENT = `
precision mediump float;
varying vec2 v_p;  // picture units
uniform sampler2D u_noise;
uniform vec4 u_sheet;  // the sheets' drift (texture turns): big across and down, fine across and down
uniform vec2 u_ground;  // the ground streaks' drift: across, down
uniform vec3 u_band;  // the bands' phase (see blizzardBand), the way the wind blows (±1), the gust's surge (0 to 1)
uniform vec3 u_ink;
uniform float u_storm, u_alpha;
const float TAU = 6.2831853;
void main() {
  vec2 q = v_p / vec2(1170., 1408.);
  float x = q.x * u_band.y;  // along the wind
  float y = q.y - .14 * x;  // the sheets slant down a little with it
  // sheets of blown snow, long along the wind, with finer streaks in them, thickest in the flakes' bands
  float big = texture2D(u_noise, vec2(x * .45 - u_sheet.x, y * 1.3 - u_sheet.y)).g;
  float fine = texture2D(u_noise, vec2(x * .9 - u_sheet.z, y * 4. - u_sheet.w)).b;
  vec2 s = (v_p + ${SNOW_MARGIN}.) / vec2(${SNOW_SPAN[0]}., ${SNOW_SPAN[1]}.);
  float band = .5 + .5 * sin(TAU * (${BAND[0]}. * s.x + u_band.y * (${BAND[1]}. * s.y - u_band.x)));
  float sheet = smoothstep(.42, .86, big * .75 + fine * .35 + .25 * band - .14 + .14 * u_band.z);
  // snow running low over the ground, fast, in long thin streaks
  float streak = texture2D(u_noise, vec2(x * 1.2 - u_ground.x, y * 11. - u_ground.y)).a;
  float drift = smoothstep(880., 1408., v_p.y) * smoothstep(.48, .8, streak + .2 * (fine - .5));
  // and a thin whiteout over everything, thicker up in the sky (further off)
  float veil = .08 + .08 * (1. - smoothstep(100., 900., v_p.y));
  float a = clamp(u_storm * (veil + .34 * sheet + .42 * drift) * (.8 + .2 * u_band.z), 0., 1.) * u_alpha;
  gl_FragColor = vec4(u_ink * a, a);
}`;

// The blown snow's canvas: over the clouds and the sun, under the flakes.
class Blizzard extends GpuLayer {
  constructor(view) {
    super(view, BLIZZARD_FADE);
    this.strength = 0;
  }

  build(gl) {
    const program = this.program(BLIZZARD_VERTEX, BLIZZARD_FRAGMENT, ["u_noise", "u_sheet", "u_ground", "u_band", "u_ink", "u_storm", "u_alpha"]);
    if (!program) return false;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, sharedNoise());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.uniform1i(this.u.u_noise, 0);
    return true;
  }

  // Snowing or not, and in what wind: shown only past a gale. Fading away it keeps the strength it had.
  show(on, level, wind) {
    if (this.failed) return;
    const storm = on ? windStorm(wind) : 0;
    if (storm > 0) {
      this.strength = storm;
      this.push = windPush(wind);
      this.gusts = windGusts(wind);
    }
    // read here, after each reading, not on every frame
    this.dark = parseFloat(this.svg.style.getPropertyValue("--ef-darkness")) || 0;
    this.light = this.svg.classList.contains("ef-light");
    super.show(storm > 0, level);
  }

  attach() { this.view.overlay(this.canvas, .9); }
  // Soft: no more than the CSS pixels, and fewer on Medium.
  fit() { return this.view.fit(this.canvas, Math.min(this.view.densityCap, 1), this.level === "high" ? 1170 : 800); }
  look() { return `${this.strength}|${Math.sign(this.push || 1)}|${this.dark}|${this.light}`; }
  lost() { this.view.blizzardLost(); }
  gone() { this.view.blizzardGone(); }

  paint(now) {
    const gl = this.gl, u = this.u;
    const t = (now / 1000 % SNOW_PERIOD) / SNOW_PERIOD, turn = (n) => n * t % 1;
    // the wind now, easing to the reading's as the flakes' does (at once while held still)
    const live = this.running(), dt = live && this.clockAt !== undefined ? Math.min(.25, Math.max(0, now - this.clockAt) / 1000) : 0;
    this.clockAt = now;
    const k = live ? 1 - Math.exp(-dt / WIND_EASE) : 1;
    this.eased = (this.eased ?? this.strength) + (this.strength - (this.eased ?? this.strength)) * k;
    this.gale = (this.gale ?? Math.abs(this.push || 0)) + (Math.abs(this.push || 0) - (this.gale ?? 0)) * k;
    const dir = Math.sign(this.push || 1), gale = this.gale;
    gl.uniform4fv(u.u_sheet, SHEET_TURNS.map(turn));
    gl.uniform2fv(u.u_ground, GROUND_TURNS.map(turn));
    // a gust that blows with the wind thickens the sheets, a lull thins them (the flakes swing with the same gust)
    const reach = (list) => list.reduce((sum, [units]) => sum + units, 0);
    const most = reach(GUSTS) * (1 + 1.5 * gale) + gale * reach(GALE_GUSTS);
    const surge = Math.min(1, Math.max(0, .5 + .5 * gust(t, gale) / most * (1 + .6 * (this.gusts || 0))));
    gl.uniform3f(u.u_band, blizzardBand(now), dir, surge);
    const inks = BLIZZARD_INKS[this.light ? "light" : "dark"];
    gl.uniform3fv(u.u_ink, inks[0].map((v, i) => v + (inks[1][i] - v) * this.dark));
    gl.uniform1f(u.u_storm, this.eased);
    // on the pale picture the white would wash out the labels' dark text: lighter there
    gl.uniform1f(u.u_alpha, this.fade * (this.light ? .55 : 1));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}

// Frost on the glass, one corner of it, in the corner's own frame (the corner at 0,0, the picture towards +x and +y),
// out to reach: what a cold window shows. Mostly grains of rime, thickest in the corner and creeping along both
// edges; short needles that grow in from the edges, barbed; and in the corner itself a crust of small crystals lying
// across each other. Each piece carries how far from the corner it is (at), so less cold shows less of it.
// Lines are [x1, y1, x2, y2, width, at], grains [x, y, radius, alpha, at], sparkles [x, y, size, at].
function frostGrain(reach, seed) {
  const rnd = seeded(seed), lines = [], grains = [], sparkles = [];
  const smooth = (v) => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k); };
  // how thick the frost lies at a point: most in the corner, some along the edges
  const thick = (x, y) => {
    const corner = Math.pow(1 - smooth(Math.hypot(x, y) / reach), 2);
    const edge = (1 - smooth(Math.min(x, y) / (reach * .1))) * (1 - smooth(Math.max(x, y) / reach)) * .55;
    return Math.max(corner, edge);
  };
  const count = Math.round(reach * reach * .018);
  for (let tries = 0; grains.length < count && tries < count * 10; tries++) {
    const x = rnd() * reach, y = rnd() * reach;
    if (rnd() > thick(x, y)) continue;
    const big = rnd() < .05;
    grains.push([x, y, big ? .8 + .7 * rnd() : .3 + .55 * rnd() * rnd(), .18 + .5 * rnd(), Math.hypot(x, y)]);
  }
  // needles in from both edges, more of them near the corner, with barbs leaning back towards the edge
  const needle = (x, y, angle, length, width) => {
    const at = Math.hypot(x, y), cos = Math.cos(angle), sin = Math.sin(angle);
    lines.push([x, y, x + cos * length, y + sin * length, width, at]);
    for (let t = .25 + .1 * rnd(); t < .85; t += .18 + .12 * rnd()) {
      const bx = x + cos * length * t, by = y + sin * length * t, len = length * .3 * (1 - t) * (.7 + .6 * rnd());
      for (const side of [-1, 1]) {
        if (rnd() < .35) continue;
        const turn = angle + side * (.6 + .5 * rnd());
        lines.push([bx, by, bx + Math.cos(turn) * len, by + Math.sin(turn) * len, width * .7, at + length * t]);
      }
    }
  };
  for (let i = 0; i < 28; i++) {
    const along = reach * .95 * Math.pow(rnd(), 1.4), length = (7 + 26 * rnd()) * (1 - .55 * along / reach);
    const lean = (rnd() - .5) * .5;
    if (i % 2) needle(along, rnd(), Math.PI / 2 + lean, length, .55 + .25 * rnd());
    else needle(rnd(), along, lean, length, .55 + .25 * rnd());
  }
  // the crust in the corner: crystals that share the ice's grain, so they cross at 60 degrees
  const grain = rnd() * Math.PI;
  for (let i = 0; i < 140; i++) {
    const r = reach * .3 * Math.pow(rnd(), 1.3), a = rnd() * Math.PI / 2;
    const x = r * Math.cos(a), y = r * Math.sin(a), length = (2.5 + 8 * rnd()) * (1 - .5 * r / (reach * .3));
    const angle = grain + Math.floor(rnd() * 3) * Math.PI / 3 + (rnd() - .5) * .12;
    const dx = Math.cos(angle) * length / 2, dy = Math.sin(angle) * length / 2;
    lines.push([x - dx, y - dy, x + dx, y + dy, .3 + .2 * rnd(), r]);
    if (rnd() < .5) {
      const turn = angle + (rnd() < .5 ? -1 : 1) * Math.PI / 3, len = length * (.3 + .3 * rnd()), t = rnd() * 2 - 1;
      lines.push([x + dx * t, y + dy * t, x + dx * t + Math.cos(turn) * len, y + dy * t + Math.sin(turn) * len, .28, r]);
    }
  }
  // a few grains that catch the light
  for (let i = 0; i < 7; i++) {
    const r = reach * .55 * Math.pow(rnd(), .8), a = rnd() * Math.PI / 2;
    sparkles.push([r * Math.cos(a), r * Math.sin(a), 2.5 + 3.5 * rnd(), r]);
  }
  return { lines, grains, sparkles };
}

// corner, the frost's reach at full frost (picture units; less at the bottom, where the labels are) and their seed.
// It grows up from the ground first: the bottom corners from the first frost, the top ones only from FROST_TOP on.
const FROST_CORNERS = [
  { x: 0, y: 0, reach: 300, seed: 3 },
  { x: 1170, y: 0, reach: 360, seed: 5 },
  { x: 0, y: 1408, reach: 200, seed: 8 },
  { x: 1170, y: 1408, reach: 230, seed: 13 },
];
const FROST_TOP = 6 / 13;  // the share of frost (0 at 3 °C, 1 at −10 °C) a top corner waits for: −3 °C
// How grown a corner's frost is, for the frost overall (0 to 1).
const cornerFrost = (frost, top) => top ? Math.max(0, Math.min(1, (frost - FROST_TOP) / (1 - FROST_TOP))) : frost;
const FROST_SHADES = 8;  // alpha steps the pieces are batched in: one stroke or fill per step (and width)

class GlassFrost {
  constructor(view) {
    this.view = view;
    this.svg = view.svg;
    this.level = -1;
    const box = this.box = document.createElement("div");
    box.setAttribute("aria-hidden", "true");
    box.style.cssText = "position:absolute;pointer-events:none;opacity:0;transition:opacity 2.4s ease";
    this.corners = FROST_CORNERS.map((c) => {
      const canvas = document.createElement("canvas");
      const w = c.reach / 1170 * 100, h = c.reach / 1408 * 100;
      canvas.style.cssText = `position:absolute;width:${w}%;height:${h}%;${c.x ? "right" : "left"}:0;${c.y ? "bottom" : "top"}:0`;
      box.append(canvas);
      return { ...c, canvas, frost: frostGrain(c.reach, c.seed) };
    });
    this.resizer = typeof ResizeObserver === "function" ? new ResizeObserver(() => this.place()) : null;
  }

  // frost: 0 (none) to 1 (fully grown, at FROST_FULL)
  show(frost) {
    const level = Math.round(frost * 20) / 20;
    if (level > 0 && !this.box.isConnected) {
      this.view.overlay(this.box, 2);
      this.resizer?.observe(this.svg);
    }
    const dark = parseFloat(this.svg.style.getPropertyValue("--ef-darkness")) || 0;
    const opacity = level > 0 ? (1 - .3 * dark).toFixed(2) : "0";
    if (this.box.style.opacity !== opacity) this.box.style.opacity = opacity;
    const light = this.svg.classList.contains("ef-light");
    if (level > 0 && (level !== this.level || light !== this.light)) {
      this.level = level;
      this.light = light;
      this.place(true);
    }
  }

  // again: drawn afresh at the size it has (a new reach or theme), without measuring the page, which would force the
  // browser to lay it all out there and then
  place(again = false) {
    if (!this.box.isConnected) return;
    const cap = Math.min(this.view.densityCap, 2);
    const area = this.view.fillArea, key = area ? `${area.left},${area.top ?? 0},${area.width},${area.height},${area.boxHeight ?? ""}` : "";
    if (!again || !this.width || cap !== this.cap || key !== this.area) {
      this.cap = cap;
      this.area = key;
      if (!area && this.covering) {
        this.covering = false;
        for (const { canvas, reach } of this.corners) Object.assign(canvas.style, { width: `${reach / 1170 * 100}%`, height: `${reach / 1408 * 100}%` });
      }
      const size = area ? this.cover(area, cap) : this.view.fit(this.box, cap);
      if (!size || !size.w) return;
      if (size.w === this.width && !again) return;
      this.width = size.w;
    }
    const scale = this.width / 1170;
    for (const corner of this.corners) this.paint(corner, scale);
  }

  // Filling a dashboard (view.fillArea, CSS pixels from the card's box): the frost keeps to the corners of the whole
  // picture, each corner as big as on the card's box (the box's height: area.boxHeight, or the picture's). Back in
  // the card, its corners are shares of the box again. Returns the box's width in device pixels, as fit does.
  cover(area, cap) {
    const unit = (area.boxHeight ?? area.height) / 1408;
    Object.assign(this.box.style, { left: `${area.left}px`, top: `${area.top ?? 0}px`, width: `${area.width}px`, height: `${area.height}px` });
    for (const { canvas, reach } of this.corners) Object.assign(canvas.style, { width: `${reach * unit}px`, height: `${reach * unit}px` });
    this.covering = true;
    return { w: Math.round(1170 * unit * Math.min(devicePixelRatio || 1, cap)) };
  }

  paint(corner, scale) {
    const { canvas, reach, frost } = corner;
    const px = Math.max(1, Math.round(reach * scale));
    if (canvas.width !== px) { canvas.width = px; canvas.height = px; }
    const g = canvas.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, px, px);
    const grown = cornerFrost(this.level, !corner.y);
    if (grown <= 0) return;
    // the corner at 0,0 and the picture towards +x, +y, in picture units
    const sx = corner.x ? -1 : 1, sy = corner.y ? -1 : 1;
    g.setTransform(sx * scale, 0, 0, sy * scale, corner.x ? px : 0, corner.y ? px : 0);
    const front = reach * (.35 + .65 * grown);  // how far the frost has grown
    const fade = (v, from, to) => { const k = Math.min(1, Math.max(0, (v - from) / (to - from))); return 1 - k * k * (3 - 2 * k); };
    const shown = (at, x, y) => fade(at, front * .5, front) * fade(Math.hypot(x, y), reach * .6, reach * .98);
    // a frosted veil, thickest in the corner
    const veil = g.createRadialGradient(0, 0, 0, 0, 0, front * .7);
    veil.addColorStop(0, this.light ? "rgba(236,243,252,.5)" : "rgba(214,228,246,.13)");
    veil.addColorStop(.4, this.light ? "rgba(236,243,252,.16)" : "rgba(214,228,246,.04)");
    veil.addColorStop(1, "rgba(214,228,246,0)");
    g.fillStyle = veil;
    g.fillRect(0, 0, reach, reach);
    const ink = this.light ? "112,132,160" : "232,242,255";
    // the grains, never less than about a pixel across (a smaller one is drawn bigger and fainter)
    const least = .55 / scale, dots = new Map();
    for (const [x, y, r, alpha, at] of frost.grains) {
      if (at > front) continue;
      const size = Math.max(r, least), shade = Math.round(alpha * (r * r) / (size * size) * shown(at, x, y) * FROST_SHADES);
      if (!shade) continue;
      let path = dots.get(shade);
      if (!path) dots.set(shade, path = new Path2D());
      path.moveTo(x + size, y);
      path.arc(x, y, size, 0, TAU);
    }
    for (const [shade, path] of dots) {
      g.fillStyle = `rgba(${ink},${(shade / FROST_SHADES).toFixed(3)})`;
      g.fill(path);
    }
    // needles and crust, batched by shade and width
    const strokes = new Map();
    for (const [x1, y1, x2, y2, w, at] of frost.lines) {
      if (at > front) continue;
      const shade = Math.round(.8 * shown(at, x2, y2) * FROST_SHADES);
      if (!shade) continue;
      const key = shade * 100 + Math.round(w * 20);
      let path = strokes.get(key);
      if (!path) strokes.set(key, path = new Path2D());
      path.moveTo(x1, y1);
      path.lineTo(x2, y2);
    }
    g.lineCap = "round";
    const pass = (color, width, alpha) => {
      for (const [key, path] of strokes) {
        g.strokeStyle = `rgba(${color},${(Math.floor(key / 100) / FROST_SHADES * alpha).toFixed(3)})`;
        g.lineWidth = Math.max(least, width((key % 100) / 20));
        g.stroke(path);
      }
    };
    pass(this.light ? "150,170,196" : "190,215,250", (w) => w * 3, .12);  // a faint glow round each
    pass(ink, (w) => w, 1);
    // a few grains that catch the light
    for (const [x, y, size, at] of frost.sparkles) {
      const a = shown(at, x, y);
      if (a < .05) continue;
      const halo = g.createRadialGradient(x, y, 0, x, y, size);
      halo.addColorStop(0, `rgba(255,255,255,${(.85 * a).toFixed(3)})`);
      halo.addColorStop(.2, `rgba(225,238,255,${(.3 * a).toFixed(3)})`);
      halo.addColorStop(1, "rgba(225,238,255,0)");
      g.fillStyle = halo;
      g.fillRect(x - size, y - size, size * 2, size * 2);
      g.strokeStyle = `rgba(255,255,255,${(.6 * a).toFixed(3)})`;
      g.lineWidth = Math.max(least, .4);
      g.beginPath();
      g.moveTo(x - size * 1.3, y);
      g.lineTo(x + size * 1.3, y);
      g.moveTo(x, y - size * 1.3);
      g.lineTo(x, y + size * 1.3);
      g.stroke();
    }
  }

  destroy() {
    this.resizer?.disconnect();
    this.box.remove();
  }
}

// The sky's weather on the GPU: clouds, the sun's glare, the rain and drops on the glass (see gpu-layer.js for why
// not in the svg).
//
// Clouds. The svg's clouds are four soft ellipses sliding sideways. Here they are a deck of cloud overhead, seen in
// perspective: big billows at the top of the picture that shrink and flatten towards the horizon, in two layers
// drifting at different speeds, slowly changing shape, lit from above (tops pale, bellies darker, darkest in rain).
// The noise they are made of is worked out once into a small texture, so a pixel costs a few texture reads. The
// canvas lies over the picture, so the clouds are drawn only in the sky, outside the house's outer edge (its ridge
// caps and trims too); on Low they are drawn once and held still, like the svg's.
//
// The sun. Its glare as a camera sees it: a white-hot core and a wide bloom that brightens the sky round it (warmer
// as it sinks), faint rays, a halo with a rainbow edge, and lens flare ghosts along the line from the sun through the
// middle of the picture; behind cloud only the soft glow. Drawn once, and again only as the sun moves: it costs nothing while the picture moves.
//
// Rain. Streaks at three depths (many fine far ones, the middle ones and a few large ones close to the eye, out of
// focus), leaning with the wind, each a quad whose fall the vertex shader works out from the clock; and the svg's
// splashes on the roof, rings that spread and fade, drawn with them. On Medium and High; Low keeps the svg's still
// streaks and no splashes.

const fract = (v) => v - Math.floor(v);

// ---- The sky above the roofs

// The roofs' top edges, left to right (picture units), from the svg's roof planes: the back roof's top and right
// edges, then the front roof's top and right edges.
const SKYLINE = [[0, 268.605], [505, 160.03], [672, 382.14], [763, 361.575], [981, 651.515]];
// The house against the sky, by its outer edge: the back roof's ridge cap and the rest of the skyline, the front
// roof's eave corner down the fascia's metal edge, back under the eave to the wall along the fascia's foot, down the
// wall, along the foot of the house and the gable, and off the picture's left edge. Beside the house (under the
// eave's overhang too) the sky reaches the ground.
const HOUSE = [[0, 261.605], [505, 153.03], ...SKYLINE.slice(1), [981, 660.515], [946, 668.04], [947.5, 905], [290, 1071], [0, 968],
  [-200, 897], [-200, 304.6]];
const num = (v) => (Number.isInteger(v) ? `${v}.` : `${v}`);
const vec = ([x, y]) => `vec2(${num(x)}, ${num(y)})`;
// For a layer over the picture's sky: where the sky is (outside the house).
const SKY_GLSL = `
float edge(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)); }
// 1 in the sky, 0 on the house, the edge soft over feather units and held off the house by margin units (the roofs'
// edge lines are drawn a little outside their shapes)
float sky(vec2 p, float feather, float margin) {
  float d = 1e4;
  bool house = false;
  vec2 a, b;
${HOUSE.map((pt, i) => `  a = ${vec(pt)}; b = ${vec(HOUSE[(i + 1) % HOUSE.length])}; d = min(d, edge(p, a, b));
  if ((a.y > p.y) != (b.y > p.y) && p.x < a.x + (b.x - a.x) * (p.y - a.y) / (b.y - a.y)) house = !house;`).join("\n")}
  return clamp(((house ? -d : d) - margin) / feather + .5, 0., 1.);
}`;

// ---- Clouds

const CLOUD_PERIOD = 2400;  // s: the drift and the change of shape repeat in this time, unseen
const CLOUD_BAND = 720;  // picture units from the top: the clouds' canvas, the sky above the house
const CLOUD_FADE = 2000;  // ms, as the svg's clouds
// Whole turns of the noise texture in the period: [far x, far y, near x, near y] for the drift, and the same for the
// slower drift of the warp that changes the clouds' shapes.
const CLOUD_DRIFT = [7, -2, 11, -3];
const CLOUD_WARP = [3, 2, -4, 3];
// cover: the noise level where cloud starts (lower is more cloud); soft: how gradually; core: how dark the thickest
// parts grow; reach: how far down (picture units) before they thin out; alpha: how opaque at most
const CLOUD_LOOKS = {
  partly: { cover: .55, soft: .2, core: 0, reach: 500, alpha: .55 },
  cloudy: { cover: .47, soft: .24, core: .08, reach: 620, alpha: .62 },
  fog: { cover: .42, soft: .36, core: .04, reach: 700, alpha: .55 },
  drizzle: { cover: .45, soft: .26, core: .2, reach: 640, alpha: .68 },
  rain: { cover: .43, soft: .26, core: .3, reach: 680, alpha: .74 },
  heavy: { cover: .4, soft: .26, core: .42, reach: 700, alpha: .82 },
  storm: { cover: .38, soft: .26, core: .5, reach: 720, alpha: .86 },
  snow: { cover: .5, soft: .26, core: .06, reach: 620, alpha: .6 },
};
// Lit and shaded cloud by day and by night, for the dark and the light picture: [lit, shade] each.
const CLOUD_INKS = {
  dark: { day: [[.66, .69, .73], [.25, .27, .31]], rain: [[.5, .53, .58], [.16, .18, .21]], snow: [[.8, .83, .88], [.38, .42, .48]],
    night: [[.31, .35, .43], [.08, .09, .12]] },
  light: { day: [[.985, .99, .995], [.62, .66, .72]], rain: [[.84, .86, .89], [.45, .49, .55]], snow: [[.99, .995, 1], [.68, .72, .78]],
    night: [[.44, .49, .6], [.2, .24, .33]] },
};
const RAINY = new Set(["drizzle", "rain", "heavy", "storm"]);

// Four octaves of smooth noise, one in each channel (4, 8, 16 and 32 cells across), that tile seamlessly: what the
// clouds are made of. Worked out once a page.
function cloudNoise(size = 256, seed = 11) {
  const rnd = seeded(seed), data = new Uint8Array(size * size * 4);
  const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  [4, 8, 16, 32].forEach((n, ch) => {
    const gx = new Float32Array(n * n), gy = new Float32Array(n * n);
    for (let i = 0; i < n * n; i++) {
      const a = rnd() * Math.PI * 2;
      gx[i] = Math.cos(a);
      gy[i] = Math.sin(a);
    }
    const cell = size / n;
    for (let y = 0; y < size; y++) {
      const fy = y / cell, iy = Math.floor(fy), ty = fy - iy, v = ease(ty);
      const r0 = (iy % n) * n, r1 = ((iy + 1) % n) * n;
      for (let x = 0; x < size; x++) {
        const fx = x / cell, ix = Math.floor(fx), tx = fx - ix, u = ease(tx);
        const c0 = ix % n, c1 = (ix + 1) % n;
        const a = gx[r0 + c0] * tx + gy[r0 + c0] * ty, b = gx[r0 + c1] * (tx - 1) + gy[r0 + c1] * ty;
        const c = gx[r1 + c0] * tx + gy[r1 + c0] * (ty - 1), d = gx[r1 + c1] * (tx - 1) + gy[r1 + c1] * (ty - 1);
        const value = a + (b - a) * u + (c - a + (a - b - c + d) * u) * v;  // within about ±0.7
        data[(y * size + x) * 4 + ch] = Math.max(0, Math.min(255, Math.round((value * .7 + .5) * 255)));
      }
    }
  });
  return data;
}
let noise = null;
// The noise, worked out on first use and shared by every layer that needs it (the clouds, the blizzard's sheets).
function sharedNoise() { return noise ??= cloudNoise(); }

const CLOUD_VERTEX = `attribute vec2 a;varying vec2 v_p;
void main(){v_p=vec2((a.x*.5+.5)*1170.,(.5-a.y*.5)*${CLOUD_BAND}.);gl_Position=vec4(a,0.,1.);}`;
const CLOUD_FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v_p;  // picture units
uniform sampler2D u_noise;
uniform vec4 u_drift, u_warp;  // where each layer's noise and its warp have drifted to: far xy, near xy
uniform vec4 u_look;  // cover, core, reach, soft
uniform vec3 u_lit, u_shade;
uniform float u_alpha, u_unit;  // fade times opacity; picture units per pixel
${SKY_GLSL}
const float HORIZON = 760.;
float fbm(vec2 uv) { return dot(texture2D(u_noise, uv), vec4(.56, .25, .12, .07)); }
// a cloud deck overhead in perspective: across and into the distance
vec2 plane(vec2 p) { float z = HORIZON / max(HORIZON - p.y, 60.); return vec2((p.x - 585.) / 1170. * z, z); }
// how much cloud there is and how much of it is lit, for one layer
vec2 layer(vec2 q, vec2 drift, vec2 warp, float scale) {
  vec2 uv = q * scale + drift;
  uv += (texture2D(u_noise, q * scale * .5 + warp).rg - .5) * .12;  // slow swells that change the shapes
  float n = fbm(uv), up = fbm(uv - vec2(0., .05));
  float d = smoothstep(u_look.x, u_look.x + u_look.w, n);
  // facing the light above (denser here than just above) it is pale; under a denser part it is in shade; the
  // thickest parts darken in rain
  float lit = clamp(.66 + (n - up) * 3., 0., 1.) * (1. - u_look.y * smoothstep(u_look.x + .05, u_look.x + .3, n));
  return vec2(d, lit);
}
void main() {
  vec2 p = v_p;
  float open = sky(p, u_unit, 1.);  // anti-aliased over a pixel, a unit off the roofs' edge lines
  if (open <= 0.) { gl_FragColor = vec4(0.); return; }
  vec2 q = plane(p);
  vec2 far = layer(q, u_drift.xy, u_warp.xy, .9), near = layer(q, u_drift.zw, u_warp.zw, .45);
  float reach = 1. - smoothstep(u_look.z * .45, u_look.z, p.y);  // thinning out towards the horizon
  float af = far.x * .55 * reach, an = near.x * reach;
  vec3 cf = mix(u_shade, u_lit, far.y), cn = mix(u_shade, u_lit, near.y);
  vec3 c = cn * an + cf * af * (1. - an);  // the near layer over the far one, premultiplied
  float a = an + af * (1. - an);
  float k = u_alpha * open;
  float grain = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;  // no banding
  gl_FragColor = vec4((c + grain * a) * k, a * k);
}`;

// The clouds' canvas over the top of the picture.
class CloudSky extends GpuLayer {
  constructor(view) {
    super(view, CLOUD_FADE);
  }

  build(gl) {
    const program = this.program(CLOUD_VERTEX, CLOUD_FRAGMENT,
      ["u_noise", "u_drift", "u_warp", "u_look", "u_lit", "u_shade", "u_alpha", "u_unit"]);
    if (!program) return false;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, sharedNoise());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.uniform1i(this.u.u_noise, 0);
    return true;
  }

  // Cloudy or not, what weather (the reading's own: "partly" has fewer clouds than "cloudy") and what wind: a gale
  // races the deck along with it, and a storm thickens it.
  show(on, level, weather, wind) {
    if (this.failed) return;
    if (on) {
      this.weather = CLOUD_LOOKS[weather] ? weather : "cloudy";
      this.push = windPush(wind);
      this.storm = windStorm(wind);
    }
    // read here, after each reading, not on every frame
    this.dark = parseFloat(this.svg.style.getPropertyValue("--ef-darkness")) || 0;
    this.light = this.svg.classList.contains("ef-light");
    super.show(on, level);
  }

  attach() { this.view.overlay(this.canvas, .5); }
  // Soft clouds need no more than the CSS pixels; Medium and Low fewer.
  fit() {
    const width = { high: 1170, medium: 900, low: 600 }[this.level] || 600;
    return this.view.fit(this.canvas, Math.min(this.view.densityCap, 1), width, CLOUD_BAND / 1408);
  }
  // drifting at a calm rate; held still on Low, as the svg's clouds are
  fps() { return this.level === "high" ? 30 : this.level === "medium" ? 20 : 0; }
  look() { return `${this.weather}|${this.dark}|${this.light}|${this.storm}`; }
  lost() { this.view.cloudsLost(); }
  gone() { this.view.cloudsGone(); }

  paint(now) {
    const gl = this.gl, u = this.u, look = CLOUD_LOOKS[this.weather] || CLOUD_LOOKS.cloudy;
    // The deck drifts on clocks of its own: across (signed, the way the wind blows) and on (towards the eye), each
    // run faster in a wind, so a change of wind changes their pace and nothing jumps. Calm, it drifts as it always
    // did, slowly to the left.
    // Their paces ease to a new wind over a few seconds (at once while held still).
    const push = this.push || 0, storm = this.storm || 0;
    if (this.clockAt === undefined) this.across = this.on = now / 1000 % CLOUD_PERIOD;
    const live = this.running(), dt = live && this.clockAt !== undefined ? Math.min(.25, Math.max(0, now - this.clockAt) / 1000) : 0;
    this.clockAt = now;
    const pace = 1 + 9 * Math.abs(push) + 6 * storm, k = live ? 1 - Math.exp(-dt / WIND_EASE) : 1;
    const aimX = push ? -Math.sign(push) * pace : 1;
    this.paceX = (this.paceX ?? aimX) + (aimX - (this.paceX ?? aimX)) * k;
    this.thick = (this.thick ?? storm) + (storm - (this.thick ?? storm)) * k;  // a storm's thickening, eased too
    this.paceY = (this.paceY ?? pace) + (pace - (this.paceY ?? pace)) * k;
    this.across = (this.across + dt * this.paceX) % CLOUD_PERIOD;
    this.on = (this.on + dt * this.paceY) % CLOUD_PERIOD;
    const tx = this.across / CLOUD_PERIOD, ty = this.on / CLOUD_PERIOD, warp = (now / 1000 % CLOUD_PERIOD) / CLOUD_PERIOD;
    gl.uniform4fv(u.u_drift, CLOUD_DRIFT.map((n, i) => fract(n * (i % 2 ? ty : tx))));
    gl.uniform4fv(u.u_warp, CLOUD_WARP.map((n) => fract(n * warp)));
    // a storm lowers the deck into one thick, dark sheet
    const thick = this.thick;
    gl.uniform4f(u.u_look, look.cover - .1 * thick, look.core + .12 * thick, look.reach + 80 * thick, look.soft);
    const inks = CLOUD_INKS[this.light ? "light" : "dark"];
    const [lit, shade] = RAINY.has(this.weather) ? inks.rain : this.weather === "snow" ? inks.snow : inks.day;
    const mix = (a, b) => a.map((v, i) => v + (b[i] - v) * this.dark);
    gl.uniform3fv(u.u_lit, mix(lit, inks.night[0]));
    gl.uniform3fv(u.u_shade, mix(shade, inks.night[1]));
    gl.uniform1f(u.u_alpha, this.fade * Math.min(.95, look.alpha + .2 * thick) * (1 - .2 * this.dark));
    gl.uniform1f(u.u_unit, 1170 / this.width);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}

// ---- The sun

const GLARE_FADE = 1500;  // ms
// Lens flare ghosts along the line from the sun through the middle of the picture: how far along (1: the middle),
// radius (units), strength and tint.
const GHOSTS = [
  [.36, 15, .16, [.8, .88, 1]], [.6, 46, .07, [.55, .78, 1]], [.88, 24, .11, [.6, 1, .78]],
  [1.16, 72, .06, [1, .84, .58]], [1.4, 34, .09, [.82, .68, 1]], [1.62, 112, .04, [.62, .8, 1]],
];
const GLARE_VERTEX = `attribute vec2 a;varying vec2 v_p;
void main(){v_p=vec2((a.x*.5+.5)*1170.,(.5-a.y*.5)*1408.);gl_Position=vec4(a,0.,1.);}`;
const GLARE_FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v_p;  // picture units
uniform vec2 u_sun;  // where the disc is
uniform vec4 u_glare;  // sunlight, how low (warmer), how clear the sky (the ring and the ghosts), fade
${SKY_GLSL}
const vec2 MIDDLE = vec2(585., 640.);
void main() {
  vec2 p = v_p, d = p - u_sun;
  float r = length(d), warm = u_glare.y, clear = u_glare.z;
  float open = sky(p, 12., 0.);  // the glow is in the sky: the house stands in front of it
  vec3 sun = mix(vec3(1., .97, .92), vec3(1., .8, .52), warm);
  // a white-hot core, a wide soft bloom, and a faint veil over the whole picture: light scattered in the lens
  // behind a veil of cloud the disc can be looked at: little core or bloom over it, so its edge shows
  float core = exp(-r * r / 1100.) * mix(.35, 1., clear);
  float bloom = (exp(-r / 110.) * .5 + exp(-r / 290.) * .2) * mix(.55, 1., clear);
  float veil = exp(-r / 620.) * .09;
  float a = atan(d.y, d.x);  // and the faintest rays, only under a clear sky: behind cloud the sun is a soft glow
  float rays = (pow(abs(cos(a * 6. + .7)), 24.) + .6 * pow(abs(cos(a * 9. + 2.1)), 30.)) * exp(-r / 120.) * smoothstep(18., 40., r) * clear;
  vec3 c = sun * ((core + bloom + rays * .1) * open + veil);
  // a halo round the sun, its edge split into colours, red inside and blue outside
  float x = (r - 300.) / 9.;
  vec3 ring = vec3(exp(-(x + 1.7) * (x + 1.7)), exp(-x * x), exp(-(x - 1.7) * (x - 1.7))) * .6 + .4 * exp(-x * x / 16.);
  c += ring * .055 * clear * open;
  // lens flare ghosts: soft discs along the line through the middle, a little brighter at their rims
  vec2 axis = MIDDLE - u_sun;
  float q;
${GHOSTS.map(([k, r, s, t]) => `  q = length(p - u_sun - axis * ${num(k)}) / ${num(r)};
  c += vec3(${t.map(num).join(", ")}) * ${num(s)} * clear * (1. - smoothstep(.8, 1., q)) * (.3 + .7 * smoothstep(.5, .97, q));`).join("\n")}
  c *= u_glare.x * u_glare.w;
  float lum = max(c.r, max(c.g, c.b));
  float grain = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  gl_FragColor = vec4(c + grain * lum, lum * .25);  // mostly added light: what is under it brightens
}`;

// The sun's glare over the whole picture: drawn once, and again only as the sun moves.
class SunGlare extends GpuLayer {
  constructor(view) {
    super(view, GLARE_FADE);
  }

  build(gl) {
    const program = this.program(GLARE_VERTEX, GLARE_FRAGMENT, ["u_sun", "u_glare"]);
    if (!program) return false;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    return true;
  }

  // sun: { x, y } where the disc is, light (0 to 1), warm (0 high, 1 low on the horizon), clear (the sky's clarity)
  show(on, level, sun) {
    if (this.failed) return;
    if (on) this.sun = sun;
    super.show(on, level);
  }

  attach() { this.view.overlay(this.canvas, .6); }
  fit() {
    const width = { high: 900, medium: 700, low: 500 }[this.level] || 500;
    return this.view.fit(this.canvas, Math.min(this.view.densityCap, 1), width);
  }
  fps() { return 20; }
  running() { return super.running() && this.fadeAt > 0; }  // frames only to fade: otherwise it is still
  look() {
    const s = this.sun || {};
    return [Math.round(s.x), Math.round(s.y), s.light?.toFixed(2), s.warm?.toFixed(2), s.clear?.toFixed(2)].join("|");
  }
  lost() { this.view.glareLost(); }
  gone() { this.view.glareGone(); }

  paint() {
    const gl = this.gl, u = this.u, s = this.sun;
    gl.uniform2f(u.u_sun, s.x, s.y);
    gl.uniform4f(u.u_glare, s.light, s.warm, s.clear, this.fade);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}

// ---- Rain

const RAIN_PERIOD = 60;  // s: every drop's fall repeats in this time
const RAIN_FADE = 1200;  // ms for the rain to come or go
const RAIN_MARGIN = 140;  // picture units round the picture where drops leave and come back
const RAIN_SPAN = [1170 + 2 * RAIN_MARGIN, 1408 + 2 * RAIN_MARGIN];
// count at High; length and width (units), alpha, fall (units/s), softness (1 out of focus)
const RAIN_LAYERS = [
  { count: 230, length: [16, 28], width: [.9, 1.2], alpha: [.16, .3], fall: [760, 980], soft: .3 },
  { count: 110, length: [32, 52], width: [1.3, 1.8], alpha: [.22, .36], fall: [1050, 1350], soft: .15 },
  { count: 12, length: [80, 130], width: [4, 6], alpha: [.05, .09], fall: [1500, 1900], soft: 1 },
];
// share of the drops, lean (across for each unit down), speed and length for each kind of rain
const RAIN_KINDS = {
  drizzle: { share: .45, lean: .06, speed: .72, length: .6 },
  rain: { share: 1, lean: .09, speed: 1, length: 1 },
  heavy: { share: 1.7, lean: .13, speed: 1.1, length: 1.15 },
  storm: { share: 1.8, lean: .18, speed: 1.15, length: 1.2 },
};
const RAIN_STRIDE = 12;  // floats per vertex
// Gusts in heavy rain: the fall swings to a steeper and a shallower slant now and then, bends a little on its way
// down, and comes in curtains, heavier and lighter as they sweep across. Never by much and never quickly; every
// term repeats whole times in the period, so the clock still wraps unseen.
const RAIN_LEAN = [[70, 3, 0], [30, 7, 1.7]];  // the slant's swing: [units more across by the bottom, cycles, phase]
const RAIN_BEND = [[9, 1, 3, .6], [5, 2, 7, 2.9]];  // bends: [units across, waves down the picture, cycles, phase]
const RAIN_SURGE = [[1, 4, 0], [-2, 9, 1.3]];  // curtains: [waves across the picture, cycles, phase]
const RAIN_LULL = .45;  // the most of the drops a lull takes away
// how gusty each kind of rain is (a strong wind makes any of it gustier)
const RAIN_GUSTY = { drizzle: 0, rain: .35, heavy: .75, storm: 1 };
// A gale (push ±1) tilts the rain by this much more across for each unit down (about 12°): even a gale's rain still
// falls mostly down. It eases to a new wind (see WIND_EASE).
const RAIN_WIND = .22;
const gustiness = (kind, push = 0) => Math.min(1, (RAIN_GUSTY[kind] ?? .35) + .4 * Math.abs(push));

// What the gusts do at a place in the fall (x, y: 0 to 1 across and down the span) and time t (0 to 1 through the
// period), at a gustiness: units across, and the share of the drops that fall there. The vertex shader's sums.
function rainGust(x, y, t, gusty) {
  const TAU = Math.PI * 2;
  let across = 0, surge = 0;
  for (const [units, n, phase] of RAIN_LEAN) across += units * y * Math.sin(TAU * n * t + phase);
  for (const [units, m, n, phase] of RAIN_BEND) across += units * Math.sin(TAU * (m * y + n * t) + phase);
  for (const [m, n, phase] of RAIN_SURGE) surge += Math.sin(TAU * (m * x + n * t) + phase) / RAIN_SURGE.length;
  return gusty ? [gusty * across, 1 - gusty * RAIN_LULL * (.5 - .5 * surge)] : [0, 1];
}

// The drops as vertices (four per drop, far ones first, then the splashes) and the quads' indices. share: the part of
// each layer drawn. splashes: the svg's, [x, y, rx, ry, seconds, delay] each (every other one on Medium and in drizzle,
// as the svg's). Each drop also says how far across the wind carries it (at a push of one; see RAIN_WIND).
function raindrops(kind = "rain", share = 1, seed = 5, splashes = []) {
  const rnd = seeded(seed), pick = ([a, b]) => a + (b - a) * rnd(), how = RAIN_KINDS[kind] || RAIN_KINDS.rain;
  const cycles = (perSecond) => Math.round(perSecond * RAIN_PERIOD);
  const drops = [];
  for (const layer of RAIN_LAYERS) {
    const n = Math.max(1, Math.round(layer.count * share * how.share));
    for (let i = 0; i < n; i++) {
      // leaning with the wind, a little: push (−1 to 1, strong wind from the right or the left) tilts it up to about
      // 12° more, so even a gale's rain still falls mostly down
      // (the wind's share is not baked in: the shader is told how far the wind has carried the rain, see paint)
      const speed = pick(layer.fall) * how.speed, lean = how.lean * (.85 + .3 * rnd());
      drops.push([rnd(), rnd(), pick(layer.length) * how.length, pick(layer.width),
        Math.max(1, cycles(speed / RAIN_SPAN[1])), cycles(lean * speed / RAIN_SPAN[0]), pick(layer.alpha), layer.soft,
        cycles(RAIN_WIND * speed / RAIN_SPAN[0])]);
    }
  }
  splashes.forEach(([x, y, rx, ry, seconds, delay], i) => {
    if (i % 2 && (share < 1 || kind === "drizzle")) return;
    const n = Math.max(1, cycles(1 / seconds));  // whole splashes in the period, each about as long as the svg's
    drops.push([x, y, rx, ry, n, fract(-delay / seconds), .42, -1, 0]);
  });
  const vertices = new Float32Array(drops.length * 4 * RAIN_STRIDE), indices = new Uint16Array(drops.length * 6);
  drops.forEach((d, i) => {
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([cx, cy], k) => vertices.set([...d.slice(0, 8), cx, cy, d[8], 0], (i * 4 + k) * RAIN_STRIDE));
    indices.set([0, 1, 2, 1, 3, 2].map((k) => i * 4 + k), i * 6);
  });
  return { vertices, indices, count: drops.length };
}

// The svg's splashes, read from the picture: [x, y, rx, ry, seconds, delay] each.
function splashesIn(svg) {
  return [...svg.querySelectorAll("#ef-ripples ellipse")].map((el) => [
    ...["cx", "cy", "rx", "ry"].map((a) => Number(el.getAttribute(a))),
    parseFloat(el.style.animationDuration) || 2, parseFloat(el.style.animationDelay) || 0]);
}

// Where a drop's middle is at a time t (0 to 1 through the period), with the wind's carry so far (0 to 1, the
// shader's clock): the vertex shader's sums, for the tests.
function dropAt(d, t, carried = 0) {
  return [fract(d[0] + d[5] * t + (d[8] || 0) * carried) * RAIN_SPAN[0] - RAIN_MARGIN, fract(d[1] + d[4] * t) * RAIN_SPAN[1] - RAIN_MARGIN];
}

const RAIN_VERTEX = `
attribute vec4 a_a;  // where it starts (0 to 1 across and down), length, width (units); a splash: where, its radii
attribute vec4 a_b;  // falls and drifts across (whole cycles in the period), alpha, softness; a splash: splashes in
                     // the period, phase, alpha, -1
attribute vec4 a_c;  // the quad's corner, carried by the wind (whole cycles in the period at a push of one)
uniform float u_t, u_unit, u_gust;  // through the period (0 to 1); picture units per pixel; gustiness
uniform vec2 u_wind;  // how far the wind has carried the rain (0 to 1, a clock at its pace) and its push now
varying vec2 v_uv;
varying vec3 v_f;  // alpha, softness, a pixel across in the quad's units
varying vec3 v_r;  // a splash's radii now and its line's width (units); none for a drop
const vec2 SPAN = vec2(${RAIN_SPAN[0]}., ${RAIN_SPAN[1]}.);
const float TAU = 6.2831853;
void main() {
  if (a_b.w < 0.) {
    // the svg's ripple: grows from .15 to full size over the first 55%, in by 8%, gone by 55%
    float k = fract(a_b.x * u_t + a_b.y), g = clamp(k / .55, 0., 1.);
    float s = mix(.15, 1., g * g * (3. - 2. * g));
    float alpha = a_b.z * (k < .08 ? k / .08 : max(0., 1. - (k - .08) / .47));
    vec2 r = a_a.zw * s, reach = r + 2. * u_unit;
    v_uv = a_c.xy * reach;
    v_f = vec3(alpha, 0., 0.);
    v_r = vec3(r, max(1.2, 1.5 * u_unit));
    vec2 q = a_a.xy + a_c.xy * reach;
    gl_Position = vec4(q.x / 585. - 1., 1. - q.y / 704., 0., 1.);
    return;
  }
  v_r = vec3(0.);
  vec2 f = vec2(fract(a_a.x + a_b.y * u_t + a_c.z * u_wind.x), fract(a_a.y + a_b.x * u_t));
  // the gusts (see rainGust): shifted across, and the streak turned along its path, d(across)/d(down) and /d(time)
  float across = 0., slope = 0., drift = 0., surge = 0.;
  if (u_gust > 0.) {
${RAIN_LEAN.map(([u, n, ph]) => `    { float k = TAU * ${num(n)} * u_t + ${num(ph)}; across += ${num(u)} * f.y * sin(k); slope += ${num(u)} * sin(k); drift += ${num(u)} * f.y * TAU * ${num(n)} * cos(k); }`).join("\n")}
${RAIN_BEND.map(([u, m, n, ph]) => `    { float k = TAU * (${num(m)} * f.y + ${num(n)} * u_t) + ${num(ph)}; across += ${num(u)} * sin(k); slope += ${num(u)} * TAU * ${num(m)} * cos(k); drift += ${num(u)} * TAU * ${num(n)} * cos(k); }`).join("\n")}
${RAIN_SURGE.map(([m, n, ph]) => `    surge += sin(TAU * (${num(m)} * f.x + ${num(n)} * u_t) + ${num(ph)}) / ${num(RAIN_SURGE.length)};`).join("\n")}
  }
  vec2 dir = normalize(vec2((a_b.y + a_c.z * u_wind.y) * SPAN.x + u_gust * (slope * a_b.x + drift), a_b.x * SPAN.y)), side = vec2(-dir.y, dir.x);
  vec2 at = f * SPAN - ${RAIN_MARGIN}. + vec2(u_gust * across, 0.);
  // never thinner than a pixel and a half: a finer streak is drawn wider and fainter instead of flickering
  float w = max(a_a.w, 1.5 * u_unit);
  // in a lull some drops fade out, each at its own point (a hash of where it starts), so the rain thins and thickens
  float share = 1. - u_gust * ${num(RAIN_LULL)} * (.5 - .5 * surge);
  float mark = fract(sin(dot(a_a.xy, vec2(12.9898, 78.233))) * 43758.5453);
  v_uv = a_c.xy;
  v_f = vec3(a_b.z * a_a.w / w * smoothstep(mark - .06, mark + .06, share), a_b.w, u_unit / w);
  vec2 p = at + dir * a_c.y * a_a.z * .5 + side * a_c.x * w;
  gl_Position = vec4(p.x / 585. - 1., 1. - p.y / 704., 0., 1.);
}`;
const RAIN_FRAGMENT = `
precision mediump float;
varying vec2 v_uv;
varying vec3 v_f;
varying vec3 v_r;
uniform vec3 u_ink;
uniform float u_alpha;
void main() {
  if (v_r.x > 0.) {
    // a splash's ring: the distance to the ellipse, in picture units
    vec2 q = v_uv / v_r.xy;
    float l = max(length(q), .001), d = (l - 1.) / length(q / (v_r.xy * l));
    float a = (1. - smoothstep(v_r.z * .5 - .5, v_r.z * .5 + .5, abs(d))) * v_f.x * u_alpha;
    gl_FragColor = vec4(u_ink * a, a);
    return;
  }
  // across: a fine line, wider and softer out of focus; along: brightest at the head, the tail fading behind it
  float across = exp(-v_uv.x * v_uv.x * mix(7., 2.2, v_f.y));
  float along = smoothstep(-1., .5, v_uv.y) * (1. - smoothstep(.72, 1., v_uv.y));
  float a = clamp(across * along * v_f.x, 0., 1.) * u_alpha;
  gl_FragColor = vec4(u_ink * a, a);
}`;

// The rain's canvas over the picture (and its pulses).
class RainFall extends GpuLayer {
  constructor(view) {
    super(view, RAIN_FADE);
  }

  build(gl) {
    const program = this.program(RAIN_VERTEX, RAIN_FRAGMENT, ["u_t", "u_unit", "u_gust", "u_wind", "u_ink", "u_alpha"]);
    if (!program) return false;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    ["a_a", "a_b", "a_c"].forEach((name, i) => {
      const at = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 4, gl.FLOAT, false, RAIN_STRIDE * 4, i * 16);
    });
    return true;
  }

  // Raining or not, how hard and in what wind; fewer drops on Medium.
  show(on, level, weather, wind) {
    if (this.failed) return;
    const kind = on && RAIN_KINDS[weather] ? weather : this.kind || "rain", share = level === "high" ? 1 : .6;
    if (on) this.push = windPush(wind);
    if (kind !== this.kind || share !== this.share) {
      this.splashes ??= splashesIn(this.svg);
      const { vertices, indices, count } = raindrops(kind, share, 5, this.splashes);
      const gl = this.gl;
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      this.count = count;
      this.kind = kind;
      this.share = share;
      this.drawn = null;
    }
    this.dark = parseFloat(this.svg.style.getPropertyValue("--ef-darkness")) || 0;
    this.light = this.svg.classList.contains("ef-light");
    super.show(on, level);
  }

  attach() { this.view.overlay(this.canvas, 1); }
  fit() { return this.view.fit(this.canvas, Math.min(this.view.densityCap, 2), this.level === "high" ? 2048 : 1280); }
  look() { return `${this.kind}|${this.share}|${this.push}|${this.dark}|${this.light}`; }
  lost() { this.view.rainLost(); }
  gone() { this.view.rainGone(); }

  paint(now) {
    const gl = this.gl, u = this.u;
    gl.uniform1f(u.u_t, (now / 1000 % RAIN_PERIOD) / RAIN_PERIOD);
    gl.uniform1f(u.u_unit, 1170 / this.width);
    // the wind now, easing to the reading's (at once while held still), and how far it has carried the rain
    const live = this.running(), aim = this.push || 0;
    const dt = live && this.clockAt !== undefined ? Math.min(.25, Math.max(0, now - this.clockAt) / 1000) : 0;
    this.clockAt = now;
    this.blow = live && this.blow !== undefined ? this.blow + (aim - this.blow) * (1 - Math.exp(-dt / WIND_EASE)) : aim;
    this.carried = (((this.carried ?? 0) + dt * this.blow) % RAIN_PERIOD + RAIN_PERIOD) % RAIN_PERIOD;
    gl.uniform2f(u.u_wind, this.carried / RAIN_PERIOD, this.blow);
    // held still, no gusts: the streaks stand as they were laid out
    gl.uniform1f(u.u_gust, live ? gustiness(this.kind, this.blow) : 0);
    // pale streaks on the dark picture, grey-blue ones on the light picture's pale sky
    if (this.light) gl.uniform3f(u.u_ink, .3, .36, .45); else gl.uniform3f(u.u_ink, .82, .88, .96);
    gl.uniform1f(u.u_alpha, this.fade * (this.light ? 1.1 : 1) * (1 - .2 * this.dark));
    gl.drawElements(gl.TRIANGLES, this.count * 6, gl.UNSIGNED_SHORT, 0);
  }
}

// ---- Drops on the glass

// In heavy rain, on High only: water on the glass in front of the picture, a seasoning and never the dish. Most of it
// is fine beads, hardly there but for a glint; now and then a heavy splat lands. A drop that has grown too heavy to
// cling (each clings a little differently) sets off down the glass. Most creep: slowly at first, wandering side to
// side, catching on dry patches. Some (the heavier, the likelier) let go and fall like a drip, rushing down nearly
// straight with a long streak behind them until they have shed too much and drag back to a creep. Either way a drop
// sweeps up the beads in its way and draws out a tail behind it. It leaves a line of tiny beads
// where it went, and the water they take from it slows it, until it clings again or runs off the glass. Beads dry and
// shrink away. Each drop is a lens: it shows the picture behind it small and upside down, a little brighter for the
// light it gathers, with a thin edge, a little of the sky reflected round its rim and a soft glint, so it reads as
// clear water and not as a bead of glass; none sits on a reading. The picture it refracts is a snapshot: the svg
// drawn into a small texture once, and again at most once a minute while it changes. The drops are few, so they are
// worked out here, a frame at a time.
const GLASS_FADE = 2500;  // ms
const GLASS_SHOT = 1024;  // px: the snapshot's side (a power of two, for its mip levels)
// for each kind of rain: beads landing a second, the most on the glass at once (trails left aside), the share of them
// that are heavy splats (big enough, some, to run at once)
// (rain: over the 3D scene only)
const GLASS_KINDS = { rain: { rate: 1.9, most: 50, big: .05 }, heavy: { rate: 3.4, most: 80, big: .08 }, storm: { rate: 5, most: 105, big: .11 } };
const GLASS_CAP = 240;  // drops of every sort on the glass, at the very most
const GLASS_PIN = 8;  // units: the least a drop clings at; each holds on until 8 to 10.5
const GLASS_STOP = 5.5;  // units: a running drop shed down to this clings again
const GLASS_STRIDE = 12;  // floats per vertex
// The readings the drops keep off, so the figures stay clear.
const GLASS_LABELS = ["ef-solar-label", "ef-home-name", "ef-home", "ef-extras", "ef-ev-label", "ef-b1-label", "ef-b2-label", "ef-grid-name", "ef-grid"];

// The water on the glass: drops as { x, y, r (units), age, life (s), seed, pin (units: too heavy to cling from here),
// run (it is running), v (units/s), snag (s held back), dx, dy (the way it runs), tail (units), next (units to its
// next trail bead), wob (a merger's wobble, 1 to 0), trail (one left by a runner), dash (units/s: the speed it falls
// at, 0 while it creeps), fall (units/s/s: how fast it gets up to it) }.
class GlassWater {
  constructor(kind = "heavy", seed = 9) {
    this.rnd = seeded(seed);
    this.kind = GLASS_KINDS[kind] ? kind : "heavy";
    this.drops = [];
    this.due = 0;
    this.push = 0;
    this.avoid = null;  // the readings' boxes, [left, top, right, bottom] each (units)
    this.moving = false;
    // not a dry glass when the rain is already on: beads landed some time ago, none of them running yet
    for (let i = 0; i < GLASS_KINDS[this.kind].most * .6; i++) this.land(this.rnd() * 20, false);
    this.sweep();
  }

  bead(x, y, r, age, life) {
    const rnd = this.rnd;
    return { x, y, r, age, life, seed: rnd() * 100, pin: GLASS_PIN + 2.5 * rnd(), run: false, v: 0, snag: 0, dx: 0, dy: 1, tail: 0, next: 0, wob: 0, trail: false, dash: 0, fall: 0 };
  }

  // Whether a drop letting go falls like a drip (and if so, how fast) rather than creeping.
  drip(d, odds) {
    const rnd = this.rnd;
    if (rnd() < odds) Object.assign(d, { dash: 380 + 470 * rnd(), fall: 900 + 700 * rnd() });
  }

  // Whether a drop this far round (x, y) would sit on a reading.
  covers(x, y, margin) {
    const b = this.avoid;
    if (!b) return false;
    for (let i = 0; i < b.length; i += 4) if (x > b[i] - margin && x < b[i + 2] + margin && y > b[i + 1] - margin && y < b[i + 3] + margin) return true;
    return false;
  }

  // A bead lands somewhere off the readings (most of them fine, now and then a heavy splat, which throws a few specks
  // round it) and runs into any it touches.
  land(age = 0, splats = true) {
    const rnd = this.rnd, big = splats && rnd() < GLASS_KINDS[this.kind].big;
    const r = big ? 6.5 + 5 * rnd() : 1 + 5.5 * rnd() ** 2.3;
    let x = 0, y = 0, free = false;
    for (let k = 0; k < 4 && !free; k++) { x = rnd() * 1170; y = rnd() * 1408; free = !this.covers(x, y, r + 8); }
    if (!free) return;
    const drop = this.bead(x, y, r, age, big ? 30 + 30 * rnd() : 14 + 22 * rnd());
    this.drops.push(drop);
    if (big && rnd() < .6) {
      for (let n = 2 + Math.floor(rnd() * 4); n > 0; n--) {
        const a = rnd() * 6.283, far = r * (1.6 + 2.2 * rnd());
        if (this.drops.length < GLASS_CAP) this.drops.push(this.bead(x + Math.cos(a) * far, y + Math.sin(a) * far, .5 + .8 * rnd(), age, 5 + 12 * rnd()));
      }
    }
    this.gather(drop);
  }

  // Every drop this one touches runs into it: the water's area kept, its middle weighted by it, and a wobble as the
  // two settle into one. A running drop takes only what lies ahead of it (not the trail it leaves).
  gather(drop) {
    for (const o of this.drops) {
      if (o === drop || o.gone) continue;
      const ox = o.x - drop.x, oy = o.y - drop.y;
      if (Math.hypot(ox, oy) > (o.r + drop.r) * .9) continue;
      if (drop.run && ox * drop.dx + oy * drop.dy < -drop.r * .2) continue;
      const a = drop.r * drop.r, b = o.r * o.r;
      if (!drop.run) {
        drop.x = (drop.x * a + o.x * b) / (a + b);
        drop.y = (drop.y * a + o.y * b) / (a + b);
      }
      drop.r = Math.sqrt(a + b);
      drop.wob = Math.min(1, drop.wob + 3 * b / (a + b));
      drop.life = Math.max(drop.life, o.life, drop.age + 15);
      if (drop.run) {  // a lurch forward; a creeper that swallows a good deal may let go and fall
        drop.v += 30 * b / (a + b);
        if (!drop.dash && b > a * .35) this.drip(drop, .5);
      } else if (o.run) Object.assign(drop, { run: true, v: o.v, dx: o.dx, dy: o.dy, tail: o.tail, next: o.next, pin: Math.min(drop.pin, o.pin), dash: o.dash, fall: o.fall });
      drop.trail = false;
      o.gone = true;
    }
  }

  sweep() { this.drops = this.drops.filter((d) => !d.gone); }

  // dt seconds on: beads land, heavy drops run down the glass, the rest dry up.
  step(dt) {
    dt = Math.min(dt, .1);
    const how = GLASS_KINDS[this.kind], rnd = this.rnd;
    for (this.due += dt * how.rate; this.due >= 1; this.due--) {
      if (this.drops.length < GLASS_CAP && this.drops.reduce((n, d) => n + (d.trail ? 0 : 1), 0) < how.most) this.land();
    }
    let moving = false;
    for (let i = 0, n = this.drops.length; i < n; i++) {
      const d = this.drops[i];
      if (d.gone) continue;
      d.age += dt;
      d.wob = Math.max(0, d.wob - dt * 2.5);
      if (!d.run && d.r >= d.pin) {
        Object.assign(d, { run: true, v: 0, snag: 0, dx: 0, dy: 1, next: 3 + 6 * rnd(), dash: 0 });
        this.drip(d, .3 + .3 * Math.min(1, Math.max(0, (d.r - GLASS_PIN) / 5)));
      }
      if (d.run) {
        moving = true;
        // pulled down by its weight, held back by the glass. A creeper eases up to its pace, the heavier the faster; a
        // drip gets up to speed at once, as if falling, until it has shed too much and drags back to a creep
        const creep = Math.min(200, 40 + 26 * (d.r - GLASS_STOP));
        if (d.dash && d.r < GLASS_STOP + 1.5) d.dash = 0;
        if (d.snag > 0) { d.snag -= dt; d.v += (creep * .1 - d.v) * Math.min(1, dt * 12); }
        else if (d.dash) d.v = Math.min(d.dash, d.v + d.fall * dt * Math.max(.05, 1 - (d.v / d.dash) ** 2));
        else d.v += (creep - d.v) * Math.min(1, dt * (d.v > creep ? 5 : 1.8));
        // fast, it goes in steps no longer than its own size, so it misses nothing in its way
        const fast = Math.min(1, d.v / 400), go = d.v * dt, steps = Math.min(8, Math.ceil(go / Math.max(2, d.r * .6)) || 1);
        for (let s = 0; s < steps; s++) {
          const dy = go / steps;
          // it wanders side to side along the glass (the faster, the straighter) and the wind leans it a little: at
          // most about 14° in a gale, as its weight still pulls it down
          const dx = dy * ((.22 * Math.sin(d.seed + d.y / 53) + .1 * Math.sin(d.seed * 1.7 + d.y / 17)) * (1 - .7 * fast) + this.push * .25 * (1 - .4 * fast));
          d.x += dx;
          d.y += dy;
          const way = Math.hypot(dx, dy);
          if (way > 1e-6) {
            const k = Math.min(1, dt / steps * 8);
            d.dx += (dx / way - d.dx) * k;
            d.dy += (dy / way - d.dy) * k;
            const len = Math.hypot(d.dx, d.dy) || 1;
            d.dx /= len;
            d.dy /= len;
          }
          // a dry patch: the smaller it is, the likelier it snags; a drip is seldom caught, but may stop falling if it is
          if (d.snag <= 0 && rnd() < dy / (d.dash ? 500 + 50 * d.r : 90 + 24 * d.r)) {
            d.snag = d.dash ? .03 + .08 * rnd() : .06 + .28 * rnd();
            if (d.dash && rnd() < .4) d.dash = 0;
          }
          // the trail: a fine bead left behind every so often, its water taken from the drop (finer and further apart
          // behind a fast one, which leaves less of itself on the glass)
          d.next -= way;
          for (let k = 0; d.next <= 0 && k < 3; k++) {
            const r = d.r * (.09 + .16 * rnd() ** 2) * (1 - .3 * fast), back = d.r * 1.05 + r + 1 - d.next;
            d.next += r * (4 + 7 * rnd()) * (1 + .8 * fast);
            const x = d.x - d.dx * back + (rnd() - .5) * d.r * .45 * (1 - .5 * fast), y = d.y - d.dy * back;
            if (this.drops.length < GLASS_CAP && !this.covers(x, y, r + 4)) {
              d.r = Math.sqrt(d.r * d.r - r * r);
              const t = this.bead(x, y, r, 0, 10 + 22 * rnd());
              t.trail = true;
              this.drops.push(t);
            }
          }
          if (d.next <= 0) d.next = 1;
          this.gather(d);
        }
        if (d.r < GLASS_STOP) {  // too little left to run on: it clings again, and must grow a little more to go on
          Object.assign(d, { run: false, v: 0, snag: 0, dash: 0, pin: d.r + 1.5 + 2 * rnd() });
          d.life = Math.max(d.life, d.age + 15 + 20 * rnd());
        }
      }  // a bead holds still where it landed, whatever the wind
      // the tail draws out with speed (a falling drip's into a long streak) and draws back in as the drop slows
      const tail = d.run ? d.r * (.4 + Math.min(1.6, d.v / 80) + Math.min(2.2, Math.max(0, d.v - 200) / 180)) : 0;
      d.tail += (tail - d.tail) * Math.min(1, dt * 6);
      if (d.tail < .05) d.tail = 0;
      if (d.age > d.life || d.y - d.r - d.tail > 1408 || d.x < -40 || d.x > 1210) d.gone = true;
    }
    this.moving = moving;
    this.sweep();
  }

  // The drops as quads for the shader: [x, y, rx, ry], [alpha, seed, tail, running] and [corner, the way it runs]
  // each. A bead lands in a blink, wobbles a moment after a merger, and shrinks away in its last seconds as it dries.
  vertices(out) {
    const n = this.drops.length;
    if (!out || out.length < n * 4 * GLASS_STRIDE) out = new Float32Array(Math.max(n, 64) * 8 * GLASS_STRIDE);
    this.drops.forEach((d, i) => {
      const dry = Math.max(0, Math.min(1, (d.life - d.age) / 4)), size = d.r * Math.min(1, d.age / .06) * (.5 + .5 * dry);
      const wob = d.wob * .14 * Math.sin(d.age * 26), stretch = d.run ? Math.min(.24, d.v / 1500) : 0;
      const rx = size * (1 + wob - stretch * .6), ry = size * (1 - wob + stretch);
      for (let k = 0; k < 4; k++) {
        let o = (i * 4 + k) * GLASS_STRIDE;
        out[o++] = d.x; out[o++] = d.y; out[o++] = rx; out[o++] = ry;
        out[o++] = dry; out[o++] = d.seed; out[o++] = d.tail; out[o++] = d.run ? 1 : 0;
        out[o++] = k & 1 ? 1 : -1; out[o++] = k & 2 ? 1 : -1; out[o++] = d.dx; out[o] = d.dy;
      }
    });
    return out;
  }
}
const GLASS_VERTEX = `
attribute vec4 a_a;  // where (units), radii (units)
attribute vec4 a_b;  // alpha, its shape's seed, its tail's length (units), running (1)
attribute vec4 a_c;  // the quad's corner, the way it runs
uniform float u_unit;  // picture units per pixel
uniform vec4 u_labels[${GLASS_LABELS.length}];  // the readings' boxes (units)
varying vec2 v_p;  // where in the drop (units from its middle)
varying vec2 v_c;  // its middle in the snapshot (0 to 1)
varying vec2 v_dir;  // the way it runs
varying vec4 v_d;  // its radii, its tail's length, alpha
varying vec4 v_s1, v_s2;  // its outline's wobbles: [size, phase] for 2, 3 and 5 lobes, and how much fuller at the bottom
varying float v_px;  // units per pixel
const vec2 PIC = vec2(1170., 1408.);
const float TAU = 6.2831853;
float hash(float n) { return fract(sin(n) * 43758.5453); }
void main() {
  vec2 at = a_a.xy, radii = max(a_a.zw, vec2(.001));
  float r = max(radii.x, radii.y), alpha = a_b.x, tail = a_b.z, shape = a_b.y;
  // none over a reading: a drop fades as it nears one (a running one passes by faintly)
  for (int i = 0; i < ${GLASS_LABELS.length}; i++) {
    vec4 b = u_labels[i];
    vec2 o = max(b.xy - at, at - b.zw);
    float d = length(max(o, 0.)) + min(max(o.x, o.y), 0.);
    alpha *= mix(a_b.w * .2, 1., smoothstep(r, r + 14., d));
  }
  // the finest beads, a pixel or two across, are only just there
  alpha *= .45 + .55 * smoothstep(.8, 3., r / max(u_unit, .001));
  // no two alike: an outline wobbling a little, fuller at the bottom (the water sags); round when tiny or running
  float wobble = smoothstep(2., 8., r) * (1. - .6 * a_b.w);
  v_s1 = vec4(.07 * hash(shape + .1) * wobble, TAU * hash(shape + .2), .06 * hash(shape + .3) * wobble, TAU * hash(shape + .4));
  v_s2 = vec4(.035 * hash(shape + .5) * wobble, TAU * hash(shape + .6), .06 + .05 * hash(shape + .7), 0.);
  vec2 dir = length(a_c.zw) > .01 ? normalize(a_c.zw) : vec2(0., 1.), side = vec2(-dir.y, dir.x);
  // the quad: round the drop and back along its tail, with room for the wobbles and the edge's anti-aliasing
  float pad = r * .3 + 1.5 * u_unit;
  float along = a_c.y > 0. ? r + pad : -(r + tail + pad);
  v_p = dir * along + side * a_c.x * (r + pad);
  v_c = at / PIC;
  v_dir = dir;
  v_d = vec4(radii, tail, alpha);
  v_px = u_unit;
  vec2 p = at + v_p;
  gl_Position = vec4(p.x / 585. - 1., 1. - p.y / 704., 0., 1.);
}`;
const GLASS_FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v_p, v_c, v_dir;
varying vec4 v_d, v_s1, v_s2;
varying float v_px;
uniform sampler2D u_pic;
uniform vec4 u_look;  // glint, edge, fade, how many times smaller a drop shows the picture round it (in its middle)
uniform vec3 u_sky;  // the light its rim reflects
const vec2 PIC = vec2(1170., 1408.);
// The drop's outline as a distance (units, below 0 inside), how wide the water is there (units) and how far down
// its tail (0 in the head, 1 at the tail's end): a round head whose edge wobbles by w, run together with a narrow
// film of water drawn out behind it.
vec3 shape(vec2 p, float w) {
  float rh = min(v_d.x, v_d.y), dh = (length(p / v_d.xy) / w - 1.) * rh, len = v_d.z;
  if (len < .05) return vec3(dh, rh, 0.);
  vec2 q = vec2(abs(dot(p, vec2(-v_dir.y, v_dir.x))), -dot(p, v_dir));  // across, and back along the tail
  float r1 = rh * .48, r2 = rh * .26, b = (r1 - r2) / len, a = sqrt(max(0., 1. - b * b)), k = dot(q, vec2(-b, a)), dt;
  if (k < 0.) dt = length(q) - r1;
  else if (k > a * len) dt = length(q - vec2(0., len)) - r2;
  else dt = dot(q, vec2(a, b)) - r1;
  float s = rh * .45, h = clamp(.5 + .5 * (dt - dh) / s, 0., 1.), down = clamp(q.y / len, 0., 1.);
  return vec3(mix(dt, dh, h) - s * h * (1. - h), mix(mix(r1, r2, down), rh, h), (1. - h) * down);
}
void main() {
  float t = atan(v_p.y, v_p.x);
  float w = 1. + v_s1.x * sin(2. * t + v_s1.y) + v_s1.z * sin(3. * t + v_s1.w) + v_s2.x * sin(5. * t + v_s2.y)
    + v_s2.z * sin(t);  // sin(t) is largest straight down
  vec3 s = shape(v_p, w);
  // the tail is a thin film, thinning out the further back it reaches
  float a = clamp(.5 - s.x / v_px, 0., 1.) * v_d.w * u_look.z * (1. - .7 * s.z);
  if (a <= 0.) { gl_FragColor = vec4(0.); return; }
  // its slope: steep at the edge and flat on top, facing out across the outline
  float e = max(v_px * .5, .2);
  vec2 g = vec2(shape(v_p + vec2(e, 0.), w).x - shape(v_p - vec2(e, 0.), w).x, shape(v_p + vec2(0., e), w).x - shape(v_p - vec2(0., e), w).x);
  g /= length(g) + 1e-5;
  float top = clamp(-s.x / max(s.y, .001), 0., 1.);  // 0 at the edge, 1 on top
  vec3 n = vec3(g * (1. - top) * .9 * (1. - .5 * s.z), 0.);
  n.z = sqrt(1. - dot(n.xy, n.xy));
  // through it, the picture round it: a wide view, small, sharp and upside down, whatever the drop's size (a tiny
  // wide-angle lens, squeezing more in towards its rim), a little brighter for the light the lens gathers
  float rho = 1. - top, look = s.y * (1. + u_look.w) / .9 * (1. + .8 * rho * rho);
  vec3 c = texture2D(u_pic, v_c + (v_p - n.xy * look) / PIC, -1.).rgb * (1.05 + .1 * top);
  // round the rim, a little of the sky behind the onlooker, most along the top
  float rim = pow(1. - n.z, 3.);
  c = mix(c, u_sky, clamp(rim * (.45 - .3 * g.y), 0., 1.));
  // a thin darker edge, a little heavier at the bottom where the water meets the glass
  float edge = 1. - clamp(-s.x / max(v_px * 1.2, s.y * .14), 0., 1.);
  c *= 1. - u_look.y * edge * (.7 + .3 * max(0., g.y));
  // light through it gathers low inside it; up top a small, sharp glint (the surface is smooth water), the light
  // being above and to the left, with a faint sheen round it; on a drop a few pixels across it softens, so it never
  // sparkles
  c += .12 * u_look.x * u_sky * smoothstep(.08, .4, top) * (1. - smoothstep(.4, .75, top)) * max(0., g.y);
  vec3 hv = normalize(normalize(vec3(-.35, -.75, .55)) + vec3(0., 0., 1.));
  float spec = max(dot(n, hv), 0.), soft = clamp(v_px / max(s.y, .001) * .04, .0015, .02);
  c += vec3(u_look.x * (1.7 * smoothstep(.993 - soft, .993 + soft, spec) + .18 * pow(spec, 40.)));
  gl_FragColor = vec4(c * a, a);
}`;
// The drops' canvas over the picture, its rain and pulses (under the frost on the glass).
class GlassDrops extends GpuLayer {
  constructor(view) {
    super(view, GLASS_FADE);
  }

  build(gl) {
    const program = this.program(GLASS_VERTEX, GLASS_FRAGMENT, ["u_unit", "u_pic", "u_look", "u_sky", "u_labels"]);
    if (!program) return false;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    ["a_a", "a_b", "a_c"].forEach((name, i) => {
      const at = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 4, gl.FLOAT, false, GLASS_STRIDE * 4, i * 16);
    });
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, Uint16Array.from({ length: GLASS_CAP * 6 }, (_, i) => Math.floor(i / 6) * 4 + [0, 1, 2, 1, 3, 2][i % 6]), gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(this.u.u_pic, 0);
    this.labels = new Float32Array(GLASS_LABELS.length * 4).fill(-1000);  // none yet
    return true;
  }

  show(on, level, weather, wind) {
    if (this.failed) return;
    if (on) {
      const kind = GLASS_KINDS[weather] ? weather : "heavy";
      if (!this.water) this.water = new GlassWater(kind);
      this.water.kind = kind;
      this.water.avoid = this.labels;
      this.water.push = windPush(wind);
    }
    this.light = this.svg.classList.contains("ef-light");
    this.wanted = on;
    if (on) { this.snapshot(); this.measure(); }
    super.show(on && !!this.shot, level);
  }
  // Where the readings are, in picture units: measured again only when one could have moved or changed size.
  measure() {
    const svg = this.svg, els = GLASS_LABELS.map((id) => svg.querySelector(`#${id}`));
    const key = [...svg.classList].join(" ") + "|" + els.map((el) => el ? `${el.textContent.length}:${el.getAttribute("display")}` : "").join();
    if (key === this.labelKey) return;
    const box = svg.getBoundingClientRect();
    if (!box.width || !box.height) return;
    this.labelKey = key;
    let { left, top, width, height } = box;
    if (width / height > 1170 / 1408) { left += (width - height * 1170 / 1408) / 2; width = height * 1170 / 1408; }
    else top += (height - width * 1408 / 1170) / 2;
    const k = 1170 / width;
    this.labels.fill(-1000);
    els.forEach((el, i) => {
      const r = el?.getBoundingClientRect();
      if (r?.width && r.height) this.labels.set([(r.left - left) * k, (r.top - top) * k, (r.right - left) * k, (r.bottom - top) * k], i * 4);
    });
    this.drawn = null;
  }

  // The picture under the glass, drawn small into the texture the drops refract: first at once, then again at most
  // once a minute, when it has changed (the sky, the lights, the theme). Without it (a browser that will not draw the
  // svg into a texture) there are no drops.
  snapshot() {
    const svg = this.svg, key = [svg.getAttribute("class"), svg.getAttribute("style"), svg.getAttribute("data-weather"), svg.getAttribute("data-time")].join("|");
    if (this.taking || key === this.shotKey || (this.shot && performance.now() - this.shotAt < 60000)) return;
    // Over the 3D scene, the scene is what lies under the glass: a frame of it, copied at once.
    if (this.view.scene) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = GLASS_SHOT;
      if (!this.view.scene.capture(canvas.getContext("2d"), GLASS_SHOT, GLASS_SHOT)) {
        clearTimeout(this.retry);  // not drawn yet: in a moment
        this.retry = setTimeout(() => { if (this.wanted && !this.dead) this.snapshot(); }, 500);
        return;
      }
      const gl = this.gl;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
      gl.generateMipmap(gl.TEXTURE_2D);
      this.shot = true;
      this.shotKey = key;
      this.shotAt = performance.now();
      this.drawn = null;
      if (this.wanted) super.show(true, this.level);
      return;
    }
    this.taking = true;
    const clone = svg.cloneNode(true);
    clone.querySelectorAll("foreignObject").forEach((el) => el.remove());  // HTML in it would taint the snapshot
    clone.setAttribute("width", GLASS_SHOT);
    clone.setAttribute("height", GLASS_SHOT);
    clone.setAttribute("preserveAspectRatio", "none");
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml" }));
    const img = new Image(GLASS_SHOT, GLASS_SHOT);
    const done = (ok) => {
      URL.revokeObjectURL(url);
      this.taking = false;
      if (this.dead) return;
      if (!ok) { this.shotFailed = true; return; }
      this.shot = true;
      this.shotKey = key;
      this.shotAt = performance.now();
      this.drawn = null;
      if (this.wanted) super.show(true, this.level);
    };
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = GLASS_SHOT;
        canvas.getContext("2d").drawImage(img, 0, 0, GLASS_SHOT, GLASS_SHOT);
        const gl = this.gl;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
        gl.generateMipmap(gl.TEXTURE_2D);
        done(true);
      } catch { done(false); }
    };
    img.onerror = () => done(false);
    img.src = url;
  }

  // The picture under the glass changed altogether (the 3D scene came or went): a new snapshot now.
  retake() {
    this.shotKey = null;
    this.shotAt = 0;
    if (this.wanted) this.snapshot();
  }

  attach() { this.view.overlay(this.canvas, 1.5); }
  fit() { return this.view.fit(this.canvas, Math.min(this.view.densityCap, 2), 2048); }
  fps() { return this.water?.moving ? Infinity : 30; }  // beads only land and dry: 30 frames a second, unless one runs
  look() { return `${this.light}|${this.shotAt}|${this.labels.join()}`; }  // held still, the water waits
  lost() { this.view.dropsLost(); }
  gone() { this.view.dropsGone(); }

  paint(now) {
    const gl = this.gl, u = this.u, water = this.water;
    if (!water) return;
    if (this.running() && this.at) water.step((now - this.at) / 1000);
    this.at = now;
    this.verts = water.vertices(this.verts);
    const n = Math.min(water.drops.length, GLASS_CAP);
    gl.bufferData(gl.ARRAY_BUFFER, this.verts.subarray(0, n * 4 * GLASS_STRIDE), gl.DYNAMIC_DRAW);
    gl.uniform1f(u.u_unit, 1170 / this.width);
    // on the light picture's pale sky a bright rim would read as a milky blob: there a smaller glint, and the rim
    // reflects a sky only a little lighter than the one behind
    gl.uniform4f(u.u_look, this.light ? .3 : .42, this.light ? .22 : .28, this.fade, 9);
    if (this.light) gl.uniform3f(u.u_sky, .86, .9, .95);
    else gl.uniform3f(u.u_sky, .36, .41, .5);
    gl.uniform4fv(u.u_labels, this.labels);
    gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, 0);
  }
}

const packBody = [0x27282d, 0x343539], packGlass = [0x202126, 0x272a31];
const createEnergyScene = (() => {
const SCENE_LUNAR = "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";
const SCENE_STARS = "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";
// Metres, +Y up. The origin is the foot of the garage's near corner.
// Colours are sRGB under the overcast sky. Both finishes share the same mesh.
const finishes = {
  wall:     [0x18191c, 0xdedfe3],
  reveal:   [0x1e1f22, 0xa5a7ae],
  roof:     [0x393a3d, 0x828590],
  edge:     [0x292a2d, 0x54575d],
  recess:   [0x0d0e11, 0x393c43],
  shutter:  [0x363840, 0x898e96],
  lining:   [0x39393c, 0x928f8c],
  slab:     [0x343539, 0x777577],
  rubber:   [0x121318, 0x191a1e],
  silver:   [0xaab2bd, 0xb2bac4],
  canopy:   [0x0c111a, 0x101620],
  tail:     [0x140f15, 0x191319],
  valance:  [0x1d2026, 0x24272d],
  alloy:    [0xb5bbc4, 0xc1c7ce],
  graphite: [0x343840, 0x3e424a],
  charger:  [0xebe9e6, 0xfaf9f6],
  evFeed:   [0x606169, 0x959599],
  evCable:  [0x202127, 0x28282d],
  indicator:[0x67f6ba, 0x4ee9a9],
  door:     [0x454649, 0x85888c],
  porch:    [0xffdaa1, 0xffe8bc],
  frame:    [0x101217, 0x22262c],
  glass:    [0x1e2736, 0x34435a],
  body1:    packBody,
  body2:    packBody,
  face1:    packGlass,
  face2:    packGlass,
  led1:     [0x97d7ae, 0x59bf87],
  led2:     [0x90bdf7, 0x569de1],
  window:   [0xc8a680, 0xefd4ac],
  trim:     [0x17171a, 0x52555e],
  metal:    [0x676973, 0x9d9fa7],
  nickel:   [0x999ba3, 0xb5bac1],
  fir:      [0x395b49, 0x41674d],
  solar:    [0x48484c, 0x808493],
  home:     [0x48484c, 0x808493],
  grid:     [0x48484c, 0x808493],
  pack1:    [0x48484c, 0x808493],
  pack2:    [0x48484c, 0x808493],
};

const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], axes = [X, Y, Z];
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, k) => a.map(v => v * k);
const unit = a => mul(a, 1 / Math.hypot(...a));
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];

const garageBay = { centre: -3.02, width: 4.84, height: 2.252 };
// The finished wall and its skirting sit beyond the left jamb.
const bayWallZ = garageBay.centre-garageBay.width/2-.06;
const chargerX = 2.22, chargerY = .835, carZ = -2.76;
const rearAxle = 1.035, frontAxle = 4.23, wheelRadius = .355, archRadius = .389;
const panelHeight = .54, trackDepth = .265;
const packDepth = .16, packFront = packDepth+.012;
const packLineY = 1.414, lineGap = .15;

// In the gap past the window, inside the card's crop even when the phone tilts.
const firBase = [8.33,0,.73];

// Separate, double-sided triangles so no branches are built or submitted out of season.
// As in houseMesh: position, normal, UV (exposure along the bough, shoot tip), material.
function firMesh() {
  const data = [], id = Object.keys(finishes).indexOf("fir");
  let seed = 74653;
  const random = () => (seed = seed*16807%2147483647)/2147483647;
  const radial = a => [Math.cos(a),0,Math.sin(a)];
  function triangle(a,b,c,n,reach,tip) {
    data.push(...a,...n,reach,0,id, ...b,...n,reach,0,id, ...c,...n,reach,tip,id);
  }
  const height = 2.88, crown = add(firBase,mul(Y,height));
  for (let i=0; i<10; i++) {
    const at = k => add(firBase,mul(radial(k*Math.PI/5),.063));
    triangle(at(i),at(i+1),crown,radial((i+.5)*Math.PI/5),-1,0);
  }
  // A main shoot and two rows of shorter, rising tips form each flat spray.
  function spray(root,axis,side,reach) {
    const r = Math.min(.055,Math.hypot(...axis)*.24);
    const normal = unit(add(unit(axis),mul(Y,.55+random())));
    function blade(at,tip,across) {
      triangle(sub(at,across),add(at,across),tip,normal,reach,1);
    }
    const end = add(root,axis);
    blade(root,end,mul(side,r));
    blade(root,end,mul(Y,r*.73));
    for (const sign of [-1,1]) for (let k=0; k<4; k++) {
      const t = .17*k+random()*.1;
      const start = add(root,mul(axis,t));
      const tip = add(add(start,mul(axis,.28+random()*.14)),
        add(mul(side,sign*r*(1.8-t)),mul(Y,r*(random()-.27))));
      blade(start,tip,mul(side,r*.54));
    }
  }
  // Stagger successive whorls. Older limbs sweep down, then turn up at their ends.
  for (let level=0; level<16; level++) {
    const t = level/16, branches = 9-Math.floor(t*4);
    const h = .5+t*2.32, radius = .83*(1-t)**.76;
    for (let i=0; i<branches; i++) {
      const a = level*2.4+(i+.42*random())*2*Math.PI/branches;
      const out = radial(a), side = radial(a+Math.PI/2);
      const length = radius*(.77+.25*random());
      const base = add(firBase,mul(Y,h+random()*.095));
      const droop = .54+random()*.26-.45*t;
      function limb(s) {
        return add(base,add(mul(out,length*s),mul(Y,length*s*(.45*s-droop))));
      }
      const steps = Math.ceil(3+length*5);
      for (let k=0; k<steps; k++) {
        const s = k/steps;
        for (const sign of [-1,1]) {
          const start = limb(s+.06*random());
          const dir = unit(add(out,mul(side,sign*(.52+random()*.66))));
          const span = (.065+length*.38)*(1-.57*s)*(.84+random()*.31);
          const axis = mul(add(dir,mul(Y,.48*t+.48*s+random()*.46-.51)),span);
          spray(start,axis,unit(cross(dir,Y)),s);
        }
      }
      spray(limb(.77),add(mul(out,.31*length),mul(Y,.072+random()*.08)),side,1);
    }
  }
  spray(add(crown,mul(Y,-.22)),mul(Y,.26),X,1);
  return new Float32Array(data);
}

// A low-headroom door has two tracks. The hinges turn inside the opening,
// while the top roller takes a tighter bend so the closed door sits flush.
function shutterPose(open) {
  const ceiling = 2.26, radius = .22, bend = ceiling-radius;
  const travel = bend+radius*Math.PI/2;
  function track(s,rise=bend) {
    if (s<=rise) return [trackDepth,s];
    const r = ceiling-rise, turn = r*Math.PI/2;
    // Both rails run flat immediately after the quarter turn.
    if (s>=rise+turn) return [trackDepth+r+s-rise-turn,ceiling];
    const a = (s-rise)/r;
    return [trackDepth+r*(1-Math.cos(a)),rise+r*Math.sin(a)];
  }
  const pose = [];
  // Ease at the stops and keep a steady speed through the middle hinges.
  const ramp = .16, edge = Math.min(open,1-open);
  const distance = edge<ramp ? edge*edge/(2*ramp) : edge-ramp/2;
  let s = travel*(open<.5 ? distance/(1-ramp) : 1-distance/(1-ramp));
  for (let i=0; i<4; i++) {
    const [x,y] = track(s);
    const rise = i===3 ? 4*panelHeight : bend;
    // Measure across the bend, keeping each pair of hinges one panel apart.
    if (s+panelHeight>rise && (s<travel || i===3)) {
      let lo = s+panelHeight, hi = lo+radius;
      for (let j=0; j<16; j++) {
        const mid = (lo+hi)/2, [u,v] = track(mid,rise);
        if (Math.hypot(u-x,v-y)<panelHeight) lo = mid;
        else hi = mid;
      }
      s = lo;
    } else s += panelHeight;
    const [u,v] = track(s,rise);
    pose.push(x,y,(u-x)/panelHeight,(v-y)/panelHeight);
  }
  return pose;
}

function houseMesh(routes = {}) {
  // Each face has its own UVs, including a full 0..1 rectangle for each module.
  const vertices = [], indices = [], materials = Object.keys(finishes);
  function vertex(p, n, material, u, v) {
    const index = vertices.length / 9;
    vertices.push(...p, ...n, u, v, materials.indexOf(material));
    return index;
  }
  function face(material, points, normal, u) {
    const [a,b,c] = points;
    const n = unit(cross(sub(b,a), sub(c,a)));
    const flip = normal && dot(n, normal) < 0;
    const start = vertices.length / 9;
    points.forEach((p, i) => vertex(p, flip ? mul(n,-1) : n, material, u ?? +(i===1 || i===2), +(i>=2)));
    for (let i = 2; i < points.length; i++) {
      if (flip) indices.push(start, start+i, start+i-1);
      else indices.push(start, start+i-1, start+i);
    }
  }

  // Oriented solid with optional cut edges. The chamfer is real so thin highlights
  // on an enclosure or sill survive changes of light and viewing direction.
  function box(material, centre, size, bevel = 0, basis = axes) {
    const half = size.map(v => v/2 - bevel);
    const corner = (signs, axis) => basis.reduce((p, dir, i) =>
      add(p, mul(dir, signs[i] * (half[i] + (axis === i ? bevel : 0)))), centre);
    for (let i = 0; i < 3; i++) {
      const j = (i+1)%3, k = (i+2)%3;
      for (const s of [-1,1]) {
        const at = (u,v) => {
          const signs = [];
          signs[i] = s; signs[j] = u; signs[k] = v;
          return signs;
        };
        face(material, [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v]) => corner(at(u,v),i)), mul(basis[i],s));
        if (!bevel) continue;
        for (const t of [-1,1]) {
          const a = at(t,-1), b = at(t,1);
          face(material, [corner(a,i), corner(a,j), corner(b,j), corner(b,i)], mul(basis[i],s));
          if (i === 0) for (const signs of [a,b]) {
            face(material, [0,1,2].map(d => corner(signs,d)), mul(X,s));
          }
        }
      }
    }
  }

  // Sweep a rectangular section around the bends. Adjacent lengths meet on
  // the angle bisector. U counts picture units away from the meter box.
  // The pipe continues under its fittings, but the pulse runs edge to edge.
  function line(material, path, width, inset = 0, sharedScale) {
    const thickness = .06, start = vertices.length;
    const across = path[0][0] === path[1][0] ? X : Y;
    let along = 0, previous;
    path.forEach((p, i) => {
      const incoming = i && unit(sub(p,path[i-1]));
      const outgoing = i<path.length-1 && unit(sub(path[i+1],p));
      const tangent = incoming && outgoing ? unit(add(incoming,outgoing)) : incoming || outgoing;
      const side = mul(across, width/2);
      const depth = mul(cross(tangent,across), thickness/(2*dot(tangent,incoming || outgoing)));
      const section = [add(add(p,side),depth), add(sub(p,side),depth),
                       sub(sub(p,side),depth), sub(add(p,side),depth)];
      if (!i) face(material,section,mul(tangent,-1),0);
      else {
        const end = along+Math.hypot(...sub(p,path[i-1]));
        for (let j=0; j<4; j++) {
          const k = (j+1)%4;
          const n = unit(cross(sub(previous[k],previous[j]),incoming));
          const a = vertex(previous[j],n,material,along,0);
          const b = vertex(previous[k],n,material,along,1);
          const c = vertex(section[k],n,material,end,1);
          const d = vertex(section[j],n,material,end,0);
          indices.push(a,b,c,a,c,d);
        }
        along = end;
      }
      if (!outgoing) face(material,section,tangent,along);
      previous = section;
    });
    const scale = sharedScale ?? (routes[material] ?? 1)/(along-inset);
    for (let i=start+6; i<vertices.length; i+=9) vertices[i] = (vertices[i]-inset)*scale;
  }

  // Tile the outer wall around the openings. All inserts use the same local
  // coordinates: across the opening, up from its sill, and into the wall.
  function wall(origin, across, start, end, height, openings, peak) {
    const normal = cross(across,Y), basis = [across,Y,normal];
    const at = (u,y,d=0) => add(add(origin,mul(across,u)),sub(mul(Y,y),mul(normal,d)));
    function panel(l,r,b,t,d=0,material="wall") {
      if (t<=b || r<=l) return;
      const tl = at(l,t,d), tr = at(r,t,d);
      face(material,[at(l,b,d),at(r,b,d),tr,tl],normal);
      // Share each top edge with its own gable triangle. One long edge
      // spanning several wall sections can open hairline gaps on rotation.
      if (peak && t===height) face("wall",[tl,tr,peak],normal);
    }
    let cursor = start;
    for (const {centre,bottom,width:w,height:h,insert} of openings) {
      const l = centre-w/2, r = centre+w/2, top = bottom+h, depth = .23;
      panel(cursor,l,0,height);
      panel(l,r,0,bottom);
      panel(l,r,top,height);
      cursor = r;
      if (!insert) continue;  // shared space between the two buildings
      const corners = [[l,bottom],[r,bottom],[r,top],[l,top]];
      corners.forEach(([u,y],i) => {
        const [v,z] = corners[(i+1)%4];
        face("reveal",[at(u,y),at(v,z),at(v,z,depth),at(u,y,depth)],
          sub(at(centre,bottom+h/2),at(u,y)));
      });
      if (insert!==sectionalDoor) panel(l,r,bottom,top,depth,"recess");
      const part = (m,x,y,d,sx,sy,sd,b) =>
        box(m,at(centre+x,bottom+y,d),[sx,sy,sd],b,basis);
      insert(part,w,h);
    }
    panel(cursor,end,0,height);
  }

  function windowFrame(part,w,h) {
    const rail = .097, clear = h-2*rail;
    for (const s of [-1,1]) {
      part("trim",s*(w-rail)/2,h/2,.116,rail,clear,.128,.006);
      part("trim",0,h/2+s*(h-rail)/2,.116,w,rail,.128,.006);
    }
    part("window",0,h/2,.199,w-.14,h-.14,.024);
    part("trim",0,h/2,.148,.106,clear,.072,.006);
    for (const s of [-1,1]) part("trim",s*(w-2*rail+.106)/4,h/2,.148,
      (w-2*rail-.106)/2,.095,.072,.006);
    part("edge",0,.021,.027,w,.042,.052,.005);
  }

  function entryDoor(part,w,h) {
    for (const s of [-1,1]) part("trim",s*(w-.084)/2,(h-.078)/2,.101,.084,h-.078,.124,.005);
    part("trim",0,h-.039,.101,w,.078,.124,.005);
    part("door",0,(h-.078)/2,.177,w-.172,h-.098,.068,.009);
    part("trim",.361,.878,.134,.073,.143,.024,.005);
    part("metal",.361,.928,.077,.038,.035,.096,.006);
    part("metal",.284,.928,.026,.192,.036,.038,.006);
  }

  function sectionalDoor(part,w,h) {
    for (const s of [-1,1]) part("edge",s*(w-.098)/2,(h-.094)/2,.133,.098,h-.094,.194,.007);
    part("recess",0,h-.047,.134,w,.094,.19,.006);
    part("metal",0,h-.116,.093,w-.18,.047,.06,.007);
    for (let i=0; i<4; i++) {
      const start = vertices.length;
      part("shutter",0,(i+.5)*panelHeight,trackDepth,w-.115,panelHeight,.052,.004);
      // Both edges of a joint share a height but belong to different panels.
      for (let j=start; j<vertices.length; j+=9) {
        vertices[j+6] = i;
        vertices[j+7] = vertices[j+1]/panelHeight-i;
      }
    }
  }
  // Each gable shares a centreline with its roof.
  const garage = garageBay.centre, house = -7.68;

  function roof(cx, height, ridge) {
    // Each half is a simple slab cut vertically at the ridge and eaves.
    const length = 7.62, run = 3.2, fall = 1.9, depth = Math.hypot(run,fall);
    for (const side of [-1,1]) {
      const section = x => [[x,height+.068,ridge],[x,height+.068-fall,ridge+run*side],
        [x,height-.047-fall,ridge+run*side],[x,height-.047,ridge]];
      const l = section(cx-length/2), r = section(cx+length/2);
      face("roof",[l[0],r[0],r[1],l[1]],Y);
      face("edge",[l[1],r[1],r[2],l[2]],mul(Z,side));
      face("edge",[l[2],r[2],r[3],l[3]],mul(Y,-1));
      face("edge",l,mul(X,-1));
      face("edge",r,X);
    }
    // Local array space: x along the ridge, y above the roof, z down the slope.
    const down = [0,-fall/depth,run/depth], normal = cross(down,X);
    const basis = [X,normal,down];
    const onRoof = (x,y,z) => add([x,height,ridge], add(mul(normal,y), mul(down,z)));
    const part = (m,x,y,z,w,h,d,b) => box(m,onRoof(x,y,z),[w,h,d],b,basis);
    const width = length-.99, span = depth-.66;
    const w = width/6, d = span/4;
    part("recess",cx,.081,depth/2,width-.045,.04,span-.045);
    for (let row=0; row<4; row++) for (let col=0; col<6; col++) {
      const x = cx+(col-2.5)*w, z = depth/2+(row-1.5)*d;
      part("frame",x,.118,z,w-.009,.048,d-.009);
      const dx = w/2-.015, dz = d/2-.015;
      face("glass", [[-dx,-dz],[dx,-dz],[dx,dz],[-dx,dz]].map(([a,b]) => onRoof(x+a,.143,z+b)), normal);
    }
  }
  function building(left,height,ridge,side,front=[]) {
    const cx = left+3.61, eave = height-1.79;
    const near = ridge+3.02, far = ridge-3.02;
    const profile = x => [[x,0,near],[x,eave,near],[x,height,ridge],[x,eave,far],[x,0,far]];
    const a = profile(left), b = profile(left+7.22);
    wall([left,0,0],Z,far,near,eave,side,a[2]);
    wall([0,0,near],X,left,left+7.22,eave,front);
    face("wall",b,X);
    for (let i=1; i<5; i++) {
      const j = (i+1)%5;
      face("wall",[a[i],b[i],b[j],a[j]]);
    }
    roof(cx,height,ridge);
  }
  building(0,4.24,garage,[
    {...garageBay,bottom:0,insert:sectionalDoor},
  ],[
    {centre:6.02,bottom:.65,width:1.88,height:1.45,insert:windowFrame},
  ]);
  // The gables overlap. Stop both adjoining walls at the garage shell
  // below the eaves so neither cuts through the bay or the door track.
  const entrance = -7.33, setback = .34;
  const shared = (l,r) => ({centre:(l+r)/2,width:r-l,bottom:0,height:2.45});
  building(setback,4.88,house,[
    {centre:-9.43,bottom:.849,width:1.569,height:1.304,insert:windowFrame},
    {centre:entrance,bottom:.136,width:1.126,height:2.08,insert:entryDoor},
    shared(garage-3.02,house+3.02),
  ],[shared(setback,7.22)]);

  // Only the small canopy and the two steps extend beyond the house.
  box("edge",[.023,2.256,entrance],[.653,.079,1.401],.009);
  box("porch",[-.16,2.212,entrance],[.042,.012,.803]);
  box("edge",[.067,.097,entrance],[.588,.078,1.277],.009);
  box("trim",[-.088,.031,entrance],[.89,.062,1.474],.009);

  // Solar string, home supply, two storage circuits and the service entrance.
  const mx = 3.08, my = 1.292, halfWidth = .162, halfHeight = .329;
  const pack1X = .84, pack2X = 2, pack1Width = .826, pack2Width = .769;
  const point = (y,z) => [mx,y,z];
  // Lift the elbow towards the dimetric camera along its viewing direction.
  // It clears the lip of the eave without a second visible bend. The offset
  // tapers to zero where the straight section enters the fuse box.
  const elbow = vertices.length;
  // End the taper on the lid. Extending it inside the case let the lifted
  // front of the tube stick out through the face just below the top edge.
  line("solar",[point(my+halfHeight,.06),point(2.325,.06),point(2.364,.057),point(2.4,.046),
    point(2.43,.027),point(2.454,-.003),point(2.556,-.164)],.112);
  for (let i=elbow; i<vertices.length; i+=9) {
    if (vertices[i+1]<2) continue;
    vertices[i] -= .218;
    vertices[i+1] += .09;
    vertices[i+2] += .218;
  }
  // The second UV coordinate identifies solar, pack 1, pack 2 and grid.
  for (let lane=0; lane<4; lane++) {
    const start = vertices.length;
    line("home", [[mx,0,.06],[5.018,0,.06]],.09,halfWidth);
    for (let i=start+7; i<vertices.length; i+=9) vertices[i] = lane;
  }
  // Both pack fronts stand equally far out from the wall, hiding the same
  // extra length of pipe. Taking the difference cancels that overlap and
  // gives both parallel lines one scale, so their heads travel abreast.
  const spacing = (pack2X+pack2Width/2)-(pack1X+pack1Width/2);
  const packScale = routes.pack1 > routes.pack2 ? (routes.pack1-routes.pack2)/spacing : 1;
  line("pack1", [[mx,packLineY,.06],[pack1X,packLineY,.06]],.09,halfWidth,packScale);
  line("pack2", [[mx,packLineY-lineGap,.06],[pack2X,packLineY-lineGap,.06]],.09,halfWidth,packScale);
  const bend = [point(1.02,.06),point(.2,.06)];
  for (let i=1; i<=10; i++) {
    const a = i*Math.PI/20;
    bend.push(point(.2-.167*Math.sin(a),.227-.167*Math.cos(a)));
  }
  line("grid", [...bend,point(.033,5.18)],.129,1.02-(my-halfHeight));
  box("metal",[mx,my,.055],[2*halfWidth,2*halfHeight,.11],.009);
  // Low domed push button, lit by the same environment as the fuse box.
  const tip = vertex(point(my-.19,.137),Z,"nickel",0,0);
  for (let i=0; i<20; i++) {
    const a = i*Math.PI/10, dx = Math.cos(a), dy = Math.sin(a);
    vertex([mx+dx*.052,my-.19+dy*.052,.111],unit([dx,dy,.82]),"nickel",0,0);
    indices.push(tip,tip+1+i,tip+1+(i+1)%20);
  }

  // Keep the corner centres fixed as the outline grows or shrinks.
  function roundedOutline(cx,cy,z,dx,dy,r) {
    const outline = [];
    for (let corner=0; corner<4; corner++) {
      const x = cx+(corner===0 || corner===3 ? dx : -dx);
      const y = cy+(corner<2 ? dy : -dy);
      for (let i=0; i<=6; i++) {
        const a = (corner+i/6)*Math.PI/2;
        outline.push([x+r*Math.cos(a),y+r*Math.sin(a),z]);
      }
    }
    return outline;
  }
  function sides(material,back,front) {
    back.forEach((p,i) => {
      const j = (i+1)%back.length;
      face(material,[p,back[j],front[j],front[i]]);
    });
  }

  function battery(x,h,w,n) {
    const y = h/2+.022, radius = .03, overhang = .01;
    const outline = (z,extra=0) => roundedOutline(x,y,z,w/2-radius,h/2-radius,radius+extra);
    // Extrude straight out from the wall, rounding only the four depth edges.
    sides("body"+n,outline(0),outline(packDepth));
    const back = outline(packDepth,overhang), glass = outline(packFront,overhang);
    face("face"+n,back,mul(Z,-1));
    sides("face"+n,back,glass);
    // Map the reflection continuously across the entire glass, including the arcs.
    const start = vertices.length/9;
    glass.forEach(p => vertex(p,Z,"face"+n,.5+(p[0]-x)/(w+2*overhang),.5+(p[1]-y)/(h+2*overhang)));
    for (let i=2; i<glass.length; i++) indices.push(start,start+i-1,start+i);

    // Flush charge strip with one UV interval from bottom to top.
    const bottom = .065, top = 2*y-bottom;
    const at = (y,t) => [x-w/2-.001,y,t*packDepth];
    face("led"+n,[at(bottom,.3),at(top,.3),at(top,.7),at(bottom,.7)],[-1,0,0]);
  }
  battery(pack1X,1.47,pack1Width,1);
  battery(pack2X,1.311,pack2Width,2);

  // Keep the bay last so the closed door can skip its geometry in both views.
  const interior = indices.length;
  // Only the top of the slab, level with the ground. The ground is painted
  // behind everything, so a thicker slab's front edge showed below the wall.
  face("slab",[[.22,0,-6.01],[7.02,0,-6.01],[7.02,0,-.03],[.22,0,-.03]],Y);
  for (const side of [-1,1]) {
    const z = garage+side*(garage-bayWallZ);
    box("lining",[3.55,1.225,z+side*.08],[6.66,2.45,.16]);
    box("rubber",[3.55,.036,z-side*.02],[6.66,.072,.045]);
  }
  box("lining",[6.9,1.26,-3.02],[.15,2.52,5.98]);
  box("lining",[3.55,2.41,garage],[6.66,.08,5.12]);

  // Rounded backplate and a satin cover with a rolled edge. The only
  // interruption on its face is the narrow vertical status light.
  const wx = chargerX, wy = chargerY;
  const cover = (depth,inset) => roundedOutline(wx,wy,bayWallZ+depth,.105,.146,.086-inset);
  let back = cover(0,0);
  function shell(material,depth,inset) {
    const front = cover(depth,inset);
    sides(material,back,front);
    back = front;
  }
  shell("rubber",.092,0);
  shell("rubber",.104,.009);
  shell("charger",.147,.011);
  shell("charger",.163,.016);
  shell("charger",.171,.029);
  face("charger",back,Z);
  // Measure from the ceiling through the LED and onto the flex. Skip the
  // hidden runs in the case, then scale the whole run to the picture's.
  const indicatorY = wy-.008, feedTop = 2.37, feedZero = wy+.14;
  const feedHeight = feedTop-(wy+.20);
  const indicatorStart = vertices.length;
  box("indicator",[wx,indicatorY,bayWallZ+.172],[.021,.154,.004]);
  const feedStart = vertices.length;
  box("evFeed",[wx,feedTop-feedHeight/2,bayWallZ+.05],[.098,feedHeight,.069],.008);
  const feedEnd = vertices.length;
  const cableZ = bayWallZ+.103;
  box("rubber",[wx,wy-.243,cableZ],[.073,.066,.072],.012);
  // Two tangent cubic curves through the bottom of the hanging cable.
  // Carry a circular cross-section around the bend without twisting it.
  const cable = [[wx,wy-.232,cableZ]];
  function curve(b,c,d) {
    const a = cable.at(-1);
    for (let i=1; i<=16; i++) {
      const t = i/16, s = 1-t;
      cable.push(a.map((v,j) => s**3*v+3*s*s*t*b[j]+3*s*t*t*c[j]+t**3*d[j]));
    }
  }
  curve([wx,.24,cableZ],[wx-.32,.095,cableZ+.06],[wx-.58,.095,cableZ+.55]);
  // The plug lands on the quarter panel above the wheel opening.
  const plug = [rearAxle,.851,carZ-1.009];
  box("graphite",plug,[.096,.096,.089],.019);
  curve([wx-.84,.095,cableZ+1.04],add(plug,[0,0,-.38]),plug);
  const cableStart = vertices.length;
  let side = X, distance = .04;
  cable.forEach((p,i) => {
    const tangent = unit(sub(cable[i+1] || p,cable[i-1] || p));
    const depth = unit(cross(tangent,side));
    side = cross(depth,tangent);
    if (i) distance += Math.hypot(...sub(p,cable[i-1]));
    const start = vertices.length/9;
    for (let j=0; j<10; j++) {
      const a = j*Math.PI/5, n = add(mul(side,Math.cos(a)),mul(depth,Math.sin(a)));
      vertex(add(p,mul(n,.023)),n,"evCable",distance,0);
      const u = start+j, v = start+(j+1)%10;
      if (i) indices.push(u-10,v-10,u,u,v-10,v);
    }
  });

  const feedLength = feedTop-feedZero;
  const evScale = (routes.ev ?? 1)/(feedLength+distance);
  for (let i=indicatorStart; i<feedEnd; i+=9) {
    const along = (i<feedStart ? indicatorY : feedZero)-vertices[i+1];
    vertices[i+6] = (feedLength+along)*evScale;
  }
  for (let i=cableStart+6; i<vertices.length; i+=9) vertices[i] = (feedLength+vertices[i])*evScale;

  // Horizontal body sections, nose in. Wrap each strip around the corners
  // and interpolate its normals across the width of the hatch.
  const wheelGaps = new Map();
  function ring(rear,y,w,front,shoulder=0,haunch=0,corner=0) {
    const points = [], length = front-rear;
    // Shorten both corner radii near the crown. The two ends of a section
    // must never pass one another, even on the shortest roof section.
    const scale = Math.min(1,length/1.12);
    const cut = y+shoulder <= wheelRadius+archRadius;
    const rearScale = cut ? Math.min(1,(rearAxle-archRadius-rear)/.25) : scale;
    const flank = [[0,0],[.003,.22],[.009,.4],[.018,.54],[.032,.66],[.052,.745],
      [.076,.81],[.108,.87],[.15,.917],[.205,.953],[.245,.97]].map(([x,z]) => [x*rearScale,z]);
    if (cut) {
      // The two edges of each opening follow the tyre above its centre
      // and continue vertically down to the sill.
      const dx = Math.sqrt(archRadius**2-Math.max(0,y+shoulder-wheelRadius)**2);
      flank.push([rearAxle-dx-rear,.994,rearAxle],[rearAxle+dx-rear,1,rearAxle],
        [2.2-rear,.989],[3.1-rear,.989],
        [frontAxle-dx-rear,1,frontAxle],[frontAxle+dx-rear,.994,frontAxle]);
    } else {
      // Follow the same stations up the shrinking cabin so the strips
      // above the wheel openings cannot fold across the adjoining panels.
      const along = t => .245*scale+t*(length-.435*scale);
      flank.push([along(.055),.994],[along(.133),1],[along(.38),.996],
        [along(.585),.996],[along(.817),1],[along(.91),.994]);
    }
    flank.push([length-.19*scale,.95],[length-.07*scale,.84],[length,.55]);
    for (const side of [-1,1]) {
      if (side>0) flank.reverse();
      for (const [i,[x,z,axle]] of flank.entries()) {
        if (axle && flank[i+1]?.[2]===axle) wheelGaps.set(points.length,axle);
        // The rear wings rise either side of the glass, then roll into the sides.
        const rise = shoulder*z**4 + haunch*Math.exp(-(((z-.84)/.15)**2))
          + corner*Math.max(0,Math.min(1,(z-.4)/.14,(.87-z)/.125));
        if (z || side<0) points.push([rear+x,y+rise,carZ+side*z*w]);
      }
    }
    return points;
  }
  const sections = [ring(.585,.155,.815,4.97)], paints = [];
  function band(material,...shape) {
    paints.push(material);
    sections.push(ring(...shape));
  }
  // The lower silver blade widens at each corner of the dark bumper.
  band("rubber",.467,.184,.923,5.06,-.022);
  band("valance",.423,.231,.949,5.08,-.042,0,-.011);
  band("silver",.403,.245,.958,5.09,-.044,0,-.011);
  band("silver",.38,.277,.964,5.1,-.046,0,.057);
  band("silver",.374,.293,.968,5.11,-.048,0,.057);
  band("valance",.392,.312,.972,5.11,-.048,0,.057);
  band("valance",.393,.37,.983,5.12,-.04,0,.016);
  band("valance",.378,.391,.988,5.13,-.032);
  band("valance",.367,.433,.992,5.13,-.024);
  band("valance",.374,.472,.995,5.13,-.017);
  // The painted bumper projects below the hatch, with a shallow top ledge.
  band("silver",.364,.483,.996,5.13,-.014);
  band("silver",.365,.506,.998,5.12,-.007);
  band("silver",.379,.526,.998,5.12,.003);
  band("silver",.412,.548,.998,5.11,.015);
  band("silver",.423,.57,.997,5.1,.021);
  band("silver",.424,.632,.996,5.09,.028);
  band("silver",.421,.666,.995,5.085,.031);
  band("silver",.416,.691,.994,5.08,.033);
  band("silver",.413,.704,.993,5.07,.038);
  const archTop = sections.length-1;
  band("silver",.409,.731,.992,5.06,.04);
  // Flush lenses and a rounded transition into the deck, without a spoiler.
  band("tail",.411,.785,.99,5.05,.04);
  band("tail",.418,.839,.986,5.04,.04);
  band("silver",.429,.858,.98,5.03,.037);
  band("silver",.451,.871,.97,5.02,.035,.006);
  band("silver",.49,.88,.961,4.97,.032,.021);
  band("silver",.575,.895,.946,4.65,.035,.049);
  band("silver",.658,.918,.938,4.26,.03,.068);
  band("canopy",.778,.972,.911,4.07,.015,.074);
  band("canopy",.956,1.061,.869,3.94,-.013,.059);
  band("canopy",1.184,1.172,.816,3.72,-.036,.025);
  band("canopy",1.415,1.262,.767,3.52,-.052,.005);
  band("canopy",1.656,1.319,.724,3.32,-.059);
  band("canopy",1.902,1.348,.695,3.11,-.053);
  band("canopy",2.12,1.357,.63,2.95,-.03);
  band("canopy",2.265,1.361,.496,2.829,-.012);
  const count = sections[0].length;
  function bodyVertex(row,i,paint) {
    const points = sections[row];
    const p = points[i], across = sub(points[(i+1)%count],points[(i+count-1)%count]);
    const before = sections[row-1], after = sections[row+1];
    // Average surface normals, not tangents: a strip changes length sharply
    // where it closes over a wheel or rolls into the sloped windscreen.
    const incoming = before && unit(cross(sub(p,before[i]),across));
    const outgoing = after && unit(cross(sub(after[i],p),across));
    const normal = incoming && outgoing ? unit(add(incoming,outgoing)) : incoming || outgoing;
    vertex(p,normal,paint,p[2]-carZ,p[1]);
  }
  paints.forEach((paint,row) => {
    const start = vertices.length/9;
    for (let i=0; i<count; i++) {
      bodyVertex(row,i,paint);
      bodyVertex(row+1,i,paint);
      if (row<archTop && wheelGaps.has(i)) continue;
      const a = start+2*i, b = start+2*((i+1)%count);
      indices.push(a,a+1,b,b,a+1,b+1);
    }
  });
  // Return the cut edges into the body and close the backs of the wells.
  for (const [i,axle] of wheelGaps) {
    const side = Math.sign(sections[0][i][2]-carZ);
    const edge = sections.slice(0,archTop+1);
    const lip = [...edge.map(row => row[i]),...edge.reverse().map(row => row[i+1])];
    const liner = lip.map(([x,y]) => [x,y,carZ+side*.63]);
    const centre = [axle,wheelRadius,carZ+side*.63];
    for (let j=0; j<liner.length; j++)
      face("rubber",[centre,liner[j],liner[(j+1)%liner.length]],mul(Z,side));
    for (let j=1; j<lip.length; j++)
      face("rubber",[lip[j-1],lip[j],liner[j],liner[j-1]],sub([axle,wheelRadius,carZ],lip[j]));
  }
  // Keep the glass coordinates continuous across the crown of the roof.
  const crown = vertex([2.55,1.365,carZ],Y,"canopy",0,1.365);
  sections.at(-1).forEach((p,i) => {
    const v = vertex(p,Y,"canopy",p[2]-carZ,p[1]);
    indices.push(crown,crown+1+(i+1)%count,v);
  });
  function wheel(x,side,flat) {
    const outward = mul(Z,side), segments = flat ? 30 : 48;
    const point = (angle,r,depth) => [x+r*Math.cos(angle),wheelRadius+side*r*Math.sin(angle),carZ+side*depth];
    // Revolve a radial section about the axle. Share normals around each
    // circumference but keep the machined edges between sections crisp.
    function lathe(material,...profile) {
      for (let k=1; k<profile.length; k++) {
        const [r,d] = profile[k-1], [s,e] = profile[k], start = vertices.length/9;
        for (let i=0; i<segments; i++) {
          const a = 2*Math.PI*i/segments;
          const n = unit([(e-d)*Math.cos(a),side*(e-d)*Math.sin(a),side*(r-s)]);
          vertex(point(a,r,d),n,material,0,0);
          vertex(point(a,s,e),n,material,0,0);
          const u = start+2*i, v = start+2*((i+1)%segments);
          indices.push(u,v,u+1,u+1,v,v+1);
        }
      }
    }
    function disc(material,r,d) {
      face(material,Array.from({length:segments},(_,i) => point(2*Math.PI*i/segments,r,d)),outward);
    }
    if (flat) {
      lathe("rubber",[wheelRadius,.67],[wheelRadius,.953]);
      disc("rubber",wheelRadius,.953);
      lathe("alloy",[.285,.955],[.269,.955]);
      disc("alloy",.054,.959);
      disc("rubber",.032,.961);
    } else {
      // The sidewall bulges past the rim, both inside the fender.
      lathe("rubber",[wheelRadius,.67],[wheelRadius,.919],[.349,.945],[.33,.961],[.308,.965],[.28,.951]);
      lathe("alloy",[.285,.951],[.28,.956],[.268,.956],[.259,.948]);
      lathe("graphite",[.259,.948],[.25,.916],[.221,.916]);
      disc("rubber",.223,.916);
      lathe("graphite",[.205,.918],[.108,.918],[.1,.925]);
      lathe("graphite",[.069,.917],[.069,.938]);
      lathe("alloy",[.069,.938],[.058,.943],[.037,.943],[.032,.939]);
      disc("graphite",.033,.939);
    }
    // The paired spokes flare out from the recessed hub to the rim.
    for (let i=0; i<5; i++) for (const s of [-1,1]) {
      const a = i*2*Math.PI/5+.14;
      const blade = (r,offset,d) => point(a+s*offset,r,flat ? .957 : d);
      const front = [blade(.052,.015,.927),blade(.274,.15,.94),
        blade(.274,.355,.94),blade(.052,.51,.927)];
      if (s<0) front.reverse();
      if (flat) {
        face("alloy",front,outward);
      } else {
        // A raised ridge gives each spoke a bright bevel and a shaded face.
        const [p,q,r,t] = front;
        const inner = blade(.052,.21,.933), outer = blade(.274,.22,.95);
        face("alloy",[p,q,outer,inner],outward);
        face("alloy",[inner,outer,r,t],outward);
        sides("graphite",front.map(p => sub(p,mul(outward,.014))),front);
      }
    }
  }
  // A low, oblique orbit exposes both axles through the garage opening.
  const wheels = indices.length;
  for (const axle of [rearAxle,frontAxle]) for (const side of [-1,1]) wheel(axle,side,true);
  const flatEnd = indices.length;
  for (const axle of [rearAxle,frontAxle]) for (const side of [-1,1]) wheel(axle,side,false);
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices), interior, wheels, flatEnd };
}


// The sky arc, shared by the Sun and Moon discs (scene.js) and the sky the glass reflects. Azimuth sweeps east to west
// across the whole frame: a body rises at the left edge and sets at the right. Height eases with altitude, so even a
// low winter Sun climbs and comes down again. In picture units: x across the frame, y down from the top in frame
// widths (1.204 at the bottom of the card's 1170 x 1408 picture). The arc's horizon and height go with the frame,
// [card, wide]: in the card's close crop the roofs fill the left of the sky, so a body rises from behind them and
// arcs over them; a wide frame has open sky down to the haze.
const ARC = { across: .3, horizon: [.19, .36], rise: [.155, .3], ease: .5 };

// Coordinates on film are measured down from the top left in frame widths.
const screenVertex = `#version 300 es
out vec2 film;
uniform vec2 size;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
  film = vec2(p.x, (1.-p.y)*size.y/size.x);
  gl_Position = vec4(p*2.-1., 0., 1.);
}`;

// A single orthographic depth map of the two buildings from the sun's direction.
const solarProjection = `
uniform vec3 source, east;
vec3 fromSun(vec3 p) {
  vec3 q = p-vec3(4.,2.,-4.);
  return vec3(dot(q,east),dot(q,cross(source,east)),-dot(q,source))/11.;
}
`;

// Each section pivots about its lower roller. Use the same rigid transform
// for the doorway, its floor reflection and its sunlight shadow.
const moveShutter = `
uniform vec4 rollers[4];
void articulate(inout vec3 p, inout vec3 n) {
  if (int(id)!=${Object.keys(finishes).indexOf("shutter")}) return;
  int i = int(tex.x);
  vec4 hinge = rollers[i];
  mat2 turn = mat2(hinge.w,-hinge.z,hinge.z,hinge.w);
  p.xy = hinge.xy + turn*(p.xy-vec2(${trackDepth},float(i)*${panelHeight}));
  n.xy = turn*n.xy;
}
`;
// The power lines (every finish from "solar" on, see model.js) cast no sun shadow: they are put beyond the map's far
// side, where they are clipped away. Their soft contact shade on the wall and the ground is painted (surfaces.js).
const firstLine = Object.keys(finishes).indexOf("solar");
const shadowVertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=2) in vec2 tex;
layout(location=3) in float id;
${solarProjection}
${moveShutter}
uniform float pack2; // 0 when battery 2 is not there: it casts no shadow either
void main() {
  vec3 p = position, n = vec3(0.);
  articulate(p,n);
  int m = int(id);
  bool gone = pack2<.5 && (${["body2","face2","led2"].map(n => `m==${Object.keys(finishes).indexOf(n)}`).join(" || ")});
  gl_Position = id>${firstLine-.5} || gone ? vec4(0.,0.,2.,1.) : vec4(fromSun(p),1.);
}`;
const depthOnly = `#version 300 es
precision highp float;
void main() {}`;

const common = `
precision highp float;
${solarProjection}
uniform vec2 size;
uniform vec3 right, up, eye, target;
uniform float width, light, day, dusk, sun, clock, wet, snow, fog;
uniform float flare; // how much of the Sun's disc shows past the buildings: its glare and lens flare go with it
uniform float lineFade; // the power lines (and their painted shade) fade out as the camera turns far from rest
uniform vec2 disc, skyShift;
uniform sampler2D noiseMap;
uniform highp sampler2DShadow shadowMap;
out vec4 pixel;

float daylightAt(vec3 point) {
  if (sun<=0.) return 0.;
  vec3 p = fromSun(point)*.5+.5;
  float edge = max(abs(p.x-.5),abs(p.y-.5));
  float visible = texture(shadowMap,p);
  return sun*mix(visible,1.,smoothstep(.415,.5,edge));
}

float noiseAt(vec2 p) {
  vec2 f = fract(p);
  return textureLod(noiseMap,(floor(p)+f*f*(3.-2.*f)+.5)/128.,0.).r;
}
// Five octaves on High; Medium leaves out the finest and Low the two finest, each for its mean.
float cloud(vec2 p) {
#if DETAIL == 0
  return noiseAt(p)*.51 + noiseAt(p*2.1)*.255 + noiseAt(p*4.3)*.13
    + noiseAt(p*8.7)*.07 + noiseAt(p*18.2)*.035;
#elif DETAIL == 1
  return noiseAt(p)*.51 + noiseAt(p*2.1)*.255 + noiseAt(p*4.3)*.13
    + noiseAt(p*8.7)*.07 + .0175;
#else
  return noiseAt(p)*.51 + noiseAt(p*2.1)*.255 + noiseAt(p*4.3)*.13 + .0525;
#endif
}
float grain() {
  return fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))) - .5;
}
float sq(float x) { return x*x; }
float glow(vec2 p) { return exp(-dot(p,p)); }
`;

// A panoramic sky shared by the backdrop and the materials, on the sky arc (ARC
// above). South lies 11 degrees behind the ridge.
const atmosphere = `
uniform float cover, storm;
uniform vec4 moon; // position, illumination, tilt (radians)
uniform float moonlight;
uniform sampler2D lunarMap;

// Keep a hint of cool moonlight on charcoal after twilight in dark mode.
// The warm windows and coloured power flows keep their own colours.
vec3 nightLight(vec3 colour) {
  float night = (1.-light)*(1.-smoothstep(0.,.36,day));
  float grey = dot(colour,vec3(.2126,.7152,.0722));
  return mix(colour,vec3(grey),.82*night);
}

uniform vec3 arc; // the arc's horizon, height and easing for this frame (scene.js)
vec2 skyUV(vec3 ray) {
  return vec2(.5+${ARC.across}*(atan(ray.z,ray.x)+.19), arc.x-arc.y*sign(ray.y)*pow(abs(ray.y),arc.z));
}

// Resolve the Moon as a lit sphere. The phase and rotation of the terminator
// follow the lab's illumination and tilt, including a little earthshine.
vec3 moonDisc(vec3 background,vec2 q,float aa) {
  float r = length(q);
  vec3 halo = vec3(.125,.145,.195)*pow(moon.z,.75)*(.67*glow(q*.54)+.33*glow(q*.23));
  if (r>1.+aa) return background+halo;
  vec3 n = vec3(q,sqrt(max(0.,1.-r*r)));
  float k = 2.*moon.z-1.;
  vec3 lamp = vec3(vec2(cos(moon.w),sin(moon.w))*sqrt(max(0.,1.-k*k)),k);
  float facing = dot(n,lamp);
  float phase = smoothstep(-aa,aa,facing);
  // NASA SVS, Ernie Wright, LRO / LROC WAC (ASU). Near hemisphere of
  // lroc_color_poles_1k.jpg, https://science.nasa.gov/svs/cgi-moon-kit/
  vec2 st = .5+vec2(atan(n.x,max(.0001,n.z)),asin(clamp(n.y,-1.,1.)))/3.14159265;
  float lod = log2(max(1.,90.*aa))+.41*(1.-n.z);
  float albedo = textureLod(lunarMap,st,lod).r;
  float reflectance = clamp(1.13*albedo+.14,.24,1.);
  float incidence = max(0.,facing);
  float scattering = 2.*incidence/max(.002,incidence+n.z);
  vec3 lit = vec3(.956,.972,1.)*reflectance*(.65+.22*scattering+.16*sqrt(incidence));
  vec3 earthshine = background*.74+vec3(.044,.052,.068)*albedo;
  return mix(background+halo,mix(earthshine,lit,phase),1.-smoothstep(1.-aa,1.+aa,r));
}

vec3 sky(vec2 p, float aspect, bool camera) {
  if (camera) p -= skyShift;
  vec3 zenith = mix(vec3(.078,.102,.182), mix(vec3(.293,.46,.689),vec3(.312,.352,.454),cover),day);
  zenith += light*mix(vec3(.145,.165,.211),vec3(.275,.356,.397),day);
  vec3 horizon = mix(vec3(.087,.106,.174),vec3(.193,.204,.25),day);
  horizon += light*mix(vec3(.195,.232,.289),vec3(.544,.542,.545),day);
  vec3 col = mix(zenith,horizon,smoothstep(0.,.63,p.y));
  float warmth = glow((p-disc)*vec2(2.2,3.4));
  col += dusk*(vec3(.21,.087,.076)+vec3(.73,.318,.069)*warmth);
  col *= 1.-.26*wet-.23*storm;
  col += .106*snow;
  float blur = 1.204/size.y;
  vec2 d = (p-disc)*vec2(aspect,1.);
  float r = length(d);
  vec3 beam = mix(vec3(1.,.712,.435),vec3(1.,.971,.926),smoothstep(.03,.46,source.y));
  float clear = smoothstep(.4,1.,sun);
  float core = exp(-sq(r/.032));
  float bloom = .59*exp(-r*11.)+.235*exp(-r*4.);
  // The sharp solar lobe on the glass is evaluated separately by its BRDF.
  col += beam * (sun*(camera ? core+bloom*flare : .43*bloom)+day*.248*cover*glow(d*vec2(5.,10.)));
  if (camera && clear*flare>0.) {
    float angle = atan(d.y,d.x);
    float rays = pow(abs(cos(angle*6.+.82)),28.)+.62*pow(abs(cos(angle*9.+1.9)),39.);
    float ring = (r-.264)*81.;
    vec3 spectrum = exp(-pow(abs(vec3(ring)+vec3(1.13,0.,-1.13)),vec3(2.)));
    col += clear*flare*(spectrum*.031+beam*(.192*rays*exp(-r*9.)+.062*exp(-r*2.)));
  }
  if (moonlight > 0.) {
    vec2 q = (p-moon.xy)*vec2(aspect,1.)/.028;
    if (camera) col = mix(col,moonDisc(col,q,blur/.028*.72),moonlight);
    else col += vec3(.16,.18,.21)*glow(q*.4)*moonlight*moon.z;
  }
  if (cover > 0.) {
    // Two wind-sheared strata flatten as they recede toward the horizon.
    if (camera) p -= skyShift*.52;
    float depth = .68/max(.68-p.y,.126);
    vec2 q = vec2((p.x-.5)*depth,depth);
    vec2 far = q*6.2 + vec2(17.-clock*.022,4.);
    vec2 near = q*2.8 + vec2(3.-clock*.039,37.)-(camera ? skyShift*1.63 : vec2(0.));
    near += .47*vec2(noiseAt(far*.33),noiseAt(far*.28));
    float haze = cloud(far);
    float n = cloud(near), top = cloud(near-vec2(.067,.18));
    float edge = clamp(.49+2.7*(n-top)+.61*(haze-.5),0.,1.);
    float amount = smoothstep(.64-.39*cover,.92-.30*cover,n*.79+haze*.21);
    vec3 grey = mix(vec3(.114,.138,.194),vec3(.425,.454,.524),day) + light*(.17+.2*day);
    vec3 lit = grey*(.54+edge*.89-.39*wet-.24*storm) + dusk*vec3(.36,.18,.084);
    lit += (sun+.58*day*cover)*glow(d*vec2(5.,9.))*vec3(.38,.328,.26)+snow*.13;
    col = mix(col,lit,(.09*haze+amount*.46)*(.69+.31*cover)*(1.-smoothstep(.23,.525,p.y)));
  }
  return nightLight(mix(col,vec3(.46,.49,.56)+light*.31,fog*.61));
}

`;

const environment = `#version 300 es
${common}
${atmosphere}
in vec2 film;
uniform sampler2D mirror;
uniform float festive;

// The mirror is rendered from below the floor. The cone of reflected light
// widens away from the wall. Rain reduces the roughness and disturbs the normal.
vec3 floorColour(vec3 p) {
  vec3 base = mix(vec3(.092,.094,.103),vec3(.84,.852,.872),light);
  float nearWall = min(length(max(abs(p.xz-vec2(3.61,-3.02))-vec2(3.61,3.02),0.)),
                       length(max(abs(p.xz-vec2(3.95,-7.68))-vec2(3.61,3.02),0.)));
  float occlusion = exp(-nearWall*1.15);
  vec3 col = base*(1.-(.46-.18*light)*occlusion-.24*exp(-nearWall*7.));
  if (festive>.5) {
    vec2 d = p.xz-vec2(${firBase[0]},${firBase[2]});
    col *= 1.-.56*glow(d*1.65)-.39*glow(d*10.);
  }
  col *= 1.-.28*(sun-daylightAt(p));
  col += snow*vec3(.24,.266,.3)*exp(-nearWall*.56);
#if DETAIL < 2  // Low has no mirror
  vec2 uv = gl_FragCoord.xy/size;
  uv.x += wet*.009*(noiseAt(p.xz*vec2(4.,57.))-.5);
  float footprint = (.063+.064*nearWall)*(1.-.51*wet);
  // MIRROR: the mirror's size as a share of High's (scene.js), for the same blur from a smaller one.
  float lod = log2(max((2.45-.42*wet)*MIRROR,footprint*float(textureSize(mirror,0).x)/width));
  vec4 reflected = textureLod(mirror,uv,lod);
  float amount = (.35+.15*wet)*exp(-nearWall*(.36-.17*wet))*(1.-.84*snow);
  col += (reflected.rgb-base*reflected.a)*amount;
#endif
  if (p.z>.17 && p.x>2.7 && p.x<3.5)
    col *= 1.-.47*lineFade*exp(-sq((p.x-3.09)*11.))*(1.-smoothstep(3.,5.1,p.z));
  return col;
}

void main() {
  vec2 uv = vec2(film.x-.5,.5*size.y/size.x-film.y);
  vec3 pos = target+width*(uv.x*right+uv.y*up);
  vec3 ground = pos-eye*(pos.y/eye.y);
  vec2 p = vec2(film.x,film.y*size.x/size.y*1.204);
  float mist = smoothstep(.31,.724,p.y);
  vec3 col = p.y<.724 ? sky(p,1.204*size.x/size.y,true) : vec3(0.);
  if (mist>0.) col = mix(col,floorColour(ground),mist);
  col *= 1.-.115*dot(p-vec2(.5,.602),p-vec2(.5,.602));
  pixel = vec4(col+grain()/255.,1.);
}`;

// Follow the underside of the garage roof in model space. One continuous
// cable across both slopes and the eave, with a bulb in each shallow dip.
const roofBulbs = 28*2+54, firBulbs = 82;
const cableVertices = 2*roofBulbs+1, bulbCount = roofBulbs+firBulbs;
const strandVertex = `#version 300 es
uniform vec3 right, up, eye, target;
uniform vec2 size;
uniform float width, pass, strandWidth, shimmer;
out float intensity;
void main() {
  const int wire = ${cableVertices};
  bool bulb = gl_VertexID>=wire;
  float s = bulb ? float(gl_VertexID-wire)+.5 : float(gl_VertexID)*.5;
  vec3 p;
  if (gl_VertexID>=wire+${roofBulbs}) {
    // Spiral around the branch tips, using fewer bulbs per turn near the crown.
    float t = 1.-pow(1.-(s-${roofBulbs}.)/${firBulbs}.,.62);
    float a = 34.56*t+.7;
    float r = .77*pow(1.-t,.76)+.025*sin(13.*s);
    p = vec3(${firBase.join(",")})+vec3(r*cos(a),.47+2.36*t+.04*sin(3.*a),r*sin(a));
  } else {
    vec3 corner = vec3(-.205,2.276,.185);
    p = corner + vec3(7.62*max(0.,s-56.)/54.,1.9*(1.-abs(min(s,56.)/28.-1.)),3.2*(min(s,56.)/28.-2.));
    p.y -= .017*fract(s)*2.+(bulb ? .014 : 0.);
  }
  p.y *= pass;
  p -= target;
  gl_Position = vec4(dot(p,right)*2./width,dot(p,up)*2./width*size.x/size.y,-dot(p,eye)/22.,1.);
  gl_PointSize = max(5.,.17*strandWidth/width);
  float seed = fract(sin(s*19.17)*4732.);
  float wave = sin(shimmer*(1.7+seed*2.3)+s*7.3);
  intensity = bulb ? 1.-.62*pow(max(0.,wave),4.) : -1.;
}`;
const strandFragment = `#version 300 es
precision highp float;
in float intensity;
uniform float fog;
out vec4 pixel;
void main() {
  if (intensity<0.) {
    pixel = vec4(.094,.09,.08,.45);
    return;
  }
  float r = length(gl_PointCoord-.5)*2.;
  float aa = .5*fwidth(r);
  float core = 1.-smoothstep(.2-aa,.2+aa,r);
  float halo = exp(-5.5*r*r);
  vec3 warm = mix(vec3(1.,.59,.16),vec3(1.,.96,.81),core);
  pixel = vec4(warm,min(1.,core+.63*halo)*intensity*(1.-.32*fog));
}`;

// The lens ghosts: where on the axis from the Sun's disc through the frame's centre (0 at the disc), radius (picture
// units), colour and strength. Each is a disc with nothing outside it, so scene.js draws each in its own square.
const GHOSTS = [
  [.34,.016,".74,.88,1.",.134], [.61,.051,".62,.81,1.",.05], [.87,.024,".44,1.,.79",.083],
  [1.19,.065,"1.,.77,.48",.043], [1.41,.031,".84,.62,1.",.059],
];

// Optical ghosts lie along the lens axis, independently of what surface
// is behind them. These are separate from the reflections on the geometry.
const optics = `#version 300 es
${common}
in vec2 film;
uniform float snowfall; // 0 while the card's own snow (crystals and all) falls over the scene
// The wind (scene.js, windDrive): the rain's lean or the snow's drift (across for each unit down, + to the right),
// how far it has carried the snow across and brought it down (seconds of still air's fall) and its strength (0 to 1);
// and how fast it carries the snow across for each unit it falls.
uniform vec4 wind;
uniform float drift;
float ghost(vec2 q,float r) {
  float d = length(q)/r;
  return (1.-smoothstep(.69,1.,d))*(.33+.72*smoothstep(.41,.89,d));
}
float layer(vec2 p, float speed, float scale) {
  vec2 cells = p*scale;
  if (snow>0.) cells -= wind.yz*speed;
  else cells.y -= clock*speed;
  vec2 cell = floor(cells);
  float seed = noiseAt(cell);
  vec2 q = fract(cells)-(.22+.56*fract(vec2(143.2,635.7)*seed));
  if (snow>0.) {
    q.x += sin(seed*100.+clock*1.23)*.091;
    // carried fast, a flake blurs a little along its path; a wind drives more of them past
    vec2 path = normalize(vec2(drift,1.));
    float along = dot(q,path), blur = 1.+.3*wind.w*abs(path.x);
    q = (q-along*path)*blur+along*path/blur;
    return exp(-dot(q,q)*363.)*smoothstep(.3-.14*wind.w,.95,seed);
  }
  return exp(-sq(q.x*46.)-sq(q.y*5.)) * smoothstep(.84-wet*.55,1.,seed);
}
void main() {
  if (sun>.4) {
    vec2 ratio = vec2(1.204*size.x/size.y,1.);
    vec2 p = (vec2(film.x,film.y*ratio.x)-disc-skyShift)*ratio;
    vec2 axis = (vec2(.5,.548)-disc-skyShift)*ratio;
    vec3 c = ${GHOSTS.map(([at,r,colour,k]) => `vec3(${colour})*ghost(p-${at}*axis,${r})*${k}`).join("\n           + ")};
    pixel = vec4(c*smoothstep(.4,1.,sun)*flare,1.);
    return;
  }
  vec2 p = film;
  p.x -= wind.x*p.y;
  float a = snow>.5 ? layer(p,1.36,24.)+.55*layer(p,1.16,38.) :
    layer(p,32.,15.)+.59*layer(p,38.,24.);
  pixel = vec4(.86,.915,1.,a*(snow>.5?.91*snowfall:.21+.21*wet));
}`;


const names = Object.keys(finishes);

const vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 tex;
layout(location=3) in float id;
uniform vec3 right, up, eye, target;
uniform vec2 size;
uniform float width, pass;
uniform vec4 houseY;
uniform float pack2; // 0 when battery 2 is not there: its pack, glass, light and power line leave the wall
uniform vec3 colours[${names.length}];
uniform vec2 wallbox; // how far the wallbox moves on the bay wall to stay in view (scene.js): along, up
uniform vec3 lift; // how far the solar line's elbow moves from where it is laid, to face the camera as it turns
out vec3 world, N, base;
out vec2 uv;
flat out int mat;
${moveShutter}
void main() {
  mat = int(id);
  world = position;
  if (mat==${names.indexOf("home")}) {
    float height = houseY[int(tex.y)];
    if (height==0.) {
      gl_Position = vec4(0.,0.,2.,1.);
      return;
    }
    world.y += height;
  }
  N = normal;
  articulate(world,N);
  // The elbow is lifted towards the camera at rest (model.js); it follows the camera, so from any side it clears the
  // eave the same way and keeps its smoke-pipe look.
  if (mat==${names.indexOf("solar")} && world.y>2.05) world += lift;
  // The wallbox, its feed and the top of its cable slide along the bay wall; the cable keeps its plug on the car.
  if (mat==${names.indexOf("charger")} || mat==${names.indexOf("indicator")} || mat==${names.indexOf("evFeed")}
      || mat==${names.indexOf("rubber")} && world.z<${bayWallZ+.2} && world.y>.4 && world.y<1.2 && abs(world.x-${chargerX})<.25)
    world.xy += wallbox;
  else if (mat==${names.indexOf("evCable")})  // the cable's top rises with the box, its run on the floor stays down
    world.xy += wallbox*(1.-smoothstep(${bayWallZ+.15},${carZ-1.3},world.z))*vec2(1.,smoothstep(.25,.6,world.y));
  uv = tex;
  base = colours[mat];
  vec3 p = world*vec3(1.,pass,1.)-target;
  if (pack2<.5 && (${["body2","face2","led2","pack2"].map(n => `mat==${names.indexOf(n)}`).join(" || ")})) {
    gl_Position = vec4(0.,0.,2.,1.);  // beyond the far plane: not drawn
    return;
  }
  gl_Position = vec4(dot(p,right)*2./width, dot(p,up)*2./width*size.x/size.y,
                     -dot(p,eye)/22.,1.);
}`;

const surface = `#version 300 es
${common}
${atmosphere}
${names.map((name,i) => `const int M_${name} = ${i};`).join("\n")}
in vec3 world, N, base;
uniform vec3 colours[${names.length}];
in vec2 uv;
flat in int mat;
uniform vec3 lunar;
uniform float pass;
uniform vec2 charge;
uniform vec4 flow; // signed intensities for solar, pack 1, pack 2 and grid
uniform float homePulse;
uniform vec4 houseAlpha;
uniform vec3 pulseBeat; // distance since crossing, cycle distance, cycle parity
uniform vec4 evMix;
uniform vec2 evMotion; // direction and beat, negative holds a steady light
uniform vec3 evColor;
uniform vec2 wallbox;
uniform float pack2;
uniform float bulbs;

float shadow(vec2 p,vec2 halfSize,float spread) {
  vec2 dist = max(abs(p)-halfSize,0.);
  return exp(-length(dist)/spread);
}

// Analytically filter both the gaps between cells and the much finer busbars.
float lines(vec2 cell, vec2 gap) {
  vec2 footprint = max(fwidth(cell),vec2(.001));
  vec2 d = abs(fract(cell+.5)-.5);
  vec2 line = clamp((gap+.5*footprint-d)/footprint,0.,1.)*min(vec2(1.),2.*gap/footprint);
  line = mix(line,2.*gap,smoothstep(.45,1.1,footprint));
  return max(line.x,line.y);
}
// GGX lobe, Smith masking and Schlick Fresnel for the dielectric top sheet.
float specular(vec3 n,vec3 view,vec3 lamp,float rough) {
  vec3 h = normalize(view+lamp);
  float nv = max(.001,dot(n,view)), nl = max(0.,dot(n,lamp));
  float a2 = sq(rough*rough);
  float D = a2/(3.14159*sq(sq(max(dot(n,h),0.))*(a2-1.)+1.));
  float G = .5/max(.001,nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2));
  float F = .036+.964*pow(1.-clamp(dot(view,h),0.,1.),5.);
  return nl*D*G*F;
}
// Sample the surrounding sky dome at the hit point of the reflected ray.
// The finite dome gives the moving cloud layer parallax even in dimetric view.
vec3 environmentAt(vec3 ray) {
  vec3 origin = world-vec3(4.,2.,-4.);
  float b = dot(origin,ray);
  float t = sqrt(b*b+24.*24.-dot(origin,origin))-b;
  return sky(skyUV(normalize(origin+t*ray)),1.,false);
}

// The glass is seen from a lens a little way off rather than by the parallel camera, for its reflections only. The
// mirrored direction then changes across the arrays, so the Sun's or the Moon's glint lands on whichever panels face
// it, on either roof, and moves over them with the body; and the sky in the glass shades from panel to panel.
const float LENS = 17.;
vec3 lensView() { return normalize((target+eye*LENS)*vec3(1.,pass,1.)-world); }

vec3 panel(vec3 col,vec3 n) {
  vec2 cell = uv*vec2(16.,12.);
  float border = lines(cell,vec2(.076));
  float wires = lines(cell*vec2(3.,1.),vec2(.041,.0));
  float tint = noiseAt(floor(cell)*1.01);
  float rim = lines(uv,vec2(.006));
  col *= (.864+tint*.196)*(1.-.85*border);
  col += .024*wires+.043*rim;
  vec3 view = lensView();
  vec3 ray = reflect(-view,n);
  vec3 reflected = environmentAt(ray);
  float fresnel = .026+.974*pow(1.-clamp(dot(n,view),0.,1.),5.);
  vec3 radiance = mix(col*col,reflected*reflected,fresnel);
  // The Sun and the Moon glint in the glass below them as the picture draws them, a soft patch on whichever panels,
  // on either roof, lie under the body, moving over them as it crosses the sky: as a low Sun on water, the eye reads
  // it as the reflection, though the parallel camera would mirror only a small patch of sky near the top. Brighter
  // the nearer the body stands to where the glass truly mirrors (skyUV(ray)). Only light in front of the glass
  // reflects: a Sun behind the array's plane gives none, and one grazing it (around 11:00 in winter, where the
  // shadow map would stripe the panels) fades in. The floor's mirrored pass leaves the glint out.
  vec2 q = vec2(gl_FragCoord.x/size.x,(1.-gl_FragCoord.y/size.y)*1.204)-skyShift;
  vec2 shape = vec2(1.204*size.x/size.y,1.);
  float mirrored = skyUV(ray).y, front = step(0.,pass);
  float sunSide = smoothstep(0.,.14,dot(n,source)), moonSide = smoothstep(0.,.14,dot(n,lunar));
  float beam = daylightAt(world+.03*n)*sunSide*front;
  vec2 toSun = (q-disc-vec2(0.,.25))*shape, toMoon = (q-moon.xy-vec2(0.,.25))*shape;
  float sunGlint = (.4+.6*exp(-sq((mirrored-disc.y)/.07)))*(1.1*glow(toSun/vec2(.07,.13))+.15*glow(toSun/vec2(.22,.32)));
  float moonGlint = (.4+.6*exp(-sq((mirrored-moon.y)/.07)))*(.3*glow(toMoon/vec2(.06,.12))+.05*glow(toMoon/vec2(.2,.3)));
  radiance += beam*vec3(1.,.903,.75)*sunGlint;
  radiance += moonlight*moon.z*moonSide*front*vec3(.66,.83,1.)*moonGlint;
  return sqrt(radiance/(1.+radiance));
}

vec3 facade(vec3 col) {
  float bottom = smoothstep(-.04,.64,world.y);
  col *= .68+.32*bottom;
  if (N.z>.9) {
    // Occlusion beneath the eaves, behind both packs and around the sill.
    col *= 1.-.61*exp(-abs(world.y-2.4)*6.);
    col *= 1.-.73*shadow(world.xy-vec2(.84,.722),vec2(.41,.727),.078);
    col *= 1.-.73*pack2*shadow(world.xy-vec2(2.,.661),vec2(.38,.66),.078);
    col *= 1.-.52*shadow(world.xy-vec2(3.098,1.271),vec2(.167,.337),.058);
    col *= 1.-.31*lineFade*exp(-sq((world.x-3.1)*11.));
    col *= 1.-.17*shadow(world.xy-vec2(6.02,1.375),vec2(.94,.725),.03);
    col += vec3(.027,.017,.008)*glow((world.xy-vec2(6.02,1.375))*.91);
  } else if (N.x<-.9) {
    float rake = world.x>.1 ? 4.88-abs(world.z+7.68)*.593 : 4.24-abs(world.z+3.02)*.593;
    col *= 1.-.56*exp(-abs(world.y-rake)*8.);
    col *= 1.-.16*shadow(world.zy-vec2(-3.02,1.126),vec2(2.42,1.126),.025);
    col *= 1.-.22*shadow(world.zy-vec2(-7.33,1.176),vec2(.563,1.04),.045);
    col *= 1.-.14*shadow(world.zy-vec2(-9.43,1.501),vec2(.785,.652),.026);
  }
  return col;
}

const vec3 mint = vec3(.48,.915,.634);
const vec3 blue = vec3(.436,.675,1.);
const vec3 gold = vec3(1.,.782,.24);
const vec3 white = vec3(.96,.98,1.);
// U is zero at the box. An incoming head reaches zero exactly as the
// outgoing head leaves it. Modulo also allows several heads on the grid.
float wirePulse(float direction) {
  float behind = mod(pulseBeat.x-direction*uv.x,pulseBeat.y);
  return smoothstep(0.,2.,behind)*(1.-smoothstep(4.,148.,behind));
}
// The power lines are translucent tubes: the wall and the ground show through the faces turned to the eye, the sides
// read denser, and each pulse glows inside with a light of its own, whatever the daylight, solid at its head (as the
// picture's lanes). Nothing of it spills onto the wall, and no daylight, glare, lamp, snow or fog falls on it: a tube
// keeps its own flat shade at any hour and in any weather.
vec4 conduit(vec3 col, vec3 n, vec3 view, float beam) {
  float strength = mat==M_solar ? flow.x : mat==M_grid ? flow.w :
    mat==M_pack1 ? flow.y : mat==M_pack2 ? flow.z : homePulse;
  vec3 colour = mat==M_solar ? gold : mat==M_pack1 ? mint : mat==M_pack2 ? blue : white;
  if (mat==M_home) {
    if (uv.y<.5) colour = gold;
    else if (uv.y<2.5) {
      colour = uv.y<1.5 ? mint : blue;
      // Select by the beat at the box when this pulse left. Its tail keeps
      // the same colour even after the next pulse has started.
      float launch = pulseBeat.z+floor((pulseBeat.x-uv.x)/pulseBeat.y);
      int beat = int(mod(launch,2.));
      colour = mix(colour,evColor,evMix[(uv.y<1.5 ? 0 : 2)+beat]);
    }
  }
  float pulse = abs(strength)*wirePulse(sign(strength));
  float facing = clamp(dot(n,view),0.,1.);
  vec3 tube = base*(.74+.38*facing);
  vec3 glow = colour*(1.+.35*pulse)+.1*pulse*pulse;
  return vec4(mix(tube,glow,pulse),mix(mix(.78,.4,facing),1.,sqrt(pulse)));
}

// A signed edge in metres, filtered down to the small dashboard view.
float carMask(float edge) {
  float aa = max(.001,.5*fwidth(edge));
  return 1.-smoothstep(-aa,aa,edge);
}

// The car's UVs are lateral distance from its centreline and height in metres.
vec3 fastback(vec3 n, vec3 view) {
  vec3 r = reflect(-view,n);
  float z = abs(uv.x), y = uv.y, x = world.x;
  float rim = pow(1.-clamp(dot(n,view),0.,1.),3.);
  // Cool silver base coat beneath the broad ceiling reflection and the
  // narrower highlight from the opening. Both move with the camera.
  float ceiling = smoothstep(.12,.91,r.y);
  float strip = exp(-sq((r.y-.69-.13*r.z)*7.));
  float sill = exp(-sq((r.y+.28-.15*r.z)*5.));
  vec3 paint = colours[M_silver]*(.65+.215*n.y-.145*n.z+.25*ceiling)
    +vec3(1.,.995,.98)*(.22*strip+.08*sill+.145*rim);
  // Diffuse bounce from the garage opening across the curved rear panel.
  paint += vec3(.125,.13,.14)*glow(vec2(1.1*z,(y-.63)*9.))*(1.-smoothstep(.42,.68,x));
  if (mat==M_canopy) {
    // Tapered backlight, ceramic border and a separate panoramic roof pane.
    vec2 q = vec2(z-.626+.205*(min(x,1.65)-.8),.816+.065*z*z-x);
    float edge = length(max(q,0.))+min(max(q.x,q.y),0.)-.114;
    float divider = abs(x-1.51+.27*z*z);
    // Define the side windows in profile so they follow the curved roof
    // instead of depending on a fixed distance from the centreline.
    float top = 1.253-.151*sq(x-2.55);
    float bottom = .995-.012*(x-1.4);
    float side = max(.68-z,max(y-top,bottom-y));
    if (side<edge) {
      edge = side;
      divider = abs(x-2.54+.12*(y-1.))-.023;
    }
    float inside = smoothstep(.018,.053,min(-edge,divider));
    float reflection = glow(vec2((r.x-.42)*2.6,(r.z+.47)*3.3));
    vec3 smoked = base*(.52+.48*inside)+vec3(.105,.135,.17)*(.4*strip+reflection+.54*rim);
    float seat = 1.-smoothstep(.023,.052,length(max(vec2(abs(z-.372)-.102,y-1.09),0.)));
    float heater = lines(vec2(26.*(y-.96),.5),vec2(.04,0.));
    smoked += inside*(smoothstep(.97,1.28,y)*(.065-.049*seat)+.024*heater)*(1.-step(1.51,x))*(1.-step(.68,z));
    smoked += .054*smoothstep(.53,.62,r.y+.32*r.z);
    smoked *= 1.-.62*carMask(divider-.009);
    return mix(paint,smoked,carMask(edge));
  }
  if (mat==M_tail && x<1.1) {
    // Passive burgundy lenses behind smoked glass. No emission or halo.
    float end = smoothstep(.52,.85,x);
    float h = y-.79-.042*pow(z,4.)-.034*end;
    float wing = smoothstep(.39,.78,z);
    float surround = carMask(abs(h)-.036-.012*wing+.052*end);
    float lens = carMask(abs(h-.006)-.009-.012*wing+.024*end);
    vec3 trim = base+.042*strip+.036*rim;
    float facets = lines(vec2(36.*(z-.7*h),.5),vec2(.068,0.))*wing;
    trim = mix(trim,vec3(.29,.052,.062)*(.67+.31*wing+.28*strip-.2*facets),lens);
    trim += vec3(.086,.062,.063)*carMask(abs(h-.016)-.003);
    return mix(paint,trim,surround);
  }
  if (x>=1.1) {
    // Door skins, flush handles and the narrow sill between the wheels.
    float arch = min(abs(x-${rearAxle}),abs(x-${frontAxle}));
    float door = min(abs(x-2.54+.06*(y-1.)),min(abs(x-1.31+.35*(y-.9)),abs(x-3.78-.1*(y-.9))));
    float aa = max(.005,fwidth(x));
    float seam = exp(-sq(door/aa))*min(1.,.006/aa)*smoothstep(.31,.38,y)*(1.-smoothstep(.89,.94,y));
    float handle = length(vec2(max(abs(abs(x-2.07)-.61)-.059,0.),y-.841));
    float visible = smoothstep(.025,.2,abs(dot(n,view)));
    paint *= 1.-visible*(.35*seam+.42*carMask(handle-.012));
    paint += (.07*exp(-sq((y-.792)*28.))-.075*exp(-sq((y-.425)*9.)))*smoothstep(.22,.72,arch);
    paint = mix(colours[M_valance]*.79,paint,smoothstep(.26,.291,y));
  } else if (mat==M_valance || y<.37) {
    vec3 trim = colours[M_valance]*(.85+.26*n.y+.27*strip+.32*rim)+.02*sill;
    if (mat==M_silver) {
      float blade = carMask(z-.753-.35*(.34-y));
      return mix(trim,paint+.035,blade);
    }
    float h = y+.025*pow(z,4.);
    float reflector = carMask(length(vec2(max(abs(z-.636)-.108,0.),h-.414))-.01);
    return mix(trim,vec3(.29,.047,.059),reflector);
  }
  float dx = min(abs(x-${rearAxle}),abs(x-${frontAxle}));
  float arch = length(vec2(dx,max(0.,y-${wheelRadius})))-${archRadius};
  paint *= 1.+.12*exp(-sq((arch-.023)/.021))-.21*carMask(arch-.006);
  return paint;
}

void main() {
  vec3 n = normalize(N);
  vec3 view = eye*vec3(1.,pass,1.);
  float beam = daylightAt(world+.012*n);
  float key = max(0.,dot(n,source))*beam;
  float fill = .83+.246*n.y-.409*n.x-.179*n.z;
  vec3 skyTint = nightLight(mix(vec3(.66,.737,.916),vec3(1.),day));
  vec3 direct = mix(vec3(.79,.347,.12),vec3(.56,.517,.44),day);
  vec3 col = base*(fill*skyTint+key*direct);
  if (light>.5) col = mix(col,vec3(.80)+.18*(1.-exp(-max(col-.80,0.)*5.55)),step(.80,col));
  float alpha = 1.;
  if (mat==M_glass) {
    col = nightLight(panel(base*skyTint*.77,n));
  } else if (mat==M_roof && n.y>.5) {
    vec2 centre = world.z < -4.48 ? vec2(3.95,-6.08) : vec2(3.61,-1.42);
    col *= 1.-.74*shadow(world.xz-centre,vec2(3.305,1.317),.054);
    col *= .918+world.y*.021;
  } else if (mat==M_wall) {
    col = facade(col);
  } else if (mat==M_reveal) {
    float inset = world.z>-.4 ? -world.z : world.x-(world.z < -6.2 ? .34 : 0.);
    col *= 1.-.61*smoothstep(.0,.16,inset);
  } else if (mat==M_door) {
    col *= .72+.18*smoothstep(.0,2.1,world.y);
  } else if (mat==M_porch) {
    col = base*(1.-.51*day);
  } else if (mat==M_shutter) {
    col = nightLight(col);
    col *= .84-.46*exp(-abs(world.y-2.16)*8.)-.32*exp(-abs(abs(world.z+3.02)-2.347)*18.);
    // Only the part folding back into the bay passes into the lintel's shade.
    col *= 1.-.68*smoothstep(${trackDepth+.026},${trackDepth+.29},world.x);
    col *= .77+.23*smoothstep(.03,.45,world.y);
    col *= 1.-.5*lines(vec2(uv.y,.5),vec2(.011,0.));
    if (uv.x<.5 && uv.y<.068) col *= .25;
  } else if (mat>=M_lining && mat<=M_indicator) {
    // Soft ceiling light, with contact shade at the skirting and under the car.
    float pool = glow((world.xy-vec2(${chargerX+.165},${chargerY+.09})-wallbox)*vec2(.85,1.14));
    if (mat==M_lining) {
      col = base*(.45+.42*pool)*(.58+.42*smoothstep(.0,.46,world.y));
      if (n.z>.9) col *= 1.-.61*shadow(world.xy-vec2(${chargerX},${chargerY})-wallbox,vec2(.16,.204),.086);
    } else if (mat==M_slab) {
      col = base*(.68+.32*pool)*(1.-.86*shadow(world.xz-vec2(2.72,${carZ}),vec2(2.12,.89),.3));
      col *= .63+.37*smoothstep(.0,.3,world.z-(${bayWallZ}));
    } else if (mat>=M_silver && mat<=M_valance) {
      col = fastback(n,view);
    } else if (mat==M_alloy || mat==M_graphite) {
      float glint = exp(-sq((reflect(-view,n).y+.26)*5.));
      col = base*(.32+.45*world.y+.32*n.y-.32*n.x+.33*glint);
      if (mat==M_graphite) col *= .68;
    } else if (mat==M_rubber) {
      col = base*(1.+.57*n.y-.39*n.x);
    } else if (mat==M_charger) {
      col = base*(.61+.26*n.z+.25*n.y-.065*n.x+.15*(world.y-${chargerY}));
    } else {
      // The feed, LED and cable use the same distance coordinate so the
      // head of a pulse stays continuous in both charging directions.
      bool led = mat==M_indicator;
      float lit = abs(evMotion.x)*(evMotion.y<0. ? .58 : wirePulse(sign(evMotion.x)));
      col = led ? base : base*(.67+.47*abs(dot(n,view)));
      if (mat==M_evCable) col += .115*pow(max(0.,dot(n,normalize(view+vec3(-.45,.6,-.24)))),12.);
      col = mix(col,evColor*1.24+.12*lit,lit);
    }
  } else if (mat==M_window) {
    // Untextured opal glass. Diffuse transmission and the grazing reflection
    // of the sky are evaluated again from the floor's mirrored viewpoint.
    float fresnel = .04+.96*pow(1.-clamp(dot(n,view),0.,1.),5.);
    vec3 tint = mix(base*.97,vec3(.518,.527,.541),day*.67);
    col = mix(tint,skyTint,fresnel);
  } else if (mat==M_body1 || mat==M_body2) {
    // Satin metal, with a little reflected light even on a black finish.
    vec3 sheen = (.07+.055*n.y)*skyTint+.045*environmentAt(reflect(-view,n));
    col = base*(skyTint*(.8+.08*n.y)+.12*key)+sheen*(1.-base);
  } else if (mat==M_face1 || mat==M_face2) {
    if (n.z>.98) {
      // Leave room for the diagonal reflection on white glass too.
      float polished = smoothstep(.98-1./size.y,.98+1./size.y,uv.x+.97*uv.y);
      float finish = mat==M_face1 ? .62 : .23;
      col = base*skyTint*(1.-.15*base)+polished*finish*(.28*skyTint+.26*environmentAt(reflect(-view,n)));
      col += .056*key;
    } else {
      col = .84*base*skyTint+(.065+.055*max(n.y,0.))*skyTint;
    }
  } else if (mat==M_led1 || mat==M_led2) {
    float level = mat==M_led1 ? charge.x : charge.y;
    float aa = .5*fwidth(uv.x);
    float lit = level<=0. ? 0. : level>=1. ? 1. : 1.-smoothstep(level-aa,level+aa,uv.x);
    // Above the charge the strip is the pack's own side, as the body is shaded: no dark track for the bar.
    vec3 body = colours[mat==M_led1 ? M_body1 : M_body2];
    vec3 sheen = (.07+.055*n.y)*skyTint+.045*environmentAt(reflect(-view,n));
    col = mix(body*(skyTint*(.8+.08*n.y)+.12*key)+sheen*(1.-body),base*1.055,lit);
  } else if (mat==M_fir) {
    float reach = max(0.,uv.x);
    float tip = uv.y;
    float needles = .74+.42*noiseAt(world.xz*88.+world.y*61.);
    float ambient = .4+.41*day+.22*light;
    col = base*needles*(ambient*(.48+.56*reach+.35*tip)+.6*key);
    if (uv.x<0.) col = vec3(.23,.153,.092)*(.52+.4*day+.33*key);
    else {
      // Cool tips open to the sky, warm spill only on the house side.
      col += (1.-day)*vec3(.065,.08,.1)*tip*reach;
      col += vec3(.17,.106,.034)*bulbs*max(0.,-n.x)*reach;
      // Catch snow in clumps on the outer fans, leaving shaded needles underneath.
      if (snow>0.) {
        float drift = noiseAt(world.xz*12.+world.y*17.);
        float layer = smoothstep(.77,1.34,.53*drift+.46*n.y+.45*reach+.21*tip);
        col = mix(col,vec3(.81,.857,.93)*skyTint*needles*(.63+.32*reach),layer*.92);
      }
    }
  } else if (mat==M_metal || mat==M_nickel) {
    vec3 ray = reflect(-view,n);
    vec3 env = mix(vec3(.094),environmentAt(ray),smoothstep(-.55,.33,ray.y));
    col = mix(col,env,mat==M_nickel?.49:.14)+beam*specular(n,view,source,.32);
  } else if (mat>=M_solar) {
    vec4 line = conduit(col,n,view,beam);
    col = line.rgb;
    alpha = line.a;
  }
  // Illumination from the strip under the porch, evaluated in metres.
  bool wire = mat>=M_solar;
  if (bulbs>.5 && mat==M_wall) {
    float gap = n.z>.9 ? 2.28-world.y : 4.18-.594*abs(world.z+3.02)-world.y;
    if (world.z> -6.1 && (n.z>.9 || n.x<-.9))
      col += vec3(.22,.128,.045)*exp(-abs(gap)*6.);
  }
  if (!wire && world.z< -6.2 && world.x<.585 && world.y<2.206 && mat!=M_window) {
    vec3 lamp = vec3(-.16,2.212,clamp(world.z,-7.73,-6.93))-world;
    float spill = max(0.,dot(n,normalize(lamp))) * smoothstep(.0,.37,lamp.y);
    col += vec3(1.,.783,.61)*spill*(.28-.183*day)/(.45+dot(lamp,lamp));
  }
  if (!wire && snow>0. && n.y>.45 && (mat<M_shutter || mat>M_indicator) && mat!=M_window && mat!=M_fir) {
    float dust = cloud(world.xz*vec2(1.4,3.2));
    float layer = mat==M_glass ? .76*smoothstep(.59,.81,dust+.22*pow(uv.y,4.)) : .76;
    col = mix(col,vec3(.81,.857,.93)*skyTint*(.81+.24*dust),layer*snow);
  }
  if (mat==M_grid) alpha *= 1.-smoothstep(3.42,5.07,world.z);  // the grid's pipe runs off into the distance
  if (mat==M_home) alpha *= houseAlpha[int(uv.y+.5)];
  if (wire) alpha *= lineFade;
  else col = mix(col,vec3(.38,.414,.49)+light*.32,fog*(.12+.28*smoothstep(0.,6.,-world.z)));
  pixel = vec4(mat==M_window || mat==M_door ? col : col+grain()*.012,alpha);
}`;

// Hoffleit & Warren, Bright Star Catalogue (BSC5), via NASA HEASARC
// https://heasarc.gsfc.nasa.gov/W3Browse/star-catalog/bsc5p.html
// 2068 entries through V=5.2. Little-endian J2000 RA, Dec, V, B-V.
function catalogue(buffer) {
  const data = new DataView(buffer);
  const points = new Float32Array(buffer.byteLength/6*5);
  for (let i=0,j=0; i<buffer.byteLength; i+=6) {
    const a = data.getUint16(i,true)*2*Math.PI/65535;
    const d = (data.getUint16(i+2,true)/65535-.5)*Math.PI;
    points[j++] = Math.cos(a)*Math.cos(d);
    points[j++] = Math.sin(a)*Math.cos(d);
    points[j++] = Math.sin(d);
    points[j++] = data.getUint8(i+4)/32-2;
    points[j++] = data.getUint8(i+5)/100-.4;
  }
  return points;
}

// A fixed chart of the sky towards the equator (south in the north, north in the south), centred 35 degrees up with
// its horizon low in the picture, so stars fill the sky down to the haze. Fixed to the ground, it turns steadily with the Earth all night: the stars
// rise on the left and set on the right, like the Sun and the Moon. Not glued to the Moon, whose arc across the picture
// is drawn to its own scale.
const CHART_ALTITUDE = 35, CHART_SCALE = .72, CHART_HORIZON = .4;
function starView(sky) {
  const { horizon } = sky;
  const a = (horizon[8] >= 0 ? 180 : 0) * Math.PI / 180, b = CHART_ALTITUDE * Math.PI / 180;
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  return {
    horizon,
    chart: [-sa,-sb*ca,cb*ca, -ca,sb*sa,-cb*sa, 0,cb,sb],
    anchor: [.5, CHART_HORIZON - CHART_SCALE*Math.tan(b/2)],
  };
}

const starVertex = `#version 300 es
layout(location=0) in vec3 direction;
layout(location=1) in vec2 photometry;
uniform mat3 horizon,chart;
uniform vec2 size,anchor,skyShift;
uniform float day,cover,clock,twinkle;
out vec3 radiance;
void main() {
  vec3 local = horizon*direction;
  vec3 p = chart*local;
  // Stereographic projection preserves local angles in the constellations.
  vec2 projected = ${CHART_SCALE}*vec2(p.x*size.y/size.x,-p.y)/max(.001,1.+p.z);
  vec2 film = (anchor+skyShift)*vec2(1.,1./1.204)+projected/1.204;
  gl_Position = vec4(2.*film.x-1.,1.-2.*film.y,0.,1.);
  if (local.z<=0. || p.z<-.84 || film.y>.52) gl_Position.x=3.;
  float bright = pow(10.,-.153*(photometry.x-1.));
  float air = smoothstep(0.,.22,local.z)*(1.-smoothstep(.21,.5,film.y));
  vec3 tint = mix(vec3(.78,.87,1.),vec3(1.,.81,.63),smoothstep(.18,1.55,photometry.y));
  radiance = tint*min(.98,bright*.92)*air*(1.-smoothstep(.02,.52,day))*(1.-cover);
  // A clear night's stars twinkle a little, each at its own slow beat, more through the thicker air low down.
  float seed = fract(sin(float(gl_VertexID)*12.9898)*43758.5453);
  float beat = 4.+7.*seed;
  float flicker = sin(clock*beat+seed*40.)*sin(clock*beat*.63+seed*91.);
  radiance *= 1.+twinkle*(.5-.28*local.z)*flicker;
  gl_PointSize = max(3.,(3.+3.5*bright)*size.y/740.);
}`;
const starFragment = `#version 300 es
precision highp float;
in vec3 radiance;
uniform vec2 size,skyShift;
uniform vec4 moon;
uniform float moonlight;
out vec4 pixel;
void main() {
  vec2 p = vec2(gl_FragCoord.x/size.x,(1.-gl_FragCoord.y/size.y)*1.204);
  float separation = length((p-moon.xy-skyShift)*vec2(1.204*size.x/size.y,1.));
  vec2 q = gl_PointCoord-.5;
  float v = dot(q,q);
  float visibility = mix(1.,smoothstep(.028,.073,separation),moonlight);
  pixel = vec4(radiance*(exp(-36.*v)+.11*exp(-12.*v))*visibility,1.);
}`;


// The Moon's near side and the bright stars ride in the card as base64 (SCENE_LUNAR and SCENE_STARS, see build.mjs),
// decoded once, the first time a scene is made.
let assets;
function sceneAssets() {
  assets ??= (async () => {
    const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
    let lunar = null;
    try { lunar = await createImageBitmap(new Blob([bytes(SCENE_LUNAR)], { type: "image/webp" })); } catch { /* a plain Moon */ }
    return { lunar, stars: catalogue(bytes(SCENE_STARS).buffer) };
  })();
  return assets;
}

const radians = n => n * Math.PI / 180;
const saturate = x => Math.max(0, Math.min(1, x));
// The device's tilt, asked for once a page (iOS); once granted its events reach every open scene.
let tiltAsked = false;
function smooth(a,b,x) {
  const v = saturate((x-a)/(b-a));
  return v*v*(3-2*v);
}
const looks = { // cloud cover, direct visibility, rain
  clear: [0,1,0], partly: [.54,.72,0], cloudy: [1,.065,0],
  fog: [.89,0,0], drizzle: [.95,.02,.22], rain: [1,0,.52],
  heavy: [1,0,.86], storm: [1,0,1], snow: [.97,.09,0],
};

// What each detail level (the card's) draws, how sharp and how often. density: the share of the device's pixel ratio
// the picture is drawn at, up to cap and to about pixels in all. mirror: the floor's mirrored pass, as a share of
// High's size (0: none, the floor reflects nothing). Their shaders also differ (DETAIL in shaders.js): fewer cloud
// octaves on Medium and Low. fps: while power flows or rain or snow falls, on a starry night, otherwise; orbit:
// while the camera follows the pointer. ghosts: the lens ghosts under a clear Sun.
const DETAILS = {
  high:   { level: 0, density: 1,  cap: 2.5,  pixels: 2.2e6, mirror: 1,  fps: [24,15,8], orbit: Infinity, ghosts: true },
  medium: { level: 1, density: .8, cap: 2,    pixels: 1.3e6, mirror: .5, fps: [20,12,8], orbit: 30,       ghosts: true },
  low:    { level: 2, density: .6, cap: 1.25, pixels: 5e5,   mirror: 0,  fps: [15,10,5], orbit: 20,       ghosts: false },
};
const detailOf = state => DETAILS[state.detail] ?? DETAILS.high;

const defaults = {
  weather: "cloudy", light: false, solar: 1000, grid: 500, home: 400,
  battery1: { soc: 55, power: -600 }, battery2: { soc: 57, power: -500 },
  sky: { sun: { altitude: 53, progress: .502 } },
  elevation: 16.26,
};

// The sky arc (ARC) for a frame: 0 for the card's crop, 1 for a wide one.
function arcFor(wide) {
  const span = ([card, far]) => card+(far-card)*wide;
  return [span(ARC.horizon), span(ARC.rise), ARC.ease];
}
// Where a body stands on the arc, in the picture.
function skyPoint([horizon, rise, ease], azimuth, sinAltitude) {
  return [.5+ARC.across*(azimuth+.19), horizon-rise*Math.sign(sinAltitude)*Math.abs(sinAltitude)**ease];
}
// A body's direction for the light, and its place along the arc.
function body({progress, altitude}) {
  const az = (progress-.5)*Math.PI-.19, alt = radians(altitude);
  const h = Math.cos(alt), s = Math.sin(alt);
  return { direction: [Math.cos(az)*h,s,Math.sin(az)*h], east: [-Math.sin(az),0,Math.cos(az)], az, s };
}

// Only sources allocated to the house participate. A zero height hides a run.
function houseRuns({ solar, b1, b2, ev, grid } = {}) {
  const centre = packLineY-lineGap/2;
  const heights = [0,0,0,0];
  if (b1 || b2 || ev) {
    if (b1 || !b2) heights[1] = packLineY;
    if (b2) heights[2] = packLineY-lineGap;
    if (solar) heights[0] = (heights[1] || heights[2])+lineGap;
    if (grid) heights[3] = (heights[2] || heights[1])-lineGap;
  } else if (solar && grid) {
    heights[0] = packLineY;
    heights[3] = packLineY-lineGap;
  } else {
    heights[solar ? 0 : 3] = centre; // keep one idle pipe with no flow
  }
  // The EV alternates on the lowest active battery run, or uses the upper run alone.
  return { houseY: heights, evRun: [ev ? (b2 ? 2 : 1) : 0, +(!!b1 || !!b2)] };
}

// Animate the display, never the readings. Repeated meter samples with the
// same direction don't restart a fade. A reversal passes through darkness.
function flowAnimator() {
  const tracks = new Map();
  return (values, now, still) => {
    let moving = false;
    function ease(key, goal, ms = 560) {
      let track = tracks.get(key);
      if (!track || still || track.goal!==goal) {
        const from = still ? goal : track?.value ?? goal;
        track = { from, goal, start: now, value: from };
        tracks.set(key,track);
      }
      if (track.value===goal) return goal;
      const t = (now-track.start)/ms;
      if (t>=1) return track.value = goal;
      moving = true;
      const { from } = track;
      track.value = from*goal<0
        ? from*(1-smooth(0,.5,t))+goal*smooth(.5,1,t)
        : from+(goal-from)*smooth(0,1,t);
      return track.value;
    }
    const { power, storage, runs } = values;
    const direction = w => Math.abs(w)>=50 ? Math.sign(w) : 0;
    values.flow = [power[0], ...storage, power[2]].map((w,i) => ease("flow"+i,-direction(w)));
    values.homePulse = ease("home",direction(power[1]));
    values.evFlow = ease("ev",direction(values.ev));
    values.evColor = values.evTint.map((v,i) => ease("tint"+i,v));
    const [lane,shared] = runs.evRun;
    // EV colour weight on even and odd beats of each battery line.
    values.evMix = [1,2].flatMap(i => [0,1].map(odd =>
      ease("mix"+i+odd, +(lane===i && (!shared || odd)))));
    values.houseAlpha = runs.houseY.map((y,i) => ease("alpha"+i, +!!y, 420));
    values.houseY = runs.houseY.map((y,i) => {
      const key = "height"+i;
      // Fade in at the correct height and fade out in place, never slide to the ground.
      if (!y) {
        if (!values.houseAlpha[i]) tracks.delete(key);
        return tracks.get(key)?.value ?? 0;
      }
      return ease(key,y);
    });
    return moving;
  };
}

function uniforms(state) {
  const { weather, light, battery1, battery2, sky } = state;
  const [cover,visibility,wet] = looks[weather] ?? looks.cloudy;
  const sun = sky?.sun ?? defaults.sky.sun;
  const moon = sky?.moon ?? { altitude:-90, progress:0 };
  const solar = body(sun), lunar = body(moon);
  const level = pack => saturate((pack?.soc ?? 0)/100);
  return {
    runs: houseRuns(state.fed),
    ...(sky?.horizon && starView(sky)),
    festive: +!!state.festive, bulbs: +!!state.bulbs,
    twinkle: 1-smooth(.05,.4,cover), snowfall: state.snowfall ?? 1,
    cover, wet, storm: +(weather==="storm"), fog: +(weather==="fog"), snow: +(weather==="snow"),
    day: smooth(-12,12,sun.altitude), dusk: smooth(-12,-3,sun.altitude)*(1-smooth(-2,9,sun.altitude))*(1-wet*.74),
    source: solar.direction, east: solar.east, sun: visibility*smooth(-.27,5,sun.altitude),
    lunar: lunar.direction, moon: [0,0,moon.illuminated ?? 0,radians(moon.tilt ?? 0)],
    bodies: [solar,lunar],  // placed on the arc for each frame's shape (frameValues)
    moonlight: visibility*(1-smooth(-8,0,sun.altitude))*smooth(-.27,2,moon.altitude),
    light: +light, colours: names.flatMap(name => state.packColours?.[name] ??
      [16,8,0].map(shift => ((finishes[name][+light]>>shift)&255)/255)),
    charge: [level(battery1),level(battery2)], storage: [battery1?.power ?? 0,battery2?.power ?? 0],
    power: [state.solar ?? 0,state.home ?? 0,state.grid ?? 0],
    ev: state.garage ? state.ev : 0,
    pack2: state.pack2===false ? 0 : 1,  // battery 2 on the wall, unless the card leaves it out
    evTint: state.ev == null || !state.evColor ? [.4,.98,.74] : state.evColor,
  };
}

// At rest the 45° bearing gives X and Z identical projected lengths. Moving
// the camera also moves the mirrored viewpoint and the panel reflection rays.
function orient(values, bearing, elevation) {
  const a = radians(bearing), b = radians(elevation);
  const sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b);
  values.right = [ca,0,sa];
  values.up = [sa*sb,cb,-ca*sb];
  values.eye = [-sa*cb,sb,ca*cb];
}

// Whether the scene moves (unless the system asks for reduced motion), and at most how many frames a second. A clear
// night keeps going for the stars' twinkle. At every detail the pulses, the rain and the snow move; on Low at a lower
// rate, and there the clouds and the stars hold still on their own, as the picture's do.
function pace(values, detail) {
  const flowing = Math.abs(values.ev)>=50 || values.power.some(w => Math.abs(w)>=50) || values.storage.some(w => Math.abs(w)>=50);
  const starry = !!values.horizon && values.day<.52 && values.twinkle>0;
  const falling = values.wet>0 || values.snow*values.snowfall>0;
  const low = detail==="low", fps = (DETAILS[detail] ?? DETAILS.high).fps;  // [flowing or falling, starry, otherwise]
  return {
    moving: flowing || falling || !low && (values.cover>0 || starry || !!values.bulbs),
    fps: flowing || values.wet || values.snow ? fps[0] : starry ? fps[1] : fps[2],
  };
}

// A point of the model (metres) in the picture, by the camera in values (orient, frameValues): [across, down] as
// shares of the frame's width and height, as the house's vertex shader places it.
function project(point, { right, up, target, width, size: [w,h] }) {
  const p = point.map((v,i) => v-target[i]);
  const along = axis => p[0]*axis[0]+p[1]*axis[1]+p[2]*axis[2];
  return [.5+along(right)/width, .5-along(up)/width*w/h];
}

// Where the card's leader lines meet the model (metres, see model.js), by label: each at the middle of its part, as
// it looks from the camera at rest. Solar meets the middle of the front array; home the top rail of the window into
// the home, at its middle; each battery the middle of its pack's foot; the grid a little below its pipe on the
// ground, so its leader stops short of the pipe's glowing line instead of crossing it; EV the top of the garage opening.
// "Slid": where a label that slides aside (see the svg: solar's with no car, the grid's with no battery 1) meets
// the same part.
// The two buildings as solids for the Sun's glare: the corners of each one's walls and roof (overhangs and all, see
// model.js). Seen from anywhere, a solid's outline is the hull of its corners.
const BUILDINGS = [[0,7.22,-.2,7.41,-3.02,4.24],[.34,7.56,.14,7.76,-7.68,4.88]].map(([l,r,rl,rr,ridge,height]) => [
  ...[l,r].flatMap(x => [[x,0,ridge-3.02],[x,0,ridge+3.02]]),
  ...[rl,rr].flatMap(x => [[x,height+.068,ridge],[x,height-.047-1.9,ridge-3.2],[x,height-.047-1.9,ridge+3.2]]),
]);
// The convex hull of points [x, y] (monotone chain), counter-clockwise in y-down screen terms not needed: any winding.
function hull(points) {
  const p = [...points].sort((a,b) => a[0]-b[0] || a[1]-b[1]);
  const turn = (o,a,b) => (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const half = list => list.reduce((h,q) => {
    while (h.length>1 && turn(h[h.length-2],h[h.length-1],q)<=0) h.pop();
    h.push(q);
    return h;
  },[]);
  const lower = half(p), upper = half(p.reverse());
  return [...lower.slice(0,-1),...upper.slice(0,-1)];
}
// How far a point lies outside a convex polygon (negative inside).
function outside(q, poly) {
  let inside = -Infinity, nearest = Infinity;
  const area = poly.reduce((s,a,i) => { const b = poly[(i+1)%poly.length]; return s+a[0]*b[1]-b[0]*a[1]; },0);
  poly.forEach((a,i) => {
    const b = poly[(i+1)%poly.length], e = [b[0]-a[0],b[1]-a[1]], len = Math.hypot(...e) || 1;
    const side = Math.sign(area)*((q[0]-a[0])*e[1]-(q[1]-a[1])*e[0])/len;  // + outside this edge
    inside = Math.max(inside,side);
    const t = Math.max(0,Math.min(1,((q[0]-a[0])*e[0]+(q[1]-a[1])*e[1])/(len*len)));
    nearest = Math.min(nearest,Math.hypot(q[0]-a[0]-t*e[0],q[1]-a[1]-t*e[1]));
  });
  return inside>0 ? nearest : inside;
}
// How much of the Sun's disc shows past the buildings in this frame (0 to 1), in the sky shader's units (the frame's
// height is 1.204, see sky in shaders.js): its glare and lens flare go as it goes behind a roof.
function sunShows(values) {
  const [w,h] = values.size, aspect = 1.204*w/h;
  const sun = [(values.disc[0]+values.skyShift[0])*aspect,values.disc[1]+values.skyShift[1]];
  const at = point => { const [x,y] = project(point,values); return [x*aspect,y*1.204]; };
  return BUILDINGS.reduce((shows,corners) => shows*smooth(-.035,.035,outside(sun,hull(corners.map(at)))),1);
}

// The car as a box (metres) for what it hides on the bay wall, and whether a box lies on the ray from a point
// towards the camera (slab test).
const CAR_BOXES = [[[.05,0,carZ-.98],[4.95,.98,carZ+.98]],[[.75,.98,carZ-.72],[3.9,1.42,carZ+.72]]];
function blocks([lo,hi], from, eye) {
  let near = 0, far = Infinity;
  for (let i=0; i<3; i++) {
    if (Math.abs(eye[i])<1e-9) { if (from[i]<lo[i] || from[i]>hi[i]) return false; continue; }
    let a = (lo[i]-from[i])/eye[i], b = (hi[i]-from[i])/eye[i];
    if (a>b) [a,b] = [b,a];
    near = Math.max(near,a);
    far = Math.min(far,b);
  }
  return near<=far;
}

// Where the wallbox may go on the bay wall ([along, up], metres from its place; + deeper into the bay), nearest first:
// up to a metre towards the doorway, as deep as the back wall allows, and up to 0.8 m higher (moving up counts double).
const WALLBOX_PLACES = [];
for (let i=-10; i<=44; i++) for (let j=0; j<=8; j++) WALLBOX_PLACES.push([i*.1,j*.1]);
WALLBOX_PLACES.sort((a,b) => Math.abs(a[0])+2*a[1]-Math.abs(b[0])-2*b[1] || b[0]-a[0]);
// Where the wallbox goes on the bay wall to stay in view for this frame's camera (values, see project): the nearest
// place where all of its front shows through the doorway (under the lintel, past the jambs), past the car and inside
// the frame; failing that, where most of it shows. It stays put when it shows already. Null where none of it can.
function wallboxSlide(values) {
  const { centre, width, height } = garageBay;
  const aspect = values.size[0]/values.size[1];
  const flat = ([x,y]) => [x*aspect,y];
  const doorway = [[-1,height],[1,height],[1,0],[-1,0]].map(([side,y]) => flat(project([0,y,centre+side*width/2],values)));
  const front = bayWallZ+.171, margin = .012;
  // the share of nine points over its front that show
  const shows = (dx,dy) => [-1,0,1].flatMap(sx => [-1,0,1].map(sy => [sx,sy])).filter(([sx,sy]) => {
    const point = [chargerX+dx+sx*.105,chargerY+dy+sy*.146,front], [u,v] = project(point,values);
    return u>margin && u<1-margin && v>margin && v<1-margin && outside(flat([u,v]),doorway)< -margin
      && !CAR_BOXES.some(box => blocks(box,point,values.eye));
  }).length/9;
  let best = null, most = 0;
  for (const place of WALLBOX_PLACES) {
    const share = shows(...place);
    if (share===1) return place;
    if (share>most) [best,most] = [place,share];
  }
  return best;
}

const WALLBOX_GLIDE = 900;  // ms

// Filling a dashboard (state.fill): the card's own crop at full height, EXTEND metres in from the frame's left edge,
// so the frame cuts through the house beside the garage; right of the card's box the scene goes on as empty sky and
// ground, room for what the dashboard puts there. A frame taller than the card (a phone held upright) fills the same
// way upwards and downwards: the card's crop in the middle, more sky above and more ground below.
// values.box: the card's box, [left, width, top, height] as shares of the frame.
const CARD_ASPECT = 1170/1408, CARD_WIDTH = Math.max(10.05,CARD_ASPECT*11.83), CARD_TALL = CARD_WIDTH/CARD_ASPECT;
const CARD_TARGET = [3.55,2.36,0];
const EXTEND = 2.6, FILL_LEAD = EXTEND/CARD_TALL;  // metres; the same as a share of the frame's height
// The narrowest frame (width over height) that fills: the card's box and the strip left of it.
const FILL_ASPECT = (CARD_WIDTH+EXTEND)/CARD_TALL;
// The card lays its box out for fill by these (the scene's own names stay inside it in the build).
const FILL_SHAPE = { lead: FILL_LEAD, aspect: FILL_ASPECT };
function fillFrame(values, aspect) {
  const width = CARD_TALL*aspect, across = width/2-EXTEND-CARD_WIDTH/2;
  values.width = width;
  values.target = CARD_TARGET.map((v,i) => v+across*values.right[i]);
  values.box = [EXTEND/width,CARD_WIDTH/width,0,1];
}
// A frame narrower than the card's: the card's own crop (its width and target, as the scene has it there anyway),
// centred top to bottom.
function tallFrame(values, aspect) {
  const share = aspect/CARD_ASPECT;
  values.width = CARD_WIDTH;
  values.target = [...CARD_TARGET];
  values.box = [0,1,(1-share)/2,share];
}
// The card's box wherever a dashboard puts it (state.fillBox: [left, width, top, height] as shares of the frame, the
// box in the card's shape): the card's crop there, the scene going on all round it.
function boxFrame(values, aspect, [left,share,top,tall]) {
  const high = CARD_TALL/tall, wide = high*aspect, across = (left+share/2-.5)*wide, down = (top+tall/2-.5)*high;
  values.width = wide;
  values.target = CARD_TARGET.map((v,i) => v-across*values.right[i]+down*values.up[i]);
  values.box = [left,share,top,tall];
}
// A share of the frame to one of the card's box (fillFrame), for what the card lays over the scene.
const inBox = ([u,v], [left,share,top=0,tall=1]) => [(u-left)/share,(v-top)/tall];

// How far the solar line's elbow is lifted towards the camera at rest (model.js: .218 across, .09 up).
const ELBOW_LIFT = .321;

const ANCHORS = {
  solar: [3.61,3.413,-1.347], solarSlid: [2.966,3.305,-1.165],
  home: [6.02,2.1,-.05],
  battery1: [.84,.022,packFront], battery2: [2,.022,packFront],
  // the pipe (y .033, about .065 thick) runs along z: straight below it on screen is straight down in y
  grid: [3.08,-.15,4.236], gridSlid: [3.08,-.15,2.596],
  ev: [0,2.252,-3.02],
};

// The wind for the rain and the snow, from the weather's ({ speed (m/s), from (degrees), gust }), read as the card's
// own weather reads it: push −1 to 1, a gale to the left or the right (windPush); storm 0 to 1, past a gale
// (windStorm).
function windAim(wind) {
  return { push: windPush(wind), storm: windStorm(wind) };
}
// In still air the rain leans to the left, about 9°; a wind leans it its own way, as much more as it leans the
// picture's rain (RAIN_WIND, skies.js): about 21° in a gale, still mostly down. Snow drifts a little in still air,
// and a wind carries it across as it carries the picture's flakes (winter.js): a gale about 2.6 times as fast as it
// falls, a blizzard (storm 1) about six times, nearly level, and brings it down faster too.
const RAIN_SLANT = .165, SNOW_DRIFT = .21;
// What the shader is told for a wind ({ push, storm, dir }: dir −1 to 1, the way it blows, eased): the lean of the
// rain or the drift of the snow (across for each unit down, + to the right), how fast the wind carries the snow across
// and how fast it falls (for each unit of still air's fall), and the wind's strength (0 to 1).
function windDrive({ push, storm, dir }, snow) {
  const gale = Math.abs(push);
  if (!snow) return { lean: dir*(RAIN_SLANT+RAIN_WIND*gale), carry: 0, fall: 1, gale };
  const fall = 1+BLIZZARD_FALL*storm;
  return { lean: dir*SNOW_DRIFT, carry: dir*gale*(SNOW_CARRY+BLIZZARD_CARRY*storm)*fall, fall, gale };
}

function program(gl, vs, fs) {
  const id = gl.createProgram();
  for (const [kind,code] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(id,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(id);
  if (!gl.getProgramParameter(id,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(id));
  gl.useProgram(id);
  const setters = [];
  for (let i=0; i<gl.getProgramParameter(id,gl.ACTIVE_UNIFORMS); i++) {
    const info = gl.getActiveUniform(id,i);
    const name = info.name.replace("[0]","");
    const loc = gl.getUniformLocation(id,info.name);
    if (info.type===gl.SAMPLER_2D || info.type===gl.SAMPLER_2D_SHADOW)
      gl.uniform1i(loc, { noiseMap:0, mirror:1, shadowMap:2, lunarMap:3 }[name]);
    else if (info.type===gl.FLOAT_MAT3)
      setters.push(values => gl.uniformMatrix3fv(loc,false,values[name]));
    else {
      const set = ({[gl.FLOAT]:gl.uniform1f, [gl.FLOAT_VEC2]:gl.uniform2fv,
        [gl.FLOAT_VEC3]:gl.uniform3fv, [gl.FLOAT_VEC4]:gl.uniform4fv})[info.type];
      setters.push(values => set.call(gl,loc,values[name]));
    }
  }
  return values => {
    gl.useProgram(id);
    for (const set of setters) set(values);
  };
}

// The span of the house's indices that holds the power lines (every finish from "solar" on, model.js), [from, to).
// They may be see-through (alpha in surfaces.js: the grid's fades out towards the front), so they are drawn after the
// sky and the floor, over them; the rest is opaque and is drawn first.
function linesSpan({ vertices, indices }) {
  const lines = Object.keys(finishes).indexOf("solar");
  let from = indices.length, to = indices.length;
  for (let i=0; i<indices.length; i+=3) if (vertices[indices[i]*9+8]>=lines) {
    from = Math.min(from,i);
    to = i+3;
  }
  return [from,to];
}

// The parts whose depth goes down before the house's colours (depthFirst): the arrays' glass and the frames, the
// nearest surfaces over most of what lies behind (roof, recesses). Any opaque parts give the same picture; these few
// spare most of the hidden shading for a quarter of the depth pass that all of them would cost.
const OCCLUDERS = ["glass","frame"];
function occluders({ vertices, indices }) {
  const near = [], ids = OCCLUDERS.map(name => Object.keys(finishes).indexOf(name));
  for (let i=0; i<indices.length; i+=3)
    if (ids.includes(vertices[indices[i]*9+8])) near.push(indices[i],indices[i+1],indices[i+2]);
  return near;
}

// Where the lens ghosts (GHOSTS, optics) can show, in the frame's pixels: [x, y from the foot, width, height]. Each
// pass adds all of them, so boxes that overlap are merged, or their overlap would be lit twice.
function ghostBoxes({ size: [w,h], disc, skyShift }) {
  const across = 1.204*w/h;  // a picture unit across, in picture units down
  const ox = disc[0]+skyShift[0], oy = disc[1]+skyShift[1];
  const boxes = [];  // [left, top, right, bottom]
  for (const [at,r] of GHOSTS) {
    const x = ox+at*(.5-ox), y = oy+at*(.548-oy);
    let box = [Math.floor((x-r/across)*w)-2,Math.floor((y-r)*h/1.204)-2,Math.ceil((x+r/across)*w)+2,Math.ceil((y+r)*h/1.204)+2];
    for (let i=boxes.length; i--;) {
      const b = boxes[i];
      if (b[0]<box[2] && box[0]<b[2] && b[1]<box[3] && box[1]<b[3]) {
        boxes.splice(i,1);
        box = [Math.min(b[0],box[0]),Math.min(b[1],box[1]),Math.max(b[2],box[2]),Math.max(b[3],box[3])];
        i = boxes.length;  // the larger box may now meet one already passed
      }
    }
    boxes.push(box);
  }
  return boxes.map(([left,top,right,bottom]) => [left,h-bottom,right-left,bottom-top]);
}

function renderer(gl, { lunar, stars }, routes) {
  // Each detail level's own shaders (DETAIL and MIRROR in them), made the first time it draws.
  const variants = [];
  function programs({ level, mirror }) {
    const define = code => code.replace("#version 300 es",`#version 300 es\n#define DETAIL ${level}\n#define MIRROR ${mirror.toFixed(3)}`);
    return variants[level] ??= {
      house: program(gl,vertex,define(surface)),
      sky: program(gl,screenVertex,define(environment)),
      overlay: program(gl,screenVertex,define(optics)),
    };
  }
  const starlight = program(gl,starVertex,starFragment);
  const shadow = program(gl,shadowVertex,depthOnly);
  const depthPass = program(gl,vertex,depthOnly);
  const mesh = houseMesh(routes);
  const all = mesh.indices.length, [from,to] = linesSpan(mesh), near = occluders(mesh);
  function vertexArray(vertices) {
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    for (const [i,count,offset] of [[0,3,0],[1,3,3],[2,2,6],[3,1,8]]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,count,gl.FLOAT,false,36,offset*4);
    }
    return array;
  }
  const vao = vertexArray(mesh.vertices);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,Uint16Array.from([...mesh.indices,...near]),gl.STATIC_DRAW);  // the occluders after
  let fir, firCount, strand;
  function drawFir() {
    if (!fir) {
      const vertices = firMesh();
      fir = vertexArray(vertices);
      firCount = vertices.length/9;
    }
    gl.bindVertexArray(fir);
    gl.drawArrays(gl.TRIANGLES,0,firCount);
  }
  function drawLights(values, viewportWidth) {
    strand ??= program(gl,strandVertex,strandFragment);
    values.strandWidth = viewportWidth;
    strand(values);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.drawArrays(gl.LINE_STRIP,0,cableVertices);
    gl.drawArrays(gl.POINTS,cableVertices,bulbCount);
    gl.depthMask(true);
    gl.disable(gl.DEPTH_TEST);
  }
  const starArray = gl.createVertexArray();
  gl.bindVertexArray(starArray);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,stars,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);
  gl.vertexAttribPointer(1,2,gl.FLOAT,false,20,12);
  gl.bindVertexArray(null);

  function texture(unit,filter) {
    gl.activeTexture(gl.TEXTURE0+unit);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);
    if (unit) for (const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
    return tex;
  }
  texture(0,gl.LINEAR);
  let seed = 7291;
  const noise = Uint8Array.from({length:128*128}, () => (seed = seed*16807%2147483647) & 255);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,128,128,0,gl.RED,gl.UNSIGNED_BYTE,noise);
  texture(3,gl.LINEAR_MIPMAP_LINEAR);
  if (lunar) gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,lunar);
  else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([150,150,150,255]));
  gl.generateMipmap(gl.TEXTURE_2D);

  const sunDepth = texture(2,gl.LINEAR);
  const sunBuffer = gl.createFramebuffer();
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT16,1024,1024);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,sunBuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,sunDepth,0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  let lastSun, lastShadowDoor, lastFir;
  function updateShadow(values) {
    if (!values.sun || lastFir===values.festive && lastShadowDoor===values.rollers && lastSun?.every((v,i) => v===values.source[i])) return;
    lastFir = values.festive;
    lastSun = values.source;
    lastShadowDoor = values.rollers;
    gl.bindFramebuffer(gl.FRAMEBUFFER,sunBuffer);
    gl.viewport(0,0,1024,1024);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.3,2);
    gl.bindVertexArray(vao);
    shadow(values);
    gl.drawElements(gl.TRIANGLES,mesh.flatEnd,gl.UNSIGNED_SHORT,0);
    if (values.festive) drawFir();
    gl.bindVertexArray(null);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.disable(gl.DEPTH_TEST);
  }

  // Resolve sub-pixel coverage before blurring the reflection. Thin highlights
  // and LED strips then contribute continuously, even between texel centres.
  const samples = Math.min(4,gl.getParameter(gl.MAX_SAMPLES));
  const reflection = texture(1,gl.LINEAR_MIPMAP_LINEAR);
  const resolved = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,resolved);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,reflection,0);
  const fbo = gl.createFramebuffer();
  const colour = gl.createRenderbuffer();
  const depth = gl.createRenderbuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
  gl.bindRenderbuffer(gl.RENDERBUFFER,colour);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,colour);
  gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  let rw, rh;
  // spans: [from, to) of the indices, drawn in turn
  function drawHouse(house,values,pass,...spans) {
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.frontFace(pass>0 ? gl.CCW : gl.CW);
    gl.bindVertexArray(vao);
    values.pass = pass;
    house(values);
    for (const [start,end] of spans)
      if (end>start) gl.drawElements(gl.TRIANGLES,end-start,gl.UNSIGNED_SHORT,start*2);
    gl.disable(gl.CULL_FACE);
    // Only the opaque house and its reflection start at index zero.
    if (values.festive && spans[0][0]===0) drawFir();
    gl.bindVertexArray(null);
    gl.disable(gl.DEPTH_TEST);
  }
  // The occluders' depth alone first, a little further off. The mesh lies some three deep where the arrays are, and
  // what they hide is then not worked out; the nearest surface still passes, and of equally near ones the first drawn,
  // as before.
  function depthFirst(values,pass) {
    gl.colorMask(false,false,false,false);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(0,16);
    drawHouse(depthPass,values,pass,[all,all+near.length]);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.colorMask(true,true,true,true);
  }
  return (values, detail) => {
    const [w,h] = values.size;
    const end = values.opening ? mesh.flatEnd : mesh.interior;
    const { house, sky, overlay } = programs(detail);
    updateShadow(values);
    if (detail.mirror) {
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
      // Whole 8-texel blocks keep the first three mip levels aligned.
      const scale = Math.min(.65,512/w,384/h)*detail.mirror;
      const aligned = n => 8*Math.ceil(n*scale/8);
      if (rw!==aligned(w) || rh!==aligned(h)) {
        rw = aligned(w);
        rh = aligned(h);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,rw,rh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        gl.bindRenderbuffer(gl.RENDERBUFFER,colour);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,gl.RGBA8,rw,rh);
        gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,gl.DEPTH_COMPONENT16,rw,rh);
      }
      gl.viewport(0,0,rw,rh);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);
      drawHouse(house,values,-1,[0,end]);
      if (values.bulbs) drawLights(values,rw);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,resolved);
      gl.blitFramebuffer(0,0,rw,rh,0,0,rw,rh,gl.COLOR_BUFFER_BIT,gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,w,h);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    // The opaque house first, unblended (its alpha is 1). The sky and the stars then lie at the far plane, behind its
    // depth, and are worked out only where it leaves them open: the same picture, with the sky's shading spared under
    // the house.
    depthFirst(values,1);
    gl.disable(gl.BLEND);
    if (values.opening && detail.level<2)
      drawHouse(house,values,1,[0,from],[to,mesh.wheels],[mesh.flatEnd,all]);
    else drawHouse(house,values,1,[0,from],[to,end]);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(false);
    gl.depthRange(1,1);
    sky(values);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.BLEND);
    if (values.horizon && values.day<.52 && values.cover<1) {
      starlight(values);
      gl.blendFunc(gl.ONE,gl.ONE);
      gl.bindVertexArray(starArray);
      gl.drawArrays(gl.POINTS,0,stars.length/5);
      gl.bindVertexArray(null);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    }
    gl.depthRange(0,1);
    gl.depthMask(true);
    gl.depthFunc(gl.LESS);
    gl.disable(gl.DEPTH_TEST);
    if (values.bulbs) drawLights(values,w);
    drawHouse(house,values,1,[from,to]);
    if (values.sun>.4 && values.flare>0) {
      if (!detail.ghosts) return;
      gl.blendFunc(gl.ONE,gl.ONE);
      overlay(values);
      gl.enable(gl.SCISSOR_TEST);
      for (const box of ghostBoxes(values)) {
        gl.scissor(...box);
        gl.drawArrays(gl.TRIANGLES,0,3);
      }
      gl.disable(gl.SCISSOR_TEST);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    } else if (values.wet || values.snow*values.snowfall) {
      overlay(values);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
  };
}

function createEnergyScene(canvas, options={}) {
  const gl = canvas.getContext("webgl2",{alpha:false,antialias:true,powerPreference:"low-power"});
  if (!gl) throw Error("WebGL 2 unavailable");
  let draw = null, loaded = null, gone = false;
  const state = { ...defaults, ...options };
  let values = uniforms(state), frame, last = 0, time = 0, visible = false;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const animateFlow = flowAnimator();
  let fading = false;
  // Keep the travel clock separate from the weather and readings. A second
  // tap reverses from the last position, even in an otherwise idle scene.
  let travel, doorTime = 0, rollers = shutterPose(0), openedAt = null;
  const previewCable = now => values.ev == null && openedAt!=null && now-openedAt<5000 && !still.matches;
  function moveDoor(now) {
    const goal = state.garage ? 1 : 0;
    const delta = Math.max(0,now-doorTime)/1800;
    const next = still.matches || travel==null ? goal :
      goal ? Math.min(1,travel+delta) : Math.max(0,travel-delta);
    if (next!==travel) rollers = shutterPose(next);
    travel = next;
    if (travel<1) openedAt = null;
    else openedAt ??= now;
    doorTime = now;
  }
  let yaw = 0, pitch = 0, aimX = 0, aimY = 0, lastMotion = 0, viewed = "", sized = false;
  // The wind now, eased to the reading's over a few seconds (at once while held still), the way it last blew, and
  // how far it has carried the snow across and brought it down (seconds of still air's fall).
  let blow = null, way = 0, carried = 0, fallen = 0, drive = null;
  function windNow(dt, live) {
    const aim = windAim(state.wind);
    if (aim.push) way = Math.sign(aim.push);
    const dir = way || (values.snow ? 1 : -1);
    const k = blow && live ? 1-Math.exp(-dt/WIND_EASE) : 1;
    blow ??= { ...aim, dir };
    blow.push += (aim.push-blow.push)*k;
    blow.storm += (aim.storm-blow.storm)*k;
    blow.dir += (dir-blow.dir)*k;
    drive = windDrive(blow, !!values.snow);
    carried += drive.carry*dt;
    fallen += drive.fall*dt;
  }
  // The camera moved or the frame changed size: the card lays its leader lines again (see anchors).
  function view() {
    const key = `${yaw} ${pitch} ${canvas.width} ${canvas.height}`;
    if (key === viewed) return;
    viewed = key;
    options.onView?.();
  }
  // How far the scene is from its first frame (0..1), for the card's progress bar: the assets decoded, the shaders
  // built (a frame is let through first, so the bar shows the step before the main thread compiles), then drawn.
  let shown = false;
  const progress = f => { if (!gone) options.onProgress?.(f); };
  progress(.1);
  sceneAssets().then(async (a) => {
    if (gone) return;
    progress(.4);
    await new Promise(r => requestAnimationFrame(() => setTimeout(r)));
    if (gone) return;
    loaded = a;
    if (!gl.isContextLost()) draw = renderer(gl,a,options.routes);
    progress(.75);
    refresh();
  });
  function aim(x,y) {
    aimX = x;
    aimY = y;
    if (!frame && (yaw!==x || pitch!==y)) frame = requestAnimationFrame(render);
  }
  // A view held from outside (the lab's turn and tilt, degrees), which the pointer's parallax then leaves alone.
  let held = null;
  function centre() { if (held) aim(...held); else if (tilt.aim) aim(...tilt.aim); else aim(0,0); }
  // On a phone or tablet the device's tilt stands in for the mouse: tilted away from the way it has lately been
  // held (that rest drifts after the device over a few seconds), the camera leans the same way the pointer
  // would take it, so held still the picture settles back to its resting view.
  const tilt = { rest: null, aim: null, at: 0, angle: 0 };
  function tilted(event) {
    if (event.beta==null || event.gamma==null) return;
    if (held || still.matches || state.orbit===false) { tilt.rest = tilt.aim = null; return; }
    const angle = screen.orientation?.angle ?? window.orientation ?? 0;
    const { beta: b, gamma: g } = event;
    // Across and down the screen as it is turned now, in degrees.
    const [x,y] = angle===90 ? [b,-g] : angle===-90 || angle===270 ? [-b,g] : angle===180 ? [-g,-b] : [g,b];
    const now = event.timeStamp || performance.now();
    if (!tilt.rest || angle!==tilt.angle || Math.abs(x-tilt.rest[0])>50 || Math.abs(y-tilt.rest[1])>50) {
      tilt.rest = [x,y];
      tilt.angle = angle;
    } else {
      const k = 1-Math.exp(-Math.min(200,now-tilt.at)/2500);
      tilt.rest = [tilt.rest[0]+(x-tilt.rest[0])*k,tilt.rest[1]+(y-tilt.rest[1])*k];
    }
    tilt.at = now;
    const lean = d => Math.max(-1,Math.min(1,d/14));
    // Rounded, so the sensor's jitter alone does not keep redrawing the scene.
    const round = v => Math.round(v*20)/20;
    tilt.aim = [round(-3.2*lean(x-tilt.rest[0])),round(-1.65*lean(tilt.rest[1]-y))];
    aim(...tilt.aim);
  }
  // iOS asks first, and only from a tap: asked on the first tap on the scene, once.
  function askTilt() {
    const ask = globalThis.DeviceOrientationEvent?.requestPermission;
    if (!ask || tiltAsked) return;
    tiltAsked = true;
    ask.call(DeviceOrientationEvent).catch(() => {});
  }
  function follow(event) {
    if (held || event.pointerType!=="mouse" || still.matches || state.orbit===false) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = saturate((event.clientX-rect.left)/rect.width);
    const y = saturate((event.clientY-rect.top)/rect.height);
    aim(3.2*(1-2*x),1.65*(1-2*y));
  }
  let distance;
  // The camera and the picture's size into the uniforms, ready to draw.
  function frameValues(now = document.timeline?.currentTime ?? performance.now()) {
    fading = animateFlow(values,now,still.matches);
    values.rollers = rollers;
    values.opening = travel;
    // Use the picture's absolute beat even after a skipped frame, poll or scene switch.
    // The weather clock below intentionally caps elapsed time and would drift.
    const cycle = state.cycleDistance || 1;
    if (!still.matches || distance == null) distance = (now - (state.beatStart ?? 0))*PULSE_SPEED/1000;
    const beat = distance % cycle;
    values.pulseBeat = [beat, cycle, Math.floor(distance/cycle) % 2];
    // With no EV meter, briefly trace the connection when the door opens.
    // An idle or unavailable configured meter always leaves the cable still.
    const tracing = previewCable(doorTime);
    const direction = tracing ? 1 : values.evFlow;
    values.evMotion = [direction,still.matches ? -1 : beat];
    orient(values,45+yaw,state.elevation+pitch);
    values.clock = time;
    values.shimmer = still.matches || state.detail==="low" ? 0 : time;
    values.size = [canvas.width,canvas.height];
    // Ease from the card's close crop to a view centred on both buildings.
    const aspect = canvas.width/canvas.height;
    values.skyShift = [-.36*radians(yaw)/(1.204*aspect),-.36*radians(pitch)];
    const wide = smooth(1170/1408,1.405,aspect);
    const [solar,lunar] = values.bodies;
    values.arc = arcFor(wide);
    values.disc = skyPoint(values.arc,solar.az,solar.s);
    [values.moon[0],values.moon[1]] = skyPoint(values.arc,lunar.az,lunar.s);
    values.width = state.width ?? Math.max(10.05,aspect*(11.83-.56*wide));
    values.target = state.target ?? [3.55,2.36,-5.33*wide];
    values.box = [0,1,0,1];
    const placed = state.fill && state.fillBox?.length===4, tall = state.fill && aspect<CARD_ASPECT;
    if (placed || state.fill && aspect>FILL_ASPECT || tall) {
      if (placed) boxFrame(values,aspect,state.fillBox);
      else if (tall) tallFrame(values,aspect);
      else fillFrame(values,aspect);
      // the Sun and Moon over the card's box, where they are in the card
      values.arc = arcFor(0);
      const [left,share,top,height] = values.box, inFrame = ([x,y]) => [left+share*x,top+height*y];
      values.disc = inFrame(skyPoint(values.arc,solar.az,solar.s));
      [values.moon[0],values.moon[1]] = inFrame(skyPoint(values.arc,lunar.az,lunar.s));
    }
    if (!drive) windNow(0,false);
    values.wind = [drive.lean,carried,fallen,drive.gale];
    values.drift = drive.carry/drive.fall;
    // Turned or tilted far past the pointer's parallax, the power lines fade away (the labels fade as they crowd).
    // The solar line's elbow was lifted along the resting view (model.js, about .32 m); lift it along this one instead.
    const rest = radians(state.elevation);
    const resting = [-Math.SQRT1_2*Math.cos(rest),Math.sin(rest),Math.SQRT1_2*Math.cos(rest)];
    values.lift = values.eye.map((v,i) => ELBOW_LIFT*(v-resting[i]));
    values.flare = values.sun>0 ? sunShows(values) : 0;
    values.wallbox = box.at;
    values.lineFade = lineFade();
  }
  // The wallbox's place on the bay wall (wallboxSlide): looked for again only once the camera has settled, then
  // glided to over WALLBOX_GLIDE ms from wherever it is; the first place is taken at once.
  const box = { at: [0,0], from: [0,0], to: null, start: 0, key: "" };
  function placeWallbox(now) {
    const key = `${yaw} ${pitch} ${canvas.width} ${canvas.height}`;
    if (yaw===aimX && pitch===aimY && key!==box.key) {
      box.key = key;
      frameValues(now);
      const to = wallboxSlide(values);
      if (to && (!box.to || to[0]!==box.to[0] || to[1]!==box.to[1])) {
        const first = !box.to;
        box.to = to;
        box.from = [...box.at];
        box.start = now;
        if (first || still.matches) box.at = [...to];
      }
    }
    if (!box.to || (box.at[0]===box.to[0] && box.at[1]===box.to[1])) return false;
    const t = Math.min(1,(now-box.start)/WALLBOX_GLIDE), e = t*t*t*(t*(6*t-15)+10);
    box.at = t<1 ? box.from.map((v,i) => v+(box.to[i]-v)*e) : [...box.to];
    return t<1;
  }
  // Turned or tilted far past the pointer's parallax, the power lines fade away (and the card's labels with them).
  const lineFade = () => (1-smooth(16,30,Math.abs(yaw)))*(1-smooth(16,30,Math.abs(pitch)));
  function render(now) {
    frame = 0;
    if (!held && (!visible || document.hidden || still.matches)) {
      yaw = pitch = aimX = aimY = lastMotion = 0;
    }
    if (!draw || !visible || document.hidden || gl.isContextLost() || !canvas.width) return;
    const orbiting = yaw!==aimX || pitch!==aimY;
    if (orbiting) {
      // Exponential easing is independent of input and display refresh rates.
      const dt = lastMotion ? now-lastMotion : 16;
      const blend = 1-Math.exp(-dt/115);
      yaw += (aimX-yaw)*blend;
      pitch += (aimY-pitch)*blend;
      if (Math.abs(aimX-yaw)+Math.abs(aimY-pitch)<.012) {
        yaw = aimX;
        pitch = aimY;
      }
    }
    lastMotion = yaw===aimX && pitch===aimY ? 0 : now;
    const gliding = placeWallbox(now);
    view();
    const { moving: busy, fps } = pace(values,state.detail);
    const tracing = previewCable(now);
    const moving = !still.matches && (busy || tracing);
    const lifting = travel!==(state.garage ? 1 : 0);
    const detail = detailOf(state);
    if (moving || lastMotion || lifting || gliding || fading) frame = requestAnimationFrame(render);
    const rate = orbiting || lifting || gliding ? detail.orbit : tracing || fading ? detail.fps[0] : fps;
    if (frame && last && now-last<1000/rate-1) return;
    moveDoor(now);
    const dt = moving && last ? Math.min(.2,(now-last)/1000) : 0;
    time += dt;
    windNow(dt,moving);
    last = now;
    frameValues(now);
    draw(values,detail);
    if (fading && !frame) frame = requestAnimationFrame(render);
    if (!shown) {
      shown = true;
      progress(1);
    }
  }
  function refresh() {
    cancelAnimationFrame(frame);
    last = 0;
    frame = requestAnimationFrame(render);
  }
  function resize() {
    const {width,height} = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const { density, cap, pixels } = detailOf(state);
    const scale = Math.min(devicePixelRatio*density,cap,Math.sqrt(pixels/(width*height)));
    canvas.width = Math.round(width*scale);
    canvas.height = Math.round(height*scale);
    sized = true;
    refresh();
    view();
  }
  const observer = new ResizeObserver(resize);
  const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; refresh(); });
  observer.observe(canvas);
  visibility.observe(canvas);
  const events = new AbortController();
  const listen = (target,type,callback) => target.addEventListener(type,callback,{signal:events.signal});
  // The pointer over the canvas, or over what lies on it (the card's labels and taps).
  const pointer = options.pointer ?? canvas;
  listen(pointer,"pointermove",follow);
  listen(pointer,"pointerleave",centre);
  listen(window,"deviceorientation",tilted);
  if (globalThis.DeviceOrientationEvent?.requestPermission) listen(pointer,"pointerup",e => { if (e.pointerType!=="mouse") askTilt(); });
  listen(pointer,"pointercancel",centre);
  listen(window,"blur",() => { tilt.rest = tilt.aim = null; centre(); });
  listen(document,"visibilitychange",refresh);
  listen(still,"change",refresh);
  listen(canvas,"webglcontextlost",e => { e.preventDefault(); draw = null; });
  listen(canvas,"webglcontextrestored",() => { if (loaded) draw = renderer(gl,loaded,options.routes); resize(); });
  return {
    get ready() { return !!draw; },
    update(patch) {
      const detail = detailOf(state);
      if ("garage" in patch && !!patch.garage!==!!state.garage) doorTime = performance.now();
      Object.assign(state,patch);
      values = uniforms(state);
      if (shown) fading = animateFlow(values,document.timeline?.currentTime ?? performance.now(),still.matches);
      if (detailOf(state)!==detail) resize();  // drawn at the new level's resolution
      refresh();
    },
    // Turn and tilt the camera beyond the pointer's parallax (degrees from the resting view) and hold it there; null
    // gives the camera back to the pointer.
    // How far the power lines show for the camera now (1 at rest, 0 turned far), for the labels to fade with them.
    get lineFade() { return lineFade(); },
    hold(turn, tilt = 0) {
      held = turn==null ? null : [turn, Math.max(-state.elevation+2, Math.min(70-state.elevation, tilt))];
      centre();
    },
    // Where the leader lines' parts of the model (ANCHORS) are in the frame now, orbit and all: [across, down] as
    // shares of the canvas, by name. Null before the canvas has its size.
    anchors() {
      if (!sized || !canvas.width || !canvas.height) return null;
      frameValues();
      return Object.fromEntries(Object.entries(ANCHORS).map(([name,point]) => [name,inBox(project(point,values),values.box)]));
    },
    // Project the whole opening, including when the panels are overhead.
    doorway() {
      const { centre, width, height } = garageBay;
      return [[-1,height],[1,height],[1,0],[-1,0]].map(([side,y]) =>
        inBox(project([0,y,centre+side*width/2],values),values.box));
    },
    // Draws a frame now and copies it into a 2D context, for what is laid over the scene (the drops on the glass
    // refract it). The drawing buffer is only good until the frame is shown, so it is drawn and copied at once.
    capture(context, width, height) {
      if (!draw || gl.isContextLost() || !canvas.width) return false;
      frameValues();
      draw(values,detailOf(state));
      context.drawImage(canvas,0,0,width,height);
      return true;
    },
    destroy() {
      gone = true;
      events.abort();
      observer.disconnect();
      visibility.disconnect();
      cancelAnimationFrame(frame);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
createEnergyScene.fillShape = FILL_SHAPE;

return createEnergyScene;
})();
// The picture of the house and what it does: readings in, moving pulses, labels, sky and weather out.
// One view per card. It owns the inlined SVG and updates it in place, so its animations run on between updates.

const FLOW_MIN = 50;  // watts: less than this reads as "0 kW" and draws no flow
const SHORTEST_CYCLE = 275;  // very short routes should not flash rapidly
const LANE_FADE = 700;  // ms: a lane going away has faded (.ef-line's .55 s slide and .4 s fade in the svg)
const LANE_GAP = 19;  // between neighbouring lanes on the wall, in the picture's own units
const MOON_RADIUS = 22;
const LOAD_LIMIT = 10000;  // ms: the 3D scene's readings show by then even if it has not drawn
const HORIZON = -.27;  // the apparent centre is just below the horizon when the upper edge rises
const GRID_FLOWS = ["grid", "grid2", "grid3", "grid4"];
const EV_FLOWS = ["ev", "ev2", "ev3", "ev4"];
const B1_FLOWS = ["b1", "b1-2", "b1-3", "b1-4"], B2_FLOWS = ["b2", "b2-2", "b2-3", "b2-4"];
const HOT = 30;  // °C: above this the air shimmers
const FROST_START = 3;  // °C: frost begins to form here...
const FROST_FULL = -10;  // ...and is fully grown here
const GARAGE_MOVES = 1800;  // ms the shutter takes to roll up or down, with its delay
const EXTRA_ROW = 38;  // picture units between the rows of home's other loads (the list's line-height)
const EXTRA_ROWS = 5.5;  // rows in sight at most, up into the sky above home: the half row shows the list goes on
const EXTRA_BOTTOM = 252;  // where the list ends, just above the home label

// The weather the picture can draw, and how much of the sky (sun, moon, twilight) shows through each.
const WEATHERS = ["clear", "partly", "cloudy", "fog", "drizzle", "rain", "heavy", "snow", "storm"];
const PICTURE_WEATHER = { clear: "clear", partly: "cloudy", cloudy: "cloudy", fog: "fog", drizzle: "drizzle", rain: "rain", heavy: "heavy", snow: "snow", storm: "storm" };
// Snow showers let some sky through, so a winter moon still shows.
const SKY_VISIBILITY = { clear: 1, partly: .62, cloudy: .12, snow: .5 };

// Where each lane into the house sits (LANE_GAP apart, 0 = in line with battery 1's pipe), given which sources feed
// the house; b2Alone: battery 2 busy and battery 1 not, so a lone line runs in line with battery 2's pipe. Lanes that
// do not run get the place they would take, for their fade. Five lanes do not fit (places -1 to 2): with both
// batteries feeding and one lane too many, the batteries share battery 1's line and the car takes battery 2's place.
function housePlaces(fed, b2Alone) {
  const ORDER = ["solar", "b1", "b2", "grid", "ev"], SHARED = ["solar", "b1", "ev", "grid"];
  const plan = (share) => {
    const order = share ? SHARED : ORDER, list = order.filter((k) => fed[k]);
    const count = list.length;
    let anchor = 0, at = count <= 1 && b2Alone ? 1 : 0;  // the first lane, at the top place
    if (list.includes("b1")) [anchor, at] = [list.indexOf("b1"), 0];
    else if (list.includes("b2")) [anchor, at] = [list.indexOf("b2"), 1];
    const places = {};
    list.forEach((k, i) => { places[k] = at + i - anchor; });
    if (share) places.b2 = places.b1;
    return places;
  };
  let share = false, places = plan(false);
  const lowest = () => Math.max(0, ...Object.values(places));
  if (lowest() > 2 && fed.b1 && fed.b2) { share = true; places = plan(true); }
  const shift = Math.max(0, lowest() - 2);  // still too low: all up
  for (const k of Object.keys(places)) places[k] -= shift;
  // the rest, where they would come and go: solar on top, the batteries at their pipes, the grid and the car below
  const top = Math.min(0, ...Object.values(places)), bottom = Math.min(2, lowest() + 1);
  const idle = Object.keys(places).length ? null : (b2Alone ? 1 : 0);
  places.solar ??= Math.max(-1, top - 1);
  places.b1 ??= 0;
  places.b2 ??= 1;
  places.grid ??= idle ?? bottom;
  places.ev ??= idle ?? bottom;
  return { places, share };
}

// Who feeds what. The house is supplied first so readings that do not quite add up still show what powers it,
// taking discharging batteries and V2H first, then the grid, then solar. That leaves solar for export and charging:
// a battery powers the house while solar exports to the street, and while the grid imports it powers the house and
// solar charges the batteries. With no home reading, the house gets whatever is left over at the end.
function allocateFlows({ solar = 0, b1 = 0, b2 = 0, grid = 0, ev = 0, home = null }, color = {
  solar: DEFAULTS.solar.color, grid: DEFAULTS.grid.color, b1: DEFAULTS.battery1.color, b2: DEFAULTS.battery2.color, ev: DEFAULTS.ev.color,
}) {
  const left = { solar, b1: Math.max(0, b1), b2: Math.max(0, b2), grid: Math.max(0, grid), ev: Math.max(0, -ev) };
  // Takes what `need` asks for from the sources in order: the colour of the one that gave most (`own`, the taker's
  // colour, when none could: readings that do not add up), and every source that gave at least FLOW_MIN, in order.
  const feed = (need, order, own) => {
    let most = null, best = 0;
    const from = [];
    for (const k of order) {
      const got = Math.min(need, left[k]);
      if (got <= 0) continue;
      left[k] -= got;
      need -= got;
      if (got > best) [most, best] = [k, got];
      if (got >= FLOW_MIN) from.push(k);
    }
    return { color: most ? color[most] : own, from };
  };
  const house = { solar: 0, b1: 0, b2: 0, ev: 0, grid: 0 };
  if (!missing(home)) {
    let need = Math.max(0, home);
    for (const k of ["b1", "b2", "ev", "grid", "solar"]) {
      const got = Math.min(need, left[k]);
      left[k] -= got;
      need -= got;
      house[k] = got;
    }
  }
  const before = { ...left };
  const toGrid = feed(Math.max(0, -grid), ["solar", "b2", "b1", "ev"], color.grid).color;
  // Every source that sends at least FLOW_MIN out to the street gets its own grid lane (the biggest always does),
  // up to the four the grid pipe can carry.
  const exporters = grid < 0 ? ["solar", "b1", "b2", "ev"].filter((k) => before[k] - left[k] >= FLOW_MIN) : [];
  const toB1 = feed(Math.max(0, -b1), ["solar", "ev", "grid", "b2"], color.b1);
  const toB2 = feed(Math.max(0, -b2), ["solar", "ev", "grid", "b1"], color.b2);
  // The car, apart from the house: charging, it takes solar first, then the batteries, then the grid; giving power
  // out, its pulses are its own colour.
  const toEv = ev > 0 ? feed(ev, ["solar", "b1", "b2", "grid"], color.ev) : null;
  const used = missing(home) || home >= FLOW_MIN;
  const feeds = (k) => used && (missing(home) ? left[k] : house[k]) >= FLOW_MIN;
  const fed = Object.fromEntries(["solar", "b1", "b2", "grid", "ev"].map((k) => [k, feeds(k)]));
  return { fed, exporters, toGrid, toB1, toB2, toEv };
}

// 6 December to 6 January
function christmasSeason(time) {
  const day = new Date(time ?? Date.now()), md = (day.getMonth() + 1) * 100 + day.getDate();
  return md >= 1206 || md <= 106;
}

const festiveLights = sky => sky?.sun?.altitude < -3;

const DEFAULTS = {
  solar: { show: true, name: "Solar", color: "#d6a62c" },
  home: { name: "Home" },
  ev: { name: "EV", color: "#9b7bea" },
  grid: { name: "Grid", color: "#cfd3d6" },
  // Leave the finishes unset so the SVG and the 3D scene keep their own theme defaults.
  battery1: { show: true, name: "Battery 1", color: "#4dbd80" },
  battery2: { show: true, name: "Battery 2", color: "#4aa5f2" },
  look: { glass: "#2d334d", roof: "#333333", wall: "#0a0a0a", window: "#d6d3ca", background: "#17181a" },
};
// Light mode: what replaces a default colour the owner left as it is. The house's own light colours are in the
// svg's .ef-light rule; these are the ones the card itself sets.
const LIGHT = { grid: { color: "#8a9097" }, look: { background: "#e8e9eb" } };
// The colour a part is drawn in: the owner's, or in light mode the light one where theirs is the default.
function themed(cfg, part, key) {
  const value = cfg[part]?.[key];
  return cfg.light && LIGHT[part]?.[key] && (!value || value.toLowerCase() === DEFAULTS[part][key]) ? LIGHT[part][key] : value;
}

const missing = (v) => v === null || v === undefined || Number.isNaN(v);
const flow = (v) => (missing(v) || Math.abs(v) < FLOW_MIN ? 0 : v);
const kw = (v) => (missing(v) ? "–" : Math.abs(v) < FLOW_MIN ? "0 kW" : `${(Math.abs(v) / 1000).toFixed(1)} kW`);
const skyX = (progress) => 65 + progress * 1040;

function smoothstep(low, high, value) {
  const x = Math.max(0, Math.min(1, (value - low) / (high - low)));
  return x * x * (3 - 2 * x);
}

function linearLight(channel) {
  const srgb = channel / 255;
  return srgb <= .04045 ? srgb / 12.92 : ((srgb + .055) / 1.055) ** 2.4;
}

// Colours: "#rgb" / "#rrggbb" in, mixes out, so one chosen colour can drive a part's whole gradient.
function rgb(hex) {
  let h = String(hex).trim().replace(/^#/, "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
function mix(hex, other, t) {
  const a = rgb(hex), b = rgb(other);
  if (!a || !b) return hex;
  return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join("");
}
const validColor = (hex) => !!rgb(hex);
// A light wall tinted by moonlight as the sky darkens (see .ef-light in the svg), where the browser has color-mix.
const DUSK = typeof CSS !== "undefined" && CSS.supports?.("color", "color-mix(in srgb, red, blue 10%)");
const dusk = (c) => (DUSK ? `color-mix(in srgb, ${c}, var(--ef-n-wall, #8e9cc4) calc(var(--ef-darkness, 0) * var(--ef-n-wall-p, 26%)))` : c);

// Every colour the picture takes from the config, as the SVG's custom properties. Only colours that differ from
// the drawing's own are set, so an untouched card looks exactly as drawn (in light mode, as the .ef-light rule has it).
function colorVars(cfg) {
  const vars = {};
  const set = (part, key, fn) => {
    const value = cfg[part]?.[key];
    if (value && validColor(value) && value.toLowerCase() !== DEFAULTS[part][key]) Object.assign(vars, fn(value));
  };
  set("solar", "color", (c) => ({ "--ef-solar-color": c }));
  set("grid", "color", (c) => ({ "--ef-grid-color": c }));
  const light = !!cfg.light;
  set("ev", "color", (c) => ({ "--ef-ev-color": c, "--ef-ev-dir": mix(c, "#ffffff", .25) }));
  for (const n of [1, 2]) {
    set(`battery${n}`, "color", (c) => ({
      [`--ef-b${n}-color`]: c, [`--ef-b${n}-dir`]: mix(c, "#ffffff", .25),
      [`--ef-b${n}-strip-1`]: mix(c, "#d0d0d0", .4), [`--ef-b${n}-strip-2`]: mix(c, "#d0d0d0", .3),
    }));
    set(`battery${n}`, "face", (c) => ({
      [`--ef-b${n}-face-1`]: c, [`--ef-b${n}-face-2`]: mix(c, "#000000", .14), [`--ef-b${n}-mirror`]: mix(c, "#808080", .1),
    }));
  }
  set("look", "glass", (c) => ({ "--ef-glass-1": c, "--ef-glass-2": mix(c, "#000000", .27), "--ef-glass-3": mix(c, "#000000", .52) }));
  set("look", "window", (c) => ({ "--ef-window-1": c, "--ef-window-2": mix(c, "#000000", .19), "--ef-window-mirror": mix(c, "#000000", .04) }));
  // In light mode the side walls are the wall's colour in shade, dimming after dark; dark, they take the roof's (as drawn).
  set("look", "wall", (c) => (light ? {
    "--ef-wall-1": dusk(c), "--ef-wall-2": dusk(mix(c, "#000000", .03)), "--ef-gable-1": dusk(mix(c, "#000000", .1)),
    "--ef-gable-2": dusk(mix(c, "#000000", .15)), "--ef-garage-wall": dusk(mix(c, "#000000", .11)), "--ef-jamb": dusk(mix(c, "#000000", .21)),
  } : { "--ef-wall-1": c, "--ef-wall-2": mix(c, "#ffffff", .02) }));
  set("look", "roof", (c) => (light ? {
    "--ef-roof-1": c, "--ef-roof-2": mix(c, "#000000", .14), "--ef-roof-3": mix(c, "#000000", .2),
    "--ef-roof-back-1": mix(c, "#ffffff", .03), "--ef-roof-back-2": mix(c, "#000000", .05),
    "--ef-roof-edge": mix(c, "#ffffff", .15), "--ef-roof-line": mix(c, "#000000", .12), "--ef-fascia": mix(c, "#ffffff", .18),
    "--ef-roof-ridge": mix(c, "#ffffff", .28),
  } : {
    "--ef-roof-1": c, "--ef-roof-2": mix(c, "#000000", .14), "--ef-roof-3": mix(c, "#000000", .2),
    "--ef-roof-back-1": mix(c, "#ffffff", .03), "--ef-roof-back-2": mix(c, "#000000", .05),
    "--ef-gable-1": mix(c, "#000000", .25), "--ef-gable-2": mix(c, "#000000", .45),
  }));
  return vars;
}

// Heat shimmer. The SVG displacement filter this replaces ran at about 1 fps on an iPhone: Safari computes SVG
// filters on the CPU, at full screen density, on every frame. Here the picture's still parts (.ef-bake) are
// rasterized onto a canvas behind it, and a fragment shader bends them through rising noise on the GPU. The picture
// hides its own copies of those parts (.ef-baked) only once the canvas shows them; everything that moves stays live
// on top. The snapshot is taken again when the still parts change (sky, sun, colours) and cross-faded in.
const SHIMMER_VERTEX = "attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}";
const SHIMMER_FRAGMENT = `precision highp float;
varying vec2 v;
uniform sampler2D u_a,u_b;
uniform float u_mix,u_t,u_scale;
uniform vec2 u_cableStart;
const vec2 SIZE=vec2(1170.,1408.);
vec2 hash(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453)*2.-1.;}
float noise(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
  return mix(mix(dot(hash(i),f),dot(hash(i+vec2(1.,0.)),f-vec2(1.,0.)),u.x),
             mix(dot(hash(i+vec2(0.,1.)),f-vec2(0.,1.)),dot(hash(i+vec2(1.,1.)),f-vec2(1.,1.)),u.x),u.y);}
float fbm(vec2 p){return noise(p)+.5*noise(p*2.+vec2(17.3,5.9));}
void main(){
  vec2 p=v*SIZE;
  float fade=1.-clamp((p.y-560.)/200.,0.,1.);  // only the sky and roofs shimmer: from the eaves down it fades out
  // The live cable meets the lower frame here. Keep the contact steady as the surrounding roof shimmers.
  fade*=smoothstep(20.,42.,distance(p,u_cableStart));
  vec2 d=vec2(0.);
  if(fade>0.){
    vec2 q=vec2(p.x*.011,(p.y+u_t*75.)*.042);  // stretched sideways, rising 75 units a second
    d=u_scale*.5*fade*vec2(fbm(q),fbm(q+vec2(31.7,11.1)));
  }
  vec2 uv=clamp((p+d)/SIZE,0.,1.);
  gl_FragColor=mix(texture2D(u_a,uv),texture2D(u_b,uv),u_mix);
}`;
const SHIMMER_FADE = 600;  // ms to cross-fade a new snapshot in
// A snapshot of the picture costs time (a hitch in every animation) and memory (a whole copy of the picture, which
// the browser keeps until it next collects garbage: issue #3). None is taken on a timer: only when what it shows
// has changed.
const TRANSIENT = new Set(["ef-paused", "ef-baked", "ef-still", "ef-restart", "ef-garage-moving", "ef-relabel", "ef-swap", "ef-gl-snow", "ef-gl-clouds", "ef-gl-rain"]);
const lookKey = (svg) => [...svg.classList].filter((c) => !TRANSIENT.has(c)).join(" ")
  + "|" + svg.getAttribute("data-weather") + "|" + svg.getAttribute("data-time");
// Classes that change only what is drawn live over the shimmer canvas (the garage and its shutter, the lights, the
// lanes, the labels, the Christmas lights) or how the pulses are drawn.
const LIVE_OVER_SHIMMER = new Set(["ef-garage-open", "ef-lights-off", "ef-ev-on", "ef-shared", "ef-gl", "ef-no-gl",
  "ef-xmas-off", "ef-xmas-lit"]);
// Still parts that are drawn live even so (see .ef-baked in the svg), and so are left out of the snapshot.
const LIVE_PARTS = "#ef-garage, #ef-shutter, .ef-open-jamb, .ef-window-wall-bounce";

class HeatShimmer {
  constructor(svg, view) {
    this.svg = svg;
    this.view = view;
    this.scale = 3;
    this.markup = null;
    this.busy = false;
    this.dirty = false;
    this.shown = false;
    this.raf = 0;
    this.fadeStart = -1;
    const canvas = this.canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:absolute;pointer-events:none;visibility:hidden";  // laid out even while hidden
    const gl = this.gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false });
    if (!gl || !this.build()) { this.failed = true; return; }
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.destroy(); });
    this.frame = (now) => {
      this.raf = 0;
      this.draw(now);
      if (this.running()) this.raf = requestAnimationFrame(this.frame);
    };
    this.resizer = typeof ResizeObserver === "function" ? new ResizeObserver(() => this.place()) : null;
  }

  build() {
    const gl = this.gl;
    const shader = (type, source) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = shader(gl.VERTEX_SHADER, SHIMMER_VERTEX), fs = shader(gl.FRAGMENT_SHADER, SHIMMER_FRAGMENT);
    if (!vs || !fs) return false;
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    this.u = Object.fromEntries(["u_a", "u_b", "u_mix", "u_t", "u_scale"].map((n) => [n, gl.getUniformLocation(program, n)]));
    const cableStart = this.svg.getElementById("ef-route-solar-eave").getPointAtLength(0);
    gl.uniform2f(gl.getUniformLocation(program, "u_cableStart"), cableStart.x, cableStart.y);
    gl.uniform1i(this.u.u_a, 0);
    gl.uniform1i(this.u.u_b, 1);
    this.textures = [0, 1].map(() => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
      for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
      return t;
    });
    return true;
  }

  // Shown above HOT; scale is how far the air bends the picture, in its own units.
  show(scale) {
    if (this.failed) return;
    this.scale = scale;
    if (!this.canvas.isConnected) {
      const host = this.svg.parentNode;
      positioned(host);
      positioned(this.svg);  // stays above the canvas
      host.insertBefore(this.canvas, this.svg);
      this.resizer?.observe(this.svg);
    }
    this.place();
    this.refresh();
  }

  hide() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.shown = false;
    this.markup = null;
    this.look = null;
    this.fadeStart = -1;
    this.svg.classList.remove("ef-baked");
    this.canvas.style.visibility = "hidden";
  }

  destroy() {
    if (this.dead) return;  // once: a lost context fires again on a renderer already gone
    this.dead = true;
    this.hide();
    this.failed = true;
    this.resizer?.disconnect();
    this.gl?.getExtension("WEBGL_lose_context")?.loseContext();
    this.canvas.remove();
  }

  running() {
    return this.shown && this.view.pulsesRun();
  }

  // Lines the canvas up with the picture's drawing area inside the svg box.
  place() {
    if (this.failed || !this.canvas.isConnected) return;
    const size = fitCanvas(this.canvas, this.svg, this.view.densityCap);
    if (!size) return;
    const { w, h } = size;
    if (w !== this.canvas.width || h !== this.canvas.height) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.gl.viewport(0, 0, w, h);
      if (this.shown) { this.markup = null; this.refresh(); }
    }
  }

  // The still parts alone, as they look now, at the canvas's size.
  stillMarkup() {
    const clone = this.svg.cloneNode(true);
    clone.classList.remove("ef-baked", "ef-paused", "ef-still");
    clone.style.removeProperty("position");
    const scene = clone.querySelector("#ef-scene");
    for (const el of [...scene.children]) if (!el.classList.contains("ef-bake")) el.remove();
    for (const el of [...clone.children]) if (el.localName !== "defs" && el !== scene) el.remove();
    for (const el of scene.querySelectorAll(LIVE_PARTS)) el.remove();
    clone.setAttribute("width", this.canvas.width);
    clone.setAttribute("height", this.canvas.height);
    return new XMLSerializer().serializeToString(clone);
  }

  // A new snapshot, once things settle, if the still parts look any different. The shimmer is decoration and can
  // wait: when the look changes (weather, day or night, theme) it stops, the picture draws its own still parts at
  // once, and it starts again when the new snapshot is in. The sky creeping on cross-fades instead, as does a
  // snapshot asked for again (new colours, a new size).
  refresh() {
    if (this.failed || !this.canvas.width || !this.svg.classList.contains("ef-hot")) return;
    const look = this.view.shimmerLook();
    if (this.markup && this.look === look && this.sky === this.view.skyKey) return;
    if (this.shown && this.look != null && this.look !== look) this.hide();
    this.dirty = true;
    if (this.busy || (this.shown && !this.running())) return;
    this.busy = true;
    setTimeout(async () => {
      try {
        while (this.dirty && !this.failed && this.svg.classList.contains("ef-hot")) {
          this.dirty = false;
          const look = this.view.shimmerLook(), sky = this.view.skyKey;
          const markup = this.stillMarkup();
          if (markup === this.markup) { this.look = look; this.sky = sky; continue; }
          const url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml" }));
          const image = new Image();
          try {
            image.src = url;
            await image.decode();
            // drawn into a bitmap away from the frame being shown, where the browser can; the upload is then quick
            let source = image;
            if (typeof createImageBitmap === "function") source = await createImageBitmap(image).catch(() => image);
            if (this.failed || !this.svg.classList.contains("ef-hot")) break;
            this.upload(source);
            source.close?.();
            this.markup = markup;
            this.look = look;
            this.sky = sky;
          } finally {
            URL.revokeObjectURL(url);
            releaseImage(image);
          }
        }
      } catch {
        this.destroy();  // no shimmer where the browser cannot rasterize the picture; it keeps its own still parts
      } finally {
        this.busy = false;
      }
    }, 250);
  }

  // Snapshot again on the next update, e.g. after new colours.
  // The snapshot in use stays: one that comes out the same (a name changed, say) is not drawn and uploaded again.
  invalidate() { this.look = null; }

  upload(image) {
    const gl = this.gl;
    if (!this.shown) {
      gl.bindTexture(gl.TEXTURE_2D, this.textures[0]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      this.shown = true;
      this.canvas.style.visibility = "inherit";  // hidden with its host
      this.draw(performance.now());
      this.svg.classList.add("ef-baked");
    } else {
      if (this.fadeStart >= 0) this.draw(this.fadeStart + SHIMMER_FADE);  // finish the previous cross-fade first
      gl.bindTexture(gl.TEXTURE_2D, this.textures[1]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      this.fadeStart = performance.now();
    }
    this.sync();
  }

  // The air moves only while the picture is on screen.
  sync() {
    if (!this.shown) return;
    if (this.running()) {
      if (!this.raf) this.raf = requestAnimationFrame(this.frame);
      if (this.dirty) this.refresh();
    } else {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      if (this.fadeStart >= 0) this.draw(this.fadeStart + SHIMMER_FADE);
    }
  }

  draw(now) {
    const gl = this.gl, u = this.u;
    let blend = 0;
    if (this.fadeStart >= 0) {
      blend = Math.min(1, (now - this.fadeStart) / SHIMMER_FADE);
      if (blend >= 1) { this.textures.reverse(); this.fadeStart = -1; blend = 0; }
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.textures[0]);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.textures[1]);
    gl.uniform1f(u.u_mix, blend);
    gl.uniform1f(u.u_t, (now / 1000) % 600);
    gl.uniform1f(u.u_scale, this.scale);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}

// Lines a canvas up with the picture's drawing area inside the svg box; returns its size in device pixels, at
// most cap pixels per CSS pixel.
// An element that what is laid over it is placed against. Home Assistant makes a card (and the first readings go in)
// before it is on the page, when nothing has a computed position yet: anything but a known one counts as static.
// Otherwise the canvases are placed against some element outside the card and stay behind when the card moves.
// The labels' svg as a plain layer over the picture: SVG's own defaults, whatever the page's rules for svg say.
const LABEL_LAYER = "position:absolute;left:0;top:0;width:100%;height:100%;display:block;overflow:visible;pointer-events:none;"
  + "fill:#000;stroke:none;stroke-width:1;stroke-linecap:butt;stroke-linejoin:miter;letter-spacing:normal";

// The leaders over the 3D scene: each from its label's end of the picture's own leader (picture units) to its part
// of the model (one of the scene's ANCHORS). A leader stays upright: as the pointer's orbit swings the house, its
// label slides across with its part (`label`, the label's parts), so the labels drift with the house over the sky
// behind it. A label the svg slides aside (by `by` units, when `slid` says so) takes its leader along: the leader is
// then written as far the other way, so it meets its part there (the `aside` anchor).
const LEADS_3D = {
  "ef-solar-lead": { from: [540, 244], to: "solar", label: ["ef-solar-label"], aside: "solarSlid", by: -99,
    slid: (c) => !c.contains("ef-ev-on") },
  "ef-home-lead": { from: [844.5, 369], to: "home", label: ["ef-home-label", "ef-extras"] },
  "ef-b1-lead": { from: [388, 1132], to: "battery1", label: ["ef-b1-label"] },
  "ef-b2-lead": { from: [495, 1132], to: "battery2", label: ["ef-b2-label"] },
  "ef-grid-lead": { from: [895, 1132], to: "grid", label: ["ef-grid-label"], aside: "gridSlid", by: -135,
    slid: (c) => c.contains("ef-no-b1") },
  "ef-ev-lead": { from: [102, 369], to: "ev", label: ["ef-ev-label"] },
};

// Where a leader meets its part over the 3D scene (picture units, before the svg's slide aside) and how far its
// label slides across with it (`shift`): anchors are the scene's (shares of the frame), classes the picture's root's.
function leadPlace(lead, anchors, classes) {
  const aside = !!lead.slid?.(classes), [u, v] = anchors[aside ? lead.aside : lead.to];
  const x = Math.round((1170 * u - (aside ? lead.by : 0)) * 10) / 10, y = Math.round(1408 * v * 10) / 10;
  return { x, y, shift: Math.round((x - lead.from[0]) * 10) / 10 };
}

// Each row of a label (a text, or the home's list of loads) has its own nudge, by its label's leader and its place.
const rowIds = new WeakMap();
let rowCount = 0;
function rowKey(id, row) {
  if (!rowIds.has(row)) rowIds.set(row, ++rowCount);
  return `${id}:${rowIds.get(row)}`;
}

// A label slides across with its part over the 3D scene. The home's list of loads is HTML in a foreignObject, which
// Safari will not draw moved by a style, so that one moves by its own x.
function slideLabel(label, shift, up) {
  if (label.tagName.toLowerCase() === "foreignobject") {
    label.dataset.x ??= label.getAttribute("x");
    const x = String(Math.round((Number(label.dataset.x) + (up ? shift : 0)) * 10) / 10);
    if (label.getAttribute("x") !== x) label.setAttribute("x", x);
    return;
  }
  const across = up && shift ? `${shift}px 0` : "";
  if (label.style.translate !== across) label.style.translate = across;
}

// The rects of a foreignObject's elements, cut to what it shows.
function clipped(box, elements) {
  const b = box.getBoundingClientRect();
  // a range over the words: the spans themselves stretch across the row
  const words = (e) => { const range = document.createRange(); range.selectNodeContents(e); return range.getBoundingClientRect(); };
  return elements.map(words).map((r) => {
    const top = Math.max(r.top, b.top), bottom = Math.min(r.bottom, b.bottom);
    return { left: r.left, right: r.right, top, bottom, width: r.width, height: Math.max(0, bottom - top) };
  });
}

// A leader's path over the 3D scene: straight down (or up) from its label, slid across, to its part.
function leadPath(lead, anchors, classes) {
  const { x, y } = leadPlace(lead, anchors, classes);
  return `M${x} ${lead.from[1]}L${x} ${y}`;
}

function positioned(el) {
  if (!/^(relative|absolute|fixed|sticky)$/.test(getComputedStyle(el).position)) el.style.position = "relative";
}

// part: the share of the picture's height from the top that the canvas covers.
function fitCanvas(canvas, svg, cap = Infinity, maxWidth = 2048, part = 1) {
  const parent = canvas.offsetParent;
  if (!parent) return null;
  const box = svg.getBoundingClientRect(), host = parent.getBoundingClientRect();
  if (!box.width || !box.height) return null;
  let width = box.width, height = box.height;
  let left = box.left - host.left - parent.clientLeft, top = box.top - host.top - parent.clientTop;
  if (width / height > 1170 / 1408) { left += (width - height * 1170 / 1408) / 2; width = height * 1170 / 1408; }
  else { top += (height - width * 1408 / 1170) / 2; height = width * 1408 / 1170; }
  height *= part;
  // In percentages of the host, so the canvas keeps to the picture through a resize before this runs again: turning
  // an iPhone holds back the resize callbacks for the length of the turn, and pixels left the pulses behind.
  const pw = parent.clientWidth || host.width, ph = parent.clientHeight || host.height;
  const pct = (v, of) => `${(v / of * 100).toFixed(4)}%`;
  Object.assign(canvas.style, { left: pct(left, pw), top: pct(top, ph), width: pct(width, pw), height: pct(height, ph) });
  const density = Math.min(devicePixelRatio || 1, cap, maxWidth / width);
  return { w: Math.round(width * density), h: Math.round(height * density) };
}

// A snapshot's <img> lets go of its decoded picture now. Each holds a whole SVG document of its own, and waiting for
// the garbage collector let them pile up, which Safari answers by reloading the page (issue #3).
function releaseImage(image) {
  if (typeof HTMLImageElement === "function" && image instanceof HTMLImageElement) image.removeAttribute("src");
}

const MASK_WAIT = 700;  // ms after a change before the masks are drawn again (lanes slide for .55 s)
const CONFIG_SETTLE = 400;  // ms without a config change before the picture is sampled again
class PulseRenderer {
  constructor(view) {
    this.view = view;
    this.svg = view.svg;
    this.ready = false;
    this.raf = 0;
    const canvas = this.canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:absolute;pointer-events:none;visibility:hidden";
    this.width = this.height = 0;
    // Drawn by a worker on its own clock wherever it can, at every detail: on the page's thread each reading (the
    // restyle and repaint of the picture behind it) held the pulses up, and they stuttered with every poll.
    if (!view.workerFailed && canvas.transferControlToOffscreen && typeof Worker === "function" && typeof createImageBitmap === "function") {
      let url;
      try {
        url = URL.createObjectURL(new Blob([view.pulseWorkerSource], { type: "text/javascript" }));
        this.worker = new Worker(url);
        this.worker.onerror = (event) => { event.preventDefault(); this.workerFallback(); };
        this.worker.onmessage = ({ data }) => { if (data === "lost") this.workerFallback(); };
        const surface = canvas.transferControlToOffscreen();
        this.worker.postMessage({ type: "init", surface, profile: view.pulseProfile }, [surface]);
      } catch {
        this.worker?.terminate();
        this.worker = null;
        view.workerFailed = true;
      } finally { if (url) URL.revokeObjectURL(url); }
    }
    if (!this.worker) {
      try { this.painter = new PulsePainter(canvas, view.pulseProfile); }
      catch { this.failed = true; return; }
      canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.destroy(); });
    }
    this.frame = (now) => {
      this.raf = 0;
      const start = performance.now();
      this.draw(now);
      if (!this.worker && this.view.pulsesRun() && this.moving()) this.next(start);
    };
    this.routeCache = new Map();
    this.ghosts = [];  // flows on their way out, fading (see crossFade)
    this.pieces = this.findPieces();
    this.pieces.forEach((piece, id) => { piece.id = id; });
    this.levels.forEach((level, id) => { level.id = id; });
    this.resizer = typeof ResizeObserver === "function" ? new ResizeObserver(() => this.place()) : null;
  }

  workerFallback() {
    if (this.dead) return;
    const view = this.view;
    view.workerFailed = true;
    this.destroy();
    view.pulses = null;
    if (!view.suspended && view.svg.isConnected) view.updatePulses();
  }

  // Every group of stacked dashes is one piece: same route, frame, colour and width.
  findPieces() {
    const pieces = [], levels = new Map();
    for (const flow of this.svg.querySelectorAll(".ef-flow")) {
      const groups = new Map();
      for (const dash of flow.querySelectorAll(".ef-pulse")) {
        if (!groups.has(dash.parentNode)) groups.set(dash.parentNode, []);
        groups.get(dash.parentNode).push(dash);
      }
      // Pulses at one depth in the picture share a mask: everything drawn after the first of them.
      const level = flow.closest("#ef-lines, .ef-grid-pipe, #ef-solar-drop, #ef-ev-drop, #ef-l-b1, #ef-l-b2") || flow;
      if (!levels.has(level)) levels.set(level, { first: flow, texture: null });
      for (const [group, dashes] of groups) {
        const clipHost = group.closest("[clip-path]");
        pieces.push({ group, dashes, flow, line: flow.closest(".ef-line"), level: levels.get(level),
          route: this.svg.getElementById(dashes[0].getAttribute("href").slice(1)),
          clipHost: clipHost && this.svg.contains(clipHost) ? clipHost : null });
      }
    }
    this.levels = [...levels.values()];
    return pieces;
  }

  // Sampled points along a route, cached so pieces sharing a route reuse the same SVG path measurements.
  routePoints(route) {
    let cached = this.routeCache.get(route);
    if (cached) return cached;
    const total = route.getTotalLength(), steps = Math.max(2, Math.ceil(total / 3));
    const points = [];
    for (let i = 0; i <= steps; i++) {
      const s = total * i / steps, p = route.getPointAtLength(s);
      points.push({ x: p.x, y: p.y, s });
    }
    cached = { total, points };
    this.routeCache.set(route, cached);
    return cached;
  }

  // Fixed per piece: the route as a strip, the dashes' lengths and opacities, the clip. Measured lazily when shown.
  measure(piece) {
    // Read strokeWidth from piece.group (never display:none), not piece.dashes[0]: Safari 15 returns "" -> 1px on display:none <use>.
    piece.width = parseFloat(getComputedStyle(piece.group).strokeWidth) || 1;
    const { total, points } = this.routePoints(piece.route);
    // Across the stroke: its two edges, or more columns where the head turns into a face that is cut on a slant
    // (data-head-skew="offset:lead ...", offsets across the stroke on the route's left-hand normal, leads in route
    // units, reached over the last data-head-ramp units). The grid riser's head leans that way through its bend,
    // so it meets the slanted head of the top face beyond the seam without a gap.
    const half = piece.width / 2, data = [], host = piece.group.closest("[data-head-skew]");
    let columns = [{ p: -half, lead: 0 }, { p: half, lead: 0 }], ramp = 0;
    if (host) {
      columns = host.dataset.headSkew.trim().split(/\s+/).map((t) => { const [p, lead] = t.split(":").map(Number); return { p, lead }; })
        .sort((a, b) => a.p - b.p);
      ramp = Number(host.dataset.headRamp) || 0;
    }
    // per vertex: x, y, the left-hand normal (the outer columns are pushed out along it in the shader), the distance
    // to each long edge, s, and which edge it is on
    const left = columns[0].p, right = columns[columns.length - 1].p;
    const rows = points.map((p, i) => {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
      const dx = b.x - a.x, dy = b.y - a.y, n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n;
      const turn = ramp ? smoothstep(total - ramp, total, p.s) : 0;
      return columns.map((c, j) => [p.x + nx * c.p, p.y + ny * c.p, nx, ny, c.p - left, right - c.p, p.s - c.lead * turn,
        j === 0 ? -1 : j === columns.length - 1 ? 1 : 0]);
    });
    for (let i = 0; i + 1 < rows.length; i++) {
      for (let j = 0; j + 1 < columns.length; j++) {
        const [a, b, c, d] = [rows[i][j], rows[i][j + 1], rows[i + 1][j], rows[i + 1][j + 1]];
        data.push(...a, ...b, ...c, ...b, ...d, ...c);
      }
    }
    const vertices = new Float32Array(data);
    if (this.worker) this.worker.postMessage({ type: "geometry", id: piece.id, vertices }, [vertices.buffer]);
    else this.painter.geometry(piece.id, vertices);
    piece.measured = true;
    piece.clip = null;
    const shape = piece.clipHost && this.svg.getElementById(piece.clipHost.getAttribute("clip-path").match(/#([^)"']+)/)?.[1])?.firstElementChild;
    if (shape) {
      let corners;
      if (shape.localName === "rect") {
        const [x, y, w, h] = ["x", "y", "width", "height"].map((k) => parseFloat(shape.getAttribute(k)) || 0);
        corners = [x, y, x + w, y, x + w, y + h, x, y + h];
      } else {
        corners = (shape.getAttribute("d").match(/-?\d*\.?\d+(?:e-?\d+)?/g) || []).slice(0, 8).map(Number);
      }
      // the clip's own frame, in the picture's units
      const m = this.toPicture(piece.clipHost) || new DOMMatrix();
      const out = [];
      for (let i = 0; i < 8; i += 2) out.push(m.a * corners[i] + m.c * corners[i + 1] + m.e, m.b * corners[i] + m.d * corners[i + 1] + m.f);
      // the shader wants the corners clockwise on screen (inside on the positive side of every edge)
      let area = 0;
      for (let i = 0; i < 8; i += 2) area += out[i] * out[(i + 3) % 8] - out[(i + 2) % 8] * out[i + 1];
      if (area < 0) for (let i = 0; i < 4; i += 2) { const j = 6 - i; [out[i], out[j], out[i + 1], out[j + 1]] = [out[j], out[i], out[j + 1], out[i + 1]]; }
      piece.clip = new Float32Array(out);
    }
  }

  // An element's own units to the picture's (viewBox) units.
  toPicture(el) {
    const root = this.svg.getScreenCTM(), own = el.getScreenCTM();
    if (!root || !own) return null;
    return DOMMatrix.fromMatrix(root).inverse().multiply(DOMMatrix.fromMatrix(own));
  }

  // After each reading: which pieces run, which way, in what colour, on which beat.
  update() {
    if (this.failed || !this.svg.isConnected) return;  // off the page nothing has a computed style to read
    this.lineStates = null;  // lanes may start to slide: draw() reads them again
    const view = this.view, cd = view.cycleDistance, svg = this.svg;
    // Computed styles are read only for pieces whose flow, colours or lane changed: after the readings went in,
    // the first such read makes the browser restyle the whole picture, which on a tablet took ~350 ms every poll
    // and stalled the animation.
    const shared = [cd, [...svg.classList].filter((c) => !TRANSIENT.has(c)).join(" "),
      view.colorKeys.map((k) => svg.style.getPropertyValue(k)).join()].join("|");
    let changed = !this.canvas.isConnected;
    const faded = [];  // [piece, its state before]
    for (const piece of this.pieces) {
      const flow = piece.flow, way = flow.dataset.flow;
      const key = [shared, way, flow.getAttribute("style"), piece.line?.getAttribute("class"), piece.line?.getAttribute("style")].join("|");
      if (key === piece.key) continue;
      piece.key = key;
      changed = true;
      const before = piece.shown ? { lead: piece.lead, direction: piece.direction, period: piece.period, fixed: piece.fixed,
        color: piece.color, origin: piece.origin } : null;
      faded.push([piece, before]);
      let shown = way !== "off" && !!cd;
      for (let el = piece.group; shown && el && el !== this.svg; el = el.parentNode) if (getComputedStyle(el).display === "none") shown = false;
      piece.shown = shown;
      if (!shown) continue;
      if (!piece.measured) this.measure(piece);
      const turns = Number(flow.style.getPropertyValue("--ef-turns")) || 1;
      piece.lead = way === "in" ? 0 : 1;
      piece.direction = way === "in" ? 1 : -1;
      piece.period = cd * turns;
      piece.origin = view.beatStart;
      // Read --ef-junction and stroke from piece.group (never display:none), not piece.dashes[0] (hidden by .ef-gl).
      const gs = getComputedStyle(piece.group);
      piece.fixed = -(parseFloat(gs.getPropertyValue("--ef-junction")) || 0)
        + (Number(flow.style.getPropertyValue("--ef-turn")) || 0) * cd;
      piece.color = this.rgb(gs.stroke);
      piece.matrix = this.toPicture(piece.group);
      if (!piece.matrix) piece.shown = false;
      // taken where the lane is now, which may be the start of its slide: drawn frames take it again (below)
      piece.moving = true;
    }
    for (const [piece, before] of faded) this.crossFade(piece, before);
    if (!this.canvas.isConnected) {
      const host = this.svg.parentNode;
      positioned(host);
      positioned(this.svg);
      this.svg.after(this.canvas);  // over the picture
      this.resizer?.observe(this.svg);
    }
    this.hasShown = this.pieces.some((p) => p.shown);
    this.svg.classList.remove("ef-no-gl");
    this.svg.classList.add("ef-gl");
    if (changed) this.place();
    this.scheduleMasks();
    this.sync();
  }

  // A piece whose pulses changed (turned round, stopped, started, changed colour or spacing) cross-fades: its old
  // pulses run on as they were, fading out, while the new ones fade in, all at the one speed. Readings around zero
  // flip a flow every poll or two; cut over in one frame, that read as a new clip starting. Nothing fades before the
  // layer is first shown or while the pulses stand still.
  crossFade(piece, before) {
    if (!this.ready || !this.view.pulsesRun()) { piece.fadeIn = 0; return; }
    const after = piece.shown;
    if (before && after && before.lead === piece.lead && before.direction === piece.direction && before.period === piece.period
      && before.fixed === piece.fixed && before.color.join() === piece.color.join()) return;
    if (!before && !after) return;
    const now = performance.timeOrigin + performance.now();
    // what was still fading in leaves from where it had got to
    if (before) this.ghosts.push({ piece, ...before, start: now, from: piece.fadeIn ? fadeLevel([piece.fadeIn, PULSE_FADE, 0], now) : 1 });
    piece.fadeIn = after ? now : 0;
    // and once all is faded, the layer stops drawing frames if nothing else moves
    clearTimeout(this.fadeTimer);
    this.fadeTimer = setTimeout(() => { this.fadeTimer = 0; this.sync(); }, PULSE_FADE + 50);
  }

  // Whether anything on the layer moves: a running flow or one fading out.
  moving() { return this.hasShown || this.ghosts.length > 0; }

  rgb(color) {
    this.ink ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const g = this.ink;
    g.clearRect(0, 0, 1, 1);
    g.fillStyle = "#000";
    g.fillStyle = color;
    g.fillRect(0, 0, 1, 1);
    const [r, gr, b] = g.getImageData(0, 0, 1, 1).data;
    return [r / 255, gr / 255, b / 255];
  }

  place() {
    if (this.failed || !this.canvas.isConnected) return;
    const maxWidth = LEVELS[this.view.level]?.maxWidth ?? 2048;
    const size = fitCanvas(this.canvas, this.svg, this.view.densityCap, maxWidth);
    if (!size || !size.w || !size.h || (size.w === this.width && size.h === this.height)) return;
    this.width = size.w;
    this.height = size.h;
    if (this.worker) this.worker.postMessage({ type: "resize", ...size });
    else this.painter.resize(size.w, size.h);
    this.maskKey = null;
    this.scheduleMasks();
    if (this.ready) this.draw(performance.now());
  }

  // The masks: for each depth, the alpha of everything the svg draws over its pulses (except other pulses, rain,
  // snow and the labels, which never cover a pipe), over the area the pulses can reach. Drawn again only when an
  // occluder changes (theme, parts, shutter, the car, fog or canvas size); never on a timer.
  scheduleMasks() {
    const svg = this.svg;
    const fog = svg.getAttribute("data-weather") === "fog";
    const occluders = ["ef-light", "ef-no-solar", "ef-no-b1", "ef-no-b2", "ef-garage-open", "ef-offgrid"]
      .filter((c) => svg.classList.contains(c)).join(" ");
    const key = `${occluders}|${this.view.cfg?.car}|${fog}|${this.width}`;
    if (key === this.maskKey) return;
    this.maskKey = key;
    // One redraw waits or runs at a time and draws the picture as it is when it runs: readings coming in meanwhile
    // (Home Assistant sends one for every state change in the house) do not put it off; one during a run asks for
    // one more after it.
    if (this.maskBusy) { this.maskAgain = true; return; }
    if (this.maskTimer) return;
    this.maskTimer = setTimeout(async () => {
      this.maskTimer = 0;
      this.maskBusy = true;
      try { await this.drawMasks(); } catch { this.destroy(); return; } finally { this.maskBusy = false; }
      if (this.maskAgain) { this.maskAgain = false; this.maskKey = null; this.scheduleMasks(); }
    }, this.ready ? MASK_WAIT : 0);
  }

  async drawMasks() {
    if (this.failed || !this.width) return;
    const run = this.maskRun = (this.maskRun || 0) + 1;  // a later run supersedes this one
    const low = this.svg.classList.contains("ef-low");
    const box = PULSE_BOX, scale = Math.min(this.width, low ? 512 : 2048) / 1170;
    const width = Math.max(1, Math.round(box[2] * scale)), height = Math.max(1, Math.round(box[3] * scale));
    // One copy of the picture serves every depth (a copy each was a lot of memory on a small device). The depths
    // come in the picture's own order, so each drops all that the one before dropped and more: the copy is stripped
    // further for each. What goes is settled from the elements' places in the whole copy, taken before any is gone.
    const clone = this.svg.cloneNode(true);
    clone.classList.remove("ef-baked", "ef-gl", "ef-no-gl", "ef-paused", "ef-still");
    clone.classList.add("ef-masking");  // parts drawn only to fade the pulses (the grid pipe's end in light mode)
    clone.style.removeProperty("position");
    clone.setAttribute("viewBox", box.join(" "));
    clone.setAttribute("width", width);
    clone.setAttribute("height", height);
    const live = [...this.svg.querySelectorAll("*")], all = [...clone.querySelectorAll("*")];
    const defs = clone.querySelector("defs");
    const used = new Set([...clone.querySelectorAll("use")].map((u) => u.getAttribute("href")?.slice(1)));
    const kept = all.map((el) => !!el.closest("defs, clipPath, mask, linearGradient, radialGradient, filter, pattern, style"));
    const fog = this.svg.getAttribute("data-weather") === "fog";
    // what never covers a pipe: pipe bodies, pulses, weather particles, labels, reflections, frost, seasonal lights,
    // procedural grain overlays, and soft blurred shadows
    const neverSel = ".ef-flow, .ef-pulse, .ef-lane, .ef-line .ef-pipe-shade, #ef-grid-switch, #ef-rain, #ef-snow, #ef-labels, .ef-lead, #ef-flash, "
      + ".ef-frost, .ef-xmas, .ef-reflection, .ef-garage-spill, .ef-pane-spill, #ef-window-spill, #ef-b1-spill, #ef-b2-spill, .ef-tap, "
      + '[fill="url(#ef-stucco-relief)"], [fill="url(#ef-render-grain)"], [fill="url(#ef-polished-grain)"], '
      + '[filter="url(#ef-wall-shadow)"], [filter="url(#ef-eave-penumbra)"], [filter="url(#ef-ao-blur)"], [filter="url(#ef-rim-shadow)"], '
      + '[filter="url(#ef-contact-shadow)"], .ef-car-shadow, '
      + '[filter="url(#ef-pane-inner-shade)"]' + (fog ? "" : ", #ef-fog");
    const never = all.map((el) => el.matches(neverSel));
    const pulse = all.map((el) => el.matches(".ef-flow, .ef-pulse"));
    const firsts = this.levels.map((level) => {
      const at = live.indexOf(level.first), holders = new Set();
      for (let el = all[at]; el; el = el.parentNode) holders.add(el);
      return { at, holders };
    });
    // Masks only need crisp alpha silhouettes: stripping filters, noise patterns and unused pulse templates makes
    // mask rasterization an order of magnitude faster without changing what covers the pipes.
    for (const el of clone.querySelectorAll("filter, #ef-house-pulse, #ef-stucco-relief, #ef-render-grain, #ef-polished-grain")) el.remove();
    for (const el of clone.querySelectorAll("[filter]")) el.removeAttribute("filter");
    const noFx = document.createElementNS("http://www.w3.org/2000/svg", "style");
    noFx.textContent = "*{filter:none!important;animation:none!important}";
    defs.append(noFx);
    const gone = new Set(), jobs = [];
    const ser = new XMLSerializer();
    for (const [n, level] of this.levels.entries()) {
      const { at, holders } = firsts[n];
      all.forEach((el, i) => {
        if (kept[i] || gone.has(el)) return;
        // before the pulses (and not holding any of them), or pulses themselves, or what never covers a pipe
        if (!((i < at && !holders.has(el)) || i === at || never[i])) return;
        gone.add(el);
        // something a later <use> draws stays, out of sight in <defs>
        if (el.id && used.has(el.id) && !pulse[i]) defs.append(el); else el.remove();
      });
      if (!clone.querySelector("#ef-scene :is(path,rect,circle,ellipse,polygon,polyline,line,use)")) {
        this.uploadMask(level.id, null);
        continue;
      }
      jobs.push({ level, markup: ser.serializeToString(clone) });
    }
    // Decode and upload depth masks two at a time: faster than sequential without spiking peak RAM on small iPhones.
    for (let i = 0; i < jobs.length; i += 2) {
      const batch = await Promise.all(jobs.slice(i, i + 2).map(async ({ level, markup }) => {
        const url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml" }));
        const image = new Image();
        let source = image;
        try {
          image.src = url;
          await image.decode();
          if (typeof createImageBitmap === "function") source = await createImageBitmap(image).catch(() => image);
          return { level, source };
        } finally {
          URL.revokeObjectURL(url);
          if (source !== image) releaseImage(image);  // the bitmap has its pixels; else it is uploaded as it is
        }
      }));
      if (this.failed || run !== this.maskRun) {
        for (const { source } of batch) { source.close?.(); releaseImage(source); }
        return;
      }
      for (const { level, source } of batch) {
        if (this.worker && !(source instanceof ImageBitmap)) { this.workerFallback(); return; }
        this.uploadMask(level.id, source);
      }
    }
    if (!this.ready) {
      this.ready = true;
      this.canvas.style.visibility = "inherit";
      this.svg.classList.add("ef-gl");
    }
    this.draw(performance.now());
    this.sync();
  }

  uploadMask(id, image) {
    if (this.worker) this.worker.postMessage({ type: "mask", id, image }, image ? [image] : []);
    else {
      this.painter.mask(id, image);
      image?.close?.();
      releaseImage(image);
    }
  }

  // The next frame: at once on high, else after a pause (a timer, so the page is not woken every screen refresh).
  next(drawnAt) {
    if (this.raf || this.wait) return;
    const fps = LEVELS[this.view.level]?.fps ?? Infinity;
    if (!Number.isFinite(fps)) { this.raf = requestAnimationFrame(this.frame); return; }
    const spent = drawnAt ? Math.max(0, performance.now() - drawnAt) : 0;
    this.wait = setTimeout(() => { this.wait = 0; this.raf = requestAnimationFrame(this.frame); }, Math.max(0, 1000 / fps - spent - 10));
  }

  stopFrames() {
    cancelAnimationFrame(this.raf);
    clearTimeout(this.wait);
    this.raf = this.wait = 0;
  }

  sync() {
    if (!this.ready) return;
    if (this.worker) { this.draw(performance.now()); return; }
    if (this.view.pulsesRun() && this.moving()) this.next();
    else { this.stopFrames(); this.draw(performance.now()); }
  }

  destroy() {
    if (this.dead) return;  // once: a lost context fires again on a renderer already gone
    this.dead = true;
    this.stopFrames();
    clearTimeout(this.maskTimer);
    clearTimeout(this.fadeTimer);
    this.failed = true;
    this.worker?.terminate();
    this.painter?.gl?.getExtension("WEBGL_lose_context")?.loseContext();
    this.svg.classList.remove("ef-gl");  // the svg's own pulses again, started in step
    this.svg.classList.add("ef-no-gl");
    this.view.syncFallbackDashes();
    this.view.restartBeats();
    this.view.flushBeats();
    this.view.alignBeats();
    this.resizer?.disconnect();
    this.canvas.remove();
  }

  draw(now) {
    if (!this.ready || this.failed) return;
    const view = this.view, pieces = [], time = performance.timeOrigin + now;
    let sliding = false;
    // the flows fading out, by piece
    const ghosts = new Map();
    this.ghosts = this.ghosts.filter((g) => time - g.start < PULSE_FADE);
    for (const g of this.ghosts) {
      if (!ghosts.has(g.piece)) ghosts.set(g.piece, []);
      ghosts.get(g.piece).push(g);
    }
    // Each lane's [moving, opacity], read once after a reading and then only while it slides: a style read every
    // frame made the browser bring the picture's styles up to date every frame.
    const lines = this.lineStates ??= new Map();
    for (const piece of this.pieces) {
      if (!piece.shown && !ghosts.has(piece)) continue;
      let alpha = 1;
      if (piece.line) {
        // a lane that comes or goes fades and slides (CSS transitions): follow it while it moves, and once more
        // after a reading, as a slide that ran while no frames were drawn (tab in the background) is over by now
        if (!lines.has(piece.line) || lines.get(piece.line)[0]) {
          const ls = getComputedStyle(piece.line);
          lines.set(piece.line, [piece.line.getAnimations?.().length > 0, ls.visibility === "hidden" ? 0 : parseFloat(ls.opacity)]);
        }
        const [moving, opacity] = lines.get(piece.line);
        if (moving || piece.moving) piece.matrix = this.toPicture(piece.group) || piece.matrix;
        piece.moving = moving;
        sliding ||= moving;
        alpha = opacity;
        if (!alpha) continue;
      }
      const m = piece.matrix;
      if (!m) continue;
      const matrix = [m.a, m.b, 0, m.c, m.d, 0, m.e, m.f, 1];
      // the old pulses under the new, each on the beat it ran on
      for (const g of ghosts.get(piece) || []) {
        pieces.push({ id: piece.id, level: piece.level.id, matrix, alpha, color: g.color, lead: g.lead, direction: g.direction,
          period: g.period, fixed: g.fixed, clip: piece.clip, fade: [g.start, PULSE_FADE, 1, g.from],
          skew: (view.beatStart - g.origin) * PULSE_SPEED / 1000 });
      }
      if (!piece.shown) continue;
      pieces.push({ id: piece.id, level: piece.level.id, matrix, alpha, color: piece.color, lead: piece.lead,
        direction: piece.direction, period: piece.period, fixed: piece.fixed, clip: piece.clip,
        fade: piece.fadeIn && time - piece.fadeIn < PULSE_FADE ? [piece.fadeIn, PULSE_FADE, 0, 1] : null });
    }
    if (this.worker) {
      const run = view.pulsesRun() && this.moving();
      this.worker.postMessage({ type: "scene", pieces, origin: performance.timeOrigin + view.beatStart,
        fps: run ? LEVELS[view.level].fps : 0 });
      // Only a sliding SVG lane needs fresh DOM measurements between readings.
      if (sliding && run && !this.raf) this.raf = requestAnimationFrame(this.frame);
    } else this.painter.paint(pieces, (now - view.beatStart) * PULSE_SPEED / 1000, time);
  }
}

// Detail. With "auto" the view watches how evenly the picture moves while it is on screen. Where frames keep
// dropping, the GPU canvases first draw at a lower density (hard to see on a sharp screen); if that is not enough,
// the card asks which level of detail to use, trying each one out as it is picked. The lower density and the
// answer are remembered on the device. "high", "medium" and "low" fix the level for every device.
const EFFECTS = ["auto", "high", "medium", "low"];
const LEVELS = {
  // fps: how often the pulse layer draws. The pulses move slowly, and each frame costs a phone's GPU and battery.
  high: { cap: Infinity, maxWidth: 2048, shimmer: true, fps: Infinity, label: "High" },
  medium: { cap: 1.5, maxWidth: 1280, shimmer: false, fps: 30, label: "Medium" },
  low: { cap: 1, maxWidth: 640, shimmer: false, fps: 30, label: "Low" },
};
const OLD_EFFECTS = { full: "high", reduced: "low" };  // the names in 0.4.0
// The svg's own snow and rain, which stand still on Low (.ef-low in the svg's style).
const LOW_STILL = new Set(["ef-snow-a", "ef-snow-b", "ef-fall"]);
const effectsLevel = (value) => OLD_EFFECTS[value] ?? (EFFECTS.includes(value) ? value : "auto");
const EFFECTS_KEY = "energy-flow-card.effects";
const WATCH_TIME = 60000;  // ms of moving picture per verdict
const LOW_DENSITY = 1.5;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
// The readings that roll when they change (power, and the charge beside a battery's or the car's power)
const ROLLING = /^ef-(solar|home|grid|ev|b1|b2)(-soc)?$/;
const ROLL_MS = 400, ROLL_SHIFT = 0.8, ROLL_BLUR = 4;  // ms; share of the line's height; SVG units

// Where the system's Reduce Motion switch lives, for the hint shown while it keeps the pulses still.
function motionSettingsPath(userAgent = "", platform = "", touchPoints = 0) {
  if (/iPhone|iPad|iPod/.test(userAgent) || (platform === "MacIntel" && touchPoints > 1)) {
    return "Settings → Accessibility → Motion → Reduce Motion";  // iPadOS reports itself as a Mac
  }
  if (/Android/.test(userAgent)) return "Settings → Accessibility → Remove animations";
  if (/Mac/.test(platform) || /Macintosh/.test(userAgent)) return "System Settings → Accessibility → Display → Reduce motion";
  if (/Win/.test(platform) || /Windows/.test(userAgent)) return "Settings → Accessibility → Visual effects → Animation effects";
  return "";
}
function remembered() {
  try { return JSON.parse(localStorage.getItem(EFFECTS_KEY)) || {}; } catch { return {}; }
}
function remember(patch) {
  try { localStorage.setItem(EFFECTS_KEY, JSON.stringify({ ...remembered(), ...patch })); } catch { /* private mode */ }
  dispatchEvent(new Event(EFFECTS_KEY));  // every card on the page follows
}

// Per-device display preferences (quality, theme, weather, seasonal decorations). Stored in localStorage and mirrored
// in a long-lived first-party cookie so choices survive browser, PWA/WebView and device restarts.
const DEVICE_PREFS_KEY = "energy-flow-card.prefs";
const DEVICE_PREFS_COOKIE = "energy_flow_card_prefs";
const DEVICE_THEMES = ["auto", "light", "dark"];

function readPrefsCookie() {
  try {
    const cookie = typeof document === "object" ? document.cookie || "" : "";
    const prefix = `${DEVICE_PREFS_COOKIE}=`;
    for (const part of cookie.split(";")) {
      const s = part.trim();
      if (s.startsWith(prefix)) return decodeURIComponent(s.slice(prefix.length));
    }
  } catch { /* ignore */ }
  return null;
}

function writePrefsCookie(serialized) {
  try {
    if (typeof document !== "object") return;
    const secure = typeof location === "object" && location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${DEVICE_PREFS_COOKIE}=${encodeURIComponent(serialized)}; max-age=31536000; path=/; SameSite=Lax${secure}`;
  } catch { /* ignore */ }
}

function parseDevicePrefs(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  if (EFFECTS.includes(raw.effects)) out.effects = raw.effects;
  if (DEVICE_THEMES.includes(raw.theme)) out.theme = raw.theme;
  if (typeof raw.weather === "boolean") out.weather = raw.weather;
  if (typeof raw.festive === "boolean") out.festive = raw.festive;
  if (raw.scene === "2d" || raw.scene === "3d") out.scene = raw.scene;
  return out;
}

function readDevicePrefs() {
  let text = null;
  try { text = typeof localStorage === "object" ? localStorage.getItem(DEVICE_PREFS_KEY) : null; } catch { /* private mode */ }
  if (!text) {
    text = readPrefsCookie();
    if (text) {
      try { if (typeof localStorage === "object") localStorage.setItem(DEVICE_PREFS_KEY, text); } catch { /* private mode */ }
    }
  }
  try { return parseDevicePrefs(text ? JSON.parse(text) : null); } catch { return {}; }
}

function clearRememberedEffects() {
  try {
    if (typeof localStorage !== "object") return;
    const kept = JSON.parse(localStorage.getItem(EFFECTS_KEY)) || {};
    if (!("level" in kept) && !("choice" in kept) && !("density" in kept)) return;
    delete kept.level;
    delete kept.choice;
    delete kept.density;
    if (Object.keys(kept).length) localStorage.setItem(EFFECTS_KEY, JSON.stringify(kept));
    else localStorage.removeItem(EFFECTS_KEY);
    if (typeof dispatchEvent === "function" && typeof Event === "function") dispatchEvent(new Event(EFFECTS_KEY));
  } catch { /* private mode */ }
}

function writeDevicePrefs(patch) {
  const next = parseDevicePrefs({ ...readDevicePrefs(), ...patch });
  const serialized = JSON.stringify(next);
  try { if (typeof localStorage === "object") localStorage.setItem(DEVICE_PREFS_KEY, serialized); } catch { /* private mode */ }
  writePrefsCookie(serialized);
  if (patch.effects === "auto") clearRememberedEffects();
  if (typeof dispatchEvent === "function" && typeof Event === "function") dispatchEvent(new Event(DEVICE_PREFS_KEY));
  return next;
}

// Whether frame times show a struggling page. The screen's own frame time is taken from the quickest frames, so a
// browser that caps the page at 30 fps (iPhone Low Power Mode) reads as smooth while it is even; what counts is
// time lost to frames that came late.
function choppy(times) {
  if (times.length < 30) return false;
  const sorted = [...times].sort((a, b) => a - b);
  const base = sorted[Math.floor(sorted.length * .1)];
  let lost = 0, total = 0;
  for (const t of times) { total += t; if (t > base * 1.7) lost += t - base; }
  return base > 45 || lost / total > .2;
}

class FrameWatch {
  constructor(verdict) {
    this.verdict = verdict;
    this.raf = 0;
    this.reset();
    this.frame = (now) => {
      this.raf = requestAnimationFrame(this.frame);
      const dt = now - this.last;
      if (this.last && dt < 1000) { this.times.push(dt); this.total += dt; }  // not the gap after a pause
      this.last = now;
      if (this.total >= WATCH_TIME) { const poor = choppy(this.times); this.reset(); this.verdict(poor); }
    };
  }
  reset() { this.times = []; this.total = 0; this.last = 0; }
  start() { if (!this.raf) { this.last = 0; this.raf = requestAnimationFrame(this.frame); } }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
}

class EnergyFlowView {
  constructor(container, svgText, pulseProfile, pulseWorkerSource) {
    this.pulseWorkerSource = pulseWorkerSource;
    this.pulseProfile = pulseProfile;
    container.innerHTML = svgText;
    this.svg = container.querySelector("svg");
    this.liftLabels();
    this.cfg = DEFAULTS;
    this.cadenceRoutes = [];
    this.cycleDistance = 0;
    this.beatStart = 0;
    this.gridTurns = 0;
    this.colorKeys = [];
    this.seen = true;
    this.densityCap = Infinity;
    this.level = "high";
    this.chosen = null;  // the level picked in the config or by the viewer on this device
    this.trial = null;   // the level being tried out in the question
    this.fine = 0;
    this.watch = new FrameWatch((poor) => this.frameVerdict(poor));
    this.onEffects = () => { this.applyEffects(); this.motionHint(); };
    addEventListener(EFFECTS_KEY, this.onEffects);

    const svg = this.svg;
    // Flows drawn as <use> copies of a shared pulse (the house lanes) become real copies, so that every dash is an
    // element of its own that the pulse renderer can measure.
    for (const use of [...svg.querySelectorAll("use.ef-flow")]) {
      const flow = document.createElementNS("http://www.w3.org/2000/svg", "g");
      for (const { name, value } of use.attributes) if (name !== "href") flow.setAttribute(name, value);
      const pulse = this.part(use.getAttribute("href").slice(1)).cloneNode(true);
      pulse.removeAttribute("id");
      flow.append(pulse);
      use.replaceWith(flow);
    }
    const lengths = {};
    for (const lane of svg.querySelectorAll("[data-route]")) {
      const route = lane.dataset.route;
      const length = lengths[route] ??= this.part(route).getTotalLength();
      // The grid can carry several pulses. It follows the beat set by the shorter wires.
      if (lane.id.startsWith("ef-f-grid")) continue;
      const junctionEnd = lane.hasAttribute("data-junction-end");
      if (junctionEnd) lane.style.setProperty("--ef-junction", length);
      // Parts of a pulse drawn in their own frame start part-way along the route.
      for (const piece of lane.querySelectorAll("[data-junction-shift]")) {
        piece.style.setProperty("--ef-junction", length + Number(piece.dataset.junctionShift));
      }
      this.cadenceRoutes.push({ lane, length, junctionEnd });
    }
    // The EV cable skips the hidden run through the wallbox, just as in the picture.
    const cable = this.part("ef-f-ev").querySelector('[href="#ef-route-ev-cable"]').parentNode;
    this.sceneRoutes = {
      solar: lengths["ef-route-solar"], home: lengths["ef-route-house"], grid: lengths["ef-route-grid"],
      pack1: lengths["ef-route-b1"], pack2: lengths["ef-route-b2"],
      ev: Number(cable.style.getPropertyValue("--ef-junction")),
    };
    svg.classList.add("ef-still");  // the first readings go in as they are; lanes animate only on later changes

    // Nothing moves while the picture is off the screen or the page is in the background.
    this.onVisibility = () => this.restWhenUnseen();
    document.addEventListener("visibilitychange", this.onVisibility);
    if (typeof IntersectionObserver === "function") {
      this.observer = new IntersectionObserver(([entry]) => { this.seen = entry.isIntersecting; this.restWhenUnseen(); });
      this.observer.observe(svg);
    }

    // The system's Reduce Motion stops the pulses; switched while the page is open, they follow.
    this.motion = matchMedia(REDUCED_MOTION);
    this.onMotion = () => {
      this.restWhenUnseen();
      if ("celsius" in this) this.temperature(this.celsius);
      this.motionHint();
    };
    this.motion.addEventListener?.("change", this.onMotion);
    this.motionHint();
  }

  // Off the page (Home Assistant keeps cards it may show again): everything pauses, and the page's events stop
  // holding on to the picture, so a card that is thrown away can go, GPU contexts and all. resume() carries on with
  // the same renderers.
  suspend() {
    if (this.suspended) return;
    this.suspended = true;
    clearTimeout(this.reflectionTimer);
    this.lastSkyWeather = null;
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.observer?.disconnect();
    removeEventListener(EFFECTS_KEY, this.onEffects);
    this.motion.removeEventListener?.("change", this.onMotion);
    this.watch.stop();
    this.paused = true;
    this.syncAnimations();
    this.shimmer?.sync();
    this.pulses?.sync();
    this.snow?.sync();
    this.blizzard?.sync();
    this.clouds?.sync();
    this.rain?.sync();
    this.glare?.sync();
    this.drops?.sync();
  }

  resume() {
    if (!this.suspended) return;
    this.suspended = false;
    document.addEventListener("visibilitychange", this.onVisibility);
    this.observer?.observe(this.svg);
    addEventListener(EFFECTS_KEY, this.onEffects);
    this.motion.addEventListener?.("change", this.onMotion);
    this.applyEffects();
    this.restWhenUnseen();  // pauses again only if off screen or hidden
    this.motionHint();
  }

  destroy() {
    clearTimeout(this.reflectionTimer);
    clearTimeout(this.garageMoving);
    clearTimeout(this.relabel);
    clearTimeout(this.settle);
    for (const timer of Object.values(this.goneTimers || {})) clearTimeout(timer);
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.observer?.disconnect();
    this.labelMirror?.disconnect();
    this.labelResizer?.disconnect();
    this.labelBox?.remove();
    removeEventListener(EFFECTS_KEY, this.onEffects);
    this.motion.removeEventListener?.("change", this.onMotion);
    this.watch.stop();
    this.offer?.remove();
    this.hint?.remove();
    this.shimmer?.destroy();
    this.pulses?.destroy();
    this.snow?.destroy();
    this.blizzard?.destroy();
    this.clouds?.destroy();
    this.rain?.destroy();
    this.glare?.destroy();
    this.drops?.destroy();
    this.glass?.destroy();
    this.sceneGone();
  }

  // Whether anything in the picture may move now.
  pulsesRun() {
    return !this.paused && !matchMedia(REDUCED_MOTION).matches;
  }

  // Pauses or resumes the picture's own CSS animations through the Web Animations API. A class on the svg with a
  // rule for every element did this before, and toggling it restyled the whole picture (30-60 ms on a fast PC, far
  // more on a tablet) each time the card scrolled in or out of view (issue #3). force: also animations started since.
  syncAnimations(force = false) {
    const run = this.pulsesRun() && !this.scene;  // under the 3D scene the picture is unseen
    if (!force && run === this.animationsRun) return;
    this.animationsRun = run;
    // Without the API, the old rule on every element (slow to switch, but nothing keeps running off screen).
    if (!this.svg.getAnimations) { this.svg.classList.toggle("ef-paused", !run); return; }
    // Only the ones it paused are played again (play() would start a finished one over), and without a look at
    // playState: reading it settles the styles again for each animation in turn (30 ms).
    if (run) {
      // only those still there: CSS cancels one whose rule went while it rested (the stars when rain came)
      const still = this.level === "low" ? LOW_STILL : null;
      if (this.held) for (const a of this.svg.getAnimations({ subtree: true })) if (this.held.has(a) && !still?.has(a.animationName)) a.play();
      this.held = null;
      return;
    }
    this.held ??= new Set();
    const low = this.level === "low";
    for (const a of this.svg.getAnimations({ subtree: true })) {
      if (!a.animationName || this.held.has(a)) continue;  // CSS animations only: transitions finish as they would
      // held still by CSS on Low: play() later would set them falling for good (it outranks animation-play-state)
      if (low && LOW_STILL.has(a.animationName)) continue;
      a.pause();
      this.held.add(a);
    }
  }

  part(id) { return this.svg.getElementById(id) || this.labelSvg?.getElementById(id) || null; }

  // The labels on an svg of their own over every layer (the pulses, the clouds, the sun's glare, the snow, the rain,
  // the drops and the frost on the glass), so nothing is ever drawn over them. It lies exactly over the picture with
  // the same view box, and copies the picture's root (classes, data and style) so the labels' rules and colours
  // apply as they did inside it.
  liftLabels() {
    const labels = this.svg.getElementById("ef-labels");
    if (!labels) return;
    const box = this.labelBox = document.createElement("div");
    box.setAttribute("aria-hidden", "true");
    box.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none";
    const top = this.labelSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    top.setAttribute("viewBox", "0 0 1170 1408");
    labels.style.pointerEvents = "auto";  // a tap on a label still opens its details
    top.append(labels);
    box.append(top);
    this.overlay(box, 3);
    this.mirrorLabels();
    this.labelMirror = typeof MutationObserver === "function" ? new MutationObserver(() => this.mirrorLabels()) : null;
    this.labelMirror?.observe(this.svg, { attributes: true, attributeFilter: ["class", "style", "data-weather", "data-time"] });
    this.labelResizer = typeof ResizeObserver === "function" ? new ResizeObserver(() => this.fitLabels()) : null;
    this.labelResizer?.observe(this.svg);
  }

  // At once where the labels must not animate (the first readings, a swap), else as the root changes (above).
  mirrorLabels() {
    const top = this.labelSvg;
    if (!top) return;
    for (const name of ["class", "data-weather", "data-time"]) {
      const value = this.svg.getAttribute(name);
      if (value === null) top.removeAttribute(name);
      else if (top.getAttribute(name) !== value) top.setAttribute(name, value);
    }
    // the picture's own custom properties, then what makes it a plain layer (a page's own svg rules kept off it)
    const style = `${this.svg.getAttribute("style") || ""};${LABEL_LAYER}`;
    if (top.getAttribute("style") !== style) top.setAttribute("style", style);
    this.placeLeads();  // a label slid aside (or back) takes its leader to another place on its part
  }

  fitLabels() { if (this.labelBox?.offsetParent) this.fit(this.labelBox); }

  // Writes only real changes: parts of the picture are mirrored by <use> copies, which the browser rebuilds
  // (restarting their animations) on every attribute write, even one that sets the same value.
  attr(el, name, value) { value = String(value); if (el.getAttribute(name) !== value) el.setAttribute(name, value); }

  text(id, value, idle = false) {
    const el = this.part(id);
    if (el.textContent !== value) {
      if (ROLLING.test(id)) this.roll(el, id, el.textContent);
      el.textContent = value;
    }
    if (idle !== null) el.classList.toggle("ef-idle", idle);
  }

  // A reading that changes rolls like an odometer at medium and high detail: only the characters that changed move,
  // the old ones sliding out with a blur as the new ones slide in, up when the number grew and down when it fell,
  // inside the window of their own line, so nothing crosses the caption above. A battery's or the car's power and
  // charge share a line and each rolls on its own. At low detail, with Reduce Motion or with the picture still, the
  // value just changes. The line is copied before the update's first change; the rolls start once the update has
  // written the rest of it.
  roll(el, id, before) {
    const rolls = (this.rolls ??= new Map());
    rolls.get(id)?.stop();  // changed again mid-roll: it rolls on from what it shows now
    const line = el.closest("text");
    if (this.level === "low" || !this.pulsesRun() || this.suspended || !line?.isConnected
      || this.svg.classList.contains("ef-still")) return;
    const batches = (this.rollBatches ??= new Map());
    let batch = batches.get(line);
    if (!batch) {
      batch = { before: line.cloneNode(true), changes: new Map() };
      batches.set(line, batch);
      queueMicrotask(() => { batches.delete(line); this.startRolls(line, batch); });
    }
    if (!batch.changes.has(id)) batch.changes.set(id, before);
  }

  startRolls(line, batch) {
    if (!line.isConnected) return;
    let box;
    try { box = line.getBBox(); } catch { return; }
    if (!box.height) return;
    const ns = "http://www.w3.org/2000/svg", rolls = (this.rolls ??= new Map());
    const number = (s) => parseFloat(String(s).replace(/[^\d.-]+/g, " ").trim());
    // The value as three runs: what stays before, what changed, what stays after (shown or hidden).
    const runs = (target, text, keep, mid, show) => {
      target.textContent = "";
      [text.slice(0, keep), text.slice(keep, keep + mid), text.slice(keep + mid)].forEach((t, i) => {
        if (!t) return;
        const run = document.createElementNS(ns, "tspan");
        run.textContent = t;
        run.style.visibility = show[i] ? "visible" : "hidden";
        target.append(run);
      });
    };
    for (const [id, before] of batch.changes) {
      const el = this.part(id), after = el.textContent;
      if (before === after) continue;
      let keep = 0, tail = 0;
      while (keep < before.length && keep < after.length && before[keep] === after[keep]) keep++;
      while (tail < before.length - keep && tail < after.length - keep
        && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail++;
      const sign = number(after) < number(before) ? -1 : 1;  // grew (or not a number): rolls up
      // Copies of the line with only this value's changed characters showing: the old ones and the new ones.
      const copy = (source, text, mid) => {
        const c = source.cloneNode(true);
        const part = c.id === id ? c : c.querySelector(`#${id}`);
        for (const n of c.querySelectorAll("*")) n.style.visibility = "";  // another value's roll may be under way
        c.style.visibility = "hidden";
        for (const n of [c, ...c.querySelectorAll("[id]")]) n.removeAttribute("id");
        runs(part, text, keep, mid, [false, true, false]);
        return c;
      };
      const wrap = document.createElementNS(ns, "g"), clip = document.createElementNS(ns, "clipPath");
      const rect = document.createElementNS(ns, "rect"), frame = document.createElementNS(ns, "g");
      // The window: the digits' height, clear of the caption above
      const clipId = `ef-roll-${(this.rollCount = (this.rollCount || 0) + 1)}`;
      clip.id = clipId;
      for (const [k, v] of Object.entries({ x: box.x - 40, y: box.y + box.height * 0.15, width: box.width + 80, height: box.height * 0.85 })) rect.setAttribute(k, v);
      clip.append(rect);
      frame.setAttribute("clip-path", `url(#${clipId})`);
      const out = copy(batch.before, before, before.length - keep - tail), into = copy(line, after, after.length - keep - tail);
      frame.append(out, into);
      wrap.append(clip, frame);
      wrap.setAttribute("aria-hidden", "true");
      wrap.style.pointerEvents = "none";
      line.after(wrap);
      runs(el, after, keep, after.length - keep - tail, [true, false, true]);  // the line itself keeps what stayed
      const shift = box.height * ROLL_SHIFT, timing = { duration: ROLL_MS, easing: "cubic-bezier(.4,0,.2,1)" };
      const slides = [
        out.animate([
          { translate: "0 0", opacity: 1, filter: "blur(0)" },
          { translate: `0 ${-sign * shift}px`, opacity: 0, filter: `blur(${ROLL_BLUR}px)` },
        ], timing),
        into.animate([
          { translate: `0 ${sign * shift}px`, opacity: 0, filter: `blur(${ROLL_BLUR}px)` },
          { translate: "0 0", opacity: 1, filter: "blur(0)" },
        ], timing),
      ];
      const entry = {
        stop: () => {
          if (rolls.get(id) !== entry) return;
          rolls.delete(id);
          for (const a of slides) a.cancel();
          wrap.remove();
          el.textContent = el.textContent;  // one plain run again
        },
      };
      rolls.set(id, entry);
      slides[1].finished.then(entry.stop, () => {});
    }
  }

  // Base colour for a picker, before the scene's lighting or the picture's shading.
  batteryColour(n, key) {
    const chosen = this.cfg[`battery${n}`][key];
    if (chosen) return chosen;
    if (this.scene) {
      const pair = key === "body" ? packBody : packGlass;
      return "#" + pair[+!!this.cfg.light].toString(16).padStart(6, "0");
    }
    const stop = this.part(`ef-b${n}-${key}`).firstElementChild;
    const colour = getComputedStyle(stop).stopColor;
    const channels = colour.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
    return channels ? "#" + channels.slice(1).map(c => Number(c).toString(16).padStart(2, "0")).join("") : "#000000";
  }

  // Names, colours and which parts are there. Takes the card's config, filled in from DEFAULTS.
  configure(cfg) {
    this.cfg = cfg;
    const svg = this.svg;
    svg.classList.toggle("ef-no-solar", !cfg.solar.show);
    svg.classList.toggle("ef-no-b1", !cfg.battery1.show);
    svg.classList.toggle("ef-no-b2", !cfg.battery2.show);
    this.sceneUpdate({ pack2: !!cfg.battery2.show });  // the 3D scene's pack leaves the wall too
    svg.classList.toggle("ef-light", !!cfg.light);  // changes seldom: restyling the whole picture once is fine
    // the car in the garage, a sedan or an SUV: one picture shows (an attribute, written only when it changes);
    // a config without a car, such as one a page builds for the view itself, gets the sedan
    const car = cfg.car === "suv" ? "suv" : "sedan";
    for (const g of svg.querySelectorAll("#ef-car > [data-car]")) {
      const display = g.dataset.car === car ? "inline" : "none";
      if (g.getAttribute("display") !== display) g.setAttribute("display", display);
    }
    this.placeLabels(cfg.battery1.show && cfg.battery2.show);
    const name = (id, value) => this.text(id, String(value ?? "").toUpperCase(), null);
    name("ef-solar-name", cfg.solar.name);
    name("ef-home-name", cfg.home.name);
    name("ef-ev-name", cfg.ev.name);
    name("ef-grid-name", cfg.grid.name);
    name("ef-b1-name", cfg.battery1.name);
    name("ef-b2-name", cfg.battery2.name);
    const vars = colorVars(cfg);
    for (const key of this.colorKeys) if (!(key in vars)) svg.style.removeProperty(key);
    for (const [key, value] of Object.entries(vars)) svg.style.setProperty(key, value);
    this.colorKeys = Object.keys(vars);
    this.packColours = {};
    for (const n of [1, 2]) {
      const pack = cfg[`battery${n}`];
      for (const key of ["body", "face"]) {
        const channels = rgb(pack[key]);
        if (channels) this.packColours[key+n] = channels.map(c => c/255);
      }
      // The light theme sets these directly on the gradient, below the SVG root.
      const body = this.part(`ef-b${n}-body`);
      const c = validColor(pack.body) ? pack.body : "";
      body.style.setProperty(`--ef-b${n}-body-top`, c);
      body.style.setProperty(`--ef-b${n}-body-rim`, c && mix(c, "#ffffff", .32));
      body.style.setProperty(`--ef-b${n}-body-side`, c && mix(c, "#000000", .24));
    }
    this.colors = {
      solar: cfg.solar.color, grid: themed(cfg, "grid", "color"), b1: cfg.battery1.color, b2: cfg.battery2.color, ev: cfg.ev.color,
    };
    this.alignLabels();  // names change the widths
    this.applyEffects();
    // The editor sends the config again on every keystroke, and each snapshot of the picture costs a small device
    // dearly: after the first config they are taken again only once the changes stop coming.
    clearTimeout(this.settle);
    if (this.configured) this.settle = setTimeout(() => this.resample(), CONFIG_SETTLE);
    else { this.configured = true; this.resample(); }
  }

  // The shimmer's snapshot of the still parts again, after new names or colours.
  resample() {
    this.shimmer?.invalidate();
    if (this.svg.classList.contains("ef-hot")) this.shimmer?.refresh();
  }

  // Thrown away (off the page for good): the GPU contexts go now, not when the browser gets round to collecting
  // them. Should the picture come back after all, the renderers are made again with the next readings.
  release() {
    clearTimeout(this.settle);
    this.sceneGone();
    this.shimmer?.destroy();
    this.shimmer = null;
    this.pulses?.destroy();
    this.pulses = null;
    this.snow?.destroy();
    this.snow = null;
    this.blizzard?.destroy();
    this.blizzard = null;
    this.clouds?.destroy();
    this.clouds = null;
    this.rain?.destroy();
    this.rain = null;
    this.glare?.destroy();
    this.glare = null;
    this.drops?.destroy();
    this.drops = null;
    this.svg.classList.remove("ef-gl-snow", "ef-gl-clouds", "ef-gl-rain");
    this.glass?.destroy();
    this.glass = null;
  }

  // Two batteries share the bottom row: battery 1 right of its leader, battery 2 and the grid left of theirs.
  // With one battery or none there is room, so each label is centred on its leader, as solar and home are.
  // The texts stay where they are drawn and slide (a transform, so it can animate) to their centres; the slide
  // animates only when the layout changes, not when a reading changes a label's width.
  placeLabels(both) {
    this.labelPlaces ??= [...(this.labelSvg || this.svg).querySelectorAll("#ef-b1-label text, #ef-b2-label text, #ef-grid-name, #ef-grid")]
      .map((el) => ({ el, x: Number(el.getAttribute("x")), anchor: el.getAttribute("text-anchor") || "start",
        centre: el.closest("#ef-b1-label") ? 388 : el.closest("#ef-b2-label") ? 495 : 895 }));
    if (this.bothBatteries !== undefined && this.bothBatteries !== both && !this.svg.classList.contains("ef-still")) {
      this.svg.classList.add("ef-relabel");
      clearTimeout(this.relabel);
      this.relabel = setTimeout(() => { this.svg.classList.remove("ef-relabel"); this.restAgain(); }, 700);
    }
    this.bothBatteries = both;
    this.alignLabels();
  }

  alignLabels() {
    for (const place of this.labelPlaces || []) {
      const { el, x, anchor, centre } = place;
      let shift = 0;
      if (!this.bothBatteries || (this.leadsUp && centre === 895)) {
        const w = el.getClientRects().length ? el.getBBox().width : 0;
        shift = anchor === "end" ? centre + w / 2 - x : anchor === "middle" ? centre - x : centre - w / 2 - x;
      }
      shift = Math.round(shift * 10) / 10;
      if (place.shift === shift) continue;
      place.shift = shift;
      el.style.transform = shift ? `translateX(${shift}px)` : "";
    }
    this.arrangeLabels();
  }

  applyEffects() {
    const kept = remembered(), mode = effectsLevel(this.cfg.effects);
    this.chosen = mode !== "auto" ? mode : kept.level ?? OLD_EFFECTS[kept.choice] ?? null;
    if (this.chosen) this.closeOffer();
    const level = this.trial ?? this.chosen;
    this.setLevel(level ?? "high", level ? 0 : kept.density);
    this.watchFrames();
    this.stage3d();
  }

  // ---- The 3D scene (beta)
  // With cfg.scene "3d" a WebGL 2 model of the house, under the same sky and weather, takes the picture's place. The
  // card's labels, its snow (crystals and all), a blizzard, the drops and the frost on the glass stay laid over it;
  // the picture's own pulses, clouds, rain, glare and heat shimmer give way to the scene's. The svg stays underneath,
  // unseen and still: it keeps the layout, the labels' places and the taps.
  stage3d() {
    const want = this.cfg?.scene === "3d" && !this.sceneFailed && typeof WebGL2RenderingContext === "function";
    if (want && !this.scene) {
      const canvas = document.createElement("canvas");
      canvas.className = "ef-scene";
      canvas.setAttribute("aria-hidden", "true");
      canvas.style.cssText = "position:absolute;pointer-events:none";
      this.startLoading(canvas);
      try {
        this.scene = createEnergyScene(canvas, { light: !!this.cfg.light, pointer: this.svg.parentNode, routes: this.sceneRoutes,
          onView: () => this.placeLeads(), onProgress: (f) => this.loadProgress(f), ...this.sceneState });
      } catch {
        this.sceneFailed = true;
        this.endLoading(true);
        return;
      }
      this.sceneCanvas = canvas;
      this.garagePath = this.part("ef-tap-garage").getAttribute("d");
      this.overlay(canvas, .1);
      this.sceneResizer = typeof ResizeObserver === "function" ? new ResizeObserver(() => this.fit(canvas)) : null;
      this.sceneResizer?.observe(this.svg);
      this.fit(canvas);
      this.liftLeads(true);
      this.sceneSwap();
      if (this.turned) this.scene.hold(...this.turned);
    } else if (!want && this.scene) {
      this.sceneGone();
      this.sceneSwap();
    }
    this.scene?.update({ light: !!this.cfg.light, detail: this.level, packColours: this.packColours });
  }

  // The lab's turn and tilt of the 3D scene (degrees past the resting view), held beyond the pointer's parallax; null
  // gives the camera back to the pointer.
  orbit(turn, tilt = 0) {
    this.turned = turn == null ? null : [turn, tilt];
    this.scene?.hold(...(this.turned || [null]));
  }

  // The picture's own layers make way for the scene, or come back after it.
  sceneSwap() {
    this.attr(this.svg, "opacity", this.scene ? 0 : 1);
    this.syncAnimations(true);
    if (this.svg.isConnected) this.updatePulses();
    if ("celsius" in this) this.temperature(this.celsius);
    this.drops?.retake();
  }

  // While the 3D scene loads, a thin bar shows how far it has got; the scene, the labels and their leaders stay
  // unseen until its first frame is drawn and the first readings are in, then all fade in together (at the latest
  // after LOAD_LIMIT, so a scene that never draws still shows the readings).
  startLoading(canvas) {
    this.endLoading(true);
    this.loadScene = 0;
    const box = this.loader = document.createElement("div");
    box.setAttribute("role", "progressbar");
    box.setAttribute("aria-label", "Loading");
    box.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;display:flex;align-items:center;"
      + "justify-content:center;pointer-events:none;transition:opacity .3s";
    const track = document.createElement("div");
    track.style.cssText = "position:relative;width:28%;height:3px;border-radius:2px;overflow:hidden;"
      + "background:color-mix(in srgb,currentColor 15%,transparent)";
    const fill = this.loaderFill = document.createElement("div");
    fill.style.cssText = "position:absolute;inset:0;border-radius:2px;background:currentColor;opacity:.6;"
      + "transform-origin:left;transform:scaleX(0);transition:transform .4s ease-out";
    track.append(fill);
    box.append(track);
    this.overlay(box, 4);
    canvas.style.opacity = "0";
    this.fadeWithLines(this.lineShown ?? 1);
    this.loadTimer = setTimeout(() => this.endLoading(), LOAD_LIMIT);
  }

  loadProgress(f) {
    this.loadScene = Math.max(this.loadScene ?? 0, f);
    this.showLoad();
  }

  showLoad() {
    if (!this.loader) return;
    const done = .85 * this.loadScene + (this.readingsIn ? .15 : 0);
    this.loaderFill.style.transform = `scaleX(${done.toFixed(3)})`;
    if (this.loadScene >= 1 && this.readingsIn) this.endLoading();
  }

  endLoading(now = false) {
    clearTimeout(this.loadTimer);
    const box = this.loader;
    if (!box) return;
    this.loader = this.loaderFill = null;
    const fade = now ? "" : "opacity .5s", faded = [this.sceneCanvas, this.labelBox].filter(Boolean);
    for (const el of faded) el.style.transition = fade;
    if (this.sceneCanvas) this.sceneCanvas.style.opacity = "";
    this.fadeWithLines(this.lineShown ?? 1);
    if (now) box.remove();
    else {
      box.style.opacity = "0";
      setTimeout(() => {
        box.remove();
        for (const el of faded) el.style.transition = "";
      }, 500);
    }
  }

  sceneGone() {
    this.endLoading(true);
    if (!this.scene) return;
    this.scene.destroy();
    this.sceneResizer?.disconnect();
    this.sceneCanvas.remove();
    this.scene = this.sceneCanvas = this.sceneResizer = null;
    this.attr(this.part("ef-tap-garage"), "d", this.garagePath);
    this.liftLeads(false);
    this.unfadeLeads();
    this.fadeWithLines(1);
    this.alignLabels();
  }

  // The leaders from the labels to their parts. The svg is unseen under the 3D scene, so they go up into the labels'
  // layer and each runs from its label to its part of the model where the scene's camera shows it now (LEADS_3D),
  // following the pointer's orbit and the frame's size. They keep their ids, so the picture's rules (copied with the
  // root's classes) still colour them for the theme, hide them with their parts and slide them with their labels.
  // Back in the picture they are its own again.
  liftLeads(up) {
    if (!this.labelSvg) return;
    if (!this.leads) {
      const leads = [...this.svg.querySelectorAll(".ef-lead")];
      if (!leads.length) return;
      this.leads = leads.map((el) => ({ el, d: el.getAttribute("d") }));
      this.leadsHome = { parent: leads[0].parentNode, before: leads[leads.length - 1].nextSibling };
    }
    if (!!this.leadsUp === up) return;
    this.leadsUp = up;
    if (up) this.labelSvg.prepend(...this.leads.map((lead) => lead.el));
    for (const { el, d } of this.leads) {
      // over the scene the grid's leader runs all the way up to its pipe (the picture shows only a stub of it)
      el.style.strokeDasharray = up ? "none" : "";
      if (up) continue;
      if (!el.getAttribute("style")) el.removeAttribute("style");
      this.leadsHome.parent.insertBefore(el, this.leadsHome.before);
      el.setAttribute("d", d);
      for (const id of LEADS_3D[el.id]?.label || []) { const label = this.part(id); if (label) slideLabel(label, 0, false); }
    }
    if (up) this.alignLabels();
    this.placeLeads();
  }

  placeLeads() {
    const anchors = this.leadsUp && this.scene?.anchors();
    if (!anchors) return;
    const corners = this.scene.doorway().map(([x,y]) => `${1170*x} ${1408*y}`);
    this.attr(this.part("ef-tap-garage"), "d", `M${corners.join("L")}Z`);
    for (const { el } of this.leads) {
      const lead = LEADS_3D[el.id];
      if (!lead) continue;
      const { x, y, shift } = leadPlace(lead, anchors, this.svg.classList);
      this.attr(el, "d", `M${x} ${lead.from[1]}L${x} ${y}`);
      // the label slides with its part (`translate`, apart from the svg's own slide aside in `transform`), plus any
      // nudge that turns it the other way round its leader (arrangeLabels)
      (this.leadShift ??= {})[el.id] = shift;
      this.slideWith(el.id);
    }
    this.arrangeLabels();
    this.fadeWithLines(this.scene.lineFade ?? 1);
  }

  // Turned or tilted far enough that the scene fades its power lines out (scene.js, lineFade), the labels and their
  // leaders fade with them, as far; fully faded, they take no taps. 1: shown as they are.
  fadeWithLines(fade) {
    const box = this.labelBox;
    if (!box) return;
    this.lineShown = fade;
    if (this.loader) fade = 0;  // unseen until the 3D scene has loaded (startLoading)
    const opacity = fade >= 1 ? "" : String(Math.round(fade * 100) / 100);
    if (box.style.opacity !== opacity) box.style.opacity = opacity;
    const hidden = fade <= 0 ? "hidden" : "";
    if (box.style.visibility !== hidden) box.style.visibility = hidden;
  }

  // A label slides with its part; each of its rows (its texts, the home's list of loads) is then nudged on its own,
  // so that on another side of the leader every row ends at it, is centred on it or starts from it alike.
  slideWith(id) {
    const shift = this.leadShift?.[id] ?? 0;
    for (const part of LEADS_3D[id].label) {
      const label = this.part(part);
      if (!label) continue;
      const nudge = (row) => this.nudge?.[rowKey(id, row)]?.now ?? 0;
      if (label.tagName.toLowerCase() === "foreignobject") { slideLabel(label, shift + nudge(label), true); continue; }
      slideLabel(label, shift, true);
      for (const row of label.querySelectorAll("text")) {
        const across = nudge(row) ? `${nudge(row)}px 0` : "";
        if (row.style.translate !== across) row.style.translate = across;
      }
    }
  }

  // Turned far enough, labels over the scene would run into each other. Each may then sit the other way round its
  // leader: ending at it, centred on it or starting from it, as long as it stays in the frame. Of the ways that leave
  // every label clear of the others, the one that moves the fewest (then the least) wins. When no way does, every label
  // fades out with its leader, not just some; they come back once there is room again. Room means 2 px between labels
  // for the way they sit now and 10 px for any other, so they neither flicker nor hop to and fro.
  arrangeLabels() {
    if (!this.leadsUp) return;
    const scale = this.labelSvg?.getScreenCTM?.()?.a || 1, frame = this.svg.getBoundingClientRect(), margin = 3 * scale;
    const shown = [];
    for (const { el } of this.leads) {
      const lead = LEADS_3D[el.id];
      if (!lead || !el.getClientRects().length) continue;  // its part is not shown
      const parts = lead.label.map((id) => this.part(id)).filter(Boolean);
      // its rows where they would be with no nudge: each text, and the home's loads by their words, not the whole
      // width their list may take
      const rows = parts.flatMap((p) => {
        const fo = p.tagName.toLowerCase() === "foreignobject";
        if (fo && p.getAttribute("display") === "none") return [];
        const seen = (rects) => rects.filter((r) => r.width > 0 && r.height > 0);
        return (fo ? [[p, seen(clipped(p, [...p.querySelectorAll(".ef-extra span")]))]]
          : [...p.querySelectorAll("text")].map((t) => [t, seen([t.getBoundingClientRect()])]))
          .filter(([, r]) => r.length).map(([row, r]) => {
            const now = (this.nudge?.[rowKey(el.id, row)]?.now ?? 0) * scale;
            return { row, left: Math.min(...r.map((q) => q.left)) - now, right: Math.max(...r.map((q) => q.right)) - now,
              top: Math.min(...r.map((q) => q.top)), bottom: Math.max(...r.map((q) => q.bottom)) };
          });
      });
      if (!rows.length) continue;
      const box = rows.reduce((a, r) => ({ left: Math.min(a.left, r.left), top: Math.min(a.top, r.top),
        right: Math.max(a.right, r.right), bottom: Math.max(a.bottom, r.bottom) }), { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity });
      const line = el.getBoundingClientRect(), x = (line.left + line.right) / 2;
      const ways = [["", 0]];
      for (const [way, dx] of [["start", x - margin - box.left], ["middle", x - (box.left + box.right) / 2], ["end", x + margin - box.right]]) {
        if (box.left + dx < frame.left || box.right + dx > frame.right) continue;
        if (ways.every(([, d]) => Math.abs(d - dx) > 1)) ways.push([way, dx]);
      }
      shown.push({ el, parts, rows, x, box, ways, way: this.labelWay?.[el.id] ?? "" });
    }
    const clear = (a, da, b, db, gap) => a.left + da >= b.right + db + gap || b.left + db >= a.right + da + gap
      || a.top >= b.bottom + gap || b.top >= a.bottom + gap;
    // the best ways with 10 px of room, by depth-first search
    let best = null;
    const pick = [], search = (i, moved, distance) => {
      if (best && (moved > best.moved || (moved === best.moved && distance >= best.distance))) return;
      if (i === shown.length) { best = { ways: [...pick], moved, distance }; return; }
      for (const way of shown[i].ways) {
        if (!pick.every((w, j) => clear(shown[i].box, way[1], shown[j].box, w[1], 10))) continue;
        pick.push(way);
        search(i + 1, moved + (way[0] ? 1 : 0), distance + Math.abs(way[1]));
        pick.pop();
      }
    };
    search(0, 0, 0);
    // the way they sit now, with 2 px
    const kept = this.labelsHidden ? null : shown.map((s) => s.ways.find(([w]) => w === s.way));
    const keeps = kept?.every(Boolean) && kept.every((a, i) => kept.every((b, j) => j <= i || clear(shown[i].box, a[1], shown[j].box, b[1], 2)));
    const keptMoved = keeps ? kept.filter(([w]) => w).length : Infinity;
    const chosen = best && best.moved < keptMoved ? best.ways : keeps ? kept : best?.ways;
    this.labelsHidden = !chosen;
    this.labelWay = {};
    shown.forEach((s, i) => {
      const [way] = chosen?.[i] ?? [""];
      this.labelWay[s.el.id] = way;
      // every row lines up the same way on the leader
      for (const r of s.rows) {
        const dx = way === "start" ? s.x - margin - r.left : way === "middle" ? s.x - (r.left + r.right) / 2
          : way === "end" ? s.x + margin - r.right : 0;
        this.nudgeTo(s.el.id, rowKey(s.el.id, r.row), dx / scale);
      }
      const opacity = chosen ? "" : "0";
      if (s.el.style.opacity === opacity) return;
      for (const part of [s.el, ...s.parts]) {
        part.style.transition = "opacity .3s";
        part.style.opacity = opacity;
      }
    });
  }

  // A label eases to its new side of its leader (picture units), apart from its slide with the part.
  nudgeTo(id, key, to) {
    const n = (this.nudge ??= {})[key] ??= { now: 0, to: 0, id };
    n.to = Math.round(to * 10) / 10;
    if (Math.abs(n.to - n.now) < .2 || this.nudging) { if (!this.nudging) { n.now = n.to; this.slideWith(id); } return; }
    let last = performance.now();
    const step = (t) => {
      const k = 1 - Math.exp(-Math.max(0, t - last) / 70);
      last = t;
      let moving = false;
      for (const [key, m] of Object.entries(this.nudge || {})) {
        if (m.now === m.to) continue;
        m.now = Math.abs(m.to - m.now) < .2 ? m.to : m.now + (m.to - m.now) * k;
        moving ||= m.now !== m.to;
        if (this.leadsUp) this.slideWith(m.id);
      }
      this.nudging = moving ? requestAnimationFrame(step) : 0;
    };
    this.nudging = requestAnimationFrame(step);
  }

  // Unfaded and back in the picture's own layout.
  unfadeLeads() {
    cancelAnimationFrame(this.nudging);
    this.nudging = 0;
    this.nudge = {};
    for (const { el } of this.leads || []) for (const id of LEADS_3D[el.id]?.label || [])
      for (const row of this.part(id)?.querySelectorAll?.("text") || []) row.style.translate = "";
    this.labelWay = {};
    this.labelsHidden = false;
    for (const { el } of this.leads || []) for (const id of [el.id, ...(LEADS_3D[el.id]?.label || [])]) {
      const part = this.part(id);
      if (part) part.style.opacity = part.style.transition = "";
    }
  }

  // The readings, the weather and the sky, for the scene (kept for one made later). Watts; positive battery power
  // gives out, positive grid power comes in. The snow falls from the card's own layer when it can.
  sceneUpdate(patch) {
    this.sceneState = { ...this.sceneState, ...patch };
    this.scene?.update(patch);
  }

  // density: the lower density "auto" settled on before asking, if any
  setLevel(level, density) {
    const prev = this.level;
    this.level = level;
    const cap = level === "high" && density ? density : LEVELS[level].cap;
    this.svg.classList.toggle("ef-lite", level !== "high");
    this.svg.classList.toggle("ef-low", level === "low");
    if (cap !== this.densityCap || prev !== level) {
      this.densityCap = cap;
      this.shimmer?.place();
      this.pulses?.place();
      this.pulses?.sync();  // the frame rate goes with the detail
    }
    this.syncFallbackDashes();
    if ("celsius" in this) this.temperature(this.celsius);
  }

  // Materialize the full stack only for the higher-detail SVG fallback. The GPU uses the shared profile.
  syncFallbackDashes() {
    const full = !this.suspended && this.level !== "low" && this.svg.classList.contains("ef-no-gl");
    if (full === !!this.fullDashes) return;
    this.fullDashes = full;
    for (const seed of this.svg.querySelectorAll(".ef-flow .ef-p10")) {
      const parent = seed.parentNode;
      if (full) {
        const retained = [...parent.querySelectorAll(".ef-pulse")];
        let next = 0;
        for (let n = 1; n <= this.pulseProfile.lengths.length; n++) {
          if (retained[next]?.classList.contains(`ef-p${n}`)) { next++; continue; }
          const dash = seed.cloneNode(false);
          dash.setAttribute("class", `ef-pulse ef-p${n}`);
          parent.insertBefore(dash, retained[next] || null);
        }
      } else {
        for (const dash of parent.querySelectorAll(".ef-pulse:not(.ef-p10):not(.ef-p25):not(.ef-p40):not(.ef-p51)")) dash.remove();
      }
    }
  }

  // Watched only while there is something to judge and nothing chosen yet.
  watchFrames() {
    const on = !this.chosen && !this.offer && this.fine < 3 && this.pulsesRun();
    if (on) this.watch.start();
    else this.watch.stop();
  }

  frameVerdict(poor) {
    if (!poor) { this.fine++; this.watchFrames(); return; }
    this.fine = 0;
    if ((devicePixelRatio || 1) > LOW_DENSITY && !(this.densityCap <= LOW_DENSITY)) remember({ density: LOW_DENSITY });
    else this.offerLevels();
  }

  // The question: three levels of detail, each tried on the picture as it is picked, kept with OK.
  offerLevels() {
    if (this.offer || this.chosen) return;
    const el = (tag, css, text) => {
      const e = document.createElement(tag);
      if (css) e.style.cssText = css;
      if (text) e.textContent = text;
      return e;
    };
    const offer = this.offer = el("div", "position:absolute;left:50%;top:10px;transform:translateX(-50%);z-index:2;"
      + "width:max-content;max-width:calc(100% - 20px);box-sizing:border-box;padding:9px 10px 9px 14px;border-radius:14px;"
      + "background:rgba(18,19,21,.92);color:#f1f1f1;font:13px/1.3 system-ui,-apple-system,sans-serif;"
      + "text-align:left;box-shadow:0 3px 14px rgba(0,0,0,.45)");
    offer.setAttribute("role", "dialog");
    offer.setAttribute("aria-label", "Animation detail");
    offer.append(el("div", "margin:0 0 6px", "Animation looks choppy. Try less detail?"));
    const row = el("div", "display:flex;align-items:center;gap:12px;white-space:nowrap");
    const name = "ef-detail-" + Math.random().toString(36).slice(2);
    for (const level of ["high", "medium", "low"]) {
      const option = el("label", "display:flex;align-items:center;gap:5px;cursor:pointer");
      const radio = el("input", "margin:0;accent-color:#f1f1f1;width:15px;height:15px");
      Object.assign(radio, { type: "radio", name, value: level, checked: level === "medium" });
      option.append(radio, LEVELS[level].label);
      row.append(option);
    }
    const ok = el("button", "margin-left:4px;border:0;border-radius:12px;padding:5px 16px;"
      + "font:inherit;font-weight:600;cursor:pointer;background:#f1f1f1;color:#111", "OK");
    ok.type = "button";
    row.append(ok);
    offer.append(row);
    // its own taps: not a tap on the picture
    for (const type of ["click", "pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend"]) {
      offer.addEventListener(type, (e) => e.stopPropagation());
    }
    offer.addEventListener("change", (e) => { this.trial = e.target.value; this.applyEffects(); });
    ok.addEventListener("click", () => {
      const level = this.trial;
      this.closeOffer();
      remember({ level });
    });
    const host = this.svg.parentNode;
    positioned(host);
    host.append(offer);
    this.trial = "medium";
    this.applyEffects();
  }

  closeOffer() {
    this.offer?.remove();
    this.offer = null;
    this.trial = null;
  }

  // While the system asks for reduced motion the pulses stand still, which looks broken unless it is said why.
  // Shown until it is dismissed on this device (every card on the page follows) or Reduce Motion is switched off.
  motionHint() {
    const wanted = this.motion?.matches && !remembered().motionHintSeen;
    if (!wanted) { this.hint?.remove(); this.hint = null; return; }
    if (this.hint) return;
    const hint = this.hint = document.createElement("div");
    hint.style.cssText = "position:absolute;left:50%;bottom:10px;transform:translateX(-50%);z-index:2;"
      + "width:max-content;max-width:calc(100% - 20px);box-sizing:border-box;padding:9px 10px 9px 14px;border-radius:14px;"
      + "background:rgba(18,19,21,.92);color:#f1f1f1;font:13px/1.35 system-ui,-apple-system,sans-serif;"
      + "text-align:left;box-shadow:0 3px 14px rgba(0,0,0,.45);display:flex;align-items:center;gap:12px";
    hint.setAttribute("role", "note");
    const text = document.createElement("div");
    const path = motionSettingsPath(navigator.userAgent, navigator.platform, navigator.maxTouchPoints);
    const where = document.createElement("b");
    where.textContent = path || "your device's accessibility settings";
    where.style.fontWeight = "600";
    text.append("Energy pulses are paused because Reduce Motion is on. To see them move, turn it off in ", where, ".");
    const ok = document.createElement("button");
    ok.type = "button";
    ok.textContent = "Got it";
    ok.style.cssText = "flex:none;border:0;border-radius:12px;padding:5px 14px;font:inherit;font-weight:600;"
      + "cursor:pointer;background:#f1f1f1;color:#111";
    hint.append(text, ok);
    // its own taps: not a tap on the picture
    for (const type of ["click", "pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend"]) {
      hint.addEventListener(type, (e) => e.stopPropagation());
    }
    ok.addEventListener("click", () => remember({ motionHintSeen: true }));
    const host = this.svg.parentNode;
    positioned(host);
    host.append(hint);
  }

  // A battery's line: power, which way it flows (▼ out of the battery, ▲ into it) and its charge.
  battery(key, watts, soc) {
    const w = flow(watts);
    this.text(`ef-${key}`, kw(watts), !w);
    const dir = this.part(`ef-${key}-dir`);
    const arrow = w < 0 ? "▲" : "▼";
    if (dir.textContent !== arrow) dir.textContent = arrow;
    this.attr(dir, "fill-opacity", w ? 1 : 0);  // kept in the line, so the numbers don't jump sideways
    this.text(`ef-${key}-soc`, missing(soc) ? "–" : `${Math.round(soc)}%`, null);
    // The lit strip on the battery's side is as tall as its charge.
    const strip = this.part(`ef-${key}-level`);
    const [backFoot, frontFoot, frontTop, backTop] = strip.dataset.full.split(" ").map((p) => p.split(",").map(Number));
    const share = Math.max(0, Math.min(1, (soc ?? 0) / 100));
    const up = (a, b) => `${(a[0] + (b[0] - a[0]) * share).toFixed(1)},${(a[1] + (b[1] - a[1]) * share).toFixed(1)}`;
    this.attr(strip, "points", `${backFoot} ${frontFoot} ${up(frontFoot, frontTop)} ${up(backFoot, backTop)}`);
  }

  // A lane's moving pulse: "out" runs away from the source (towards the house), "in" back into it; none = idle.
  pulse(lane, way, color) {
    const el = this.part(`ef-f-${lane}`);
    this.attr(el, "data-flow", way || "off");
    if (color) el.style.setProperty("--ef-flow-color", color);
    else el.style.removeProperty("--ef-flow-color");
  }

  // A lane on the wall is there only while power runs in it. It fades and slides half a place as it comes and
  // goes (CSS transitions in the svg); `place` is how many lanes down from its drawn position it sits.
  // stay: the lane is drawn when idle too (the batteries'), with no pulses on it. withPulse false: the caller sets
  // the lane's pulses itself (turnLanes).
  line(lane, way, place = 0, color, stay = false, withPulse = true) {
    const el = this.part(`ef-l-${lane}`), gone = !way && !stay;
    el.classList.toggle("ef-gone", gone);
    el.style.transform = `translateY(${(gone ? place - 0.5 : place) * LANE_GAP}px)`;
    if (!gone && withPulse) this.pulse(lane, way, color);
    // A lane on its way out keeps its pulses while it fades, then they stop: hidden, they would still be animated
    // (and drawn, at no opacity, on the pulse layer).
    // Armed once as the lane goes, so readings coming in while it fades do not keep putting it off.
    this.goneTimers ??= {};
    if (!gone) {
      clearTimeout(this.goneTimers[lane]);
      delete this.goneTimers[lane];
    } else if (!this.goneTimers[lane] && this.part(`ef-f-${lane}`).dataset.flow !== "off") {
      this.goneTimers[lane] = setTimeout(() => {
        delete this.goneTimers[lane];
        if (!el.classList.contains("ef-gone")) return;
        this.pulse(lane, false);
        this.pulses?.update();
        this.restAgain();
      }, LANE_FADE);
    }
  }

  // The grid pipe's sources, [way, colour] each. Up to four share the one lane by taking turns: each flow carries
  // every n-th pulse (--ef-turns in the svg). A change in their number restarts the beat, as iOS Safari would
  // otherwise keep the old timing.
  gridLanes(flows) {
    GRID_FLOWS.forEach((name, i) => {
      const [way, color] = flows[i] || [];
      const el = this.part(`ef-f-${name}`);
      el.style.setProperty("--ef-turns", flows.length);
      el.style.setProperty("--ef-turn", i);
      this.pulse(name, i < flows.length && way, color);
    });
    if (flows.length === this.gridTurns) return;
    this.gridTurns = flows.length;
    this.restartBeats();
  }

  // A flow taking turns with others on one line: every `turns`-th pulse, shifted by `turn`.
  turnStyle(name, turns, turn) {
    const el = this.part(`ef-f-${name}`);
    if (turns > 1) { el.style.setProperty("--ef-turns", turns); el.style.setProperty("--ef-turn", turn); }
    else { el.style.removeProperty("--ef-turns"); el.style.removeProperty("--ef-turn"); }
  }

  // Something charged from several sources (the car, a battery): one flow per source (up to four), taking turns on
  // its line, in their colours.
  turnLanes(names, way, colors) {
    const flows = way ? colors.slice(0, names.length) : [];
    names.forEach((name, i) => {
      this.turnStyle(name, flows.length, i);
      this.pulse(name, i < Math.max(1, flows.length) && way, flows[i] || colors[0]);
    });
    this.turns ??= {};
    const turns = Math.max(1, flows.length);  // none or one: the same timing
    if (turns === this.turns[names[0]]) return;
    this.turns[names[0]] = turns;
    this.restartBeats();
  }

  updatePulseCadence() {
    let incoming = 0, outgoing = 0;
    for (const { lane, length, junctionEnd } of this.cadenceRoutes) {
      const way = lane.dataset.flow;
      if (way === "off" || lane.closest(".ef-gone")) continue;
      if ((way === "out") === junctionEnd) incoming = Math.max(incoming, length);
      else outgoing = Math.max(outgoing, length);
    }
    // The longest incoming run starts as the longest outgoing run finishes its trip.
    const distance = Math.max(SHORTEST_CYCLE, incoming + outgoing);
    if (distance === this.cycleDistance) return;
    const now = document.timeline?.currentTime ?? performance.now();
    // Keep the pulses where they are: the beat is PULSE_SPEED units a second since beatStart. Where it is within the
    // cycle stays, and so does which cycle it is, counted up to 12 (every turn count, 2 to 4, divides it), so a pipe
    // whose sources take turns does not jump to its first colour.
    if (this.cycleDistance) {
      const beat = (now - this.beatStart) * PULSE_SPEED / 1000, cycles = Math.floor(beat / this.cycleDistance) % 12;
      const kept = cycles * distance + (beat % this.cycleDistance) % distance;
      this.beatStart = now - kept * 1000 / PULSE_SPEED;
    }
    this.svg.style.setProperty("--ef-cycle-distance", distance);
    this.svg.style.setProperty("--ef-cycle-period", `${distance / PULSE_SPEED}s`);
    // Restarted, not just retimed: iOS Safari keeps a running animation's old duration and end value when the
    // custom properties behind them change.
    this.cycleDistance = distance;
    this.restartBeats();
  }

  // The svg's own beat animations start again (see updatePulseCadence): once per update, however many asked, and
  // not at all while the pulse layer draws the pulses (each restart restyles the whole picture).
  restartBeats() { this.beatsDirty = true; }

  flushBeats() {
    if (!this.beatsDirty) return;
    this.beatsDirty = false;
    if (this.svg.classList.contains("ef-gl")) return;
    this.svg.classList.add("ef-restart");
    this.svg.getBoundingClientRect();
    this.svg.classList.remove("ef-restart");
  }

  // Every wire runs its own beat animation (cheaper than one on the whole picture); they all take their time from
  // the one clock, so a wire that appears joins in step with the others.
  alignBeats() {
    if (this.svg.classList.contains("ef-gl")) return;
    if (!this.svg.getAnimations || !this.cycleDistance) return;
    const now = document.timeline?.currentTime ?? performance.now();
    for (const a of this.svg.getAnimations({ subtree: true })) {
      if (!a.animationName?.endsWith("-beat")) continue;
      // a flow taking turns (the grid pipe, the car's cable, a battery's pipe, a shared house line) has its own count
      const turns = a.animationName === "ef-grid-beat" ? Number(a.effect?.target?.style.getPropertyValue("--ef-turns")) || 1 : 1;
      a.currentTime = (now - this.beatStart) % (turns * this.cycleDistance * 1000 / PULSE_SPEED);
    }
  }

  light(name, body, brightness) {
    const el = this.part(`ef-${name}`);
    el.style.opacity = brightness;
    if (!body || !brightness) return;
    const height = Math.sin(Math.max(0, body.altitude) * Math.PI / 180);
    this.attr(el, "transform", `translate(${skyX(body.progress)} ${125 - height * 89})`);
  }

  panelReflection(name, body, reflection) {
    this.attr(this.part(`ef-${name}-shine`), "opacity", reflection);
    const coating = this.part(`ef-${name}-coating-glint`);
    const fold = this.part(`ef-${name}-fold-glint`);
    this.attr(coating, "opacity", Math.min(1, reflection * 1.28));
    this.attr(fold, "opacity", Math.min(1, reflection * 1.10));
    if (!body || !reflection) return;
    const height = Math.sin(Math.max(0, body.altitude) * Math.PI / 180);
    const bodyX = skyX(body.progress);
    // Project the moving light onto the inclined glass, then onto the lower metal fold.
    const glintX = bodyX + 117;
    const glassY = 610 - .202 * glintX - 49 * height;
    const foldX = glintX + 42;
    const foldY = 855 - .22334 * foldX;
    this.attr(coating, "transform", `translate(${glintX} ${glassY})`);
    this.attr(fold, "transform", `translate(${foldX} ${foldY})`);
    // Follow the front array's centre line, with the solar glint just to the right of the disc.
    const solar = name === "sun";
    const x = solar ? bodyX + 10 : bodyX;
    const y = 682.55 - .215 * x - 10 * height;
    const centre = `translate(${x} ${y})`;
    const softShape = "matrix(1 -.215 .33 .52 0 0)";
    const shape = solar ? `rotate(86) scale(.67 ${.16 + .05 * height})` : softShape;
    this.attr(this.part(`ef-${name}-reflection`), "gradientTransform", `${centre} ${shape}`);
    if (solar) this.attr(this.part("ef-sun-sheen"), "gradientTransform", `${centre} ${softShape}`);
  }

  updateSky(sky, weather) {
    const { sun, moon } = sky || {};
    const day = sun ? sun.altitude >= HORIZON : true;
    if (day) this.svg.removeAttribute("data-time");
    else this.attr(this.svg, "data-time", "night");

    const visibility = (SKY_VISIBILITY[weather] || 0) * (1 - .9 * (this.storm || 0));
    const altitude = sun?.altitude ?? 90;
    this.svg.style.setProperty("--ef-darkness", 1 - smoothstep(-13, 10, altitude));
    // Christmas lights are either on or off: on once the sun is a few degrees down, like a timer switch.
    this.svg.classList.toggle("ef-xmas-lit", festiveLights(sky));
    this.svg.style.setProperty("--ef-starlight", 1 - smoothstep(-14, -5, altitude));
    const twilight = smoothstep(-13, -3, altitude) * (1 - smoothstep(-2, 8, altitude));
    this.svg.style.setProperty("--ef-twilight", twilight * visibility);
    // the dawn and dusk colours across the sky: through cloud too, fainter, and caught by the clouds themselves; little
    // in rain
    const rainy = ["drizzle", "rain", "heavy", "storm"].includes(weather);
    this.svg.style.setProperty("--ef-dusk", twilight * Math.min(1, .35 + visibility));
    const veil = weather === "clear" ? 0 : twilight * (rainy ? .35 : 1 - .5 * visibility);
    this.svg.style.setProperty("--ef-dusk-veil", veil);
    // over the drifting clouds it would be painted again with them every frame: out of the way while it is not seen
    this.attr(this.part("ef-dusk-veil"), "display", veil > .005 ? "inline" : "none");
    if (sun && twilight) this.attr(this.part("ef-twilight"), "cx", skyX(sun.progress));

    const sunlight = sun ? visibility * smoothstep(HORIZON, 4, altitude) : 0;
    const sunHeight = Math.sin(Math.max(0, altitude) * Math.PI / 180);
    this.light("sun", sun, sunlight);
    // its glare (see skies.js): warmer as it sinks; the rays, the halo and the lens's ghosts only under a clear sky
    this.sunGlare = sun && sunlight > .02 ? { x: skyX(sun.progress), y: 125 - sunHeight * 89, light: sunlight,
      warm: 1 - smoothstep(2, 24, altitude), clear: smoothstep(.5, 1, visibility) } : null;

    const fraction = moon?.illuminated ?? 0;
    const moonlightKey = () => moon ? `${Math.round(skyX(moon.progress) / 8)},${Math.round(moon.altitude / 2)}` : "";
    const moonlight = moon ? visibility * (1 - smoothstep(-6, HORIZON, altitude)) * smoothstep(HORIZON, 2, moon.altitude) : 0;
    const moonBrightness = moonlight * Math.min(1, fraction * 45);
    this.light("moon", moon, moonBrightness);
    // Both arrays reference the same glints. Repainting their gradients at every slider step is costly.
    const reflect = () => {
      this.panelReflection("sun", sun, sunlight * (.45 + .35 * sunHeight));
      this.panelReflection("moon", moon, moonlight * fraction ** 1.5 * .2);
    };
    clearTimeout(this.reflectionTimer);
    if (this.level === "low" && this.skyKey !== undefined) this.reflectionTimer = setTimeout(reflect, 400);
    else reflect();
    // The shimmer's snapshot is taken again once the sky looks different: the sun or moon a few units on, or the
    // light a step brighter or darker. Coarse enough that a live card, whose sky creeps, takes a new one about
    // every five minutes at the most; a jump in time (the lab's slider) takes one at once.
    const step = (v) => Math.round(v * 20);
    this.skyKey = [step(1 - smoothstep(-13, 10, altitude)), step(twilight * visibility), step(sunlight),
      sun && sunlight ? `${Math.round(skyX(sun.progress) / 8)},${Math.round(altitude / 2)}` : "",
      step(moonBrightness), moonBrightness ? moonlightKey() : ""].join(",");
    if (!moonBrightness) return;

    // The limb is a semicircle, and the terminator is an ellipse whose width follows the illuminated fraction.
    const r = MOON_RADIUS, terminator = r * Math.abs(1 - 2 * fraction);
    const phase = this.part("ef-moon-phase");
    this.attr(phase, "d", `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${terminator} ${r} 0 0 ${+(fraction > .5)} 0 ${-r}Z`);
    this.attr(phase, "transform", `rotate(${moon.tilt})`);
    this.attr(this.part("ef-moon-halo"), "opacity", .3 * fraction ** .65);
    const title = this.part("ef-moon-title");
    const label = `Moon, ${Math.round(fraction * 100)}% illuminated`;
    if (title.textContent !== label) title.textContent = label;
  }

  // Readings in watts: solar, home, grid (+ import, − export), battery1/battery2 { power (+ gives out, − charges), soc }.
  // weather is one of WEATHERS; sky is energySky()'s result, or null for a plain daytime sky; time (ms) is the moment
  // shown, for the seasonal decorations; temperature (°C) brings heat shimmer or frost.
  update(state) {
    if (!this.readingsIn && [state.solar, state.grid, state.home, state.battery1?.power, state.battery2?.power]
      .some((v) => !missing(v))) {
      this.readingsIn = true;
      this.showLoad();
    }
    const cfg = this.cfg, color = this.colors;
    const b1 = cfg.battery1.show ? state.battery1 || {} : {}, b2 = cfg.battery2.show ? state.battery2 || {} : {};
    const solar = cfg.solar.show ? Math.max(0, flow(state.solar)) : 0;
    const offgrid = state.offgrid ?? cfg.offgrid ?? false;
    this.svg.classList.toggle("ef-offgrid", offgrid);
    const outage = offgrid && state.gridVoltage === 0;
    this.svg.classList.toggle("ef-grid-outage", outage);
    const gridPower = offgrid ? 0 : state.grid;
    const b1w = flow(b1.power), b2w = flow(b2.power), grid = flow(gridPower);
    let home = state.home;
    // Home worked out from the others only when every part in the picture has a reading: with one sensor unavailable
    // the sum would be wrong, so home shows a dash too. The car is apart from home: what it takes (+) or gives (−)
    // is set aside first, when there is a reading for it.
    // A car with a sensor set up counts even when its reading is unavailable (then home is unknown too).
    const carIn = cfg.ev?.entity || !missing(state.ev) ? (missing(state.ev) ? null : -state.ev) : false;
    const inputs = [gridPower, cfg.solar.show && state.solar, cfg.battery1.show && b1.power, cfg.battery2.show && b2.power,
      carIn].filter((v) => v !== false);
    if (missing(home) && inputs.every((v) => !missing(v))) {
      home = Math.max(0, inputs.reduce((sum, v) => sum + v, 0));
    }
    this.text("ef-solar", kw(missing(state.solar) ? null : Math.max(0, state.solar)), !solar);
    this.text("ef-home", kw(home), !flow(home));
    this.text("ef-grid", outage ? "Grid outage" : offgrid ? "Off-grid" : kw(gridPower), !grid && !offgrid);
    // The garage is on or off in the config: on, its shutter is up and the car shows, charging or not. The EV label
    // shows whenever there is a power or charge reading for the car (0 kW still shows its charge), the garage shut
    // too: then it points at the door.
    const ev = missing(state.ev) ? 0 : flow(state.ev);
    const open = state.garage ?? cfg.garage === "open";
    this.svg.classList.toggle("ef-lights-off", state.lights === false);
    if (open !== this.svg.classList.contains("ef-garage-open") && !this.svg.classList.contains("ef-still")) {
      this.svg.classList.add("ef-garage-moving");  // drawn live while it moves (see .ef-baked)
      clearTimeout(this.garageMoving);
      this.garageMoving = setTimeout(() => {
        this.svg.classList.remove("ef-garage-moving");
        // the cable's pulses were held back while the shutter moved: the pulse layer looks again
        for (const piece of this.pulses?.pieces || []) piece.key = null;
        this.pulses?.update();
        this.alignBeats();  // the svg's own pulses, where they draw them, start in step
        this.restAgain();
      }, GARAGE_MOVES);
    }
    this.svg.classList.toggle("ef-garage-open", open);
    this.svg.classList.toggle("ef-ev-on", !(missing(state.ev) && missing(state.evSoc)));
    this.text("ef-ev", kw(state.ev), !ev);
    const evDir = this.part("ef-ev-dir"), evArrow = ev < 0 ? "▼" : "▲";  // as on the batteries: ▲ charges, ▼ gives out
    if (evDir.textContent !== evArrow) evDir.textContent = evArrow;
    this.attr(evDir, "fill-opacity", ev ? 1 : 0);  // kept in the line, so the charge doesn't jump sideways
    this.text("ef-ev-soc", missing(state.evSoc) ? "" : `${Math.round(state.evSoc)}%`, null);
    this.battery("b1", b1.power, b1.soc);
    this.battery("b2", b2.power, b2.soc);
    this.extras(state.extras || []);

    // Who feeds what (see allocateFlows): the house takes discharging batteries, V2H and the grid before solar so
    // solar goes to export and charging first.
    const evOn = !missing(state.ev) && ev !== 0;
    const { fed, exporters, toGrid, toB1, toB2, toEv } = allocateFlows(
      { solar, b1: b1w, b2: b2w, grid, ev: evOn ? ev : 0, home }, color);
    // Charging from several sources, their pulses take turns on the line, as on the grid pipe; giving power out, its
    // own colour.
    const mix = (fed) => (fed.from.length > 1 ? fed.from.map((k) => color[k]) : [fed.color]);
    // The car is like a battery: "in" charges it. Its cable shows only with the shutter up (hidden while it moves);
    // what it gives out still shows where it goes (the house, the street, a battery), the shutter down or not.
    this.turnLanes(EV_FLOWS, evOn && open && (ev > 0 ? "in" : "out"), toEv ? mix(toEv) : [false]);
    this.pulse("solar", solar && "out");
    const bWay = (w) => (w > 0 ? "out" : w < 0 && "in");
    this.line("b1", bWay(b1w), 0, null, true, false);
    this.line("b2", bWay(b2w), 0, null, true, false);
    this.turnLanes(B1_FLOWS, bWay(b1w), b1w < 0 ? mix(toB1) : [false]);
    this.turnLanes(B2_FLOWS, bWay(b2w), b2w < 0 ? mix(toB2) : [false]);
    if (grid < 0) this.gridLanes(exporters.length ? exporters.map((k) => ["out", color[k]]) : [["out", toGrid]]);
    else this.gridLanes([[grid > 0 && "in"]]);  // the grid's "in" is into the house
    // From the meter box on to the house, top to bottom: solar, battery 1, battery 2, grid, the car - one lane for
    // each that feeds it, in places -1 (above battery 1's pipe) to 2 (the lowest the box's face covers). The
    // batteries' lanes run straight through the box (battery 1 place 0, battery 2 place 1), the others stack on
    // them. With nothing feeding the house its line still shows: the grid's lane, idle.
    const count = Object.values(fed).filter(Boolean).length;
    const { places, share } = housePlaces(fed, !b1w && !!b2w);
    // Idle and one source feeding the house swap with no fade or slide, either way.
    const swap = (this.houseCount === 0 && count === 1) || (this.houseCount === 1 && count === 0);
    this.svg.classList.toggle("ef-swap", swap && !this.svg.classList.contains("ef-still"));
    this.houseCount = count;
    // Sharing: the batteries take turns on battery 1's line, battery 2's own rail hidden. Battery 2's line keeps that
    // while it fades out, so its rail does not flash up over battery 1's.
    if (share !== this.sharedHouse) {
      this.sharedHouse = share;
      this.turnStyle("h1", share ? 2 : 1, 0);
      this.restartBeats();
    }
    if (fed.b2) {
      this.turnStyle("h3", share ? 2 : 1, 1);
      this.part("ef-l-h3").classList.toggle("ef-shared", share);
    }
    this.line("h1", fed.b1 && "out", places.b1, color.b1);
    this.line("h2", fed.solar && "out", places.solar, color.solar);
    this.line("h3", fed.b2 && "out", places.b2, color.b2);
    this.line("h4", fed.grid && "out", places.grid, color.grid, count === 0);
    this.line("h5", fed.ev && "out", places.ev, color.ev);
    this.updatePulseCadence();
    this.flushBeats();
    this.alignBeats();

    // Festive decorations from 6 December to 6 January, unless switched off in the config (festive) or by a tap.
    const festive = cfg.festive !== false && christmasSeason(state.time);
    this.svg.classList.toggle("ef-christmas", festive);
    this.svg.classList.toggle("ef-xmas-off", state.decorations === false);  // fades away (see the svg)

    const weather = WEATHERS.includes(state.weather) ? state.weather : "cloudy";
    this.rawWeather = weather;
    this.attr(this.svg, "data-weather", PICTURE_WEATHER[weather]);
    this.sceneUpdate({
      festive, bulbs: festive && state.decorations !== false && state.lights !== false && festiveLights(state.sky),
      beatStart: this.beatStart, cycleDistance: this.cycleDistance,
      garage: open, ev: carIn === false && missing(state.evSoc) ? null : ev,
      evColor: rgb(toEv?.color ?? color.ev)?.map(c => c/255),
      weather, sky: state.sky || undefined, solar, grid,
      fed, home: count ? (missing(home) ? FLOW_MIN : home) : 0,
      battery1: { soc: b1.soc ?? 0, power: b1w }, battery2: { soc: b2.soc ?? 0, power: b2w }, wind: state.wind || null,
    });
    // { speed (m/s), from (degrees), gust (m/s, if given) }: leans the rain, blows the drops on the glass, drives the
    // snow and the clouds; past a gale, snow is a blizzard that hides the sun and the moon
    this.wind = state.wind || null;
    const storm = weather === "snow" ? windStorm(this.wind) : 0;
    // by what it says, not which object: a page that works the sky out afresh for every reading sends a new one each time
    const sky = state.sky ? JSON.stringify(state.sky) : "";
    if (sky !== this.lastSky || weather !== this.lastSkyWeather || storm !== this.storm) {
      this.storm = storm;
      this.updateSky(state.sky, weather);
      this.lastSky = sky;
      this.lastSkyWeather = weather;
    }
    this.temperature(state.temperature);
    // The pulses on the GPU where the browser can; otherwise the svg's own stay.
    // Made once the picture is on the page: Home Assistant sends the first readings before that, when the dashes have
    // no computed lengths, opacities or colours yet and the pulses would be measured as nothing (issue #1).
    if (this.svg.isConnected) this.updatePulses();
    // A new look (weather, heat) is judged afresh.
    const look = lookKey(this.svg);
    if (look !== this.watchedLook) { this.watchedLook = look; this.fine = 0; this.watchFrames(); }

    this.mirrorLabels();  // the labels take the root's classes now, before the layout below
    this.alignLabels();  // the readings changed the labels' widths
    if (this.svg.classList.contains("ef-swap")) {
      this.svg.getBoundingClientRect();  // the house lines swapped with transitions off
      this.svg.classList.remove("ef-swap");
    }
    if (this.svg.classList.contains("ef-still")) {
      this.svg.getBoundingClientRect();  // lays the lanes out where they are before transitions are switched on
      this.svg.classList.remove("ef-still");
    }
    this.mirrorLabels();
    this.restAgain();
  }

  updatePulses() {
    if (this.scene) {  // the scene draws its own
      this.pulses?.destroy();
      this.pulses = null;
      return;
    }
    if (!this.pulses && typeof WebGLRenderingContext === "function") {
      this.svg.classList.remove("ef-no-gl");
      this.syncFallbackDashes();
      this.pulses = new PulseRenderer(this);
    }
    this.svg.classList.toggle("ef-no-gl", !this.pulses || !!this.pulses.failed);
    this.syncFallbackDashes();
    this.pulses?.update();
  }

  // Animations started while the picture rests (by readings, or by a timer below once a slide is over) pause too.
  restAgain() {
    if (!this.pulsesRun()) this.syncAnimations(true);
  }

  // Home's other loads (pool, A/C...), listed above its label: [{ name, power (W), entity }]. A load drawing less than
  // FLOW_MIN folds away and unfolds again when it starts (an unavailable one stays, with a dash). More than EXTRA_ROWS
  // scroll; scrolling past either end goes on to the page. The edge with more rows beyond it fades out.
  extras(list) {
    const box = this.part("ef-extras"), rows = box.firstElementChild;
    const key = JSON.stringify(list.map((e) => [e.name, e.entity || ""]));
    const fresh = key !== this.extrasKey;
    if (fresh) {
      this.extrasKey = key;
      rows.replaceChildren(...list.map((e) => {
        const row = document.createElement("div"), name = document.createElement("span"), value = document.createElement("span");
        row.className = "ef-extra";
        if (e.entity) row.dataset.entity = e.entity;
        name.className = "ef-extra-name";
        name.textContent = String(e.name ?? "").toUpperCase();
        name.title = String(e.name ?? "");
        value.className = "ef-extra-val";
        row.append(name, value);
        return row;
      }));
      const height = Math.min(list.length, EXTRA_ROWS) * EXTRA_ROW;
      this.attr(box, "y", EXTRA_BOTTOM - height);
      this.attr(box, "height", height);
      if (list.length) box.removeAttribute("display");
      else box.setAttribute("display", "none");
      if (!this.extrasScroll) {
        this.extrasScroll = () => this.fadeExtras();
        rows.addEventListener("scroll", this.extrasScroll, { passive: true });
        rows.addEventListener("transitionend", this.extrasScroll);
        this.scrollExtrasBy(rows);
      }
    }
    list.forEach((e, i) => {
      const value = rows.children[i].lastElementChild, text = kw(e.power);
      if (value.textContent !== text) value.textContent = text;
      rows.children[i].classList.toggle("ef-extra-off", !missing(e.power) && !flow(e.power));
    });
    // New rows start folded or not, with no animation: nothing above reads the layout before this.
    if (fresh) rows.scrollTop = 0;
    this.fadeExtras();
  }

  // The list is overflow:hidden (Safari draws nothing of a natively scrolling foreignObject), so wheel and touch move
  // it here. At an end the gesture goes on to the page; a touch settles on a whole row.
  scrollExtrasBy(rows) {
    const room = (dy) => dy < 0 ? rows.scrollTop > 0 : rows.scrollTop < rows.scrollHeight - rows.clientHeight - 1;
    const units = () => rows.clientHeight / (rows.getBoundingClientRect().height || rows.clientHeight || 1);
    rows.addEventListener("wheel", (e) => {
      const dy = e.deltaY * (e.deltaMode === 1 ? EXTRA_ROW : 1);
      if (!dy || !room(dy)) return;
      e.preventDefault();
      rows.scrollTop += dy * units();
    }, { passive: false });
    let lastY = null;
    rows.addEventListener("touchstart", (e) => { lastY = e.touches[0].clientY; }, { passive: true });
    rows.addEventListener("touchmove", (e) => {
      if (lastY === null) return;
      const y = e.touches[0].clientY, dy = lastY - y;
      if (!room(dy)) { lastY = null; return; }  // the rest of this touch scrolls the page
      e.preventDefault();
      lastY = y;
      rows.scrollTop += dy * units();
    }, { passive: false });
    rows.addEventListener("touchend", () => {
      lastY = null;
      rows.scrollTo?.({ top: Math.round(rows.scrollTop / EXTRA_ROW) * EXTRA_ROW, behavior: "smooth" });
    }, { passive: true });
  }

  fadeExtras() {
    const rows = this.part("ef-extras").firstElementChild;
    // The row cut by an edge with more beyond it fades (a mask did this, which Safari cannot draw in a foreignObject).
    // Measured on screen from the rows that are there: Safari loses a positioned list in a foreignObject (no offsetTop
    // to count from), and the folded rows' slide adds scroll room below that holds nothing.
    const box = rows.getBoundingClientRect();
    const shown = [...rows.children].map((row) => ({ row, r: row.getBoundingClientRect() })).filter((x) => x.r.height > 1);
    const above = shown.length > 0 && shown[0].r.top < box.top - 1;
    const below = shown.length > 0 && shown[shown.length - 1].r.bottom > box.bottom + 1;
    for (const row of rows.children) row.classList.remove("ef-extra-edge");
    for (const { row, r } of shown) {
      if ((above && r.top < box.top - 1) || (below && r.bottom > box.bottom + 1)) row.classList.add("ef-extra-edge");
    }
  }

  // Air temperature in °C, or nothing. The shimmer grows a little stronger with the heat.
  temperature(celsius) {
    this.celsius = celsius;
    const hot = !missing(celsius) && celsius > HOT && LEVELS[this.level].shimmer && !matchMedia(REDUCED_MOTION).matches && !this.scene;
    this.svg.classList.toggle("ef-hot", hot);
    const frost = missing(celsius) ? 0 : Math.max(0, Math.min(1, (FROST_START - celsius) / (FROST_START - FROST_FULL)));
    this.svg.classList.toggle("ef-frosty", frost > 0);
    // on the frost's own parts, not the root: a custom property on the root restyles every element of the picture
    const level = frost.toFixed(2);
    if (level !== this.frostShown) {
      this.frostShown = level;
      this.frostParts ??= [...this.svg.querySelectorAll(".ef-frost")];
      for (const el of this.frostParts) el.style.setProperty("--ef-frost", level);
    }
    this.frostLevel = frost;
    if (hot) {
      this.shimmer ??= new HeatShimmer(this.svg, this);
      this.shimmer.show(Math.min(8, 3 + (celsius - HOT) * .4));
    } else {
      this.shimmer?.hide();
    }
    this.winter();
    this.skies();
  }

  // Snow on the GPU on Medium and High (Low keeps the svg's still flakes), and frost on the glass at every level: it
  // is drawn once and costs nothing while the picture moves (see winter.js).
  winter() {
    if (!this.svg.isConnected) return;
    const fancy = this.level !== "low";
    const snowing = fancy && this.svg.getAttribute("data-weather") === "snow";
    if (!fancy && this.snow) this.snowGone();
    if (snowing && !this.snow && !this.snowFailed && typeof WebGLRenderingContext === "function") {
      const snow = new WinterSnow(this);
      if (snow.failed) this.snowFailed = true;
      else this.snow = snow;
    }
    this.snow?.show(snowing, this.level, this.wind);
    this.sceneUpdate({ snowfall: this.snow && snowing ? 0 : 1 });
    // the svg's own flakes stop (and their animations with them) while the canvas draws the snow
    this.svg.classList.toggle("ef-gl-snow", !!this.snow && snowing);
    // past a gale, the blown snow of a blizzard under the flakes
    const blowing = !!this.snow && snowing && windStorm(this.wind) > 0;
    if (!fancy && this.blizzard) this.blizzardGone();
    if (blowing && !this.blizzard && !this.blizzardFailed) {
      const blizzard = new Blizzard(this);
      if (blizzard.failed) this.blizzardFailed = true;
      else this.blizzard = blizzard;
    }
    this.blizzard?.show(blowing, this.level, this.wind);
    const frost = this.frostLevel || 0;
    if (frost > 0 && !this.glass) this.glass = new GlassFrost(this);
    this.glass?.show(frost);
  }

  // The snow has faded away: its GPU context goes with it.
  snowGone() {
    this.snow?.destroy();
    this.snow = null;
    this.svg.classList.remove("ef-gl-snow");
  }

  // The blizzard's blown snow has faded away, or the GPU took its context back (then none again).
  blizzardGone() { this.blizzard?.destroy(); this.blizzard = null; }
  blizzardLost() { this.blizzard = null; this.blizzardFailed = true; }

  // The GPU took the snow's context back: the svg's flakes again, for good.
  snowLost() {
    this.snow = null;
    this.snowFailed = true;
    this.svg.classList.remove("ef-gl-snow");
  }

  // Clouds, rain and the sun's glare on the GPU (see skies.js): the clouds at every level (held still on Low, as the
  // svg's are), the rain and the glare on Medium and High only: Low keeps the svg's still streaks and its plain sun.
  // The glare is drawn once and held still.
  skies() {
    if (!this.svg.isConnected) return;
    const weather = this.svg.getAttribute("data-weather"), gl = typeof WebGLRenderingContext === "function";
    const cloudy = weather !== "clear" && !this.scene;  // the scene has clouds, rain and a Sun of its own
    if (cloudy && !this.clouds && !this.cloudsFailed && gl) {
      const clouds = new CloudSky(this);
      if (clouds.failed) this.cloudsFailed = true;
      else this.clouds = clouds;
    }
    this.clouds?.show(cloudy, this.level, this.lastSkyWeather, this.wind);
    // the svg's own clouds go (and their drift with them) while the canvas draws the sky's
    this.svg.classList.toggle("ef-gl-clouds", !!this.clouds && cloudy);
    const raining = this.level !== "low" && ["drizzle", "rain", "heavy", "storm"].includes(weather) && !this.scene;
    if (this.level === "low" && this.rain) this.rainGone();
    if (raining && !this.rain && !this.rainFailed && gl) {
      const rain = new RainFall(this);
      if (rain.failed) this.rainFailed = true;
      else this.rain = rain;
    }
    this.rain?.show(raining, this.level, weather, this.wind);
    this.svg.classList.toggle("ef-gl-rain", !!this.rain && raining);
    // Low gets none of it: no canvas, no context, nothing held in memory
    const sun = this.level === "low" || this.scene ? null : this.sunGlare;
    if (this.level === "low" && this.glare) this.glareGone();
    if (sun && !this.glare && !this.glareFailed && gl) {
      const glare = new SunGlare(this);
      if (glare.failed) this.glareFailed = true;
      else this.glare = glare;
    }
    this.glare?.show(!!sun, this.level, sun);
    // drops on the glass in heavy rain, on High only; over the 3D scene in any rain but drizzle, on Medium too
    const drops = this.scene ? this.level !== "low" && ["rain", "heavy", "storm"].includes(weather)
      : this.level === "high" && (weather === "heavy" || weather === "storm");
    if (drops && !this.drops && !this.dropsFailed && gl) {
      const layer = new GlassDrops(this);
      if (layer.failed) this.dropsFailed = true;
      else this.drops = layer;
    }
    this.drops?.show(drops, this.level, this.scene ? this.rawWeather : weather, this.wind);
  }

  // A GPU layer has faded away: its context goes with it. Or the GPU took it back: the svg's own weather, for good.
  cloudsGone() { this.clouds?.destroy(); this.clouds = null; this.svg.classList.remove("ef-gl-clouds"); }
  cloudsLost() { this.clouds = null; this.cloudsFailed = true; this.svg.classList.remove("ef-gl-clouds"); }
  rainGone() { this.rain?.destroy(); this.rain = null; this.svg.classList.remove("ef-gl-rain"); }
  rainLost() { this.rain = null; this.rainFailed = true; this.svg.classList.remove("ef-gl-rain"); }
  glareGone() { this.glare?.destroy(); this.glare = null; }
  glareLost() { this.glare = null; this.glareFailed = true; }
  dropsGone() { this.drops?.destroy(); this.drops = null; }
  dropsLost() { this.drops = null; this.dropsFailed = true; }

  // A layer over the picture lined up with its drawing area (see fitCanvas).
  fit(el, cap, maxWidth, part) { return fitCanvas(el, this.svg, cap, maxWidth, part); }

  // Layers over the picture, in order: the pulses' canvas, the clouds (depth .5), the sun's glare (.6), a blizzard's
  // blown snow (.9), the snow and rain (depth 1), the drops on the glass (1.5), the frost on the glass (depth 2) and
  // the labels over everything (3).
  overlay(el, depth) {
    positioned(this.svg.parentNode);
    positioned(this.svg);
    el.dataset.efDepth = depth;
    let after = this.pulses?.canvas?.isConnected ? this.pulses.canvas : this.svg;
    for (let next = after.nextElementSibling; next && Number(next.dataset?.efDepth) < depth; next = next.nextElementSibling) after = next;
    after.after(el);
  }

  restWhenUnseen() {
    const wasPaused = this.paused;
    this.paused = !this.seen || document.hidden || !!this.suspended;
    this.syncAnimations();
    this.shimmer?.sync();
    this.pulses?.sync();
    this.snow?.sync();
    this.blizzard?.sync();
    this.clouds?.sync();
    this.rain?.sync();
    this.glare?.sync();
    this.drops?.sync();
    this.watchFrames();
    this.alignBeats();
    if (wasPaused && !this.paused) this.onVisible?.();
  }

  // What the shimmer snapshot shows: the look of the still parts and the sky. What stays live over the snapshot
  // (garage, shutter, lights, lanes) is left out, so a tap on the shutter or the window takes no new one.
  shimmerLook() {
    return [...this.svg.classList].filter((c) => !TRANSIENT.has(c) && !LIVE_OVER_SHIMMER.has(c)).join(" ")
      + "|" + this.svg.getAttribute("data-weather") + "|" + this.svg.getAttribute("data-time");
  }
}

// Custom details popups for <energy-flow-card>: an energy-app layout with dual synchronized charts
// (Power + Charge Level / Voltage), kWh KPIs, collapsible Energy Flow breakdown, Weather + PVWatts Solar
// forecast day pages, and a floating bottom navigation pill to switch parts seamlessly.

const POPUP_BUCKET_S = 300;
const POPUP_PERIODS = {
  Day: { bucket: 300 },
  Week: { bucket: 3600, parts: 7, statPeriod: "hour" },
  Month: { bucket: 14400, ticks: [7, 14, 21], statPeriod: "hour" },
  Year: { bucket: 86400, parts: 12, statPeriod: "day" },
};
const POPUP_PERIOD_NAMES = Object.keys(POPUP_PERIODS);
const POPUP_UNIT = { w: 1, kw: 1000, mw: 1e6 };
const POPUP_VOLT = { v: 1, mv: 0.001, kv: 1000 };
const POPUP_COLLAPSED_KEY = "energy-flow-card.popup.collapsed";

function loadCollapsed() {
  try {
    const raw = JSON.parse(localStorage.getItem(POPUP_COLLAPSED_KEY) || "[]");
    return new Set(Array.isArray(raw) ? raw.filter((v) => typeof v === "string") : []);
  } catch {
    return new Set();
  }
}

function saveCollapsed(set) {
  try {
    localStorage.setItem(POPUP_COLLAPSED_KEY, JSON.stringify([...set]));
  } catch { /* private mode / storage full */ }
}

const popEsc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function fmtPopupPower(w) {
  if (w === null || w === undefined || !Number.isFinite(w)) return "–";
  return Math.abs(w) >= 1000 ? `${(w / 1000).toFixed(2)} kW` : `${Math.round(w)} W`;
}

// Resolve "auto" | "12" | "24" into boolean hour12.
function resolveHour12(timeFormat, hass) {
  if (timeFormat === "12") return true;
  if (timeFormat === "24") return false;
  const haFmt = hass?.locale?.time_format;
  if (haFmt === "12") return true;
  if (haFmt === "24") return false;
  try {
    return !!new Intl.DateTimeFormat([], { hour: "numeric" }).resolvedOptions().hour12;
  } catch {
    return false;
  }
}

function fmtPopupClock(tsSec, hour12) {
  const d = new Date(tsSec * 1000);
  if (hour12) {
    const h = d.getHours(), m = String(d.getMinutes()).padStart(2, "0");
    return `${h % 12 || 12}:${m} ${h < 12 ? "AM" : "PM"}`;
  }
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function fmtPopupHourTick(tsMs, hour12) {
  const h = new Date(tsMs).getHours();
  if (hour12) return `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
  return String(h).padStart(2, "0");
}

function fmtPopupHm(hmStr, hour12, compactZero = false) {
  if (!hmStr) return "";
  const [h, m] = String(hmStr).split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hmStr;
  if (!hour12) return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  const ap = h < 12 ? "AM" : "PM";
  const hr = h % 12 || 12;
  return compactZero && m === 0 ? `${hr} ${ap}` : `${hr}:${String(m).padStart(2, "0")} ${ap}`;
}

// ---------- Home Assistant history & statistics resampling ----------
function parseHaEventTime(ev) {
  if (typeof ev.lu === "number") return ev.lu;
  if (typeof ev.lc === "number") return ev.lc;
  const s = ev.last_updated || ev.last_changed;
  return s ? Date.parse(s) / 1000 : NaN;
}

function parseHaEventVal(ev, scale, kind) {
  const raw = ev.s ?? ev.state;
  if (raw === null || raw === undefined) return null;
  const v = parseFloat(raw);
  if (!Number.isFinite(v)) return null;
  if (kind === "tempF") return ((v - 32) * 5) / 9;
  return v * scale;
}

function resampleHaDay(events, startSec, endSec, nowSec, { scale = 1, kind = "raw", invert = false, abs = false } = {}) {
  const limit = Math.min(endSec, nowSec);
  if (!events?.length || limit <= startSec) return [];
  const parsed = [];
  for (const ev of events) {
    const t = parseHaEventTime(ev);
    if (!Number.isFinite(t)) continue;
    parsed.push([t, parseHaEventVal(ev, scale, kind)]);
  }
  if (!parsed.length) return [];
  parsed.sort((a, b) => a[0] - b[0]);

  const out = [];
  let idx = 0;
  let curVal = null;
  while (idx < parsed.length && parsed[idx][0] <= startSec) {
    curVal = parsed[idx][1];
    idx++;
  }
  for (let b = startSec; b < limit; b += POPUP_BUCKET_S) {
    const bEnd = Math.min(b + POPUP_BUCKET_S, limit);
    let t = b, sum = 0, dur = 0;
    while (idx < parsed.length && parsed[idx][0] < bEnd) {
      const [et, ev] = parsed[idx];
      if (curVal !== null && et > t) { sum += curVal * (et - t); dur += et - t; }
      curVal = ev;
      t = et;
      idx++;
    }
    if (curVal !== null && bEnd > t) { sum += curVal * (bEnd - t); dur += bEnd - t; }
    if (dur > 0) {
      let val = sum / dur;
      if (invert) val = -val;
      if (abs) val = Math.abs(val);
      out.push([b, val]);
    }
  }
  return out;
}

function combineDayPairs(plusRows, minusRows, invert) {
  const map = new Map();
  for (const [t, v] of plusRows) map.set(t, [v, 0]);
  for (const [t, v] of minusRows) {
    const prev = map.get(t);
    if (prev) prev[1] = v; else map.set(t, [0, v]);
  }
  return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([t, [p, m]]) => [t, invert ? m - p : p - m]);
}

function bucketOverviewRows(rows, startSec, bucketSec) {
  const bins = new Map();
  for (const [t, v] of rows) {
    const slot = Math.floor((t - startSec) / bucketSec);
    if (slot < 0) continue;
    const b = bins.get(slot);
    if (b) { b[0] = Math.min(b[0], v); b[1] = Math.max(b[1], v); b[2] += v; b[3] += 1; }
    else bins.set(slot, [v, v, v, 1]);
  }
  const slots = [...bins.keys()].sort((a, b) => a - b);
  return {
    line: slots.map((s) => [startSec + s * bucketSec, bins.get(s)[0], bins.get(s)[1]]),
    averages: slots.map((s) => [startSec + s * bucketSec, bins.get(s)[2] / bins.get(s)[3]]),
  };
}

function entityScale(hass, entityId, kind) {
  const unit = String(hass?.states?.[entityId]?.attributes?.unit_of_measurement || "").trim();
  if (kind === "power") return { scale: POPUP_UNIT[unit.toLowerCase()] ?? 1, kind: "raw" };
  if (kind === "voltage") return { scale: POPUP_VOLT[unit.toLowerCase()] ?? 1, kind: "raw" };
  if (kind === "temp") return { scale: 1, kind: /F/i.test(unit) ? "tempF" : "raw" };
  return { scale: 1, kind: "raw" };
}

function parseStatTs(v) {
  if (typeof v === "number") return v > 1e12 ? Math.round(v / 1000) : Math.round(v);
  return Math.round(Date.parse(v) / 1000);
}

function mergeAheadPoints(line, averages, aheadPts, startSec, endSec, bucketSec, isOverview, nowSec, isSolar = false) {
  if (!aheadPts?.length) return { line, averages, cut: null };
  const cut = Math.floor(nowSec / 300) * 300 + 300;
  let loT = Math.max(Math.round(startSec), cut);
  if (!isOverview && line.length) loT = Math.max(loT, Math.round(line[line.length - 1][0]) + 300);
  loT = Math.max(loT, Math.ceil(aheadPts[0][0] / 300) * 300);
  const lastAhead = aheadPts[aheadPts.length - 1][0];
  const hiT = Math.min(Math.round(endSec), lastAhead + 1);
  if (loT >= hiT) return { line, averages, cut: null };

  const grid = [];
  let k = 0;
  for (let t = loT; t < hiT; t += 300) {
    while (k < aheadPts.length && aheadPts[k][0] <= t) k++;
    if (k === 0) continue;
    const [t0, v0] = aheadPts[k - 1];
    const v = k >= aheadPts.length ? v0 : v0 + ((aheadPts[k][1] - v0) * (t - t0)) / (aheadPts[k][0] - t0);
    grid.push([t, isSolar ? Math.round(v) : Math.round(v * 10) / 10]);
  }
  if (!grid.length) return { line, averages, cut: null };
  const firstCut = grid[0][0];
  if (!isOverview) return { line: [...line, ...grid], averages, cut: firstCut };
  const bins = new Map();
  const meanMap = new Map(averages.map(([ts, m]) => [Math.round(ts), m]));
  for (const [ts, lo, hi] of line) {
    const slot = Math.floor((ts - startSec) / bucketSec);
    const have = Math.max(1, Math.floor((Math.min(cut, ts + bucketSec) - ts) / 300));
    const m = meanMap.get(Math.round(ts)) ?? (lo + hi) / 2;
    bins.set(slot, [lo, hi, m * have, have]);
  }
  for (const [t, v] of grid) {
    const slot = Math.floor((t - startSec) / bucketSec);
    if (slot < 0) continue;
    const b = bins.get(slot);
    if (b) { b[0] = Math.min(b[0], v); b[1] = Math.max(b[1], v); b[2] += v; b[3] += 1; }
    else bins.set(slot, [v, v, v, 1]);
  }
  const slots = [...bins.keys()].sort((a, b) => a - b);
  return {
    line: slots.map((s) => [startSec + s * bucketSec, bins.get(s)[0], bins.get(s)[1]]),
    averages: slots.map((s) => [startSec + s * bucketSec, bins.get(s)[2] / bins.get(s)[3]]),
    cut: firstCut,
  };
}

// Smooth monotonic cubic spline (Fritsch-Carlson).
function smoothPath(p) {
  if (p.length < 2) return "";
  const n = p.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  m.push(d[0]);
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  m.push(d[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  let path = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = (p[i + 1][0] - p[i][0]) / 3;
    path += `C${(p[i][0] + h).toFixed(1)},${(p[i][1] + m[i] * h).toFixed(1)} ${(p[i + 1][0] - h).toFixed(1)},${(p[i + 1][1] - m[i + 1] * h).toFixed(1)} ${p[i + 1][0].toFixed(1)},${p[i + 1][1].toFixed(1)}`;
  }
  return path;
}

// Clean round grid ticks (e.g. 3 kW, 0, 3, 6 or 500 W, 0, 500) for a clean chart.
function nicePowerScale(values, signed) {
  let maxPos = 0, maxNeg = 0;
  for (const v of values) {
    if (v > maxPos) maxPos = v;
    if (v < 0 && -v > maxNeg) maxNeg = -v;
  }
  const peak = Math.max(maxPos, signed ? maxNeg : 0, 100);
  const steps = [100, 200, 250, 500, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 10000, 20000];
  const step = steps.find((s) => (Math.ceil(maxPos / s) + (signed ? Math.ceil(maxNeg / s) : 0)) <= 4) || 25000;
  let hi = Math.max(step, Math.ceil((maxPos * 1.08) / step) * step);
  let lo = signed ? -Math.max(maxNeg > 0 ? step : 0, Math.ceil((maxNeg * 1.08) / step) * step) : 0;
  if (signed && lo === 0 && maxPos === 0) { hi = step; lo = -step; }
  const ticks = [];
  for (let v = lo; v <= hi + 0.1; v += step) ticks.push(Math.round(v));
  const useKw = Math.max(hi, -lo) >= 1000;
  const fmtTick = (v, isTop) => {
    if (v === 0) return "0";
    const mag = Math.abs(v);
    if (useKw) {
      const kw = mag / 1000;
      const num = Number.isInteger(kw) ? String(kw) : kw.toFixed(1);
      return isTop ? `${num} kW` : num;
    }
    return isTop ? `${mag} W` : String(mag);
  };
  return { lo, hi, ticks, fmtTick };
}

// ---------- SVG Icons ----------
const POP_WX_CLOUD = '<path d="M7 15h10a4 4 0 0 0 0-8h-.3A6 6 0 0 0 5.2 9.3 3 3 0 0 0 7 15Z"/>';
const POP_WX_SUN = '<g class="wx-sun"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></g>';
const POP_WX_MOON = '<path class="wx-moon" d="M19.5 14.2A7.5 7.5 0 0 1 9.8 4.5a7.5 7.5 0 1 0 9.7 9.7Z"/>';
const POP_WX_SMALL_SUN = '<g class="wx-sun"><circle cx="8" cy="7.5" r="2.6"/><path d="M8 2.2v1.1M2.7 7.5h1.1M4.3 3.8l.8.8M11.7 3.8l-.8.8"/></g>';
const POP_WX_SMALL_MOON = '<path class="wx-moon" d="M11 7.4A4.2 4.2 0 0 1 5.6 2a4.2 4.2 0 1 0 5.4 5.4Z"/>';
const POP_WX_BELOW = {
  drizzle: '<path class="wx-drop" d="M8 18.5v1.5M12 19v1.5M16 18.5v1.5"/>',
  "rain-light": '<path class="wx-drop" d="M10 18.2 9.2 20.4M14.6 18.2 13.8 20.4"/>',
  rain: '<path class="wx-drop" d="M8.5 18 7 21.5M12.5 18 11 21.5M16.5 18 15 21.5"/>',
  "rain-heavy": '<path class="wx-drop" d="M7.6 17.6 5.6 22.2M11.1 17.6 9.1 22.2M14.6 17.6 12.6 22.2M18.1 17.6 16.1 22.2"/>',
  sleet: '<path class="wx-drop" d="M8.5 18 7 21.5M16.5 18 15 21.5"/><path class="wx-snow" d="M12 19.5h0"/>',
  snow: '<path class="wx-snow" d="M8 18.5h0M12 18.5h0M16 18.5h0M10 21.5h0M14 21.5h0"/>',
  thunder: '<path class="wx-bolt" d="m13 16-2.5 3.2h3L11 22.5"/>',
};
const POP_IC = {
  back: '<svg class="pop-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
  next: '<svg class="pop-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
  chevUp: '<svg class="pop-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 14 6-6 6 6"/></svg>',
  chevDown: '<svg class="pop-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 10 6 6 6-6"/></svg>',
  dots: '<svg class="pop-ic pop-ic-fill" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>',
  up: '<svg class="pop-ic-sm" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3M4.5 6.5 8 3l3.5 3.5"/></svg>',
  down: '<svg class="pop-ic-sm" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M4.5 9.5 8 13l3.5-3.5"/></svg>',
  home: '<svg class="pop-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/></svg>',
  battery: '<svg class="pop-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4" width="12" height="16" rx="2.2"/><path d="M13 7.8 9.8 12.2h4.4L11 16.2"/></svg>',
  solar: '<svg class="pop-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v2M6.3 5.3l1.4 1.4M17.7 5.3l-1.4 1.4M9 11a3 3 0 0 1 6 0"/><path d="M4 19h16l-2-7H6zM9 12l-1 7M15 12l1 7M5.5 15.5h13"/></svg>',
  grid: '<svg class="pop-ic" viewBox="0 0 24 24" style="stroke-width:1.6" aria-hidden="true"><path d="M7 21 10.3 7.5 12 3 13.7 7.5 17 21M6.5 7.5h11M6.5 7.5 10.9 5.3M17.5 7.5 13.1 5.3M4.5 12h15M4.5 12 9.7 9.6M19.5 12 14.3 9.6M9.2 12 16.2 19.5M14.8 12 7.8 19.5"/></svg>',
  ev: '<svg class="pop-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15v-2.5L7.5 7h9L19 12.5V15m-14 0h14m-14 0v2.5a1 1 0 0 0 1 1h1.5a1 1 0 0 0 1-1V16m9 0v1.5a1 1 0 0 0 1 1H18a1 1 0 0 0 1-1V15"/><circle cx="7.5" cy="13" r=".9"/><circle cx="16.5" cy="13" r=".9"/></svg>',
  weather: '<svg class="pop-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18h10a4 4 0 0 0 0-8h-.3A5.5 5.5 0 0 0 6 11.4 3.2 3.2 0 0 0 7 18Z"/></svg>',
};

function wxIconSvg(icon, day = true) {
  let body;
  if (icon === "clear") body = day ? POP_WX_SUN : POP_WX_MOON;
  else if (icon === "partly") body = `${day ? POP_WX_SMALL_SUN : POP_WX_SMALL_MOON}<g transform="translate(2.5 4) scale(.85)">${POP_WX_CLOUD}</g>`;
  else if (icon === "fog") body = '<path d="M7 13h10a4 4 0 0 0 0-8h-.3A6 6 0 0 0 5.2 7.3 3 3 0 0 0 7 13Z"/><path class="wx-fog" d="M4 17h16M6 20.5h12"/>';
  else if (icon === "cloud") body = `<g transform="translate(0 2.5)">${POP_WX_CLOUD}</g>`;
  else body = POP_WX_CLOUD + (POP_WX_BELOW[icon] || "");
  return `<svg class="wx-ic" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
}

// ---------- CSS ----------
const POPUP_CSS = `
dialog.ef-dialog {
  --bg: #0c0e11; --surface: #131518; --surface-2: #1c1f24; --border: #25282f;
  --text: #f1f2f4; --muted: #8a8f98; --accent: #3f7ae6; --on: #3cc485; --on-soft: #163526;
  --heat: #f38a3a; --sun: #f5b942; --attention: #f5b14c; --heat-soft: #3d2816;
  --danger: #ef6b6b; --danger-soft: #3d1f1f; --track: #343942;
  --pill-bg: #1d2026; --pill-border: rgba(255, 255, 255, .1);
  --pill-shadow: 0 12px 32px rgba(0, 0, 0, .72), 0 4px 12px rgba(0, 0, 0, .55), 0 1px 0 rgba(255, 255, 255, .06) inset;
  --dock-fade: linear-gradient(to bottom, rgba(19, 21, 24, 0) 0%, rgba(19, 21, 24, .82) 45%, #131518 100%);
  color-scheme: dark;
  margin: auto; padding: 0; border: 0; background: transparent; color: var(--text);
  width: min(470px, calc(100vw - 16px)); max-width: calc(100vw - 16px);
  max-height: calc(100dvh - 16px); overflow: visible;
  font: 15px/1.45 var(--paper-font-body1_-_font-family, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  -webkit-tap-highlight-color: transparent; touch-action: manipulation;
}
dialog.ef-dialog.wide { width: min(620px, calc(100vw - 16px)); }
dialog.ef-dialog.light {
  --bg: #eef0f4; --surface: #f8f9fb; --surface-2: #eaedf2; --border: #dfe3ea;
  --text: #14171c; --muted: #5d6470; --accent: #1f5fd0; --on: #0f7b6c; --on-soft: #d7efe9;
  --heat: #e3701a; --sun: #d98a00; --attention: #8a4b00; --heat-soft: #fde9d7;
  --danger: #c93b3b; --danger-soft: #fbe3e3; --track: #b8bfc9;
  --pill-bg: #ffffff; --pill-border: rgba(0, 0, 0, .1);
  --pill-shadow: 0 12px 28px rgba(15, 20, 30, .2), 0 4px 10px rgba(15, 20, 30, .12);
  --dock-fade: linear-gradient(to bottom, rgba(248, 249, 251, 0) 0%, rgba(248, 249, 251, .84) 45%, #f8f9fb 100%);
  color-scheme: light;
}
dialog.ef-dialog::backdrop {
  background: rgba(6, 8, 12, .62);
  touch-action: none;
  animation: ef-bd-in .12s ease-out forwards;
}
dialog.ef-dialog.closing::backdrop, dialog.ef-dialog.folding::backdrop {
  animation: ef-bd-out .1s ease-in forwards;
}
dialog.ef-dialog { overscroll-behavior: contain; }
/* Shown as a popover (see show()) the backdrop lets taps through to the page: this takes them, as the dialog itself. */
dialog.ef-dialog::before { content: ""; position: fixed; inset: 0; touch-action: none; }
dialog.ef-dialog * { box-sizing: border-box; }
dialog.ef-dialog button, dialog.ef-dialog select { font: inherit; color: inherit; touch-action: manipulation; }
.wx-ic, .pop-ic, .pop-ic-sm, .wx-dv-go svg { fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
.pop-ic-fill { fill: currentColor; stroke: none; }
.pop-ic { display: block; width: 20px; height: 20px; }
.pop-ic-sm { display: inline-block; width: 14px; height: 14px; vertical-align: -2px; }
.muted { color: var(--muted); }

.ef-sheet {
  position: relative; display: flex; flex-direction: column;
  max-height: calc(100dvh - 16px);
  background: var(--surface); border: 1px solid var(--border); border-radius: 24px;
  box-shadow: 0 20px 56px rgba(0, 0, 0, .42); overflow: hidden;
  will-change: transform, opacity;
  animation: ef-sd-rise .13s cubic-bezier(.2, .9, .3, 1);
}
dialog.ef-dialog.closing .ef-sheet {
  animation: ef-sd-fall .1s cubic-bezier(.4, 0, 1, 1) forwards;
  pointer-events: none;
}
.ef-grab { display: none; }

/* Top bar */
.ef-topbar {
  display: grid; grid-template-columns: 40px 1fr 40px; align-items: center;
  padding: 12px 14px 6px; flex: none; touch-action: none;
}
.ef-topbar h3 {
  margin: 0; text-align: center; font-size: 17px; font-weight: 650; letter-spacing: -.01em;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ef-top-btn {
  display: grid; place-items: center; width: 36px; height: 36px; padding: 0; border: 0;
  border-radius: 50%; background: transparent; color: var(--text); cursor: pointer;
}
@media (hover: hover) { .ef-top-btn:hover { background: var(--surface-2); } }
.ef-top-btn[hidden] { visibility: hidden; display: grid !important; }

.ef-sheet-body {
  display: grid; grid-template-columns: minmax(0, 1fr); grid-auto-rows: max-content; gap: 16px; align-content: start;
  padding: 4px 18px 86px; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: none;
  will-change: transform, opacity;
}
.ef-sheet-body.scrubbing { overflow-y: hidden; touch-action: none; }
.ef-sheet-body::-webkit-scrollbar { display: none; }

/* Period bar + KPI row */
.ef-period-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.ef-date-nav { display: flex; align-items: center; gap: 2px; min-width: 0; }
.ef-date-nav button {
  display: grid; place-items: center; width: 28px; height: 28px; padding: 0; border: 0;
  border-radius: 50%; background: transparent; color: var(--muted); cursor: pointer;
}
.ef-date-nav button:disabled { opacity: .25; cursor: default; }
@media (hover: hover) { .ef-date-nav button:not(:disabled):hover { background: var(--surface-2); color: var(--text); } }
.ef-date-title { font-size: 20px; font-weight: 650; letter-spacing: -.02em; white-space: nowrap; padding: 0 2px; }
.ef-period-wrap {
  position: relative; display: inline-flex; align-items: center;
  border: 1px solid var(--border); border-radius: 10px; background: var(--surface-2);
}
.ef-period-select {
  appearance: none; -webkit-appearance: none; border: 0; background: transparent;
  padding: 6px 30px 6px 12px; font-size: 13px; font-weight: 600; cursor: pointer; outline: none;
}
.ef-period-select option { background: var(--surface); color: var(--text); }
.ef-period-wrap .pop-ic { position: absolute; right: 8px; width: 15px; height: 15px; pointer-events: none; color: var(--muted); }

.ef-kpis { display: flex; flex-wrap: wrap; gap: 12px 32px; align-items: flex-end; min-height: 52px; }
.ef-kpi { display: grid; gap: 2px; }
.ef-kpi-lbl { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; color: var(--muted); font-weight: 500; }
.ef-kpi-val { font-size: 26px; font-weight: 650; line-height: 1.1; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
.ef-kpi-val small { font-size: 14px; font-weight: 500; color: var(--muted); margin-left: 3px; }
.ef-kpi-sub { font-size: 13px; color: var(--muted); font-variant-numeric: tabular-nums; }
.sd-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: -6px; }
.ef-tag { display: inline-flex; align-items: center; padding: 3px 10px; border-radius: 99px; font-size: 12px; font-weight: 600; background: var(--surface-2); color: var(--muted); }
.ef-tag.warn { background: var(--heat-soft); color: var(--attention); }
.ef-tag.err { background: var(--danger-soft); color: var(--danger); }

/* Charts (minimal left/right margins inside the sheet) */
.ef-chart-wrap { position: relative; margin: 0 -8px; padding: 0; overflow: hidden; touch-action: pan-y; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; cursor: crosshair; }
.ef-chart-track { position: relative; will-change: transform; pointer-events: none; }
.ef-chart-cur { position: relative; }
.ef-chart-adj { position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; }
.ef-chart-wrap svg { display: block; width: 100%; fill: none; stroke: none; }
.ef-chart-primary { height: 240px; min-height: 240px; }
.ef-chart-sub { height: 92px; min-height: 92px; }
.ef-chart-primary svg { height: 240px; }
.ef-chart-sub svg { height: 92px; }
.c-rule { stroke: var(--border); stroke-width: 1; }
.c-grid-v { stroke: var(--track); stroke-width: 1; stroke-dasharray: 2 4; opacity: .65; }
.c-dot { fill: var(--track); opacity: .75; }
.c-dot-major { opacity: 1; }
.c-tick { fill: var(--muted); font-size: 11px; font-weight: 600; font-variant-numeric: tabular-nums; }
.c-scale { fill: var(--muted); font-size: 11px; font-weight: 600; font-variant-numeric: tabular-nums; }
.c-corner { fill: var(--muted); font-size: 11.5px; font-weight: 600; opacity: .85; }
.c-line { fill: none; stroke: var(--c); stroke-width: 1.2; stroke-linejoin: round; stroke-linecap: round; }
.c-area { fill: var(--fill); }
.c-band { fill: var(--fill); opacity: .45; }
.c-ref { fill: none; stroke: var(--heat); stroke-width: 1.6; stroke-dasharray: 4 3; opacity: .88; }
.c-ahead { stroke-dasharray: 4 3; opacity: .85; }
.c-ahead-band { opacity: .25; }
.c-cursor { stroke: var(--text); stroke-width: 1.25; opacity: .7; }
.c-mark-halo { fill: var(--c); opacity: .28; }
.c-mark-core { fill: #ffffff; stroke: var(--c); stroke-width: 2; }
.c-now-ring { fill: var(--c); transform-box: fill-box; transform-origin: center; animation: ef-pulse-ring 2.6s cubic-bezier(.16, 1, .3, 1) infinite; }
.c-now-halo { fill: var(--c); transform-box: fill-box; transform-origin: center; animation: ef-pulse-halo 2.6s ease-in-out infinite; }
.c-now-core { fill: #ffffff; stroke: var(--c); stroke-width: 1.4; }
.c-empty { position: absolute; inset: 0 0 24px; display: grid; place-items: center; padding: 0 24px; text-align: center; font-size: 13px; color: var(--muted); }
@keyframes ef-pulse-ring {
  0% { transform: scale(.36); opacity: .5; }
  72% { transform: scale(1.75); opacity: 0; }
  100% { transform: scale(1.75); opacity: 0; }
}
@keyframes ef-pulse-halo {
  0%, 100% { transform: scale(.86); opacity: .2; }
  38% { transform: scale(1.16); opacity: .34; }
}
@keyframes ef-bd-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes ef-bd-out { from { opacity: 1; } to { opacity: 0; } }
@keyframes ef-sd-rise { from { opacity: 0; transform: translateY(12px) scale(.98); } }
@keyframes ef-sd-fall { to { opacity: 0; transform: translateY(10px) scale(.98); } }
@keyframes ef-sd-up { from { opacity: 0; transform: translateY(44px); } }
@keyframes ef-sd-down { to { opacity: 0; transform: translateY(44px); } }
@keyframes ef-shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
.ef-skel {
  background: linear-gradient(90deg, var(--surface-2) 20%, color-mix(in srgb, var(--text) 10%, var(--surface-2)) 50%, var(--surface-2) 80%);
  background-size: 220% 100%;
  animation: ef-shimmer 1.35s ease-in-out infinite;
}
.ef-skel-val { display: inline-block; width: 68px; height: 26px; border-radius: 8px; vertical-align: middle; }
.ef-skel-chart { position: absolute; inset: 14px 12px 26px; border-radius: 12px; opacity: .75; pointer-events: none; }
.ef-skel-wx { display: grid; gap: 14px; }
.ef-skel-row { display: flex; gap: 10px; align-items: center; }
.ef-skel-box { border-radius: 12px; }

/* Collapsible sections (Charge Level, Energy Flow, Forecast) */
.ef-section { display: grid; gap: 10px; padding-top: 12px; border-top: 1px solid var(--border); }
.ef-sec-head {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 2px 0; border: 0; background: none; cursor: pointer; text-align: left; width: 100%;
}
.ef-sec-title { display: flex; align-items: baseline; gap: 10px; font-size: 15px; font-weight: 650; }
.ef-sec-val { font-size: 15px; font-weight: 500; color: var(--muted); font-variant-numeric: tabular-nums; }
.ef-sec-chev { color: var(--muted); transition: transform .18s ease; }
.ef-section.collapsed .ef-sec-chev { transform: rotate(180deg); }
.ef-section.collapsed .ef-sec-body { display: none; }

/* Energy Flow breakdown cards */
.bt-flow { display: grid; gap: 10px; }
.bt-bar { display: flex; gap: 2px; height: 8px; border-radius: 99px; overflow: hidden; background: var(--surface-2); }
.bt-bar i { min-width: 3px; }
.ef-flow-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(136px, 1fr)); gap: 8px; }
.ef-flow-tile {
  display: flex; align-items: center; gap: 10px; padding: 10px 12px;
  border-radius: 14px; background: var(--surface-2); border: 1px solid transparent;
  min-width: 0; text-align: left;
}
button.ef-flow-tile { cursor: pointer; }
button.ef-flow-tile.active { border-color: var(--c, var(--accent)); }
@media (hover: hover) { button.ef-flow-tile:hover { border-color: var(--border); } }
.ef-flow-dot { width: 10px; height: 10px; border-radius: 50%; flex: none; background: var(--c); }
.ef-flow-meta { min-width: 0; }
.ef-flow-meta small { display: block; font-size: 11px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ef-flow-meta b { display: block; font-size: 14px; font-weight: 650; font-variant-numeric: tabular-nums; white-space: nowrap; }

/* Sub-tabs (Weather Trend / Home extras) */
.ef-pills { display: flex; flex-wrap: wrap; gap: 6px; }
.ef-pills button {
  padding: 5px 12px; border: 0; border-radius: 99px; background: var(--surface-2);
  color: var(--muted); font-size: 12px; font-weight: 600; cursor: pointer;
}
.ef-pills button[aria-pressed="true"] { background: var(--text); color: var(--surface); }

/* Stats cards */
.sd-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(108px, 1fr)); gap: 8px; }
.sd-stats div { padding: 9px 12px; border-radius: 12px; background: var(--surface-2); min-width: 0; }
.sd-stats small { display: block; font-size: 11px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sd-stats b { display: block; font-weight: 650; font-variant-numeric: tabular-nums; font-size: 14px; margin-top: 1px; }

/* Floating bottom nav pill */
.ef-nav-dock {
  position: absolute; left: 0; right: 0; bottom: 0; display: flex; justify-content: center;
  padding: 28px 16px 14px; background: var(--dock-fade);
  pointer-events: none; z-index: 4;
}
.ef-nav-pill {
  pointer-events: auto; display: inline-flex; align-items: center; gap: 4px;
  padding: 6px 10px; border-radius: 999px;
  background: var(--pill-bg); border: 1px solid var(--pill-border);
  box-shadow: var(--pill-shadow);
}
.ef-nav-btn {
  position: relative; display: grid; place-items: center; width: 44px; height: 40px; padding: 0;
  border: 0; border-radius: 999px; background: transparent; color: var(--muted); cursor: pointer;
  transition: color .15s ease, background .15s ease;
}
.ef-nav-btn[aria-current="page"] { color: var(--text); }
.ef-nav-btn[aria-current="page"]::after {
  content: ""; position: absolute; bottom: 2px; width: 5px; height: 5px; border-radius: 50%;
  background: var(--c, var(--text));
}
.ef-nav-btn .ef-nav-badge {
  position: absolute; top: 5px; right: 6px; font-size: 9px; font-weight: 700;
  line-height: 1; color: var(--c, var(--muted));
}
@media (hover: hover) { .ef-nav-btn:hover { color: var(--text); background: rgba(128,128,128,.12); } }

/* Weather & Solar day-page section */
.wx-block { display: grid; gap: 14px; }
.wx-ic { display: block; color: var(--muted); }
.wx-ic .wx-sun { stroke: var(--sun); }
.wx-ic .wx-moon { stroke: var(--muted); }
.wx-ic .wx-drop { stroke: var(--accent); }
.wx-ic .wx-snow { stroke: var(--accent); stroke-width: 2.6; }
.wx-ic .wx-bolt { stroke: var(--sun); }
.wx-now { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 20px; }
.wx-main { display: flex; align-items: center; gap: 12px; min-width: 0; }
.wx-big .wx-ic { width: 48px; height: 48px; flex: none; stroke-width: 1.6; color: var(--text); }
.zone-temp { font-size: 40px; font-weight: 650; line-height: 1; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
.zone-temp small { font-size: 18px; font-weight: 500; margin-left: 2px; color: var(--muted); }
.wx-text { font-size: 14px; color: var(--muted); margin-top: 2px; }
.wx-facts { display: grid; grid-template-columns: repeat(2, minmax(0, auto)); gap: 4px 18px; margin: 0; font-size: 12.5px; }
.wx-facts div { display: flex; align-items: baseline; gap: 6px; white-space: nowrap; }
.wx-facts dt { color: var(--muted); }
.wx-facts dd { margin: 0; font-variant-numeric: tabular-nums; font-weight: 500; }
.wx-day { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 6px 2px; border-radius: 10px; font-size: 13px; font-variant-numeric: tabular-nums; transition: background .15s ease; }
.wx-day.active { background: var(--surface-2); }
.wx-day .wx-ic { width: 26px; height: 26px; flex: none; stroke-width: 1.8; }
.wx-when { color: var(--muted); font-size: 12px; line-height: 1.25; white-space: nowrap; }
.wx-day.active .wx-when { color: var(--text); font-weight: 600; }
.wx-rain { color: var(--accent); font-size: 11px; line-height: 1.25; font-weight: 600; height: 14px; }
.wx-days { display: grid; grid-template-columns: repeat(var(--wx-days, 6), minmax(0, 1fr)); align-items: start; gap: 4px; padding-top: 12px; border-top: 1px solid var(--border); }
.wx-day[data-wx-jump] { cursor: pointer; }
@media (hover: hover) { .wx-day[data-wx-jump]:hover { background: var(--surface-2); } }
.wx-range { display: flex; gap: 5px; line-height: 1.25; }
.wx-pv-day { color: var(--sun); font-size: 11px; line-height: 1.25; font-weight: 600; white-space: nowrap; }
.wx-pv-day span { font-weight: 400; opacity: .8; }
.wx-pv { display: grid; gap: 6px; padding-top: 12px; border-top: 1px solid var(--border); }
.wx-pv-head { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-size: 13px; }
.wx-pv-title { color: var(--muted); }
.wx-pv-sum { font-variant-numeric: tabular-nums; text-align: right; }
.wx-pv-chart { position: relative; padding-bottom: 18px; }
.wx-pv-chart svg { display: block; width: 100%; height: 96px; overflow: hidden; fill: none; stroke: none; }
.wx-pv-grid { stroke: var(--border); stroke-width: 1; fill: none; vector-effect: non-scaling-stroke; }
.wx-pv-made { stroke: var(--sun); stroke-width: 1.5; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
.wx-pv-expected { fill: none; stroke: var(--heat); stroke-width: 2; stroke-dasharray: 5 4; stroke-linecap: round; vector-effect: non-scaling-stroke; }
.wx-pv-cloud { fill: none; stroke: color-mix(in srgb, var(--text) 45%, transparent); stroke-width: 1.5; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
.wx-pv-now { stroke: var(--muted); stroke-width: 1; stroke-dasharray: 2 3; opacity: .6; vector-effect: non-scaling-stroke; }
.wx-pv-scale { position: absolute; right: 0; transform: translateY(-115%); font-size: 11px; color: var(--muted); font-variant-numeric: tabular-nums; }
.wx-pv-ticks { position: absolute; left: 0; right: 0; bottom: 0; height: 14px; font-size: 11px; color: var(--muted); font-variant-numeric: tabular-nums; }
.wx-pv-ticks span { position: absolute; transform: translateX(-50%); white-space: nowrap; }
.wx-pv-key { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 11px; color: var(--muted); }
.wx-pv-key span::before { content: ""; display: inline-block; width: 14px; height: 0; margin-right: 5px; vertical-align: middle; }
.wx-pv-key-made::before { border-top: 6px solid color-mix(in srgb, var(--sun) 35%, transparent); }
.wx-pv-key-expected::before { border-top: 2px dashed var(--heat); }
.wx-pv-key-cloud::before { border-top: 2px solid color-mix(in srgb, var(--text) 45%, transparent); }
.wx-sky { display: grid; gap: 4px; }
.wx-sky-icons { position: relative; height: 24px; }
.wx-sky-ic { position: absolute; top: 0; transform: translateX(-50%); }
.wx-sky-ic .wx-ic { width: 24px; height: 24px; flex: none; stroke-width: 1.7; }
.wx-sky-ic.now .wx-ic { color: var(--text); filter: drop-shadow(0 0 5px color-mix(in srgb, var(--sun) 55%, transparent)); }
.wx-bands { position: relative; height: 5px; }
.wx-band { position: absolute; top: 0; bottom: 0; border-radius: 3px; background: var(--muted); opacity: .5; }
.wx-band.now { opacity: 1; }
.wx-band-clear { background: var(--sun); opacity: .75; }
.wx-band-partly { background: color-mix(in srgb, var(--sun) 50%, var(--muted)); opacity: .7; }
.wx-band-fog { opacity: .3; }
.wx-band-drizzle { background: var(--accent); opacity: .4; }
.wx-band-rain-light { background: var(--accent); opacity: .55; }
.wx-band-rain { background: var(--accent); opacity: .75; }
.wx-band-rain-heavy { background: var(--accent); opacity: 1; }
.wx-band-sleet { background: color-mix(in srgb, var(--accent) 55%, var(--text)); opacity: .75; }
.wx-band-snow { background: var(--text); opacity: .7; }
.wx-band-thunder { background: var(--heat); opacity: .85; }
.wx-band-clear.night, .wx-band-partly.night { background: color-mix(in srgb, var(--accent) 30%, var(--muted)); opacity: .45; }
.wx-dv { min-width: 0; margin: 0 -18px; padding-top: 10px; border-top: 1px solid var(--border); }
.wx-dv-pages { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; overscroll-behavior-x: contain; scrollbar-width: none; }
.wx-dv-pages::-webkit-scrollbar { display: none; }
.wx-dv-page { flex: 0 0 100%; min-width: 0; display: grid; gap: 10px; align-content: start; padding: 0 18px; scroll-snap-align: start; scroll-snap-stop: always; }
.wx-dv-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.wx-dv-title { display: flex; align-items: baseline; justify-content: center; flex-wrap: wrap; gap: 0 8px; min-width: 0; font-size: 15px; }
.wx-dv-title .muted { font-size: 13px; }
.wx-dv-go { flex: none; display: grid; place-items: center; width: 32px; height: 32px; padding: 0; border: 1px solid var(--border); border-radius: 50%; background: transparent; cursor: pointer; }
.wx-dv-go svg { width: 17px; height: 17px; }
.wx-dv-go:disabled { opacity: .3; cursor: default; }
.wx-dv-sum { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 4px 12px; font-size: 13px; font-variant-numeric: tabular-nums; }
.wx-dv-sum .wx-ic { width: 22px; height: 22px; flex: none; stroke-width: 1.8; margin-right: -6px; }
.wx-dv-sum .wx-rain { font-size: 13px; }
.wx-dv-page .wx-pv { padding-top: 0; border-top: 0; }
.wx-loading { font-size: 13px; color: var(--muted); padding: 8px 0; text-align: center; }
@media (max-width: 639px) {
  dialog.ef-dialog, dialog.ef-dialog.wide {
    width: 100vw; max-width: 100vw;
    margin: auto 0 0;
    max-height: calc(100dvh - max(16px, env(safe-area-inset-top)));
  }
  .ef-sheet {
    max-height: calc(100dvh - max(16px, env(safe-area-inset-top)));
    border-width: 1px 0 0; border-radius: 24px 24px 0 0;
    box-shadow: 0 -12px 40px rgba(0, 0, 0, .36);
    animation: ef-sd-up .14s cubic-bezier(.2, .9, .3, 1);
  }
  .ef-sheet-body { padding-bottom: calc(86px + env(safe-area-inset-bottom)); }
  .ef-nav-dock { padding-bottom: calc(14px + env(safe-area-inset-bottom)); }
  dialog.ef-dialog.closing .ef-sheet {
    animation: ef-sd-down .11s cubic-bezier(.4, 0, 1, 1) forwards;
  }
  .ef-grab { display: grid; place-items: center; padding: 8px 0 2px; flex: none; touch-action: none; }
  .ef-grab::before { content: ""; width: 38px; height: 4px; border-radius: 99px; background: var(--track); }
  .ef-topbar { padding-top: 2px; }
  .ef-chart-wrap { margin: 0 -18px; }
}
@media (prefers-reduced-motion: reduce) {
  dialog.ef-dialog::backdrop, dialog.ef-dialog.closing::backdrop, dialog.ef-dialog.folding::backdrop,
  .ef-sheet, dialog.ef-dialog.closing .ef-sheet, .c-now-halo, .c-now-ring, .ef-skel { animation: none; }
  .c-now-ring { display: none; }
}
`;

// ---------- Date & math helpers ----------
const popMidnight = (t) => new Date(t).setHours(0, 0, 0, 0);
const popAddDays = (day, n) => { const d = new Date(day); d.setDate(d.getDate() + n); return d.setHours(0, 0, 0, 0); };
const popToday = () => popMidnight(Date.now());
const popShortDate = new Intl.DateTimeFormat([], { day: "numeric", month: "short" });
const popShortMonth = new Intl.DateTimeFormat([], { month: "short" });
const popNarrowMonth = new Intl.DateTimeFormat([], { month: "narrow" });
const popShortWeekday = new Intl.DateTimeFormat([], { weekday: "short" });
const popLongMonth = new Intl.DateTimeFormat([], { month: "long" });

function popBounds(day, period) {
  const date = new Date(day), year = date.getFullYear(), month = date.getMonth();
  if (period === "Month") return [new Date(year, month, 1).getTime(), new Date(year, month + 1, 1).getTime()];
  if (period === "Year") return [new Date(year, 0, 1).getTime(), new Date(year + 1, 0, 1).getTime()];
  if (period === "Week") {
    const monday = popAddDays(day, -((date.getDay() + 6) % 7));
    return [monday, popAddDays(monday, 7)];
  }
  return [day, popAddDays(day, 1)];
}

function popRangeLabel(day, period) {
  const date = new Date(day), t = popToday();
  if (period === "Month") return popLongMonth.format(date);
  if (period === "Year") return String(date.getFullYear());
  if (period === "Week") {
    const [s, e] = popBounds(day, "Week");
    return `${popShortDate.format(s)} – ${popShortDate.format(popAddDays(e, -1))}`;
  }
  if (day === t) return "Today";
  if (day === popAddDays(t, -1)) return "Yesterday";
  if (day === popAddDays(t, 1)) return "Tomorrow";
  return date.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" });
}

function popPointAt(points, ts) {
  let lo = 0, hi = points.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (points[mid][0] === ts) return points[mid];
    if (points[mid][0] < ts) lo = mid + 1; else hi = mid - 1;
  }
  return null;
}

function integratePeriodKwh(data, period) {
  if (!data) return { pos: null, neg: null, peak: null };
  const bucketSec = POPUP_PERIODS[period].bucket;
  const rows = period === "Day" ? (data.line || []) : (data.averages || []);
  const nowSec = Date.now() / 1000;
  let pos = 0, neg = 0, peak = 0, count = 0;
  for (const r of rows) {
    const ts = r[0], v = r[1];
    if (ts > nowSec || !Number.isFinite(v)) continue;
    count++;
    if (v > 0) { pos += (v * bucketSec) / 3600000; if (v > peak) peak = v; }
    else if (v < 0) { neg += (-v * bucketSec) / 3600000; if (-v > peak) peak = -v; }
  }
  if (period !== "Day" && data.line?.length) {
    for (const [ts, lo, hi] of data.line) {
      if (ts > nowSec) continue;
      peak = Math.max(peak, Math.abs(lo), Math.abs(hi));
    }
  }
  return count ? { pos, neg, peak } : { pos: null, neg: null, peak: null };
}

// ---------- EnergyFlowPopup controller ----------
class EnergyFlowPopup {
  constructor(card) {
    this.card = card;
    this.dialog = document.createElement("dialog");
    this.dialog.className = "ef-dialog";
    this.dialog.innerHTML = `<div class="ef-sheet">
      <div class="ef-grab" aria-hidden="true"></div>
      <header class="ef-topbar">
        <button type="button" class="ef-top-btn" data-popup-close aria-label="Close">${POP_IC.back}</button>
        <h3 class="ef-top-title"></h3>
        <button type="button" class="ef-top-btn" data-popup-more="" title="Open in Home Assistant" aria-label="Open in Home Assistant">${POP_IC.dots}</button>
      </header>
      <div class="ef-sheet-body"></div>
      <nav class="ef-nav-dock" aria-label="Views"><div class="ef-nav-pill"></div></nav>
    </div>`;
    this.sheet = this.dialog.querySelector(".ef-sheet");
    this.titleEl = this.dialog.querySelector(".ef-top-title");
    this.moreBtn = this.dialog.querySelector("[data-popup-more]");
    this.body = this.dialog.querySelector(".ef-sheet-body");
    this.navPill = this.dialog.querySelector(".ef-nav-pill");
    // Shown as a top-layer popover where the browser has them. showModal() makes the page behind inert, and restyling
    // the picture's two thousand nodes for that held the sheet back: a tenth of a second on a desktop, far longer on a
    // phone. A popover opens in a few milliseconds; the history and forecast then fill their skeletons.
    this.usePopover = typeof this.dialog.showPopover === "function";
    if (this.usePopover) {
      this.dialog.setAttribute("popover", "manual");
      this.dialog.setAttribute("aria-modal", "true");
    }
    this.shown = false;
    card.shadowRoot.appendChild(this.dialog);

    this.active = null; // { part, extraEntity, wxTab }
    this.day = popToday();
    this.period = "Day";
    this.scrub = null; // epoch ms (shared across primary & secondary charts!)
    this.collapsed = loadCollapsed();
    this.cache = new Map();
    this.solarMadeCache = new Map();
    this.weatherData = null;
    this.weatherError = "";
    this.weatherPending = false;
    this.wxDayDate = null;
    this.wxTouching = false;
    this.drag = null;
    this.scrollLockPrev = null;
    this.touchOrigin = null;
    this.animating = false;
    this.chartAnimDay = null;

    this.bindEvents();
  }

  get open() { return this.shown; }
  hour12() { return resolveHour12(this.card.config.time_format, this.card._hass); }
  isFahrenheit() { return /F/i.test(this.card._hass?.config?.unit_system?.temperature || ""); }
  tempUnit() { return this.isFahrenheit() ? "°F" : "°C"; }
  fmtTemp(c, digits = 1) {
    if (c === null || c === undefined || !Number.isFinite(c)) return "–";
    const v = this.isFahrenheit() ? (c * 9) / 5 + 32 : c;
    return digits === 0 ? `${Math.round(v)}°` : v.toFixed(digits);
  }
  windUnitPref() {
    const len = this.card._hass?.config?.unit_system?.length;
    const wEnt = this.card.config.weather && this.card._hass?.states?.[this.card.config.weather];
    const wu = String(wEnt?.attributes?.wind_speed_unit || "").toLowerCase();
    if (wu.includes("mph")) return "mph";
    if (wu === "m/s" || wu === "ms") return "ms";
    if (wu.includes("km")) return "kmh";
    return len === "mi" ? "mph" : "kmh";
  }
  location() {
    const cfg = this.card.config, hc = this.card._hass?.config;
    const latitude = Number(cfg.latitude ?? hc?.latitude);
    const longitude = Number(cfg.longitude ?? hc?.longitude);
    const panelsLatitude = cfg.solar.latitude !== undefined ? Number(cfg.solar.latitude) : latitude;
    const panelsLongitude = cfg.solar.longitude !== undefined ? Number(cfg.solar.longitude) : longitude;
    return { latitude, longitude, panelsLatitude, panelsLongitude };
  }

  bindEvents() {
    this.dialog.addEventListener("click", (ev) => {
      if (ev.target === this.dialog) this.close();
    });
    this.dialog.addEventListener("cancel", (ev) => {
      ev.preventDefault();
      this.close();
    });

    // Prevent wheel and touch overscroll from chaining to Home Assistant's background view.
    this.dialog.addEventListener("wheel", (ev) => {
      const hScroll = ev.target.closest?.(".wx-hours, .wx-dv-pages");
      if (hScroll && Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return;
      const inBody = !!ev.target.closest?.(".ef-sheet-body");
      const b = this.body;
      const canScroll = inBody && b.scrollHeight > b.clientHeight + 1;
      if (!canScroll
        || (ev.deltaY < 0 && b.scrollTop <= 0)
        || (ev.deltaY > 0 && b.scrollTop + b.clientHeight >= b.scrollHeight - 1)) {
        ev.preventDefault();
      }
    }, { passive: false });
    const HOLD_MS = 280, MOVE_PX = 10;
    this.dialog.addEventListener("touchstart", (ev) => {
      if (this.animating) return;
      if (ev.touches.length === 1) {
        if (this.touchOrigin) endTouch(ev, true);
        if (this.slideTimer) {
          clearTimeout(this.slideTimer);
          this.slideTimer = null;
          this.resetChartTracks();
          this.body.style.transition = "";
          this.body.style.transform = "";
          this.body.style.opacity = "";
        }
        const t0 = ev.touches[0];
        const now = Date.now(), x = t0.clientX, y = t0.clientY;
        const items = this.navItems();
        const curIdx = items.findIndex(([part]) => part === this.active?.part);
        const chartWrap = ev.target.closest?.(".ef-chart-wrap") || null;
        const o = {
          touchId: t0.identifier,
          x, y, t: now, lastX: x, lastY: y, lastT: now,
          samples: [[now, x, y]],
          inHScroll: !!ev.target.closest?.(".wx-hours, .wx-dv-pages"),
          inChart: !!chartWrap,
          chartWrap,
          chartRect: chartWrap ? chartWrap.getBoundingClientRect() : null,
          chartW: chartWrap ? (chartWrap.clientWidth || this.body.clientWidth || 360) : 0,
          chartAdjDir: 0,
          chartAdjDay: null,
          inSheet: !!ev.target.closest?.(".ef-sheet"),
          inHeader: !!ev.target.closest?.(".ef-grab, .ef-topbar"),
          atTop: this.body.scrollTop <= 1,
          curIdx, navLen: items.length,
          scrubbed: false,
          holdTimer: null,
          pulling: false,
          horizontal: false,
          lastDx: 0, lastDy: 0,
        };
        if (chartWrap && this.active) {
          o.holdTimer = setTimeout(() => {
            if (this.touchOrigin !== o || o.horizontal || o.pulling) return;
            o.holdTimer = null;
            o.scrubbed = true;
            o.chartRect = chartWrap.getBoundingClientRect();
            this.body.classList.add("scrubbing");
            navigator.vibrate?.(8);
            this.scrubAtRect(o.chartRect, o.lastX);
          }, HOLD_MS);
        }
        this.touchOrigin = o;
      } else if (this.touchOrigin && !this.touchOrigin.scrubbed) {
        endTouch(ev, true);
      }
    }, { passive: true });
    this.onWinTouchMove = (ev) => {
      const o = this.touchOrigin;
      if (!o || !o.scrubbed) return;
      const t = [...ev.touches].find((item) => item.identifier === o.touchId) || ev.touches[0];
      if (!t) return;
      ev.preventDefault();
      o.lastX = t.clientX; o.lastY = t.clientY; o.lastT = Date.now();
      this.scrubAtRect(o.chartRect, t.clientX);
    };
    this.dialog.addEventListener("touchmove", (ev) => {
      const o = this.touchOrigin;
      if (!o) return;
      if (o.scrubbed) { ev.preventDefault(); return; }
      if (ev.touches.length !== 1) return;
      const cx = ev.touches[0].clientX, cy = ev.touches[0].clientY, now = Date.now();
      o.lastX = cx; o.lastY = cy; o.lastT = now;
      o.samples.push([now, cx, cy]);
      while (o.samples.length > 2 && now - o.samples[0][0] > 110) o.samples.shift();
      const dx = cx - o.x, dy = cy - o.y;
      if (o.holdTimer && (Math.abs(dx) > MOVE_PX || Math.abs(dy) > MOVE_PX)) {
        clearTimeout(o.holdTimer);
        o.holdTimer = null;
      }
      if (!o.pulling && !o.horizontal) {
        const horizMin = o.inChart ? 10 : 14;
        const horizRatio = o.inChart ? 1.2 : 1.25;
        if (!o.inHScroll && o.inSheet && Math.abs(dx) > horizMin && Math.abs(dx) > Math.abs(dy) * horizRatio) {
          o.horizontal = true;
          if (o.holdTimer) { clearTimeout(o.holdTimer); o.holdTimer = null; }
          clearTimeout(this.slideTimer);
          this.slideTimer = null;
          if (o.inChart) {
            o.chartW = o.chartWrap?.clientWidth || this.body.clientWidth || 360;
            for (const tr of this.body.querySelectorAll(".ef-chart-track")) tr.style.transition = "none";
            this.mountChartNeighbor(dx < 0 ? 1 : -1, o);
          } else {
            this.body.style.transition = "none";
          }
        } else if (o.inSheet && (o.inHeader || o.atTop) && dy > 18 && dy > Math.abs(dx) * 1.6) {
          o.pulling = true;
          if (o.holdTimer) { clearTimeout(o.holdTimer); o.holdTimer = null; }
          clearTimeout(this.dismissTimer);
          clearTimeout(this.heightTimer);
          this.sheet.style.height = "";
          this.sheet.style.transition = "none";
        }
      }
      if (o.pulling) {
        ev.preventDefault();
        const pull = Math.max(0, dy - 18);
        o.lastDy = pull;
        const sc = 1 - Math.min(0.035, pull / 3200);
        this.sheet.style.transform = `translateY(${pull.toFixed(1)}px) scale(${sc.toFixed(4)})`;
        return;
      }
      if (o.horizontal) {
        ev.preventDefault();
        o.lastDx = dx;
        if (o.inChart) {
          if (dx !== 0) {
            const dir = dx < 0 ? 1 : -1;
            if (dir !== o.chartAdjDir) this.mountChartNeighbor(dir, o);
          }
          const w = o.chartW || 360;
          const shift = o.chartAdjDay != null
            ? Math.max(-w, Math.min(w, dx))
            : Math.max(-w * 0.25, Math.min(w * 0.25, dx * 0.2));
          for (const tr of this.body.querySelectorAll(".ef-chart-track")) {
            tr.style.transform = `translateX(${shift.toFixed(1)}px)`;
          }
          return;
        }
        const canStep = (dx < 0 && o.curIdx >= 0 && o.curIdx < o.navLen - 1) || (dx > 0 && o.curIdx > 0);
        const shift = canStep ? dx * 0.82 : dx * 0.2;
        this.body.style.transform = `translateX(${shift.toFixed(1)}px)`;
        if (canStep) this.body.style.opacity = Math.max(0.55, 1 - Math.abs(dx) / 720).toFixed(3);
        return;
      }
      if (o.inHScroll && Math.abs(dx) > Math.abs(dy)) return;
      const inBody = !!ev.target.closest?.(".ef-sheet-body");
      const b = this.body;
      const canScroll = inBody && b.scrollHeight > b.clientHeight + 1;
      if (!canScroll
        || (dy > 0 && b.scrollTop <= 0)
        || (dy < 0 && b.scrollTop + b.clientHeight >= b.scrollHeight - 1)) {
        ev.preventDefault();
      }
    }, { passive: false });
    const endTouch = (ev, cancelled) => {
      const o = this.touchOrigin;
      this.touchOrigin = null;
      if (!o) return;
      if (o.holdTimer) { clearTimeout(o.holdTimer); o.holdTimer = null; }
      if (o.scrubbed) {
        this.body.classList.remove("scrubbing");
        this.scrub = null;
        this.redrawChartsAndKpis();
        return;
      }
      const now = Date.now();
      const tMatch = [...(ev.changedTouches || [])].find((item) => item.identifier === o.touchId) || ev.changedTouches?.[0];
      const endX = tMatch ? tMatch.clientX : o.lastX;
      const endY = tMatch ? tMatch.clientY : o.lastY;
      const stale = now - o.lastT > 80;
      let recentVx = 0, recentVy = 0;
      if (!stale && o.samples.length) {
        const ref = o.samples[0];
        const dt = Math.max(16, now - ref[0]);
        recentVx = (endX - ref[1]) / dt;
        recentVy = (endY - ref[2]) / dt;
      }

      if (o.pulling) {
        const sheetH = this.sheet.offsetHeight || 520;
        const farEnough = o.lastDy > Math.max(180, sheetH * 0.34);
        const fastFlick = o.lastDy > 90 && recentVy > 1.15;
        if (!cancelled && (farEnough || fastFlick)) {
          this.dialog.classList.add("folding");
          this.sheet.style.transition = "transform .16s cubic-bezier(.4, 0, 1, 1), opacity .14s ease";
          this.sheet.style.transform = "translateY(105%) scale(.96)";
          this.sheet.style.opacity = "0";
          clearTimeout(this.dismissTimer);
          this.dismissTimer = setTimeout(() => this.close(true), 155);
        } else {
          this.sheet.style.transition = "transform .3s cubic-bezier(.2, .9, .3, 1.04)";
          this.sheet.style.transform = "translateY(0px) scale(1)";
          clearTimeout(this.dismissTimer);
          this.dismissTimer = setTimeout(() => {
            if (this.sheet) { this.sheet.style.transition = ""; this.sheet.style.transform = ""; }
          }, 310);
        }
        return;
      }
      if (o.horizontal) {
        const dx = endX - o.x;
        const dir = dx < 0 ? 1 : -1;
        if (o.inChart) {
          const w = o.chartW || 360;
          const dirMatch = o.chartAdjDir === dir && o.chartAdjDay != null;
          const overHalf = Math.abs(dx) > w * 0.5;
          const decisiveFlick = Math.abs(dx) > Math.max(60, w * 0.16) && Math.abs(recentVx) > 0.75 && Math.sign(recentVx) === Math.sign(dx);
          const tracks = [...this.body.querySelectorAll(".ef-chart-track")];
          if (!cancelled && dirMatch && (overHalf || decisiveFlick)) {
            const targetDay = o.chartAdjDay;
            const targetX = o.chartAdjDir > 0 ? -w : w;
            const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
            if (reduced) {
              const st = this.body.scrollTop;
              this.day = targetDay;
              this.scrub = null;
              this.renderSheet();
              this.body.scrollTop = st;
            } else {
              this.animating = true;
              this.chartAnimDay = targetDay;
              for (const tr of tracks) {
                tr.style.transition = "transform .17s cubic-bezier(.22, 1, .36, 1)";
                tr.style.transform = `translateX(${targetX}px)`;
              }
              clearTimeout(this.slideTimer);
              this.slideTimer = setTimeout(() => {
                this.slideTimer = null;
                const st = this.body.scrollTop;
                this.day = targetDay;
                this.scrub = null;
                this.animating = false;
                this.chartAnimDay = null;
                this.renderSheet();
                this.body.scrollTop = st;
              }, 175);
            }
          } else {
            for (const tr of tracks) {
              tr.style.transition = "transform .2s cubic-bezier(.22, 1, .36, 1)";
              tr.style.transform = "translateX(0px)";
            }
            clearTimeout(this.slideTimer);
            this.slideTimer = setTimeout(() => {
              this.slideTimer = null;
              this.resetChartTracks();
            }, 210);
          }
          return;
        }
        const items = this.navItems();
        const nextIdx = o.curIdx + dir;
        const sheetW = this.sheet.offsetWidth || 380;
        const canStep = o.curIdx >= 0 && nextIdx >= 0 && nextIdx < items.length;
        const farEnough = Math.abs(dx) > Math.max(68, sheetW * 0.2);
        const fastFlick = Math.abs(dx) > 34 && Math.abs(recentVx) > 0.65 && Math.sign(recentVx) === Math.sign(dx);
        if (!cancelled && canStep && (farEnough || fastFlick)) {
          this.switchPart(items[nextIdx][0], dir, true);
        } else {
          this.body.style.transition = "transform .28s cubic-bezier(.22, 1, .36, 1), opacity .22s ease";
          this.body.style.transform = "translateX(0px)";
          this.body.style.opacity = "1";
          clearTimeout(this.slideTimer);
          this.slideTimer = setTimeout(() => {
            this.slideTimer = null;
            this.body.style.transition = "";
            this.body.style.transform = "";
            this.body.style.opacity = "";
          }, 290);
        }
      }
    };
    this.onWinTouchEnd = (ev) => {
      const o = this.touchOrigin;
      if (!o) return;
      const stillHeld = ev.touches && [...ev.touches].some((item) => item.identifier === o.touchId);
      if (!stillHeld || !ev.touches?.length) endTouch(ev, false);
    };
    this.onWinTouchCancel = (ev) => {
      const o = this.touchOrigin;
      if (!o) return;
      const stillHeld = ev.touches && [...ev.touches].some((item) => item.identifier === o.touchId);
      if (!o.scrubbed || !stillHeld || !ev.touches?.length) endTouch(ev, true);
    };
    this.dialog.addEventListener("keydown", (ev) => {
      if (!this.open || !this.active) return;
      // A popover has no Escape or focus trap of its own, as a modal dialog does.
      if (this.usePopover && ev.key === "Tab") {
        const stops = [...this.dialog.querySelectorAll("button, select")].filter((el) => !el.disabled && !el.hidden && el.getClientRects().length);
        const at = stops.indexOf(this.dialog.getRootNode().activeElement);
        const to = ev.shiftKey ? (at <= 0 ? stops.length - 1 : -1) : (at === stops.length - 1 ? 0 : -1);
        if (to >= 0 && stops[to]) { ev.preventDefault(); stops[to].focus(); }
        return;
      }
      if (ev.target?.tagName === "SELECT" || ev.target?.tagName === "INPUT") return;
      if (this.usePopover && ev.key === "Escape") { ev.preventDefault(); this.close(); return; }
      if (ev.key === "ArrowLeft") { ev.preventDefault(); this.stepPart(-1); }
      else if (ev.key === "ArrowRight") { ev.preventDefault(); this.stepPart(1); }
    });

    this.dialog.querySelector(".ef-topbar").addEventListener("click", (ev) => {
      if (ev.target.closest("[data-popup-close]")) { this.close(); return; }
      const more = ev.target.closest("[data-popup-more]");
      if (more && more.dataset.popupMore) {
        const entityId = more.dataset.popupMore;
        this.close(true);
        this.card.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
      }
    });

    this.navPill.addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-nav-part]");
      if (!btn || !this.active) return;
      const nextPart = btn.dataset.navPart;
      if (nextPart === this.active.part && !this.active.extraEntity) return;
      const items = this.navItems();
      const fromIdx = items.findIndex(([p]) => p === this.active.part);
      const toIdx = items.findIndex(([p]) => p === nextPart);
      const dir = fromIdx >= 0 && toIdx >= 0 && fromIdx !== toIdx ? Math.sign(toIdx - fromIdx) : 0;
      this.switchPart(nextPart, dir, false);
    });

    this.body.addEventListener("change", (ev) => {
      const sel = ev.target.closest("[data-period-select]");
      if (sel) {
        this.period = sel.value;
        this.scrub = null;
        this.renderSheet();
      }
    });

    this.body.addEventListener("click", (ev) => {
      const shiftBtn = ev.target.closest("[data-day-shift]");
      if (shiftBtn && !shiftBtn.disabled) { this.shiftDay(Number(shiftBtn.dataset.dayShift), true); return; }

      const toggleSec = ev.target.closest("[data-sec-toggle]");
      if (toggleSec) {
        const fromH = this.sheet.getBoundingClientRect().height;
        const id = toggleSec.dataset.secToggle;
        if (this.collapsed.has(id)) this.collapsed.delete(id); else this.collapsed.add(id);
        saveCollapsed(this.collapsed);
        toggleSec.closest(".ef-section")?.classList.toggle("collapsed", this.collapsed.has(id));
        this.animateSheetHeight(fromH);
        return;
      }

      const extraBtn = ev.target.closest("[data-extra-select]");
      if (extraBtn && this.active) {
        this.active.extraEntity = extraBtn.dataset.extraSelect;
        this.scrub = null;
        this.renderSheet();
        return;
      }

      const go = ev.target.closest("[data-wx-go]");
      if (go && !go.disabled) {
        const el = go.closest(".wx-dv-pages");
        if (!el) return;
        const i = Math.round(el.scrollLeft / el.clientWidth) + Number(go.dataset.wxGo);
        el.scrollTo({ left: Math.max(0, Math.min(el.children.length - 1, i)) * el.clientWidth, behavior: "smooth" });
        return;
      }

      const jump = ev.target.closest("[data-wx-jump]");
      if (jump) {
        const targetDate = jump.dataset.wxJump;
        const pagesEl = this.body.querySelector(".wx-dv-pages");
        if (!pagesEl) return;
        const idx = [...pagesEl.children].findIndex((p) => p.dataset.wxDate === targetDate);
        if (idx >= 0) {
          this.wxDayDate = targetDate;
          pagesEl.scrollTo({ left: idx * pagesEl.clientWidth, behavior: "smooth" });
        }
      }
    });

    // Synchronized mouse scrubbing across primary and secondary charts (touch scrubbing is handled above).
    this.body.addEventListener("pointerdown", (ev) => {
      if (ev.pointerType !== "mouse" || ev.button !== 0 || !this.active) return;
      const wrap = ev.target.closest(".ef-chart-wrap");
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      this.drag = { id: ev.pointerId, rect };
      this.scrubAtRect(rect, ev.clientX);
    });
    this.onWinPointerMove = (ev) => {
      if (!this.drag || ev.pointerId !== this.drag.id) return;
      this.scrubAtRect(this.drag.rect, ev.clientX);
    };
    this.onWinPointerUp = (ev) => {
      if (!this.drag || ev.pointerId !== this.drag.id) return;
      this.drag = null;
      this.scrub = null;
      this.redrawChartsAndKpis();
    };
    this.dialog.addEventListener("contextmenu", (ev) => { if (this.touchOrigin?.inChart || this.drag) ev.preventDefault(); });
    this.body.addEventListener("touchstart", (ev) => {
      if (ev.target.closest?.(".wx-dv-pages")) this.wxTouching = true;
    }, { passive: true });
    for (const type of ["touchend", "touchcancel"]) {
      this.body.addEventListener(type, (ev) => {
        if (this.wxTouching && !ev.touches.length) this.wxTouching = false;
      }, { passive: true });
    }
    if (typeof ResizeObserver === "function") {
      this.resizer = new ResizeObserver(() => {
        if (this.open && this.active && !this.drag && !this.touchOrigin && !this.animating) this.redrawChartsAndKpis();
      });
      this.resizer.observe(this.body);
    }
  }

  show(part, { extraEntity = "" } = {}) {
    clearTimeout(this.dismissTimer);
    this.dialog.classList.remove("closing", "folding");
    this.collapsed = loadCollapsed();
    this.active = { part, extraEntity, wxTab: 0 };
    this.day = popToday();
    this.period = "Day";
    this.scrub = null;
    this.wxDayDate = null;
    this.dialog.classList.toggle("light", !!this.card.light);
    this.dialog.classList.toggle("wide", part === "weather");
    if (part === "weather" || (part === "solar" && this.card.config.solar.arrays?.length)) this.ensureWeather();
    this.renderSheet();
    this.body.scrollTop = 0;
    if (!this.shown) {
      window.addEventListener("touchmove", this.onWinTouchMove, { capture: true, passive: false });
      window.addEventListener("touchend", this.onWinTouchEnd, { capture: true, passive: true });
      window.addEventListener("touchcancel", this.onWinTouchCancel, { capture: true, passive: true });
      window.addEventListener("pointermove", this.onWinPointerMove, { capture: true });
      window.addEventListener("pointerup", this.onWinPointerUp, { capture: true });
      window.addEventListener("pointercancel", this.onWinPointerUp, { capture: true });
      if (this.usePopover) this.dialog.showPopover();
      else this.dialog.showModal();
      this.shown = true;
    }
    this.placeDayPages();
  }

  close(immediate = false) {
    if (!this.shown) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (immediate || reduced || !this.dialog.isConnected) {
      this.hide();
      return;
    }
    if (this.dialog.classList.contains("closing") || this.dialog.classList.contains("folding")) return;
    clearTimeout(this.heightTimer);
    this.dialog.classList.add("closing");
    const ms = window.innerWidth < 640 ? 110 : 100;
    this.dismissTimer = setTimeout(() => this.hide(), ms);
  }

  hide() {
    if (!this.shown) return;
    this.shown = false;
    try {
      if (this.usePopover) this.dialog.hidePopover();
      else this.dialog.close();
    } catch { /* taken off the page, the browser has hidden it already */ }
    this.cleanup();
  }

  cleanup() {
    window.removeEventListener("touchmove", this.onWinTouchMove, { capture: true });
    window.removeEventListener("touchend", this.onWinTouchEnd, { capture: true });
    window.removeEventListener("touchcancel", this.onWinTouchCancel, { capture: true });
    window.removeEventListener("pointermove", this.onWinPointerMove, { capture: true });
    window.removeEventListener("pointerup", this.onWinPointerUp, { capture: true });
    window.removeEventListener("pointercancel", this.onWinPointerUp, { capture: true });
    clearTimeout(this.dismissTimer);
    clearTimeout(this.slideTimer);
    this.slideTimer = null;
    clearTimeout(this.heightTimer);
    clearTimeout(this.prefetchTimer);
    if (this.touchOrigin?.holdTimer) clearTimeout(this.touchOrigin.holdTimer);
    this.dialog.classList.remove("closing", "folding");
    this.animating = false;
    this.chartAnimDay = null;
    if (this.sheet) {
      this.sheet.style.height = "";
      this.sheet.style.transform = "";
      this.sheet.style.transition = "";
      this.sheet.style.opacity = "";
    }
    if (this.body) {
      this.body.classList.remove("scrubbing");
      this.body.style.transform = "";
      this.body.style.transition = "";
      this.body.style.opacity = "";
      this.resetChartTracks();
    }
    this.drag = null;
    this.touchOrigin = null;
    this.scrub = null;
    this.active = null;
  }

  resetWeather() {
    this.weatherData = null;
    this.weatherError = "";
    this.cache.clear();
  }

  refresh() {
    if (!this.open || !this.active || this.drag || this.wxTouching || this.touchOrigin || this.animating) return;
    this.dialog.classList.toggle("light", !!this.card.light);
    const scrollTop = this.body.scrollTop;
    this.renderSheet();
    this.body.scrollTop = scrollTop;
  }

  // ---------- Weather + Solar fetching ----------
  async ensureWeather() {
    if (this.weatherPending) return;
    const { latitude, longitude, panelsLatitude, panelsLongitude } = this.location();
    const arrays = this.card.config.solar.arrays || [];
    const windUnit = this.windUnitPref();
    this.weatherPending = true;
    this.weatherError = "";
    try {
      this.weatherData = await fetchOpenMeteoForecast({ latitude, longitude, panelsLatitude, panelsLongitude, arrays, windUnit });
    } catch (err) {
      const fallback = await buildHaWeatherFallback(this.card._hass, this.card.config.weather);
      if (fallback) this.weatherData = fallback;
      else this.weatherError = err.message || "Could not load weather forecast";
    } finally {
      this.weatherPending = false;
      if (this.open && !this.drag && !this.touchOrigin && !this.animating) {
        if (this.active?.part === "weather") {
          const fromH = this.sheet.getBoundingClientRect().height;
          this.renderSheet();
          this.animateSheetHeight(fromH);
        } else if (this.active?.part === "solar") {
          this.redrawChartsAndKpis();
        }
      }
    }
  }

  // ---------- HA History & Statistics fetchers ----------
  async fetchSeries(tab, day, period) {
    const hass = this.card._hass;
    const [startMs, endMs] = popBounds(day, period);
    const startSec = Math.floor(startMs / 1000);
    const endSec = Math.floor(endMs / 1000);
    const nowSec = Math.floor(Date.now() / 1000);
    const isOverview = period !== "Day";
    const bucketSec = POPUP_PERIODS[period].bucket;

    let line = [], averages = [];
    const fetchDayEntity = async (entityId, opts) => {
      if (!entityId || !hass || startSec >= nowSec) return [];
      const res = await hass.callWS({
        type: "history/history_during_period",
        start_time: new Date(startMs).toISOString(),
        end_time: new Date(Math.min(endMs, Date.now())).toISOString(),
        entity_ids: [entityId],
        minimal_response: true, no_attributes: true, significant_changes_only: false,
      });
      const sc = entityScale(hass, entityId, opts.kind);
      return resampleHaDay(res?.[entityId] || [], startSec, endSec, nowSec, { ...sc, invert: opts.invert, abs: opts.abs });
    };

    const fetchOverviewEntity = async (entityId, opts) => {
      if (!entityId || !hass || startSec >= nowSec) return { line: [], averages: [] };
      const sc = entityScale(hass, entityId, opts.kind);
      const statPeriod = POPUP_PERIODS[period].statPeriod;
      try {
        const res = await hass.callWS({
          type: "recorder/statistics_during_period",
          start_time: new Date(startMs).toISOString(),
          end_time: new Date(Math.min(endMs, Date.now())).toISOString(),
          statistic_ids: [entityId], period: statPeriod, types: ["mean", "min", "max"],
        });
        const list = res?.[entityId] || [];
        if (list.length) {
          const xf = (v) => {
            if (typeof v !== "number" || !Number.isFinite(v)) return null;
            let n = sc.kind === "tempF" ? ((v - 32) * 5) / 9 : v * sc.scale;
            if (opts.invert) n = -n;
            if (opts.abs) n = Math.abs(n);
            return n;
          };
          const bins = new Map();
          for (const item of list) {
            const ts = parseStatTs(item.start);
            const m = xf(item.mean), mn = xf(item.min ?? item.mean), mx = xf(item.max ?? item.mean);
            if (m === null) continue;
            const lo = Math.min(mn ?? m, mx ?? m), hi = Math.max(mn ?? m, mx ?? m);
            const slot = Math.floor((ts - startSec) / bucketSec);
            if (slot < 0) continue;
            const b = bins.get(slot);
            if (b) { b[0] = Math.min(b[0], lo); b[1] = Math.max(b[1], hi); b[2] += m; b[3] += 1; }
            else bins.set(slot, [lo, hi, m, 1]);
          }
          const slots = [...bins.keys()].sort((a, b) => a - b);
          return {
            line: slots.map((s) => [startSec + s * bucketSec, bins.get(s)[0], bins.get(s)[1]]),
            averages: slots.map((s) => [startSec + s * bucketSec, bins.get(s)[2] / bins.get(s)[3]]),
          };
        }
      } catch { /* fall through to history */ }
      if (period === "Week" || period === "Month") {
        const raw = await fetchDayEntity(entityId, opts);
        return bucketOverviewRows(raw, startSec, bucketSec);
      }
      return { line: [], averages: [] };
    };

    if (tab.entity || tab.plus || tab.minus) {
      if (!isOverview) {
        if (tab.entity) line = await fetchDayEntity(tab.entity, tab);
        else {
          const [p, m] = await Promise.all([
            tab.plus ? fetchDayEntity(tab.plus, { ...tab, invert: false }) : [],
            tab.minus ? fetchDayEntity(tab.minus, { ...tab, invert: false }) : [],
          ]);
          line = combineDayPairs(p, m, !!tab.invert);
        }
      } else if (tab.entity) {
        ({ line, averages } = await fetchOverviewEntity(tab.entity, tab));
      } else {
        const [p, m] = await Promise.all([
          tab.plus ? fetchOverviewEntity(tab.plus, { ...tab, invert: false }) : { line: [], averages: [] },
          tab.minus ? fetchOverviewEntity(tab.minus, { ...tab, invert: false }) : { line: [], averages: [] },
        ]);
        const pMap = new Map(p.averages), mMap = new Map(m.averages);
        const allT = [...new Set([...pMap.keys(), ...mMap.keys()])].sort((a, b) => a - b);
        averages = allT.map((t) => {
          const val = (pMap.get(t) || 0) - (mMap.get(t) || 0);
          return [t, tab.invert ? -val : val];
        });
        line = averages.map(([t, v]) => [t, v, v]);
      }
    }

    const aheadPts = tab.aheadKey ? this.weatherData?.ahead?.[tab.aheadKey] : null;
    if (!tab.entity && !tab.plus && !tab.minus && aheadPts?.length) {
      const inRange = aheadPts.filter(([t]) => t >= startSec && t < Math.min(endSec, nowSec + 300));
      if (!isOverview) line = inRange;
      else ({ line, averages } = bucketOverviewRows(inRange, startSec, bucketSec));
    }

    let ref = [], refAverages = [];
    const refPts = tab.refAheadKey ? this.weatherData?.ahead?.[tab.refAheadKey] : null;
    if (refPts?.length) {
      const inRange = refPts.filter(([t]) => t >= startSec - 3600 && t <= endSec);
      if (!isOverview) ref = inRange;
      else {
        const b = bucketOverviewRows(inRange.filter(([t]) => t >= startSec && t < endSec), startSec, bucketSec);
        ref = b.line; refAverages = b.averages;
      }
    }

    let cut = null;
    if (aheadPts?.length) {
      const merged = mergeAheadPoints(line, averages, aheadPts, startSec, endSec, bucketSec, isOverview, nowSec, tab.aheadKey === "solar");
      line = merged.line; averages = merged.averages; cut = merged.cut;
    }

    return { line, averages, ref, refAverages, cut };
  }

  cacheEntry(tab, day, period, quiet = false) {
    if (!tab) return null;
    const [start, end] = popBounds(day, period);
    const wTag = tab.aheadKey || tab.refAheadKey ? (this.weatherData ? "w1" : "w0") : "";
    const key = `${tab.id}|${period}|${start}|${wTag}`;
    let e = this.cache.get(key);
    const fresh = e && (e.data || e.error) && (end <= popToday() || Date.now() - e.at < 60000);
    if (!fresh && !e?.pending) {
      e = e || {};
      e.pending = true;
      this.cache.set(key, e);
      this.fetchSeries(tab, day, period)
        .then((data) => { e.data = data; e.error = null; })
        .catch((err) => { e.error = err?.message || "Could not load history"; })
        .finally(() => {
          e.pending = false;
          e.at = Date.now();
          if (!this.open || !this.active) return;
          const adjDay = this.touchOrigin?.chartAdjDay ?? this.chartAnimDay;
          if (adjDay != null && this.period === period && popBounds(adjDay, this.period)[0] === start) {
            this.refreshChartNeighbor(adjDay);
          }
          if (this.period === period && popBounds(this.day, this.period)[0] === start) {
            this.redrawChartsAndKpis();
          }
        });
    }
    return e;
  }

  fetchSolarMade(ymd, isToday) {
    const entityId = this.card.config.solar.entity;
    if (!entityId || !this.card._hass) return null;
    let m = this.solarMadeCache.get(ymd);
    if (!m) { m = { at: 0, rows: null, pending: false }; this.solarMadeCache.set(ymd, m); }
    if (m.pending || Date.now() - m.at < (isToday ? 120000 : 1800000)) return m;
    m.pending = true;
    const start = new Date(`${ymd}T00:00:00`), next = new Date(start);
    next.setDate(next.getDate() + 1);
    const startMs = start.getTime(), endMs = Math.min(next.getTime(), Date.now());
    if (endMs <= startMs) { m.rows = []; m.at = Date.now(); m.pending = false; return m; }
    this.card._hass.callWS({
      type: "history/history_during_period",
      start_time: new Date(startMs).toISOString(),
      end_time: new Date(endMs).toISOString(),
      entity_ids: [entityId],
      minimal_response: true, no_attributes: true, significant_changes_only: false,
    }).then((res) => {
      const sc = entityScale(this.card._hass, entityId, "power");
      m.rows = resampleHaDay(res?.[entityId] || [], Math.floor(startMs / 1000), Math.floor(next.getTime() / 1000), Math.floor(Date.now() / 1000), { ...sc, abs: true });
    }).catch(() => { m.rows = m.rows || []; })
      .finally(() => {
        m.at = Date.now();
        m.pending = false;
        if (this.open && (this.active?.part === "solar" || this.active?.part === "weather")) this.renderSheet();
      });
    return m;
  }

  // ---------- Part specs ----------
  buildSpec(state) {
    const cfg = this.card.config;
    const { part, extraEntity, wxTab = 0 } = this.active;
    const solarColor = themed(cfg, "solar", "color") || "#d6a62c";
    const gridColor = themed(cfg, "grid", "color") || "#cfd3d6";
    const b1Color = themed(cfg, "battery1", "color") || "#4dbd80";
    const b2Color = themed(cfg, "battery2", "color") || "#4aa5f2";
    const evColor = themed(cfg, "ev", "color") || "#9b7bea";
    const homeColor = "#4aa5f2";

    if (part === "battery1" || part === "battery2") {
      const c = cfg[part], s = state[part], color = part === "battery1" ? b1Color : b2Color;
      const primary = (c.power || c.discharge || c.charge) ? {
        id: `${part}-power`, label: "Power", entity: c.power, plus: c.discharge, minus: c.charge,
        invert: !!c.invert, kind: "power", signed: true, color,
        topCorner: "Discharge", bottomCorner: "Charge",
        posLabel: "Discharging", negLabel: "Charging",
      } : null;
      const secondary = c.soc ? {
        id: `${part}-soc`, label: "Charge Level", entity: c.soc, kind: "raw",
        unit: "%", digits: 0, min: 0, max: 100, color, live: s.soc,
      } : null;
      return {
        part, title: c.name || (part === "battery1" ? "Battery 1" : "Battery 2"),
        color, primary, secondary, kpiKind: "battery", showFlow: true,
        moreInfo: c.power || c.soc || c.discharge || c.charge || "",
      };
    }

    if (part === "grid") {
      const c = cfg.grid;
      const primary = (c.entity || c.import || c.export) ? {
        id: "grid-power", label: "Power", entity: c.entity, plus: c.import, minus: c.export,
        invert: !!c.invert, kind: "power", signed: true, color: gridColor, negColor: solarColor,
        topCorner: "Import", bottomCorner: "Export",
        posLabel: "Importing", negLabel: "Exporting",
      } : null;
      const secondary = c.voltage ? {
        id: "grid-voltage", label: "AC Voltage", entity: c.voltage, kind: "voltage",
        unit: " V", digits: 1, color: "var(--accent)", live: state.gridVoltage,
      } : null;
      return {
        part, title: c.name || "Grid", color: gridColor, primary, secondary,
        kpiKind: "grid", showFlow: true,
        tags: state.offgrid ? `<div class="sd-tags"><span class="ef-tag ${state.gridVoltage === 0 ? "err" : "warn"}">${state.gridVoltage === 0 ? "Off-grid · Grid voltage lost" : "Off-grid"}</span></div>` : "",
        moreInfo: c.entity || c.import || c.export || c.voltage || "",
      };
    }

    if (part === "home") {
      const c = cfg.home;
      const clickedExtra = extraEntity ? c.extras.find((e) => e.entity === extraEntity) : null;
      const primary = clickedExtra ? {
        id: `extra-${clickedExtra.entity}`, label: clickedExtra.name || clickedExtra.entity,
        entity: clickedExtra.entity, invert: !!clickedExtra.invert, kind: "power", signed: false,
        color: "var(--accent)", posLabel: "Drawing",
      } : c.entity ? {
        id: "home-power", label: c.name || "Home", entity: c.entity,
        invert: !!c.invert, kind: "power", signed: false, color: homeColor, posLabel: "Using",
      } : null;
      return {
        part, title: clickedExtra ? (clickedExtra.name || this.card._hass?.states?.[clickedExtra.entity]?.attributes?.friendly_name || clickedExtra.entity) : (c.name || "Home"),
        color: homeColor, primary, secondary: null, kpiKind: "home", showFlow: true, showExtras: c.extras.length > 0,
        moreInfo: clickedExtra?.entity || c.entity || c.extras[0]?.entity || "",
      };
    }

    if (part === "ev") {
      const c = cfg.ev;
      const primary = c.entity ? {
        id: "ev-power", label: "Power", entity: c.entity, invert: !!c.invert,
        kind: "power", signed: true, color: evColor, negColor: b1Color,
        topCorner: "Charge", bottomCorner: "Discharge",
        posLabel: "Charging", negLabel: "Feeding home",
      } : null;
      const secondary = c.soc ? {
        id: "ev-soc", label: "Charge Level", entity: c.soc, kind: "raw",
        unit: "%", digits: 0, min: 0, max: 100, color: evColor, live: state.evSoc,
      } : null;
      return {
        part, title: c.name || "EV", color: evColor, primary, secondary,
        kpiKind: "ev", showFlow: true,
        moreInfo: c.entity || c.soc || "",
      };
    }

    if (part === "solar") {
      const c = cfg.solar;
      const primary = c.entity ? {
        id: "solar-power", label: "Solar", entity: c.entity, abs: true, kind: "power", signed: false,
        color: solarColor, posLabel: "Generating",
      } : null;
      return {
        part, title: c.name || "Solar", color: solarColor, primary, secondary: null,
        kpiKind: "solar", showFlow: true,
        moreInfo: c.entity || "",
      };
    }

    // Weather view (full weather + solar/sky day pages).
    return {
      part: "weather", title: "Weather", color: "var(--accent)",
      primary: null, secondary: null, kpiKind: "weather", showWeatherPanel: true,
      moreInfo: cfg.weather || cfg.temperature || "",
    };
  }

  lastAllowedDay() {
    const u = this.activeSpec?.until;
    return u ? Math.max(popToday(), popMidnight(u * 1000)) : popToday();
  }

  stepDate(day, period, dir) {
    const [start, end] = popBounds(day, period);
    const next = dir < 0 ? popAddDays(start, -1) : end;
    if (next > this.lastAllowedDay()) return null;
    const t = popToday();
    return dir > 0 && next <= t && popBounds(next, period)[1] > t ? t : next;
  }

  resetChartTracks() {
    if (!this.body) return;
    for (const tr of this.body.querySelectorAll(".ef-chart-track")) {
      tr.style.transition = "";
      tr.style.transform = "";
      const adj = tr.querySelector(".ef-chart-adj");
      if (adj) { adj.innerHTML = ""; adj.style.left = ""; }
    }
  }

  mountChartNeighbor(dir, o) {
    o.chartAdjDir = dir;
    const spec = this.activeSpec;
    const targetDay = spec ? this.stepDate(this.day, this.period, dir) : null;
    o.chartAdjDay = targetDay;
    const leftCss = dir > 0 ? "100%" : "-100%";
    const pairs = [
      ['[data-chart="primary"]', spec?.primary, true, "main-adj"],
      ['[data-chart="secondary"]', spec?.secondary, false, "sub-adj"],
    ];
    for (const [sel, tab, isPrimary, chartId] of pairs) {
      const adj = this.body.querySelector(`${sel} .ef-chart-adj`);
      if (!adj) continue;
      if (targetDay == null || !tab) {
        adj.innerHTML = "";
        adj.style.left = "";
        continue;
      }
      const entry = this.cacheEntry(tab, targetDay, this.period, true);
      adj.style.left = leftCss;
      adj.innerHTML = this.renderChart(tab, entry, { isPrimary, chartId, dayOverride: targetDay });
    }
  }

  refreshChartNeighbor(targetDay) {
    const spec = this.activeSpec;
    if (!spec || targetDay == null) return;
    const pairs = [
      ['[data-chart="primary"]', spec.primary, true, "main-adj"],
      ['[data-chart="secondary"]', spec.secondary, false, "sub-adj"],
    ];
    for (const [sel, tab, isPrimary, chartId] of pairs) {
      const adj = this.body.querySelector(`${sel} .ef-chart-adj`);
      if (!adj || !tab) continue;
      const entry = this.cacheEntry(tab, targetDay, this.period, true);
      adj.innerHTML = this.renderChart(tab, entry, { isPrimary, chartId, dayOverride: targetDay });
    }
  }

  prefetchAdjacentPeriods(spec, pEntry, sEntry) {
    if (!spec) return;
    for (const dir of [-1, 1]) {
      const target = this.stepDate(this.day, this.period, dir);
      if (target == null) continue;
      if (pEntry?.data && spec.primary) this.cacheEntry(spec.primary, target, this.period, true);
      if (sEntry?.data && spec.secondary) this.cacheEntry(spec.secondary, target, this.period, true);
    }
  }

  shiftDay(dir, animate = false) {
    const target = this.stepDate(this.day, this.period, dir);
    if (target == null) return;
    const st = this.body.scrollTop;
    this.day = target;
    this.scrub = null;
    this.renderSheet();
    this.body.scrollTop = st;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (animate && !reduced) {
      const tracks = [...this.body.querySelectorAll(".ef-chart-track")];
      const enterX = dir > 0 ? 48 : -48;
      for (const tr of tracks) {
        tr.style.transition = "none";
        tr.style.transform = `translateX(${enterX}px)`;
      }
      if (tracks[0]) void tracks[0].offsetWidth;
      for (const tr of tracks) {
        tr.style.transition = "transform .18s cubic-bezier(.22, 1, .36, 1)";
        tr.style.transform = "translateX(0px)";
      }
      clearTimeout(this.slideTimer);
      this.slideTimer = setTimeout(() => {
        this.slideTimer = null;
        for (const tr of tracks) { tr.style.transition = ""; tr.style.transform = ""; }
      }, 190);
    }
  }

  scrubAtRect(rect, clientX) {
    if (!rect || !rect.width) return;
    const { bucket } = POPUP_PERIODS[this.period];
    const [start, end] = popBounds(this.day, this.period);
    const frac = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const at = start + frac * (end - start);
    const step = bucket * 1000;
    const offset = this.period === "Day" ? Math.round((at - start) / step) : Math.floor((at - start) / step);
    let ts = start + offset * step;

    const spec = this.activeSpec;
    const pLine = spec?.primary ? (this.cacheEntry(spec.primary, this.day, this.period, true)?.data?.line || []) : [];
    const sLine = spec?.secondary ? (this.cacheEntry(spec.secondary, this.day, this.period, true)?.data?.line || []) : [];
    const firsts = [pLine[0]?.[0], sLine[0]?.[0]].filter((v) => typeof v === "number");
    const lasts = [pLine[pLine.length - 1]?.[0], sLine[sLine.length - 1]?.[0]].filter((v) => typeof v === "number");
    if (firsts.length && lasts.length) {
      ts = Math.min(Math.max(...lasts) * 1000, Math.max(Math.min(...firsts) * 1000, ts));
    } else {
      const maxAt = spec?.until ? end - 1 : Math.min(Date.now(), end - 1);
      const maxTs = start + Math.max(0, Math.floor((maxAt - start) / step)) * step;
      ts = Math.min(maxTs, Math.max(start, ts));
    }
    if (ts !== this.scrub) {
      this.scrub = ts;
      this.redrawChartsAndKpis();
    }
  }

  // ---------- Chart SVG Renderer ----------
  renderChart(tab, entry, { isPrimary, chartId, dayOverride } = {}) {
    if (!tab) return "";
    const fallbackW = Math.min(this.active?.part === "weather" ? 620 : 470, (window.innerWidth || 440) - 16);
    const W = Math.max(280, Math.round((this.open ? this.body.clientWidth : 0) || fallbackW));
    const H = isPrimary ? 240 : 92;
    const TOP = isPrimary ? 14 : 10, BOTTOM = H - 24;
    const isAdj = dayOverride !== undefined;
    const day = isAdj ? dayOverride : this.day;
    const { period } = this;
    const { bucket, ticks, parts } = POPUP_PERIODS[period];
    const [start, end] = popBounds(day, period);
    const overview = period !== "Day";
    const line = entry?.data?.line || [];
    const averages = entry?.data?.averages || [];
    const ref = entry?.data?.ref || [];
    const refAverages = entry?.data?.refAverages || [];
    const cut = entry?.data?.cut ?? null;

    const values = overview ? line.flatMap(([, l, h]) => [l, h]) : line.map((p) => p[1]);
    const refs = overview ? ref.flatMap(([, l, h]) => [l, h]) : ref.map((p) => p[1]);
    const isPower = tab.kind === "power";
    const signed = Boolean(tab.signed);

    let lo, hi, yTicks, fmtYTick;
    if (isPower) {
      const sc = nicePowerScale([...values, ...refs], signed);
      lo = sc.lo; hi = sc.hi; yTicks = sc.ticks; fmtYTick = sc.fmtTick;
    } else if (tab.min !== undefined && tab.max !== undefined) {
      lo = tab.min; hi = tab.max;
      yTicks = [lo, hi];
      fmtYTick = (v, isTop) => (isTop ? `${v}${tab.unit || ""}` : String(v));
    } else {
      const all = [...values, ...refs];
      const rawLo = all.length ? Math.min(...all) : 0;
      const rawHi = all.length ? Math.max(...all) : 1;
      const pad = Math.max((rawHi - rawLo) * 0.14, 0.5);
      lo = tab.min ?? Math.floor(rawLo - pad);
      hi = tab.max ?? Math.ceil(rawHi + pad);
      if (!(hi > lo)) hi = lo + 1;
      yTicks = [lo, hi];
      fmtYTick = (v) => (tab.format ? tab.format(v) : `${Math.round(v)}${tab.unit || ""}`);
    }

    const x = (ts) => ((ts * 1000 - start) / (end - start)) * W;
    const bucketEnd = (ts) => Math.min(ts + bucket, end / 1000);
    const bucketMid = (ts) => (ts + bucketEnd(ts)) / 2;
    const plotX = overview ? (ts) => x(bucketMid(ts)) : x;
    const y = (v) => BOTTOM - ((v - lo) / (hi - lo)) * (BOTTOM - TOP);
    const f = (n) => n.toFixed(1);
    const zeroY = signed ? y(0) : BOTTOM;
    const baseY = f(zeroY);

    const zeroTol = isPower ? (tab.id?.startsWith("extra-") ? 1 : 25) : 0;
    const hideZero = zeroTol > 0;
    const rawSamples = overview ? line.map(([at, l, h]) => [at, popPointAt(averages, at)?.[1] ?? (l + h) / 2, l, h]) : line;
    const samples = hideZero
      ? rawSamples.map((p) => (overview
        ? (Math.abs(p[1]) < zeroTol && Math.abs(p[2]) < zeroTol && Math.abs(p[3]) < zeroTol ? [p[0], 0, 0, 0] : p)
        : (Math.abs(p[1]) < zeroTol ? [p[0], 0] : p)))
      : rawSamples;
    const gapLimit = (overview ? 1 : 2) * bucket;
    const past = cut === null ? samples : samples.filter((p) => p[0] < cut);
    const ahead = cut === null ? [] : samples.filter((p) => p[0] >= cut);
    if (ahead.length && past.length && ahead[0][0] - past[past.length - 1][0] <= gapLimit) ahead.unshift(past[past.length - 1]);

    const buildPaths = (list) => {
      const runs = [];
      for (const p of list) {
        const run = runs[runs.length - 1];
        if (run && p[0] - run[run.length - 1][0] <= gapLimit) run.push(p);
        else runs.push([p]);
      }
      const linePath = runs.map((r) => {
        const steps = r.slice(1).map(([at, v], i) => {
          const cmd = hideZero && v === 0 && r[i][1] === 0 ? "M" : "L";
          return `${cmd}${f(plotX(at))} ${f(y(v))}`;
        }).join("");
        const lone = r.length === 1 && (!hideZero || r[0][1] !== 0) ? "h1" : "";
        return `M${f(plotX(r[0][0]))} ${f(y(r[0][1]))}${steps}${lone}`;
      }).join("");
      const connected = runs.filter((r) => r.length > 1);
      const coords = (r, idx) => r.map((p) => `${f(plotX(p[0]))} ${f(y(p[idx]))}`).join("L");
      const areaPath = connected.map((r) =>
        `M${f(plotX(r[0][0]))} ${baseY}L${coords(r, 1)}L${f(plotX(r[r.length - 1][0]))} ${baseY}Z`).join("");
      const bandPath = overview ? connected.map((r) =>
        `M${coords(r, 3)}L${coords(r.slice().reverse(), 2)}Z`).join("") : "";
      return { linePath, areaPath, bandPath };
    };
    const main = buildPaths(past);
    const fut = buildPaths(ahead);

    const refSamples = overview ? refAverages : ref;
    const refPath = refSamples.length > 1 ? smoothPath(refSamples.map(([at, v]) => [plotX(at), y(v)])) : "";

    // Horizontal gridlines & right-side scale labels.
    const hGrid = [];
    for (let i = 0; i < yTicks.length; i++) {
      const tv = yTicks[i], py = y(tv), isTop = i === yTicks.length - 1;
      if (tv !== 0 || !signed) hGrid.push(`<line class="c-rule" x1="0" x2="${W}" y1="${f(py)}" y2="${f(py)}"/>`);
      const labelY = isTop ? py + 12 : py - 4;
      hGrid.push(`<text class="c-scale" x="${W - 8}" y="${f(labelY)}" text-anchor="end">${popEsc(fmtYTick(tv, isTop))}</text>`);
    }

    // Time axis vertical dashed lines, baseline dots, and labels.
    const h12 = this.hour12();
    const partStart = (i) => (period === "Year" ? new Date(new Date(start).getFullYear(), i, 1).getTime() : popAddDays(start, i));
    const partNames = overview && parts ? Array.from({ length: parts }, (_, i) => {
      const fmt = period === "Year" ? (W / 12 >= 30 ? popShortMonth : popNarrowMonth) : popShortWeekday;
      return [(partStart(i) + partStart(i + 1)) / 2, fmt.format(partStart(i))];
    }) : [];
    const timeTicks = overview && parts
      ? Array.from({ length: parts - 1 }, (_, i) => [partStart(i + 1), "", true])
      : overview
        ? ticks.map((offset) => { const dt = popAddDays(start, offset); return [dt, popShortDate.format(dt)]; })
        : Array.from({ length: 23 }, (_, i) => {
          const hour = i + 1, dt = new Date(day).setHours(hour, 0, 0, 0);
          return [dt, hour % 6 === 0 ? fmtPopupHourTick(dt, h12) : ""];
        });
    const axis = [];
    for (const [at, label, drawLine] of timeTicks) {
      if (at >= end) break;
      const hx = f(x(at / 1000));
      if (label || drawLine) axis.push(`<line class="c-grid-v" x1="${hx}" x2="${hx}" y1="${TOP}" y2="${BOTTOM}"/>`);
      if (label) axis.push(`<text class="c-tick" x="${hx}" y="${H - 6}" text-anchor="middle">${popEsc(label)}</text>`);
      axis.push(`<circle class="c-dot${label ? " c-dot-major" : ""}" cx="${hx}" cy="${baseY}" r="${label ? 1.4 : 1.1}"/>`);
    }
    for (const [at, label] of partNames) {
      axis.push(`<text class="c-tick" x="${f(x(at / 1000))}" y="${H - 6}" text-anchor="middle">${popEsc(label)}</text>`);
    }

    // Corner labels for signed charts ("Discharge" / "Charge", "Import" / "Export").
    let corners = "";
    if (signed && tab.topCorner && tab.bottomCorner) {
      corners = `<text class="c-corner" x="8" y="${TOP + 12}">${popEsc(tab.topCorner)}</text>
        <text class="c-corner" x="8" y="${BOTTOM - 5}">${popEsc(tab.bottomCorner)}</text>`;
    }

    // Scrub cursor or live halo dot.
    let marker = "";
    if (!isAdj && this.scrub !== null) {
      const ts = this.scrub / 1000;
      const mx = f(overview ? plotX(ts) : x(ts));
      marker = `<line class="c-cursor" x1="${mx}" x2="${mx}" y1="${TOP}" y2="${BOTTOM}"/>`;
      const pt = popPointAt(samples, ts);
      if (pt) {
        const my = f(y(pt[1]));
        const negStyle = signed && tab.negColor && pt[1] < 0 ? ` style="--c:${tab.negColor}"` : "";
        marker += `<circle class="c-mark-halo" cx="${mx}" cy="${my}" r="11"${negStyle}/><circle class="c-mark-core" cx="${mx}" cy="${my}" r="3.5"${negStyle}/>`;
      }
    } else if (past.length && !overview && day === popToday()) {
      const last = past[past.length - 1];
      if (Date.now() - last[0] * 1000 <= 3 * POPUP_BUCKET_S * 1000) {
        const lx = f(x(last[0])), ly = f(y(last[1]));
        const negStyle = signed && tab.negColor && last[1] < 0 ? ` style="--c:${tab.negColor}"` : "";
        marker = `<circle class="c-now-ring" cx="${lx}" cy="${ly}" r="10"${negStyle}/><circle class="c-now-halo" cx="${lx}" cy="${ly}" r="7.5"${negStyle}/><circle class="c-now-core" cx="${lx}" cy="${ly}" r="3.4"${negStyle}/>`;
      }
    }

    // Gradient defs (unique per chartId).
    const fillId = `ef-g-${chartId}`, lineGradId = `ef-lg-${chartId}`;
    let defs;
    const negColor = tab.negColor || tab.color;
    if (signed) {
      const split = Math.max(0, Math.min(1, (zeroY - TOP) / (BOTTOM - TOP)));
      const vert = `gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${TOP}" y2="${BOTTOM}"`;
      defs = `<linearGradient id="${fillId}" ${vert}>
        <stop offset="0" style="stop-color:var(--c);stop-opacity:.38"/>
        <stop offset="${split}" style="stop-color:var(--c);stop-opacity:.04"/>
        <stop offset="${split}" style="stop-color:var(--neg);stop-opacity:.04"/>
        <stop offset="1" style="stop-color:var(--neg);stop-opacity:.38"/>
      </linearGradient>${tab.negColor ? `<linearGradient id="${lineGradId}" ${vert}>
        <stop offset="${split}" style="stop-color:var(--c)"/><stop offset="${split}" style="stop-color:var(--neg)"/>
      </linearGradient>` : ""}`;
    } else {
      defs = `<linearGradient id="${fillId}" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" style="stop-color:var(--c);stop-opacity:.36"/><stop offset="1" style="stop-color:var(--c);stop-opacity:.03"/>
      </linearGradient>`;
    }
    const strokeStyle = signed && tab.negColor ? ` style="stroke:url(#${lineGradId})"` : "";
    const loading = !line.length && !refs.length && entry?.pending && !entry.data;
    const empty = !loading && !line.length && !refs.length
      ? (entry?.error ? popEsc(entry.error) : `No data for this ${period.toLowerCase()}`)
      : "";

    return `<svg viewBox="0 0 ${W} ${H}" style="--c:${tab.color || "var(--accent)"};--neg:${negColor};--fill:url(#${fillId})" role="img" aria-label="${popEsc(tab.label)}">
      <defs>${defs}</defs>
      ${hGrid.join("")}
      ${axis.join("")}
      ${main.bandPath ? `<path class="c-band" d="${main.bandPath}"/>` : ""}
      ${main.areaPath ? `<path class="c-area" d="${main.areaPath}"/>` : ""}
      ${refPath ? `<path class="c-ref" d="${refPath}"/>` : ""}
      ${main.linePath ? `<path class="c-line" d="${main.linePath}"${strokeStyle}/>` : ""}
      ${fut.bandPath ? `<path class="c-band c-ahead-band" d="${fut.bandPath}"/>` : ""}
      ${fut.linePath ? `<path class="c-line c-ahead" d="${fut.linePath}"/>` : ""}
      ${corners}
      ${marker}
    </svg>${loading ? '<div class="ef-skel ef-skel-chart" aria-hidden="true"></div>' : empty ? `<div class="c-empty">${empty}</div>` : ""}`;
  }

  // ---------- KPI Row (shows period totals or live scrub reading) ----------
  renderKpis(spec, primaryEntry, secondaryEntry, state) {
    const kpi = (lbl, val, unit = "", icon = "") =>
      `<div class="ef-kpi"><span class="ef-kpi-lbl">${icon}${popEsc(lbl)}</span><div class="ef-kpi-val">${popEsc(val)}${unit ? `<small>${popEsc(unit)}</small>` : ""}</div></div>`;

    if (this.scrub !== null && spec.primary) {
      const ts = this.scrub / 1000;
      const pData = primaryEntry?.data;
      const pList = this.period === "Day" ? (pData?.line || []) : (pData?.averages || []);
      const pPt = popPointAt(pList, ts);
      const val = pPt?.[1] ?? null;
      const clock = this.period === "Day" ? fmtPopupClock(ts, this.hour12())
        : `${popShortDate.format(ts * 1000)} ${fmtPopupClock(ts, this.hour12())}`;
      let pText = "–", dirLbl = spec.primary.label;
      if (val !== null) {
        if (spec.primary.kind === "power") {
          pText = fmtPopupPower(Math.abs(val));
          if (spec.primary.signed) dirLbl = Math.abs(val) < 20 ? "Idle" : val > 0 ? spec.primary.posLabel : spec.primary.negLabel;
        } else if (spec.primary.format) {
          pText = spec.primary.format(val);
        } else {
          pText = `${val.toFixed(spec.primary.digits ?? 1)}${spec.primary.unit || ""}`;
        }
      }
      const items = [kpi(`${dirLbl} · ${clock}`, pText)];
      if (spec.secondary && secondaryEntry?.data) {
        const sList = this.period === "Day" ? (secondaryEntry.data.line || []) : (secondaryEntry.data.averages || []);
        const sPt = popPointAt(sList, ts);
        if (sPt) items.push(kpi(spec.secondary.label, `${sPt[1].toFixed(spec.secondary.digits ?? 0)}${spec.secondary.unit || ""}`));
      }
      return items.join("");
    }

    const loading = primaryEntry?.pending && !primaryEntry.data;
    const tot = integratePeriodKwh(primaryEntry?.data, this.period);
    const fmtKwh = (v) => (v === null ? "–" : v >= 100 ? v.toFixed(0) : v.toFixed(1));
    const skelKpi = (lbl, icon = "") =>
      `<div class="ef-kpi"><span class="ef-kpi-lbl">${icon}${popEsc(lbl)}</span><div class="ef-kpi-val"><span class="ef-skel ef-skel-val" aria-hidden="true"></span></div></div>`;

    if (spec.kpiKind === "battery") {
      if (loading) return skelKpi("Discharged", POP_IC.up) + skelKpi("Charged", POP_IC.down);
      return kpi("Discharged", fmtKwh(tot.pos), "kWh", POP_IC.up)
        + kpi("Charged", fmtKwh(tot.neg), "kWh", POP_IC.down);
    }
    if (spec.kpiKind === "grid") {
      if (loading) return skelKpi("Imported", POP_IC.down) + skelKpi("Exported", POP_IC.up);
      return kpi("Imported", fmtKwh(tot.pos), "kWh", POP_IC.down)
        + kpi("Exported", fmtKwh(tot.neg), "kWh", POP_IC.up);
    }
    if (spec.kpiKind === "solar") {
      const wantExp = this.period === "Day" && this.day === popToday() && (this.card.config.solar.arrays || []).length > 0;
      if (loading) return skelKpi("Generated", POP_IC.up) + skelKpi(wantExp ? "Expected" : "Peak");
      const items = [kpi("Generated", fmtKwh(tot.pos), "kWh", POP_IC.up)];
      const exp = wantExp ? this.weatherData?.solar?.days?.[this.dayYmd()] : null;
      if (exp != null) items.push(kpi("Expected", String(exp), "kWh"));
      else items.push(kpi("Peak", tot.peak !== null ? fmtPopupPower(tot.peak) : "–"));
      return items.join("");
    }
    if (spec.kpiKind === "home") {
      if (loading) return skelKpi("Consumed", POP_IC.up) + skelKpi("Peak");
      return kpi("Consumed", fmtKwh(tot.pos), "kWh", POP_IC.up)
        + kpi("Peak", tot.peak !== null ? fmtPopupPower(tot.peak) : "–");
    }
    if (spec.kpiKind === "ev") {
      if (loading) return skelKpi("Charged", POP_IC.down);
      const items = [kpi("Charged", fmtKwh(tot.pos), "kWh", POP_IC.down)];
      if (tot.neg !== null && tot.neg >= 0.05) items.push(kpi("Discharged", fmtKwh(tot.neg), "kWh", POP_IC.up));
      else if (state.evSoc !== null) items.push(kpi("Charge", String(Math.round(state.evSoc)), "%"));
      return items.join("");
    }
    if (spec.kpiKind === "weather" && spec.primary) {
      const pData = primaryEntry?.data;
      const vals = this.period === "Day" ? (pData?.line || []).map((p) => p[1]) : (pData?.line || []).flatMap(([, l, h]) => [l, h]);
      if (!vals.length) return kpi(spec.primary.label, "–");
      const lo = Math.min(...vals), hi = Math.max(...vals);
      const fmtV = (v) => (spec.primary.kind === "power" ? fmtPopupPower(v)
        : spec.primary.format ? spec.primary.format(v) : `${v.toFixed(spec.primary.digits ?? 1)}${spec.primary.unit || ""}`);
      return kpi("Low", fmtV(lo)) + kpi("High", fmtV(hi));
    }
    return "";
  }

  dayYmd() {
    const d = new Date(this.day);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  // ---------- Energy Flow & Extras Sections ----------
  renderEnergyFlow(state) {
    const cfg = this.card.config;
    const rows = [
      [cfg.solar.name || "Solar", state.solar, themed(cfg, "solar", "color"), "solar", ""],
      cfg.battery1.show && [cfg.battery1.name || "Battery 1", state.battery1.power, themed(cfg, "battery1", "color"), "battery1", "charging"],
      cfg.battery2.show && [cfg.battery2.name || "Battery 2", state.battery2.power, themed(cfg, "battery2", "color"), "battery2", "charging"],
      [cfg.grid.name || "Grid", state.offgrid ? 0 : state.grid, themed(cfg, "grid", "color"), "grid", "exporting"],
      state.ev !== null && [cfg.ev.name || "EV", state.ev !== null ? -state.ev : null, themed(cfg, "ev", "color"), "ev", "charging"],
    ].filter((r) => r && r[1] !== null && r[1] !== undefined && Math.abs(r[1]) >= 20);
    const sources = rows.filter(([, v]) => v > 0);
    const total = sources.reduce((s, [, v]) => s + v, 0);
    const house = state.home ?? (total || null);
    if (house === null && !rows.length) return "";
    const bar = sources.map(([n, v, c]) => `<i style="flex:${v};background:${c}" title="${popEsc(n)} ${fmtPopupPower(v)}"></i>`).join("");
    const tiles = rows.map(([n, v, c, , away]) => `
      <div class="ef-flow-tile" style="--c:${c}">
        <span class="ef-flow-dot"></span>
        <div class="ef-flow-meta"><small>${popEsc(n)}${v < 0 && away ? ` · ${popEsc(away)}` : ""}</small><b>${fmtPopupPower(Math.abs(v))}</b></div>
      </div>`).join("");
    const isCol = this.collapsed.has("flow");
    return `<section class="ef-section${isCol ? " collapsed" : ""}">
      <button type="button" class="ef-sec-head" data-sec-toggle="flow">
        <span class="ef-sec-title">Energy Flow <span class="ef-sec-val">${house !== null ? `${fmtPopupPower(house)} home` : ""}</span></span>
        <span class="ef-sec-chev">${POP_IC.chevUp}</span>
      </button>
      <div class="ef-sec-body bt-flow">
        ${total ? `<div class="bt-bar" role="img" aria-label="Power sources">${bar}</div>` : ""}
        ${tiles ? `<div class="ef-flow-grid">${tiles}</div>` : ""}
      </div>
    </section>`;
  }

  renderExtrasSection(state) {
    const cfg = this.card.config;
    if (!cfg.home.extras.length) return "";
    const cur = this.active.extraEntity;
    const tiles = [
      cfg.home.entity && `<button type="button" class="ef-flow-tile${!cur ? " active" : ""}" data-extra-select="" style="--c:#4aa5f2">
        <span class="ef-flow-dot"></span>
        <div class="ef-flow-meta"><small>${popEsc(cfg.home.name || "Home")}</small><b>${fmtPopupPower(state.home)}</b></div>
      </button>`,
      ...state.extras.map((ex) => `<button type="button" class="ef-flow-tile${cur === ex.entity ? " active" : ""}" data-extra-select="${popEsc(ex.entity)}" style="--c:var(--accent)">
        <span class="ef-flow-dot"></span>
        <div class="ef-flow-meta"><small>${popEsc(ex.name)}</small><b>${fmtPopupPower(ex.power)}</b></div>
      </button>`),
    ].filter(Boolean).join("");
    const isCol = this.collapsed.has("extras");
    return `<section class="ef-section${isCol ? " collapsed" : ""}">
      <button type="button" class="ef-sec-head" data-sec-toggle="extras">
        <span class="ef-sec-title">Loads <span class="ef-sec-val">${state.extras.length}</span></span>
        <span class="ef-sec-chev">${POP_IC.chevUp}</span>
      </button>
      <div class="ef-sec-body"><div class="ef-flow-grid">${tiles}</div></div>
    </section>`;
  }

  // ---------- Weather & Solar Forecast Panels (Screenshot 3) ----------
  renderSkyRow(sky, from, to, now) {
    const runs = [];
    for (const [t, , icon, day] of sky || []) {
      if (t + 1800 <= from || t - 1800 >= to) continue;
      const key = icon === "clear" || icon === "partly" ? icon + day : icon;
      const last = runs[runs.length - 1];
      if (last?.key === key && last.end === t - 1800) last.end = t + 1800;
      else runs.push({ key, icon, day: !!day, start: t - 1800, end: t + 1800 });
    }
    if (!runs.length) return "";
    const pct = (t) => ((Math.min(to, Math.max(from, t)) - from) / (to - from)) * 100;
    const icons = [], bands = [];
    for (const r of runs) {
      const a = pct(r.start), b = pct(r.end), mid = (a + b) / 2, isNow = now >= r.start && now < r.end;
      const cls = `wx-band-${r.icon}${r.day ? "" : " night"}${isNow ? " now" : ""}`;
      bands.push(`<span class="wx-band ${cls}" style="left:calc(${a.toFixed(2)}% + 1.5px);width:calc(${(b - a).toFixed(2)}% - 3px)"></span>`);
      const ic = { mid, rank: isNow ? 1000 : b - a, html: `<span class="wx-sky-ic${isNow ? " now" : ""}" style="left:clamp(12px, ${mid.toFixed(2)}%, calc(100% - 12px))">${wxIconSvg(r.icon, r.day)}</span>` };
      const before = icons[icons.length - 1];
      if (before && mid - before.mid < 8) { if (ic.rank > before.rank) icons[icons.length - 1] = ic; continue; }
      icons.push(ic);
    }
    return `<div class="wx-sky" aria-hidden="true"><div class="wx-sky-icons">${icons.map((i) => i.html).join("")}</div><div class="wx-bands">${bands.join("")}</div></div>`;
  }

  renderPvChart(w, day, state, title = "Solar") {
    const date = day?.date;
    if (!date) return "";
    const W = 1000, H = 96;
    const hasSolarForecast = !!w.solar, hasSolarSensor = !!this.card.config.solar.entity, isToday = day.offset === 0;
    const m = hasSolarSensor && !(day.offset > 0) ? this.fetchSolarMade(date, isToday) : null;
    const now = Date.now() / 1000;
    const pts = hasSolarForecast ? w.solar.points.filter(([, , dk]) => dk === date) : [];
    const lit = pts.filter(([, v]) => v > 0);
    const expected = day.solar;
    const live = isToday ? state.solar : null;
    const rows = m?.rows ? m.rows.filter(([t]) => t <= now) : [];
    let wh = 0;
    for (const [t, v] of rows) wh += (Math.max(0, v) * Math.min(300, Math.max(0, now - t))) / 3600;
    const actual = rows.map(([t, v]) => [t + 150, Math.max(0, v)]);
    if (typeof live === "number" && Number.isFinite(live) && actual.length) actual.push([now, Math.max(0, live)]);
    const over = !isToday || (lit.length && now > lit[lit.length - 1][0] + 1800);
    let sumHtml = "";
    if (rows.length && hasSolarForecast) sumHtml = `<b>${(wh / 1000).toFixed(1)}</b> kWh ${over ? "made" : "so far"} · <b>${expected ?? "–"}</b> expected`;
    else if (rows.length) sumHtml = `<b>${(wh / 1000).toFixed(1)}</b> kWh ${over ? "made" : "so far"}`;
    else if (hasSolarForecast) sumHtml = `<b>${expected ?? "–"}</b> kWh expected`;
    const headHtml = (hasSolarForecast || hasSolarSensor)
      ? `<div class="wx-pv-head"><span class="wx-pv-title">${popEsc(title)}</span><span class="wx-pv-sum">${sumHtml}</span></div>` : "";

    const rise = day.sunriseEpoch, set = day.sunsetEpoch;
    const maxLit = lit.length ? Math.max(...lit.map(([, e]) => e)) : 0;
    const gen = lit.filter(([, v]) => v >= Math.max(5, 0.02 * maxLit));
    const light = rows.filter(([, v]) => v > 0).map(([t]) => t + 150);
    let lo, hi;
    if (gen.length) [lo, hi] = [gen[0][0] - 3600, gen[gen.length - 1][0] + 3600];
    else if (Number.isFinite(rise) && Number.isFinite(set)) [lo, hi] = [rise - 1800, set + 1800];
    else if (light.length) [lo, hi] = [Math.min(...light) - 1800, Math.max(...light) + 1800];
    else return headHtml ? `<div class="wx-pv">${headHtml}</div>` : "";
    if (!(hi > lo)) return headHtml ? `<div class="wx-pv">${headHtml}</div>` : "";

    const from = Math.floor(lo / 1800) * 1800, to = Math.ceil(hi / 1800) * 1800;
    const peak = Math.max(100, ...pts.map(([, v]) => v), ...actual.map(([, v]) => v));
    const step = [100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000].find((s) => peak / s <= 4) || 20000;
    const grid = (hasSolarForecast || hasSolarSensor) ? Math.floor(peak / step) * step : 0;
    const top = peak * 1.12;
    const x = (t) => ((t - from) / (to - from)) * W, y = (v) => H - (v / top) * (H - 4);
    const curve = smoothPath(pts.filter(([t]) => t >= from - 3600 && t <= to + 3600).map(([t, v]) => [x(t), y(v)]));
    const area = actual.length > 1
      ? `M${x(actual[0][0]).toFixed(1)},${H}` + actual.map(([t, v]) => `L${x(t).toFixed(1)},${y(v).toFixed(1)}`).join("") + `L${x(actual[actual.length - 1][0]).toFixed(1)},${H}Z` : "";
    const sky = day.sky || [];
    const clouds = sky.filter(([t, c]) => typeof c === "number" && t >= from - 7200 && t <= to + 7200).map(([t, c]) => [x(t), H - (c / 100) * (H - 4)]);
    const cloudLine = smoothPath(clouds);
    const cloudArea = cloudLine ? `${cloudLine}L${clouds[clouds.length - 1][0].toFixed(1)},${H}L${clouds[0][0].toFixed(1)},${H}Z` : "";
    const fade = (id, color) => `<linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style="stop-color:${color};stop-opacity:.32"/><stop offset="1" style="stop-color:${color};stop-opacity:.04"/></linearGradient>`;
    const madeFill = `ef-pv-made-${date}`, cloudFill = `ef-pv-cloud-${date}`;
    const h12 = this.hour12(), ticks = [], every = to - from > 12 * 3600 ? 3 : 2;
    for (let t = Math.floor(from / 3600) * 3600 + 3600; t < to; t += 3600) {
      const hr = new Date(t * 1000).getHours();
      if (hr % every === 0 && x(t) > 0.05 * W && x(t) < 0.95 * W) {
        ticks.push(`<span style="left:${((x(t) / W) * 100).toFixed(2)}%">${popEsc(fmtPopupHm(`${String(hr).padStart(2, "0")}:00`, h12, true))}</span>`);
      }
    }
    const nowX = now > from && now < to ? x(now) : null;
    return `<div class="wx-pv">
      ${headHtml}
      ${this.renderSkyRow(sky, from, to, isToday ? now : -1)}
      <div class="wx-pv-chart">
        <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
          <defs>${area ? fade(madeFill, "var(--sun)") : ""}${cloudArea ? fade(cloudFill, "var(--muted)") : ""}</defs>
          ${cloudArea ? `<path class="wx-pv-cloud-fill" fill="url(#${cloudFill})" d="${cloudArea}"/><path class="wx-pv-cloud" d="${cloudLine}"/>` : ""}
          ${grid ? `<path class="wx-pv-grid" d="M0,${y(grid).toFixed(1)}H${W}"/>` : ""}
          <path class="wx-pv-grid" d="M0,${H - 0.5}H${W}"/>
          ${area ? `<path class="wx-pv-made" fill="url(#${madeFill})" d="${area}"/>` : ""}
          ${nowX !== null ? `<path class="wx-pv-now" d="M${nowX.toFixed(1)},0V${H}"/>` : ""}
          ${curve ? `<path class="wx-pv-expected" d="${curve}"/>` : ""}
        </svg>
        ${grid ? `<span class="wx-pv-scale" style="top:${((y(grid) / H) * 100).toFixed(1)}%">${grid >= 1000 ? `${grid / 1000} kW` : `${grid} W`}</span>` : ""}
        <div class="wx-pv-ticks">${ticks.join("")}</div>
      </div>
      <div class="wx-pv-key">${area ? '<span class="wx-pv-key-made">Made</span>' : ""}${curve ? '<span class="wx-pv-key-expected">Expected</span>' : ""}${cloudArea ? '<span class="wx-pv-key-cloud">Cloud cover</span>' : ""}</div>
    </div>`;
  }

  renderDayPages(w, state) {
    const pages = w?.dayPages;
    if (!pages?.length) return "";
    const h12 = this.hour12();
    const stripDates = new Set((w.days || []).map((d) => d.date));
    const arrow = (step, off, d, label) => `<button type="button" class="wx-dv-go" data-wx-go="${step}" aria-label="${label}" ${off ? "disabled" : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></button>`;
    const html = pages.map((p, i) => {
      const rain = p.offset < 0 ? (p.precip >= 0.1 ? `<span class="wx-rain">${p.precip} mm</span>` : "") : p.rain >= 10 ? `<span class="wx-rain">${p.rain}%</span>` : "";
      const sunStr = p.sunrise && p.sunset ? `${fmtPopupHm(p.sunrise, h12)}–${fmtPopupHm(p.sunset, h12)}` : "";
      // Today's condition, range, rain and daylight are already in the hero and days strip above.
      // Future days in the strip only add their condition text and daylight; past days show the full summary.
      let sumHtml = "";
      if (p.offset > 0 && stripDates.has(p.date)) {
        sumHtml = `<div class="wx-dv-sum" title="${popEsc(p.text)}">
          <span>${popEsc(p.text)}</span>
          ${sunStr ? `<span class="muted">Sun ${popEsc(sunStr)}</span>` : ""}
        </div>`;
      } else if (p.offset < 0 || !stripDates.has(p.date)) {
        sumHtml = `<div class="wx-dv-sum" title="${popEsc(p.text)}">
          ${wxIconSvg(p.icon)}<span>${popEsc(p.text)}</span>
          <span class="wx-range"><b>${this.fmtTemp(p.high, 0)}</b><span class="muted">${this.fmtTemp(p.low, 0)}</span></span>
          ${rain}
          ${sunStr ? `<span class="muted">Sun ${popEsc(sunStr)}</span>` : ""}
        </div>`;
      }
      return `<section class="wx-dv-page${p.offset === 0 ? " today" : ""}" data-wx-date="${popEsc(p.date)}" aria-label="${popEsc(p.label)}">
        <div class="wx-dv-head">
          ${arrow(-1, i === 0, "m14.5 6-6 6 6 6", "Day before")}
          <div class="wx-dv-title"><b>${popEsc(p.label)}</b><span class="muted">${popEsc(p.long)}</span></div>
          ${arrow(1, i === pages.length - 1, "m9.5 6 6 6-6 6", "Day after")}
        </div>
        ${sumHtml}
        ${this.renderPvChart(w, p, state, "Solar")}
      </section>`;
    }).join("");
    return `<div class="wx-dv"><div class="wx-dv-pages">${html}</div></div>`;
  }

  renderDaysStrip(w) {
    if (!w?.days?.length) return "";
    const pageDates = new Set((w.dayPages || []).map((p) => p.date));
    const showRain = w.days.some((d) => d.rain >= 10);
    const rain = (p) => (showRain ? `<small class="wx-rain">${p >= 10 ? `${p}%` : "&nbsp;"}</small>` : "");
    return `<div class="wx-days" style="--wx-days:${w.days.length}" aria-label="Next days">${w.days.map((d) => `
      <div class="wx-day" data-wx-strip="${popEsc(d.date)}" title="${popEsc(d.text)}"${pageDates.has(d.date) ? ` data-wx-jump="${popEsc(d.date)}"` : ""}>
        <span class="wx-when">${popEsc(d.label)}</span>
        ${wxIconSvg(d.icon)}
        <span class="wx-range"><b>${this.fmtTemp(d.high, 0)}</b><span class="muted">${this.fmtTemp(d.low, 0)}</span></span>
        ${rain(d.rain)}
        ${w.solar ? `<small class="wx-pv-day" title="Solar expected">${d.solar ?? "–"}<span> kWh</span></small>` : ""}
      </div>`).join("")}</div>`;
  }

  renderWeatherHero(state) {
    const w = this.weatherData;
    if (!w) {
      if (this.weatherPending) {
        return `<div class="ef-skel-wx" aria-busy="true" aria-label="Loading forecast">
          <div class="ef-skel-row">
            <div class="ef-skel ef-skel-box" style="width:52px;height:52px;border-radius:50%"></div>
            <div class="ef-skel ef-skel-box" style="width:140px;height:46px"></div>
          </div>
          <div class="ef-skel ef-skel-box" style="height:88px"></div>
          <div class="ef-skel ef-skel-box" style="height:150px"></div>
        </div>`;
      }
      return `<div class="wx-loading">${popEsc(this.weatherError || "No forecast available")}</div>`;
    }
    const c = w.current, today = w.days?.[0], h12 = this.hour12();
    const shownTemp = state.temperature ?? c.temperature;
    const hasStrip = Boolean(w.days?.length);
    const wind = c.wind !== null && c.wind !== undefined
      ? `${c.wind} ${popEsc(w.windUnit || "km/h")}${c.windFrom ? ` ${popEsc(c.windFrom)}` : ""}` : "";
    const sunStr = today?.sunrise && today?.sunset ? `${fmtPopupHm(today.sunrise, h12)}–${fmtPopupHm(today.sunset, h12)}` : "";
    const facts = [
      c.feelsLike !== null && c.feelsLike !== undefined ? ["Feels like", this.fmtTemp(c.feelsLike, 0)] : null,
      wind ? ["Wind", wind] : null,
      c.humidity !== null && c.humidity !== undefined ? ["Humidity", `${c.humidity}%`] : null,
      sunStr ? ["Sun", popEsc(sunStr)] : null,
    ].filter(Boolean);
    return `<div class="wx-block">
      <div class="wx-now">
        <div class="wx-main">
          <span class="wx-big">${wxIconSvg(c.icon, c.day)}</span>
          <div>
            <div class="zone-temp">${this.fmtTemp(shownTemp, 1)}<small>${this.tempUnit()}</small></div>
            <div class="wx-text">${popEsc(c.text)}${!hasStrip && today ? ` · <span class="muted">H ${this.fmtTemp(today.high, 0)} L ${this.fmtTemp(today.low, 0)}</span>` : ""}</div>
          </div>
        </div>
        ${facts.length ? `<dl class="wx-facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>` : ""}
      </div>
      ${this.renderDaysStrip(w)}
      ${this.renderDayPages(w, state)}
    </div>`;
  }

  syncActiveStripDay(date) {
    for (const el of this.body.querySelectorAll(".wx-day[data-wx-strip]")) {
      el.classList.toggle("active", el.dataset.wxStrip === date);
    }
  }

  placeDayPages() {
    const el = this.body.querySelector(".wx-dv-pages");
    if (!el || !el.clientWidth) return;
    const pages = [...el.children];
    let i = pages.findIndex((p) => p.dataset.wxDate === this.wxDayDate);
    if (i < 0) i = pages.findIndex((p) => p.classList.contains("today"));
    el.scrollLeft = Math.max(0, i) * el.clientWidth;
    if (pages[Math.max(0, i)]) this.syncActiveStripDay(pages[Math.max(0, i)].dataset.wxDate);
    el.onscroll = () => {
      const page = el.children[Math.round(el.scrollLeft / el.clientWidth)];
      if (page) {
        this.wxDayDate = page.classList.contains("today") ? null : page.dataset.wxDate;
        this.syncActiveStripDay(page.dataset.wxDate);
      }
    };
  }

  // ---------- Floating Bottom Nav Pill ----------
  navItems() {
    const cfg = this.card.config, card = this.card;
    const items = [];
    if (card.partClickable("home")) items.push(["home", cfg.home.name || "Home", POP_IC.home, "#4aa5f2", ""]);
    if (cfg.battery1.show && card.partClickable("battery1")) items.push(["battery1", cfg.battery1.name || "Battery 1", POP_IC.battery, themed(cfg, "battery1", "color"), cfg.battery2.show ? "1" : ""]);
    if (cfg.battery2.show && card.partClickable("battery2")) items.push(["battery2", cfg.battery2.name || "Battery 2", POP_IC.battery, themed(cfg, "battery2", "color"), "2"]);
    if (cfg.solar.show && card.partClickable("solar")) items.push(["solar", cfg.solar.name || "Solar", POP_IC.solar, themed(cfg, "solar", "color"), ""]);
    if (card.partClickable("grid")) items.push(["grid", cfg.grid.name || "Grid", POP_IC.grid, themed(cfg, "grid", "color"), ""]);
    if (card.partClickable("ev")) items.push(["ev", cfg.ev.name || "EV", POP_IC.ev, themed(cfg, "ev", "color"), ""]);
    items.push(["weather", "Weather", POP_IC.weather, "var(--accent)", ""]);
    return items;
  }

  animateSheetHeight(fromH) {
    if (!this.sheet || !(fromH > 0)) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;
    clearTimeout(this.heightTimer);
    this.sheet.style.transition = "none";
    this.sheet.style.height = "";
    const toH = this.sheet.getBoundingClientRect().height;
    if (!(toH > 0) || Math.abs(toH - fromH) < 2) {
      this.sheet.style.transition = "";
      return;
    }
    this.sheet.style.height = `${fromH.toFixed(1)}px`;
    void this.sheet.offsetHeight;
    this.sheet.style.transition = "height .2s cubic-bezier(.22, 1, .36, 1)";
    this.sheet.style.height = `${toH.toFixed(1)}px`;
    this.heightTimer = setTimeout(() => {
      if (this.sheet) {
        this.sheet.style.transition = "";
        this.sheet.style.height = "";
      }
    }, 210);
  }

  switchPart(nextPart, dir = 0, fromSwipe = false) {
    clearTimeout(this.slideTimer);
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const finish = () => {
      this.animating = false;
      this.body.style.transition = "";
      this.body.style.transform = "";
      this.body.style.opacity = "";
    };
    const commit = () => {
      const fromH = this.sheet.getBoundingClientRect().height;
      this.active = { part: nextPart, extraEntity: "" };
      this.scrub = null;
      this.dialog.classList.toggle("wide", nextPart === "weather");
      if (nextPart === "weather" || (nextPart === "solar" && this.card.config.solar.arrays?.length)) this.ensureWeather();
      this.body.scrollTop = 0;
      this.renderSheet();
      this.animateSheetHeight(fromH);
      if (!dir || reduced) { finish(); return; }
      const enterX = dir > 0 ? 56 : -56;
      this.body.style.transition = "none";
      this.body.style.transform = `translateX(${enterX}px)`;
      this.body.style.opacity = "0";
      void this.body.offsetWidth;
      this.body.style.transition = "transform .19s cubic-bezier(.22, 1, .36, 1), opacity .16s cubic-bezier(.22, 1, .36, 1)";
      this.body.style.transform = "translateX(0)";
      this.body.style.opacity = "1";
      this.slideTimer = setTimeout(finish, 200);
    };

    if (!dir || reduced) { commit(); return; }
    this.animating = true;
    const exitX = dir > 0 ? -72 : 72;
    const exitMs = fromSwipe ? 75 : 85;
    this.body.style.transition = `transform ${exitMs}ms cubic-bezier(.4, 0, 1, 1), opacity ${exitMs}ms ease-in`;
    this.body.style.transform = `translateX(${exitX}px)`;
    this.body.style.opacity = "0";
    this.slideTimer = setTimeout(commit, exitMs);
  }

  prefetchNeighbors(state) {
    const items = this.navItems();
    const cur = items.findIndex(([p]) => p === this.active?.part);
    if (cur < 0) return;
    for (const idx of [cur - 1, cur + 1]) {
      if (idx < 0 || idx >= items.length) continue;
      const part = items[idx][0];
      if (part === "weather") {
        if (!this.weatherData && !this.weatherPending) this.ensureWeather();
        continue;
      }
      const saved = this.active;
      this.active = { part, extraEntity: "" };
      const spec = this.buildSpec(state);
      this.active = saved;
      if (spec.primary) this.cacheEntry(spec.primary, this.day, this.period, true);
      if (spec.secondary) this.cacheEntry(spec.secondary, this.day, this.period, true);
    }
  }

  stepPart(dir) {
    const items = this.navItems();
    const cur = items.findIndex(([part]) => part === this.active?.part);
    if (cur < 0) return;
    const next = cur + dir;
    if (next < 0 || next >= items.length) {
      this.body.animate([{ transform: "none" }, { transform: `translateX(${dir * -10}px)` }, { transform: "none" }], { duration: 220 });
      return;
    }
    this.switchPart(items[next][0], dir);
  }

  renderNavPill() {
    this.navPill.innerHTML = this.navItems().map(([part, title, icon, color, badge]) => `
      <button type="button" class="ef-nav-btn" data-nav-part="${part}" aria-label="${popEsc(title)}" title="${popEsc(title)}"
        ${this.active?.part === part ? 'aria-current="page"' : ""} style="--c:${color}">
        ${icon}${badge ? `<span class="ef-nav-badge">${badge}</span>` : ""}
      </button>`).join("");
  }

  // ---------- Sheet Render & Live Chart Updates ----------
  renderSheet() {
    if (!this.active) return;
    const state = this.card.previewState || (this.card._hass ? this.card.readHass() : null);
    if (!state) return;
    const spec = this.buildSpec(state);
    this.activeSpec = spec;
    this.activeState = state;

    this.titleEl.textContent = spec.title;
    this.moreBtn.dataset.popupMore = spec.moreInfo || "";
    this.moreBtn.hidden = !spec.moreInfo;
    this.renderNavPill();

    const pEntry = this.cacheEntry(spec.primary, this.day, this.period);
    const sEntry = this.cacheEntry(spec.secondary, this.day, this.period);
    this.prefetchAdjacentPeriods(spec, pEntry, sEntry);

    const [, end] = popBounds(this.day, this.period);
    const periodBar = `<div class="ef-period-row">
      <div class="ef-date-nav">
        <button type="button" data-day-shift="-1" aria-label="Previous">${POP_IC.back}</button>
        <span class="ef-date-title">${popEsc(popRangeLabel(this.day, this.period))}</span>
        <button type="button" data-day-shift="1" aria-label="Next"${end > this.lastAllowedDay() ? " disabled" : ""}>${POP_IC.next}</button>
      </div>
      <div class="ef-period-wrap">
        <select class="ef-period-select" data-period-select aria-label="Period">
          ${POPUP_PERIOD_NAMES.map((p) => `<option value="${p}"${p === this.period ? " selected" : ""}>${p}</option>`).join("")}
        </select>
        ${POP_IC.chevDown}
      </div>
    </div>`;

    const secHeaderVal = (sec) => {
      if (this.scrub !== null && sEntry?.data) {
        const list = this.period === "Day" ? (sEntry.data.line || []) : (sEntry.data.averages || []);
        const pt = popPointAt(list, this.scrub / 1000);
        if (pt) return `${pt[1].toFixed(sec.digits ?? 0)} ${sec.unit?.trim() || ""}`.trim();
      }
      return sec.live !== null && sec.live !== undefined ? `${sec.live.toFixed(sec.digits ?? 0)}${sec.unit || ""}` : "";
    };

    const secondarySection = spec.secondary ? `<section class="ef-section${this.collapsed.has("sec") ? " collapsed" : ""}">
      <button type="button" class="ef-sec-head" data-sec-toggle="sec">
        <span class="ef-sec-title">${popEsc(spec.secondary.label)} <span class="ef-sec-val" data-sec-val>${popEsc(secHeaderVal(spec.secondary))}</span></span>
        <span class="ef-sec-chev">${POP_IC.chevUp}</span>
      </button>
      <div class="ef-sec-body">
        <div class="ef-chart-wrap ef-chart-sub" data-chart="secondary"><div class="ef-chart-track"><div class="ef-chart-cur">${this.renderChart(spec.secondary, sEntry, { isPrimary: false, chartId: "sub" })}</div><div class="ef-chart-adj"></div></div></div>
      </div>
    </section>` : "";

    const wxTabsBar = spec.wxTabs?.length > 1
      ? `<div class="ef-pills">${spec.wxTabs.map((t, i) => `<button type="button" data-wx-tab="${i}" aria-pressed="${i === spec.wxTab}">${popEsc(t.label)}</button>`).join("")}</div>` : "";

    const kpiHtml = spec.kpiKind !== "weather" ? `<div class="ef-kpis" data-kpis>${this.renderKpis(spec, pEntry, sEntry, state)}</div>` : "";
    const primaryChart = spec.primary
      ? `<div class="ef-chart-wrap ef-chart-primary" data-chart="primary"><div class="ef-chart-track"><div class="ef-chart-cur">${this.renderChart(spec.primary, pEntry, { isPrimary: true, chartId: "main" })}</div><div class="ef-chart-adj"></div></div></div>` : "";

    if (spec.showWeatherPanel) {
      this.body.innerHTML = this.renderWeatherHero(state);
    } else {
      this.body.innerHTML = `
        ${periodBar}
        ${kpiHtml}
        ${spec.tags || ""}
        ${primaryChart}
        ${secondarySection}
        ${spec.showExtras ? this.renderExtrasSection(state) : ""}
        ${spec.showFlow ? this.renderEnergyFlow(state) : ""}`;
    }

    this.placeDayPages();
    clearTimeout(this.prefetchTimer);
    this.prefetchTimer = setTimeout(() => { if (this.open && this.activeState) this.prefetchNeighbors(this.activeState); }, 180);
  }

  // Fast in-place redraw when history finishes loading or user scrubs (keeps scroll & sections untouched!).
  redrawChartsAndKpis() {
    if (!this.open || !this.activeSpec || !this.activeState || this.touchOrigin?.horizontal || this.touchOrigin?.pulling) return;
    const spec = this.activeSpec, state = this.activeState;
    const pEntry = this.cacheEntry(spec.primary, this.day, this.period, true);
    const sEntry = this.cacheEntry(spec.secondary, this.day, this.period, true);
    if (!this.touchOrigin && !this.drag) this.prefetchAdjacentPeriods(spec, pEntry, sEntry);

    const kpiEl = this.body.querySelector("[data-kpis]");
    if (kpiEl) kpiEl.innerHTML = this.renderKpis(spec, pEntry, sEntry, state);

    const pEl = this.body.querySelector('[data-chart="primary"] .ef-chart-cur');
    if (pEl && spec.primary) pEl.innerHTML = this.renderChart(spec.primary, pEntry, { isPrimary: true, chartId: "main" });

    const sEl = this.body.querySelector('[data-chart="secondary"] .ef-chart-cur');
    if (sEl && spec.secondary) {
      sEl.innerHTML = this.renderChart(spec.secondary, sEntry, { isPrimary: false, chartId: "sub" });
      const valEl = this.body.querySelector("[data-sec-val]");
      if (valEl) {
        let txt = spec.secondary.live !== null && spec.secondary.live !== undefined
          ? `${spec.secondary.live.toFixed(spec.secondary.digits ?? 0)}${spec.secondary.unit || ""}` : "";
        if (this.scrub !== null && sEntry?.data) {
          const list = this.period === "Day" ? (sEntry.data.line || []) : (sEntry.data.averages || []);
          const pt = popPointAt(list, this.scrub / 1000);
          if (pt) txt = `${pt[1].toFixed(spec.secondary.digits ?? 0)}${spec.secondary.unit || ""}`;
        }
        valEl.textContent = txt;
      }
    }
  }
}

// The Home Assistant card: <energy-flow-card>, a Lovelace custom card. It reads power sensors, a weather entity
// and Home Assistant's location, and draws them with EnergyFlowView. The lab page drives the same element
// through preview(), without Home Assistant.

// Home Assistant's weather states -> the picture's weather
const HA_WEATHER = {
  "clear-night": "clear", sunny: "clear", partlycloudy: "partly", cloudy: "cloudy", fog: "fog", hail: "snow",
  lightning: "storm", "lightning-rainy": "storm", pouring: "heavy", rainy: "rain", snowy: "snow",
  "snowy-rainy": "rain", windy: "partly", "windy-variant": "cloudy", exceptional: "cloudy",
};
const PARTS = ["solar", "home", "grid", "battery1", "battery2", "ev"];
const isEntity = (v) => typeof v === "string" && /^[a-z_]+\.[\w-]+$/i.test(v.trim());
// Entity states that count as open (the garage) or on (the lights). A cover still opening is drawn shut: its shutter
// rolls up, and the car's pulses start, once it is all the way open; closing, it comes down at once.
const OPEN = ["open", "on"], ON = ["on", "open"];
const isOffGrid = (value) => ["yes", "on", "true", "1"].includes(String(value).trim().toLowerCase());

// The config as written (YAML or the editor) -> every option filled in. A part given as a plain string is its entity.
// festive: an easter egg, not in the editor or the README. Decorations from 6 December to 6 January, on unless
// festive (or christmas, its name before 0.8) is false.
function normalizeConfig(config = {}) {
  const tf = String(config.time_format ?? "").trim();
  const out = { title: config.title || "", weather: config.weather || "", temperature: config.temperature || "", latitude: config.latitude, longitude: config.longitude,
    festive: (config.festive ?? config.christmas) !== false, effects: effectsLevel(config.effects),
    // Custom details popup on tap (default on); set popup: false to open Home Assistant's native more-info dialog.
    popup: config.popup !== false,
    // 12-hour or 24-hour clock in popups and charts, or auto (follows Home Assistant / device locale).
    time_format: tf === "12" || tf === "24" ? tf : "auto",
    // The picture as a 3D scene (beta): a WebGL 2 model of the house under the same sky and weather. 2d by default.
    scene: String(config.scene ?? "").trim().toLowerCase() === "3d" ? "3d" : "2d",
    // With the 3D scene, fill the dashboard down to the foot of the window: the scene at the left, cut through the
    // house, and empty sky and ground to the right. auto: in a panel view. true or false: always or never.
    fill: config.fill === true || config.fill === false ? config.fill : "auto",
    // auto, high, medium or low — or an entity (input_select / select) whose state chooses the detail level.
    effectsEntity: isEntity(config.effects) ? config.effects.trim() : "",
    // light or dark, or auto: Home Assistant's own dark mode (outside it, the device's). Or an entity (an input_select,
    // select or input_boolean) whose state says which: light, dark or auto (on = dark).
    theme: ["light", "dark"].includes(config.theme) ? config.theme : "auto",
    themeEntity: isEntity(config.theme) ? config.theme.trim() : "",
    // For trying the picture: an entity holding a date and time (input_datetime, or a timestamp sensor) that the sky and
    // the clock follow instead of now.
    timeEntity: isEntity(config.time) ? config.time.trim() : "",
    offgrid: isOffGrid(config.offgrid),
    offgridEntity: isEntity(config.offgrid) ? config.offgrid.trim() : "",
    // The garage and the house lights: on or off, or an entity (a cover, switch or light) that says which and that a
    // tap on the shutter or the window toggles. Without one a tap toggles the picture alone.
    garage: [true, 1, "1", "open", "on"].includes(config.garage) ? "open" : "closed",
    garageEntity: isEntity(config.garage) ? config.garage.trim() : "",
    // The car parked in it: a sedan, or saloon (the default), or an SUV.
    car: String(config.car ?? "").trim().toLowerCase() === "suv" ? "suv" : "sedan",
    lights: [false, 0, "0", "off", "closed"].includes(config.lights) ? "off" : "on",
    lightsEntity: isEntity(config.lights) ? config.lights.trim() : "" };
  for (const key of PARTS) {
    let c = config[key];
    if (typeof c === "string") c = { entity: c };
    if (c === false) c = { show: false };
    c = { ...(c || {}) };
    if (key.startsWith("battery") && c.glass && !c.face) c.face = c.glass;  // the battery's glass front
    delete c.glass;
    const part = { ...DEFAULTS[key], ...c };
    for (const k of ["color", "body", "face"]) if (part[k] && !validColor(part[k])) part[k] = DEFAULTS[key][k];
    if (key === "solar") {
      part.arrays = normalizeSolarArrays(c.arrays);
      part.latitude = Number.isFinite(Number(c.latitude)) && c.latitude !== "" && c.latitude !== null ? Number(c.latitude) : undefined;
      part.longitude = Number.isFinite(Number(c.longitude)) && c.longitude !== "" && c.longitude !== null ? Number(c.longitude) : undefined;
    }
    if ("show" in DEFAULTS[key]) {
      // The batteries are on unless switched off; solar shows once it has a sensor or configured arrays.
      const hasEntity = !!(c.entity || c.power || c.soc || c.charge || c.discharge || (key === "solar" && part.arrays?.length));
      part.show = c.show ?? (config.preview || key.startsWith("battery") ? true : hasEntity);
    }
    out[key] = part;
  }
  // Home's other loads, listed above its label: each a sensor (a plain entity id is fine), with an optional name.
  if (!out.battery1.show) out.battery2.show = false;  // battery 2 only alongside battery 1
  out.home.extras = (Array.isArray(out.home.extras) ? out.home.extras : [])
    .map((e) => (typeof e === "string" ? { entity: e } : { ...(e || {}) }))
    .filter((e) => e.entity || e.name);
  out.look = { ...DEFAULTS.look, ...(config.look || {}) };
  for (const k of Object.keys(out.look)) if (!validColor(out.look[k])) out.look[k] = DEFAULTS.look[k];
  return out;
}

const UNIT = { w: 1, kw: 1000, mw: 1e6 };
const RELEASE_AFTER = 10000;  // ms off the page before a card counts as thrown away
const CARD_EFFECTS_STORAGE_KEY = "energy-flow-card.effects";
const CARD_LEVEL_LABELS = { high: "high", medium: "med", low: "low" };
const CARD_COG_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>';

class EnergyFlowCard extends HTMLElement {
  // Standalone dashboards can feed the same renderer directly and retain their own layout and interactions.
  static createView(container) {
    return new EnergyFlowView(container, SVG, PULSE_PROFILE, PULSE_WORKER);
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        ha-card, .card { overflow: hidden; contain: layout style; background: var(--efc-background, #17181a); border-radius: var(--ha-card-border-radius, 12px); }
        .card { display: block; }
        .picture { position: relative; contain: layout style paint; touch-action: manipulation; }
        .stage { position: relative; }
        .title { margin: 0; padding: 14px 16px 0; font: 500 16px/1.3 var(--paper-font-body1_-_font-family, system-ui, sans-serif); color: #f1f1f1; }
        .light .title { color: #1d1e20; }
        /* Not an icon: back to SVG's own defaults, whatever the page around it inherits. */
        .stage > svg { display: block; width: 100%; height: auto; fill: #000; stroke: none; stroke-width: 1; stroke-linecap: butt; stroke-linejoin: miter; letter-spacing: normal; }
        .efc-cog { position: absolute; top: 6px; right: 6px; z-index: 4; width: 28px; height: 28px; padding: 0;
          display: grid; place-items: center; border: 0; border-radius: 50%; background: transparent;
          color: rgba(255, 255, 255, .13);
          cursor: pointer; transition: background .16s, color .16s; }
        .efc-cog::after { content: ""; position: absolute; inset: -8px; }
        .efc-cog svg { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 1.65; stroke-linecap: round; stroke-linejoin: round; }
        .light .efc-cog { color: rgba(20, 23, 28, .13); }
        .efc-cog:hover, .efc-cog:focus-visible, .efc-cog[aria-expanded="true"] {
          background: rgba(8, 10, 13, .36); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
          color: rgba(255, 255, 255, .9); filter: none; outline: none; }
        .light .efc-cog:hover, .light .efc-cog:focus-visible, .light .efc-cog[aria-expanded="true"] {
          background: rgba(255, 255, 255, .52); color: rgba(20, 23, 28, .88); filter: none; }
        .efc-menu { --m-bg: rgba(29, 32, 37, .96); --m-seg: #262a30; --m-border: #2e3239; --m-text: #eceae6; --m-muted: #9a978f;
          --m-accent: #3f7ae6; --m-on: #3cc485; --m-track: #3a3f47;
          position: absolute; top: 38px; right: 6px; z-index: 12; width: 224px; max-width: calc(100% - 12px); box-sizing: border-box;
          padding: 12px; border-radius: 14px; background: var(--m-bg); border: 1px solid var(--m-border);
          box-shadow: 0 10px 28px rgba(0, 0, 0, .34); display: grid; gap: 11px; color: var(--m-text);
          font: 13px/1.3 system-ui, -apple-system, sans-serif; cursor: default; }
        .light .efc-menu { --m-bg: rgba(255, 255, 255, .96); --m-seg: #e8eaee; --m-border: #e1e3e8; --m-text: #14171c; --m-muted: #59606b;
          --m-accent: #1f5fd0; --m-on: #0f7b6c; --m-track: #b4bac3; box-shadow: 0 10px 28px rgba(20, 23, 28, .18); }
        .efc-menu[hidden] { display: none; }
        .efc-group { display: grid; gap: 5px; }
        .efc-label { display: flex; align-items: center; justify-content: space-between; gap: 8px;
          font-size: 12px; font-weight: 600; color: var(--m-muted); padding: 0 2px; }
        .efc-note { font-weight: 500; opacity: .85; }
        .efc-seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2px; padding: 3px; border-radius: 10px; background: var(--m-seg); }
        .efc-seg-4 { grid-template-columns: repeat(4, 1fr); }
        .efc-seg button { border: 0; border-radius: 7px; background: transparent; color: var(--m-text); font: inherit;
          font-size: 12px; font-weight: 600; padding: 5px 4px; cursor: pointer; transition: background .12s, color .12s; }
        .efc-seg button:hover:not(.on) { background: rgba(128, 128, 128, .14); }
        .efc-seg button.on { background: var(--m-accent); color: #fff; }
        .efc-row { display: flex; align-items: center; justify-content: space-between; gap: 10px;
          padding-top: 10px; border-top: 1px solid var(--m-border); font-size: 13px; font-weight: 500; cursor: pointer; }
        .efc-row[hidden] { display: none; }
        .efc-row + .efc-row { padding-top: 2px; border-top: 0; }
        .efc-sw { position: relative; width: 40px; height: 24px; border-radius: 99px; border: 0; padding: 0;
          background: var(--m-track); cursor: pointer; flex: none; transition: background .2s; touch-action: manipulation; }
        .efc-sw::before { content: ""; position: absolute; inset: -6px -2px; }
        .efc-sw::after { content: ""; position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 50%;
          background: #fff; box-shadow: 0 1px 3px rgba(0, 0, 0, .25); transition: transform .2s; }
        .efc-sw[aria-checked="true"] { background: var(--m-on); }
        .efc-beta { margin-left: 3px; padding: 1px 5px; border: 1px solid var(--m-border); border-radius: 6px; color: var(--m-muted);
          font-size: 10px; letter-spacing: .4px; text-transform: uppercase; vertical-align: 1px; }
        .efc-sw[aria-checked="true"]::after { transform: translateX(16px); }
        /* Filling the dashboard (fill): the card's box at full height, --efc-lead in from the left, the 3D scene across
           the whole picture behind it (scene.js, fillFrame), so what is right of the box stays empty sky and ground. */
        :host(.efc-fill) { height: var(--efc-fill-height); }
        :host(.efc-fill) ha-card, :host(.efc-fill) .card { height: 100%; display: flex; flex-direction: column; }
        :host(.efc-fill) .picture { flex: 1; min-height: 0; }
        :host(.efc-fill) .stage { position: absolute; top: 0; left: var(--efc-lead); height: 100%; width: var(--efc-box); }
        :host(.efc-fill) .stage > svg { width: 100%; height: 100%; }
        :host(.efc-fill) canvas.ef-scene { left: calc(-1 * var(--efc-lead)) !important; top: 0 !important;
          width: var(--efc-width) !important; height: 100% !important; }
        ${POPUP_CSS}
      </style>
      <div class="card" part="card"><h2 class="title" hidden></h2><div class="picture">
        <div class="stage"></div>
        <button type="button" class="efc-cog" aria-haspopup="menu" aria-expanded="false" aria-label="Card display settings" title="Display settings">${CARD_COG_ICON}</button>
        <div class="efc-menu" role="menu" aria-label="Display settings" hidden>
          <div class="efc-group">
            <div class="efc-label"><span>Quality</span><span class="efc-note" data-efc-quality-note hidden></span></div>
            <div class="efc-seg efc-seg-4" role="group" aria-label="Animation quality">
              <button type="button" data-efc-effects="auto">Auto</button>
              <button type="button" data-efc-effects="low">Low</button>
              <button type="button" data-efc-effects="medium">Med</button>
              <button type="button" data-efc-effects="high">High</button>
            </div>
          </div>
          <div class="efc-group">
            <div class="efc-label"><span>Theme</span><span class="efc-note" data-efc-theme-note hidden></span></div>
            <div class="efc-seg" role="group" aria-label="Theme">
              <button type="button" data-efc-theme="auto">Auto</button>
              <button type="button" data-efc-theme="light">Light</button>
              <button type="button" data-efc-theme="dark">Dark</button>
            </div>
          </div>
          <div class="efc-row" data-efc-row="weather">
            <span>Weather</span>
            <button type="button" class="efc-sw" role="switch" aria-label="Weather" aria-checked="true" data-efc-toggle="weather"></button>
          </div>
          <div class="efc-row" data-efc-row="scene" hidden>
            <span>3D scene <span class="efc-beta">Beta</span></span>
            <button type="button" class="efc-sw" role="switch" aria-label="3D scene (beta)" aria-checked="false" data-efc-toggle="scene"></button>
          </div>
          <div class="efc-row" data-efc-row="festive" hidden>
            <span>Seasonal decorations</span>
            <button type="button" class="efc-sw" role="switch" aria-label="Seasonal decorations" aria-checked="true" data-efc-toggle="festive"></button>
          </div>
        </div>
      </div></div>`;
    this.picture = this.shadowRoot.querySelector(".picture");
    this.stage = this.shadowRoot.querySelector(".stage");
    this.cogBtn = this.shadowRoot.querySelector(".efc-cog");
    this.menuEl = this.shadowRoot.querySelector(".efc-menu");
    this.titleEl = this.shadowRoot.querySelector(".title");
    this.view = EnergyFlowCard.createView(this.stage);
    this.popup = new EnergyFlowPopup(this);
    this.menuOpen = false;
    this.devicePrefs = readDevicePrefs();
    this.view.onVisible = () => { if (this.readingsPending) this.queueReadings(); };
    this.view.part("ef-labels").addEventListener("click", (e) => this.openMoreInfo(e));
    this.view.part("ef-tap-sky")?.addEventListener("click", () => this.openWeather());
    this.view.part("ef-tap-garage").addEventListener("click", () => this.toggle("garage"));
    this.view.part("ef-tap-window").addEventListener("click", () => this.tapWindow());
    this.cogBtn.addEventListener("click", (e) => { e.stopPropagation(); this.setMenuOpen(!this.menuOpen); });
    this.onFillResize = () => this.syncFill();
    this.fillObserver = typeof ResizeObserver === "function" ? new ResizeObserver(this.onFillResize) : null;
    this.menuEl.addEventListener("click", (e) => this.onMenuClick(e));
    this.stage.addEventListener("click", (e) => {
      if (this.menuOpen) { this.setMenuOpen(false); e.stopPropagation(); }
    }, true);
    this.onDocClick = (e) => {
      if (!this.menuOpen) return;
      const path = e.composedPath?.() || [];
      if (!path.includes(this.menuEl) && !path.includes(this.cogBtn)) this.setMenuOpen(false);
    };
    this.onKeyDown = (e) => {
      if (e.key === "Escape" && this.menuOpen) { this.setMenuOpen(false); this.cogBtn.focus(); }
    };
    this.onPrefsSync = () => this.reloadDevicePrefs();
    this.onStorage = (e) => { if (e.key === DEVICE_PREFS_KEY || e.key === CARD_EFFECTS_STORAGE_KEY) this.reloadDevicePrefs(); };
    this.onEffectsSync = () => { if (this.menuOpen) this.syncMenu(); };
    this.local = {};
    this.config = normalizeConfig({});
    // auto outside Home Assistant (the lab): the device's light or dark setting
    this.scheme = window.matchMedia?.("(prefers-color-scheme: light)");
    // Listened to only while on the page: a query with a listener is never collected, and would keep every card
    // ever made (the editor makes them anew), picture and all (issue #3).
    this.onScheme = () => { if (this.applyTheme()) this.render(); };
  }

  // Home Assistant wraps cards in <ha-card> for the theme's shadow and radius; outside it we keep our own box.
  connectedCallback() {
    const card = this.shadowRoot.querySelector(".card");
    if (customElements.get("ha-card") && card.tagName !== "HA-CARD") {
      const haCard = document.createElement("ha-card");
      haCard.className = card.className;  // "card", and "light" in light mode
      haCard.append(...card.childNodes);
      card.replaceWith(haCard);
    }
    clearTimeout(this.leaving);
    this.scheme?.addEventListener?.("change", this.onScheme);
    document.addEventListener("click", this.onDocClick);
    document.addEventListener("keydown", this.onKeyDown);
    window.addEventListener(DEVICE_PREFS_KEY, this.onPrefsSync);
    window.addEventListener(CARD_EFFECTS_STORAGE_KEY, this.onEffectsSync);
    window.addEventListener("storage", this.onStorage);
    window.addEventListener("resize", this.onFillResize);
    this.fillObserver?.observe(this);
    this.devicePrefs = readDevicePrefs();
    this.applyEffects();
    if (!this.applyTheme() && this.view.cfg) this.view.cfg = { ...this.view.cfg, festive: this.effectiveFestive() };
    if (this._hass) this.startClock();
    if (this.view.suspended) this.view.resume();
    // The readings that came in before it was on the page. Inside a fresh <ha-card> the picture is not drawn (no slot
    // yet, so no computed styles) until ha-card has rendered: measured before that, every pulse came out as nothing
    // and the lines never moved (issue #1 again in 0.8.0).
    const haCard = this.shadowRoot.querySelector("ha-card");
    if (haCard?.updateComplete && !haCard.hasUpdated) haCard.updateComplete.then(() => { if (this.isConnected) this.render(); });
    else this.render();
  }

  disconnectedCallback() {
    cancelAnimationFrame(this.readingsFrame);
    this.readingsFrame = 0;
    clearInterval(this.clock);
    this.clock = null;
    this.scheme?.removeEventListener?.("change", this.onScheme);
    document.removeEventListener("click", this.onDocClick);
    document.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener(DEVICE_PREFS_KEY, this.onPrefsSync);
    window.removeEventListener(CARD_EFFECTS_STORAGE_KEY, this.onEffectsSync);
    window.removeEventListener("storage", this.onStorage);
    window.removeEventListener("resize", this.onFillResize);
    this.fillObserver?.disconnect();
    this.setMenuOpen(false);
    this.popup?.close();
    this.view.suspend();
    // Moved on the dashboard or back on a view switch, it carries on as it was. Still off the page after a while, it
    // was thrown away (the editor makes cards anew): its GPU memory goes at once, which older devices need.
    clearTimeout(this.leaving);
    this.leaving = setTimeout(() => { if (!this.isConnected) this.view.release(); }, RELEASE_AFTER);
  }

  setConfig(config) {
    if (!config || typeof config !== "object") throw new Error("Invalid configuration");
    this.rawConfig = config;
    this.watchedFor = null;  // the same object may come back changed: its entities are read again
    this.config = normalizeConfig(config);
    this.local = {};  // taps without an entity last until the config changes
    this.titleEl.textContent = this.config.title;
    this.titleEl.hidden = !this.config.title;
    this.light = null;
    this.effectsMode = null;
    this.applyEffects();
    this.applyTheme();
    this.popup?.resetWeather();
    for (const [id, part] of [["ef-solar-label", "solar"], ["ef-home-name", "home"], ["ef-home", "home"],
      ["ef-grid-name", "grid"], ["ef-grid", "grid"], ["ef-ev-label", "ev"], ["ef-b1-label", "battery1"], ["ef-b2-label", "battery2"]]) {
      this.view.part(id).classList.toggle("ef-clickable", this.partClickable(part));
    }
    this.view.part("ef-tap-sky")?.classList.toggle("ef-clickable", !!(this.config.weather || this.config.temperature || this.config.solar.arrays.length));
    this.render();
  }

  // Home Assistant sets hass on every state change in the house, many a second in a big one. The picture is drawn
  // again only when one of the card's own entities (or HA's location and units) changed: drawing on each of them
  // kept older devices busy and the whole dashboard sluggish (issue #3).
  set hass(hass) {
    const old = this._hass;
    this._hass = hass;
    if (!this.clock && this.isConnected) this.startClock();
    const themeChanged = this.applyTheme(), effectsChanged = this.applyEffects();
    if (!themeChanged && !effectsChanged && old && old.config === hass.config && this.watched().every((e) => old.states[e] === hass.states[e])) return;
    this.queueReadings();
  }

  // HA may deliver several readings before the screen paints. Keep the latest state while offscreen, too.
  queueReadings() {
    this.readingsPending = true;
    if (this.readingsFrame || !this.isConnected || this.view.paused || document.hidden) return;
    this.readingsFrame = requestAnimationFrame(() => {
      this.readingsFrame = 0;
      if (this.readingsPending && !this.view.paused && !document.hidden) this.render();
    });
  }

  // Every entity in the config, as written: the parts' sensors, extras, weather, temperature, garage and lights.
  watched() {
    if (this.watchedFor === this.rawConfig) return this.watchedList;
    const found = new Set();
    const walk = (v) => {
      if (isEntity(v)) found.add(v.trim());
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(this.rawConfig);
    this.watchedFor = this.rawConfig;
    return (this.watchedList = [...found]);
  }

  get hass() { return this._hass; }

  // Per-device display menu (quality, theme, weather, and seasonal decorations when in season).
  effectiveFestive() {
    return typeof this.devicePrefs?.festive === "boolean" ? this.devicePrefs.festive : this.config.festive;
  }

  effectiveWeatherEnabled() {
    return this.devicePrefs?.weather !== false;
  }

  // 2d or 3d: the picture or the 3D scene (beta), on this device or by the config.
  effectiveScene() {
    return this.devicePrefs?.scene ?? this.config.scene;
  }

  effectiveThemeMode() {
    if (this.devicePrefs?.theme) return this.devicePrefs.theme;
    const chosen = this.config.themeEntity && this._hass?.states[this.config.themeEntity]?.state;
    if (chosen) {
      return chosen === "on" ? "dark" : chosen === "off" ? "light"
        : ["light", "dark"].includes(String(chosen).toLowerCase()) ? String(chosen).toLowerCase() : "auto";
    }
    return this.config.theme;
  }

  effectiveEffectsMode() {
    if (this.devicePrefs?.effects) return this.devicePrefs.effects;
    const chosen = this.config.effectsEntity && this._hass?.states[this.config.effectsEntity]?.state;
    return chosen ? effectsLevel(String(chosen).toLowerCase()) : this.config.effects;
  }

  setMenuOpen(open) {
    this.menuOpen = Boolean(open);
    if (!this.menuEl) return;
    this.menuEl.hidden = !this.menuOpen;
    this.cogBtn.setAttribute("aria-expanded", String(this.menuOpen));
    if (this.menuOpen) this.syncMenu();
  }

  syncMenu() {
    if (!this.menuEl) return;
    const effects = this.effectiveEffectsMode();
    for (const btn of this.menuEl.querySelectorAll("[data-efc-effects]")) {
      const active = btn.dataset.efcEffects === effects;
      btn.classList.toggle("on", active);
      btn.setAttribute("aria-pressed", String(active));
    }
    const qNote = this.menuEl.querySelector("[data-efc-quality-note]");
    if (qNote) {
      const text = effects === "auto" && this.view?.level ? (CARD_LEVEL_LABELS[this.view.level] || this.view.level) : "";
      qNote.textContent = text;
      qNote.hidden = !text;
    }
    const theme = this.effectiveThemeMode();
    for (const btn of this.menuEl.querySelectorAll("[data-efc-theme]")) {
      const active = btn.dataset.efcTheme === theme;
      btn.classList.toggle("on", active);
      btn.setAttribute("aria-pressed", String(active));
    }
    const tNote = this.menuEl.querySelector("[data-efc-theme-note]");
    if (tNote) {
      const text = theme === "auto" ? (this.light ? "light" : "dark") : "";
      tNote.textContent = text;
      tNote.hidden = !text;
    }
    const weatherSw = this.menuEl.querySelector('[data-efc-toggle="weather"]');
    if (weatherSw) weatherSw.setAttribute("aria-checked", String(this.effectiveWeatherEnabled()));
    const sceneRow = this.menuEl.querySelector('[data-efc-row="scene"]');
    if (sceneRow) sceneRow.hidden = typeof WebGL2RenderingContext !== "function";
    this.menuEl.querySelector('[data-efc-toggle="scene"]')?.setAttribute("aria-checked", String(this.effectiveScene() === "3d"));
    const festiveRow = this.menuEl.querySelector('[data-efc-row="festive"]');
    const festiveSw = this.menuEl.querySelector('[data-efc-toggle="festive"]');
    const time = this.previewState?.time ?? this.now();
    if (festiveRow) festiveRow.hidden = !christmasSeason(time);
    if (festiveSw) festiveSw.setAttribute("aria-checked", String(this.effectiveFestive()));
  }

  onMenuClick(e) {
    e.stopPropagation();
    const qBtn = e.target.closest("[data-efc-effects]");
    if (qBtn) {
      this.devicePrefs = writeDevicePrefs({ effects: qBtn.dataset.efcEffects });
      if (!this.isConnected) this.reloadDevicePrefs();
      return;
    }
    const tBtn = e.target.closest("[data-efc-theme]");
    if (tBtn) {
      this.devicePrefs = writeDevicePrefs({ theme: tBtn.dataset.efcTheme });
      if (!this.isConnected) this.reloadDevicePrefs();
      return;
    }
    const toggle = e.target.closest("[data-efc-toggle], [data-efc-row]");
    if (toggle) {
      const key = toggle.dataset.efcToggle || toggle.dataset.efcRow;
      if (key === "weather") this.devicePrefs = writeDevicePrefs({ weather: !this.effectiveWeatherEnabled() });
      else if (key === "scene") this.devicePrefs = writeDevicePrefs({ scene: this.effectiveScene() === "3d" ? "2d" : "3d" });
      else if (key === "festive") {
        const next = !this.effectiveFestive();
        if (next) delete this.local.decorations;
        this.devicePrefs = writeDevicePrefs({ festive: next });
      }
      if (!this.isConnected) this.reloadDevicePrefs();
    }
  }

  reloadDevicePrefs() {
    this.devicePrefs = readDevicePrefs();
    this.effectsMode = null;
    this.applyEffects();
    const prevLight = this.light;
    this.light = null;
    this.applyTheme();
    if (prevLight === this.light && this.view.cfg) {
      this.view.cfg = { ...this.view.cfg, festive: this.effectiveFestive(), effects: this.effectsMode ?? this.config.effects,
        scene: this.effectiveScene() };
      this.view.applyEffects();
    }
    this.render();
    this.syncMenu();
  }

  // Light or dark, from the device setting, config or (auto) Home Assistant's dark mode. The picture is configured again
  // only when it changes; true when it did.
  applyTheme() {
    const theme = this.effectiveThemeMode();
    const dark = this._hass?.themes?.darkMode;
    const light = theme === "auto" ? (typeof dark === "boolean" ? !dark : !!this.scheme?.matches) : theme === "light";
    if (light === this.light) return false;
    this.light = light;
    const cfg = { ...this.config, light, festive: this.effectiveFestive(), effects: this.effectsMode ?? this.config.effects,
        scene: this.effectiveScene() },
      background = themed(cfg, "look", "background");
    this.picture.style.background = background;
    this.shadowRoot.host.style.setProperty("--efc-background", background);
    this.shadowRoot.querySelector(".card").classList.toggle("light", light);
    this.view.configure(cfg);
    if (this.menuOpen) this.syncMenu();
    return true;
  }

  // Detail level, from the device setting, config or an entity (input_select / select). Applied only when it changes; true when it did.
  applyEffects() {
    const effects = this.effectiveEffectsMode();
    if (effects === this.effectsMode) return false;
    this.effectsMode = effects;
    if (this.view.cfg) {
      this.view.cfg = { ...this.view.cfg, effects };
      this.view.applyEffects();
    }
    if (this.menuOpen) this.syncMenu();
    return true;
  }

  // Now, or the moment the `time` entity holds (its own states are local time, as input_datetime's are).
  now() {
    const s = this.config.timeEntity && this._hass?.states[this.config.timeEntity]?.state;
    const t = s ? new Date(/^\d{4}-\d\d-\d\d \d/.test(s) ? s.replace(" ", "T") : s).getTime() : NaN;
    return Number.isFinite(t) ? t : Date.now();
  }

  // The sky moves on even when no sensor changes.
  startClock() {
    clearInterval(this.clock);
    this.clock = setInterval(() => this.queueReadings(), 60000);
  }

  // Garage open, lights on: the entity's state if there is one, else a tap's, else the config's.
  switchedOn(part) {
    const entity = this.config[`${part}Entity`], s = entity && this._hass?.states[entity]?.state;
    if (entity && s !== undefined && !this.previewState) return (part === "garage" ? OPEN : ON).includes(s);
    return this.local[part] ?? (part === "garage" ? this.config.garage === "open" : this.config.lights === "on");
  }

  // A tap on the shutter or the window: the entity toggles in Home Assistant, or the picture alone. The lab hears it
  // as an energy-flow-toggle event.
  toggle(part) {
    const entity = this.config[`${part}Entity`], on = !this.switchedOn(part);
    if (entity && this._hass && !this.previewState) {
      const cover = entity.startsWith("cover.");
      this._hass.callService(cover ? "cover" : "homeassistant", "toggle", { entity_id: entity });
      return;
    }
    this.local[part] = on;
    this.render();
    this.dispatchEvent(new CustomEvent("energy-flow-toggle", { detail: { part, on }, bubbles: true, composed: true }));
  }

  // In the festive season a tap on the window steps through three: all on, the decorations off with the room still lit,
  // everything off. The decorations show only with the lights on, and then light up after sunset by themselves.
  tapWindow() {
    const time = this.previewState?.time ?? this.now();
    if (!this.effectiveFestive() || !christmasSeason(time)) { this.toggle("lights"); return; }
    const lights = this.switchedOn("lights"), decorations = this.local.decorations ?? true;
    const next = lights && decorations ? [true, false] : lights ? [false, false] : [true, true];
    this.local.decorations = next[1];
    if (next[0] !== lights) this.toggle("lights");
    else this.render();
  }

  // The lab's way in: readings, weather and sky set by hand instead of read from Home Assistant.
  preview(state) {
    this.previewState = state;
    this.render();
  }

  entityOf(part) {
    const c = this.config[part];
    return c.entity || c.power || c.soc || c.import || c.discharge || "";
  }

  partClickable(part) {
    if (this.entityOf(part)) return true;
    if (part === "solar" && this.config.solar.arrays?.length) return true;
    if (part === "home" && this.config.home.extras?.length) return true;
    return false;
  }

  openWeather() {
    if (!this._hass) return;
    const hasLoc = Number.isFinite(Number(this.config.latitude ?? this._hass.config?.latitude))
      && Number.isFinite(Number(this.config.longitude ?? this._hass.config?.longitude));
    if (!this.config.weather && !this.config.temperature && !this.config.solar.arrays?.length && !hasLoc) return;
    if (this.config.popup) {
      this.popup.show("weather");
      return;
    }
    const entityId = this.config.weather || this.config.temperature;
    if (entityId) this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
  }

  openMoreInfo(event) {
    if (!this._hass) return;
    const extra = event.target.closest?.("[data-entity]")?.dataset.entity;
    if (extra) {
      if (this.config.popup) this.popup.show("home", { extraEntity: extra });
      else this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: extra }, bubbles: true, composed: true }));
      return;
    }
    const target = event.target.closest("[id]");
    const map = { "ef-solar": "solar", "ef-solar-name": "solar", "ef-home": "home", "ef-home-name": "home",
      "ef-grid": "grid", "ef-grid-name": "grid", "ef-ev": "ev", "ef-ev-name": "ev" };
    let part = map[target?.id];
    if (!part) part = event.target.closest("#ef-b1-label") ? "battery1" : event.target.closest("#ef-b2-label") ? "battery2" : "";
    if (!part || !this.partClickable(part)) return;
    if (this.config.popup) {
      this.popup.show(part);
      return;
    }
    const entityId = this.entityOf(part);
    if (!entityId) return;
    this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
  }

  number(entityId) {
    const s = entityId && this._hass?.states[entityId];
    if (!s) return null;
    const v = parseFloat(s.state);
    return Number.isFinite(v) ? v : null;
  }

  watts(entityId) {
    const v = this.number(entityId);
    if (v === null) return null;
    const unit = String(this._hass.states[entityId].attributes?.unit_of_measurement || "W").toLowerCase();
    return v * (UNIT[unit] ?? 1);
  }

  gridVolts(entityId) {
    const sensor = this._hass?.states[entityId];
    if (!sensor || !String(sensor.state ?? "").trim()) return null;
    const value = Number(sensor.state);
    const scale = { V: 1, mV: 0.001, kV: 1000 }[sensor.attributes?.unit_of_measurement ?? "V"];
    return Number.isFinite(value) && scale ? value * scale : null;
  }

  // One signed reading from either a signed sensor or a pair of always-positive ones.
  signed(c, single, plus, minus) {
    let v;
    if (c[single]) v = this.watts(c[single]);
    else if (c[plus] || c[minus]) {
      const p = this.watts(c[plus]), m = this.watts(c[minus]);
      v = p === null && m === null ? null : (p || 0) - (m || 0);
    } else return null;
    return v !== null && c.invert ? -v : v;
  }

  skyAt(latitude, longitude, time) {
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
    // The wall clock advances the sky once per minute. An explicit time entity can also specify seconds.
    const instant = this.config.timeEntity ? time : Math.floor(time / 60000) * 60000;
    const cached = this.skyCache;
    if (cached?.instant === instant && cached.latitude === latitude && cached.longitude === longitude) return cached.sky;
    const sky = energySky(latitude, longitude, instant);
    this.skyCache = { instant, latitude, longitude, sky };
    return sky;
  }

  readHass() {
    const hass = this._hass, cfg = this.config;
    const weatherState = cfg.weather && hass.states[cfg.weather]?.state;
    const latitude = Number(cfg.latitude ?? hass.config?.latitude), longitude = Number(cfg.longitude ?? hass.config?.longitude);
    const time = this.now();
    const solar = this.signed(cfg.solar, "entity");
    return {
      solar: solar === null ? null : Math.abs(solar),
      home: this.signed(cfg.home, "entity"),
      extras: cfg.home.extras.map((e) => ({ name: e.name || hass.states[e.entity]?.attributes?.friendly_name || e.entity,
        power: this.signed(e, "entity"), entity: e.entity })),
      grid: this.signed(cfg.grid, "entity", "import", "export"),
      gridVoltage: this.gridVolts(cfg.grid.voltage),
      offgrid: cfg.offgridEntity ? isOffGrid(hass.states[cfg.offgridEntity]?.state) : cfg.offgrid,
      ev: this.signed(cfg.ev, "entity"),
      evSoc: this.number(cfg.ev.soc),
      battery1: { power: this.signed(cfg.battery1, "power", "discharge", "charge"), soc: this.number(cfg.battery1.soc) },
      battery2: { power: this.signed(cfg.battery2, "power", "discharge", "charge"), soc: this.number(cfg.battery2.soc) },
      weather: HA_WEATHER[weatherState] || (cfg.weather ? "cloudy" : "clear"),
      sky: this.skyAt(latitude, longitude, time),
      temperature: this.celsius(),
      wind: this.wind(),
      time,
    };
  }

  // The weather entity's wind: its speed in m/s, the bearing it blows from (degrees) and its gusts (m/s, when the
  // entity gives them), or null.
  wind() {
    const attrs = this.config.weather && this._hass.states[this.config.weather]?.attributes;
    const speed = parseFloat(attrs?.wind_speed);
    if (!Number.isFinite(speed)) return null;
    const unit = String(attrs.wind_speed_unit || this._hass.config?.unit_system?.wind_speed || "km/h").toLowerCase();
    const ms = (v) => unit.includes("m/s") ? v : unit.includes("mph") ? v * .44704 : unit.includes("kn") ? v * .514444
      : unit.includes("ft/s") ? v * .3048 : v / 3.6;
    const from = parseFloat(attrs.wind_bearing), gust = parseFloat(attrs.wind_gust_speed);
    const wind = { speed: ms(speed), from: Number.isFinite(from) ? from : 270 };
    if (Number.isFinite(gust)) wind.gust = ms(gust);
    return wind;
  }

  // A temperature sensor if one is set, else the weather entity's own temperature; °F is converted.
  celsius() {
    const cfg = this.config, hass = this._hass;
    let value, unit;
    if (cfg.temperature) {
      value = this.number(cfg.temperature);
      unit = hass.states[cfg.temperature]?.attributes?.unit_of_measurement;
    } else {
      const attrs = cfg.weather && hass.states[cfg.weather]?.attributes;
      value = attrs ? parseFloat(attrs.temperature) : NaN;
      unit = attrs?.temperature_unit ?? hass.config?.unit_system?.temperature;
    }
    if (!Number.isFinite(value)) return null;
    return /F/i.test(unit || "") ? (value - 32) * 5 / 9 : value;
  }

  // Whether the card is the one card of a panel view, through the shadow roots it sits in.
  inPanel() {
    for (let node = this.parentNode; node; node = node.parentNode || node.host) {
      if (node.localName === "hui-panel-view") return true;
    }
    return false;
  }

  // Fill (config fill): with the 3D scene, as tall as the window below the card's top, where that is wide enough
  // for the card's box and the strip of the house left of it (scene.js, FILL_ASPECT); otherwise the card as it always is.
  syncFill() {
    const want = this.effectiveScene() === "3d" && (this.config.fill === "auto" ? this.inPanel() : this.config.fill);
    let fill = false;
    if (want && this.isConnected) {
      const rect = this.getBoundingClientRect(), height = Math.round(window.innerHeight - Math.max(0, rect.top));
      const title = this.titleEl && !this.titleEl.hidden ? this.titleEl.offsetHeight : 0, picture = height - title;
      fill = rect.width > 0 && picture > 200 && rect.width / picture > createEnergyScene.fillShape.aspect;
      if (fill) {
        const lead = Math.round(picture * createEnergyScene.fillShape.lead), box = picture * 1170 / 1408;
        this.style.setProperty("--efc-fill-height", `${height}px`);
        this.style.setProperty("--efc-lead", `${lead}px`);
        this.style.setProperty("--efc-box", `${box}px`);
        this.style.setProperty("--efc-width", `${rect.width}px`);
        this.view.fillArea = { left: -lead, width: rect.width, height: picture };
      }
    }
    if (!fill) this.view.fillArea = null;
    const key = fill ? `${this.style.getPropertyValue("--efc-width")}x${this.style.getPropertyValue("--efc-fill-height")}` : "";
    if (this.classList.contains("efc-fill") === fill && this.fillKey === key && !!this.view.scene?.filled === fill) return;
    this.fillKey = key;
    this.classList.toggle("efc-fill", fill);
    if (this.view.scene && !!this.view.scene.filled !== fill) {
      this.view.scene.filled = fill;
      this.view.scene.update({ fill });
    }
    requestAnimationFrame(() => { this.view.placeLeads?.(); this.view.glass?.place(); });
  }

  render() {
    if (this.view.suspended) return;  // off the page: drawn again when it is back (connectedCallback)
    this.syncFill();
    this.readingsPending = false;
    const state = this.previewState || (this._hass ? this.readHass() : null);
    if (state) {
      const weatherOn = this.effectiveWeatherEnabled();
      this.view.update({
        ...state,
        weather: weatherOn ? state.weather : "clear",
        temperature: weatherOn ? state.temperature : null,
        wind: weatherOn ? state.wind : null,
        garage: this.switchedOn("garage"),
        lights: this.switchedOn("lights"),
        decorations: this.switchedOn("lights") && (this.local.decorations ?? true),
      });
    }
    if (this.menuOpen) this.syncMenu();
    if (this.popup?.open) this.popup.refresh();
  }

  getCardSize() { return 7; }

  getGridOptions() { return { columns: 12, min_columns: 6, rows: "auto" }; }

  static getConfigForm() {
    const power = { entity: { domain: "sensor" } };
    const text = { text: {} };
    const color = (name) => ({ name, selector: text });
    return {
      schema: [
        { name: "title", selector: text },
        { name: "weather", selector: { entity: { domain: "weather" } } },
        { name: "temperature", selector: { entity: { domain: "sensor", device_class: "temperature" } } },
        { name: "offgrid", default: "no", selector: { select: { mode: "dropdown", custom_value: true, options: [
          { value: "no", label: "No" }, { value: "yes", label: "Yes" }] } } },
        { name: "garage", selector: { select: { mode: "dropdown", custom_value: true, options: [
          { value: "closed", label: "Off: shutter down" }, { value: "open", label: "On: the car and its wall charger" }] } } },
        { name: "car", default: "sedan", selector: { select: { mode: "dropdown", options: [
          { value: "sedan", label: "Saloon (sedan)" }, { value: "suv", label: "SUV" }] } } },
        { name: "lights", default: "on", selector: { select: { mode: "dropdown", custom_value: true, options: [
          { value: "on", label: "On" }, { value: "off", label: "Off" }] } } },
        { name: "effects", selector: { select: { mode: "dropdown", options: [
          { value: "auto", label: "Auto: asks on devices that struggle" }, { value: "high", label: "High" },
          { value: "medium", label: "Medium" }, { value: "low", label: "Low" }] } } },
        { name: "theme", selector: { select: { mode: "dropdown", options: [
          { value: "auto", label: "Auto: follows Home Assistant" }, { value: "dark", label: "Dark" }, { value: "light", label: "Light" }] } } },
        { name: "scene", default: "2d", selector: { select: { mode: "dropdown", options: [
          { value: "2d", label: "Picture" }, { value: "3d", label: "3D scene (beta, WebGL 2)" }] } } },
        { name: "popup", default: true, selector: { boolean: {} } },
        { name: "time_format", default: "auto", selector: { select: { mode: "dropdown", options: [
          { value: "auto", label: "Auto: follows Home Assistant" }, { value: "24", label: "24-hour (14:00)" }, { value: "12", label: "12-hour (2:00 PM)" }] } } },
        { type: "expandable", name: "solar", title: "Solar", schema: [
          { name: "entity", selector: power }, { name: "name", selector: text }, color("color"),
          { name: "show", selector: { boolean: {} } },
          { name: "arrays", selector: { object: { multiple: true, label_field: "name", description_field: "size", fields: {
            name: { label: "Name", selector: text },
            size: { label: "Size (kW)", required: true, selector: { number: { min: 0.1, max: 200, step: 0.01, mode: "box" } } },
            tilt: { label: "Tilt (degrees or roof pitch like 4/12)", selector: text },
            azimuth: { label: "Facing (° — 180 south, 225 SW, 270 west)", selector: { number: { min: 0, max: 359, step: 1, mode: "box" } } },
            dc_ac: { label: "DC/AC ratio (panel kW ÷ inverter kW)", selector: { number: { min: 0.1, max: 3, step: 0.05, mode: "box" } } },
            losses: { label: "Losses (%, usually 14)", selector: { number: { min: 0, max: 99, step: 1, mode: "box" } } } } } } }] },
        { type: "expandable", name: "grid", title: "Grid", schema: [
          { name: "entity", selector: power }, { name: "import", selector: power }, { name: "export", selector: power },
          { name: "voltage", selector: { entity: { domain: "sensor", device_class: "voltage" } } },
          { name: "invert", selector: { boolean: {} } }, { name: "name", selector: text }, color("color")] },
        { type: "expandable", name: "home", title: "Home", schema: [
          { name: "entity", selector: power }, { name: "name", selector: text },
          { name: "extras", selector: { object: { multiple: true, label_field: "name", description_field: "entity", fields: {
            name: { label: "Name", selector: text }, entity: { label: "Power sensor", required: true, selector: power },
            invert: { label: "Flip the sign", selector: { boolean: {} } } } } } }] },
        { type: "expandable", name: "ev", title: "EV (the car behind the garage door)", schema: [
          { name: "entity", selector: power }, { name: "soc", selector: power }, { name: "invert", selector: { boolean: {} } },
          { name: "name", selector: text }, color("color")] },
        ...[1, 2].map((n) => ({ type: "expandable", name: `battery${n}`, title: `Battery ${n}`, schema: [
          { name: "show", selector: { boolean: {} } }, { name: "power", selector: power }, { name: "soc", selector: power },
          { name: "discharge", selector: power }, { name: "charge", selector: power },
          { name: "invert", selector: { boolean: {} } }, { name: "name", selector: text },
          color("color"), color("body"), color("face")] })),
        { type: "expandable", name: "look", title: "House colours", schema: [
          color("glass"), color("roof"), color("wall"), color("window"), color("background")] },
      ],
      computeLabel: (s) => LABELS[s.name] ?? undefined,
      computeHelper: (s) => HELPERS[s.name] ?? undefined,
    };
  }

  static getStubConfig(hass) {
    const sensors = Object.keys(hass?.states || {}).filter((id) => id.startsWith("sensor.")
      && hass.states[id].attributes?.device_class === "power");
    const find = (...words) => sensors.find((id) => words.some((w) => id.includes(w))) || "";
    const socs = Object.keys(hass?.states || {}).filter((id) => id.startsWith("sensor.")
      && hass.states[id].attributes?.device_class === "battery");
    const weather = Object.keys(hass?.states || {}).find((id) => id.startsWith("weather.")) || "";
    // Only what was found goes in, so a new card's YAML has no empty entries. The batteries and the lights are on by
    // default; written out so the editor shows it.
    const config = { lights: "on", battery1: { show: true }, battery2: { show: true } };
    if (weather) config.weather = weather;
    for (const [part, key, id] of [["solar", "entity", find("solar", "pv")], ["grid", "entity", find("grid")],
      ["home", "entity", find("home", "house", "load", "consumption")], ["battery1", "power", find("battery")],
      ["battery1", "soc", socs[0]]]) {
      if (id) (config[part] ??= {})[key] = id;
    }
    return config;
  }
}

const LABELS = {
  offgrid: "Off-grid",
  voltage: "Utility-side AC voltage sensor (V)",
  title: "Title", weather: "Weather entity", temperature: "Outdoor temperature sensor (optional)", garage: "Garage (or a cover, switch or light entity; tap the shutter to toggle)", car: "Car in the garage", lights: "House lights (or a light or switch entity; tap the window to toggle)", scene: "Picture or 3D scene", effects: "Detail", theme: "Theme", popup: "Details popup", time_format: "Time format", arrays: "Solar arrays (for expected generation)", entity: "Power sensor", import: "Import sensor (instead of one signed sensor)",
  export: "Export sensor", invert: "Flip the sign", name: "Name", color: "Flow colour (#rrggbb)", show: "Show in picture",
  power: "Power sensor", soc: "Charge (%) sensor", discharge: "Discharge sensor (instead of one signed sensor)",
  charge: "Charge sensor", body: "Body colour (#rrggbb)", face: "Glass cover colour (#rrggbb)", glass: "Solar glass", roof: "Roof", wall: "Wall",
  window: "Window", background: "Background", extras: "Other loads (listed above home)",
};
const HELPERS = {
  offgrid: "Choose Yes to show the grid disconnected, or enter a binary sensor that turns on while off-grid.",
  temperature: "Above 30 °C the air shimmers; below 3 °C frost grows, fully at -10 °C. Without a sensor the weather entity's temperature is used.",
  effects: "Auto asks on a device where the animation is choppy, and keeps the answer there.",
  popup: "Show history charts and weather/solar forecasts when you tap a label or the sky. Turn off to open Home Assistant's own entity dialog.",
  time_format: "Clock style used in popup charts and weather forecasts.",
  arrays: "One entry per set of panels facing one way. Uses Open-Meteo and the PVWatts model to predict hourly and daily solar output.",
  extras: "Pool, A/C, dishwasher... each with its own power sensor. Shown above the home reading; more than three scroll.",
  invert: "Grid: + is import. Batteries: + is discharging. EV: + is charging the car. Turn on if your sensor uses the other sign.",
};

if (!customElements.get("energy-flow-card")) {
  // The pulses move by animating --ef-beat, which must be a registered number. The picture's own @property rule is
  // ignored inside a shadow root, so it is registered for the whole page here.
  try {
    CSS.registerProperty({ name: "--ef-beat", syntax: "<number>", inherits: true, initialValue: "0" });
  } catch { /* already registered (another copy of the card) or not supported */ }
  customElements.define("energy-flow-card", EnergyFlowCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "energy-flow-card", name: "Energy Flow Card", preview: true,
    description: "An animated house showing solar, batteries, grid and home power under the real sky and weather.",
    documentationURL: "https://github.com/BieleckiLtd/energy-flow-card",
  });
  console.info(`%c ENERGY-FLOW-CARD %c ${VERSION} `, "background:#d6a62c;color:#000", "background:#17181a;color:#fff");
}

// The lab page uses the card's own sky maths.
window.EnergyFlowSky ??= energySky;

})();
