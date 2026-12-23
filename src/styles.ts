/** Only the visitor's button takes clicks. Everything else ignores the pointer. */
export const CSS = `.fe-root,.fe-root *,.fe-pile,.fe-pile *{pointer-events:none;box-sizing:border-box}
.fe-root{position:fixed;inset:0;overflow:hidden}.fe-inside{position:absolute}
.fe-canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.fe-decor{position:absolute;inset:0;opacity:0;transition:opacity 1.1s}.fe-decor.fe-on{opacity:1}
.fe-root svg,.fe-pile svg{display:block;overflow:visible;max-width:none}
.fe-hang{position:absolute;top:0;display:flex;flex-direction:column;align-items:center;transform-origin:50% 0;animation:fe-sway 6s ease-in-out infinite alternate}
.fe-hang i{width:1.5px;background:#b08d4a;opacity:.75}
.fe-floor{position:absolute;bottom:6px;display:flex;align-items:flex-end;gap:10px}
.fe-l{left:14px}.fe-r{right:14px;flex-direction:row-reverse}
.fe-row{position:absolute;left:0;right:0;bottom:4px;display:flex;justify-content:space-around}
.fe-small .fe-floor,.fe-small .fe-row{bottom:78px}
.fe-flame{transform-box:fill-box;transform-origin:50% 100%;animation:fe-flame 1.7s ease-in-out infinite alternate}
.fe-santa{position:absolute;inset:0;z-index:1;overflow:hidden;opacity:0;transition:opacity .5s}.fe-santa.fe-on{opacity:1}
.fe-flight{position:absolute;left:0;top:0;opacity:0;will-change:transform}
.fe-flight>div>div{position:relative}.fe-flight>div>div::before{content:"";position:absolute;inset:-22% -6%;background:radial-gradient(closest-side,rgba(222,226,240,.17),rgba(232,176,75,.06) 55%,transparent)}
.fe-flight img{position:relative;display:block;width:100%;max-width:none;height:auto;aspect-ratio:1215/470}
.fe-banner{z-index:2;position:absolute;left:50%;bottom:18px;transform:translateX(-50%);display:flex;align-items:center;gap:12px;max-width:calc(100% - 24px);width:max-content;padding:9px 10px 9px 18px;border-radius:8px;background:#14242f;color:#f3f7f8;border:1px solid #ffffff30;font:15px/1.3 system-ui,sans-serif;text-align:left}
.fe-banner[hidden]{display:none}.fe-raised .fe-banner:not(.fe-mini){bottom:66px}.fe-small .fe-banner{bottom:10px}
.fe-banner.fe-mini{left:auto;right:12px;bottom:12px;transform:none;padding:4px}
.fe-banner .fe-count{font-variant-numeric:tabular-nums}.fe-banner small{display:block;color:#b9c9cf;font-size:13px}
.fe-root .fe-banner button{pointer-events:auto;margin:0;border:1px solid #ffffff45;background:none;color:inherit;border-radius:6px;padding:5px 10px;min-height:30px;font:inherit;font-size:13px;cursor:pointer;white-space:nowrap}
.fe-root .fe-banner button:hover{background:#ffffff1c}.fe-root .fe-banner button:focus-visible{outline:3px solid #ffb067;outline-offset:2px}
.fe-pile{position:absolute;z-index:3;margin:0}
.fe-man{transform-box:fill-box;transform-origin:50% 100%;animation:fe-lean 4.5s ease-in-out infinite alternate}
@keyframes fe-sway{from{transform:rotate(-2.2deg)}to{transform:rotate(2.2deg)}}
@keyframes fe-lean{from{transform:rotate(-1.6deg)}to{transform:rotate(1.6deg)}}
@keyframes fe-flame{from{transform:none}to{transform:scale(.86,1.12) skewX(3deg)}}
.fe-still *{animation:none!important}.fe-still .fe-decor{transition:none}.fe-paused *{animation-play-state:paused!important}
@media print{.fe-root,.fe-pile{display:none}}`;
