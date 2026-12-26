import React, { useEffect, useRef } from 'react';

let lastCycledSelect: HTMLSelectElement | null = null;
let lastCycleAt = 0;

/**
 * Touch-friendly select cycler for Raspberry Pi 800x480 screens where native <select> popups can be awkward.
 */
export function cycleTerminalSelect(event: Event | React.SyntheticEvent) {
  const nativeEvent = 'nativeEvent' in event ? event.nativeEvent : event;
  const target = nativeEvent.target;
  const directSelect = target instanceof Element ? target.closest('select') : null;
  const mouseEvent = nativeEvent as MouseEvent;
  const pointSelect =
    !directSelect && Number.isFinite(mouseEvent.clientX) && Number.isFinite(mouseEvent.clientY)
      ? Array.from(document.querySelectorAll<HTMLSelectElement>('.raspberry-terminal select:not([multiple])')).find(
          (candidate) => {
            const box = candidate.getBoundingClientRect();
            return (
              mouseEvent.clientX >= box.left &&
              mouseEvent.clientX <= box.right &&
              mouseEvent.clientY >= box.top &&
              mouseEvent.clientY <= box.bottom
            );
          },
        )
      : null;
  const select = directSelect || pointSelect;
  if (!(select instanceof HTMLSelectElement) || select.disabled || select.multiple) return;
  const options = Array.from(select.options).filter((option) => !option.disabled && option.value !== '');
  if (!options.length) return;
  nativeEvent.preventDefault();
  nativeEvent.stopPropagation();
  const current = options.findIndex((option) => option.value === select.value);
  const now = performance.now();
  if (lastCycledSelect === select && now - lastCycleAt < 350) return;
  lastCycledSelect = select;
  lastCycleAt = now;
  const next = options[(current + 1 + options.length) % options.length];
  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set;
  setter?.call(select, next.value);
  select.dispatchEvent(new Event('input', { bubbles: true }));
  select.dispatchEvent(new Event('change', { bubbles: true }));
}

