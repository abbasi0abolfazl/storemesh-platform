import { useEffect, useRef, useState } from "react";
import {
  authenticatePrototypeTerminal,
  listPrototypeTerminalUsers,
  TERMINAL_STATIONS,
  TerminalStationWorkspace,
  type PrototypeTerminalIdentity,
  type TerminalStationId,
} from "../web/WebApp";

import receivingIcon from "./station-icons/receiving.png";
import sortingEntryIcon from "./station-icons/sorting-entry.png";
import sortingExitIcon from "./station-icons/sorting-exit.png";
import washEntryIcon from "./station-icons/wash-entry.png";
import washExitIcon from "./station-icons/wash-exit.png";
import sliceIcon from "./station-icons/slice.png";
import freezeOutputIcon from "./station-icons/freeze-output.png";
import dryerOutputIcon from "./station-icons/dryer-output.png";
import freezeDryEntryIcon from "./station-icons/freeze-dry-entry.png";
import freezeDryOutputIcon from "./station-icons/freeze-dry-output.png";
import packagingIcon from "./station-icons/packaging.png";
import freshExportIcon from "./station-icons/fresh-export.png";
import shippingIcon from "./station-icons/shipping.png";
import warehouseScene from "./warehouse-scene.svg";

// Station icons: Icons8 "Color" set (https://icons8.com), one per station.
const STATION_ICONS: Record<TerminalStationId, string> = {
  receiving: receivingIcon,
  "sorting-entry": sortingEntryIcon,
  "sorting-exit": sortingExitIcon,
  "wash-entry": washEntryIcon,
  "wash-exit": washExitIcon,
  slice: sliceIcon,
  "freeze-output": freezeOutputIcon,
  "dryer-output": dryerOutputIcon,
  "freeze-dry-entry": freezeDryEntryIcon,
  "freeze-dry-output": freezeDryOutputIcon,
  packaging: packagingIcon,
  "fresh-export": freshExportIcon,
  shipping: shippingIcon,
};

let lastCycledSelect: HTMLSelectElement | null = null;
let lastCycleAt = 0;
function cycleTerminalSelect(event: any) {
  const directSelect = event.target instanceof Element ? event.target.closest("select") : null;
  const pointSelect = Number.isFinite(event.clientX) && Number.isFinite(event.clientY)
    ? Array.from(document.querySelectorAll<HTMLSelectElement>(".raspberry-terminal select:not([multiple])")).find((candidate) => { const box = candidate.getBoundingClientRect(); return event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom; })
    : null;
  const select = directSelect || pointSelect;
  if (!(select instanceof HTMLSelectElement) || select.disabled || select.multiple) return;
  const options = Array.from(select.options).filter((option) => !option.disabled && option.value !== "");
  if (!options.length) return;
  event.preventDefault();
  event.stopPropagation();
  const current = options.findIndex((option) => option.value === select.value);
  const now = performance.now();
  if (lastCycledSelect === select && now - lastCycleAt < 350) return;
  lastCycledSelect = select;
  lastCycleAt = now;
  const next = options[(current + 1 + options.length) % options.length];
  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set;
  setter?.call(select, next.value);
  select.dispatchEvent(new Event("input", { bubbles: true }));
  select.dispatchEvent(new Event("change", { bubbles: true }));
}

