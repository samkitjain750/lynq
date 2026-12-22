/**
 * Build crisp favicons from the brand mark (32/48/192px PNG + multi-size ICO).
 * Google Search requires favicons at least 48×48.
 */
import { existsSync, mkdirSync, writeFileSync, unlinkSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { execSync } from "child_process";
import { tmpdir } from "os";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const dist = join(root, "dist");
const publicDir = join(root, "public");
const srcWebp = join(publicDir, "brand/logos/lynq-it-favicon.webp");

if (!existsSync(srcWebp)) {
  console.error("generate-favicons: missing", srcWebp);
  process.exit(1);
}

mkdirSync(join(publicDir, "brand/icons"), { recursive: true });
mkdirSync(join(dist, "brand/icons"), { recursive: true });

const pyPath = join(tmpdir(), `lynq-favicons-${process.pid}.py`);
writeFileSync(
  pyPath,
  `from PIL import Image
import os

root = ${JSON.stringify(root)}
dist = ${JSON.stringify(dist)}
public_dir = ${JSON.stringify(publicDir)}
src = os.path.join(public_dir, "brand/logos/lynq-it-favicon.webp")
icons = os.path.join(public_dir, "brand/icons")
dist_icons = os.path.join(dist, "brand/icons")
os.makedirs(icons, exist_ok=True)
os.makedirs(dist_icons, exist_ok=True)

img = Image.open(src).convert("RGBA")
bbox = img.getbbox()
if bbox:
    img = img.crop(bbox)
pad = max(4, int(min(img.size) * 0.06))
canvas = Image.new("RGBA", (img.size[0] + pad * 2, img.size[1] + pad * 2), (0, 0, 0, 0))
canvas.paste(img, (pad, pad))
img = canvas

def save_png(path, size):
    out = img.resize((size, size), Image.Resampling.LANCZOS)
    out.save(path, "PNG", optimize=True)

for size, name in [(32, "favicon.png"), (48, "favicon-48.png"), (192, "favicon-192.png"), (180, "app-icon.png")]:
    save_png(os.path.join(icons, name), size)
    save_png(os.path.join(dist_icons, name), size)

save_png(os.path.join(dist, "favicon.png"), 48)

ico_base = img.resize((48, 48), Image.Resampling.LANCZOS)
ico_path = os.path.join(dist, "favicon.ico")
ico_public = os.path.join(public_dir, "favicon.ico")
ico_base.save(ico_path, format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])
ico_base.save(ico_public, format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])

print("generate-favicons: wrote 32/48/192 PNG + multi-size ICO")
`,
);

try {
  execSync(`python3 "${pyPath}"`, { stdio: "inherit" });
} finally {
  try {
    unlinkSync(pyPath);
  } catch {
    /* ignore */
  }
}
