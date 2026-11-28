import { useEffect, useRef, useState } from "react";
import { Download, Image } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FONTS, THEMES } from "@/lib/themes";

const CARD_SIZE = 1080;

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawStar(ctx, centerX, centerY, radius) {
  ctx.beginPath();
  for (let point = 0; point < 10; point += 1) {
    const angle = -Math.PI / 2 + (point * Math.PI) / 5;
    const pointRadius = point % 2 === 0 ? radius : radius * 0.46;
    const x = centerX + Math.cos(angle) * pointRadius;
    const y = centerY + Math.sin(angle) * pointRadius;
    if (point === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function wrapText(ctx, text, maxWidth, maxLines) {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  const tokens = [];
  words.forEach((word) => {
    if (ctx.measureText(word).width <= maxWidth) {
      tokens.push(word);
      return;
    }
    let part = "";
    for (const character of word) {
      if (part && ctx.measureText(`${part}${character}`).width > maxWidth) {
        tokens.push(part);
        part = character;
      } else {
        part += character;
      }
    }
    if (part) tokens.push(part);
  });

  const lines = [];
  let line = "";
  let truncated = false;
  for (const word of tokens) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      if (lines.length >= maxLines) {
        truncated = true;
        break;
      }
      line = word;
    }
  }
  if (!truncated && line) {
    if (lines.length < maxLines) lines.push(line);
    else truncated = true;
  }
  if (truncated && lines.length) {
    let lastLine = lines[lines.length - 1];
    while (lastLine && ctx.measureText(`${lastLine}...`).width > maxWidth) {
      lastLine = lastLine.slice(0, -1).trimEnd();
    }
    lines[lines.length - 1] = `${lastLine}...`;
  }
  return lines;
}

function drawCard(canvas, testimonial, settings, mode) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  canvas.width = CARD_SIZE;
  canvas.height = CARD_SIZE;

  const theme = THEMES[settings.theme] || THEMES.clean;
  const palette = theme[mode];
  const accent = settings.accent || theme.accent;
  const font = FONTS[settings.font] || FONTS.sans;
  const brandLabel = settings.heading?.trim() || "A customer story";

  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, CARD_SIZE, CARD_SIZE);
  ctx.shadowColor = "rgba(15, 23, 42, 0.12)";
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  roundedRect(ctx, 48, 48, 984, 984, 36);
  ctx.fillStyle = palette.card;
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  roundedRect(ctx, 96, 96, 888, 10, 5);
  ctx.fillStyle = accent;
  ctx.fill();

  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = accent;
  ctx.font = `600 28px ${font}`;
  ctx.fillText(brandLabel, 140, 150, 800);

  for (let index = 0; index < 5; index += 1) {
    ctx.fillStyle = index < testimonial.rating ? "#F59E0B" : palette.border;
    drawStar(ctx, 157 + index * 52, 254, 19);
  }

  ctx.fillStyle = accent;
  ctx.font = `600 88px ${font}`;
  ctx.fillText("“", 128, 300, 100);
  ctx.fillStyle = palette.text;
  ctx.font = `500 48px ${font}`;
  const lines = wrapText(ctx, testimonial.content, 800, 6);
  lines.forEach((line, index) => ctx.fillText(line, 140, 390 + index * 64));

  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(140, 800);
  ctx.lineTo(940, 800);
  ctx.stroke();

  const initials = testimonial.client_name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] || "")
    .join("")
    .toUpperCase();
  ctx.beginPath();
  ctx.arc(176, 870, 38, 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.14;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = accent;
  ctx.font = `600 25px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(initials, 176, 870, 64);

  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = palette.text;
  ctx.font = `600 32px ${font}`;
  ctx.fillText(testimonial.client_name, 238, 838, 690);
  if (testimonial.client_role) {
    ctx.fillStyle = palette.muted;
    ctx.font = `400 24px ${font}`;
    ctx.fillText(testimonial.client_role, 238, 883, 690);
  }
  ctx.fillStyle = palette.muted;
  ctx.font = `400 20px ${font}`;
  ctx.fillText("Shared with permission", 140, 960);
  return true;
}

export const TestimonialImageCard = ({ testimonial, settings, mode }) => {
  const [open, setOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [rendered, setRendered] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!open || !canvasRef.current) return undefined;
    let active = true;
    setRendered(false);
    setPreviewError("");
    const render = () => {
      if (active && canvasRef.current) {
        try {
          const didRender = drawCard(canvasRef.current, testimonial, settings, mode);
          setRendered(didRender);
          setPreviewError(didRender ? "" : "Image preview is unavailable in this browser.");
        } catch {
          setRendered(false);
          setPreviewError("Could not render the image preview. Please try again.");
        }
      }
    };
    render();
    if (document.fonts?.ready) document.fonts.ready.then(render);
    return () => { active = false; };
  }, [mode, open, settings, testimonial]);

  const download = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !rendered) return;
    setDownloading(true);
    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) {
        toast.error("Could not create the image. Please try again.");
        return;
      }
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const safeName = testimonial.client_name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      anchor.href = url;
      anchor.download = `praisify-review-${safeName || "testimonial"}.png`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("Image downloaded");
    } catch {
      toast.error("Could not create the image. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="text-slate-400 hover:bg-indigo-50 hover:text-indigo-700"
          aria-label={`Create shareable image for ${testimonial.client_name}'s review`}
          data-testid={`create-image-${testimonial.id}`}
        >
          <Image className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto" data-testid="testimonial-image-dialog">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Share this testimonial</DialogTitle>
          <DialogDescription>Preview a square 1080 × 1080 image styled with your widget theme and accent colour.</DialogDescription>
        </DialogHeader>
        <canvas
          ref={canvasRef}
          width={CARD_SIZE}
          height={CARD_SIZE}
          className="mx-auto block w-full max-w-[420px] rounded-xl shadow-sm"
          role="img"
          aria-label={`Image card for ${testimonial.client_name}, rated ${testimonial.rating} out of 5 stars: ${testimonial.content}`}
          data-testid="testimonial-image-preview"
        />
        {previewError && <p role="status" className="text-center text-sm text-red-600">{previewError}</p>}
        <p className="text-center text-xs text-slate-500">Long reviews are shortened to fit. The card includes only the review, rating, name, and optional role—not extra-question answers.</p>
        <Button type="button" onClick={download} disabled={downloading || !rendered} className="w-full rounded-xl" data-testid="download-testimonial-image">
          <Download className="h-4 w-4" /> {downloading ? "Preparing PNG..." : rendered ? "Download PNG" : "Preparing preview..."}
        </Button>
      </DialogContent>
    </Dialog>
  );
};