function RaspberryTerminalStyles() {
  return <style>{`
    .raspberry-terminal { --terminal-green:#0f382f; --terminal-accent:#176b50; --terminal-gold:#c6a45c; }
    .raspberry-terminal * { box-sizing:border-box; }
    .raspberry-terminal button, .raspberry-terminal input, .raspberry-terminal select, .raspberry-terminal textarea { touch-action:manipulation; }
    .raspberry-terminal button { min-height:44px; }
    .raspberry-terminal input, .raspberry-terminal select { min-height:44px; font-size:14px !important; }
    .terminal-station-grid { height:min(100%,474px); grid-template-columns:repeat(5,minmax(0,1fr)); grid-template-rows:repeat(3,minmax(0,1fr)); }
    .terminal-station-card { min-height:0 !important; }
    .raspberry-terminal select:not([multiple]) { appearance:none; cursor:pointer; padding-inline:12px !important; background-image:none !important; user-select:none; }
    .raspberry-terminal textarea { min-height:76px; font-size:14px !important; }
    .raspberry-station-content { overflow:hidden !important; overscroll-behavior:none; }
    .raspberry-station-selector .terminal-selector-intro { display:none !important; }
    .raspberry-station-content > div { padding:12px !important; }
    .raspberry-station-content h1 { font-size:22px !important; }
    .raspberry-station-content h2 { font-size:20px !important; }
    .raspberry-station-content h3 { font-size:16px !important; }
    .raspberry-station-content table, .raspberry-station-content [role="table"] { font-size:12px !important; }
    .raspberry-station-content [data-scale-console] { display:none !important; }
    [data-terminal-station="sorting-entry"] .sorting-entry-inline-list { display:none !important; }
    .terminal-sorting-list-button { display:none; }
    [data-terminal-station="sorting-entry"] .terminal-sorting-list-button { display:inline-flex; }
    .raspberry-station-content .terminal-sorting-balance { grid-template-columns:repeat(3,minmax(0,1fr)) !important; min-height:38px; margin:0 0 6px !important; padding:5px 12px !important; }
    .terminal-sorting-balance span { display:flex; align-items:center; justify-content:center; gap:7px; }
    .terminal-sorting-output-card { padding:10px !important; }
    .terminal-sorting-output-card .grid-cols-2 { grid-template-columns:repeat(2,minmax(0,1fr)) !important; gap:8px !important; }
    .terminal-sorting-output-card label.col-span-2 { padding:7px !important; }
    .terminal-sorting-output-card .terminal-sorting-complete-row { grid-template-columns:repeat(3,minmax(0,1fr)) !important; }
    .terminal-sorting-output-card .mt-4.divide-y { max-height:52px; overflow:hidden; }
    .terminal-sorting-complete-row select { height:40px !important; }
    .terminal-shared-scale { min-height:82px; height:82px; }
    .terminal-shared-scale-grid { grid-template-columns:1.2fr .9fr 1.1fr auto; }
    .terminal-fit-canvas { transform-origin:top left; will-change:transform; }
    .raspberry-terminal .fixed > .bg-white { max-height:calc(100vh - 24px); }

    .raspberry-station-content .rounded-2xl { border-radius:12px !important; }
    .raspberry-station-content .p-8 { padding:14px !important; }
    .raspberry-station-content .p-6 { padding:12px !important; }
    .raspberry-station-content .p-5 { padding:10px !important; }
    @media (max-width:1180px) {
      .raspberry-station-content .grid-cols-4 { grid-template-columns:repeat(2,minmax(0,1fr)) !important; }
      .raspberry-station-content .grid-cols-3 { grid-template-columns:repeat(2,minmax(0,1fr)) !important; }
      .raspberry-station-content .grid-cols-2 { grid-template-columns:repeat(2,minmax(0,1fr)) !important; }
      .raspberry-station-content .xl\\:grid-cols-4 { grid-template-columns:repeat(2,minmax(0,1fr)) !important; }
    }
    @media (max-width:1180px) {
      .raspberry-terminal-header { min-height:50px !important; height:50px !important; padding-inline:8px !important; gap:8px !important; }
      .raspberry-terminal-header > div:first-child { gap:8px !important; }
      .raspberry-terminal-header button { min-height:38px !important; padding-inline:9px !important; font-size:10px !important; }
      .raspberry-workspace-header .terminal-header-logo { width:36px !important; height:36px !important; border-radius:10px !important; }
      .raspberry-workspace-header .terminal-header-brand { min-width:86px; }
      .raspberry-workspace-header .terminal-header-brand b { font-size:13px !important; }
      .raspberry-workspace-header .terminal-header-brand span { font-size:8px !important; }
      .raspberry-workspace-header .terminal-header-divider { height:26px; width:1px; background:#ffffff26; }
      .raspberry-workspace-header .terminal-workspace-title { min-width:0; }
      .raspberry-workspace-header .terminal-workspace-title small { display:block; color:#9fc4b6; font-size:8px; line-height:1.15; }
      .raspberry-workspace-header .terminal-workspace-title b { display:block; max-width:215px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:white; font-size:14px; line-height:1.35; }
      .raspberry-workspace-header .terminal-operator-chip { max-width:105px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; border-radius:8px; background:#ffffff12; padding:6px 8px; color:#d8ebe4; font-size:9px; }
      .raspberry-device-badges { display:none !important; }
      .raspberry-station-content > div { padding:8px !important; }
      .terminal-shared-scale { min-height:74px; height:74px; padding:6px !important; }
      .terminal-shared-scale-grid { height:62px; gap:5px !important; }
      .terminal-shared-scale-cell { padding:4px 7px !important; }
      .terminal-shared-scale-weight { font-size:25px !important; }
      .raspberry-station-content .terminal-receiving-setup-grid { grid-template-columns:minmax(0,1fr) !important; gap:14px !important; }
      .raspberry-station-content .terminal-receiving-product-grid { grid-template-columns:repeat(3,minmax(0,1fr)) !important; }
      .raspberry-station-content .terminal-receiving-scan-actions { grid-template-columns:repeat(2,minmax(0,1fr)) !important; }
      .terminal-receiving-setup-card { min-height:284px; margin:12px 6px !important; padding:14px !important; display:flex; flex-direction:column; }
      .terminal-receiving-setup-card h4 { margin-bottom:16px !important; font-size:14px !important; }
      .terminal-receiving-setup-actions { margin-top:auto !important; }
      .terminal-receiving-setup-actions button { min-width:162px; height:50px !important; }
      .terminal-receiving-recent-hidden { display:none !important; }
      .raspberry-terminal .proto-paged-list button { min-height:0 !important; height:30px; padding-top:0; padding-bottom:0; }
      .raspberry-terminal .proto-modal-card { padding:14px !important; }
      .raspberry-terminal .proto-modal-card h3 { font-size:15px !important; }
      .terminal-receiving-recent-open { position:fixed !important; inset:72px 16px 16px 16px; z-index:120; overflow:auto; box-shadow:0 18px 50px #09231d70 !important; }
    .raspberry-terminal .raspberry-station-content .terminal-done-grid { grid-template-columns:repeat(3,minmax(0,1fr))!important;}
    .raspberry-station-content .terminal-sorting-output-card .terminal-sorting-exit-editor { grid-template-columns:repeat(5,minmax(0,1fr)) !important; }
    .raspberry-station-content .terminal-sorting-output-card .terminal-sorting-exit-row { grid-template-columns:repeat(5,minmax(0,1fr)) !important; padding:6px 10px !important; }
    .raspberry-station-content .terminal-sorting-output-card .terminal-sorting-exit-tabs { grid-template-columns:repeat(3,minmax(0,1fr)) !important; }
    .raspberry-station-content .pw-wash-box { padding:8px !important; }
      .terminal-receiving-capture-card { min-height:188px; margin:18px 6px 0 !important; padding:12px !important; }
      .terminal-receiving-scan-actions { gap:78px !important; padding-inline:44px; }
      .terminal-receiving-scan-actions button { height:50px !important; }
      .terminal-receiving-product-grid { margin-top:16px; padding-inline:88px; gap:66px !important; }
      .terminal-receiving-capture-actions { min-height:78px; margin:18px 6px !important; padding:12px !important; align-items:center; }
      .terminal-receiving-capture-actions button { min-width:84px; height:50px; }
      .raspberry-login-card { grid-template-columns:.82fr 1.18fr !important; max-width:780px !important; }
      .raspberry-login-card > section { padding:16px !important; }
      .raspberry-login-intro p:not(.raspberry-login-kicker) { display:none !important; }
      .raspberry-login-intro h1 { font-size:22px !important; margin-top:8px !important; }
      .raspberry-login-device { margin-top:14px !important; padding:10px !important; }
      .raspberry-login-device > div:last-child { display:none !important; }
      .raspberry-station-selector { padding:10px !important; }
      .raspberry-station-selector .terminal-selector-intro { display:none !important; }
      .raspberry-station-selector .terminal-selector-intro { margin-bottom:10px !important; }
      .raspberry-station-selector .terminal-selector-intro p:last-child { display:none !important; }
      .raspberry-station-selector .terminal-selector-intro h1 { font-size:22px !important; }
      .raspberry-station-selector .terminal-station-card { padding:8px !important; }
      .raspberry-station-content .terminal-sorting-balance { grid-template-columns:repeat(3,minmax(0,1fr)) !important; }
    }
    @media (max-width:640px) {
      .raspberry-station-content .grid-cols-4, .raspberry-station-content .grid-cols-3, .raspberry-station-content .grid-cols-2 { grid-template-columns:minmax(0,1fr) !important; }
      .raspberry-login-card { grid-template-columns:1fr !important; }
      .raspberry-login-intro { display:none !important; }
      .raspberry-workspace-header .terminal-header-brand { display:none !important; }
    }
  `}</style>;
}

