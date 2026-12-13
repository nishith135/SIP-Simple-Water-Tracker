// Design tokens from the supplied Stitch exports.
module.exports = {
  content: [
    "../design/stitch_sip_water_tracker_design/*/code.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        "mist-blue": "#EAF6FB",
        aqua: "#4FD1E8",
        "deep-ocean": "#1E6FD9",
        "warm-coral": "#FF8A6B",
        "on-warm-coral": "#0B2545",
        "deep-navy": "#0B2545",
        "slate-text": "#5B7083",
        primary: "#1E6FD9",
        "on-primary": "#FFFFFF",
        "primary-container": "#D7E2FF",
        "on-primary-container": "#001A40",
        secondary: "#006876",
        "on-secondary": "#FFFFFF",
        "secondary-container": "#D4F7FF",
        "on-secondary-container": "#001F25",
        "coral-container": "#FFEDE9",
        "on-coral-container": "#3C0800",
        surface: "#FFFFFF",
        "surface-mist": "#EAF6FB",
        "surface-glass": "#F4FAFD",
        "on-surface": "#0B2545",
        "on-surface-muted": "#5B7083",
        outline: "#D7E2FF",
        "outline-glass": "#FFFFFF",
        error: "#BA1A1A",
        "on-error": "#FFFFFF",
      },
      borderRadius: {
        sm: "8px",
        DEFAULT: "16px",
        md: "20px",
        lg: "24px",
        xl: "28px",
        card: "28px",
        full: "9999px",
      },
      spacing: {
        xs: "4px",
        sm: "8px",
        md: "16px",
        lg: "24px",
        xl: "32px",
        "2xl": "48px",
        "page-margin": "24px",
        "button-height": "56px",
      },
      fontFamily: {
        display: ['"Outfit"', "sans-serif"],
        headline: ['"Rubik"', "sans-serif"],
        title: ['"Outfit"', "sans-serif"],
        body: ['"Outfit"', "sans-serif"],
        label: ['"Outfit"', "sans-serif"],
        mono: ['"Reddit Mono"', "monospace"],
      },
      fontSize: {
        "display-lg": [
          "64px",
          { lineHeight: "68px", letterSpacing: "-1.5px", fontWeight: "700" },
        ],
        "display-lg-mobile": [
          "32px",
          { lineHeight: "38px", letterSpacing: "-0.5px", fontWeight: "700" },
        ],
        "display-md": [
          "48px",
          { lineHeight: "52px", letterSpacing: "-1px", fontWeight: "700" },
        ],
        "display-md-mobile": [
          "28px",
          { lineHeight: "34px", letterSpacing: "-0.5px", fontWeight: "700" },
        ],
        "headline-lg": [
          "28px",
          { lineHeight: "34px", letterSpacing: "-0.25px", fontWeight: "600" },
        ],
        "headline-md": [
          "22px",
          { lineHeight: "28px", letterSpacing: "0px", fontWeight: "600" },
        ],
        "title-md": [
          "18px",
          { lineHeight: "24px", letterSpacing: "0px", fontWeight: "600" },
        ],
        "body-lg": [
          "16px",
          { lineHeight: "24px", letterSpacing: "0px", fontWeight: "400" },
        ],
        "body-md": [
          "14px",
          { lineHeight: "20px", letterSpacing: "0px", fontWeight: "400" },
        ],
        "label-lg": [
          "16px",
          { lineHeight: "20px", letterSpacing: "0.1px", fontWeight: "600" },
        ],
        "label-md": [
          "14px",
          { lineHeight: "18px", letterSpacing: "0.1px", fontWeight: "500" },
        ],
        "label-sm": [
          "12px",
          { lineHeight: "16px", letterSpacing: "0.2px", fontWeight: "500" },
        ],
        "mono-sm": [
          "13px",
          { lineHeight: "18px", letterSpacing: "0px", fontWeight: "500" },
        ],
      },
      transitionDuration: {
        "tap-feedback": "120ms",
        "liquid-fill": "500ms",
        "surface-enter": "280ms",
      },
      transitionDelay: {
        "tap-feedback": "0ms",
        "liquid-fill": "0ms",
        "surface-enter": "0ms",
      },
      transitionTimingFunction: {
        "tap-feedback": "cubic-bezier(0.2, 0, 0, 1)",
        "liquid-fill": "cubic-bezier(0.22, 1, 0.36, 1)",
        "surface-enter": "cubic-bezier(0.2, 0, 0, 1)",
      },
    },
  },
};