export function RaspberryTerminalStyles() {
  return (
    <style>{`
      .raspberry-terminal {
        --terminal-green:#0f382f;
        --terminal-accent:#176b50;
        --terminal-gold:#c6a45c;
        --term-header-h: clamp(48px, 11dvh, 62px);
        --term-pad-x: clamp(6px, 1.4vw, 20px);
        --term-pad-y: clamp(4px, 1.3dvh, 14px);
        --term-gap: clamp(4px, 1.1dvh, 12px);
        --term-control-h: clamp(30px, 7.6dvh, 42px);
        --term-font: clamp(11px, 2.25dvh, 14px);
        --term-modal-pad: clamp(10px, 2.4dvh, 22px);
      }
      .raspberry-terminal * { box-sizing:border-box; }
      .raspberry-terminal button, .raspberry-terminal input, .raspberry-terminal select, .raspberry-terminal textarea { touch-action:manipulation; }
      .raspberry-terminal button { min-height: var(--term-control-h); }
      .raspberry-terminal input:not([type="checkbox"]):not([type="radio"]), .raspberry-terminal select { min-height: var(--term-control-h); font-size: var(--term-font) !important; }
      .raspberry-terminal select:not([multiple]) { appearance:none; cursor:pointer; padding-inline:12px !important; background-image:none !important; user-select:none; }
      .raspberry-terminal .proto-paged-list button, .raspberry-terminal .proto-modal-close { min-height:0 !important; }
      .raspberry-terminal .proto-paged-list button { height:30px; padding-top:0; padding-bottom:0; }

      .raspberry-terminal-header { min-height: var(--term-header-h) !important; height: auto !important; padding-block: clamp(5px, 1dvh, 9px) !important; padding-inline: var(--term-pad-x) !important; gap: clamp(4px, 1vw, 14px) !important; }
      .raspberry-terminal-header > div:first-child { gap: clamp(6px, 1vw, 14px) !important; }
      .raspberry-terminal-header button { min-height: clamp(28px, 6.8dvh, 38px) !important; padding: clamp(3px, 0.8dvh, 8px) clamp(7px, 1.2vw, 14px) !important; font-size: clamp(10px, 2.2dvh, 12px) !important; }
      .raspberry-terminal-header .terminal-header-logo { width: clamp(30px, 7.2dvh, 40px) !important; height: clamp(30px, 7.2dvh, 40px) !important; border-radius: clamp(8px, 1.8dvh, 12px) !important; }
      .raspberry-terminal-header b { font-size: clamp(13px, 2.9dvh, 17px) !important; line-height: 1.28 !important; }
      .raspberry-terminal-header span, .raspberry-terminal-header small { line-height: 1.28 !important; }

      .terminal-shared-scale { min-height:0; padding: clamp(3px, 0.9dvh, 8px) var(--term-pad-x) !important; }
      .terminal-shared-scale-grid { grid-template-columns:1.25fr .85fr 1.05fr auto !important; gap: clamp(4px, 0.8vw, 8px) !important; }
      .terminal-shared-scale-cell { padding: clamp(2px, 0.7dvh, 6px) clamp(5px, 0.9vw, 10px) !important; }
      .terminal-shared-scale-weight { font-size: clamp(17px, 4.4dvh, 24px) !important; }
      .terminal-shared-scale button, .terminal-shared-scale input, .terminal-shared-scale select { min-height:0 !important; font-size:clamp(10px, 2.2dvh, 12px) !important; }

      .terminal-fit-canvas { transform-origin:top right; will-change:transform; }
      .raspberry-station-content .terminal-fit-canvas > div { padding: var(--term-pad-y) var(--term-pad-x) !important; }

      .raspberry-station-selector { padding: var(--term-pad-y) var(--term-pad-x) !important; }
      .raspberry-station-selector .terminal-priority-bar { padding: clamp(5px, 1.2dvh, 12px) clamp(8px, 1.4vw, 14px) !important; }
      .raspberry-station-selector .terminal-station-grid { gap: clamp(5px, 1.2dvh, 12px) !important; }
      .raspberry-station-selector .terminal-station-card { min-height:0 !important; padding: clamp(4px, 1.2dvh, 12px) clamp(4px, 0.8vw, 10px) !important; border-radius: clamp(10px, 2dvh, 16px) !important; }
      .raspberry-station-selector .terminal-station-card span { width: clamp(28px, 7.5dvh, 48px) !important; height: clamp(28px, 7.5dvh, 48px) !important; margin-bottom: clamp(3px, 1dvh, 10px) !important; }
      .raspberry-station-selector .terminal-station-card img { width: clamp(20px, 5.5dvh, 36px) !important; height: clamp(20px, 5.5dvh, 36px) !important; }
      .raspberry-station-selector .terminal-station-card b { font-size: clamp(10px, 2.4dvh, 15px) !important; line-height:1.25 !important; }

      .raspberry-terminal .proto-modal-card { padding: var(--term-modal-pad) !important; }
      .raspberry-terminal .proto-modal-card h3 { font-size: clamp(14px, 3dvh, 18px) !important; }

      @media (max-width:960px) {
        .raspberry-workspace-header .terminal-header-brand, .raspberry-workspace-header .terminal-header-divider { display:none !important; }
        .raspberry-device-badges { display:none !important; }
      }
      @media (max-height:680px) {
        .raspberry-station-selector .terminal-icons-credit { display:none !important; }
        .raspberry-login-device { display:none !important; }

      }
      .terminal-receiving .terminal-receiving-setup-card { padding:10px !important; }
      .terminal-receiving-setup-actions { margin-top:0 !important; }
      .terminal-receiving-expected-box { padding:10px !important; }
      .terminal-receiving-capture-shell { background:transparent !important; border:0 !important; padding:0 !important; box-shadow:none !important; }
      .terminal-receiving-scan-card, .terminal-receiving-capture-actions { border:1px solid #d5e2dc; border-radius:14px; padding:14px; background:white; box-shadow:0 2px 3px #18302a10; }
      .terminal-receiving-dimensions { border-top:1px solid #e6eeea; margin-top:16px; padding:28px 8% 10px; column-gap:10%; }
      .terminal-receiving-capture-actions { flex-wrap:nowrap; }
      .terminal-receiving-capture-actions > button:first-child { margin-left:auto; }
      .terminal-receiving-submit { width:84px; flex:none; }
      .terminal-receiving-dispatch > div:first-child p { display:none; }
      .terminal-receiving-dispatch button small { display:none; }
      .terminal-receiving-dispatch > div:first-child h3 { font-size:14px; }
      .terminal-receiving-dispatch label { margin-top:12px; }
      @media (max-width:640px) {
        .terminal-receiving-dimensions { padding:18px 0 6px; column-gap:8px; }
        .terminal-receiving-capture-actions { flex-wrap:wrap; }
      }
      .terminal-login-header { height:52px; }
      .terminal-login-body { flex:1; min-height:0; display:flex; align-items:center; justify-content:center; padding:36px 24px; }
      .terminal-login .raspberry-login-card { grid-template-columns:41% 59%; width:100%; max-width:1040px; height:100%; max-height:540px; }
      .terminal-login .raspberry-login-intro { padding:16px; }
      .terminal-login-scene { position:absolute; width:94%; right:-7.6%; top:0; transform:translateY(-5.5%); }
      .terminal-login-brand { padding-top:0; }
      .terminal-login-brand h1 { font-size:20px; margin-top:14px; line-height:28px; }
      .terminal-login-controls { padding:16px; overflow-y:auto; }
      .terminal-login-scan { height:100%; display:flex; flex-direction:column; }
      .terminal-login-scan-box { flex:1; min-height:0; }
      @media (max-width:640px) {
        .terminal-login-body { padding:16px; overflow-y:auto; align-items:flex-start; }
        .terminal-login .raspberry-login-card { height:auto; max-height:none; }
        .terminal-login .raspberry-login-intro { min-height:290px; }
        .terminal-login-scene { width:80%; right:0; }
        .terminal-login-brand { padding-top:190px; }
        .terminal-login-scan-box { min-height:220px; }

        .raspberry-login-card { grid-template-columns:1fr !important; }
        .raspberry-workspace-header .terminal-header-brand { display:none !important; }
        .raspberry-station-selector { overflow-y:auto !important; }
        .raspberry-station-selector .terminal-station-grid { grid-template-columns:repeat(2, minmax(0, 1fr)) !important; grid-auto-rows:auto !important; }
      }
    `}</style>
  );
}

