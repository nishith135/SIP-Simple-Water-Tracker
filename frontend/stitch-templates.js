import { readFile } from "node:fs/promises";
import { fileURLToPath, URL } from "node:url";
import { normalizePath } from "vite";

const sourceDirectory = normalizePath(
  fileURLToPath(
    new URL("../design/stitch_sip_water_tracker_design/", import.meta.url),
  ),
);

export function stitchTemplates() {
  return {
    name: "sip-stitch-templates",
    enforce: "pre",
    async load(id) {
      const [file, query = ""] = id.split("?");
      if (
        !file.startsWith(sourceDirectory) ||
        !file.endsWith("/code.html") ||
        !query.split("&").includes("stitch")
      )
        return;

      this.addWatchFile(file);
      const html = await readFile(file, "utf8");
      const body = html.match(/<body class="([^"]*)">([\s\S]*?)<\/body>/i);
      if (!body) this.error("Missing Stitch screen body in " + file);
      const markup = body[2]
        .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, "")
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/(<[^>]+?)\s+onclick=(?:"[^"]*"|'[^']*')/gi, "$1");
      const css = (
        html.match(/<style>([\s\S]*?)<\/style>/i)?.[1] ?? ""
      ).replace(/^\s*\.material-symbols-outlined\s*\{[^}]*\}/m, "");
      return (
        "export default " +
        JSON.stringify({
          className: body[1],
          markup,
          css: /@import|url\s*\(|<\//i.test(css) ? "" : css,
        })
      );
    },
  };
}
