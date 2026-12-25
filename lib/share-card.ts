import { money, verdictOf, type CaseRow } from "./types";

export type ShareFormat = "story" | "threads"; // 9:16 | 4:5

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > max && line) { lines.push(line); line = w; }
    else line = t;
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

/** Icon-first, minimal-word share card. Ends with 👍 APPROVE / 👎 REJECT + #SPENDCOURT. */
export function drawShareCard(c: CaseRow, format: ShareFormat): HTMLCanvasElement {
  const W = 1080, H = format === "story" ? 1920 : 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const pad = 90, cx = W / 2;
  const total = c.approve_count + c.reject_count;
  const pct = total ? Math.round((c.approve_count / total) * 100) : 50;
  const verdict = verdictOf(c);

  ctx.fillStyle = "#111827"; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";

  let y = format === "story" ? 300 : 200;
  ctx.font = "120px system-ui, sans-serif";
  ctx.fillText("⚖️", cx, y); y += 110;
  ctx.fillStyle = "#f9fafb";
  ctx.font = "800 64px system-ui, sans-serif";
  ctx.fillText("SPEND COURT", cx, y); y += 130;

  if (c.is_demo) {
    ctx.font = "700 40px system-ui, sans-serif"; ctx.fillStyle = "#fbbf24";
    ctx.fillText("• DEMO •", cx, y); y += 90;
  }

  ctx.fillStyle = "#f9fafb";
  ctx.font = "800 92px system-ui, sans-serif";
  for (const line of wrap(ctx, c.item, W - pad * 2)) { ctx.fillText(line, cx, y); y += 105; }
  y += 10;

  // price pill
  const price = money(c.price, c.currency);
  ctx.font = "800 72px system-ui, sans-serif";
  const pw = ctx.measureText(price).width + 90;
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath(); ctx.roundRect(cx - pw / 2, y - 78, pw, 110, 55); ctx.fill();
  ctx.fillStyle = "#111827"; ctx.fillText(price, cx, y); y += 150;

  ctx.fillStyle = "#d1d5db";
  ctx.font = "500 52px system-ui, sans-serif";
  for (const line of wrap(ctx, `“${c.plea}”`, W - pad * 2)) { ctx.fillText(line, cx, y); y += 66; }
  y += 60;

  // tally bar
  const bw = W - pad * 2, bh = 54;
  ctx.fillStyle = "#374151";
  ctx.beginPath(); ctx.roundRect(pad, y, bw, bh, 27); ctx.fill();
  ctx.fillStyle = "#22c55e";
  if (pct > 0) { ctx.beginPath(); ctx.roundRect(pad, y, (bw * pct) / 100, bh, 27); ctx.fill(); }
  y += bh + 80;
  ctx.font = "800 58px system-ui, sans-serif";
  ctx.fillStyle = "#22c55e"; ctx.textAlign = "left";
  ctx.fillText(`👍 ${pct}%`, pad, y);
  ctx.fillStyle = "#f87171"; ctx.textAlign = "right";
  ctx.fillText(`${100 - pct}% 👎`, W - pad, y);
  ctx.textAlign = "center"; y += 130;

  if (verdict !== "open") {
    ctx.save();
    ctx.translate(cx, y + 40); ctx.rotate(-0.06);
    ctx.font = "900 96px system-ui, sans-serif";
    ctx.strokeStyle = ctx.fillStyle = verdict === "approved" ? "#22c55e" : "#ef4444";
    ctx.lineWidth = 8;
    const label = verdict === "approved" ? "✅ APPROVED" : "🚫 REJECTED";
    const tw = ctx.measureText(label).width + 80;
    ctx.strokeRect(-tw / 2, -95, tw, 140);
    ctx.fillText(label, 0, 15);
    ctx.restore();
    y += 220;
  }

  // footer: 👍 APPROVE / 👎 REJECT + hashtag. Nothing else.
  const footY = H - 170;
  ctx.font = "800 62px system-ui, sans-serif";
  ctx.fillStyle = "#22c55e"; ctx.fillText("👍 APPROVE", cx - 260, footY);
  ctx.fillStyle = "#f87171"; ctx.fillText("👎 REJECT", cx + 260, footY);
  ctx.fillStyle = "#9ca3af";
  ctx.font = "700 48px system-ui, sans-serif";
  ctx.fillText("#SPENDCOURT", cx, footY + 85);
  return canvas;
}

export async function shareCase(c: CaseRow, format: ShareFormat): Promise<void> {
  const canvas = drawShareCard(c, format);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
  if (!blob) return;
  const file = new File([blob], `spend-court-${format}.png`, { type: "image/png" });
  const text = `⚖️ ${c.item} — ${money(c.price, c.currency)} 👍 or 👎? #SPENDCOURT`;
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], text }).catch(() => undefined);
  } else {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = file.name;
    a.click();
    URL.revokeObjectURL(a.href);
    await navigator.clipboard?.writeText(text).catch(() => undefined);
  }
}
