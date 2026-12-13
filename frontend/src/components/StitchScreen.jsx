import { createElement, Fragment, lazy, Suspense } from "react";
import welcome from "../../../design/stitch_sip_water_tracker_design/welcome_floating_horizon/code.html?stitch";

function deferred(load) {
  return lazy(async () => {
    try {
      const { default: design } = await load();
      return {
        default: (props) => <ScreenMarkup design={design} {...props} />,
      };
    } catch {
      return {
        default: () => (
          <p role="alert">Couldn’t load the screen. Refresh to try again.</p>
        ),
      };
    }
  });
}

const screens = {
  home: deferred(
    () =>
      import("../../../design/stitch_sip_water_tracker_design/home_reminders_prompt/code.html?stitch"),
  ),
  goal: deferred(
    () =>
      import("../../../design/stitch_sip_water_tracker_design/home_goal_reached/code.html?stitch"),
  ),
  calendar: deferred(
    () =>
      import("../../../design/stitch_sip_water_tracker_design/calendar/code.html?stitch"),
  ),
  settings: deferred(
    () =>
      import("../../../design/stitch_sip_water_tracker_design/settings/code.html?stitch"),
  ),
  custom: deferred(
    () =>
      import("../../../design/stitch_sip_water_tracker_design/add_custom_amount/code.html?stitch"),
  ),
};
const tags = new Set([
  "article",
  "button",
  "circle",
  "clipPath",
  "defs",
  "div",
  "footer",
  "g",
  "h1",
  "h2",
  "header",
  "li",
  "linearGradient",
  "main",
  "nav",
  "ol",
  "p",
  "path",
  "rect",
  "section",
  "span",
  "stop",
  "svg",
  "ul",
]);
const attributes = new Set([
  "class",
  "id",
  "role",
  "tabindex",
  "type",
  "clip-path",
  "cx",
  "cy",
  "d",
  "fill",
  "fill-opacity",
  "gradientUnits",
  "height",
  "offset",
  "preserveAspectRatio",
  "r",
  "rx",
  "stop-color",
  "stop-opacity",
  "stroke",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-opacity",
  "stroke-width",
  "viewBox",
  "width",
  "x",
  "x1",
  "x2",
  "xmlns",
  "y",
  "y1",
  "y2",
]);
const reactAttribute = {
  class: "className",
  tabindex: "tabIndex",
  "clip-path": "clipPath",
  "fill-opacity": "fillOpacity",
  "stop-color": "stopColor",
  "stop-opacity": "stopOpacity",
  "stroke-linecap": "strokeLinecap",
  "stroke-linejoin": "strokeLinejoin",
  "stroke-opacity": "strokeOpacity",
  "stroke-width": "strokeWidth",
};

const templates = new WeakMap();

function getTemplate(design) {
  const cached = templates.get(design);
  if (cached) return cached;
  const template = document.createElement("template");
  template.innerHTML = design.markup;
  templates.set(design, template.content);
  return template.content;
}

function renderNode(node, key, adapt) {
  if (node.nodeType === 3) return node.textContent;
  if (!tags.has(node.localName)) return null;

  const override = adapt(node);
  if (override === null) return null;
  if (override?.element)
    return <Fragment key={key}>{override.element}</Fragment>;

  const props = {};
  for (const { name, value } of node.attributes) {
    if (
      attributes.has(name) ||
      name.startsWith("aria-") ||
      name.startsWith("data-")
    ) {
      props[reactAttribute[name] ?? name] = value;
    }
  }
  if (
    node.getAttribute("style") ===
    "transform-box: fill-box; transform-origin: center;"
  ) {
    props.style = { transformBox: "fill-box", transformOrigin: "center" };
  }
  const children =
    override?.children ??
    Array.from(node.childNodes, (child, index) =>
      renderNode(child, index, adapt),
    );
  const element = createElement(
    node.localName,
    { ...props, ...override?.props, key },
    children,
  );
  return override?.after ? (
    <Fragment key={key}>
      {element}
      {override.after}
    </Fragment>
  ) : (
    element
  );
}

function ScreenMarkup({ design, adapt, notice }) {
  const template = getTemplate(design);
  return (
    <div className={design.className}>
      {design.css && <style>{design.css}</style>}
      {notice && <p className="sip-preview">{notice}</p>}
      {Array.from(template.childNodes, (child, index) =>
        renderNode(child, index, adapt),
      )}
    </div>
  );
}

export default function StitchScreen({ screen, ...props }) {
  if (screen === "welcome") return <ScreenMarkup design={welcome} {...props} />;
  const Screen = screens[screen];
  return (
    <Suspense
      fallback={
        <p className="sip-preview" role="status">
          Loading screen…
        </p>
      }
    >
      <Screen {...props} />
    </Suspense>
  );
}