function TerminalAutoFit({ station }: { station: TerminalStationId }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = hostRef.current, canvas = canvasRef.current;
    if (!host || !canvas) return;
    let frame = 0;
    const fit = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        canvas.style.transform = "none";
        canvas.style.width = "100%";
        canvas.style.height = "auto";
        if (canvas.querySelector(".fixed")) return;
        const available = Math.max(1, host.clientHeight);
        const natural = Math.max(canvas.scrollHeight, canvas.getBoundingClientRect().height);
        const scale = Math.min(1, available / Math.max(1, natural));
        if (scale < 0.995) {
          canvas.style.transform = `scale(${scale})`;
          canvas.style.width = `${100 / scale}%`;
          canvas.style.height = `${natural}px`;
        }
      });
    };
    const resize = new ResizeObserver(fit);
    const mutations = new MutationObserver(fit);
    resize.observe(host);
    mutations.observe(canvas, { subtree:true, childList:true, characterData:true });
    window.addEventListener("resize", fit);
    fit();
    return () => { cancelAnimationFrame(frame); resize.disconnect(); mutations.disconnect(); window.removeEventListener("resize", fit); };
  }, [station]);
  return <div ref={hostRef} className="raspberry-station-content flex min-h-0 flex-1 flex-col overflow-hidden"><div ref={canvasRef} className="terminal-fit-canvas"><TerminalStationWorkspace station={station} /></div></div>;
}

