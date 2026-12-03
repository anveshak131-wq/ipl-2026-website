import type { Player } from '@/types';
import { isPlayerOverseas } from '@/lib/admin/ipl2027Teams';

export interface ExportPlayingXIOptions {
  teamName: string;
  teamShortName: string;
  primaryColor?: string;
  secondaryColor?: string;
  modeLabel: string;
  playing11: Array<{ pos: string; label: string; player?: Player }>;
  impactPlayer: Player | null;
  overseasCount: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/**
 * Generates and downloads a branded Playing XI summary PNG card using HTML5 Canvas.
 */
export function downloadPlayingXISummaryImage(opts: ExportPlayingXIOptions): void {
  if (typeof document === 'undefined') return;

  const width = 1200;
  const height = 780;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const primary = opts.primaryColor || '#e11d48';
  const secondary = opts.secondaryColor || '#1e293b';

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#070b16');
  bg.addColorStop(0.55, '#0f172a');
  bg.addColorStop(1, '#090d1a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Top accent bar
  const accentGrad = ctx.createLinearGradient(0, 0, width, 0);
  accentGrad.addColorStop(0, primary);
  accentGrad.addColorStop(1, secondary);
  ctx.fillStyle = accentGrad;
  ctx.fillRect(0, 0, width, 8);

  // Subtle glow orb
  const glow = ctx.createRadialGradient(180, 120, 20, 180, 120, 360);
  glow.addColorStop(0, `${primary}35`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Header Badge
  drawRoundedRect(ctx, 48, 36, 92, 40, 12);
  ctx.fillStyle = primary;
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 18px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(opts.teamShortName.toUpperCase(), 94, 56);

  // Mode Badge
  drawRoundedRect(ctx, 154, 38, 250, 36, 18);
  ctx.fillStyle = 'rgba(242, 211, 154, 0.14)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(242, 211, 154, 0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#f2d39a';
  ctx.font = '700 13px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(opts.modeLabel.toUpperCase(), 172, 56);

  // Title
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${opts.teamName} · Playing XI`, 48, 112);

  // Overseas compliance badge on top right
  drawRoundedRect(ctx, width - 250, 44, 202, 36, 12);
  ctx.fillStyle = opts.overseasCount <= 4 ? 'rgba(16, 185, 129, 0.16)' : 'rgba(239, 68, 68, 0.2)';
  ctx.fill();
  ctx.fillStyle = opts.overseasCount <= 4 ? '#6ee7b7' : '#fca5a5';
  ctx.font = '700 14px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${opts.overseasCount} / 4 Overseas · ${11 - opts.overseasCount} Domestic`, width - 149, 62);

  // 11 Player rows in 2 columns (6 left, 5 right + Impact Player in bottom right)
  const colWidth = 540;
  const rowHeight = 76;
  const startY = 152;
  const gapY = 14;

  opts.playing11.slice(0, 11).forEach((slot, idx) => {
    const col = idx < 6 ? 0 : 1;
    const row = idx < 6 ? idx : idx - 6;
    const x = 48 + col * (colWidth + 24);
    const y = startY + row * (rowHeight + gapY);

    drawRoundedRect(ctx, x, y, colWidth, rowHeight, 16);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Position pill
    drawRoundedRect(ctx, x + 14, y + 20, 38, 36, 10);
    ctx.fillStyle = `${primary}35`;
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 15px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`#${slot.pos}`, x + 33, y + 38);

    // Name & Role
    const playerName = slot.player ? `${slot.player.name}${slot.player.isCaptain ? ' (C)' : ''}` : 'Slot Open';
    const playerRole = slot.player?.role || slot.label;
    const overseas = slot.player ? isPlayerOverseas(slot.player.nationality) : false;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 18px system-ui, -apple-system, sans-serif';
    ctx.fillText(playerName, x + 66, y + 30);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.font = '600 13px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${slot.label} · ${playerRole}`, x + 66, y + 54);

    if (overseas) {
      drawRoundedRect(ctx, x + colWidth - 62, y + 24, 46, 26, 8);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.fill();
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '800 11px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('OS', x + colWidth - 39, y + 37);
    }
  });

  // Impact Player card in slot #12 position (bottom right)
  const impX = 48 + colWidth + 24;
  const impY = startY + 5 * (rowHeight + gapY);
  drawRoundedRect(ctx, impX, impY, colWidth, rowHeight, 16);
  ctx.fillStyle = 'rgba(245, 158, 11, 0.12)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#fbbf24';
  ctx.font = '800 12px system-ui, -apple-system, sans-serif';
  ctx.fillText('IMPACT PLAYER (12TH MAN)', impX + 18, impY + 24);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    opts.impactPlayer ? `${opts.impactPlayer.name} · ${opts.impactPlayer.role}` : 'To Be Announced',
    impX + 18,
    impY + 50,
  );

  // Footer
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.font = '600 13px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Generated on SportsUP99 · IPL 2027 Tactical Formation', 48, height - 32);

  ctx.textAlign = 'right';
  ctx.fillText(`/teams/${opts.teamShortName.toLowerCase()}?tab=tactics`, width - 48, height - 32);

  const link = document.createElement('a');
  link.download = `${opts.teamShortName.toLowerCase()}-playing-xi.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
