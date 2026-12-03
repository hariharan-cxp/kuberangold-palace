import { lookup } from "node:dns/promises";
import { request } from "node:https";
import { isIP } from "node:net";
import sharp from "sharp";

/**
 * Turning a staff photo into what the storefront serves: JPG, PNG or WebP in, checked by its content (not its name), at
 * least a minimum size, resized and saved as WebP. sharp writes no metadata unless asked, so camera and location details
 * are dropped. Pasted links are downloaded once and kept as Palace's own copy.
 */
export const maxBytes = 10 * 1024 * 1024;

/** What each kind of photo needs: the smallest acceptable size, and the largest it is stored at. */
export const photoKinds = {
  product: { minShort: 800, minWide: 0, box: 1600, description: "at least 800 × 800 pixels" },
  banner: { minShort: 400, minWide: 1200, box: 2400, description: "at least 1200 pixels wide" },
  category: { minShort: 400, minWide: 0, box: 800, description: "at least 400 × 400 pixels" },
} as const;
export type PhotoKind = keyof typeof photoKinds;

export class PhotoError extends Error {}

export async function processPhoto(input: Buffer, kind: PhotoKind): Promise<Buffer> {
  const rule = photoKinds[kind];
  let meta: Awaited<ReturnType<ReturnType<typeof sharp>["metadata"]>>;
  try {
    meta = await sharp(input).metadata();
  } catch {
    throw new PhotoError("This file isn't a photo Palace can read. Use a JPG, PNG or WebP.");
  }
  if (!["jpeg", "png", "webp"].includes(meta.format ?? "")) throw new PhotoError("Use a JPG, PNG or WebP photo.");
  if ((meta.pages ?? 1) > 1) throw new PhotoError("Animated images can't be used. Use a still photo.");
  // Phone photos are often stored sideways with a rotation flag; the size check uses the turned image.
  const turned = (meta.orientation ?? 1) >= 5;
  const width = (turned ? meta.height : meta.width) ?? 0, height = (turned ? meta.width : meta.height) ?? 0;
  if (Math.min(width, height) < rule.minShort || width < rule.minWide) {
    throw new PhotoError(`This photo is ${width} × ${height} pixels. Use one ${rule.description} so it stays sharp.`);
  }
  return sharp(input).rotate()
    .resize({ width: rule.box, height: rule.box, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 }).toBuffer();
}

/** Addresses a pasted link must never reach: this machine, private networks, link-local and other reserved ranges. */
function isPublicAddress(address: string) {
  if (isIP(address) === 4) {
    const [a, b] = address.split(".").map(Number);
    return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254)
      || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19)));
  }
  const v6 = address.toLowerCase();
  const mapped = v6.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isPublicAddress(mapped[1]);
  return !(v6 === "::" || v6 === "::1" || /^f[cd]/.test(v6) || /^fe[89ab]/.test(v6) || v6.startsWith("ff") || v6.startsWith("64:ff9b") || v6.startsWith("2001:db8"));
}

/**
 * Downloads a pasted https link: public sites only (every address the name resolves to is checked, and the connection is made
 * to that checked address), up to 3 redirects each checked the same way, 10 seconds and 10 MB at most.
 */
export async function downloadPhoto(link: string, redirects = 3): Promise<Buffer> {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    throw new PhotoError("Paste a full link starting with https://");
  }
  if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443")) {
    throw new PhotoError("Paste a full link starting with https://");
  }
  const host = url.hostname.replace(/^\[|\]$/g, "");
  let addresses: { address: string; family: number }[];
  try {
    addresses = isIP(host) ? [{ address: host, family: isIP(host) }] : await lookup(host, { all: true });
  } catch {
    throw new PhotoError("That website couldn't be found. Check the link.");
  }
  if (!addresses.length || !addresses.every((a) => isPublicAddress(a.address))) {
    throw new PhotoError("Photos can only be copied from public websites.");
  }
  const chosen = addresses[0];
  return new Promise<Buffer>((resolve, reject) => {
    const req = request(url, {
      headers: { "User-Agent": "PalaceStaffPhotoImport/1.0", Accept: "image/jpeg,image/png,image/webp" },
      timeout: 10_000,
      // Connect to the address that was checked, never to a fresh lookup.
      lookup: (_name, options, callback) => (options as { all?: boolean }).all
        ? (callback as (e: null, a: { address: string; family: number }[]) => void)(null, [chosen])
        : (callback as (e: null, a: string, f: number) => void)(null, chosen.address, chosen.family),
    }, (res) => {
      const status = res.statusCode ?? 0;
      if (status >= 300 && status < 400 && res.headers.location) {
        res.resume();
        if (redirects === 0) return reject(new PhotoError("That link redirects too many times."));
        return downloadPhoto(new URL(res.headers.location, url).toString(), redirects - 1).then(resolve, reject);
      }
      if (status !== 200) {
        res.resume();
        return reject(new PhotoError(`That website answered ${status}. Check the link opens the photo itself.`));
      }
      if (!String(res.headers["content-type"] ?? "").startsWith("image/")) {
        res.resume();
        return reject(new PhotoError("That link opens a web page, not a photo. Right-click the photo and copy the image address."));
      }
      const chunks: Buffer[] = [];
      let size = 0;
      res.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > maxBytes) {
          req.destroy();
          reject(new PhotoError("That photo is larger than 10 MB."));
        } else chunks.push(chunk);
      });
      res.on("end", () => resolve(Buffer.concat(chunks)));
      res.on("error", () => reject(new PhotoError("The photo couldn't be downloaded. Try again.")));
    });
    req.on("timeout", () => req.destroy(new PhotoError("That website took too long to answer.")));
    req.on("error", (error) => reject(error instanceof PhotoError ? error : new PhotoError("The photo couldn't be downloaded. Try again.")));
    req.end();
  });
}