function TerminalScaleBar({ station }: { station: TerminalStationId }) {
  const [snapshot, setSnapshot] = useState({ code: "در انتظار اسکن", detail: "RS485 · آنلاین", weight: "0.000 kg", label: "وزن آنلاین", hasAction: false });
  useEffect(() => {
    let observer: MutationObserver | null = null;
    let cancelled = false;
    const connect = () => {
      if (cancelled) return;
      const consoleNode = document.querySelector<HTMLElement>(".raspberry-station-content [data-scale-console]");
      const strip = consoleNode?.querySelector<HTMLElement>(".terminal-scale-strip");
      if (!strip) {
        setSnapshot({ code: "در انتظار اسکن", detail: "RS485 · آنلاین", weight: "0.000 kg", label: "وزن آنلاین", hasAction: false });
        return;
      }
      const read = () => {
        const cells = strip.querySelectorAll<HTMLElement>(".terminal-scale-cell");
        setSnapshot({
          code: cells[0]?.querySelector("b")?.textContent?.trim() || "در انتظار اسکن",
          detail: cells[0]?.querySelector("small:last-child")?.textContent?.trim() || "RS485 · آنلاین",
          weight: strip.querySelector(".terminal-scale-weight")?.textContent?.replace(/\s+/g, " ").trim() || "0.000 kg",
          label: cells[2]?.querySelector("small")?.textContent?.trim() || "وزن آنلاین",
          hasAction: Boolean(strip.querySelector(".terminal-scale-action")),
        });
      };
      read();
      observer = new MutationObserver(read);
      observer.observe(strip, { subtree: true, childList: true, characterData: true, attributes: true });
    };
    const timer = window.setTimeout(connect, 0);
    return () => { cancelled = true; window.clearTimeout(timer); observer?.disconnect(); };
  }, [station]);
  const triggerActiveScale = () => document.querySelector<HTMLButtonElement>(".raspberry-station-content [data-scale-console] .terminal-scale-action")?.click();
  return <section className="terminal-shared-scale shrink-0 border-b border-[#245849] bg-[#07231a] p-2 text-white" dir="rtl" aria-label="باسکول مشترک ترمینال"><div className="terminal-shared-scale-grid grid h-full items-stretch gap-2"><div className="terminal-shared-scale-cell flex min-w-0 flex-col justify-center rounded-lg border border-[#255b49] bg-[#0b3025] px-3"><small className="text-[9px] text-[#8fb8aa]">باسکول مشترک · {TERMINAL_STATIONS.find(item=>item.id===station)?.label}</small><b className="truncate font-mono text-[13px] text-[#62e5ad]">{snapshot.code}</b><small className="truncate text-[8px] text-[#8fb8aa]">{snapshot.detail}</small></div><div className="terminal-shared-scale-cell flex flex-col justify-center rounded-lg border border-[#255b49] bg-[#0b3025] px-3"><small className="text-[9px] text-[#8fb8aa]">اتصال</small><b className="text-[12px] text-[#62e5ad]">● لودسل آنلاین</b><small className="text-[8px] text-[#8fb8aa]">COM 4 · 10 Hz</small></div><div className="terminal-shared-scale-cell flex flex-col justify-center rounded-lg border border-[#255b49] bg-[#041711] px-3"><small className="text-[9px] text-[#8fb8aa]">{snapshot.label}</small><b className="terminal-shared-scale-weight font-mono text-[29px] leading-none text-white" dir="ltr">{snapshot.weight}</b></div><button type="button" disabled={!snapshot.hasAction} onClick={triggerActiveScale} className="min-w-[116px] rounded-lg border border-[#36775f] bg-[#176b50] px-3 text-[11px] font-extrabold text-white disabled:cursor-default disabled:opacity-35">↻ ثبت وزن</button></div></section>;
}
function TsMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 456.511 443.489" className={className} aria-hidden="true"><path d="M336.636 443.489 L119.875 443.489 C53.6699 443.489 0 389.819 0 323.614 L0 119.875 C0 53.6699 53.6699 0 119.875 0 L336.636 0 C402.841 0 456.511 53.6699 456.511 119.875 L456.511 323.614 C456.511 389.819 402.841 443.489 336.636 443.489 Z" fill="#c2aa3f" /><path d="M125.362 132.553 C193.957 132.553 262.553 132.553 331.149 132.553 L300.511 186.17 L237.447 186.17 L264.766 139.447 L245.362 139.447 C233.106 160.553 220.851 181.66 208.596 202.766 C208.482 203.106 208.369 203.447 208.255 203.787 C216.879 203.787 225.504 203.787 234.128 203.787 C234.797 203.74 235.771 203.704 236.936 203.787 C244.728 204.344 250.1 209.43 252.681 211.872 C257.766 216.686 264.287 225.774 264.511 238.085 C264.689 247.884 260.796 255.153 258.809 258.34 C248.624 275.872 238.44 293.404 228.255 310.936 C221.191 298.965 214.128 286.993 207.064 275.021 C213.872 263.56 220.681 252.099 227.489 240.638 C218.241 240.298 208.993 239.957 199.745 239.617 C199.287 239.506 198.639 239.339 197.872 239.106 C185.2 235.267 178.213 225.184 177.617 224.298 C176.674 222.896 169.478 211.845 171.83 198.085 C172.751 192.695 174.795 188.893 175.915 186.851 C186.521 167.514 199.934 145.331 203.66 139.191 C197.135 139.021 190.61 138.851 184.085 138.681 C174.837 154.567 165.589 170.454 156.34 186.34 C146.014 168.411 135.688 150.482 125.362 132.553 Z" fill="#0e321e" /></svg>
  );
}