/**
 * Universally adapts station and login content to any terminal viewport (800x400, 800x480, 1000x500, 1280x720, etc.)
 * by fluidly scaling down when height/width is constrained, and allowing scroll only if content exceeds minimum readable scale.
 */
export function TerminalAutoFit({
  stationKey,
  center = false,
  children,
}: {
  stationKey: string;
  center?: boolean;
  children: React.ReactNode;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sizerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const sizer = sizerRef.current;
    const canvas = canvasRef.current;
    if (!host || !sizer || !canvas) return;
    let frame = 0;

    const fit = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        canvas.style.transform = 'none';
        canvas.style.width = '100%';
        canvas.style.height = 'auto';
        sizer.style.height = 'auto';
        sizer.style.overflow = 'visible';
        host.style.overflow = 'auto';

        const availableH = Math.max(1, host.clientHeight);
        const availableW = Math.max(1, host.clientWidth);
        const naturalH = Math.max(canvas.scrollHeight, canvas.getBoundingClientRect().height);
        const naturalW = Math.max(canvas.scrollWidth, canvas.getBoundingClientRect().width);

        if (naturalH <= availableH + 2 && naturalW <= availableW + 2) {
          host.style.overflow = 'hidden';
          return;
        }

        const ratio = Math.min(1, availableH / Math.max(1, naturalH), availableW / Math.max(1, naturalW));
        const shouldAutoFit = window.innerHeight <= 820 || window.innerWidth <= 1280 || ratio >= 0.72;
        if (!shouldAutoFit) return;

        const minScale = 0.56;
        const scale = Math.max(minScale, Math.min(1, ratio));
        if (scale < 0.995) {
          canvas.style.transform = `scale(${scale})`;
          canvas.style.width = `${100 / scale}%`;
          canvas.style.height = `${naturalH}px`;
          sizer.style.height = `${Math.ceil(naturalH * scale)}px`;
          sizer.style.overflow = 'hidden';
          host.style.overflow = ratio < minScale ? 'auto' : 'hidden';
        }
      });
    };

    const resize = new ResizeObserver(fit);
    const mutations = new MutationObserver(fit);
    resize.observe(host);
    mutations.observe(canvas, { subtree: true, childList: true, characterData: true });
    window.addEventListener('resize', fit);
    fit();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      mutations.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, [stationKey]);

  return (
    <div ref={hostRef} className={`raspberry-station-content min-h-0 flex-1 overflow-auto ${center ? 'flex flex-col' : ''}`}>
      <div ref={sizerRef} className={`relative w-full ${center ? 'my-auto' : ''}`}>
        <div ref={canvasRef} className="terminal-fit-canvas">
          {children}
        </div>
      </div>
    </div>
  );
}
