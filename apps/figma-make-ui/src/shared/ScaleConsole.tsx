import React from "react";

export type ScaleConsoleVariant = "receiving" | "washing" | "slicing" | "sorting";

const fmt3 = (v: number) => (Number.isFinite(v) ? v.toFixed(3) : "0.000");
const fmt2 = (v: number) => (Number.isFinite(v) ? v.toFixed(2) : "0.00");

export function UnifiedScaleConsole({
  variant = "washing",
  mode = "ENTRY",
  code,
  net = 0,
  tare = 0,
  gross,
  previousNet = 0,
  netOnly = false,
  onRead,
  onSimulate,
  onTareChange,
  testWeights = [0.1, 0.25, 0.5],
}: {
  variant?: ScaleConsoleVariant;
  mode?: "ENTRY" | "EXIT" | "entry" | "exit";
  code?: string;
  net?: number;
  tare?: number;
  gross?: number;
  previousNet?: number;
  netOnly?: boolean;
  onRead?: () => void;
  onSimulate?: (weight: number) => void;
  onTareChange?: (tare: number) => void;
  testWeights?: number[];
}) {
  const isEntry = String(mode).toUpperCase() === "ENTRY";
  const computedGross = gross !== undefined ? gross : Math.round((net + tare) * 1000) / 1000;
  const controlBtn: React.CSSProperties = {
    border: "1px solid #1b5a46",
    background: "#041d16",
    color: "white",
    borderRadius: 8,
    padding: "6px 12px",
    fontSize: 10,
    cursor: "pointer",
  };

  const titleByVariant: Record<ScaleConsoleVariant, string> = {
    receiving: "باسکول دریافت · آنلاین",
    washing: `کنسول باسکول ${isEntry ? "ورود" : "خروج"} شست‌وشو`,
    slicing: "باسکول آنلاین مانده اسلایس",
    sorting: `کنسول توزین ${isEntry ? "ورود" : "خروج"} سورتینگ`,
  };

  return (
    <section
      data-scale-console
      data-variant={variant}
      aria-label={titleByVariant[variant]}
      style={{
        width: "100%",
        maxWidth: variant === "slicing" ? 560 : variant === "washing" ? 760 : 1240,
        margin: "10px auto",
        background: "#06291f",
        border: "1px solid #1b5a46",
        borderRadius: 14,
        padding: 12,
        color: "white",
        boxShadow: "0 8px 20px #173f351b",
      }}
    >
      <div className="terminal-scale-strip hidden" dir="rtl">
        <div className="terminal-scale-cell">
          <small>{titleByVariant[variant]}</small>
          <b style={{ color: code ? "#62e5ad" : "#91b9aa" }}>{code || "در انتظار اسکن"}</b>
          <small>RS485 · پایدار ±0.002 kg</small>
        </div>
        <div className="terminal-scale-cell">
          <small>{isEntry && variant !== "receiving" ? "وزن قبلی" : "وزن ظرف / ناخالص"}</small>
          <b style={{ fontFamily: "monospace" }}>
            {isEntry && variant !== "receiving"
              ? `${fmt3(previousNet)} kg`
              : `${fmt2(tare)} / ${fmt2(computedGross)} kg`}
          </b>
          <small>{isEntry ? `اختلاف ${fmt3(net - previousNet)} kg` : "COM 4"}</small>
        </div>
        <div className="terminal-scale-cell">
          <small>{isEntry ? "وزن خالص جدید" : "وزن خالص آنلاین"}</small>
          <b className="terminal-scale-weight">
            {fmt3(net)} <i style={{ fontSize: 10, color: "#62e5ad", fontStyle: "normal" }}>kg</i>
          </b>
          <small>10 Hz · SENS HIGH</small>
        </div>
        {onRead ? (
          <button type="button" onClick={onRead} className="terminal-scale-action">
            ↻ ثبت وزن جدید
          </button>
        ) : (
          <div className="terminal-scale-cell">
            <small>وضعیت</small>
            <b style={{ color: "#62e5ad" }}>● خوانش آنلاین</b>
            <small>COM 4</small>
          </div>
        )}
      </div>

      <div className="terminal-scale-full" dir="rtl">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "6px 14px",
            padding: "5px 10px",
            borderRadius: 8,
            background: "#041d16",
            fontSize: 10,
          }}
        >
          <b style={{ color: "#c9f7e4" }}>● باسکول رومیزی ۱</b>
          <span style={{ fontFamily: "monospace", color: "#62e5ad" }}>RS485 · 10 Hz</span>
          <span style={{ color: "#91b9aa" }}>قرائت پایدار ± 0.002 kg</span>
          <span style={{ color: "#62e5ad" }}>✓ ثبات حسگر تأیید شد</span>
          {code && <b style={{ fontFamily: "monospace", color: "#62e5ad" }}>{code}</b>}
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: netOnly ? "1fr" : "repeat(auto-fit, minmax(170px, 1fr))",
            gap: 8,
            margin: "8px 0",
          }}
        >
          <div style={{ border: "1px solid #1b5a46", borderRadius: 10, padding: "9px 12px", background: "#041d16", textAlign: "center" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#c9f7e4" }}>
              <b>{variant === "slicing" ? "وزن خالص مانده" : isEntry ? "وزن خالص جدید" : "وزن خالص خروجی"}</b>
              <span style={{ fontFamily: "monospace", color: "#62e5ad" }}>SENS: HIGH</span>
            </div>
            <div style={{ display: "flex", justifyContent: "center", alignItems: "baseline", gap: 7, margin: "7px 0" }} dir="ltr">
              <strong style={{ fontFamily: "monospace", fontSize: 30, letterSpacing: 2 }}>{fmt3(net)}</strong>
              <span style={{ fontSize: 10, color: "#62e5ad" }}>kg</span>
            </div>
            <small style={{ color: "#91b9aa" }}>
              {netOnly ? "وزن خالص محصول؛ بدون محاسبه ناخالص" : `وزن ظرف (Tare): ${fmt3(tare)} kg`}
            </small>
          </div>

          {!netOnly && (
            <div style={{ border: "1px solid #1b5a46", borderRadius: 10, padding: "9px 12px", background: "#041d16", textAlign: "center" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#c9f7e4" }}>
                <b>{isEntry && variant !== "receiving" ? "وزن خالص قبلی" : "وزن ناخالص (Gross)"}</b>
                <span style={{ fontFamily: "monospace", color: "#62e5ad" }}>
                  {isEntry && variant !== "receiving" ? "DELTA" : "GROSS"}
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "center", alignItems: "baseline", gap: 7, margin: "7px 0" }} dir="ltr">
                <strong style={{ fontFamily: "monospace", fontSize: 27, letterSpacing: 2 }}>
                  {fmt3(isEntry && variant !== "receiving" ? previousNet : computedGross)}
                </strong>
                <span style={{ fontSize: 10, color: "#62e5ad" }}>kg</span>
              </div>
              <small style={{ color: "#91b9aa" }}>
                {isEntry && variant !== "receiving" ? `اختلاف ${fmt3(net - previousNet)} kg` : "STATUS: READY"}
              </small>
            </div>
          )}

          {onTareChange && (
            <label style={{ border: "1px solid #1b5a46", borderRadius: 10, padding: "9px 12px", background: "#0a3326", fontSize: 10, color: "#bdebd8" }}>
              <span style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <b>وزن ظرف (Tare)</b>
                <span style={{ fontFamily: "monospace", color: "#62e5ad" }}>TARE kg</span>
              </span>
              <input
                type="number"
                step="0.01"
                value={tare}
                onChange={(e) => onTareChange(Number(e.target.value))}
                style={{ width: "100%", borderRadius: 8, border: "1px solid #2a765c", background: "#041711", color: "white", padding: "6px 10px", textAlign: "center", fontFamily: "monospace" }}
              />
            </label>
          )}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexWrap: "wrap",
            gap: 7,
            padding: "6px 8px",
            borderRadius: 8,
            background: "#0a3326",
            fontSize: 10,
          }}
        >
          {onRead ? (
            <button type="button" onClick={onRead} style={controlBtn}>
              ↻ ثبت وزن جدید
            </button>
          ) : (
            <b style={{ color: "#62e5ad" }}>● وزن آنلاین پس از اسکن سبد</b>
          )}
          <button type="button" style={controlBtn}>
            صفر (Zero)
          </button>
          <button type="button" style={controlBtn}>
            تار (Tare)
          </button>
          <span style={{ color: "#91b9aa" }}>
            پورت: <b style={{ fontFamily: "monospace", color: "#62e5ad" }}>COM 4</b>
          </span>
        </div>

        {onSimulate && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: 6, marginTop: 7, fontSize: 10 }}>
            <span style={{ color: "#91b9aa" }}>وزن آزمایشی:</span>
            {testWeights.map((w) => (
              <button key={w} type="button" onClick={() => onSimulate(w)} style={{ ...controlBtn, color: "#62e5ad" }}>
                {fmt3(w)} kg
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function ProductionScaleBanner({
  title,
  mode = "EXIT",
  code,
  net,
  previousNet = 0,
  tare = 0,
  netOnly = false,
  onSimulate,
  testWeights,
}: {
  title: string;
  mode?: "ENTRY" | "EXIT";
  code?: string;
  net: number;
  previousNet?: number;
  tare?: number;
  netOnly?: boolean;
  onSimulate?: (weight: number) => void;
  testWeights?: number[];
}) {
  return (
    <div style={{ margin: "12px 0", padding: 10, border: "1px solid #cfe0d9", borderRadius: 12, background: "#edf7f2" }}>
      <b style={{ fontSize: 12 }}>{title}</b>
      <UnifiedScaleConsole
        variant="washing"
        mode={mode}
        code={code}
        net={net}
        previousNet={previousNet}
        tare={tare}
        netOnly={netOnly}
        onSimulate={onSimulate}
        testWeights={testWeights}
      />
    </div>
  );
}
