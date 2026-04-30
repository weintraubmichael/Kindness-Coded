"use client";
import React, { useState, useCallback, useEffect } from "react";

// ── WCAG contrast helpers ─────────────────────────────────────────────────────

function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.replace(/^#/, "");
  if (!/^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(clean)) return null;
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function linearize(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function relativeLuminance(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map(linearize);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hex1: string, hex2: string): number | null {
  const rgb1 = hexToRgb(hex1);
  const rgb2 = hexToRgb(hex2);
  if (!rgb1 || !rgb2) return null;
  const l1 = relativeLuminance(rgb1);
  const l2 = relativeLuminance(rgb2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

// ── Component ─────────────────────────────────────────────────────────────────

type Level = "AAA" | "AA" | "Fail";

function getLevel(ratio: number, isLarge: boolean): Level {
  if (isLarge) {
    if (ratio >= 4.5) return "AAA";
    if (ratio >= 3) return "AA";
    return "Fail";
  }
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  return "Fail";
}

function Badge({ level }: { level: Level }) {
  const styles: Record<Level, string> = {
    AAA: "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40",
    AA: "bg-blue-500/20 text-blue-400 border border-blue-500/40",
    Fail: "bg-red-500/20 text-red-400 border border-red-500/40",
  };
  return (
    <span className={`px-2 py-0.5 rounded-md text-xs font-semibold ${styles[level]}`}>
      {level}
    </span>
  );
}

function ColorInput({
  label,
  hex,
  onHexChange,
}: {
  label: string;
  hex: string;
  onHexChange: (v: string) => void;
}) {
  const [draft, setDraft] = useState(hex);

  useEffect(() => {
    setDraft(hex);
  }, [hex]);

  function commitDraft(value: string) {
    const withHash = value.startsWith("#") ? value : `#${value}`;
    if (hexToRgb(withHash)) {
      onHexChange(withHash.toLowerCase());
    } else {
      setDraft(hex);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <label className="text-xs font-medium text-neutral-400 uppercase tracking-widest">
        {label}
      </label>

      {/* Swatch + native color picker */}
      <div className="flex items-center gap-3">
        <label className="relative cursor-pointer">
          <span
            className="block w-12 h-12 rounded-xl border-2 border-neutral-700 shadow-inner"
            style={{ backgroundColor: hex }}
          />
          <input
            type="color"
            value={hex}
            onChange={(e) => onHexChange(e.target.value.toLowerCase())}
            className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
            aria-label={`Pick ${label}`}
          />
        </label>

        {/* Hex text input */}
        <div className="flex items-center gap-1 bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2 flex-1">
          <span className="text-neutral-500 select-none">#</span>
          <input
            type="text"
            maxLength={7}
            value={draft.replace(/^#/, "")}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={(e) => commitDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitDraft((e.target as HTMLInputElement).value);
            }}
            className="bg-transparent flex-1 outline-none font-mono text-sm uppercase tracking-widest w-full"
            aria-label={`${label} hex code`}
          />
        </div>
      </div>
    </div>
  );
}

export default function ColorChecker() {
  const [fgHex, setFgHex] = useState("#ffffff");
  const [bgHex, setBgHex] = useState("#1e3a5f");

  const ratio = contrastRatio(fgHex, bgHex);

  const normalLevel = ratio !== null ? getLevel(ratio, false) : null;
  const largeLevel = ratio !== null ? getLevel(ratio, true) : null;
  const boldLevel = ratio !== null ? getLevel(ratio, true) : null; // bold ≥14px = large text

  const swap = useCallback(() => {
    setFgHex(bgHex);
    setBgHex(fgHex);
  }, [fgHex, bgHex]);

  const ratioDisplay = ratio !== null ? ratio.toFixed(2) : "—";

  return (
    <main className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-4 gap-6">
      {/* Header */}
      <div className="w-full max-w-2xl">
        <a
          href="/"
          className="text-xs text-neutral-500 hover:text-neutral-300 transition-colors mb-4 inline-block"
        >
          ← Back
        </a>
        <h1 className="text-2xl font-semibold">Color Accessibility Checker</h1>
        <p className="text-sm text-neutral-400 mt-1">
          Check foreground / background contrast against WCAG 2.1 standards.
        </p>
      </div>

      {/* Main card */}
      <div className="w-full max-w-2xl rounded-2xl border border-neutral-800 bg-neutral-950 p-6 space-y-6">
        {/* Color pickers */}
        <div className="grid grid-cols-2 gap-6 items-end">
          <ColorInput label="Text color" hex={fgHex} onHexChange={setFgHex} />
          <ColorInput label="Background" hex={bgHex} onHexChange={setBgHex} />
        </div>

        {/* Swap button */}
        <div className="flex justify-center">
          <button
            onClick={swap}
            aria-label="Swap colors"
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-sm transition-colors"
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M7 16V4m0 0L3 8m4-4 4 4" />
              <path d="M17 8v12m0 0 4-4m-4 4-4-4" />
            </svg>
            Swap
          </button>
        </div>

        {/* Live preview */}
        <div
          className="rounded-xl p-6 space-y-3 border border-neutral-800"
          style={{ backgroundColor: bgHex }}
        >
          <p className="text-xs font-medium uppercase tracking-widest" style={{ color: fgHex, opacity: 0.6 }}>
            Preview
          </p>
          <p className="text-base leading-relaxed" style={{ color: fgHex }}>
            The quick brown fox jumps over the lazy dog.
          </p>
          <p className="text-2xl font-bold" style={{ color: fgHex }}>
            Large text sample (24px)
          </p>
          <p className="text-sm font-semibold" style={{ color: fgHex }}>
            Bold small text (14px bold)
          </p>
        </div>

        {/* Contrast ratio */}
        <div className="rounded-xl bg-neutral-900 border border-neutral-800 p-5 flex flex-col items-center gap-1">
          <span className="text-xs text-neutral-400 uppercase tracking-widest">
            Contrast Ratio
          </span>
          <span className="text-5xl font-bold tabular-nums tracking-tight">
            {ratioDisplay}
            <span className="text-2xl text-neutral-500">:1</span>
          </span>
        </div>

        {/* WCAG results */}
        <div className="rounded-xl bg-neutral-900 border border-neutral-800 overflow-hidden">
          <div className="px-5 py-3 border-b border-neutral-800">
            <span className="text-xs font-medium text-neutral-400 uppercase tracking-widest">
              WCAG 2.1 Compliance
            </span>
          </div>

          <div className="divide-y divide-neutral-800">
            <ResultRow
              label="Normal text"
              description="Below 18pt / 14pt bold"
              aa={normalLevel === "AA" || normalLevel === "AAA"}
              aaa={normalLevel === "AAA"}
            />
            <ResultRow
              label="Large text"
              description="18pt+ or 14pt+ bold"
              aa={largeLevel === "AA" || largeLevel === "AAA"}
              aaa={largeLevel === "AAA"}
            />
            <ResultRow
              label="UI components & graphics"
              description="Icons, borders, charts"
              aa={ratio !== null && ratio >= 3}
              aaa={ratio !== null && ratio >= 4.5}
            />
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-4 text-xs text-neutral-400">
          <div className="flex items-center gap-1.5">
            <Badge level="AAA" />
            <span>AAA — enhanced (7:1 / 4.5:1)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Badge level="AA" />
            <span>AA — minimum (4.5:1 / 3:1)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Badge level="Fail" />
            <span>Fail — does not meet standard</span>
          </div>
        </div>
      </div>
    </main>
  );
}

function ResultRow({
  label,
  description,
  aa,
  aaa,
}: {
  label: string;
  description: string;
  aa: boolean;
  aaa: boolean;
}) {
  return (
    <div className="flex items-center justify-between px-5 py-4">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-neutral-500 mt-0.5">{description}</p>
      </div>
      <div className="flex items-center gap-2">
        <Badge level={aa ? (aaa ? "AAA" : "AA") : "Fail"} />
        <div className="flex flex-col items-end gap-1">
          <span className="text-xs text-neutral-400">
            AA:{" "}
            <span className={aa ? "text-emerald-400" : "text-red-400"}>
              {aa ? "Pass" : "Fail"}
            </span>
          </span>
          <span className="text-xs text-neutral-400">
            AAA:{" "}
            <span className={aaa ? "text-emerald-400" : "text-red-400"}>
              {aaa ? "Pass" : "Fail"}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