function TerminalLogin({ onLogin }: { onLogin: (identity: PrototypeTerminalIdentity) => void }) {
  const [error, setError] = useState("");
  const [view, setView] = useState<"SCAN" | "ACCOUNTS">("SCAN");
  const accounts = listPrototypeTerminalUsers();
  const submitQr = (scannedQr: string) => {
    try {
      const identity = authenticatePrototypeTerminal({ method: "QR", qr: scannedQr });
      setError("");
      onLogin(identity);
    } catch (failure: any) {
      setError(failure.message || "ورود به ترمینال انجام نشد.");
    }
  };
  const loginWithAccount = (account: PrototypeTerminalIdentity) => { setError(""); onLogin(account); };
  // Hardware scanners type the card code as a rapid key burst ending with Enter;
  // on the scan and accounts views a burst is treated as a card/QR scan and logs in.
  const viewRef = useRef(view);
  viewRef.current = view;
  useEffect(() => {
    let buffer = "";
    let lastAt = 0;
    let startedAt = 0;
    const onKey = (event: KeyboardEvent) => {
      if (viewRef.current !== "SCAN" && viewRef.current !== "ACCOUNTS") return;
      const now = performance.now();
      if (event.key === "Enter") {
        if (buffer.length >= 4 && now - startedAt < 700) {
          event.preventDefault();
          const code = buffer;
          buffer = "";
          submitQr(code);
        }
        buffer = "";
        return;
      }
      if (event.key.length !== 1) return;
      if (now - lastAt > 60) { buffer = ""; startedAt = now; }
      buffer += event.key;
      lastAt = now;
      if (buffer.length >= 2) event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <main className="grid min-h-0 flex-1 place-items-center overflow-auto bg-[#eef4f1] p-6" dir="rtl">
      <div className="raspberry-login-card grid w-full max-w-[1040px] overflow-hidden rounded-3xl border border-[#cdded7] bg-white shadow-xl lg:grid-cols-[1fr_1.1fr]">
        <section className="raspberry-login-intro relative flex flex-col overflow-hidden bg-[#0f382f] p-6 text-white">
          <img src={warehouseScene} alt="" className="pointer-events-none absolute top-0 -right-[7.60%] w-[94%] max-w-none -translate-y-[5.51%] object-contain" />
          <div className="relative mt-auto flex flex-col items-center pt-5 text-center">
            <div dir="ltr" className="flex items-center gap-3">
              <span className="block h-12 w-12 shrink-0 drop-shadow-lg"><TsMark className="h-full w-full" /></span>
              <span className="text-left">
                <b className="block text-[24px] font-extrabold leading-6 text-white">TStock</b>
                <span className="mt-1 block text-[9px] font-bold tracking-[.22em] text-[#c6a45c]">ULTRAFLE WAREHOUSE</span>
              </span>
            </div>
            <h1 className="mt-4 text-[26px] font-extrabold">ورود اپراتور</h1>
          </div>
        </section>
        <section className="p-8">
          {error && <p role="alert" className="mb-4 rounded-xl bg-[#fbe6e6] p-3 text-[12px] text-[#a43838]">{error}</p>}
          {view === "SCAN" && (
            <div>
              <div className="grid min-h-[260px] place-items-center rounded-2xl border-2 border-dashed border-[#29a574] bg-[#f4faf7] p-8 text-center">
                <div>
                  <div className="text-[54px] leading-none text-[#176b50]">⌗</div>
                  <p className="mt-4 text-[16px] font-extrabold text-[#18302a]">کارت یا QR اپراتور را اسکن کنید</p>
                  <p className="mt-2 text-[12px] leading-6 text-[#718079]">به‌محض اسکن، ورود به‌صورت خودکار انجام می‌شود؛ نیازی به وارد کردن چیزی نیست.</p>
                </div>
              </div>
              <button type="button" onClick={() => { setError(""); setView("ACCOUNTS"); }} className="mt-4 h-12 w-full rounded-xl bg-[#176b50] text-[14px] font-bold text-white hover:bg-[#125941]">حساب کاربری</button>
            </div>
          )}
          {view === "ACCOUNTS" && (
            <div className="space-y-3">
              <h2 className="text-[16px] font-extrabold text-[#18302a]">حساب‌های کاربری</h2>
              <p className="text-[12px] leading-6 text-[#718079]">برای ورود، روی حساب کاربری خود بزنید.</p>
              {accounts.map((account) => (
                <button key={account.id} type="button" onClick={() => loginWithAccount(account)} className="flex w-full items-center justify-between rounded-xl border border-[#cbd9d3] px-4 py-3 text-right hover:border-[#176b50] hover:bg-[#f4faf7]">
                  <span>
                    <b className="block text-[14px] text-[#18302a]">{account.name}</b>
                    <span className="text-[11px] text-[#718079]">{account.role}</span>
                  </span>
                  <span className="font-mono text-[11px] text-[#718079]" dir="ltr">{account.username}</span>
                </button>
              ))}
              <button type="button" onClick={() => { setError(""); setView("SCAN"); }} className="w-full text-center text-[12px] font-bold text-[#718079]">بازگشت به اسکن</button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

// Temporary test restriction (enabled 2026-12-10 at the user's request): only
// the Receiving station is enabled; set to null to re-enable all stations.
const TEST_ONLY_STATIONS: TerminalStationId[] | null = ["receiving"];

function StationSelector({ onSelect, onRecent }: { onSelect: (station: TerminalStationId) => void; onRecent: () => void }) {
  return (
    <main className="raspberry-station-selector min-h-0 flex-1 overflow-hidden bg-[#f2f6f4] p-3" dir="rtl">
      <section className="h-full min-h-0">
        <div className="terminal-station-grid mx-auto grid w-full gap-3">
          <button type="button" aria-label="تحویل‌های اخیر" onClick={onRecent} className="terminal-station-card group flex flex-col items-center justify-center rounded-2xl border border-[#d5e2dc] bg-white p-3 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-[#176b50] hover:shadow-lg">
            <span className="mb-3 grid h-12 w-12 place-items-center rounded-xl bg-[#e4f3ed] text-[24px] text-[#176b50]">↟</span>
            <b className="text-[15px] leading-6 text-[#17342d] group-hover:text-[#176b50]">تحویل‌های اخیر</b>
          </button>
          {TERMINAL_STATIONS.map((station) => (
            <button key={station.id} type="button" aria-label={station.label} disabled={TEST_ONLY_STATIONS !== null && !TEST_ONLY_STATIONS.includes(station.id)} onClick={() => onSelect(station.id)} className="terminal-station-card group flex flex-col items-center justify-center rounded-2xl border border-[#d5e2dc] bg-white p-3 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-[#176b50] hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:-translate-y-0 disabled:hover:border-[#d5e2dc] disabled:hover:shadow-sm">
              <span className="mb-3 grid h-12 w-12 place-items-center rounded-xl bg-[#e4f3ed]"><img src={STATION_ICONS[station.id]} alt="" className="h-9 w-9 object-contain" /></span>
              <b className="text-[15px] leading-6 text-[#17342d] group-hover:text-[#176b50]">{station.label}</b>
            </button>
          ))}
        </div>
        <p className="mt-2 text-center text-[9px] text-[#8aa79b]">Icons by <a href="https://icons8.com" target="_blank" rel="noreferrer" className="underline">Icons8</a></p>
      </section>
    </main>
  );
}

function RecentDeliveriesPanel() {
  const [rows] = useState<any[]>(() => {
    const seed = [
      { code: "D-IRAN-0017", batchCode: "BA-IRAN-0017", supplier: "تأمین‌کننده البرز", containers: 6, weightKg: 74.3, status: "COMPLETED" },
      { code: "D-IRAN-0016", batchCode: "BA-IRAN-0016", supplier: "تأمین‌کننده خراسان", containers: 4, weightKg: 41.8, status: "COMPLETED" },
      { code: "D-IRAN-0015", batchCode: "BA-IRAN-0015", supplier: "تأمین‌کننده گیلان", containers: 9, weightKg: 96.1, status: "COMPLETED" },
      { code: "D-IRAN-0014", batchCode: "—", supplier: "تأمین‌کننده البرز", containers: 3, weightKg: 28.4, status: "CANCELLED" },
    ];
    try { return JSON.parse(localStorage.getItem("storemesh.prototype.recent-receipts") || "null") || seed; } catch { return seed; }
  });
  return (
    <main className="min-h-0 flex-1 overflow-hidden bg-[#f2f6f4] p-3" dir="rtl">
      <section className="mx-auto w-full max-w-[760px] overflow-hidden rounded-2xl border border-[#d8e4df] bg-white shadow-sm">
        <div className="flex items-center gap-2 px-5 py-3">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-[#e1f2eb] text-[#176b50]">↟</span>
          <h3 className="font-bold text-[#18302a] text-[16px]">تحویل‌های اخیر</h3>
        </div>
        <div className="grid grid-cols-[1fr_1fr_1.2fr_.6fr_.7fr_.8fr] gap-3 bg-[#fbfdfc] px-5 py-2 text-[10px] font-bold text-[#718079]"><span>کد</span><span>بچ تجمیعی</span><span>تأمین‌کننده</span><span>سبدها</span><span>وزن</span><span>وضعیت</span></div>
        {rows.length === 0 && <p className="px-5 py-6 text-center text-[12px] text-[#718079]">هنوز تحویلی ثبت نشده است.</p>}
        {rows.map((row: any) => (
          <div key={row.code} className="grid grid-cols-[1fr_1fr_1.2fr_.6fr_.7fr_.8fr] gap-3 border-t border-[#e8efeb] px-5 py-2 items-center text-[12px]">
            <b className="font-mono">{row.code}</b>
            <b className="font-mono text-[#365c4f]">{row.batchCode}</b>
            <span>{row.supplier}</span>
            <b>{row.containers}</b>
            <b>{Number(row.weightKg).toFixed(1)} kg</b>
            <span className={`justify-self-start rounded-full px-3 py-1 text-[10px] font-bold ${row.status === "COMPLETED" ? "bg-[#dff3e9] text-[#16825b]" : "bg-[#fbe6e6] text-[#b84242]"}`}>{row.status}</span>
          </div>
        ))}
      </section>
    </main>
  );
}

export default function TerminalApp({ onExit }: { onExit: () => void }) {
  const [identity, setIdentity] = useState<PrototypeTerminalIdentity | null>(null);
  const [station, setStation] = useState<TerminalStationId | null>(null);
  const [recentOpen, setRecentOpen] = useState(false);
  useEffect(() => {
    const root = document.querySelector(".raspberry-terminal");
    const handlePointerDown = (event: Event) => cycleTerminalSelect(event);
    root?.addEventListener("pointerdown", handlePointerDown, true);
    root?.addEventListener("click", handlePointerDown, true);
    return () => { root?.removeEventListener("pointerdown", handlePointerDown, true); root?.removeEventListener("click", handlePointerDown, true); };
  }, []);
  const selected = TERMINAL_STATIONS.find((item) => item.id === station);
  return (
    <div className="raspberry-terminal flex h-screen min-h-0 w-full flex-col overflow-hidden bg-[#f2f6f4]">
      <RaspberryTerminalStyles />
      <header className={`raspberry-terminal-header flex min-h-16 shrink-0 items-center justify-between gap-4 bg-[#0f382f] px-6 ${identity && (station || recentOpen) ? "raspberry-workspace-header" : ""}`} dir="rtl">
        <div className="flex items-center gap-4">
          <div className="terminal-header-logo h-10 w-10"><TsMark className="h-full w-full" /></div>
          {identity && (station || recentOpen) ? (
            <>
              <div className="terminal-header-brand">
                <b className="block text-[15px] text-white">TStock</b>
                <span className="text-[10px] text-[#a9c9bd]">RPI-TERM-IRAN-01</span>
              </div>
              <span className="terminal-header-divider" aria-hidden="true" />
              <div className="terminal-workspace-title">
                <small>{recentOpen ? "بخش جداگانه" : `ایستگاه ${String(TERMINAL_STATIONS.findIndex(item => item.id === station) + 1).padStart(2, "0")} از ۱۳`}</small>
                <b>{recentOpen ? "تحویل‌های اخیر" : selected?.label}</b>
              </div>
            </>
          ) : (
            <div>
              <b className="block text-[16px] text-white">ترمینال ایستگاهی TStock</b>
              <span className="text-[12px] text-[#a9c9bd]">{!identity ? "RPI-TERM-IRAN-01 · در انتظار ورود" : `${identity.name} · ${identity.role}`}</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          {identity && (station || recentOpen) && <span className="terminal-operator-chip" title={`${identity.name} · ${identity.role}`}>{identity.name}</span>}
          <span className="raspberry-device-badges hidden rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-[11px] text-[#9fc4b6] lg:block">● اسکنر　● باسکول　● چاپگر</span>
          {identity && (station || recentOpen) && (
            <button type="button" onClick={() => { setStation(null); setRecentOpen(false); }} className="rounded-lg border border-[#78a99a] px-4 py-2 text-[12px] font-bold text-white hover:bg-white/10">
              انتخاب ایستگاه دیگر
            </button>
          )}
          <button type="button" onClick={() => { if (identity) { setStation(null); setRecentOpen(false); setIdentity(null); } else onExit(); }} className="rounded-lg bg-[#c6a45c] px-4 py-2 text-[12px] font-bold text-[#17342d]">
            {identity ? "خروج اپراتور" : "بازگشت به Hub"}
          </button>
        </div>
      </header>
      {!identity ? (
        <TerminalLogin onLogin={setIdentity} />
      ) : station ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden" data-terminal-station={station}>
          <TerminalScaleBar station={station} />
          <TerminalAutoFit station={station} />
        </div>
      ) : recentOpen ? (
        <RecentDeliveriesPanel />
      ) : (
        <StationSelector onSelect={setStation} onRecent={() => setRecentOpen(true)} />
      )}
    </div>
  );
}
