'use strict';

var React34 = require('react');
var lucideReact = require('lucide-react');
var clsx = require('clsx');
var tailwindMerge = require('tailwind-merge');
var fs = require('fs');
var path = require('path');

function _interopDefault (e) { return e && e.__esModule ? e : { default: e }; }

var React34__default = /*#__PURE__*/_interopDefault(React34);
var fs__default = /*#__PURE__*/_interopDefault(fs);
var path__default = /*#__PURE__*/_interopDefault(path);

// tokens/tokens.json
var tokens_default = {
  $schema: "https://design-tokens.github.io/community-group/format/",
  registrySchema: "https://system.atomground.com/schemas/studio-registry.schema.json",
  name: "AtomDesignToken System",
  version: "0.14.2",
  updatedAt: "2026-12-04T09:00:28.141Z",
  palette: {
    color: {
      blue: {
        "50": {
          $value: "#eff6ff",
          $type: "color",
          $description: "\uB9E4\uC6B0 \uC5F0\uD55C \uBE14\uB8E8 \uD2F4\uD2B8 \uBC30\uACBD",
          name: "Blue 50",
          family: "blue",
          variable: "--atom-palette-blue-50"
        },
        "100": {
          $value: "#dbeafe",
          $type: "color",
          $description: "\uC5F0\uD55C \uBE14\uB8E8 \uC11C\uD53C\uC2A4 \uBC0F \uD0DC\uADF8 \uBC30\uACBD",
          name: "Blue 100",
          family: "blue",
          variable: "--atom-palette-blue-100"
        },
        "200": {
          $value: "#bfdbfe",
          $type: "color",
          $description: "\uC18C\uD504\uD2B8 \uBE14\uB8E8 \uBCF4\uB354 \uBC0F \uD638\uBC84 \uBC30\uACBD",
          name: "Blue 200",
          family: "blue",
          variable: "--atom-palette-blue-200"
        },
        "300": {
          $value: "#93c5fd",
          $type: "color",
          $description: "\uD65C\uC131 \uD14C\uB450\uB9AC \uBC0F \uD3EC\uCEE4\uC2A4 \uB9C1",
          name: "Blue 300",
          family: "blue",
          variable: "--atom-palette-blue-300"
        },
        "400": {
          $value: "#60a5fa",
          $type: "color",
          $description: "\uBC1D\uC740 \uBE14\uB8E8 \uC778\uB514\uCF00\uC774\uD130",
          name: "Blue 400",
          family: "blue",
          variable: "--atom-palette-blue-400"
        },
        "500": {
          $value: "#3182f6",
          $type: "color",
          $description: "\uD575\uC2EC \uBE0C\uB79C\uB4DC \uD504\uB77C\uC774\uBA38\uB9AC \uC561\uC158 \uCEEC\uB7EC",
          name: "Blue 500 (Brand Primary)",
          family: "blue",
          variable: "--atom-palette-blue-500"
        },
        "600": {
          $value: "#1b64da",
          $type: "color",
          $description: "\uBC84\uD2BC \uD638\uBC84 \uBC0F \uAC15\uC870 \uB525 \uCEEC\uB7EC",
          name: "Blue 600 (Primary Hover)",
          family: "blue",
          variable: "--atom-palette-blue-600"
        },
        "700": {
          $value: "#1d4ed8",
          $type: "color",
          $description: "\uC9C4\uD55C \uBE14\uB8E8 \uD074\uB9AD \uC561\uD2F0\uBE0C \uC0C1\uD0DC",
          name: "Blue 700",
          family: "blue",
          variable: "--atom-palette-blue-700"
        },
        "800": {
          $value: "#1e40af",
          $type: "color",
          $description: "\uB124\uC774\uBE44 \uD1A4 \uD14D\uC2A4\uD2B8 \uBC0F \uD5E4\uB354 \uBC30\uACBD",
          name: "Blue 800",
          family: "blue",
          variable: "--atom-palette-blue-800"
        },
        "900": {
          $value: "#1e3a8a",
          $type: "color",
          $description: "\uADF9\uC9C4\uD55C \uB2E4\uD06C \uB124\uC774\uBE44",
          name: "Blue 900",
          family: "blue",
          variable: "--atom-palette-blue-900"
        }
      },
      gray: {
        "50": {
          $value: "#f8fafc",
          $type: "color",
          $description: "\uBCF4\uC870 \uC11C\uD53C\uC2A4 \uBC0F \uBC30\uACBD",
          name: "Gray 50 (Surface Subtle)",
          family: "gray",
          variable: "--atom-palette-gray-50"
        },
        "100": {
          $value: "#f1f5f9",
          $type: "color",
          $description: "\uBE44\uD65C\uC131 \uCE74\uB4DC \uBC30\uACBD \uBC0F \uC605\uC740 \uAD6C\uBD84\uC120",
          name: "Gray 100 (Surface Muted)",
          family: "gray",
          variable: "--atom-palette-gray-100"
        },
        "200": {
          $value: "#e2e8f0",
          $type: "color",
          $description: "\uAE30\uBCF8 \uC605\uC740 \uACBD\uACC4\uC120",
          name: "Gray 200 (Border Subtle)",
          family: "gray",
          variable: "--atom-palette-gray-200"
        },
        "300": {
          $value: "#cbd5e1",
          $type: "color",
          $description: "\uAC15\uC870 \uACBD\uACC4\uC120 \uBC0F \uB514\uBC14\uC774\uB354",
          name: "Gray 300 (Border Strong)",
          family: "gray",
          variable: "--atom-palette-gray-300"
        },
        "400": {
          $value: "#94a3b8",
          $type: "color",
          $description: "\uD50C\uB808\uC774\uC2A4\uD640\uB354 \uBC0F \uBE44\uD65C\uC131 \uB77C\uBCA8",
          name: "Gray 400 (Placeholder)",
          family: "gray",
          variable: "--atom-palette-gray-400"
        },
        "500": {
          $value: "#64748b",
          $type: "color",
          $description: "\uBD80\uC5F0 \uC124\uBA85 \uBC0F \uCEA1\uC158 \uD14D\uC2A4\uD2B8",
          name: "Gray 500 (Text Muted)",
          family: "gray",
          variable: "--atom-palette-gray-500"
        },
        "600": {
          $value: "#475569",
          $type: "color",
          $description: "\uC11C\uBE0C \uB808\uC774\uBE14 \uD14D\uC2A4\uD2B8",
          name: "Gray 600",
          family: "gray",
          variable: "--atom-palette-gray-600"
        },
        "700": {
          $value: "#334155",
          $type: "color",
          $description: "\uBCF4\uC870 \uBCF8\uBB38 \uD14D\uC2A4\uD2B8",
          name: "Gray 700 (Text Secondary)",
          family: "gray",
          variable: "--atom-palette-gray-700"
        },
        "800": {
          $value: "#1e293b",
          $type: "color",
          $description: "\uAC15\uC870 \uD14D\uC2A4\uD2B8 \uBC0F \uB2E4\uD06C \uBAA8\uB4DC \uCE74\uB4DC",
          name: "Gray 800",
          family: "gray",
          variable: "--atom-palette-gray-800"
        },
        "900": {
          $value: "#0f172a",
          $type: "color",
          $description: "\uD5E4\uB4DC\uB77C\uC778 \uBC0F \uC8FC\uC694 \uBCF8\uBB38 \uD14D\uC2A4\uD2B8",
          name: "Gray 900 (Text Primary)",
          family: "gray",
          variable: "--atom-palette-gray-900"
        },
        "950": {
          $value: "#020617",
          $type: "color",
          $description: "\uCD5C\uACE0 \uB300\uBE44 \uB2E4\uD06C \uC11C\uD53C\uC2A4 \uBC0F \uB2E4\uD06C \uD14D\uC2A4\uD2B8",
          name: "Gray 950 (Ultra Dark)",
          family: "gray",
          variable: "--atom-palette-gray-950"
        }
      },
      emerald: {
        "50": {
          $value: "#ecfdf5",
          $type: "color",
          $description: "\uC131\uACF5 \uC18C\uD504\uD2B8 \uD2F4\uD2B8 \uBC30\uACBD",
          name: "Emerald 50",
          family: "emerald",
          variable: "--atom-palette-emerald-50"
        },
        "100": {
          $value: "#d1fae5",
          $type: "color",
          $description: "\uC644\uB8CC \uBC30\uC9C0 \uBC30\uACBD",
          name: "Emerald 100",
          family: "emerald",
          variable: "--atom-palette-emerald-100"
        },
        "200": {
          $value: "#a7f3d0",
          $type: "color",
          $description: "\uC131\uACF5 \uC18C\uD504\uD2B8 \uBCF4\uB354",
          name: "Emerald 200",
          family: "emerald",
          variable: "--atom-palette-emerald-200"
        },
        "300": {
          $value: "#6ee7b7",
          $type: "color",
          $description: "\uAE0D\uC815 \uC9C0\uD45C \uAC15\uC870 \uB77C\uC778",
          name: "Emerald 300",
          family: "emerald",
          variable: "--atom-palette-emerald-300"
        },
        "400": {
          $value: "#34d399",
          $type: "color",
          $description: "\uC131\uACF5 \uD65C\uC131 \uC778\uB514\uCF00\uC774\uD130",
          name: "Emerald 400",
          family: "emerald",
          variable: "--atom-palette-emerald-400"
        },
        "500": {
          $value: "#10b981",
          $type: "color",
          $description: "\uC131\uACF5 \uBC0F \uC644\uB8CC \uB300\uD45C \uC561\uC13C\uD2B8",
          name: "Emerald 500 (Success)",
          family: "emerald",
          variable: "--atom-palette-emerald-500"
        },
        "600": {
          $value: "#059669",
          $type: "color",
          $description: "\uC131\uACF5 \uBC84\uD2BC \uD638\uBC84 \uC0C9\uC0C1",
          name: "Emerald 600",
          family: "emerald",
          variable: "--atom-palette-emerald-600"
        },
        "700": {
          $value: "#047857",
          $type: "color",
          $description: "\uC131\uACF5 \uC0C1\uD0DC \uD14D\uC2A4\uD2B8",
          name: "Emerald 700",
          family: "emerald",
          variable: "--atom-palette-emerald-700"
        },
        "800": {
          $value: "#065f46",
          $type: "color",
          $description: "\uC9C4\uD55C \uC131\uACF5 \uD14D\uC2A4\uD2B8",
          name: "Emerald 800",
          family: "emerald",
          variable: "--atom-palette-emerald-800"
        },
        "900": {
          $value: "#064e3b",
          $type: "color",
          $description: "\uB525 \uC5D0\uBA54\uB784\uB4DC \uB2E4\uD06C",
          name: "Emerald 900",
          family: "emerald",
          variable: "--atom-palette-emerald-900"
        }
      },
      rose: {
        "50": {
          $value: "#fff1f2",
          $type: "color",
          $description: "\uC5D0\uB7EC/\uC0AD\uC81C \uC18C\uD504\uD2B8 \uBC30\uACBD",
          name: "Rose 50",
          family: "rose",
          variable: "--atom-palette-rose-50"
        },
        "100": {
          $value: "#ffe4e6",
          $type: "color",
          $description: "\uC2E4\uD328 \uBC30\uC9C0 \uBC30\uACBD",
          name: "Rose 100",
          family: "rose",
          variable: "--atom-palette-rose-100"
        },
        "200": {
          $value: "#fecdd3",
          $type: "color",
          $description: "\uC5D0\uB7EC \uC18C\uD504\uD2B8 \uD14C\uB450\uB9AC",
          name: "Rose 200",
          family: "rose",
          variable: "--atom-palette-rose-200"
        },
        "300": {
          $value: "#fda4af",
          $type: "color",
          $description: "\uACBD\uACE0 \uAC15\uC870 \uB77C\uC778",
          name: "Rose 300",
          family: "rose",
          variable: "--atom-palette-rose-300"
        },
        "400": {
          $value: "#fb7185",
          $type: "color",
          $description: "\uACBD\uACE0 \uD65C\uC131 \uC778\uB514\uCF00\uC774\uD130",
          name: "Rose 400",
          family: "rose",
          variable: "--atom-palette-rose-400"
        },
        "500": {
          $value: "#ef4444",
          $type: "color",
          $description: "\uACBD\uACE0, \uC0AD\uC81C, \uC5D0\uB7EC \uB300\uD45C \uC561\uC13C\uD2B8",
          name: "Rose 500 (Destructive)",
          family: "rose",
          variable: "--atom-palette-rose-500"
        },
        "600": {
          $value: "#e11d48",
          $type: "color",
          $description: "\uC0AD\uC81C \uBC84\uD2BC \uD638\uBC84 \uC0C9\uC0C1",
          name: "Rose 600",
          family: "rose",
          variable: "--atom-palette-rose-600"
        },
        "700": {
          $value: "#be123c",
          $type: "color",
          $description: "\uC5D0\uB7EC \uC0C1\uD0DC \uD14D\uC2A4\uD2B8",
          name: "Rose 700",
          family: "rose",
          variable: "--atom-palette-rose-700"
        },
        "800": {
          $value: "#9f1239",
          $type: "color",
          $description: "\uC9C4\uD55C \uC704\uD5D8 \uACBD\uACE0 \uD14D\uC2A4\uD2B8",
          name: "Rose 800",
          family: "rose",
          variable: "--atom-palette-rose-800"
        },
        "900": {
          $value: "#881337",
          $type: "color",
          $description: "\uB525 \uB85C\uC988 \uB2E4\uD06C",
          name: "Rose 900",
          family: "rose",
          variable: "--atom-palette-rose-900"
        }
      },
      amber: {
        "50": {
          $value: "#fffbeb",
          $type: "color",
          $description: "\uC8FC\uC758/\uC548\uB0B4 \uC18C\uD504\uD2B8 \uBC30\uACBD",
          name: "Amber 50",
          family: "amber",
          variable: "--atom-palette-amber-50"
        },
        "100": {
          $value: "#fef3c7",
          $type: "color",
          $description: "\uB300\uAE30 \uC911 \uBC30\uC9C0 \uBC30\uACBD",
          name: "Amber 100",
          family: "amber",
          variable: "--atom-palette-amber-100"
        },
        "200": {
          $value: "#fde68a",
          $type: "color",
          $description: "\uC8FC\uC758 \uD14C\uB450\uB9AC",
          name: "Amber 200",
          family: "amber",
          variable: "--atom-palette-amber-200"
        },
        "300": {
          $value: "#fcd34d",
          $type: "color",
          $description: "\uC8FC\uC758 \uAC15\uC870 \uB77C\uC778",
          name: "Amber 300",
          family: "amber",
          variable: "--atom-palette-amber-300"
        },
        "400": {
          $value: "#fbbf24",
          $type: "color",
          $description: "\uBCC4\uC810/\uD3C9\uC810 \uACE8\uB4DC \uD1A4",
          name: "Amber 400",
          family: "amber",
          variable: "--atom-palette-amber-400"
        },
        "500": {
          $value: "#f59e0b",
          $type: "color",
          $description: "\uC8FC\uC758 \uBC0F \uBCF4\uB958 \uC0C1\uD0DC \uC561\uC13C\uD2B8",
          name: "Amber 500 (Warning)",
          family: "amber",
          variable: "--atom-palette-amber-500"
        },
        "600": {
          $value: "#d97706",
          $type: "color",
          $description: "\uC8FC\uC758 \uBC84\uD2BC \uD638\uBC84 \uC0C9\uC0C1",
          name: "Amber 600",
          family: "amber",
          variable: "--atom-palette-amber-600"
        },
        "700": {
          $value: "#b45309",
          $type: "color",
          $description: "\uC8FC\uC758 \uC548\uB0B4 \uD14D\uC2A4\uD2B8",
          name: "Amber 700",
          family: "amber",
          variable: "--atom-palette-amber-700"
        },
        "800": {
          $value: "#92400e",
          $type: "color",
          $description: "\uC9C4\uD55C \uC8FC\uC758 \uD14D\uC2A4\uD2B8",
          name: "Amber 800",
          family: "amber",
          variable: "--atom-palette-amber-800"
        },
        "900": {
          $value: "#78350f",
          $type: "color",
          $description: "\uB525 \uC570\uBC84 \uB2E4\uD06C",
          name: "Amber 900",
          family: "amber",
          variable: "--atom-palette-amber-900"
        }
      },
      purple: {
        "50": {
          $value: "#faf5ff",
          $type: "color",
          $description: "AI \uD504\uB86C\uD504\uD2B8 \uC18C\uD504\uD2B8 \uBC30\uACBD",
          name: "Purple 50",
          family: "purple",
          variable: "--atom-palette-purple-50"
        },
        "100": {
          $value: "#f3e8ff",
          $type: "color",
          $description: "\uD504\uB9AC\uBBF8\uC5C4 \uBC30\uC9C0 \uBC30\uACBD",
          name: "Purple 100",
          family: "purple",
          variable: "--atom-palette-purple-100"
        },
        "200": {
          $value: "#e9d5ff",
          $type: "color",
          $description: "\uBCF4\uB77C\uC0C9 \uC18C\uD504\uD2B8 \uBCF4\uB354",
          name: "Purple 200",
          family: "purple",
          variable: "--atom-palette-purple-200"
        },
        "300": {
          $value: "#d8b4fe",
          $type: "color",
          $description: "\uBC14\uC774\uC62C\uB81B \uD3EC\uCEE4\uC2A4 \uB9C1",
          name: "Purple 300",
          family: "purple",
          variable: "--atom-palette-purple-300"
        },
        "400": {
          $value: "#c084fc",
          $type: "color",
          $description: "\uBC1D\uC740 AI \uC774\uD399\uD2B8 \uB77C\uC778",
          name: "Purple 400",
          family: "purple",
          variable: "--atom-palette-purple-400"
        },
        "500": {
          $value: "#8b5cf6",
          $type: "color",
          $description: "AI \uBC0F \uD504\uB9AC\uBBF8\uC5C4 \uB300\uD45C \uC561\uC13C\uD2B8",
          name: "Purple 500 (AI Accent)",
          family: "purple",
          variable: "--atom-palette-purple-500"
        },
        "600": {
          $value: "#9333ea",
          $type: "color",
          $description: "\uBC14\uC774\uC62C\uB81B \uBC84\uD2BC \uD638\uBC84",
          name: "Purple 600",
          family: "purple",
          variable: "--atom-palette-purple-600"
        },
        "700": {
          $value: "#7e22ce",
          $type: "color",
          $description: "\uBCF4\uB77C\uC0C9 \uD14D\uC2A4\uD2B8",
          name: "Purple 700",
          family: "purple",
          variable: "--atom-palette-purple-700"
        },
        "800": {
          $value: "#6b21a8",
          $type: "color",
          $description: "\uC9C4\uD55C \uBC14\uC774\uC62C\uB81B \uD14D\uC2A4\uD2B8",
          name: "Purple 800",
          family: "purple",
          variable: "--atom-palette-purple-800"
        },
        "900": {
          $value: "#581c87",
          $type: "color",
          $description: "\uB525 \uBC14\uC774\uC62C\uB81B \uB2E4\uD06C",
          name: "Purple 900",
          family: "purple",
          variable: "--atom-palette-purple-900"
        }
      },
      neutral: {
        white: {
          $value: "#ffffff",
          $type: "color",
          $description: "\uAE30\uBCF8 \uCE94\uBC84\uC2A4 \uBC0F \uD14D\uC2A4\uD2B8 \uBC18\uC804\uC0C9",
          name: "Pure White",
          family: "neutral",
          variable: "--atom-palette-white"
        },
        black: {
          $value: "#000000",
          $type: "color",
          $description: "\uC21C\uC218 \uBE14\uB799 \uBC0F \uC808\uB300 \uC554\uBD80",
          name: "Pure Black",
          family: "neutral",
          variable: "--atom-palette-black"
        }
      }
    },
    spacing: {
      "1": {
        $value: "4px",
        $type: "dimension",
        $description: "\uCD08\uBBF8\uC138 \uC5EC\uBC31 \uBC0F \uC544\uC774\uCF58 \uAC2D",
        name: "Space 1 (4px)",
        variable: "--atom-space-1",
        px: 4
      },
      "2": {
        $value: "8px",
        $type: "dimension",
        $description: "\uBC84\uD2BC \uB0B4\uBD80 \uD328\uB529 \uBC0F \uBBF8\uC138 \uAC04\uACA9",
        name: "Space 2 (8px)",
        variable: "--atom-space-2",
        px: 8
      },
      "3": {
        $value: "12px",
        $type: "dimension",
        $description: "\uC778\uD48B \uBC0F \uCE74\uB4DC \uB0B4\uBD80 \uAE30\uBCF8 \uAC2D",
        name: "Space 3 (12px)",
        variable: "--atom-space-3",
        px: 12
      },
      "4": {
        $value: "16px",
        $type: "dimension",
        $description: "\uD45C\uC900 \uCEF4\uD3EC\uB10C\uD2B8 \uB0B4\uBD80 \uD328\uB529",
        name: "Space 4 (16px)",
        variable: "--atom-space-4",
        px: 16
      },
      "5": {
        $value: "20px",
        $type: "dimension",
        $description: "\uC911\uAC04 \uD06C\uAE30 \uCE74\uB4DC \uD328\uB529",
        name: "Space 5 (20px)",
        variable: "--atom-space-5",
        px: 20
      },
      "6": {
        $value: "24px",
        $type: "dimension",
        $description: "\uB300\uD615 \uCE74\uB4DC \uBC0F \uC139\uC158 \uAC04\uACA9",
        name: "Space 6 (24px)",
        variable: "--atom-space-6",
        px: 24
      },
      "8": {
        $value: "32px",
        $type: "dimension",
        $description: "\uC139\uC158 \uB514\uBC14\uC774\uB354 \uBC0F \uBE14\uB85D \uAC04\uACA9",
        name: "Space 8 (32px)",
        variable: "--atom-space-8",
        px: 32
      },
      "10": {
        $value: "40px",
        $type: "dimension",
        $description: "\uB300\uD615 \uCEE8\uD14C\uC774\uB108 \uD328\uB529",
        name: "Space 10 (40px)",
        variable: "--atom-space-10",
        px: 40
      },
      "12": {
        $value: "48px",
        $type: "dimension",
        $description: "\uD398\uC774\uC9C0 \uC0C1\uD558 \uD5E4\uB354 \uC5EC\uBC31",
        name: "Space 12 (48px)",
        variable: "--atom-space-12",
        px: 48
      },
      "16": {
        $value: "64px",
        $type: "dimension",
        $description: "\uD788\uC5B4\uB85C \uC139\uC158 \uBC0F \uBDF0\uD3EC\uD2B8 \uC5EC\uBC31",
        name: "Space 16 (64px)",
        variable: "--atom-space-16",
        px: 64
      },
      "1-5": {
        $value: "6px",
        $type: "dimension",
        $description: "\uCF64\uD329\uD2B8 \uBC30\uC9C0 \uBC0F \uBC84\uD2BC \uC778\uB77C\uC778 \uAC2D",
        name: "Space 1.5 (6px)",
        variable: "--atom-space-1-5",
        px: 6
      },
      "2-5": {
        $value: "10px",
        $type: "dimension",
        $description: "\uC2AC\uB9BC \uCEF4\uD3EC\uB10C\uD2B8 \uC5EC\uBC31",
        name: "Space 2.5 (10px)",
        variable: "--atom-space-2-5",
        px: 10
      },
      "3-5": {
        $value: "14px",
        $type: "dimension",
        $description: "\uBAA8\uB2EC \uD5E4\uB354 \uBC0F \uC544\uC774\uD15C \uAC04\uACA9",
        name: "Space 3.5 (14px)",
        variable: "--atom-space-3-5",
        px: 14
      }
    },
    radius: {
      none: {
        $value: "0px",
        $type: "dimension",
        $description: "\uAC01\uC9C4 \uC9C1\uC0AC\uAC01",
        name: "Radius None (0px)",
        variable: "--atom-radius-none"
      },
      xs: {
        $value: "2px",
        $type: "dimension",
        $description: "\uBBF8\uC138 \uB77C\uC6B4\uB529",
        name: "Radius XS (2px)",
        variable: "--atom-radius-xs"
      },
      sm: {
        $value: "4px",
        $type: "dimension",
        $description: "\uCF64\uD329\uD2B8 \uD0DC\uADF8 \uBC0F \uBC30\uC9C0 \uACE1\uB960",
        name: "Radius Small (4px)",
        variable: "--atom-radius-sm"
      },
      md: {
        $value: "8px",
        $type: "dimension",
        $description: "\uD45C\uC900 \uBC84\uD2BC \uBC0F \uC778\uD48B \uACE1\uB960",
        name: "Radius Medium (8px)",
        variable: "--atom-radius-md"
      },
      lg: {
        $value: "12px",
        $type: "dimension",
        $description: "\uCE74\uB4DC \uBC0F \uB2E4\uC774\uC5BC\uB85C\uADF8 \uBAA8\uB2EC \uACE1\uB960",
        name: "Radius Large (12px)",
        variable: "--atom-radius-lg"
      },
      xl: {
        $value: "16px",
        $type: "dimension",
        $description: "\uBCFC\uB4DC \uB77C\uC6B4\uB529 \uD328\uB110",
        name: "Radius XL (16px)",
        variable: "--atom-radius-xl"
      },
      "2xl": {
        $value: "24px",
        $type: "dimension",
        $description: "\uBAA8\uBC14\uC77C \uBC14\uD140 \uC2DC\uD2B8 \uACE1\uB960",
        name: "Radius 2XL (24px)",
        variable: "--atom-radius-2xl"
      },
      full: {
        $value: "9999px",
        $type: "dimension",
        $description: "\uC644\uC804 \uB465\uADFC \uC54C\uC57D(Pill) \uACE1\uB960",
        name: "Radius Full (9999px)",
        variable: "--atom-radius-full"
      }
    },
    shadow: {
      sm: {
        $value: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
        $type: "shadow",
        $description: "\uAE30\uBCF8 \uCE74\uB4DC, \uC778\uD48B \uD3EC\uCEE4\uC2A4 \uC0C1\uD0DC, \uBBF8\uC138\uD55C \uAD6C\uBD84",
        name: "Elevation 1 (Subtle)",
        variable: "--atom-shadow-sm"
      },
      md: {
        $value: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
        $type: "shadow",
        $description: "\uD638\uBC84\uB41C \uCE74\uB4DC, \uB4DC\uB86D\uB2E4\uC6B4 \uBA54\uB274, \uD31D\uC624\uBC84 \uD234\uD301",
        name: "Elevation 2 (Medium)",
        variable: "--atom-shadow-md"
      },
      lg: {
        $value: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
        $type: "shadow",
        $description: "\uD50C\uB85C\uD305 \uB0B4\uBE44\uAC8C\uC774\uC158 \uBC14, \uD1A0\uC2A4\uD2B8 \uC54C\uB9BC \uBA54\uC2DC\uC9C0",
        name: "Elevation 3 (Floating)",
        variable: "--atom-shadow-lg"
      },
      xl: {
        $value: "0 20px 25px -5px rgb(0 0 0 / 0.15)",
        $type: "shadow",
        $description: "\uD654\uBA74 \uCD5C\uC0C1\uB2E8 \uB808\uC774\uC5B4\uC758 \uBAA8\uB2EC \uB2E4\uC774\uC5BC\uB85C\uADF8, \uBC14\uD140\uC2DC\uD2B8",
        name: "Elevation 4 (Modal / Overlay)",
        variable: "--atom-shadow-xl"
      }
    },
    typography: {
      font: {
        sans: {
          $value: "'Spoqa Han Sans Neo', -apple-system, BlinkMacSystemFont, system-ui, Roboto, sans-serif",
          $type: "fontFamily",
          $description: "\uC804\uC5ED \uAE30\uBCF8 \uC0B0\uC138\uB9AC\uD504 \uD3F0\uD2B8 (Spoqa Han Sans Neo CDN \uAE30\uBCF8 \uC801\uC6A9)",
          name: "Font Family Sans (\uAE30\uBCF8 \uBCF8\uBB38 \uD3F0\uD2B8)",
          family: "font-family",
          variable: "--atom-font-sans",
          cdnUrl: "https://spoqa.github.io/spoqa-han-sans/css/SpoqaHanSansNeo.css"
        },
        mono: {
          $value: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
          $type: "fontFamily",
          $description: "\uCF54\uB4DC \uBE14\uB85D, \uD1A0\uD070 \uC2DD\uBCC4\uC790, \uC218\uCE58 \uB370\uC774\uD130\uC6A9 \uBAA8\uB178\uC2A4\uD398\uC774\uC2A4 \uD3F0\uD2B8",
          name: "Font Family Mono (\uCF54\uB4DC/\uBAA8\uB178 \uD3F0\uD2B8)",
          family: "font-family",
          variable: "--atom-font-mono",
          cdnUrl: "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&display=swap"
        }
      },
      size: {
        xs: {
          $value: "12px",
          $type: "dimension",
          $description: "\uCEA1\uC158, \uD78C\uD2B8, \uBC30\uC9C0 \uB77C\uBCA8",
          name: "Font XS (12px / 16px)",
          variable: "--atom-typography-xs"
        },
        sm: {
          $value: "14px",
          $type: "dimension",
          $description: "\uC11C\uBE0C \uB808\uC774\uBE14, \uD3FC \uD5EC\uD37C \uD14D\uC2A4\uD2B8",
          name: "Font SM (14px / 20px)",
          variable: "--atom-typography-sm"
        },
        base: {
          $value: "16px",
          $type: "dimension",
          $description: "\uAE30\uBCF8 \uBCF8\uBB38 \uD14D\uC2A4\uD2B8 \uADDC\uACA9",
          name: "Font Base (16px / 24px)",
          variable: "--atom-typography-base"
        },
        lg: {
          $value: "18px",
          $type: "dimension",
          $description: "\uC18C\uC81C\uBAA9 \uBC0F \uAC15\uC870 \uBB38\uAD6C",
          name: "Font LG (18px / 28px)",
          variable: "--atom-typography-lg"
        },
        xl: {
          $value: "20px",
          $type: "dimension",
          $description: "\uCE74\uB4DC \uD0C0\uC774\uD2C0 \uBC0F \uC139\uC158 \uD5E4\uB354",
          name: "Font XL (20px / 28px)",
          variable: "--atom-typography-xl"
        },
        "2xl": {
          $value: "24px",
          $type: "dimension",
          $description: "\uC911\uD615 \uD398\uC774\uC9C0 \uD0C0\uC774\uD2C0",
          name: "Font 2XL (24px / 32px)",
          variable: "--atom-typography-2xl"
        },
        "3xl": {
          $value: "30px",
          $type: "dimension",
          $description: "\uB300\uD615 \uBA54\uC778 \uD0C0\uC774\uD2C0",
          name: "Font 3XL (30px / 36px)",
          variable: "--atom-typography-3xl"
        },
        "4xl": {
          $value: "36px",
          $type: "dimension",
          $description: "\uD788\uC5B4\uB85C \uB514\uC2A4\uD50C\uB808\uC774 \uD0C0\uC774\uD2C0",
          name: "Font 4XL (36px / 40px)",
          variable: "--atom-typography-4xl"
        }
      },
      weight: {
        regular: {
          $value: "400",
          $type: "fontWeight",
          $description: "\uC77C\uBC18 \uBCF8\uBB38 \uAD75\uAE30",
          name: "Weight Regular (400)",
          variable: "--atom-font-weight-regular"
        },
        medium: {
          $value: "500",
          $type: "fontWeight",
          $description: "\uC138\uBBF8 \uAC15\uC870 \uBCF8\uBB38 \uAD75\uAE30",
          name: "Weight Medium (500)",
          variable: "--atom-font-weight-medium"
        },
        semibold: {
          $value: "600",
          $type: "fontWeight",
          $description: "\uBC84\uD2BC \uBC0F \uD14C\uC774\uBE14 \uD5E4\uB354 \uAD75\uAE30",
          name: "Weight Semibold (600)",
          variable: "--atom-font-weight-semibold"
        },
        bold: {
          $value: "700",
          $type: "fontWeight",
          $description: "\uD0C0\uC774\uD2C0 \uBC0F \uD575\uC2EC \uAC15\uC870 \uAD75\uAE30",
          name: "Weight Bold (700)",
          variable: "--atom-font-weight-bold"
        }
      },
      scale: {
        display: {
          $value: {
            fontSize: "{palette.typography.size.4xl}",
            lineHeight: "1.25",
            fontWeight: "800 (ExtraBold)"
          },
          $type: "typography",
          variable: "--atom-font-display",
          name: "Display / Hero Title",
          fontSizeLabel: "36px (2.25rem)",
          weightLabel: "800 (ExtraBold)",
          sample: "\uB514\uC790\uC774\uB108\uC758 \uD53C\uADF8\uB9C8 \uD574\uBC29, \uB9D0\uB85C \uB514\uC790\uC778\uD558\uB294 \uC2DC\uB300"
        },
        "title-1": {
          $value: {
            fontSize: "28px (1.75rem)",
            lineHeight: "1.3",
            fontWeight: "{palette.typography.weight.bold}"
          },
          $type: "typography",
          variable: "--atom-font-title-1",
          name: "Title 1 (Page Title)",
          fontSizeLabel: "28px (1.75rem)",
          weightLabel: "700 (Bold)",
          sample: "\uC6D0\uD074\uB9AD\uC73C\uB85C \uB05D\uB0B4\uB294 \uB514\uC790\uC778 \uD1A0\uD070 \uC2DC\uC2A4\uD15C"
        },
        "title-2": {
          $value: {
            fontSize: "{palette.typography.size.xl}",
            lineHeight: "1.35",
            fontWeight: "{palette.typography.weight.bold}"
          },
          $type: "typography",
          variable: "--atom-font-title-2",
          name: "Title 2 (Section Title)",
          fontSizeLabel: "20px (1.25rem)",
          weightLabel: "700 (Bold)",
          sample: "\uD504\uB808\uC784\uC6CC\uD06C \uBB34\uAD00\uD55C \uD45C\uC900 CSS \uBCC0\uC218 \uCCB4\uACC4"
        },
        "title-3": {
          $value: {
            fontSize: "{palette.typography.size.base}",
            lineHeight: "1.4",
            fontWeight: "{palette.typography.weight.semibold}"
          },
          $type: "typography",
          variable: "--atom-font-title-3",
          name: "Title 3 (Card Title)",
          fontSizeLabel: "16px (1.0rem)",
          weightLabel: "600 (SemiBold)",
          sample: "\uACC4\uC88C \uC1A1\uAE08 \uBC0F \uC2E4\uC2DC\uAC04 \uC778\uC99D \uD328\uD134"
        },
        "body-1": {
          $value: {
            fontSize: "{palette.typography.size.sm}",
            lineHeight: "1.5",
            fontWeight: "{palette.typography.weight.regular}"
          },
          $type: "typography",
          variable: "--atom-font-body-1",
          name: "Body 1 (Regular Body)",
          fontSizeLabel: "14px (0.875rem)",
          weightLabel: "400 (Regular)",
          sample: "React, Vue, \uBC14\uB2D0\uB77C HTML \uC5B4\uB514\uC11C\uB098 \uBCF5\uC0AC \uD55C \uBC88\uC73C\uB85C \uC989\uC2DC \uB80C\uB354\uB9C1\uB429\uB2C8\uB2E4."
        },
        "body-2": {
          $value: {
            fontSize: "{palette.typography.size.xs}",
            lineHeight: "1.5",
            fontWeight: "{palette.typography.weight.medium}"
          },
          $type: "typography",
          variable: "--atom-font-body-2",
          name: "Body 2 / Caption",
          fontSizeLabel: "12px (0.75rem)",
          weightLabel: "500 (Medium)",
          sample: "W3C DTCG \uD638\uD658 tokens.json \uAE30\uBC18 \uC2A4\uD0C0\uC77C \uB515\uC154\uB108\uB9AC \uCEF4\uD30C\uC77C"
        },
        mono: {
          $value: {
            fontSize: "11px (0.6875rem)",
            lineHeight: "1.6",
            fontWeight: "{palette.typography.weight.medium}"
          },
          $type: "typography",
          variable: "--atom-font-mono",
          name: "Mono Code",
          fontSizeLabel: "11px (0.6875rem)",
          weightLabel: "500 (Medium)",
          sample: "npx atomsystem init --preset ocean-blue"
        }
      }
    },
    layout: {
      container: {
        sm: {
          $value: "640px",
          $type: "dimension",
          $description: "\uC778\uC99D \uD3FC, \uACB0\uC81C \uBAA8\uB2EC, \uB2E8\uC77C \uCEEC\uB7FC \uCF58\uD150\uCE20",
          name: "Container Small (Narrow / Form)",
          variable: "--atom-container-sm"
        },
        md: {
          $value: "768px",
          $type: "dimension",
          $description: "\uBE14\uB85C\uADF8 \uC544\uD2F0\uD074, \uD504\uB85C\uD544 \uBDF0\uC5B4, \uC124\uC815 \uD3FC",
          name: "Container Medium (Article / Content)",
          variable: "--atom-container-md"
        },
        lg: {
          $value: "1024px",
          $type: "dimension",
          $description: "\uD45C\uC900 \uB7A9\uD0D1 \uBDF0, \uCE74\uD0C8\uB85C\uADF8 \uCE74\uB4DC \uADF8\uB9AC\uB4DC",
          name: "Container Large (Standard Catalog)",
          variable: "--atom-container-lg"
        },
        xl: {
          $value: "1280px",
          $type: "dimension",
          $description: "\uAE30\uBCF8 \uB370\uC2A4\uD06C\uD1B1 \uC640\uC774\uB4DC \uB808\uC774\uC544\uC6C3 \uBC0F \uB300\uC2DC\uBCF4\uB4DC \uD5C8\uBE0C",
          name: "Container Extra Large (Default Dashboard)",
          variable: "--atom-container-xl"
        },
        "2xl": {
          $value: "1536px",
          $type: "dimension",
          $description: "\uCD08\uAD11\uD3ED \uACE0\uBC00\uB3C4 \uB370\uC774\uD130 \uADF8\uB9AC\uB4DC, \uD540\uD14C\uD06C \uCC28\uD2B8 \uC6CC\uD06C\uC2A4\uD398\uC774\uC2A4",
          name: "Container 2X Large (Ultra Wide Grid)",
          variable: "--atom-container-2xl"
        },
        full: {
          $value: "100%",
          $type: "dimension",
          $description: "\uC804\uCCB4 \uD654\uBA74 \uD50C\uB8E8\uC774\uB4DC \uC720\uC5F0 \uBDF0\uC5B4",
          name: "Container Full (Fluid Fluid 100%)",
          variable: "--atom-container-full"
        }
      },
      gutter: {
        base: {
          $value: "16px",
          $type: "dimension",
          $description: "\uD654\uBA74 \uC88C\uC6B0 \uAE30\uBCF8 \uC548\uC804 \uC5EC\uBC31 (Safe Padding)",
          name: "Layout Gutter (Mobile / Base)",
          variable: "--atom-layout-gutter"
        },
        lg: {
          $value: "24px",
          $type: "dimension",
          $description: "\uB370\uC2A4\uD06C\uD1B1 \uD654\uBA74 \uC88C\uC6B0 \uC548\uC804 \uC5EC\uBC31",
          name: "Layout Gutter Large (Desktop)",
          variable: "--atom-layout-gutter-lg"
        }
      },
      gap: {
        section: {
          $value: "32px",
          $type: "dimension",
          $description: "\uC139\uC158\uACFC \uC139\uC158 \uAC04\uC758 \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uAC04\uACA9",
          name: "Layout Section Gap",
          variable: "--atom-layout-gap"
        }
      }
    }
  },
  theme: {
    activeThemeId: "dark-cyber",
    semantic: {
      primary: {
        $value: "{palette.color.blue.500}",
        $type: "color",
        $description: "\uD575\uC2EC \uC561\uC158 \uBC84\uD2BC, \uB9C1\uD06C, \uD65C\uC131 \uD0ED \uC778\uB514\uCF00\uC774\uD130, \uD3EC\uCEE4\uC2A4 \uD558\uC774\uB77C\uC774\uD2B8",
        name: "Primary (\uC8FC\uC694 \uBE0C\uB79C\uB4DC \uC561\uC158)",
        variable: "--atom-color-primary",
        hover: {
          $value: "{palette.color.blue.600}",
          $type: "color",
          $description: "Primary (\uC8FC\uC694 \uBE0C\uB79C\uB4DC \uC561\uC158) hover state",
          variable: "--atom-color-primary-hover"
        },
        subtle: {
          $value: "{palette.color.blue.50}",
          $type: "color",
          $description: "Primary (\uC8FC\uC694 \uBE0C\uB79C\uB4DC \uC561\uC158) subtle surface",
          variable: "--atom-color-primary-subtle"
        }
      },
      secondary: {
        $value: "{palette.color.gray.200}",
        $type: "color",
        $description: "\uCDE8\uC18C, \uB2EB\uAE30 \uBC84\uD2BC, \uBCF4\uC870 \uBC30\uC9C0, \uC911\uB9BD \uC778\uD130\uB799\uC158 \uC601\uC5ED",
        name: "Secondary (\uBCF4\uC870 \uC561\uC158 \uBC0F \uC11C\uD53C\uC2A4)",
        variable: "--atom-color-secondary",
        hover: {
          $value: "{palette.color.gray.300}",
          $type: "color",
          $description: "Secondary (\uBCF4\uC870 \uC561\uC158 \uBC0F \uC11C\uD53C\uC2A4) hover state",
          variable: "--atom-color-secondary-hover"
        },
        subtle: {
          $value: "{palette.color.gray.50}",
          $type: "color",
          $description: "Secondary (\uBCF4\uC870 \uC561\uC158 \uBC0F \uC11C\uD53C\uC2A4) subtle surface",
          variable: "--atom-color-secondary-subtle"
        }
      },
      success: {
        $value: "{palette.color.emerald.500}",
        $type: "color",
        $description: "\uACB0\uC81C/\uC2B9\uC778 \uC644\uB8CC \uBC84\uD2BC, \uC0C1\uD0DC \uC131\uACF5 \uBC30\uC9C0, \uC815\uC0C1 \uAC00\uB3D9 \uC0C1\uD0DC",
        name: "Success (\uC131\uACF5 \uBC0F \uAE0D\uC815 \uC9C0\uD45C)",
        variable: "--atom-color-success",
        hover: {
          $value: "{palette.color.emerald.600}",
          $type: "color",
          $description: "Success (\uC131\uACF5 \uBC0F \uAE0D\uC815 \uC9C0\uD45C) hover state",
          variable: "--atom-color-success-hover"
        },
        subtle: {
          $value: "{palette.color.emerald.50}",
          $type: "color",
          $description: "Success (\uC131\uACF5 \uBC0F \uAE0D\uC815 \uC9C0\uD45C) subtle surface",
          variable: "--atom-color-success-subtle"
        }
      },
      danger: {
        $value: "{palette.color.rose.500}",
        $type: "color",
        $description: "\uC601\uAD6C \uC0AD\uC81C/\uCDE8\uC18C \uBC84\uD2BC, \uD3FC \uC720\uD6A8\uC131 \uC5D0\uB7EC \uBCF4\uB354, \uCE58\uBA85\uC801 \uACBD\uACE0 \uBC30\uC9C0",
        name: "Danger / Destructive (\uC704\uD5D8 \uBC0F \uC5D0\uB7EC)",
        variable: "--atom-color-danger",
        hover: {
          $value: "{palette.color.rose.600}",
          $type: "color",
          $description: "Danger / Destructive (\uC704\uD5D8 \uBC0F \uC5D0\uB7EC) hover state",
          variable: "--atom-color-danger-hover"
        },
        subtle: {
          $value: "{palette.color.rose.50}",
          $type: "color",
          $description: "Danger / Destructive (\uC704\uD5D8 \uBC0F \uC5D0\uB7EC) subtle surface",
          variable: "--atom-color-danger-subtle"
        }
      },
      warning: {
        $value: "{palette.color.amber.500}",
        $type: "color",
        $description: "\uC8FC\uC758 \uD658\uAE30 \uBC84\uD2BC, \uAC80\uD1A0 \uB300\uAE30 \uBC30\uC9C0, \uB9CC\uB8CC \uC784\uBC15 \uC54C\uB9BC",
        name: "Warning (\uC8FC\uC758 \uBC0F \uB300\uAE30)",
        variable: "--atom-color-warning",
        hover: {
          $value: "{palette.color.amber.600}",
          $type: "color",
          $description: "Warning (\uC8FC\uC758 \uBC0F \uB300\uAE30) hover state",
          variable: "--atom-color-warning-hover"
        },
        subtle: {
          $value: "{palette.color.amber.50}",
          $type: "color",
          $description: "Warning (\uC8FC\uC758 \uBC0F \uB300\uAE30) subtle surface",
          variable: "--atom-color-warning-subtle"
        }
      },
      surface: {
        primary: {
          $value: "{palette.color.neutral.white}",
          $type: "color",
          $description: "\uC6F9 \uC804\uCCB4 \uD398\uC774\uC9C0\uC758 \uAE30\uBCF8 \uCE94\uBC84\uC2A4 \uBC30\uACBD (\uB2E4\uD06C\uBAA8\uB4DC: #090a0f)",
          name: "Background Primary",
          variable: "--atom-bg-primary"
        },
        card: {
          $value: "{palette.color.gray.50}",
          $type: "color",
          $description: "\uCE74\uB4DC, \uBAA8\uB2EC \uB2E4\uC774\uC5BC\uB85C\uADF8, \uD328\uB110, \uB4DC\uB86D\uB2E4\uC6B4 \uBA54\uB274\uC758 \uBC14\uD0D5\uC0C9",
          name: "Background Surface / Card",
          variable: "--atom-bg-surface"
        },
        muted: {
          $value: "{palette.color.gray.100}",
          $type: "color",
          $description: "\uBE44\uD65C\uC131\uD654\uB41C \uD3FC \uD544\uB4DC, \uD0DC\uADF8 \uCE69, \uBCF4\uC870 \uC601\uC5ED \uBC30\uACBD",
          name: "Background Muted",
          variable: "--atom-bg-muted"
        }
      },
      text: {
        primary: {
          $value: "{palette.color.gray.900}",
          $type: "color",
          $description: "\uAC00\uC7A5 \uB192\uC740 \uBA85\uB3C4 \uB300\uBE44\uB97C \uAC16\uB294 \uD575\uC2EC \uBCF8\uBB38 \uBC0F \uD5E4\uB4DC\uB77C\uC778 \uD14D\uC2A4\uD2B8",
          name: "Text Primary",
          variable: "--atom-text-primary"
        },
        secondary: {
          $value: "{palette.color.gray.700}",
          $type: "color",
          $description: "\uC124\uBA85\uBB38, \uBD80\uAC00 \uB77C\uBCA8, \uD50C\uB808\uC774\uC2A4\uD640\uB354, \uC11C\uBE0C \uD14D\uC2A4\uD2B8",
          name: "Text Secondary",
          variable: "--atom-text-secondary"
        },
        muted: {
          $value: "{palette.color.gray.500}",
          $type: "color",
          $description: "\uD0C0\uC784\uC2A4\uD0EC\uD504, \uBE44\uD65C\uC131\uD654\uB41C \uB77C\uBCA8, \uC7A5\uC2DD\uC131 \uD78C\uD2B8 \uD14D\uC2A4\uD2B8",
          name: "Text Muted",
          variable: "--atom-text-muted"
        }
      },
      border: {
        subtle: {
          $value: "{palette.color.gray.200}",
          $type: "color",
          $description: "\uCE74\uB4DC \uAD6C\uBD84\uC120, \uB9AC\uC2A4\uD2B8 \uACBD\uACC4\uC120 \uB4F1 \uBD80\uB4DC\uB7EC\uC6B4 \uBD84\uB9AC\uC120",
          name: "Border Subtle",
          variable: "--atom-border-subtle"
        },
        strong: {
          $value: "{palette.color.gray.300}",
          $type: "color",
          $description: "\uC778\uD48B \uD544\uB4DC \uC678\uACFD\uC120, \uBA85\uD655\uD55C \uC544\uC6C3\uB77C\uC778 \uBC84\uD2BC, \uBAA8\uB2EC \uACBD\uACC4\uC120",
          name: "Border Strong",
          variable: "--atom-border-strong"
        }
      }
    },
    presets: {
      "ocean-blue": {
        id: "ocean-blue",
        name: "\uC624\uC158 \uBE14\uB8E8 (Ocean Blue)",
        description: "\uC2E0\uB8B0\uAC10\uC744 \uC8FC\uB294 \uBAA8\uB358 \uC2DC\uADF8\uB2C8\uCC98 \uBE14\uB8E8\uC640 \uC815\uAC08\uD55C \uBC31\uC0C9 \uC11C\uD53C\uC2A4, 8px \uC18C\uD504\uD2B8 \uB77C\uC6B4\uB529",
        mode: "light",
        category: "fintech",
        brandColor: "{palette.color.blue.500}",
        borderRadius: "{palette.radius.md}",
        tokens: {
          primary: {
            $value: "{palette.color.blue.500}",
            targetVariable: "--atom-palette-blue-500"
          },
          primaryHover: {
            $value: "{palette.color.blue.600}",
            targetVariable: "--atom-palette-blue-600"
          },
          primaryLight: {
            $value: "{palette.color.blue.50}",
            targetVariable: "--atom-palette-blue-50"
          },
          bgPrimary: {
            $value: "{palette.color.neutral.white}",
            targetVariable: "--atom-palette-white"
          },
          bgSecondary: {
            $value: "{palette.color.gray.50}",
            targetVariable: "--atom-palette-gray-50"
          },
          textPrimary: {
            $value: "{palette.color.gray.900}",
            targetVariable: "--atom-palette-gray-900"
          },
          textSecondary: {
            $value: "{palette.color.gray.700}",
            targetVariable: "--atom-palette-gray-700"
          },
          textMuted: {
            $value: "{palette.color.gray.500}",
            targetVariable: "--atom-palette-gray-500"
          },
          borderSubtle: {
            $value: "{palette.color.gray.200}",
            targetVariable: "--atom-palette-gray-200"
          },
          borderStrong: {
            $value: "{palette.color.gray.300}",
            targetVariable: "--atom-palette-gray-300"
          },
          statusSuccess: {
            $value: "{palette.color.emerald.500}",
            targetVariable: "--atom-palette-emerald-500"
          },
          statusDanger: {
            $value: "{palette.color.rose.500}",
            targetVariable: "--atom-palette-rose-500"
          },
          statusWarning: {
            $value: "{palette.color.amber.500}",
            targetVariable: "--atom-palette-amber-500"
          }
        }
      },
      "warm-orange": {
        id: "warm-orange",
        name: "\uC6DC \uC624\uB80C\uC9C0 (Warm Orange)",
        description: "\uB530\uB73B\uD558\uACE0 \uCE5C\uADFC\uD55C \uAC10\uC131\uC758 \uBE44\uBE44\uB4DC \uC570\uBC84 \uC624\uB80C\uC9C0\uC640 \uD06C\uB9AC\uBBF8\uD55C \uC11C\uD53C\uC2A4, 12px \uC18C\uD504\uD2B8 \uB77C\uC6B4\uB529",
        mode: "light",
        category: "lifestyle",
        brandColor: "{palette.color.amber.500}",
        borderRadius: "{palette.radius.lg}",
        tokens: {
          primary: {
            $value: "{palette.color.amber.500}",
            targetVariable: "--atom-palette-amber-500"
          },
          primaryHover: {
            $value: "{palette.color.amber.600}",
            targetVariable: "--atom-palette-amber-600"
          },
          primaryLight: {
            $value: "{palette.color.amber.50}",
            targetVariable: "--atom-palette-amber-50"
          },
          bgPrimary: {
            $value: "{palette.color.neutral.white}",
            targetVariable: "--atom-palette-white"
          },
          bgSecondary: {
            $value: "{palette.color.gray.50}",
            targetVariable: "--atom-palette-gray-50"
          },
          textPrimary: {
            $value: "{palette.color.gray.900}",
            targetVariable: "--atom-palette-gray-900"
          },
          textSecondary: {
            $value: "{palette.color.gray.700}",
            targetVariable: "--atom-palette-gray-700"
          },
          textMuted: {
            $value: "{palette.color.gray.500}",
            targetVariable: "--atom-palette-gray-500"
          },
          borderSubtle: {
            $value: "{palette.color.gray.200}",
            targetVariable: "--atom-palette-gray-200"
          },
          borderStrong: {
            $value: "{palette.color.gray.300}",
            targetVariable: "--atom-palette-gray-300"
          },
          statusSuccess: {
            $value: "{palette.color.emerald.500}",
            targetVariable: "--atom-palette-emerald-500"
          },
          statusDanger: {
            $value: "{palette.color.rose.500}",
            targetVariable: "--atom-palette-rose-500"
          },
          statusWarning: {
            $value: "{palette.color.amber.500}",
            targetVariable: "--atom-palette-amber-500"
          }
        }
      },
      "dark-cyber": {
        id: "dark-cyber",
        name: "\uC0AC\uC774\uBC84 \uB2E4\uD06C (Cyber Dark)",
        description: "\uD558\uC774\uD14C\uD06C \uB124\uC628 \uC2DC\uC548 \uC561\uC13C\uD2B8\uC640 \uB525 \uC2AC\uB808\uC774\uD2B8(Slate-900) \uB9E4\uD2B8 \uB2E4\uD06C \uC11C\uD53C\uC2A4",
        mode: "dark",
        category: "dark",
        brandColor: "{palette.color.blue.400}",
        borderRadius: "10px",
        tokens: {
          primary: {
            $value: "{palette.color.blue.400}",
            targetVariable: "--atom-palette-blue-400"
          },
          primaryHover: {
            $value: "{palette.color.blue.500}",
            targetVariable: "--atom-palette-blue-500"
          },
          primaryLight: {
            $value: "{palette.color.blue.900}",
            targetVariable: "--atom-palette-blue-900"
          },
          bgPrimary: {
            $value: "{palette.color.gray.900}",
            targetVariable: "--atom-palette-gray-900"
          },
          bgSecondary: {
            $value: "{palette.color.gray.800}",
            targetVariable: "--atom-palette-gray-800"
          },
          textPrimary: {
            $value: "{palette.color.gray.50}",
            targetVariable: "--atom-palette-gray-50"
          },
          textSecondary: {
            $value: "{palette.color.gray.400}",
            targetVariable: "--atom-palette-gray-400"
          },
          textMuted: {
            $value: "{palette.color.gray.500}",
            targetVariable: "--atom-palette-gray-500"
          },
          borderSubtle: {
            $value: "{palette.color.gray.700}",
            targetVariable: "--atom-palette-gray-700"
          },
          borderStrong: {
            $value: "{palette.color.gray.600}",
            targetVariable: "--atom-palette-gray-600"
          },
          statusSuccess: {
            $value: "{palette.color.emerald.400}",
            targetVariable: "--atom-palette-emerald-400"
          },
          statusDanger: {
            $value: "{palette.color.rose.400}",
            targetVariable: "--atom-palette-rose-400"
          },
          statusWarning: {
            $value: "{palette.color.amber.400}",
            targetVariable: "--atom-palette-amber-400"
          }
        }
      },
      "midnight-black": {
        id: "midnight-black",
        name: "\uBBF8\uB4DC\uB098\uC787 \uBE14\uB799 (Midnight Black)",
        description: "\uC644\uC804\uD55C \uB525 \uBE14\uB799(#000000) \uBC30\uACBD\uC5D0 \uC77C\uB809\uD2B8\uB9AD \uBE14\uB8E8\uAC00 \uC5B4\uC6B0\uB7EC\uC9C4 \uCD5C\uACE0\uAE09 \uB2E4\uD06C \uBAA8\uB4DC",
        mode: "dark",
        category: "dark",
        brandColor: "{palette.color.blue.500}",
        borderRadius: "6px",
        tokens: {
          primary: {
            $value: "{palette.color.blue.500}",
            targetVariable: "--atom-palette-blue-500"
          },
          primaryHover: {
            $value: "{palette.color.blue.600}",
            targetVariable: "--atom-palette-blue-600"
          },
          primaryLight: {
            $value: "{palette.color.blue.900}",
            targetVariable: "--atom-palette-blue-900"
          },
          bgPrimary: {
            $value: "{palette.color.neutral.black}",
            targetVariable: "--atom-palette-black"
          },
          bgSecondary: {
            $value: "{palette.color.gray.900}",
            targetVariable: "--atom-palette-gray-900"
          },
          textPrimary: {
            $value: "{palette.color.neutral.white}",
            targetVariable: "--atom-palette-white"
          },
          textSecondary: {
            $value: "{palette.color.gray.400}",
            targetVariable: "--atom-palette-gray-400"
          },
          textMuted: {
            $value: "{palette.color.gray.500}",
            targetVariable: "--atom-palette-gray-500"
          },
          borderSubtle: {
            $value: "{palette.color.gray.800}",
            targetVariable: "--atom-palette-gray-800"
          },
          borderStrong: {
            $value: "{palette.color.gray.700}",
            targetVariable: "--atom-palette-gray-700"
          },
          statusSuccess: {
            $value: "{palette.color.emerald.500}",
            targetVariable: "--atom-palette-emerald-500"
          },
          statusDanger: {
            $value: "{palette.color.rose.500}",
            targetVariable: "--atom-palette-rose-500"
          },
          statusWarning: {
            $value: "{palette.color.amber.500}",
            targetVariable: "--atom-palette-amber-500"
          }
        }
      },
      "violet-tech": {
        id: "violet-tech",
        name: "\uBAA8\uB358 \uBC14\uC774\uC62C\uB81B (Modern Violet)",
        description: "B2B SaaS \uBC0F \uAC1C\uBC1C\uC790 \uD50C\uB7AB\uD3FC\uC5D0 \uCD5C\uC801\uD654\uB41C \uAC10\uAC01\uC801\uC778 \uD37C\uD50C\uACFC \uC9D5\uD06C(Zinc) \uC11C\uD53C\uC2A4",
        mode: "light",
        category: "developer",
        brandColor: "{palette.color.purple.500}",
        borderRadius: "{palette.radius.md}",
        tokens: {
          primary: {
            $value: "{palette.color.purple.500}",
            targetVariable: "--atom-palette-purple-500"
          },
          primaryHover: {
            $value: "{palette.color.purple.600}",
            targetVariable: "--atom-palette-purple-600"
          },
          primaryLight: {
            $value: "{palette.color.purple.50}",
            targetVariable: "--atom-palette-purple-50"
          },
          bgPrimary: {
            $value: "{palette.color.neutral.white}",
            targetVariable: "--atom-palette-white"
          },
          bgSecondary: {
            $value: "{palette.color.gray.50}",
            targetVariable: "--atom-palette-gray-50"
          },
          textPrimary: {
            $value: "{palette.color.gray.900}",
            targetVariable: "--atom-palette-gray-900"
          },
          textSecondary: {
            $value: "{palette.color.gray.700}",
            targetVariable: "--atom-palette-gray-700"
          },
          textMuted: {
            $value: "{palette.color.gray.500}",
            targetVariable: "--atom-palette-gray-500"
          },
          borderSubtle: {
            $value: "{palette.color.gray.200}",
            targetVariable: "--atom-palette-gray-200"
          },
          borderStrong: {
            $value: "{palette.color.gray.300}",
            targetVariable: "--atom-palette-gray-300"
          },
          statusSuccess: {
            $value: "{palette.color.emerald.500}",
            targetVariable: "--atom-palette-emerald-500"
          },
          statusDanger: {
            $value: "{palette.color.rose.500}",
            targetVariable: "--atom-palette-rose-500"
          },
          statusWarning: {
            $value: "{palette.color.amber.500}",
            targetVariable: "--atom-palette-amber-500"
          }
        }
      },
      "emerald-eco": {
        id: "emerald-eco",
        name: "\uD3EC\uB808\uC2A4\uD2B8 \uC5D0\uCF54 (Forest Eco)",
        description: "\uC790\uC5F0 \uAC10\uC131\uC758 \uAE4A\uC740 \uB525\uADF8\uB9B0\uACFC \uD3B8\uC548\uD55C \uC6F0\uB2C8\uC2A4 \uD540\uD14C\uD06C \uC778\uD130\uD398\uC774\uC2A4, 14px \uB77C\uC6B4\uB529",
        mode: "light",
        category: "fintech",
        brandColor: "{palette.color.emerald.500}",
        borderRadius: "14px",
        tokens: {
          primary: {
            $value: "{palette.color.emerald.500}",
            targetVariable: "--atom-palette-emerald-500"
          },
          primaryHover: {
            $value: "{palette.color.emerald.600}",
            targetVariable: "--atom-palette-emerald-600"
          },
          primaryLight: {
            $value: "{palette.color.emerald.50}",
            targetVariable: "--atom-palette-emerald-50"
          },
          bgPrimary: {
            $value: "{palette.color.neutral.white}",
            targetVariable: "--atom-palette-white"
          },
          bgSecondary: {
            $value: "{palette.color.gray.50}",
            targetVariable: "--atom-palette-gray-50"
          },
          textPrimary: {
            $value: "{palette.color.gray.900}",
            targetVariable: "--atom-palette-gray-900"
          },
          textSecondary: {
            $value: "{palette.color.gray.700}",
            targetVariable: "--atom-palette-gray-700"
          },
          textMuted: {
            $value: "{palette.color.gray.500}",
            targetVariable: "--atom-palette-gray-500"
          },
          borderSubtle: {
            $value: "{palette.color.gray.200}",
            targetVariable: "--atom-palette-gray-200"
          },
          borderStrong: {
            $value: "{palette.color.gray.300}",
            targetVariable: "--atom-palette-gray-300"
          },
          statusSuccess: {
            $value: "{palette.color.emerald.500}",
            targetVariable: "--atom-palette-emerald-500"
          },
          statusDanger: {
            $value: "{palette.color.rose.500}",
            targetVariable: "--atom-palette-rose-500"
          },
          statusWarning: {
            $value: "{palette.color.amber.500}",
            targetVariable: "--atom-palette-amber-500"
          }
        }
      },
      "sunset-rose": {
        id: "sunset-rose",
        name: "\uC120\uC14B \uB85C\uC988 (Sunset Rose)",
        description: "\uC6B0\uC544\uD558\uACE0 \uC138\uB828\uB41C \uD551\uD06C \uB85C\uC988\uC640 \uBD80\uB4DC\uB7EC\uC6B4 \uD30C\uC2A4\uD154 \uCE74\uB4DC \uC11C\uD53C\uC2A4, 16px \uACE1\uB960",
        mode: "light",
        category: "lifestyle",
        brandColor: "{palette.color.rose.500}",
        borderRadius: "{palette.radius.xl}",
        tokens: {
          primary: {
            $value: "{palette.color.rose.500}",
            targetVariable: "--atom-palette-rose-500"
          },
          primaryHover: {
            $value: "{palette.color.rose.600}",
            targetVariable: "--atom-palette-rose-600"
          },
          primaryLight: {
            $value: "{palette.color.rose.50}",
            targetVariable: "--atom-palette-rose-50"
          },
          bgPrimary: {
            $value: "{palette.color.neutral.white}",
            targetVariable: "--atom-palette-white"
          },
          bgSecondary: {
            $value: "{palette.color.gray.50}",
            targetVariable: "--atom-palette-gray-50"
          },
          textPrimary: {
            $value: "{palette.color.gray.900}",
            targetVariable: "--atom-palette-gray-900"
          },
          textSecondary: {
            $value: "{palette.color.gray.700}",
            targetVariable: "--atom-palette-gray-700"
          },
          textMuted: {
            $value: "{palette.color.gray.500}",
            targetVariable: "--atom-palette-gray-500"
          },
          borderSubtle: {
            $value: "{palette.color.gray.200}",
            targetVariable: "--atom-palette-gray-200"
          },
          borderStrong: {
            $value: "{palette.color.gray.300}",
            targetVariable: "--atom-palette-gray-300"
          },
          statusSuccess: {
            $value: "{palette.color.emerald.500}",
            targetVariable: "--atom-palette-emerald-500"
          },
          statusDanger: {
            $value: "{palette.color.rose.500}",
            targetVariable: "--atom-palette-rose-500"
          },
          statusWarning: {
            $value: "{palette.color.amber.500}",
            targetVariable: "--atom-palette-amber-500"
          }
        }
      },
      "minimal-mono": {
        id: "minimal-mono",
        name: "\uBBF8\uB2C8\uBA40 \uBAA8\uB178 (Minimal Monochrome)",
        description: "\uADF9\uB3C4\uC758 \uC808\uC81C\uBBF8\uB97C \uB2F4\uC740 \uD558\uC774 \uCF58\uD2B8\uB77C\uC2A4\uD2B8 \uD751\uBC31\uACFC 4px \uAE30\uD558\uD559\uC801 \uACE1\uB960",
        mode: "light",
        category: "minimal",
        brandColor: "{palette.color.neutral.black}",
        borderRadius: "{palette.radius.sm}",
        tokens: {
          primary: {
            $value: "{palette.color.neutral.black}",
            targetVariable: "--atom-palette-black"
          },
          primaryHover: {
            $value: "{palette.color.gray.800}",
            targetVariable: "--atom-palette-gray-800"
          },
          primaryLight: {
            $value: "{palette.color.gray.100}",
            targetVariable: "--atom-palette-gray-100"
          },
          bgPrimary: {
            $value: "{palette.color.neutral.white}",
            targetVariable: "--atom-palette-white"
          },
          bgSecondary: {
            $value: "{palette.color.gray.50}",
            targetVariable: "--atom-palette-gray-50"
          },
          textPrimary: {
            $value: "{palette.color.gray.900}",
            targetVariable: "--atom-palette-gray-900"
          },
          textSecondary: {
            $value: "{palette.color.gray.700}",
            targetVariable: "--atom-palette-gray-700"
          },
          textMuted: {
            $value: "{palette.color.gray.500}",
            targetVariable: "--atom-palette-gray-500"
          },
          borderSubtle: {
            $value: "{palette.color.gray.200}",
            targetVariable: "--atom-palette-gray-200"
          },
          borderStrong: {
            $value: "{palette.color.gray.800}",
            targetVariable: "--atom-palette-gray-800"
          },
          statusSuccess: {
            $value: "{palette.color.emerald.500}",
            targetVariable: "--atom-palette-emerald-500"
          },
          statusDanger: {
            $value: "{palette.color.rose.500}",
            targetVariable: "--atom-palette-rose-500"
          },
          statusWarning: {
            $value: "{palette.color.amber.500}",
            targetVariable: "--atom-palette-amber-500"
          }
        }
      }
    }
  },
  components: {
    button: {
      name: "Button (\uBC84\uD2BC)",
      category: "Form",
      $description: "\uC0AC\uC6A9\uC790 \uC778\uD130\uB799\uC158\uC744 \uC720\uB3C4\uD558\uB294 \uD575\uC2EC \uC561\uC158 \uCEF4\uD3EC\uB10C\uD2B8",
      sourceFile: "components/ui/Button.tsx",
      properties: [
        {
          key: "background",
          label: "\uBC30\uACBD \uC0C9\uC0C1 (Background)",
          category: "color",
          defaultPaletteId: "--atom-palette-blue-500"
        },
        {
          key: "hoverBackground",
          label: "\uD638\uBC84 \uBC30\uACBD (Hover BG)",
          category: "color",
          defaultPaletteId: "--atom-palette-blue-600"
        },
        {
          key: "textColor",
          label: "\uD14D\uC2A4\uD2B8 \uC0C9\uC0C1 (Text Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-white"
        },
        {
          key: "borderColor",
          label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-blue-500"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-md"
        },
        {
          key: "paddingX",
          label: "\uC88C\uC6B0 \uD328\uB529 (Padding X)",
          category: "spacing",
          defaultPaletteId: "--atom-space-4"
        },
        {
          key: "paddingY",
          label: "\uC0C1\uD558 \uD328\uB529 (Padding Y)",
          category: "spacing",
          defaultPaletteId: "--atom-space-2"
        }
      ],
      types: [
        {
          id: "solid",
          name: "Solid (\uC194\uB9AC\uB4DC \uCC44\uC6C0\uD615)",
          description: "\uBC30\uACBD \uC0C9\uC0C1\uC774 \uAF49 \uCC2C \uAC00\uC7A5 \uC9C1\uAD00\uC801\uC774\uACE0 \uD45C\uC900\uC801\uC778 \uBC84\uD2BC \uC678\uD615",
          whenToUse: "\uD654\uBA74\uC5D0\uC11C \uAC00\uC7A5 \uC8FC\uBAA9\uC744 \uBC1B\uC544\uC57C \uD558\uB294 \uC8FC\uC694 \uC804\uD658 \uBAA9\uD45C(CTA)\uB098 \uC2DC\uAC01\uC801 \uBE44\uC911\uC774 \uD070 \uC561\uC158\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
          whenToUseEn: "Use for high-priority CTA actions where visual prominence is paramount.",
          antiPattern: "\uD55C \uD654\uBA74\uC5D0 \uB108\uBB34 \uB9CE\uC740 \uC194\uB9AC\uB4DC \uBC84\uD2BC\uC744 \uBC30\uCE58\uD558\uBA74 \uC2DC\uAC01\uC801 \uC704\uACC4\uAC00 \uBB34\uB108\uC9D1\uB2C8\uB2E4."
        },
        {
          id: "outline",
          name: "Outline (\uC678\uACFD\uC120\uD615)",
          description: "\uBC30\uACBD\uC774 \uD22C\uBA85\uD558\uACE0 \uD14C\uB450\uB9AC\uB85C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uC815\uB3C8\uB41C \uC678\uD615",
          whenToUse: "\uC194\uB9AC\uB4DC \uBC84\uD2BC\uC744 \uBCF4\uC870\uD558\uAC70\uB098, \uD544\uD130 \uC5F4\uAE30, \uB2E4\uC6B4\uB85C\uB4DC \uB4F1 2\uCC28 \uC561\uC158\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
          whenToUseEn: "Use to complement solid buttons for secondary actions like filters or downloads.",
          antiPattern: "\uC5B4\uB450\uC6B4 \uBC30\uACBD\uC5D0\uC11C \uC2DC\uC778\uC131\uC774 \uB5A8\uC5B4\uC9C0\uC9C0 \uC54A\uB3C4\uB85D \uCDA9\uBD84\uD55C \uB300\uBE44\uC758 \uBCF4\uB354 \uCEEC\uB7EC\uB97C \uC9C0\uC815\uD558\uC138\uC694."
        },
        {
          id: "ghost",
          name: "Ghost (\uACE0\uC2A4\uD2B8 \uD22C\uBA85\uD615)",
          description: "\uD3C9\uC0C1\uC2DC \uBC30\uACBD\uACFC \uD14C\uB450\uB9AC\uAC00 \uC5C6\uACE0 \uB9C8\uC6B0\uC2A4 \uC624\uBC84 \uC2DC\uC5D0\uB9CC \uC11C\uD53C\uC2A4\uAC00 \uBC18\uC751\uD558\uB294 \uBBF8\uB2C8\uBA40 \uC678\uD615",
          whenToUse: "\uD234\uBC14, \uD14C\uC774\uBE14 \uD589 \uB0B4 \uBA54\uB274, \uC0C1\uB2E8 \uB124\uBE44\uAC8C\uC774\uC158 \uB4F1 \uC8FC\uBCC0 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uCD5C\uC18C\uD654\uD574\uC57C \uD558\uB294 \uD658\uACBD\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
          whenToUseEn: "Use in dense toolbars or table actions to eliminate visual clutter.",
          antiPattern: "\uB2E8\uB3C5\uC73C\uB85C \uC911\uC694\uD55C CTA \uC561\uC158\uC5D0 \uACE0\uC2A4\uD2B8 \uBC84\uD2BC\uC744 \uC0AC\uC6A9\uD558\uBA74 \uC0AC\uC6A9\uC790\uAC00 \uBC84\uD2BC\uC778\uC9C0 \uC778\uC9C0\uD558\uC9C0 \uBABB\uD569\uB2C8\uB2E4."
        },
        {
          id: "soft",
          name: "Soft (\uC18C\uD504\uD2B8 \uC5F0\uD55C\uBC30\uACBD\uD615)",
          description: "10% \uC774\uD558\uC758 \uC740\uC740\uD55C \uD2F4\uD2B8 \uBC30\uACBD\uC774 \uAE54\uB824 \uBD80\uB4DC\uB7EC\uC6B4 \uB290\uB08C\uC744 \uC8FC\uB294 \uBAA8\uB358 SaaS \uC678\uD615",
          whenToUse: "\uC194\uB9AC\uB4DC\uBCF4\uB2E4 \uAC00\uBCCD\uC9C0\uB9CC \uC544\uC6C3\uB77C\uC778\uBCF4\uB2E4 \uB69C\uB837\uD55C \uC601\uC5ED\uAC10\uC744 \uC6D0\uD560 \uB54C, \uC815\uBCF4\uC131 \uD0DC\uADF8 \uBC84\uD2BC\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
          whenToUseEn: "Use for subtle emphasis softer than solid but more distinct than outline."
        },
        {
          id: "link",
          name: "Link (\uD14D\uC2A4\uD2B8 \uC5B8\uB354\uB77C\uC778\uD615)",
          description: "\uBC15\uC2A4 \uD328\uB529 \uC5C6\uC774 \uBCF8\uBB38 \uC778\uB77C\uC778 \uB9C1\uD06C\uCC98\uB7FC \uBC11\uC904 \uC778\uD130\uB799\uC158\uC73C\uB85C \uB3D9\uC791\uD558\uB294 \uBBF8\uB2C8\uBA40 \uC678\uD615",
          whenToUse: "\uC57D\uAD00 \uC804\uBB38 \uBCF4\uAE30, \uB354 \uC54C\uC544\uBCF4\uAE30, \uC774\uC804 \uB2E8\uACC4 \uAC74\uB108\uB6F0\uAE30 \uB4F1 \uD14D\uC2A4\uD2B8 \uC911\uC2EC \uBCF4\uC870 \uB3D9\uC791\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
          whenToUseEn: 'Use for inline text actions like "Learn more" or "Skip step".'
        },
        {
          id: "floating-action",
          name: "Floating Action (FAB \uD50C\uB85C\uD305 \uC11C\uD074)",
          description: "\uD654\uBA74 \uC6B0\uD558\uB2E8\uC774\uB098 \uCF58\uD150\uCE20 \uC0C1\uB2E8\uC5D0 \uD56D\uC0C1 \uB5A0 \uC788\uB294 \uACE0\uB300\uBE44 \uC6D0\uD615 \uACE0\uC815 \uC561\uC158 \uC678\uD615",
          whenToUse: "\uBAA8\uBC14\uC77C/\uC6F9\uC758 \uBA54\uC778 \uAE00\uC4F0\uAE30(+), \uACE0\uAC1D \uC9C0\uC6D0 \uCC44\uD305 \uD31D\uC5C5 \uB4F1 \uD575\uC2EC \uD035 \uC561\uC158\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
          whenToUseEn: "Use for persistent quick-trigger actions like compose or chat support."
        }
      ],
      variables: {
        primary: {
          name: "\uD504\uB77C\uC774\uBA38\uB9AC \uC561\uC158 (Primary)",
          $description: "\uB514\uC790\uC778 \uD14C\uB9C8\uC758 \uB300\uD45C \uBE0C\uB79C\uB4DC \uC561\uC158 \uC2DC\uC2A4\uD15C \uD1A0\uD070",
          variableRole: "primary",
          type: {
            id: "primary-cta",
            name: "\uC8FC\uC694 \uC2E4\uD589 (Primary CTA)",
            whenToUse: "\uD654\uBA74\uC5D0\uC11C \uC0AC\uC6A9\uC790\uAC00 \uBC18\uB4DC\uC2DC \uB3C4\uB2EC\uD574\uC57C \uD558\uB294 1\uC21C\uC704 \uD575\uC2EC \uC804\uD658 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uAC00\uC785 \uB4F1)\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            hoverBackground: {
              $value: "{theme.semantic.primary.hover}",
              targetVariable: "--atom-color-primary-hover"
            },
            textColor: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            borderRadius: {
              $value: "{palette.radius.sm}",
              targetVariable: "--atom-radius-sm"
            },
            paddingX: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            },
            paddingY: {
              $value: "{palette.spacing.2}",
              targetVariable: "--atom-space-2"
            }
          }
        },
        secondary: {
          name: "\uC138\uCEE8\uB354\uB9AC \uBCF4\uC870 (Secondary)",
          $description: "\uCDE8\uC18C, \uB2EB\uAE30 \uB4F1 \uBCF4\uC870 \uB3D9\uC791\uC5D0 \uC0AC\uC6A9\uD558\uB294 \uC911\uB9BD \uD1A4 \uC2DC\uC2A4\uD15C \uD1A0\uD070",
          variableRole: "secondary",
          type: {
            id: "secondary-action",
            name: "\uBCF4\uC870 \uB3D9\uC791 (Secondary Action)",
            whenToUse: "\uCDE8\uC18C, \uB2EB\uAE30, \uC774\uC804 \uB2E8\uACC4\uB85C \uB3CC\uC544\uAC00\uAE30 \uB4F1 \uC8FC\uC694 \uC561\uC158\uC744 \uBCF4\uC870\uD558\uB294 \uC0C1\uD669\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "secondary",
            label: "\uC138\uCEE8\uB354\uB9AC (Secondary)",
            meaning: "\uCDE8\uC18C, \uB2EB\uAE30, \uC774\uC804 \uB2E8\uACC4 \uB4F1 \uC0AC\uC6A9\uC790 \uC778\uD130\uB799\uC158\uC744 \uC9C0\uC6D0\uD558\uB418 \uC2DC\uAC01\uC801 \uBD80\uB2F4\uC744 \uC904\uC774\uB294 \uC911\uB9BD \uD1A4 \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{theme.semantic.secondary}",
              targetVariable: "--atom-color-secondary"
            },
            hoverBackground: {
              $value: "{theme.semantic.secondary.hover}",
              targetVariable: "--atom-color-secondary-hover"
            },
            textColor: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            borderColor: {
              $value: "{theme.semantic.secondary}",
              targetVariable: "--atom-color-secondary"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            paddingX: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            },
            paddingY: {
              $value: "{palette.spacing.2}",
              targetVariable: "--atom-space-2"
            }
          }
        },
        destructive: {
          name: "\uC704\uD5D8/\uC0AD\uC81C \uC2E4\uD589 (Destructive)",
          $description: "\uC601\uAD6C \uC0AD\uC81C, \uBCF5\uAD6C \uBD88\uAC00 \uC791\uC5C5\uC5D0 \uACBD\uACE0\uB97C \uC8FC\uB294 \uC704\uD5D8 \uC2DC\uC2A4\uD15C \uD1A0\uD070",
          variableRole: "danger",
          type: {
            id: "destructive-action",
            name: "\uC704\uD5D8/\uC0AD\uC81C \uC2E4\uD589 (Destructive Action)",
            whenToUse: "\uC601\uAD6C \uC0AD\uC81C, \uACC4\uC815 \uD0C8\uD1F4, \uBCF5\uAD6C \uBD88\uAC00\uB2A5\uD55C \uB370\uC774\uD130 \uD3D0\uAE30 \uB4F1 \uC704\uD5D8\uD558\uACE0 \uCE58\uBA85\uC801\uC778 \uC791\uC5C5\uC744 \uC2E4\uD589\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "danger",
            label: "\uC704\uD5D8/\uC5D0\uB7EC (Danger / Destructive)",
            meaning: "\uBE68\uAC15\uC740 \uC704\uD5D8! \uC601\uAD6C \uC0AD\uC81C, \uACC4\uC57D \uD574\uC9C0, \uBCF5\uAD6C \uBD88\uAC00 \uC791\uC5C5 \uB4F1 \uCE58\uBA85\uC801 \uACB0\uACFC\uB97C \uACBD\uACE0\uD558\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{theme.semantic.danger}",
              targetVariable: "--atom-color-danger"
            },
            hoverBackground: {
              $value: "{theme.semantic.danger.hover}",
              targetVariable: "--atom-color-danger-hover"
            },
            textColor: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{theme.semantic.danger}",
              targetVariable: "--atom-color-danger"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            paddingX: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            },
            paddingY: {
              $value: "{palette.spacing.2}",
              targetVariable: "--atom-space-2"
            }
          }
        },
        warning: {
          name: "\uC8FC\uC758/\uB300\uAE30 \uD658\uAE30 (Warning)",
          $description: "\uC8FC\uC758 \uD658\uAE30, \uBCF4\uB958 \uC0C1\uD0DC \uBCC0\uACBD\uC5D0 \uC0AC\uC6A9\uD558\uB294 \uACBD\uACE0 \uC2DC\uC2A4\uD15C \uD1A0\uD070",
          variableRole: "warning",
          type: {
            id: "caution-action",
            name: "\uC8FC\uC758 \uD658\uAE30 (Caution / Warning Action)",
            whenToUse: "\uBE44\uC6A9 \uBC1C\uC0DD \uACBD\uACE0, \uC124\uC815 \uC784\uC2DC \uC911\uB2E8, \uC8FC\uC758\uAC00 \uD544\uC694\uD55C \uC870\uAC74\uBD80 \uC2B9\uC778\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "warning",
            label: "\uC8FC\uC758/\uACBD\uACE0 (Warning)",
            meaning: "\uB178\uB791\uC740 \uACBD\uACE0! \uC8FC\uC758 \uD658\uAE30, \uB9CC\uB8CC \uC784\uBC15, \uB300\uAE30/\uBCF4\uB958 \uB4F1 \uC0AC\uC6A9\uC790\uC758 \uCD94\uAC00 \uD655\uC778\uC774 \uD544\uC694\uD55C \uC0C1\uD669\uC744 \uC54C\uB9AC\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{theme.semantic.warning}",
              targetVariable: "--atom-color-warning"
            },
            hoverBackground: {
              $value: "{theme.semantic.warning.hover}",
              targetVariable: "--atom-color-warning-hover"
            },
            textColor: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{theme.semantic.warning}",
              targetVariable: "--atom-color-warning"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            paddingX: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            },
            paddingY: {
              $value: "{palette.spacing.2}",
              targetVariable: "--atom-space-2"
            }
          }
        },
        success: {
          name: "\uC2B9\uC778/\uC131\uACF5 \uC644\uB8CC (Success)",
          $description: "\uC644\uB8CC, \uC2B9\uC778, \uAE0D\uC815\uC801 \uC561\uC158\uC5D0 \uC0AC\uC6A9\uD558\uB294 \uC131\uACF5 \uC2DC\uC2A4\uD15C \uD1A0\uD070",
          variableRole: "success",
          type: {
            id: "confirm-action",
            name: "\uC2B9\uC778/\uC644\uB8CC \uC2E4\uD589 (Confirm / Success Action)",
            whenToUse: "\uACB0\uC81C \uCD5C\uC885 \uC2B9\uC778, \uAC00\uC785 \uC644\uB8CC, \uBCC0\uACBD \uC0AC\uD56D \uD655\uC815 \uB4F1 \uAE0D\uC815\uC801 \uC561\uC158\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "success",
            label: "\uC131\uACF5/\uC644\uB8CC (Success)",
            meaning: "\uCD08\uB85D\uC740 \uC131\uACF5! \uACB0\uC81C \uC644\uB8CC, \uC815\uC0C1 \uAC00\uB3D9, \uB370\uC774\uD130 \uC800\uC7A5 \uC644\uB8CC \uB4F1 \uAE0D\uC815\uC801 \uACB0\uACFC\uB97C \uC2DC\uAC01\uD654\uD558\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{theme.semantic.success}",
              targetVariable: "--atom-color-success"
            },
            hoverBackground: {
              $value: "{theme.semantic.success.hover}",
              targetVariable: "--atom-color-success-hover"
            },
            textColor: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{theme.semantic.success}",
              targetVariable: "--atom-color-success"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            paddingX: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            },
            paddingY: {
              $value: "{palette.spacing.2}",
              targetVariable: "--atom-space-2"
            }
          }
        },
        info: {
          name: "\uC548\uB0B4/\uC815\uBCF4 \uACE0\uC9C0 (Info)",
          $description: "\uC2DC\uC2A4\uD15C \uC54C\uB9BC \uBC0F \uAC00\uC774\uB4DC\uC5D0 \uC0AC\uC6A9\uD558\uB294 \uC815\uBCF4 \uC2DC\uC2A4\uD15C \uD1A0\uD070",
          variableRole: "info",
          type: {
            id: "standard-action",
            name: "\uC678\uACFD\uC120 \uBCF4\uC870 \uC561\uC158 (Outline Action)",
            whenToUse: "\uD544\uD130 \uC5F4\uAE30, \uB2E4\uC6B4\uB85C\uB4DC \uB4F1 2\uCC28 \uC561\uC158\uC758 \uACBD\uACC4\uB97C \uAC00\uBCCD\uAC8C \uAC15\uC870\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "info",
            label: "\uC548\uB0B4/\uC815\uBCF4 (Info)",
            meaning: "\uD30C\uB791\uC740 \uC548\uB0B4! \uC77C\uBC18 \uB3C4\uC6C0\uB9D0, \uC2E0\uADDC \uAE30\uB2A5 \uBC30\uC9C0 \uB4F1 \uC2DC\uC2A4\uD15C \uC815\uBCF4 \uACE0\uC9C0\uB97C \uB098\uD0C0\uB0B4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.blue.500}",
              targetVariable: "--atom-palette-blue-500"
            },
            hoverBackground: {
              $value: "{palette.color.blue.600}",
              targetVariable: "--atom-palette-blue-600"
            },
            textColor: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{palette.color.blue.500}",
              targetVariable: "--atom-palette-blue-500"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            paddingX: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            },
            paddingY: {
              $value: "{palette.spacing.2}",
              targetVariable: "--atom-space-2"
            }
          }
        }
      }
    },
    badge: {
      name: "Badge (\uBC30\uC9C0)",
      category: "Feedback",
      $description: "\uC0C1\uD0DC\uAC12, \uCE74\uC6B4\uD2B8, \uCE74\uD14C\uACE0\uB9AC\uB97C \uC9C1\uAD00\uC801\uC73C\uB85C \uB098\uD0C0\uB0B4\uB294 \uCE69 \uCEF4\uD3EC\uB10C\uD2B8",
      sourceFile: "components/ui/Badge.tsx",
      properties: [
        {
          key: "background",
          label: "\uBC30\uACBD \uC0C9\uC0C1 (Background)",
          category: "color",
          defaultPaletteId: "--atom-palette-blue-50"
        },
        {
          key: "textColor",
          label: "\uD14D\uC2A4\uD2B8 \uC0C9\uC0C1 (Text Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-blue-600"
        },
        {
          key: "borderColor",
          label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-blue-50"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-full"
        },
        {
          key: "paddingX",
          label: "\uC88C\uC6B0 \uD328\uB529 (Padding X)",
          category: "spacing",
          defaultPaletteId: "--atom-space-2"
        },
        {
          key: "paddingY",
          label: "\uC0C1\uD558 \uD328\uB529 (Padding Y)",
          category: "spacing",
          defaultPaletteId: "--atom-space-1"
        }
      ],
      types: [
        {
          id: "solid",
          name: "Solid (\uCC44\uC6C0\uD615)",
          description: "\uC120\uBA85\uD55C \uBC30\uACBD\uC0C9\uC73C\uB85C \uC2DC\uC120\uC744 \uB044\uB294 \uACE0\uB300\uBE44 \uBC30\uC9C0",
          whenToUse: "\uC2E0\uADDC(New), \uAE34\uAE09 \uC54C\uB9BC \uB4F1 \uC989\uAC01\uC801\uC778 \uC8FC\uC758\uAC00 \uD544\uC694\uD55C \uACBD\uC6B0\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        active: {
          name: "\uD65C\uC131 \uC0C1\uD0DC \uBC30\uC9C0 (Active / Primary)",
          $description: "\uC2E0\uADDC \uAE30\uB2A5, \uC9C4\uD589 \uC911\uC778 \uC0C1\uD0DC\uB97C \uB098\uD0C0\uB0B4\uB294 \uC18C\uD504\uD2B8 \uBE14\uB8E8 \uD1A4",
          variableRole: "primary",
          type: {
            id: "info-tag",
            name: "\uCE74\uD14C\uACE0\uB9AC/\uB77C\uBCA8 \uD0DC\uADF8 (Category / Label Tag)",
            whenToUse: "\uD56D\uBAA9\uC758 \uCE74\uD14C\uACE0\uB9AC, \uBC84\uC804 \uD0DC\uADF8, \uC2E0\uADDC(New) \uC9C0\uD45C\uB97C \uAC04\uACB0\uD558\uAC8C \uD45C\uD604\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{theme.semantic.secondary}",
              targetVariable: "--atom-color-secondary"
            },
            textColor: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            borderColor: {
              $value: "{theme.semantic.primary.subtle}",
              targetVariable: "--atom-color-primary-subtle"
            },
            borderRadius: {
              $value: "{palette.radius.full}",
              targetVariable: "--atom-radius-full"
            },
            paddingX: {
              $value: "{palette.spacing.2}",
              targetVariable: "--atom-space-2"
            },
            paddingY: {
              $value: "{palette.spacing.1}",
              targetVariable: "--atom-space-1"
            }
          }
        },
        success: {
          name: "\uC131\uACF5 \uBC30\uC9C0 (Success)",
          $description: "\uACB0\uC81C \uC644\uB8CC, \uC2B9\uC778 \uC0C1\uD0DC\uB97C \uB098\uD0C0\uB0B4\uB294 \uC5D0\uBA54\uB784\uB4DC \uD1A4",
          variableRole: "success",
          type: {
            id: "success-status",
            name: "\uC815\uC0C1/\uC131\uACF5 \uC0C1\uD0DC (Active / Success)",
            whenToUse: "\uC11C\uBE44\uC2A4 \uD65C\uC131(Active), \uACB0\uC81C \uC644\uB8CC, \uC778\uC99D \uC131\uACF5 \uB4F1 \uC815\uC0C1 \uC6B4\uC601 \uC0C1\uD0DC\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "success",
            label: "\uC131\uACF5/\uC644\uB8CC (Success)",
            meaning: "\uCD08\uB85D\uC740 \uC131\uACF5! \uACB0\uC81C \uC644\uB8CC, \uC815\uC0C1 \uAC00\uB3D9, \uB370\uC774\uD130 \uC800\uC7A5 \uC644\uB8CC \uB4F1 \uAE0D\uC815\uC801 \uACB0\uACFC\uB97C \uC2DC\uAC01\uD654\uD558\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{theme.semantic.success.subtle}",
              targetVariable: "--atom-color-success-subtle"
            },
            textColor: {
              $value: "{theme.semantic.success}",
              targetVariable: "--atom-color-success"
            },
            borderColor: {
              $value: "{theme.semantic.success}",
              targetVariable: "--atom-color-success"
            },
            borderRadius: {
              $value: "{palette.radius.full}",
              targetVariable: "--atom-radius-full"
            },
            paddingX: {
              $value: "{palette.spacing.2}",
              targetVariable: "--atom-space-2"
            },
            paddingY: {
              $value: "{palette.spacing.1}",
              targetVariable: "--atom-space-1"
            }
          }
        },
        warning: {
          name: "\uC8FC\uC758 \uBC30\uC9C0 (Warning)",
          $description: "\uB9CC\uB8CC \uC784\uBC15, \uB300\uAE30 \uC0C1\uD0DC\uB97C \uB098\uD0C0\uB0B4\uB294 \uC570\uBC84 \uD1A4",
          variableRole: "warning",
          type: {
            id: "pending-status",
            name: "\uAC80\uD1A0/\uB300\uAE30 \uC0C1\uD0DC (Warning / Pending)",
            whenToUse: "\uC2B9\uC778 \uB300\uAE30 \uC911, \uAC80\uD1A0 \uD544\uC694, \uC794\uC5EC \uC77C\uC218 \uC784\uBC15 \uB4F1 \uC8FC\uC758\uB97C \uC694\uAD6C\uD558\uB294 \uC0C1\uD669\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "warning",
            label: "\uC8FC\uC758/\uACBD\uACE0 (Warning)",
            meaning: "\uB178\uB791\uC740 \uACBD\uACE0! \uC8FC\uC758 \uD658\uAE30, \uB9CC\uB8CC \uC784\uBC15, \uB300\uAE30/\uBCF4\uB958 \uB4F1 \uC0AC\uC6A9\uC790\uC758 \uCD94\uAC00 \uD655\uC778\uC774 \uD544\uC694\uD55C \uC0C1\uD669\uC744 \uC54C\uB9AC\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{theme.semantic.warning.subtle}",
              targetVariable: "--atom-color-warning-subtle"
            },
            textColor: {
              $value: "{theme.semantic.warning}",
              targetVariable: "--atom-color-warning"
            },
            borderColor: {
              $value: "{theme.semantic.warning}",
              targetVariable: "--atom-color-warning"
            },
            borderRadius: {
              $value: "{palette.radius.full}",
              targetVariable: "--atom-radius-full"
            },
            paddingX: {
              $value: "{palette.spacing.2}",
              targetVariable: "--atom-space-2"
            },
            paddingY: {
              $value: "{palette.spacing.1}",
              targetVariable: "--atom-space-1"
            }
          }
        },
        destructive: {
          name: "\uC704\uD5D8/\uC5D0\uB7EC \uBC30\uC9C0 (Destructive / Danger)",
          $description: "\uC624\uB958, \uC2E4\uD328, \uC704\uD5D8 \uC0C1\uD0DC\uB97C \uB098\uD0C0\uB0B4\uB294 \uB85C\uC988/\uB808\uB4DC \uD1A4 \uBC30\uC9C0",
          variableRole: "danger",
          type: {
            id: "error-status",
            name: "\uC5D0\uB7EC/\uC704\uD5D8 \uC0C1\uD0DC (Error Status)",
            whenToUse: "\uC11C\uBE44\uC2A4 \uC7A5\uC560, \uACB0\uC81C \uC2E4\uD328, \uC720\uD6A8\uAE30\uAC04 \uB9CC\uB8CC \uB4F1 \uAE34\uAE09 \uC870\uCE58\uAC00 \uD544\uC694\uD55C \uC0C1\uD669\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "danger",
            label: "\uC704\uD5D8/\uC5D0\uB7EC (Danger / Destructive)",
            meaning: "\uBE68\uAC15\uC740 \uC704\uD5D8! \uC601\uAD6C \uC0AD\uC81C, \uACC4\uC57D \uD574\uC9C0, \uBCF5\uAD6C \uBD88\uAC00 \uC791\uC5C5 \uB4F1 \uCE58\uBA85\uC801 \uACB0\uACFC\uB97C \uACBD\uACE0\uD558\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{theme.semantic.danger.subtle}",
              targetVariable: "--atom-color-danger-subtle"
            },
            textColor: {
              $value: "{theme.semantic.danger}",
              targetVariable: "--atom-color-danger"
            },
            borderColor: {
              $value: "{theme.semantic.danger}",
              targetVariable: "--atom-color-danger"
            },
            borderRadius: {
              $value: "{palette.radius.full}",
              targetVariable: "--atom-radius-full"
            },
            paddingX: {
              $value: "{palette.spacing.2}",
              targetVariable: "--atom-space-2"
            },
            paddingY: {
              $value: "{palette.spacing.1}",
              targetVariable: "--atom-space-1"
            }
          }
        },
        "sharp-neutral": {
          name: "\uC0E4\uD504 \uB274\uD2B8\uB7F4 (Sharp Neutral)",
          $description: "\uBC84\uC804 \uC815\uBCF4, \uCF54\uB4DC \uD0DC\uADF8 \uB4F1\uC5D0 \uC4F0\uC774\uB294 \uAC01\uC9C4 \uB77C\uC6B4\uB529 \uBC30\uC9C0",
          variableRole: "primary",
          type: {
            id: "info-tag",
            name: "\uCE74\uD14C\uACE0\uB9AC/\uB77C\uBCA8 \uD0DC\uADF8 (Category / Label Tag)",
            whenToUse: "\uD56D\uBAA9\uC758 \uCE74\uD14C\uACE0\uB9AC, \uBC84\uC804 \uD0DC\uADF8, \uC2E0\uADDC(New) \uC9C0\uD45C\uB97C \uAC04\uACB0\uD558\uAC8C \uD45C\uD604\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.gray.100}",
              targetVariable: "--atom-palette-gray-100"
            },
            textColor: {
              $value: "{palette.color.gray.700}",
              targetVariable: "--atom-palette-gray-700"
            },
            borderColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            borderRadius: {
              $value: "{palette.radius.sm}",
              targetVariable: "--atom-radius-sm"
            },
            paddingX: {
              $value: "{palette.spacing.2}",
              targetVariable: "--atom-space-2"
            },
            paddingY: {
              $value: "{palette.spacing.1}",
              targetVariable: "--atom-space-1"
            }
          }
        }
      }
    },
    card: {
      name: "Card (\uCE74\uB4DC)",
      category: "Layout",
      $description: "\uCF58\uD150\uCE20\uB97C \uB17C\uB9AC\uC801 \uBE14\uB85D\uC73C\uB85C \uBB36\uC5B4\uC8FC\uB294 \uAE30\uBCF8 \uCEE8\uD14C\uC774\uB108 \uD45C\uBA74",
      sourceFile: "components/ui/Card.tsx",
      properties: [
        {
          key: "background",
          label: "\uBC30\uACBD \uC0C9\uC0C1 (Background)",
          category: "color",
          defaultPaletteId: "--atom-palette-white"
        },
        {
          key: "borderColor",
          label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-200"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-lg"
        },
        {
          key: "padding",
          label: "\uB0B4\uBD80 \uC5EC\uBC31 (Padding)",
          category: "spacing",
          defaultPaletteId: "--atom-space-4"
        }
      ],
      types: [
        {
          id: "outlined",
          name: "Outlined (\uC678\uACFD\uC120 \uD14C\uB450\uB9AC\uD615)",
          description: "\uC740\uC740\uD55C 1px \uD14C\uB450\uB9AC\uB85C \uCF58\uD150\uCE20 \uC601\uC5ED\uC744 \uC815\uAC08\uD558\uAC8C \uAD6C\uD68D\uD558\uB294 \uAE30\uBCF8 \uCE74\uB4DC",
          whenToUse: "\uB300\uC2DC\uBCF4\uB4DC \uC704\uC82F, \uADF8\uB9AC\uB4DC \uBAA9\uB85D \uB4F1 \uC815\uB3C8\uB41C \uAD6C\uC870\uC801 \uC815\uBCF4 \uD45C\uC2DC\uC5D0 \uC801\uD569\uD569\uB2C8\uB2E4."
        },
        {
          id: "elevated",
          name: "Elevated (\uADF8\uB9BC\uC790 \uBD80\uAC01\uD615)",
          description: "\uBD80\uB4DC\uB7EC\uC6B4 \uC785\uCCB4 \uC74C\uC601\uC744 \uD1B5\uD574 \uBC14\uB2E5\uBA74\uACFC \uBD84\uB9AC\uB418\uB294 \uD50C\uB85C\uD305 \uCE74\uB4DC",
          whenToUse: "\uCD94\uCC9C \uC694\uAE08\uC81C, \uD074\uB9AD \uAC00\uB2A5\uD55C \uC778\uD130\uB799\uD2F0\uBE0C \uCE74\uB4DC \uB4F1 \uC2DC\uAC01\uC801 \uBAB0\uC785\uC774 \uD544\uC694\uD55C \uACF3\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "flat",
          name: "Flat (\uD3C9\uBA74 \uBC30\uACBD\uD615)",
          description: "\uD14C\uB450\uB9AC \uC5C6\uC774 \uC740\uC740\uD55C \uBCF4\uC870 \uBC30\uACBD\uC0C9\uC73C\uB85C\uB9CC \uC601\uC5ED\uC744 \uAD6C\uBD84\uD558\uB294 \uBBF8\uB2C8\uBA40 \uCE74\uB4DC",
          whenToUse: "\uBC30\uACBD\uC774 \uBCF5\uC7A1\uD558\uC9C0 \uC54A\uC740 \uAE54\uB054\uD55C \uD654\uBA74\uC5D0\uC11C \uAC00\uBCBC\uC6B4 \uADF8\uB8F9\uD551\uC5D0 \uC801\uD569\uD569\uB2C8\uB2E4."
        },
        {
          id: "accent-border",
          name: "Accent-Border (\uAC15\uC870 \uB77C\uC778\uD615)",
          description: "\uC0C1\uB2E8\uC774\uB098 \uC88C\uCE21\uC5D0 \uBE0C\uB79C\uB4DC \uC561\uC13C\uD2B8 \uCEEC\uB7EC \uBC14\uAC00 \uB4E4\uC5B4\uAC04 \uC0C1\uD0DC \uAC15\uC870\uD615 \uCE74\uB4DC",
          whenToUse: "\uACF5\uC9C0\uC0AC\uD56D, \uACBD\uACE0 \uCE74\uB4DC, \uD504\uB9AC\uBBF8\uC5C4 \uD61C\uD0DD \uCE74\uB4DC \uB4F1 \uD2B9\uC815 \uC0C1\uD0DC\uB098 \uB4F1\uAE09\uC744 \uAC15\uC870\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        elevated: {
          name: "\uAE30\uBCF8 \uBCF4\uB354 \uCE74\uB4DC (Default Bordered)",
          $description: "\uC740\uC740\uD55C \uD14C\uB450\uB9AC\uC640 \uC5EC\uBC31\uC744 \uAC00\uC9C4 \uD45C\uC900 \uCF58\uD150\uCE20 \uCE74\uB4DC",
          variableRole: "primary",
          type: {
            id: "card-elevated",
            name: "\uAE30\uBCF8 \uBCF4\uB354 \uCE74\uB4DC (Default Bordered)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 elevated \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            borderRadius: {
              $value: "{palette.radius.lg}",
              targetVariable: "--atom-radius-lg"
            },
            padding: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            }
          }
        },
        "surface-muted": {
          name: "\uC18C\uD504\uD2B8 \uC11C\uD53C\uC2A4 \uCE74\uB4DC (Muted Surface)",
          $description: "\uBCF4\uB354 \uC5C6\uC774 \uC11C\uD53C\uC2A4 \uBC30\uACBD\uC0C9\uB9CC\uC73C\uB85C \uC601\uC5ED\uC744 \uAD6C\uBD84\uD558\uB294 \uCE74\uB4DC",
          variableRole: "primary",
          type: {
            id: "card-surface-muted",
            name: "\uC18C\uD504\uD2B8 \uC11C\uD53C\uC2A4 \uCE74\uB4DC (Muted Surface)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 surface-muted \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.gray.50}",
              targetVariable: "--atom-palette-gray-50"
            },
            borderColor: {
              $value: "{palette.color.gray.100}",
              targetVariable: "--atom-palette-gray-100"
            },
            borderRadius: {
              $value: "{palette.radius.xl}",
              targetVariable: "--atom-radius-xl"
            },
            padding: {
              $value: "{palette.spacing.6}",
              targetVariable: "--atom-space-6"
            }
          }
        },
        "accent-brand": {
          name: "\uBE0C\uB79C\uB4DC \uD558\uC774\uB77C\uC774\uD2B8 \uCE74\uB4DC (Brand Highlight)",
          $description: "\uCD94\uCC9C \uC694\uAE08\uC81C, \uAC15\uC870 \uC139\uC158\uC5D0 \uC4F0\uC774\uB294 \uBE14\uB8E8 \uD2F4\uD2B8 \uCE74\uB4DC",
          variableRole: "primary",
          type: {
            id: "card-accent-brand",
            name: "\uBE0C\uB79C\uB4DC \uD558\uC774\uB77C\uC774\uD2B8 \uCE74\uB4DC (Brand Highlight)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 accent-brand \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.blue.50}",
              targetVariable: "--atom-palette-blue-50"
            },
            borderColor: {
              $value: "{palette.color.blue.500}",
              targetVariable: "--atom-palette-blue-500"
            },
            borderRadius: {
              $value: "{palette.radius.lg}",
              targetVariable: "--atom-radius-lg"
            },
            padding: {
              $value: "{palette.spacing.6}",
              targetVariable: "--atom-space-6"
            }
          }
        }
      }
    },
    input: {
      name: "Input (\uC785\uB825 \uD544\uB4DC)",
      category: "Form",
      $description: "\uD14D\uC2A4\uD2B8 \uC785\uB825\uC744 \uC218\uC9D1\uD558\uB294 \uD45C\uC900 \uD3FC \uCEE8\uD2B8\uB864",
      sourceFile: "components/ui/Input.tsx",
      properties: [
        {
          key: "background",
          label: "\uBC30\uACBD \uC0C9\uC0C1 (Background)",
          category: "color",
          defaultPaletteId: "--atom-palette-white"
        },
        {
          key: "borderColor",
          label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-300"
        },
        {
          key: "focusBorderColor",
          label: "\uD3EC\uCEE4\uC2A4 \uD14C\uB450\uB9AC (Focus Border)",
          category: "color",
          defaultPaletteId: "--atom-palette-blue-500"
        },
        {
          key: "textColor",
          label: "\uD14D\uC2A4\uD2B8 \uC0C9\uC0C1 (Text Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-900"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-md"
        },
        {
          key: "paddingX",
          label: "\uC88C\uC6B0 \uD328\uB529 (Padding X)",
          category: "spacing",
          defaultPaletteId: "--atom-space-3"
        },
        {
          key: "paddingY",
          label: "\uC0C1\uD558 \uD328\uB529 (Padding Y)",
          category: "spacing",
          defaultPaletteId: "--atom-space-2"
        }
      ],
      types: [
        {
          id: "outlined",
          name: "Outlined (\uD14C\uB450\uB9AC\uD615)",
          description: "1px \uC678\uACFD\uC120\uC73C\uB85C \uC785\uB825 \uD544\uB4DC\uC758 \uACBD\uACC4\uB97C \uBA85\uD655\uD788 \uC804\uB2EC\uD558\uB294 \uD45C\uC900 \uC778\uD48B",
          whenToUse: "\uB300\uBD80\uBD84\uC758 \uC6F9 \uD3FC, \uD68C\uC6D0\uAC00\uC785, \uACB0\uC81C \uB4F1 \uC2E0\uB8B0\uB3C4 \uB192\uC740 \uC785\uB825 \uC591\uC2DD\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "filled",
          name: "Filled (\uBC30\uACBD \uCC44\uC6C0\uD615)",
          description: "\uC740\uC740\uD55C \uD68C\uC0C9 \uBC30\uACBD\uC73C\uB85C \uD130\uCE58 \uC601\uC5ED\uC744 \uC9C1\uAD00\uC801\uC73C\uB85C \uBCF4\uC5EC\uC8FC\uB294 \uBAA8\uBC14\uC77C \uCE5C\uD654\uD615 \uC778\uD48B",
          whenToUse: "\uBAA8\uBC14\uC77C \uBDF0\uD3EC\uD2B8, \uBE60\uB978 \uD14D\uC2A4\uD2B8 \uC785\uB825\uCC3D \uB4F1\uC5D0 \uC801\uD569\uD569\uB2C8\uB2E4."
        },
        {
          id: "underlined",
          name: "Underlined (\uBC11\uC904\uD615)",
          description: "\uD558\uB2E8\uC5D0\uB9CC 1px \uACBD\uACC4\uC120\uC774 \uC788\uB294 \uBBF8\uB2C8\uBA40 \uD14D\uC2A4\uD2B8 \uC778\uD48B",
          whenToUse: "\uB514\uC790\uC778 \uC704\uC8FC\uC758 \uB7ED\uC154\uB9AC \uCEE4\uBA38\uC2A4\uB098 \uAC00\uBCBC\uC6B4 \uC778\uB77C\uC778 \uD3B8\uC9D1\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        standard: {
          name: "\uD45C\uC900 \uD3FC \uC778\uD48B (Standard Form)",
          $description: "\uC77C\uBC18\uC801\uC778 \uC591\uC2DD \uC785\uB825\uC5D0 \uCD5C\uC801\uD654\uB41C \uD14C\uB450\uB9AC \uC778\uD48B",
          variableRole: "primary",
          type: {
            id: "default-input",
            name: "\uD45C\uC900 \uD14D\uC2A4\uD2B8 \uC785\uB825 (Standard Field)",
            whenToUse: "\uC77C\uBC18\uC801\uC778 \uD14D\uC2A4\uD2B8, \uC774\uBA54\uC77C, \uAC80\uC0C9\uC5B4, \uC22B\uC790 \uB4F1\uC758 \uB370\uC774\uD130\uB97C \uC785\uB825\uBC1B\uB294 \uC0C1\uD669\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{palette.color.gray.300}",
              targetVariable: "--atom-palette-gray-300"
            },
            focusBorderColor: {
              $value: "{palette.color.blue.500}",
              targetVariable: "--atom-palette-blue-500"
            },
            textColor: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            paddingX: {
              $value: "{palette.spacing.3}",
              targetVariable: "--atom-space-3"
            },
            paddingY: {
              $value: "{palette.spacing.2}",
              targetVariable: "--atom-space-2"
            }
          }
        },
        "pill-search": {
          name: "\uAC80\uC0C9\uC6A9 \uC54C\uC57D \uC778\uD48B (Pill Search)",
          $description: "\uAC80\uC0C9 \uBC14\uB098 \uB0B4\uBE44\uAC8C\uC774\uC158 \uD544\uD130\uC5D0 \uC801\uD569\uD55C \uB465\uADFC \uC778\uD48B",
          variableRole: "primary",
          type: {
            id: "default-input",
            name: "\uD45C\uC900 \uD14D\uC2A4\uD2B8 \uC785\uB825 (Standard Field)",
            whenToUse: "\uC77C\uBC18\uC801\uC778 \uD14D\uC2A4\uD2B8, \uC774\uBA54\uC77C, \uAC80\uC0C9\uC5B4, \uC22B\uC790 \uB4F1\uC758 \uB370\uC774\uD130\uB97C \uC785\uB825\uBC1B\uB294 \uC0C1\uD669\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.gray.100}",
              targetVariable: "--atom-palette-gray-100"
            },
            borderColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            focusBorderColor: {
              $value: "{palette.color.blue.500}",
              targetVariable: "--atom-palette-blue-500"
            },
            textColor: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            borderRadius: {
              $value: "{palette.radius.full}",
              targetVariable: "--atom-radius-full"
            },
            paddingX: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            },
            paddingY: {
              $value: "{palette.spacing.2}",
              targetVariable: "--atom-space-2"
            }
          }
        }
      }
    },
    textarea: {
      name: "Textarea (\uB2E4\uC911\uD589 \uC785\uB825)",
      category: "Form",
      $description: "\uC5EC\uB7EC \uC904\uC758 \uD14D\uC2A4\uD2B8 \uBCF8\uBB38\uC774\uB098 \uD53C\uB4DC\uBC31\uC744 \uC785\uB825\uBC1B\uB294 \uC601\uC5ED",
      sourceFile: "components/ui/Textarea.tsx",
      properties: [
        {
          key: "background",
          label: "\uBC30\uACBD \uC0C9\uC0C1 (Background)",
          category: "color",
          defaultPaletteId: "--atom-palette-white"
        },
        {
          key: "borderColor",
          label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-300"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-md"
        },
        {
          key: "padding",
          label: "\uB0B4\uBD80 \uC5EC\uBC31 (Padding)",
          category: "spacing",
          defaultPaletteId: "--atom-space-3"
        }
      ],
      types: [
        {
          id: "default-type",
          name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
          description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "outlined-type",
          name: "Outlined (\uC678\uACFD\uC120\uD615)",
          description: "\uD14C\uB450\uB9AC\uB97C \uC911\uC2EC\uC73C\uB85C \uAC00\uBCCD\uAC8C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uBCF4\uC870 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC8FC\uBCC0 \uCF58\uD150\uCE20\uC640\uC758 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uC904\uC774\uACE0 \uC2F6\uC744 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        standard: {
          name: "\uD45C\uC900 \uD14D\uC2A4\uD2B8\uC5D0\uC5B4\uB9AC\uC5B4 (Standard)",
          $description: "\uAE30\uBCF8 8px \uB77C\uC6B4\uB529 \uB2E4\uC911\uD589 \uD3FC \uD544\uB4DC",
          variableRole: "primary",
          type: {
            id: "default-input",
            name: "\uD45C\uC900 \uD14D\uC2A4\uD2B8 \uC785\uB825 (Standard Field)",
            whenToUse: "\uC77C\uBC18\uC801\uC778 \uD14D\uC2A4\uD2B8, \uC774\uBA54\uC77C, \uAC80\uC0C9\uC5B4, \uC22B\uC790 \uB4F1\uC758 \uB370\uC774\uD130\uB97C \uC785\uB825\uBC1B\uB294 \uC0C1\uD669\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{palette.color.gray.300}",
              targetVariable: "--atom-palette-gray-300"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            padding: {
              $value: "{palette.spacing.3}",
              targetVariable: "--atom-space-3"
            }
          }
        }
      }
    },
    switch: {
      name: "Switch (\uD1A0\uAE00 \uC2A4\uC704\uCE58)",
      category: "Form",
      $description: "\uC628/\uC624\uD504 \uBC14\uC774\uB108\uB9AC \uC124\uC815\uC744 \uC989\uC2DC \uBCC0\uACBD\uD558\uB294 \uC2A4\uC704\uCE58",
      sourceFile: "components/ui/Switch.tsx",
      properties: [
        {
          key: "activeBackground",
          label: "\uD65C\uC131 \uBC30\uACBD (Active BG)",
          category: "color",
          defaultPaletteId: "--atom-palette-blue-500"
        },
        {
          key: "inactiveBackground",
          label: "\uBE44\uD65C\uC131 \uBC30\uACBD (Inactive BG)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-200"
        },
        {
          key: "thumbColor",
          label: "\uC6D0\uD615 \uC190\uC7A1\uC774 \uC0C9\uC0C1 (Thumb Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-white"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-full"
        }
      ],
      types: [
        {
          id: "default-type",
          name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
          description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "outlined-type",
          name: "Outlined (\uC678\uACFD\uC120\uD615)",
          description: "\uD14C\uB450\uB9AC\uB97C \uC911\uC2EC\uC73C\uB85C \uAC00\uBCCD\uAC8C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uBCF4\uC870 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC8FC\uBCC0 \uCF58\uD150\uCE20\uC640\uC758 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uC904\uC774\uACE0 \uC2F6\uC744 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        brand: {
          name: "\uBE0C\uB79C\uB4DC \uC2A4\uC704\uCE58 (Brand Primary)",
          $description: "\uC2DC\uADF8\uB2C8\uCC98 \uBE14\uB8E8 \uD1A0\uAE00",
          variableRole: "primary",
          type: {
            id: "switch-brand",
            name: "\uBE0C\uB79C\uB4DC \uC2A4\uC704\uCE58 (Brand Primary)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 brand \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            activeBackground: {
              $value: "{palette.color.blue.500}",
              targetVariable: "--atom-palette-blue-500"
            },
            inactiveBackground: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            thumbColor: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderRadius: {
              $value: "{palette.radius.full}",
              targetVariable: "--atom-radius-full"
            }
          }
        },
        emerald: {
          name: "\uC5D0\uCF54 \uC5D0\uBA54\uB784\uB4DC \uC2A4\uC704\uCE58 (Emerald Active)",
          $description: "\uC790\uC5F0\uC2A4\uB7EC\uC6B4 \uC131\uACF5 \uAC10\uC131\uC758 \uB179\uC0C9 \uD1A0\uAE00",
          variableRole: "success",
          type: {
            id: "switch-emerald",
            name: "\uC5D0\uCF54 \uC5D0\uBA54\uB784\uB4DC \uC2A4\uC704\uCE58 (Emerald Active)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 emerald \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "success",
            label: "\uC131\uACF5/\uC644\uB8CC (Success)",
            meaning: "\uCD08\uB85D\uC740 \uC131\uACF5! \uACB0\uC81C \uC644\uB8CC, \uC815\uC0C1 \uAC00\uB3D9, \uB370\uC774\uD130 \uC800\uC7A5 \uC644\uB8CC \uB4F1 \uAE0D\uC815\uC801 \uACB0\uACFC\uB97C \uC2DC\uAC01\uD654\uD558\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            activeBackground: {
              $value: "{palette.color.emerald.500}",
              targetVariable: "--atom-palette-emerald-500"
            },
            inactiveBackground: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            thumbColor: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderRadius: {
              $value: "{palette.radius.full}",
              targetVariable: "--atom-radius-full"
            }
          }
        }
      }
    },
    tabs: {
      name: "Tabs (\uD0ED \uB124\uBE44\uAC8C\uC774\uC158)",
      category: "Navigation",
      $description: "\uB3D9\uC77C \uD654\uBA74 \uB0B4\uC5D0\uC11C \uC5F0\uAD00\uB41C \uBDF0\uB97C \uC804\uD658\uD558\uB294 \uD0ED \uBC14",
      sourceFile: "components/ui/Tabs.tsx",
      properties: [
        {
          key: "activeIndicator",
          label: "\uD65C\uC131 \uC778\uB514\uCF00\uC774\uD130 (Active Line/BG)",
          category: "color",
          defaultPaletteId: "--atom-palette-blue-500"
        },
        {
          key: "activeText",
          label: "\uD65C\uC131 \uD14D\uC2A4\uD2B8 (Active Text)",
          category: "color",
          defaultPaletteId: "--atom-palette-blue-500"
        },
        {
          key: "inactiveText",
          label: "\uBE44\uD65C\uC131 \uD14D\uC2A4\uD2B8 (Inactive Text)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-700"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-md"
        }
      ],
      types: [
        {
          id: "default-type",
          name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
          description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        underlined: {
          name: "\uC5B8\uB354\uB77C\uC778 \uD0ED (Underlined)",
          $description: "\uD558\uB2E8 \uACBD\uACC4\uC120 \uC778\uB514\uCF00\uC774\uD130\uAC00 \uB530\uB77C\uB2E4\uB2C8\uB294 \uD074\uB798\uC2DD \uD0ED",
          variableRole: "primary",
          type: {
            id: "tabs-underlined",
            name: "\uC5B8\uB354\uB77C\uC778 \uD0ED (Underlined)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 underlined \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            activeIndicator: {
              $value: "{palette.color.blue.500}",
              targetVariable: "--atom-palette-blue-500"
            },
            activeText: {
              $value: "{palette.color.blue.500}",
              targetVariable: "--atom-palette-blue-500"
            },
            inactiveText: {
              $value: "{palette.color.gray.700}",
              targetVariable: "--atom-palette-gray-700"
            },
            borderRadius: {
              $value: "{palette.radius.none}",
              targetVariable: "--atom-radius-none"
            }
          }
        },
        pills: {
          name: "\uC54C\uC57D \uC138\uADF8\uBA3C\uD2B8 \uD0ED (Pill Segments)",
          $description: "\uBC15\uC2A4 \uBC30\uACBD\uC774 \uD65C\uC131\uD654\uB418\uB294 \uBAA8\uB358 \uC138\uADF8\uBA3C\uD2B8 \uCEE8\uD2B8\uB864",
          variableRole: "primary",
          type: {
            id: "tabs-pills",
            name: "\uC54C\uC57D \uC138\uADF8\uBA3C\uD2B8 \uD0ED (Pill Segments)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 pills \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            activeIndicator: {
              $value: "{palette.color.blue.500}",
              targetVariable: "--atom-palette-blue-500"
            },
            activeText: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            inactiveText: {
              $value: "{palette.color.gray.700}",
              targetVariable: "--atom-palette-gray-700"
            },
            borderRadius: {
              $value: "{palette.radius.full}",
              targetVariable: "--atom-radius-full"
            }
          }
        }
      }
    },
    table: {
      name: "Table (\uB370\uC774\uD130 \uD14C\uC774\uBE14)",
      category: "Data",
      $description: "\uD589\uACFC \uC5F4 \uAD6C\uC870\uB85C \uBC29\uB300\uD55C \uB370\uC774\uD130\uB97C \uCCB4\uACC4\uD654\uD558\uC5EC \uBCF4\uC5EC\uC8FC\uB294 \uD14C\uC774\uBE14",
      sourceFile: "components/ui/Table.tsx",
      properties: [
        {
          key: "headerBackground",
          label: "\uD5E4\uB354 \uBC30\uACBD (Header BG)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-50"
        },
        {
          key: "borderColor",
          label: "\uAD6C\uBD84\uC120 (Border Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-200"
        },
        {
          key: "borderRadius",
          label: "\uC678\uACFD \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-lg"
        },
        {
          key: "cellPadding",
          label: "\uC140 \uB0B4\uBD80 \uC5EC\uBC31 (Cell Padding)",
          category: "spacing",
          defaultPaletteId: "--atom-space-3"
        }
      ],
      types: [
        {
          id: "default-type",
          name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
          description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        standard: {
          name: "\uAE30\uBCF8 \uBCF4\uB354 \uD14C\uC774\uBE14 (Bordered)",
          $description: "\uC740\uC740\uD55C \uD14C\uB450\uB9AC\uC640 \uAE54\uB054\uD55C \uD5E4\uB354\uB97C \uAC16\uCD98 \uAE30\uBCF8 \uD14C\uC774\uBE14",
          variableRole: "primary",
          type: {
            id: "table-standard",
            name: "\uAE30\uBCF8 \uBCF4\uB354 \uD14C\uC774\uBE14 (Bordered)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 standard \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            headerBackground: {
              $value: "{palette.color.gray.50}",
              targetVariable: "--atom-palette-gray-50"
            },
            borderColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            borderRadius: {
              $value: "{palette.radius.lg}",
              targetVariable: "--atom-radius-lg"
            },
            cellPadding: {
              $value: "{palette.spacing.3}",
              targetVariable: "--atom-space-3"
            }
          }
        }
      }
    },
    modal: {
      name: "Modal (\uBAA8\uB2EC \uB2E4\uC774\uC5BC\uB85C\uADF8)",
      category: "Feedback",
      $description: "\uC911\uC694 \uD655\uC778 \uBC0F \uC791\uC5C5 \uD3EC\uCEE4\uC2A4\uB97C \uC704\uD55C \uB808\uC774\uC5B4 \uC624\uBC84\uB808\uC774",
      sourceFile: "components/ui/Modal.tsx",
      properties: [
        {
          key: "background",
          label: "\uBC30\uACBD \uC0C9\uC0C1 (Background)",
          category: "color",
          defaultPaletteId: "--atom-palette-white"
        },
        {
          key: "borderColor",
          label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-200"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-xl"
        },
        {
          key: "padding",
          label: "\uB0B4\uBD80 \uC5EC\uBC31 (Padding)",
          category: "spacing",
          defaultPaletteId: "--atom-space-6"
        }
      ],
      types: [
        {
          id: "default-type",
          name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
          description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "outlined-type",
          name: "Outlined (\uC678\uACFD\uC120\uD615)",
          description: "\uD14C\uB450\uB9AC\uB97C \uC911\uC2EC\uC73C\uB85C \uAC00\uBCCD\uAC8C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uBCF4\uC870 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC8FC\uBCC0 \uCF58\uD150\uCE20\uC640\uC758 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uC904\uC774\uACE0 \uC2F6\uC744 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        standard: {
          name: "\uD45C\uC900 \uB300\uD654 \uC0C1\uC790 (Standard Dialog)",
          $description: "16px \uBCFC\uB4DC \uB77C\uC6B4\uB529\uACFC 24px \uD328\uB529\uC774 \uC801\uC6A9\uB41C \uC815\uD615\uD654\uB41C \uBAA8\uB2EC",
          variableRole: "primary",
          type: {
            id: "modal-standard",
            name: "\uD45C\uC900 \uB300\uD654 \uC0C1\uC790 (Standard Dialog)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 standard \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            borderRadius: {
              $value: "{palette.radius.xl}",
              targetVariable: "--atom-radius-xl"
            },
            padding: {
              $value: "{palette.spacing.6}",
              targetVariable: "--atom-space-6"
            }
          }
        }
      }
    },
    avatar: {
      name: "Avatar (\uD504\uB85C\uD544 \uC544\uBC14\uD0C0)",
      category: "Data",
      $description: "\uC0AC\uC6A9\uC790 \uD504\uB85C\uD544 \uC774\uBBF8\uC9C0\uB098 \uC774\uB2C8\uC15C\uC744 \uB098\uD0C0\uB0B4\uB294 \uC6D0\uD615 \uCEF4\uD3EC\uB10C\uD2B8",
      sourceFile: "components/ui/Avatar.tsx",
      properties: [
        {
          key: "background",
          label: "\uBC30\uACBD \uC0C9\uC0C1 (Background)",
          category: "color",
          defaultPaletteId: "--atom-palette-blue-50"
        },
        {
          key: "textColor",
          label: "\uC774\uB2C8\uC15C \uD14D\uC2A4\uD2B8 (Text Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-blue-600"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-full"
        }
      ],
      types: [
        {
          id: "default-type",
          name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
          description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "outlined-type",
          name: "Outlined (\uC678\uACFD\uC120\uD615)",
          description: "\uD14C\uB450\uB9AC\uB97C \uC911\uC2EC\uC73C\uB85C \uAC00\uBCCD\uAC8C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uBCF4\uC870 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC8FC\uBCC0 \uCF58\uD150\uCE20\uC640\uC758 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uC904\uC774\uACE0 \uC2F6\uC744 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        circle: {
          name: "\uC6D0\uD615 \uC544\uBC14\uD0C0 (Circle)",
          $description: "\uC644\uC804 \uC6D0\uD615 \uD504\uB85C\uD544",
          variableRole: "primary",
          type: {
            id: "avatar-circle",
            name: "\uC6D0\uD615 \uC544\uBC14\uD0C0 (Circle)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 circle \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.blue.50}",
              targetVariable: "--atom-palette-blue-50"
            },
            textColor: {
              $value: "{palette.color.blue.600}",
              targetVariable: "--atom-palette-blue-600"
            },
            borderRadius: {
              $value: "{palette.radius.full}",
              targetVariable: "--atom-radius-full"
            }
          }
        },
        "rounded-square": {
          name: "\uC2A4\uD018\uC5B4\uB4DC \uC544\uBC14\uD0C0 (Squircle)",
          $description: "\uBD80\uB4DC\uB7EC\uC6B4 \uC0AC\uAC01 \uACE1\uB960\uC758 \uBAA8\uB358 \uC544\uBC14\uD0C0",
          variableRole: "primary",
          type: {
            id: "avatar-rounded-square",
            name: "\uC2A4\uD018\uC5B4\uB4DC \uC544\uBC14\uD0C0 (Squircle)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 rounded-square \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.purple.50}",
              targetVariable: "--atom-palette-purple-50"
            },
            textColor: {
              $value: "{palette.color.purple.500}",
              targetVariable: "--atom-palette-purple-500"
            },
            borderRadius: {
              $value: "{palette.radius.lg}",
              targetVariable: "--atom-radius-lg"
            }
          }
        }
      }
    },
    navbar: {
      name: "Navbar (\uAE00\uB85C\uBC8C \uB124\uBE44\uAC8C\uC774\uC158)",
      category: "Navigation",
      $description: "\uC0C1\uB2E8 \uBE0C\uB79C\uB4DC \uB85C\uACE0, \uB124\uBE44\uAC8C\uC774\uC158 \uBA54\uB274 \uBC0F \uC720\uC800 \uCEE8\uD2B8\uB864\uC744 \uC81C\uACF5\uD558\uB294 \uAE00\uB85C\uBC8C \uD5E4\uB354",
      sourceFile: "components/ui/Navbar.tsx",
      properties: [
        {
          key: "background",
          label: "\uBC30\uACBD \uC0C9\uC0C1 (Background)",
          category: "color",
          defaultPaletteId: "--atom-palette-white"
        },
        {
          key: "borderColor",
          label: "\uD558\uB2E8 \uD14C\uB450\uB9AC (Border Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-200"
        },
        {
          key: "activeText",
          label: "\uD65C\uC131 \uB9C1\uD06C \uC0C9\uC0C1 (Active Link Text)",
          category: "color",
          defaultPaletteId: "--atom-color-primary"
        },
        {
          key: "textColor",
          label: "\uAE30\uBCF8 \uD14D\uC2A4\uD2B8 \uC0C9\uC0C1 (Text Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-700"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-none"
        }
      ],
      types: [
        {
          id: "default-type",
          name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
          description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "outlined-type",
          name: "Outlined (\uC678\uACFD\uC120\uD615)",
          description: "\uD14C\uB450\uB9AC\uB97C \uC911\uC2EC\uC73C\uB85C \uAC00\uBCCD\uAC8C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uBCF4\uC870 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC8FC\uBCC0 \uCF58\uD150\uCE20\uC640\uC758 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uC904\uC774\uACE0 \uC2F6\uC744 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        default: {
          name: "\uD45C\uC900 \uC2A4\uD2F0\uD0A4 \uD5E4\uB354 (Standard Sticky)",
          $description: "\uD558\uB2E8 \uC605\uC740 \uBCF4\uB354\uC640 \uBE0C\uB79C\uB4DC \uB85C\uACE0\uB97C \uD3EC\uD568\uD558\uB294 \uD074\uB798\uC2DD \uC0C1\uB2E8 \uB124\uBE44\uAC8C\uC774\uC158",
          variableRole: "primary",
          type: {
            id: "navbar-default",
            name: "\uD45C\uC900 \uC2A4\uD2F0\uD0A4 \uD5E4\uB354 (Standard Sticky)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 default \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            activeText: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            textColor: {
              $value: "{palette.color.gray.700}",
              targetVariable: "--atom-palette-gray-700"
            },
            borderRadius: {
              $value: "{palette.radius.none}",
              targetVariable: "--atom-radius-none"
            }
          }
        },
        floating: {
          name: "\uD50C\uB85C\uD305 \uB77C\uC6B4\uB4DC \uBC14 (Floating Pill)",
          $description: "\uB79C\uB529 \uD398\uC774\uC9C0\uB098 \uBAA8\uBC14\uC77C \uC6F9\uC5D0 \uC801\uD569\uD55C \uC644\uC804 \uB465\uADFC \uD50C\uB85C\uD305 \uD5E4\uB354",
          variableRole: "primary",
          type: {
            id: "navbar-floating",
            name: "\uD50C\uB85C\uD305 \uB77C\uC6B4\uB4DC \uBC14 (Floating Pill)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 floating \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{palette.color.gray.300}",
              targetVariable: "--atom-palette-gray-300"
            },
            activeText: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            textColor: {
              $value: "{palette.color.gray.700}",
              targetVariable: "--atom-palette-gray-700"
            },
            borderRadius: {
              $value: "{palette.radius.full}",
              targetVariable: "--atom-radius-full"
            }
          }
        }
      }
    },
    sidebar: {
      name: "Sidebar & SideMenu (\uC0AC\uC774\uB4DC\uBC14 / \uC0AC\uC774\uB4DC\uBA54\uB274)",
      category: "Navigation",
      $description: "\uC88C\uCE21 \uACC4\uCE35 \uBA54\uB274, 2-Depth \uC544\uCF54\uB514\uC5B8 \uC11C\uBE0C\uBA54\uB274(SidebarSubMenu), \uD504\uB85C\uC81D\uD2B8 \uC2A4\uC704\uCC98 \uBC0F \uC811\uAE30/\uD3BC\uCE58\uAE30\uB97C \uC81C\uACF5\uD558\uB294 \uC0AC\uC774\uB4DC \uB124\uBE44\uAC8C\uC774\uC158 \uC2DC\uC2A4\uD15C",
      sourceFile: "components/ui/Sidebar.tsx",
      properties: [
        {
          key: "background",
          label: "\uC0AC\uC774\uB4DC\uBC14 \uBC30\uACBD (Background)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-50"
        },
        {
          key: "borderColor",
          label: "\uACBD\uACC4 \uD14C\uB450\uB9AC (Border Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-200"
        },
        {
          key: "activeBackground",
          label: "\uD65C\uC131 \uBA54\uB274 \uBC30\uACBD (Active BG)",
          category: "color",
          defaultPaletteId: "--atom-color-primary"
        },
        {
          key: "activeText",
          label: "\uD65C\uC131 \uBA54\uB274 \uD14D\uC2A4\uD2B8 (Active Text)",
          category: "color",
          defaultPaletteId: "--atom-palette-white"
        },
        {
          key: "textColor",
          label: "\uAE30\uBCF8 \uBA54\uB274 \uD14D\uC2A4\uD2B8 (Text Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-700"
        },
        {
          key: "borderRadius",
          label: "\uC544\uC774\uD15C \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-sm"
        }
      ],
      types: [
        {
          id: "default-type",
          name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
          description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "outlined-type",
          name: "Outlined (\uC678\uACFD\uC120\uD615)",
          description: "\uD14C\uB450\uB9AC\uB97C \uC911\uC2EC\uC73C\uB85C \uAC00\uBCCD\uAC8C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uBCF4\uC870 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC8FC\uBCC0 \uCF58\uD150\uCE20\uC640\uC758 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uC904\uC774\uACE0 \uC2F6\uC744 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        default: {
          name: "\uD45C\uC900 \uC5D4\uD130\uD504\uB77C\uC774\uC988 (Standard Enterprise)",
          $description: "\uC88C\uCE21 \uACE0\uC815\uD615 \uACC4\uCE35 \uB124\uBE44\uAC8C\uC774\uC158 \uBC0F \uC138\uB828\uB41C \uC194\uB9AC\uB4DC \uD65C\uC131 \uD558\uC774\uB77C\uC774\uD2B8",
          variableRole: "primary",
          type: {
            id: "sidebar-default",
            name: "\uD45C\uC900 \uC5D4\uD130\uD504\uB77C\uC774\uC988 (Standard Enterprise)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 default \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.gray.50}",
              targetVariable: "--atom-palette-gray-50"
            },
            borderColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            activeBackground: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            activeText: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            textColor: {
              $value: "{palette.color.gray.700}",
              targetVariable: "--atom-palette-gray-700"
            },
            borderRadius: {
              $value: "{palette.radius.sm}",
              targetVariable: "--atom-radius-sm"
            }
          }
        },
        pills: {
          name: "\uC54C\uC57D\uD615 \uB77C\uC6B4\uB4DC \uBA54\uB274 (Pills Highlight)",
          $description: "\uB465\uADFC \uC54C\uC57D\uD615 \uBA54\uB274 \uC544\uC774\uD15C \uACE1\uB960\uACFC \uD604\uB300\uC801\uC778 \uC5EC\uBC31 \uC2A4\uD0C0\uC77C",
          variableRole: "primary",
          type: {
            id: "sidebar-pills",
            name: "\uC54C\uC57D\uD615 \uB77C\uC6B4\uB4DC \uBA54\uB274 (Pills Highlight)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 pills \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            activeBackground: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            activeText: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            textColor: {
              $value: "{palette.color.gray.700}",
              targetVariable: "--atom-palette-gray-700"
            },
            borderRadius: {
              $value: "{palette.radius.full}",
              targetVariable: "--atom-radius-full"
            }
          }
        },
        bordered: {
          name: "\uC88C\uCE21 \uC561\uC13C\uD2B8 \uBCF4\uB354 (Accent Border)",
          $description: "\uC88C\uCE21 \uC138\uB85C \uAC15\uC870 \uBCF4\uB354\uC640 \uC605\uC740 \uBC30\uACBD\uC758 \uD3EC\uBA40\uD55C \uC0AC\uC774\uB4DC\uBC14 \uC2A4\uD0C0\uC77C",
          variableRole: "primary",
          type: {
            id: "sidebar-bordered",
            name: "\uC88C\uCE21 \uC561\uC13C\uD2B8 \uBCF4\uB354 (Accent Border)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 bordered \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.gray.50}",
              targetVariable: "--atom-palette-gray-50"
            },
            borderColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            activeBackground: {
              $value: "{palette.color.blue.50}",
              targetVariable: "--atom-palette-blue-50"
            },
            activeText: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            textColor: {
              $value: "{palette.color.gray.700}",
              targetVariable: "--atom-palette-gray-700"
            },
            borderRadius: {
              $value: "{palette.radius.sm}",
              targetVariable: "--atom-radius-sm"
            }
          }
        },
        floating: {
          name: "\uD50C\uB85C\uD305 \uCE74\uB4DC \uC0AC\uC774\uB4DC\uBC14 (Floating Card)",
          $description: "\uBC30\uACBD\uACFC \uBD84\uB9AC\uB41C \uB3C5\uB9BD \uCE74\uB4DC \uD615\uD0DC\uC758 \uBAA8\uB358 \uC0AC\uC774\uB4DC\uBC14",
          variableRole: "primary",
          type: {
            id: "sidebar-floating",
            name: "\uD50C\uB85C\uD305 \uCE74\uB4DC \uC0AC\uC774\uB4DC\uBC14 (Floating Card)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 floating \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{palette.color.gray.300}",
              targetVariable: "--atom-palette-gray-300"
            },
            activeBackground: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            activeText: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            textColor: {
              $value: "{palette.color.gray.700}",
              targetVariable: "--atom-palette-gray-700"
            },
            borderRadius: {
              $value: "{palette.radius.lg}",
              targetVariable: "--atom-radius-lg"
            }
          }
        }
      }
    },
    nav: {
      name: "Nav & NavItem (\uC720\uB2C8\uBC84\uC124 \uD0D0\uC0C9)",
      category: "Navigation",
      $description: "\uD654\uBA74 \uB0B4 \uD0ED, \uC54C\uC57D\uD615 \uD544\uD130, \uC138\uADF8\uBA3C\uD2B8 \uBD84\uD560 \uBC14 \uB4F1 \uB2E4\uBAA9\uC801 \uBA54\uB274\uB97C \uAD6C\uC131\uD558\uB294 \uD0D0\uC0C9 \uC6D0\uC790 (Nav, NavItem, NavLink)",
      sourceFile: "components/ui/Nav.tsx",
      properties: [
        {
          key: "activeBackground",
          label: "\uD65C\uC131 \uC544\uC774\uD15C \uBC30\uACBD (Active BG)",
          category: "color",
          defaultPaletteId: "--atom-color-primary"
        },
        {
          key: "activeText",
          label: "\uD65C\uC131 \uC544\uC774\uD15C \uD14D\uC2A4\uD2B8 (Active Text)",
          category: "color",
          defaultPaletteId: "--atom-palette-white"
        },
        {
          key: "textColor",
          label: "\uAE30\uBCF8 \uD14D\uC2A4\uD2B8 \uC0C9\uC0C1 (Text Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-600"
        },
        {
          key: "borderRadius",
          label: "\uC544\uC774\uD15C \uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-sm"
        },
        {
          key: "paddingX",
          label: "\uAC00\uB85C \uD328\uB529 (Padding X)",
          category: "spacing",
          defaultPaletteId: "--atom-space-3"
        },
        {
          key: "paddingY",
          label: "\uC138\uB85C \uD328\uB529 (Padding Y)",
          category: "spacing",
          defaultPaletteId: "--atom-space-1"
        }
      ],
      types: [
        {
          id: "default-type",
          name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
          description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "outlined-type",
          name: "Outlined (\uC678\uACFD\uC120\uD615)",
          description: "\uD14C\uB450\uB9AC\uB97C \uC911\uC2EC\uC73C\uB85C \uAC00\uBCCD\uAC8C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uBCF4\uC870 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC8FC\uBCC0 \uCF58\uD150\uCE20\uC640\uC758 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uC904\uC774\uACE0 \uC2F6\uC744 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        pills: {
          name: "\uC54C\uC57D\uD615 \uD544\uD130 (Pills)",
          $description: "\uCE74\uD14C\uACE0\uB9AC \uC120\uD0DD \uBC0F \uD544\uD130\uB9C1\uC5D0 \uC801\uD569\uD55C \uC54C\uC57D\uD615 \uB124\uBE44\uAC8C\uC774\uC158",
          variableRole: "primary",
          type: {
            id: "nav-pills",
            name: "\uC54C\uC57D\uD615 \uD544\uD130 (Pills)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 pills \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            activeBackground: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            activeText: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            textColor: {
              $value: "{palette.color.gray.600}",
              targetVariable: "--atom-palette-gray-600"
            },
            borderRadius: {
              $value: "{palette.radius.full}",
              targetVariable: "--atom-radius-full"
            },
            paddingX: {
              $value: "{palette.spacing.3}",
              targetVariable: "--atom-space-3"
            },
            paddingY: {
              $value: "{palette.spacing.1}",
              targetVariable: "--atom-space-1"
            }
          }
        },
        segmented: {
          name: "\uC138\uADF8\uBA3C\uD2B8 \uCEE8\uD2B8\uB864 (Segmented)",
          $description: "\uBC15\uC2A4\uD615 \uBD84\uD560 \uD1A0\uAE00 \uCEE8\uD2B8\uB864 \uC2A4\uD0C0\uC77C \uB124\uBE44\uAC8C\uC774\uC158",
          variableRole: "primary",
          type: {
            id: "nav-segmented",
            name: "\uC138\uADF8\uBA3C\uD2B8 \uCEE8\uD2B8\uB864 (Segmented)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 segmented \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            activeBackground: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            activeText: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            textColor: {
              $value: "{palette.color.gray.600}",
              targetVariable: "--atom-palette-gray-600"
            },
            borderRadius: {
              $value: "{palette.radius.sm}",
              targetVariable: "--atom-radius-sm"
            },
            paddingX: {
              $value: "{palette.spacing.3}",
              targetVariable: "--atom-space-3"
            },
            paddingY: {
              $value: "{palette.spacing.1}",
              targetVariable: "--atom-space-1"
            }
          }
        },
        default: {
          name: "\uAE30\uBCF8 \uD14D\uC2A4\uD2B8 \uB9C1\uD06C (Default)",
          $description: "\uC0C1\uB2E8 \uBC14\uB098 \uC11C\uBE0C\uBA54\uB274\uC758 \uAE30\uBCF8 \uD14D\uC2A4\uD2B8 \uB9C1\uD06C \uB124\uBE44\uAC8C\uC774\uC158",
          variableRole: "primary",
          type: {
            id: "nav-default",
            name: "\uAE30\uBCF8 \uD14D\uC2A4\uD2B8 \uB9C1\uD06C (Default)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 default \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            activeBackground: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            activeText: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            textColor: {
              $value: "{palette.color.gray.600}",
              targetVariable: "--atom-palette-gray-600"
            },
            borderRadius: {
              $value: "{palette.radius.sm}",
              targetVariable: "--atom-radius-sm"
            },
            paddingX: {
              $value: "{palette.spacing.3}",
              targetVariable: "--atom-space-3"
            },
            paddingY: {
              $value: "{palette.spacing.1}",
              targetVariable: "--atom-space-1"
            }
          }
        },
        tabs: {
          name: "\uC5B8\uB354\uB77C\uC778 \uD0ED (Tabs)",
          $description: "\uD558\uB2E8 \uACBD\uACC4 \uBCF4\uB354\uC640 \uD65C\uC131 \uBC11\uC904 \uD558\uC774\uB77C\uC774\uD2B8",
          variableRole: "primary",
          type: {
            id: "nav-tabs",
            name: "\uC5B8\uB354\uB77C\uC778 \uD0ED (Tabs)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 tabs \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            activeBackground: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            activeText: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            textColor: {
              $value: "{palette.color.gray.600}",
              targetVariable: "--atom-palette-gray-600"
            },
            borderRadius: {
              $value: "{palette.radius.none}",
              targetVariable: "--atom-radius-none"
            },
            paddingX: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            },
            paddingY: {
              $value: "{palette.spacing.2}",
              targetVariable: "--atom-space-2"
            }
          }
        }
      }
    },
    checkbox: {
      name: "Checkbox (\uCCB4\uD06C\uBC15\uC2A4)",
      category: "Form",
      $description: "\uB2E8\uC77C \uB610\uB294 \uB2E4\uC911 \uD56D\uBAA9 \uC120\uD0DD\uC744 \uC704\uD55C \uC811\uADFC\uC131 \uC900\uC218 \uCCB4\uD06C\uBC15\uC2A4",
      sourceFile: "components/ui/Checkbox.tsx",
      properties: [
        {
          key: "checkedBackground",
          label: "\uC120\uD0DD \uC2DC \uBC30\uACBD (Checked BG)",
          category: "color",
          defaultPaletteId: "--atom-color-primary"
        },
        {
          key: "borderColor",
          label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-300"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-sm"
        },
        {
          key: "textColor",
          label: "\uB77C\uBCA8 \uD14D\uC2A4\uD2B8 (Label Text)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-800"
        }
      ],
      types: [
        {
          id: "default-type",
          name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
          description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "outlined-type",
          name: "Outlined (\uC678\uACFD\uC120\uD615)",
          description: "\uD14C\uB450\uB9AC\uB97C \uC911\uC2EC\uC73C\uB85C \uAC00\uBCCD\uAC8C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uBCF4\uC870 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC8FC\uBCC0 \uCF58\uD150\uCE20\uC640\uC758 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uC904\uC774\uACE0 \uC2F6\uC744 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        default: {
          name: "\uD45C\uC900 \uC0AC\uAC01 \uCCB4\uD06C\uBC15\uC2A4 (Default)",
          $description: "\uC791\uC740 \uACE1\uB960\uC758 \uD45C\uC900 \uCCB4\uD06C\uBC15\uC2A4",
          variableRole: "primary",
          type: {
            id: "checkbox-default",
            name: "\uD45C\uC900 \uC0AC\uAC01 \uCCB4\uD06C\uBC15\uC2A4 (Default)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 default \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            checkedBackground: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            borderColor: {
              $value: "{palette.color.gray.300}",
              targetVariable: "--atom-palette-gray-300"
            },
            borderRadius: {
              $value: "{palette.radius.sm}",
              targetVariable: "--atom-radius-sm"
            },
            textColor: {
              $value: "{palette.color.gray.800}",
              targetVariable: "--atom-palette-gray-800"
            }
          }
        },
        rounded: {
          name: "\uC644\uC804 \uB465\uADFC \uCCB4\uD06C\uBC15\uC2A4 (Rounded)",
          $description: "\uC6D0\uD615\uC5D0 \uAC00\uAE4C\uC6B4 \uBD80\uB4DC\uB7EC\uC6B4 \uCCB4\uD06C\uBC15\uC2A4",
          variableRole: "primary",
          type: {
            id: "checkbox-rounded",
            name: "\uC644\uC804 \uB465\uADFC \uCCB4\uD06C\uBC15\uC2A4 (Rounded)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 rounded \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            checkedBackground: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            borderColor: {
              $value: "{palette.color.gray.300}",
              targetVariable: "--atom-palette-gray-300"
            },
            borderRadius: {
              $value: "{palette.radius.full}",
              targetVariable: "--atom-radius-full"
            },
            textColor: {
              $value: "{palette.color.gray.800}",
              targetVariable: "--atom-palette-gray-800"
            }
          }
        }
      }
    },
    select: {
      name: "Select (\uC120\uD0DD \uC0C1\uC790)",
      category: "Form",
      $description: "\uB4DC\uB86D\uB2E4\uC6B4 \uC635\uC158 \uC120\uD0DD\uC744 \uC81C\uACF5\uD558\uB294 \uB124\uC774\uD2F0\uBE0C \uC140\uB809\uD2B8 \uCEE8\uD2B8\uB864",
      sourceFile: "components/ui/Select.tsx",
      properties: [
        {
          key: "background",
          label: "\uBC30\uACBD \uC0C9\uC0C1 (Background)",
          category: "color",
          defaultPaletteId: "--atom-palette-white"
        },
        {
          key: "borderColor",
          label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-300"
        },
        {
          key: "textColor",
          label: "\uD14D\uC2A4\uD2B8 \uC0C9\uC0C1 (Text Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-800"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-sm"
        },
        {
          key: "padding",
          label: "\uD328\uB529 (Padding)",
          category: "spacing",
          defaultPaletteId: "--atom-space-2"
        }
      ],
      types: [
        {
          id: "default-type",
          name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
          description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "outlined-type",
          name: "Outlined (\uC678\uACFD\uC120\uD615)",
          description: "\uD14C\uB450\uB9AC\uB97C \uC911\uC2EC\uC73C\uB85C \uAC00\uBCCD\uAC8C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uBCF4\uC870 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC8FC\uBCC0 \uCF58\uD150\uCE20\uC640\uC758 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uC904\uC774\uACE0 \uC2F6\uC744 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        default: {
          name: "\uD45C\uC900 \uC140\uB809\uD2B8 (Default)",
          $description: "\uC785\uB825 \uD3FC\uC758 \uAE30\uBCF8 \uB4DC\uB86D\uB2E4\uC6B4 \uC0C1\uC790",
          variableRole: "primary",
          type: {
            id: "select-default",
            name: "\uD45C\uC900 \uC140\uB809\uD2B8 (Default)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 default \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{palette.color.gray.300}",
              targetVariable: "--atom-palette-gray-300"
            },
            textColor: {
              $value: "{palette.color.gray.800}",
              targetVariable: "--atom-palette-gray-800"
            },
            borderRadius: {
              $value: "{palette.radius.sm}",
              targetVariable: "--atom-radius-sm"
            },
            padding: {
              $value: "{palette.spacing.2}",
              targetVariable: "--atom-space-2"
            }
          }
        }
      }
    },
    radio: {
      name: "Radio (\uB77C\uB514\uC624 \uBC84\uD2BC)",
      category: "Form",
      $description: "\uB2E8\uC77C \uBC30\uD0C0\uC801 \uD56D\uBAA9 \uC120\uD0DD\uC744 \uC704\uD55C \uC6D0\uD615 \uB77C\uB514\uC624 \uC778\uB514\uCF00\uC774\uD130",
      sourceFile: "components/ui/Radio.tsx",
      properties: [
        {
          key: "activeColor",
          label: "\uD65C\uC131 \uC0C9\uC0C1 (Active Color)",
          category: "color",
          defaultPaletteId: "--atom-color-primary"
        },
        {
          key: "borderColor",
          label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-300"
        },
        {
          key: "textColor",
          label: "\uB77C\uBCA8 \uD14D\uC2A4\uD2B8 (Label Text)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-800"
        }
      ],
      types: [
        {
          id: "default-type",
          name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
          description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "outlined-type",
          name: "Outlined (\uC678\uACFD\uC120\uD615)",
          description: "\uD14C\uB450\uB9AC\uB97C \uC911\uC2EC\uC73C\uB85C \uAC00\uBCCD\uAC8C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uBCF4\uC870 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC8FC\uBCC0 \uCF58\uD150\uCE20\uC640\uC758 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uC904\uC774\uACE0 \uC2F6\uC744 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        default: {
          name: "\uD45C\uC900 \uB77C\uB514\uC624 (Default)",
          $description: "\uAE30\uBCF8 \uB2E8\uC77C \uC120\uD0DD \uC6D0\uD615 \uB77C\uB514\uC624 \uBC84\uD2BC",
          variableRole: "primary",
          type: {
            id: "radio-default",
            name: "\uD45C\uC900 \uB77C\uB514\uC624 (Default)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 default \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            activeColor: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            borderColor: {
              $value: "{palette.color.gray.300}",
              targetVariable: "--atom-palette-gray-300"
            },
            textColor: {
              $value: "{palette.color.gray.800}",
              targetVariable: "--atom-palette-gray-800"
            }
          }
        }
      }
    },
    slider: {
      name: "Slider (\uBC94\uC704 \uC2AC\uB77C\uC774\uB354)",
      category: "Form",
      $description: "\uC5F0\uC18D\uC801 \uBC94\uC704 \uAC12 \uC870\uC808\uC744 \uC704\uD55C \uC2AC\uB77C\uC774\uB354 \uBC14",
      sourceFile: "components/ui/Slider.tsx",
      properties: [
        {
          key: "trackBackground",
          label: "\uD2B8\uB799 \uBC30\uACBD (Track BG)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-200"
        },
        {
          key: "activeTrack",
          label: "\uD65C\uC131 \uD2B8\uB799 (Active Track)",
          category: "color",
          defaultPaletteId: "--atom-color-primary"
        },
        {
          key: "thumbBackground",
          label: "\uD578\uB4E4 \uC0C9\uC0C1 (Thumb BG)",
          category: "color",
          defaultPaletteId: "--atom-palette-white"
        },
        {
          key: "thumbBorder",
          label: "\uD578\uB4E4 \uD14C\uB450\uB9AC (Thumb Border)",
          category: "color",
          defaultPaletteId: "--atom-color-primary"
        }
      ],
      types: [
        {
          id: "default-type",
          name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
          description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "outlined-type",
          name: "Outlined (\uC678\uACFD\uC120\uD615)",
          description: "\uD14C\uB450\uB9AC\uB97C \uC911\uC2EC\uC73C\uB85C \uAC00\uBCCD\uAC8C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uBCF4\uC870 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC8FC\uBCC0 \uCF58\uD150\uCE20\uC640\uC758 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uC904\uC774\uACE0 \uC2F6\uC744 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        default: {
          name: "\uD45C\uC900 \uC2AC\uB77C\uC774\uB354 (Default)",
          $description: "\uAE30\uBCF8 \uB2E8\uC77C \uD578\uB4E4 \uC218\uD3C9 \uC2AC\uB77C\uC774\uB354",
          variableRole: "primary",
          type: {
            id: "slider-default",
            name: "\uD45C\uC900 \uC2AC\uB77C\uC774\uB354 (Default)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 default \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            trackBackground: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            activeTrack: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            thumbBackground: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            thumbBorder: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            }
          }
        }
      }
    },
    progress: {
      name: "Progress (\uC9C4\uD589 \uC0C1\uD0DC \uBC14)",
      category: "Feedback",
      $description: "\uC791\uC5C5 \uC9C4\uD589\uB960 \uBC0F \uD37C\uC13C\uD2F0\uC9C0\uB97C \uC2DC\uAC01\uD654\uD558\uB294 \uC778\uB514\uCF00\uC774\uD130",
      sourceFile: "components/ui/Progress.tsx",
      properties: [
        {
          key: "background",
          label: "\uD2B8\uB799 \uBC30\uACBD (Track BG)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-200"
        },
        {
          key: "fillColor",
          label: "\uC9C4\uD589 \uC0C9\uC0C1 (Fill Color)",
          category: "color",
          defaultPaletteId: "--atom-color-primary"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-full"
        }
      ],
      types: [
        {
          id: "default-type",
          name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
          description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "outlined-type",
          name: "Outlined (\uC678\uACFD\uC120\uD615)",
          description: "\uD14C\uB450\uB9AC\uB97C \uC911\uC2EC\uC73C\uB85C \uAC00\uBCCD\uAC8C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uBCF4\uC870 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC8FC\uBCC0 \uCF58\uD150\uCE20\uC640\uC758 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uC904\uC774\uACE0 \uC2F6\uC744 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        default: {
          name: "\uAE30\uBCF8 \uC9C4\uD589 \uBC14 (Default)",
          $description: "\uBE0C\uB79C\uB4DC \uBA54\uC778 \uCEEC\uB7EC\uC758 \uC9C4\uD589 \uBC14",
          variableRole: "primary",
          type: {
            id: "progress-default",
            name: "\uAE30\uBCF8 \uC9C4\uD589 \uBC14 (Default)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 default \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            fillColor: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            borderRadius: {
              $value: "{palette.radius.full}",
              targetVariable: "--atom-radius-full"
            }
          }
        },
        success: {
          name: "\uC644\uB8CC \uC9C4\uD589 \uBC14 (Success)",
          $description: "\uC131\uACF5 \uC0C1\uD0DC \uB179\uC0C9 \uC9C4\uD589 \uBC14",
          variableRole: "success",
          type: {
            id: "progress-success",
            name: "\uC644\uB8CC \uC9C4\uD589 \uBC14 (Success)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 success \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "success",
            label: "\uC131\uACF5/\uC644\uB8CC (Success)",
            meaning: "\uCD08\uB85D\uC740 \uC131\uACF5! \uACB0\uC81C \uC644\uB8CC, \uC815\uC0C1 \uAC00\uB3D9, \uB370\uC774\uD130 \uC800\uC7A5 \uC644\uB8CC \uB4F1 \uAE0D\uC815\uC801 \uACB0\uACFC\uB97C \uC2DC\uAC01\uD654\uD558\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            fillColor: {
              $value: "{palette.color.emerald.500}",
              targetVariable: "--atom-palette-emerald-500"
            },
            borderRadius: {
              $value: "{palette.radius.full}",
              targetVariable: "--atom-radius-full"
            }
          }
        }
      }
    },
    skeleton: {
      name: "Skeleton (\uC2A4\uCF08\uB808\uD1A4 \uB85C\uB354)",
      category: "Feedback",
      $description: "\uCF58\uD150\uCE20 \uB85C\uB529 \uC911 \uB808\uC774\uC544\uC6C3 \uC26C\uD504\uD2B8\uB97C \uBC29\uC9C0\uD558\uB294 \uD384\uC2A4 \uD50C\uB808\uC774\uC2A4\uD640\uB354",
      sourceFile: "components/ui/Skeleton.tsx",
      properties: [
        {
          key: "background",
          label: "\uBCA0\uC774\uC2A4 \uC0C9\uC0C1 (Background)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-200"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-sm"
        }
      ],
      types: [
        {
          id: "default-type",
          name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
          description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "outlined-type",
          name: "Outlined (\uC678\uACFD\uC120\uD615)",
          description: "\uD14C\uB450\uB9AC\uB97C \uC911\uC2EC\uC73C\uB85C \uAC00\uBCCD\uAC8C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uBCF4\uC870 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC8FC\uBCC0 \uCF58\uD150\uCE20\uC640\uC758 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uC904\uC774\uACE0 \uC2F6\uC744 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        default: {
          name: "\uD14D\uC2A4\uD2B8 \uC2A4\uCF08\uB808\uD1A4 (Text Line)",
          $description: "\uC77C\uBC18 \uD14D\uC2A4\uD2B8 \uB77C\uC778 \uD50C\uB808\uC774\uC2A4\uD640\uB354",
          variableRole: "primary",
          type: {
            id: "skeleton-default",
            name: "\uD14D\uC2A4\uD2B8 \uC2A4\uCF08\uB808\uD1A4 (Text Line)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 default \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            borderRadius: {
              $value: "{palette.radius.sm}",
              targetVariable: "--atom-radius-sm"
            }
          }
        },
        circle: {
          name: "\uC6D0\uD615 \uC2A4\uCF08\uB808\uD1A4 (Circle Avatar)",
          $description: "\uC544\uBC14\uD0C0 \uBC0F \uC544\uC774\uCF58\uC6A9 \uC6D0\uD615 \uD50C\uB808\uC774\uC2A4\uD640\uB354",
          variableRole: "primary",
          type: {
            id: "skeleton-circle",
            name: "\uC6D0\uD615 \uC2A4\uCF08\uB808\uD1A4 (Circle Avatar)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 circle \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            borderRadius: {
              $value: "{palette.radius.full}",
              targetVariable: "--atom-radius-full"
            }
          }
        }
      }
    },
    tooltip: {
      name: "Tooltip (\uD234\uD301 \uB9D0\uD48D\uC120)",
      category: "Feedback",
      $description: "\uB9C8\uC6B0\uC2A4 \uD638\uBC84 \uB610\uB294 \uD3EC\uCEE4\uC2A4 \uC2DC \uBD80\uAC00 \uC124\uBA85\uC744 \uB744\uC6CC\uC8FC\uB294 \uD31D\uC624\uBC84",
      sourceFile: "components/ui/Tooltip.tsx",
      properties: [
        {
          key: "background",
          label: "\uBC30\uACBD \uC0C9\uC0C1 (Background)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-900"
        },
        {
          key: "textColor",
          label: "\uD14D\uC2A4\uD2B8 \uC0C9\uC0C1 (Text Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-white"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-sm"
        }
      ],
      types: [
        {
          id: "default-type",
          name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
          description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "outlined-type",
          name: "Outlined (\uC678\uACFD\uC120\uD615)",
          description: "\uD14C\uB450\uB9AC\uB97C \uC911\uC2EC\uC73C\uB85C \uAC00\uBCCD\uAC8C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uBCF4\uC870 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC8FC\uBCC0 \uCF58\uD150\uCE20\uC640\uC758 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uC904\uC774\uACE0 \uC2F6\uC744 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        default: {
          name: "\uB2E4\uD06C \uD234\uD301 (Dark)",
          $description: "\uACE0\uB300\uBE44 \uC5B4\uB450\uC6B4 \uBC30\uACBD\uC758 \uB9D0\uD48D\uC120",
          variableRole: "primary",
          type: {
            id: "tooltip-default",
            name: "\uB2E4\uD06C \uD234\uD301 (Dark)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 default \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            textColor: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderRadius: {
              $value: "{palette.radius.sm}",
              targetVariable: "--atom-radius-sm"
            }
          }
        },
        light: {
          name: "\uB77C\uC774\uD2B8 \uD234\uD301 (Light)",
          $description: "\uBC1D\uC740 \uBC30\uACBD\uACFC \uC605\uC740 \uBCF4\uB354\uC758 \uB9D0\uD48D\uC120",
          variableRole: "primary",
          type: {
            id: "tooltip-light",
            name: "\uB77C\uC774\uD2B8 \uD234\uD301 (Light)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 light \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            textColor: {
              $value: "{palette.color.gray.800}",
              targetVariable: "--atom-palette-gray-800"
            },
            borderRadius: {
              $value: "{palette.radius.sm}",
              targetVariable: "--atom-radius-sm"
            }
          }
        }
      }
    },
    accordion: {
      name: "Accordion (\uC544\uCF54\uB514\uC5B8 \uC811\uAE30)",
      category: "Data",
      $description: "FAQ \uBC0F \uBB38\uC11C\uC758 \uC139\uC158\uBCC4 \uC811\uAE30/\uD3BC\uCE58\uAE30 \uC778\uD130\uB799\uD2F0\uBE0C \uCEF4\uD3EC\uB10C\uD2B8",
      sourceFile: "components/ui/Accordion.tsx",
      properties: [
        {
          key: "borderColor",
          label: "\uAD6C\uBD84\uC120 \uC0C9\uC0C1 (Border Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-200"
        },
        {
          key: "textColor",
          label: "\uD5E4\uB354 \uD14D\uC2A4\uD2B8 (Header Text)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-900"
        },
        {
          key: "contentColor",
          label: "\uBCF8\uBB38 \uD14D\uC2A4\uD2B8 (Content Text)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-600"
        }
      ],
      types: [
        {
          id: "default-type",
          name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
          description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "outlined-type",
          name: "Outlined (\uC678\uACFD\uC120\uD615)",
          description: "\uD14C\uB450\uB9AC\uB97C \uC911\uC2EC\uC73C\uB85C \uAC00\uBCCD\uAC8C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uBCF4\uC870 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC8FC\uBCC0 \uCF58\uD150\uCE20\uC640\uC758 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uC904\uC774\uACE0 \uC2F6\uC744 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        default: {
          name: "\uD074\uB798\uC2DD \uC5B8\uB354\uB77C\uC778 (Default)",
          $description: "\uD558\uB2E8 \uAD6C\uBD84\uC120\uB9CC \uC788\uB294 \uAE54\uB054\uD55C \uC544\uCF54\uB514\uC5B8",
          variableRole: "primary",
          type: {
            id: "accordion-default",
            name: "\uD074\uB798\uC2DD \uC5B8\uB354\uB77C\uC778 (Default)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 default \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            borderColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            textColor: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            contentColor: {
              $value: "{palette.color.gray.600}",
              targetVariable: "--atom-palette-gray-600"
            }
          }
        }
      }
    },
    breadcrumb: {
      name: "Breadcrumb (\uACBD\uB85C \uD0D0\uC0C9)",
      category: "Navigation",
      $description: "\uD398\uC774\uC9C0 \uACC4\uCE35 \uAD6C\uC870\uC640 \uD604\uC7AC \uC704\uCE58\uB97C \uD45C\uC2DC\uD558\uB294 \uACBD\uB85C \uD45C\uC2DC\uAE30",
      sourceFile: "components/ui/Breadcrumb.tsx",
      properties: [
        {
          key: "textColor",
          label: "\uB9C1\uD06C \uD14D\uC2A4\uD2B8 (Link Text)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-500"
        },
        {
          key: "activeColor",
          label: "\uD604\uC7AC \uC704\uCE58 (Active Text)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-900"
        },
        {
          key: "separatorColor",
          label: "\uAD6C\uBD84\uC790 \uC0C9\uC0C1 (Separator)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-400"
        }
      ],
      types: [
        {
          id: "default-type",
          name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
          description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "outlined-type",
          name: "Outlined (\uC678\uACFD\uC120\uD615)",
          description: "\uD14C\uB450\uB9AC\uB97C \uC911\uC2EC\uC73C\uB85C \uAC00\uBCCD\uAC8C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uBCF4\uC870 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC8FC\uBCC0 \uCF58\uD150\uCE20\uC640\uC758 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uC904\uC774\uACE0 \uC2F6\uC744 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        default: {
          name: "\uD45C\uC900 \uBE0C\uB808\uB4DC\uD06C\uB7FC (Default)",
          $description: "\uC2AC\uB798\uC2DC(/) \uAD6C\uBD84\uC790\uB97C \uD3EC\uD568\uD55C \uD14D\uC2A4\uD2B8 \uACBD\uB85C",
          variableRole: "primary",
          type: {
            id: "breadcrumb-default",
            name: "\uD45C\uC900 \uBE0C\uB808\uB4DC\uD06C\uB7FC (Default)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 default \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            textColor: {
              $value: "{palette.color.gray.500}",
              targetVariable: "--atom-palette-gray-500"
            },
            activeColor: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            separatorColor: {
              $value: "{palette.color.gray.400}",
              targetVariable: "--atom-palette-gray-400"
            }
          }
        }
      }
    },
    pagination: {
      name: "Pagination (\uD398\uC774\uC9C0\uB124\uC774\uC158)",
      category: "Navigation",
      $description: "\uB300\uC6A9\uB7C9 \uB370\uC774\uD130 \uBAA9\uB85D \uD0D0\uC0C9\uC744 \uC704\uD55C \uD398\uC774\uC9C0 \uC774\uB3D9 \uCEE8\uD2B8\uB864\uB7EC",
      sourceFile: "components/ui/Pagination.tsx",
      properties: [
        {
          key: "activeBackground",
          label: "\uD65C\uC131 \uD398\uC774\uC9C0 \uBC30\uACBD (Active BG)",
          category: "color",
          defaultPaletteId: "--atom-color-primary"
        },
        {
          key: "activeText",
          label: "\uD65C\uC131 \uD398\uC774\uC9C0 \uD14D\uC2A4\uD2B8 (Active Text)",
          category: "color",
          defaultPaletteId: "--atom-palette-white"
        },
        {
          key: "textColor",
          label: "\uAE30\uBCF8 \uD14D\uC2A4\uD2B8 \uC0C9\uC0C1 (Text Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-700"
        },
        {
          key: "borderRadius",
          label: "\uBC84\uD2BC \uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-sm"
        }
      ],
      types: [
        {
          id: "default-type",
          name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
          description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "outlined-type",
          name: "Outlined (\uC678\uACFD\uC120\uD615)",
          description: "\uD14C\uB450\uB9AC\uB97C \uC911\uC2EC\uC73C\uB85C \uAC00\uBCCD\uAC8C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uBCF4\uC870 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC8FC\uBCC0 \uCF58\uD150\uCE20\uC640\uC758 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uC904\uC774\uACE0 \uC2F6\uC744 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        default: {
          name: "\uC0AC\uAC01 \uD398\uC774\uC9C0\uB124\uC774\uC158 (Default)",
          $description: "\uC791\uC740 \uACE1\uB960\uC758 \uAE30\uBCF8 \uD398\uC774\uC9C0 \uBC88\uD638 \uBC84\uD2BC",
          variableRole: "primary",
          type: {
            id: "pagination-default",
            name: "\uC0AC\uAC01 \uD398\uC774\uC9C0\uB124\uC774\uC158 (Default)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 default \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            activeBackground: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            activeText: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            textColor: {
              $value: "{palette.color.gray.700}",
              targetVariable: "--atom-palette-gray-700"
            },
            borderRadius: {
              $value: "{palette.radius.sm}",
              targetVariable: "--atom-radius-sm"
            }
          }
        },
        rounded: {
          name: "\uC6D0\uD615 \uD398\uC774\uC9C0\uB124\uC774\uC158 (Rounded)",
          $description: "\uC644\uC804 \uB465\uADFC \uC6D0\uD615 \uD398\uC774\uC9C0 \uBC88\uD638 \uBC84\uD2BC",
          variableRole: "primary",
          type: {
            id: "pagination-rounded",
            name: "\uC6D0\uD615 \uD398\uC774\uC9C0\uB124\uC774\uC158 (Rounded)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 rounded \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            activeBackground: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            activeText: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            textColor: {
              $value: "{palette.color.gray.700}",
              targetVariable: "--atom-palette-gray-700"
            },
            borderRadius: {
              $value: "{palette.radius.full}",
              targetVariable: "--atom-radius-full"
            }
          }
        }
      }
    },
    separator: {
      name: "Separator (\uAD6C\uBD84\uC120)",
      category: "Layout",
      $description: "\uCF58\uD150\uCE20 \uC601\uC5ED\uC744 \uC2DC\uAC01\uC801\uC73C\uB85C \uBD84\uB9AC\uD558\uB294 \uC218\uD3C9 \uB610\uB294 \uC218\uC9C1 \uB514\uBC14\uC774\uB354",
      sourceFile: "components/ui/Separator.tsx",
      properties: [
        {
          key: "color",
          label: "\uAD6C\uBD84\uC120 \uC0C9\uC0C1 (Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-200"
        }
      ],
      types: [
        {
          id: "default-type",
          name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
          description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "outlined-type",
          name: "Outlined (\uC678\uACFD\uC120\uD615)",
          description: "\uD14C\uB450\uB9AC\uB97C \uC911\uC2EC\uC73C\uB85C \uAC00\uBCCD\uAC8C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uBCF4\uC870 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC8FC\uBCC0 \uCF58\uD150\uCE20\uC640\uC758 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uC904\uC774\uACE0 \uC2F6\uC744 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        horizontal: {
          name: "\uC218\uD3C9\uC120 (Horizontal)",
          $description: "\uB108\uBE44 100%\uC758 \uAE30\uBCF8 \uAC00\uB85C \uAD6C\uBD84\uC120",
          variableRole: "primary",
          type: {
            id: "separator-horizontal",
            name: "\uC218\uD3C9\uC120 (Horizontal)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 horizontal \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            color: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            }
          }
        }
      }
    },
    calendar: {
      name: "Calendar (\uB2EC\uB825)",
      category: "Data",
      $description: "\uB0A0\uC9DC \uC120\uD0DD \uBC0F \uC6D4\uAC04 \uBDF0\uB97C \uC81C\uACF5\uD558\uB294 \uC778\uD130\uB799\uD2F0\uBE0C \uCE98\uB9B0\uB354",
      sourceFile: "components/ui/Calendar.tsx",
      properties: [
        {
          key: "background",
          label: "\uBC30\uACBD \uC0C9\uC0C1 (Background)",
          category: "color",
          defaultPaletteId: "--atom-palette-white"
        },
        {
          key: "selectedBackground",
          label: "\uC120\uD0DD \uB0A0\uC9DC \uBC30\uACBD (Selected BG)",
          category: "color",
          defaultPaletteId: "--atom-color-primary"
        },
        {
          key: "selectedText",
          label: "\uC120\uD0DD \uB0A0\uC9DC \uD14D\uC2A4\uD2B8 (Selected Text)",
          category: "color",
          defaultPaletteId: "--atom-palette-white"
        },
        {
          key: "textColor",
          label: "\uC77C\uBC18 \uB0A0\uC9DC \uD14D\uC2A4\uD2B8 (Day Text)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-800"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-md"
        }
      ],
      types: [
        {
          id: "default-type",
          name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
          description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "outlined-type",
          name: "Outlined (\uC678\uACFD\uC120\uD615)",
          description: "\uD14C\uB450\uB9AC\uB97C \uC911\uC2EC\uC73C\uB85C \uAC00\uBCCD\uAC8C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uBCF4\uC870 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC8FC\uBCC0 \uCF58\uD150\uCE20\uC640\uC758 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uC904\uC774\uACE0 \uC2F6\uC744 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        default: {
          name: "\uD45C\uC900 \uB2EC\uB825 (Default)",
          $description: "\uD5E4\uB354\uC640 \uC694\uC77C \uADF8\uB9AC\uB4DC\uB97C \uD3EC\uD568\uD55C \uAE30\uBCF8 \uB2EC\uB825 \uBDF0",
          variableRole: "primary",
          type: {
            id: "calendar-default",
            name: "\uD45C\uC900 \uB2EC\uB825 (Default)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 default \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            selectedBackground: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            selectedText: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            textColor: {
              $value: "{palette.color.gray.800}",
              targetVariable: "--atom-palette-gray-800"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            }
          }
        }
      }
    },
    chart: {
      name: "Chart (\uCC28\uD2B8)",
      category: "Data",
      $description: "\uB77C\uC778, \uBC14, \uC601\uC5ED \uADF8\uB798\uD504\uB97C \uD1B5\uD574 \uC2DC\uACC4\uC5F4 \uB370\uC774\uD130\uC640 \uC2E4\uC801 \uC9C0\uD45C\uB97C \uC2DC\uAC01\uD654\uD558\uB294 \uCC28\uD2B8 \uCEF4\uD3EC\uB10C\uD2B8",
      sourceFile: "components/ui/Chart.tsx",
      properties: [
        {
          key: "strokeColor",
          label: "\uCC28\uD2B8 \uC120 \uC0C9\uC0C1 (Stroke Color)",
          category: "color",
          defaultPaletteId: "--atom-color-primary"
        },
        {
          key: "fillColor",
          label: "\uC601\uC5ED \uCC44\uC6B0\uAE30 \uC0C9\uC0C1 (Fill Color)",
          category: "color",
          defaultPaletteId: "--atom-color-primary"
        },
        {
          key: "gridColor",
          label: "\uADF8\uB9AC\uB4DC \uB77C\uC778 \uC0C9\uC0C1 (Grid Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-200"
        },
        {
          key: "hoverColor",
          label: "\uD638\uBC84 \uD3EC\uC778\uD2B8 \uC0C9\uC0C1 (Hover Point)",
          category: "color",
          defaultPaletteId: "--atom-color-primary-hover"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-md"
        },
        {
          key: "padding",
          label: "\uB0B4\uBD80 \uD328\uB529 (Padding)",
          category: "spacing",
          defaultPaletteId: "--atom-space-4"
        }
      ],
      types: [
        {
          id: "default-type",
          name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
          description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "outlined-type",
          name: "Outlined (\uC678\uACFD\uC120\uD615)",
          description: "\uD14C\uB450\uB9AC\uB97C \uC911\uC2EC\uC73C\uB85C \uAC00\uBCCD\uAC8C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uBCF4\uC870 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC8FC\uBCC0 \uCF58\uD150\uCE20\uC640\uC758 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uC904\uC774\uACE0 \uC2F6\uC744 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        primary: {
          name: "\uB77C\uC778 \uD2B8\uB80C\uB4DC \uCC28\uD2B8 (Line Trend)",
          $description: "\uC2DC\uACC4\uC5F4 \uB370\uC774\uD130\uC758 \uCD94\uC138\uB97C \uBA85\uD655\uD558\uAC8C \uBCF4\uC5EC\uC8FC\uB294 \uB300\uD45C \uB77C\uC778 \uCC28\uD2B8",
          variableRole: "primary",
          type: {
            id: "trend-tracking",
            name: "\uC2DC\uACC4\uC5F4 \uCD94\uC138 \uCD94\uC801 (TimeSeries Trend)",
            whenToUse: "\uC8FC\uAC00, \uC628\uB3C4, \uC131\uB2A5 \uC9C0\uD45C \uB4F1 \uC2DC\uAC04 \uD750\uB984\uC5D0 \uB530\uB978 \uC5F0\uC18D\uC801 \uB370\uC774\uD130 \uBCC0\uD654\uB97C \uBAA8\uB2C8\uD130\uB9C1\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            strokeColor: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            fillColor: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            gridColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            hoverColor: {
              $value: "{theme.semantic.primary.hover}",
              targetVariable: "--atom-color-primary-hover"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            padding: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            }
          }
        },
        "area-volume": {
          name: "\uB204\uC801 \uC601\uC5ED \uCC28\uD2B8 (Area Volume)",
          $description: "\uD558\uB2E8 \uADF8\uB77C\uB370\uC774\uC158 \uCC44\uC6B0\uAE30\uB97C \uD1B5\uD574 \uBCFC\uB968\uAC10\uACFC \uCD94\uC138\uB97C \uB3D9\uC2DC\uC5D0 \uD45C\uD604\uD558\uB294 \uC601\uC5ED \uCC28\uD2B8",
          variableRole: "primary",
          type: {
            id: "volume-trend",
            name: "\uB204\uC801 \uBCFC\uB968 \uCD94\uC138 (Cumulative Volume)",
            whenToUse: "\uD2B8\uB798\uD53D \uB204\uC801\uB7C9, \uCD1D \uAC70\uB798\uC561 \uB4F1 \uBA74\uC801\uACFC \uBCFC\uB968\uAC10\uC744 \uD568\uAED8 \uAC15\uC870\uD574\uC57C \uD558\uB294 \uC9C0\uD45C\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            strokeColor: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            fillColor: {
              $value: "{palette.color.blue.500}",
              targetVariable: "--atom-palette-blue-500"
            },
            gridColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            hoverColor: {
              $value: "{theme.semantic.primary.hover}",
              targetVariable: "--atom-color-primary-hover"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            padding: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            }
          }
        },
        success: {
          name: "\uC0C1\uC2B9 \uC9C0\uD45C \uCC28\uD2B8 (Success Trend)",
          $description: "\uC8FC\uAC00 \uC0C1\uC2B9, \uC218\uC775\uB960 \uC99D\uAC00, \uAE0D\uC815\uC801 \uC9C0\uD45C\uB97C \uB098\uD0C0\uB0B4\uB294 \uC5D0\uBA54\uB784\uB4DC \uADF8\uB9B0 \uCC28\uD2B8",
          variableRole: "success",
          type: {
            id: "growth-metric",
            name: "\uC131\uC7A5 \uC9C0\uD45C \uD2B8\uB80C\uB4DC (Growth Metric)",
            whenToUse: "\uB9E4\uCD9C \uC131\uC7A5, \uD65C\uC131 \uC0AC\uC6A9\uC790 \uC99D\uAC00, \uBAA9\uD45C \uB2EC\uC131 \uB4F1 \uAE0D\uC815\uC801 \uC131\uACFC\uB97C \uC2DC\uAC01\uD654\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "success",
            label: "\uC131\uACF5/\uC644\uB8CC (Success)",
            meaning: "\uCD08\uB85D\uC740 \uC131\uACF5! \uACB0\uC81C \uC644\uB8CC, \uC815\uC0C1 \uAC00\uB3D9, \uB370\uC774\uD130 \uC800\uC7A5 \uC644\uB8CC \uB4F1 \uAE0D\uC815\uC801 \uACB0\uACFC\uB97C \uC2DC\uAC01\uD654\uD558\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            strokeColor: {
              $value: "{theme.semantic.success}",
              targetVariable: "--atom-color-success"
            },
            fillColor: {
              $value: "{palette.color.emerald.500}",
              targetVariable: "--atom-palette-emerald-500"
            },
            gridColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            hoverColor: {
              $value: "{theme.semantic.success.hover}",
              targetVariable: "--atom-color-success-hover"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            padding: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            }
          }
        },
        danger: {
          name: "\uC704\uD5D8/\uD558\uB77D \uC9C0\uD45C \uCC28\uD2B8 (Danger Alert)",
          $description: "\uC624\uB958 \uBC1C\uC0DD\uB960, \uC190\uC2E4 \uC9C0\uD45C, \uC784\uACC4\uCE58 \uCD08\uACFC\uB97C \uACBD\uACE0\uD558\uB294 \uB85C\uC988 \uB808\uB4DC \uCC28\uD2B8",
          variableRole: "danger",
          type: {
            id: "alert-metric",
            name: "\uC704\uD5D8/\uC190\uC2E4 \uACBD\uACE0 (Risk / Deficit Alert)",
            whenToUse: "\uC11C\uBC84 \uC7A5\uC560\uC728, \uC190\uC2E4\uC561 \uC99D\uAC00, \uBCD1\uBAA9 \uAD6C\uAC04 \uB4F1 \uC989\uAC01\uC801\uC778 \uC870\uCE58\uAC00 \uD544\uC694\uD55C \uC774\uC0C1 \uC9C0\uD45C\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "danger",
            label: "\uC704\uD5D8/\uC5D0\uB7EC (Danger / Destructive)",
            meaning: "\uBE68\uAC15\uC740 \uC704\uD5D8! \uC601\uAD6C \uC0AD\uC81C, \uACC4\uC57D \uD574\uC9C0, \uBCF5\uAD6C \uBD88\uAC00 \uC791\uC5C5 \uB4F1 \uCE58\uBA85\uC801 \uACB0\uACFC\uB97C \uACBD\uACE0\uD558\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            strokeColor: {
              $value: "{theme.semantic.danger}",
              targetVariable: "--atom-color-danger"
            },
            fillColor: {
              $value: "{palette.color.rose.500}",
              targetVariable: "--atom-palette-rose-500"
            },
            gridColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            hoverColor: {
              $value: "{theme.semantic.danger.hover}",
              targetVariable: "--atom-color-danger-hover"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            padding: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            }
          }
        },
        "bar-metric": {
          name: "\uBC14 \uBE44\uAD50 \uCC28\uD2B8 (Bar Comparison)",
          $description: "\uD56D\uBAA9\uBCC4 \uC2E4\uC801\uC774\uB098 \uAE30\uAC04\uBCC4 \uC9D1\uACC4\uB97C \uC9C1\uAD00\uC801\uC73C\uB85C \uBE44\uAD50\uD558\uB294 \uB9C9\uB300 \uCC28\uD2B8",
          variableRole: "primary",
          type: {
            id: "category-comparison",
            name: "\uD56D\uBAA9\uBCC4 \uC2E4\uC801 \uBE44\uAD50 (Category Comparison)",
            whenToUse: "\uC6D4\uBCC4 \uC2E4\uC801\uC774\uB098 \uBD80\uC11C\uBCC4 \uB370\uC774\uD130 \uB4F1 \uCE74\uD14C\uACE0\uB9AC \uAC04\uC758 \uC218\uCE58\uB97C \uBA85\uD655\uD558\uAC8C \uB300\uC870\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            strokeColor: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            fillColor: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            gridColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            hoverColor: {
              $value: "{theme.semantic.primary.hover}",
              targetVariable: "--atom-color-primary-hover"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            padding: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            }
          }
        }
      }
    },
    offcanvas: {
      name: "Offcanvas (\uC624\uD504\uCE94\uBC84\uC2A4 / \uC11C\uB78D)",
      category: "Layout",
      $description: "\uD654\uBA74 \uAC00\uC7A5\uC790\uB9AC\uC5D0\uC11C \uC2AC\uB77C\uC774\uB4DC\uB418\uC5B4 \uB098\uD0C0\uB098\uB294 \uC624\uD504\uCE94\uBC84\uC2A4 \uD328\uB110 \uBC0F \uC11C\uB78D\uD615 \uC624\uBC84\uB808\uC774",
      sourceFile: "components/ui/Offcanvas.tsx",
      properties: [
        {
          key: "background",
          label: "\uC11C\uD53C\uC2A4 \uBC30\uACBD\uC0C9 (Background)",
          category: "color",
          defaultPaletteId: "--atom-palette-white"
        },
        {
          key: "borderColor",
          label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-200"
        },
        {
          key: "textColor",
          label: "\uBCF8\uBB38 \uD14D\uC2A4\uD2B8 (Text Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-800"
        },
        {
          key: "headerBackground",
          label: "\uD5E4\uB354 \uBC30\uACBD\uC0C9 (Header BG)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-50"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-lg"
        },
        {
          key: "padding",
          label: "\uB0B4\uBD80 \uD328\uB529 (Padding)",
          category: "spacing",
          defaultPaletteId: "--atom-space-4"
        },
        {
          key: "hoverBackground",
          label: "\uD638\uBC84 \uBC30\uACBD\uC0C9 (Hover BG)",
          category: "color",
          defaultPaletteId: "--atom-palette-blue-50"
        },
        {
          key: "activeBackground",
          label: "\uD65C\uC131 \uBC30\uACBD\uC0C9 (Active BG)",
          category: "color",
          defaultPaletteId: "--atom-palette-blue-100"
        }
      ],
      types: [
        {
          id: "default-type",
          name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
          description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "outlined-type",
          name: "Outlined (\uC678\uACFD\uC120\uD615)",
          description: "\uD14C\uB450\uB9AC\uB97C \uC911\uC2EC\uC73C\uB85C \uAC00\uBCCD\uAC8C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uBCF4\uC870 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC8FC\uBCC0 \uCF58\uD150\uCE20\uC640\uC758 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uC904\uC774\uACE0 \uC2F6\uC744 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        "right-drawer": {
          name: "\uC6B0\uCE21 \uC778\uC2A4\uD399\uD130 \uC11C\uB78D (Right Drawer)",
          $description: "\uB370\uC774\uD130 \uB9AC\uC2A4\uD2B8\uC5D0\uC11C \uD56D\uBAA9 \uC138\uBD80 \uC815\uBCF4 \uBC0F \uD3B8\uC9D1 \uD3FC\uC744 \uD45C\uC2DC\uD558\uB294 \uC6B0\uCE21 \uC0AC\uC774\uB4DC \uD328\uB110",
          variableRole: "primary",
          type: {
            id: "detail-inspector",
            name: "\uC0C1\uC138\uC815\uBCF4 \uC778\uC2A4\uD399\uD130 (Detail Inspector Drawer)",
            whenToUse: "\uD14C\uC774\uBE14\uC774\uB098 \uB9AC\uC2A4\uD2B8\uC758 \uD2B9\uC815 \uD56D\uBAA9\uC744 \uC120\uD0DD\uD588\uC744 \uB54C \uD604\uC7AC \uD654\uBA74 \uCEE8\uD14D\uC2A4\uD2B8\uB97C \uC720\uC9C0\uD55C \uCC44 \uC138\uBD80 \uC18D\uC131\uC744 \uAC80\uD1A0\uD558\uACE0 \uD3B8\uC9D1\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            textColor: {
              $value: "{palette.color.gray.800}",
              targetVariable: "--atom-palette-gray-800"
            },
            headerBackground: {
              $value: "{palette.color.gray.50}",
              targetVariable: "--atom-palette-gray-50"
            },
            borderRadius: {
              $value: "{palette.radius.lg}",
              targetVariable: "--atom-radius-lg"
            },
            padding: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            },
            hoverBackground: {
              $value: "{palette.color.blue.50}",
              targetVariable: "--atom-palette-blue-50"
            },
            activeBackground: {
              $value: "{palette.color.blue.100}",
              targetVariable: "--atom-palette-blue-100"
            }
          }
        },
        "left-nav": {
          name: "\uC88C\uCE21 \uBAA8\uBC14\uC77C \uD0D0\uC0C9 \uC11C\uB78D (Left Navigation)",
          $description: "\uBAA8\uBC14\uC77C \uD658\uACBD\uC5D0\uC11C \uC0AC\uC774\uD2B8 \uC804\uCCB4 \uBA54\uB274 \uBC0F \uD504\uB85C\uD544 \uBC14\uB85C\uAC00\uAE30\uB97C \uC81C\uACF5\uD558\uB294 \uC88C\uCE21 \uC11C\uB78D",
          variableRole: "primary",
          type: {
            id: "mobile-navigation",
            name: "\uBAA8\uBC14\uC77C \uD0D0\uC0C9 \uC11C\uB78D (Mobile Navigation Drawer)",
            whenToUse: "\uBAA8\uBC14\uC77C \uBDF0\uD3EC\uD2B8\uB098 \uC881\uC740 \uD654\uBA74\uC5D0\uC11C \uAE00\uB85C\uBC8C \uB124\uBE44\uAC8C\uC774\uC158 \uBA54\uB274\uB97C \uC2AC\uB77C\uC774\uB4DC\uB85C \uC81C\uACF5\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            borderColor: {
              $value: "{palette.color.gray.800}",
              targetVariable: "--atom-palette-gray-800"
            },
            textColor: {
              $value: "{palette.color.gray.100}",
              targetVariable: "--atom-palette-gray-100"
            },
            headerBackground: {
              $value: "{palette.color.gray.950}",
              targetVariable: "--atom-palette-gray-950"
            },
            borderRadius: {
              $value: "{palette.radius.lg}",
              targetVariable: "--atom-radius-lg"
            },
            padding: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            },
            hoverBackground: {
              $value: "{palette.color.gray.800}",
              targetVariable: "--atom-palette-gray-800"
            },
            activeBackground: {
              $value: "{palette.color.gray.700}",
              targetVariable: "--atom-palette-gray-700"
            }
          }
        },
        "bottom-sheet": {
          name: "\uD558\uB2E8 \uD544\uD130 \uC2DC\uD2B8 (Bottom Sheet)",
          $description: "\uBAA8\uBC14\uC77C \uBDF0\uD3EC\uD2B8 \uD558\uB2E8\uC5D0\uC11C \uC704\uB85C \uC62C\uB77C\uC624\uB294 \uD544\uD130 \uBC0F \uC561\uC158 \uC2DC\uD2B8 \uC624\uBC84\uB808\uC774",
          variableRole: "primary",
          type: {
            id: "bottom-filter-sheet",
            name: "\uD558\uB2E8 \uD544\uD130/\uC791\uC5C5 \uC2DC\uD2B8 (Bottom Filter Sheet)",
            whenToUse: "\uBAA8\uBC14\uC77C \uC5C4\uC9C0 \uC601\uC5ED\uC5D0 \uCD5C\uC801\uD654\uB41C \uD544\uD130 \uC124\uC815, \uC815\uB82C \uC635\uC158, \uBD80\uAC00 \uC791\uC5C5 \uC561\uC158\uC744 \uB178\uCD9C\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            textColor: {
              $value: "{palette.color.gray.800}",
              targetVariable: "--atom-palette-gray-800"
            },
            headerBackground: {
              $value: "{palette.color.gray.50}",
              targetVariable: "--atom-palette-gray-50"
            },
            borderRadius: {
              $value: "{palette.radius.xl}",
              targetVariable: "--atom-radius-xl"
            },
            padding: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            },
            hoverBackground: {
              $value: "{palette.color.blue.50}",
              targetVariable: "--atom-palette-blue-50"
            },
            activeBackground: {
              $value: "{palette.color.blue.100}",
              targetVariable: "--atom-palette-blue-100"
            }
          }
        },
        "settings-panel": {
          name: "\uC124\uC815 \uC2AC\uB77C\uC774\uB4DC\uC624\uBC84 (Settings Panel)",
          $description: "\uC0AC\uC6A9\uC790 \uD658\uACBD\uC124\uC815, \uD14C\uB9C8 \uC635\uC158 \uBC0F \uC54C\uB9BC \uAD6C\uC131\uC744 \uC870\uC815\uD558\uB294 \uC2AC\uB77C\uC774\uB4DC \uD328\uB110",
          variableRole: "primary",
          type: {
            id: "settings-inspector",
            name: "\uD658\uACBD\uC124\uC815 \uC2AC\uB77C\uC774\uB4DC\uC624\uBC84 (Settings Slide-over)",
            whenToUse: "\uC0AC\uC6A9\uC790 \uD658\uACBD\uC124\uC815, \uD14C\uB9C8 \uC870\uC815, \uC2DC\uC2A4\uD15C \uD30C\uB77C\uBBF8\uD130 \uBCC0\uACBD \uB4F1 \uBCF4\uC870 \uC124\uC815 \uC791\uC5C5\uC744 \uBD84\uB9AC\uD558\uC5EC \uC81C\uACF5\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            textColor: {
              $value: "{palette.color.gray.800}",
              targetVariable: "--atom-palette-gray-800"
            },
            headerBackground: {
              $value: "{palette.color.gray.50}",
              targetVariable: "--atom-palette-gray-50"
            },
            borderRadius: {
              $value: "{palette.radius.lg}",
              targetVariable: "--atom-radius-lg"
            },
            padding: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            },
            hoverBackground: {
              $value: "{palette.color.blue.50}",
              targetVariable: "--atom-palette-blue-50"
            },
            activeBackground: {
              $value: "{palette.color.blue.100}",
              targetVariable: "--atom-palette-blue-100"
            }
          }
        }
      }
    },
    toast: {
      name: "Toast (\uD1A0\uC2A4\uD2B8 \uC54C\uB9BC)",
      category: "Feedback",
      $description: "\uC791\uC5C5 \uACB0\uACFC \uD53C\uB4DC\uBC31 \uBC0F \uC0C1\uD0DC \uBCC0\uD654\uB97C \uD654\uBA74 \uAD6C\uC11D\uC5D0 \uC77C\uC2DC\uC801\uC73C\uB85C \uC54C\uB9AC\uB294 \uD50C\uB85C\uD305 \uD1A0\uC2A4\uD2B8 \uCEF4\uD3EC\uB10C\uD2B8",
      sourceFile: "components/ui/Toast.tsx",
      properties: [
        {
          key: "background",
          label: "\uC11C\uD53C\uC2A4 \uBC30\uACBD\uC0C9 (Background)",
          category: "color",
          defaultPaletteId: "--atom-palette-white"
        },
        {
          key: "borderColor",
          label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-200"
        },
        {
          key: "textColor",
          label: "\uBCF8\uBB38 \uD14D\uC2A4\uD2B8 (Text Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-800"
        },
        {
          key: "iconColor",
          label: "\uC544\uC774\uCF58 \uC0C9\uC0C1 (Icon Color)",
          category: "color",
          defaultPaletteId: "--atom-color-primary"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-md"
        },
        {
          key: "padding",
          label: "\uB0B4\uBD80 \uD328\uB529 (Padding)",
          category: "spacing",
          defaultPaletteId: "--atom-space-4"
        },
        {
          key: "hoverBackground",
          label: "\uD638\uBC84 \uBC30\uACBD\uC0C9 (Hover BG)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-50"
        },
        {
          key: "activeBackground",
          label: "\uD65C\uC131 \uBC30\uACBD\uC0C9 (Active BG)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-100"
        }
      ],
      types: [
        {
          id: "default-type",
          name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
          description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "outlined-type",
          name: "Outlined (\uC678\uACFD\uC120\uD615)",
          description: "\uD14C\uB450\uB9AC\uB97C \uC911\uC2EC\uC73C\uB85C \uAC00\uBCCD\uAC8C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uBCF4\uC870 \uB514\uC790\uC778 \uC591\uC2DD",
          whenToUse: "\uC8FC\uBCC0 \uCF58\uD150\uCE20\uC640\uC758 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uC904\uC774\uACE0 \uC2F6\uC744 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        info: {
          name: "\uC548\uB0B4 \uD1A0\uC2A4\uD2B8 (Info Toast)",
          $description: "\uC0C8\uB85C\uC6B4 \uC2DC\uC2A4\uD15C \uC54C\uB9BC\uC774\uB098 \uC77C\uBC18 \uC815\uBCF4\uB97C \uC804\uB2EC\uD558\uB294 \uBE14\uB8E8 \uD1A4\uC758 \uC548\uB0B4 \uD1A0\uC2A4\uD2B8",
          variableRole: "info",
          type: {
            id: "info-notification",
            name: "\uC77C\uBC18 \uC548\uB0B4 \uC54C\uB9BC (Informational Notification)",
            whenToUse: "\uC2DC\uC2A4\uD15C \uC5C5\uB370\uC774\uD2B8, \uD074\uB9BD\uBCF4\uB4DC \uBCF5\uC0AC \uC644\uB8CC, \uC0C8\uB85C\uC6B4 \uC54C\uB9BC \uC218\uC2E0 \uB4F1 \uC77C\uBC18\uC801\uC778 \uC0C1\uD0DC \uC815\uBCF4\uB97C \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uC548\uB0B4\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "info",
            label: "\uC548\uB0B4/\uC815\uBCF4 (Info)",
            meaning: "\uD30C\uB791\uC740 \uC548\uB0B4! \uC77C\uBC18 \uB3C4\uC6C0\uB9D0, \uC2E0\uADDC \uAE30\uB2A5 \uBC30\uC9C0 \uB4F1 \uC2DC\uC2A4\uD15C \uC815\uBCF4 \uACE0\uC9C0\uB97C \uB098\uD0C0\uB0B4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{palette.color.blue.200}",
              targetVariable: "--atom-palette-blue-200"
            },
            textColor: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            iconColor: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            padding: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            },
            hoverBackground: {
              $value: "{palette.color.blue.50}",
              targetVariable: "--atom-palette-blue-50"
            },
            activeBackground: {
              $value: "{palette.color.blue.100}",
              targetVariable: "--atom-palette-blue-100"
            }
          }
        },
        success: {
          name: "\uC131\uACF5 \uC644\uB8CC \uD1A0\uC2A4\uD2B8 (Success Toast)",
          $description: "\uC791\uC5C5\uC774 \uC131\uACF5\uC801\uC73C\uB85C \uC800\uC7A5\uB418\uAC70\uB098 \uC644\uB8CC\uB418\uC5C8\uC74C\uC744 \uC804\uB2EC\uD558\uB294 \uC5D0\uBA54\uB784\uB4DC \uD1A0\uC2A4\uD2B8",
          variableRole: "success",
          type: {
            id: "success-feedback",
            name: "\uC131\uACF5 \uC644\uB8CC \uD53C\uB4DC\uBC31 (Operation Success)",
            whenToUse: "\uB370\uC774\uD130 \uC800\uC7A5, \uC804\uC1A1 \uC644\uB8CC, \uD56D\uBAA9 \uC0DD\uC131 \uB4F1 \uC0AC\uC6A9\uC790\uC758 \uC791\uC5C5\uC774 \uC131\uACF5\uC801\uC73C\uB85C \uCC98\uB9AC\uB418\uC5C8\uC74C\uC744 \uC2E0\uC18D\uD788 \uD53C\uB4DC\uBC31\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "success",
            label: "\uC131\uACF5/\uC644\uB8CC (Success)",
            meaning: "\uCD08\uB85D\uC740 \uC131\uACF5! \uACB0\uC81C \uC644\uB8CC, \uC815\uC0C1 \uAC00\uB3D9, \uB370\uC774\uD130 \uC800\uC7A5 \uC644\uB8CC \uB4F1 \uAE0D\uC815\uC801 \uACB0\uACFC\uB97C \uC2DC\uAC01\uD654\uD558\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{palette.color.emerald.200}",
              targetVariable: "--atom-palette-emerald-200"
            },
            textColor: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            iconColor: {
              $value: "{theme.semantic.success}",
              targetVariable: "--atom-color-success"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            padding: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            },
            hoverBackground: {
              $value: "{palette.color.emerald.50}",
              targetVariable: "--atom-palette-emerald-50"
            },
            activeBackground: {
              $value: "{palette.color.emerald.100}",
              targetVariable: "--atom-palette-emerald-100"
            }
          }
        },
        warning: {
          name: "\uC8FC\uC758 \uC694\uB9DD \uD1A0\uC2A4\uD2B8 (Warning Toast)",
          $description: "\uC138\uC158 \uB9CC\uB8CC\uB098 \uB124\uD2B8\uC6CC\uD06C \uBD88\uC548\uC815 \uB4F1 \uC8FC\uC758\uAC00 \uD544\uC694\uD55C \uC0C1\uD669\uC744 \uC54C\uB9AC\uB294 \uC570\uBC84 \uD1A0\uC2A4\uD2B8",
          variableRole: "warning",
          type: {
            id: "warning-alert",
            name: "\uC8FC\uC758 \uC694\uB9DD \uC54C\uB9BC (Warning Caution)",
            whenToUse: "\uB124\uD2B8\uC6CC\uD06C \uC9C0\uC5F0, \uC138\uC158 \uB9CC\uB8CC \uC784\uBC15, \uC800\uC7A5\uB418\uC9C0 \uC54A\uC740 \uBCC0\uACBD\uC0AC\uD56D \uB4F1 \uC8FC\uC758\uAC00 \uD544\uC694\uD55C \uBE44\uCE58\uBA85\uC801 \uC0C1\uD669\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "warning",
            label: "\uC8FC\uC758/\uACBD\uACE0 (Warning)",
            meaning: "\uB178\uB791\uC740 \uACBD\uACE0! \uC8FC\uC758 \uD658\uAE30, \uB9CC\uB8CC \uC784\uBC15, \uB300\uAE30/\uBCF4\uB958 \uB4F1 \uC0AC\uC6A9\uC790\uC758 \uCD94\uAC00 \uD655\uC778\uC774 \uD544\uC694\uD55C \uC0C1\uD669\uC744 \uC54C\uB9AC\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{palette.color.amber.200}",
              targetVariable: "--atom-palette-amber-200"
            },
            textColor: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            iconColor: {
              $value: "{theme.semantic.warning}",
              targetVariable: "--atom-color-warning"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            padding: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            },
            hoverBackground: {
              $value: "{palette.color.amber.50}",
              targetVariable: "--atom-palette-amber-50"
            },
            activeBackground: {
              $value: "{palette.color.amber.100}",
              targetVariable: "--atom-palette-amber-100"
            }
          }
        },
        danger: {
          name: "\uC624\uB958 \uACBD\uACE0 \uD1A0\uC2A4\uD2B8 (Danger Toast)",
          $description: "\uC694\uCCAD \uC2E4\uD328\uB098 \uC608\uC678 \uBC1C\uC0DD\uC744 \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uC989\uC2DC \uC804\uB2EC\uD558\uB294 \uB85C\uC988 \uB808\uB4DC \uD1A0\uC2A4\uD2B8",
          variableRole: "danger",
          type: {
            id: "error-alert",
            name: "\uC624\uB958 \uBC1C\uC0DD \uACBD\uACE0 (Error Alert)",
            whenToUse: "\uC694\uCCAD \uC2E4\uD328, \uC778\uC99D \uC624\uB958, \uC720\uD6A8\uC131 \uAC80\uC99D \uC2E4\uD328 \uB4F1 \uC989\uAC01\uC801\uC778 \uC7AC\uC2DC\uB3C4\uB098 \uD655\uC778\uC774 \uD544\uC694\uD55C \uAE34\uAE09 \uBB38\uC81C\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "danger",
            label: "\uC704\uD5D8/\uC5D0\uB7EC (Danger / Destructive)",
            meaning: "\uBE68\uAC15\uC740 \uC704\uD5D8! \uC601\uAD6C \uC0AD\uC81C, \uACC4\uC57D \uD574\uC9C0, \uBCF5\uAD6C \uBD88\uAC00 \uC791\uC5C5 \uB4F1 \uCE58\uBA85\uC801 \uACB0\uACFC\uB97C \uACBD\uACE0\uD558\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{palette.color.rose.200}",
              targetVariable: "--atom-palette-rose-200"
            },
            textColor: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            iconColor: {
              $value: "{theme.semantic.danger}",
              targetVariable: "--atom-color-danger"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            padding: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            },
            hoverBackground: {
              $value: "{palette.color.rose.50}",
              targetVariable: "--atom-palette-rose-50"
            },
            activeBackground: {
              $value: "{palette.color.rose.100}",
              targetVariable: "--atom-palette-rose-100"
            }
          }
        },
        "action-undo": {
          name: "\uC2E4\uD589 \uCDE8\uC18C \uC561\uC158 \uD1A0\uC2A4\uD2B8 (Action Undo Toast)",
          $description: "\uC0AD\uC81C\uB098 \uC774\uB3D9 \uC791\uC5C5\uC744 \uB418\uB3CC\uB9B4 \uC218 \uC788\uB294 \uC2E4\uD589 \uCDE8\uC18C \uBC84\uD2BC\uC774 \uD3EC\uD568\uB41C \uB2E4\uD06C \uBAA8\uB358 \uD1A0\uC2A4\uD2B8",
          variableRole: "primary",
          type: {
            id: "action-undo",
            name: "\uC561\uC158 \uC2E4\uD589 \uCDE8\uC18C (Action with Undo)",
            whenToUse: "\uD56D\uBAA9 \uC0AD\uC81C\uB098 \uC774\uB3D9 \uD6C4 \uC77C\uC815 \uC2DC\uAC04 \uB3D9\uC548 \uC0AC\uC6A9\uC790\uAC00 \uD574\uB2F9 \uC791\uC5C5\uC744 \uB418\uB3CC\uB9B4 \uC218 \uC788\uB294 Undo \uBC84\uD2BC\uC744 \uC81C\uACF5\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            borderColor: {
              $value: "{palette.color.gray.800}",
              targetVariable: "--atom-palette-gray-800"
            },
            textColor: {
              $value: "{palette.color.gray.100}",
              targetVariable: "--atom-palette-gray-100"
            },
            iconColor: {
              $value: "{palette.color.blue.400}",
              targetVariable: "--atom-palette-blue-400"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            padding: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            },
            hoverBackground: {
              $value: "{palette.color.gray.800}",
              targetVariable: "--atom-palette-gray-800"
            },
            activeBackground: {
              $value: "{palette.color.gray.700}",
              targetVariable: "--atom-palette-gray-700"
            }
          }
        }
      }
    },
    container: {
      name: "Container (\uCEE8\uD14C\uC774\uB108)",
      category: "Layout",
      $description: "\uD654\uBA74 \uB108\uBE44\uC5D0 \uB9DE\uCDB0 \uCD5C\uB300 \uD3ED\uACFC \uC88C\uC6B0 \uC5EC\uBC31(Gutter)\uC744 \uC77C\uC815\uD558\uAC8C \uC720\uC9C0\uD558\uB294 \uC911\uC2EC \uB808\uC774\uC544\uC6C3 \uB798\uD37C",
      sourceFile: "components/ui/Container.tsx",
      properties: [
        {
          key: "background",
          label: "\uCEE8\uD14C\uC774\uB108 \uBC30\uACBD\uC0C9 (Background)",
          category: "color",
          defaultPaletteId: "--atom-palette-white"
        },
        {
          key: "borderColor",
          label: "\uC678\uACFD\uC120 \uC0C9\uC0C1 (Border Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-200"
        },
        {
          key: "textColor",
          label: "\uB0B4\uBD80 \uD14D\uC2A4\uD2B8 (Text Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-900"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-lg"
        },
        {
          key: "paddingX",
          label: "\uC88C\uC6B0 \uAC70\uD130 \uC5EC\uBC31 (Gutter X)",
          category: "spacing",
          defaultPaletteId: "--atom-space-6"
        },
        {
          key: "paddingY",
          label: "\uC0C1\uD558 \uD328\uB529 (Padding Y)",
          category: "spacing",
          defaultPaletteId: "--atom-space-4"
        }
      ],
      types: [
        {
          id: "boxed",
          name: "Boxed (\uD45C\uC900 \uC911\uC559 \uC815\uB82C \uCEE8\uD14C\uC774\uB108)",
          description: "\uCD5C\uB300 \uB108\uBE44(max-width)\uC640 \uC88C\uC6B0 \uAC70\uD130(gutter)\uB97C \uC720\uC9C0\uD558\uB294 \uD45C\uC900 \uD398\uC774\uC9C0 \uCEE8\uD14C\uC774\uB108",
          whenToUse: "\uB300\uBD80\uBD84\uC758 \uBCF8\uBB38 \uCF58\uD150\uCE20, \uB300\uC2DC\uBCF4\uB4DC, \uBB38\uC11C \uD398\uC774\uC9C0\uC758 \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uB798\uD37C\uB85C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "fluid",
          name: "Fluid (\uD480 \uC640\uC774\uB4DC \uCEE8\uD14C\uC774\uB108)",
          description: "\uD654\uBA74 \uC804\uCCB4 \uB108\uBE44\uB97C \uCC44\uC6B0\uBA70 \uC88C\uC6B0 \uC5EC\uBC31\uB9CC \uC720\uC9C0\uD558\uB294 \uD655\uC7A5\uD615 \uCEE8\uD14C\uC774\uB108",
          whenToUse: "\uB370\uC774\uD130 \uADF8\uB9AC\uB4DC, \uCE94\uBC84\uC2A4, \uC2A4\uD29C\uB514\uC624 \uB4F1 \uB113\uC740 \uC791\uC5C5 \uACF5\uAC04\uC774 \uD544\uC694\uD55C \uD654\uBA74\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "bordered",
          name: "Bordered (\uD14C\uB450\uB9AC \uC139\uC158 \uCEE8\uD14C\uC774\uB108)",
          description: "\uC678\uACFD\uC120\uACFC \uACE1\uB960\uC774 \uC801\uC6A9\uB418\uC5B4 \uB3C5\uB9BD\uB41C \uC139\uC158 \uAD6C\uD68D\uC744 \uD615\uC131\uD558\uB294 \uCE74\uB4DC\uD615 \uCEE8\uD14C\uC774\uB108",
          whenToUse: "\uC124\uC815 \uADF8\uB8F9, \uC694\uC57D \uD328\uB110 \uB4F1 \uC2DC\uAC01\uC801 \uACBD\uACC4\uAC00 \uD544\uC694\uD55C \uCEE8\uD14C\uC774\uB108\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "centered",
          name: "Centered (\uB0B4\uB85C\uC6B0 \uD3EC\uCEE4\uC2A4 \uCEE8\uD14C\uC774\uB108)",
          description: "\uC77D\uAE30 \uAC00\uB3C5\uC131\uC744 \uC704\uD574 \uC881\uC740 \uD3ED(sm/md)\uC73C\uB85C \uC911\uC559 \uC9D1\uC911 \uBC30\uCE58\uD55C \uCEE8\uD14C\uC774\uB108",
          whenToUse: "\uB85C\uADF8\uC778 \uD3FC, \uC544\uD2F0\uD074 \uBCF8\uBB38, \uCCB4\uD06C\uC544\uC6C3 \uB2E8\uACC4 \uB4F1\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        standard: {
          name: "\uD45C\uC900 \uCF58\uD150\uCE20 \uCEE8\uD14C\uC774\uB108 (Standard Boxed)",
          $description: "\uC77C\uBC18 \uBB38\uC11C \uBC0F \uB300\uC2DC\uBCF4\uB4DC \uBCF8\uBB38\uC744 \uAC10\uC2F8\uB294 \uAE30\uBCF8 1280px \uAE30\uC900 \uCEE8\uD14C\uC774\uB108",
          variableRole: "primary",
          type: {
            id: "container-standard",
            name: "\uD45C\uC900 \uCF58\uD150\uCE20 \uCEE8\uD14C\uC774\uB108 (Standard Boxed)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 standard \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            textColor: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            borderRadius: {
              $value: "{palette.radius.lg}",
              targetVariable: "--atom-radius-lg"
            },
            paddingX: {
              $value: "{palette.spacing.6}",
              targetVariable: "--atom-space-6"
            },
            paddingY: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            }
          }
        },
        surface: {
          name: "\uAC15\uC870 \uC11C\uD53C\uC2A4 \uCEE8\uD14C\uC774\uB108 (Subtle Surface)",
          $description: "\uD788\uC5B4\uB85C \uC139\uC158\uC774\uB098 \uC694\uC57D \uBE14\uB85D\uC744 \uAD6C\uBD84\uD558\uAE30 \uC704\uD574 \uBCF4\uC870 \uBC30\uACBD\uC0C9\uC774 \uC785\uD600\uC9C4 \uCEE8\uD14C\uC774\uB108",
          variableRole: "primary",
          type: {
            id: "container-surface",
            name: "\uAC15\uC870 \uC11C\uD53C\uC2A4 \uCEE8\uD14C\uC774\uB108 (Subtle Surface)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 surface \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.gray.50}",
              targetVariable: "--atom-palette-gray-50"
            },
            borderColor: {
              $value: "{palette.color.gray.300}",
              targetVariable: "--atom-palette-gray-300"
            },
            textColor: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            borderRadius: {
              $value: "{palette.radius.xl}",
              targetVariable: "--atom-radius-xl"
            },
            paddingX: {
              $value: "{palette.spacing.8}",
              targetVariable: "--atom-space-8"
            },
            paddingY: {
              $value: "{palette.spacing.6}",
              targetVariable: "--atom-space-6"
            }
          }
        },
        compact: {
          name: "\uBAA8\uBC14\uC77C\xB7\uB0B4\uB85C\uC6B0 \uCEE8\uD14C\uC774\uB108 (Compact Focused)",
          $description: "\uACB0\uC81C/\uB85C\uADF8\uC778 \uB4F1 \uB2E8\uC77C \uD0DC\uC2A4\uD06C \uC9D1\uC911\uC744 \uC704\uD55C \uCEF4\uD329\uD2B8 \uB108\uBE44 \uCEE8\uD14C\uC774\uB108",
          variableRole: "primary",
          type: {
            id: "container-compact",
            name: "\uBAA8\uBC14\uC77C\xB7\uB0B4\uB85C\uC6B0 \uCEE8\uD14C\uC774\uB108 (Compact Focused)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 compact \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{palette.color.blue.200}",
              targetVariable: "--atom-palette-blue-200"
            },
            textColor: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            paddingX: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            },
            paddingY: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            }
          }
        }
      }
    },
    layout: {
      name: "Layout & Stack (\uB808\uC774\uC544\uC6C3 & \uC2A4\uD0DD)",
      category: "Layout",
      $description: "\uC694\uC18C \uAC04 \uC77C\uC815\uD55C \uAC04\uACA9(Gap)\uACFC \uB2E4\uB2E8 \uADF8\uB9AC\uB4DC, \uC571 \uC258 \uBC30\uCE58\uB97C \uC81C\uC5B4\uD558\uB294 \uAD6C\uC870\uC801 \uB808\uC774\uC544\uC6C3 \uD504\uB9AC\uBBF8\uD2F0\uBE0C",
      sourceFile: "components/ui/Layout.tsx",
      properties: [
        {
          key: "background",
          label: "\uC140 \uBC30\uACBD\uC0C9 (Background)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-50"
        },
        {
          key: "borderColor",
          label: "\uAC00\uC774\uB4DC \uD14C\uB450\uB9AC (Border Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-200"
        },
        {
          key: "textColor",
          label: "\uB77C\uBCA8 \uC0C9\uC0C1 (Text Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-800"
        },
        {
          key: "gap",
          label: "\uC544\uC774\uD15C \uAC04\uACA9 (Gap Spacing)",
          category: "spacing",
          defaultPaletteId: "--atom-space-4"
        },
        {
          key: "padding",
          label: "\uCEE8\uD14C\uC774\uB108 \uD328\uB529 (Padding)",
          category: "spacing",
          defaultPaletteId: "--atom-space-4"
        },
        {
          key: "borderRadius",
          label: "\uC140 \uBAA8\uC11C\uB9AC \uACE1\uB960 (Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-md"
        }
      ],
      types: [
        {
          id: "stack-vertical",
          name: "Vertical Stack (\uC218\uC9C1 \uC2A4\uD0DD)",
          description: "\uC77C\uC815\uD55C gap \uAC04\uACA9\uC73C\uB85C \uC694\uC18C\uB4E4\uC744 \uC218\uC9C1\uC73C\uB85C \uC313\uB294 1\uCC28\uC6D0 \uC2A4\uD0DD \uB808\uC774\uC544\uC6C3",
          whenToUse: "\uD3FC \uD544\uB4DC, \uCE74\uB4DC \uB9AC\uC2A4\uD2B8, \uC124\uC815 \uC139\uC158\uC744 \uC704\uC544\uB798\uB85C \uC815\uB82C\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "stack-horizontal",
          name: "Horizontal Stack (\uC218\uD3C9 \uC2A4\uD0DD)",
          description: "\uC544\uC774\uD15C\uB4E4\uC744 \uC218\uD3C9 \uD589\uC73C\uB85C \uADE0\uC77C\uD558\uAC8C \uB098\uC5F4\uD558\uB294 \uC778\uB77C\uC778 \uD50C\uB809\uC2A4 \uC2A4\uD0DD",
          whenToUse: "\uD234\uBC14 \uC561\uC158, \uBC30\uC9C0 \uBAA9\uB85D, \uD3FC \uB77C\uBCA8-\uC785\uB825 \uC9DD\uC744 \uBC30\uCE58\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "grid-3col",
          name: "Responsive Grid (\uBC18\uC751\uD615 \uADF8\uB9AC\uB4DC)",
          description: "\uBDF0\uD3EC\uD2B8\uC5D0 \uB9DE\uCDB0 \uC5F4(Column) \uAC1C\uC218\uAC00 \uC720\uB3D9\uC801\uC73C\uB85C \uC804\uD658\uB418\uB294 \uB2E4\uB2E8 \uADF8\uB9AC\uB4DC",
          whenToUse: "\uB300\uC2DC\uBCF4\uB4DC KPI \uCE74\uB4DC, \uCEF4\uD3EC\uB10C\uD2B8 \uCE74\uD0C8\uB85C\uADF8 \uAC24\uB7EC\uB9AC \uB4F1\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "app-shell",
          name: "App Shell (\uC571 \uC258 \uACE8\uACA9)",
          description: "\uD5E4\uB354\xB7\uC0AC\uC774\uB4DC\uBC14\xB7\uBA54\uC778 \uBCF8\uBB38\xB7\uD478\uD130\uB85C \uAD6C\uC131\uB41C \uC804\uCCB4 \uC560\uD50C\uB9AC\uCF00\uC774\uC158 \uC258 \uAD6C\uC870",
          whenToUse: "SaaS \uCF58\uC194, \uC5B4\uB4DC\uBBFC \uB300\uC2DC\uBCF4\uB4DC, \uC2A4\uD29C\uB514\uC624 \uBA54\uC778 \uD504\uB808\uC784\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        balanced: {
          name: "\uD45C\uC900 \uADE0\uD615 \uAC04\uACA9 (Balanced Stack)",
          $description: "16px \uAE30\uBCF8 \uAC04\uACA9\uC73C\uB85C \uCE74\uB4DC\uC640 \uC785\uB825 \uD544\uB4DC\uB97C \uC815\uAC08\uD558\uAC8C \uBC30\uCE58\uD558\uB294 \uD45C\uC900 \uC2A4\uD0DD",
          variableRole: "primary",
          type: {
            id: "layout-balanced",
            name: "\uD45C\uC900 \uADE0\uD615 \uAC04\uACA9 (Balanced Stack)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 balanced \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.gray.50}",
              targetVariable: "--atom-palette-gray-50"
            },
            borderColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            textColor: {
              $value: "{palette.color.gray.800}",
              targetVariable: "--atom-palette-gray-800"
            },
            gap: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            },
            padding: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            }
          }
        },
        dense: {
          name: "\uACE0\uBC00\uB3C4 \uCEF4\uD329\uD2B8 (Dense Grid)",
          $description: "8px \uC870\uBC00\uD55C \uAC04\uACA9\uC73C\uB85C \uB300\uB7C9 \uC815\uBCF4\uB97C \uC555\uCD95 \uBC30\uCE58\uD558\uB294 \uC5B4\uB4DC\uBBFC \uADF8\uB9AC\uB4DC \uB808\uC774\uC544\uC6C3",
          variableRole: "primary",
          type: {
            id: "layout-dense",
            name: "\uACE0\uBC00\uB3C4 \uCEF4\uD329\uD2B8 (Dense Grid)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 dense \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{palette.color.gray.300}",
              targetVariable: "--atom-palette-gray-300"
            },
            textColor: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            gap: {
              $value: "{palette.spacing.2}",
              targetVariable: "--atom-space-2"
            },
            padding: {
              $value: "{palette.spacing.3}",
              targetVariable: "--atom-space-3"
            },
            borderRadius: {
              $value: "{palette.radius.sm}",
              targetVariable: "--atom-radius-sm"
            }
          }
        },
        spacious: {
          name: "\uC5EC\uC720\uB85C\uC6B4 \uC139\uC158 (Spacious Editorial)",
          $description: "24px \uC774\uC0C1\uC758 \uB109\uB109\uD55C \uC5EC\uBC31\uC73C\uB85C \uCF58\uD150\uCE20 \uBAB0\uC785\uB3C4\uB97C \uB192\uC774\uB294 \uB79C\uB529\xB7\uC1FC\uCF00\uC774\uC2A4 \uB808\uC774\uC544\uC6C3",
          variableRole: "primary",
          type: {
            id: "layout-spacious",
            name: "\uC5EC\uC720\uB85C\uC6B4 \uC139\uC158 (Spacious Editorial)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 spacious \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.blue.50}",
              targetVariable: "--atom-palette-blue-50"
            },
            borderColor: {
              $value: "{palette.color.blue.200}",
              targetVariable: "--atom-palette-blue-200"
            },
            textColor: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            gap: {
              $value: "{palette.spacing.6}",
              targetVariable: "--atom-space-6"
            },
            padding: {
              $value: "{palette.spacing.6}",
              targetVariable: "--atom-space-6"
            },
            borderRadius: {
              $value: "{palette.radius.lg}",
              targetVariable: "--atom-radius-lg"
            }
          }
        }
      }
    },
    tree: {
      name: "Tree View (\uD2B8\uB9AC \uBDF0)",
      category: "Data",
      $description: "\uACC4\uCE35\uD615 \uD3F4\uB354\xB7\uD30C\uC77C\xB7\uCE74\uD14C\uACE0\uB9AC \uB178\uB4DC\uB97C \uC811\uACE0 \uD3BC\uCE58\uBA70 \uD0D0\uC0C9\uD558\uB294 \uC778\uD130\uB799\uD2F0\uBE0C \uD2B8\uB9AC \uCEF4\uD3EC\uB10C\uD2B8",
      sourceFile: "components/ui/Tree.tsx",
      properties: [
        {
          key: "background",
          label: "\uD328\uB110 \uBC30\uACBD\uC0C9 (Background)",
          category: "color",
          defaultPaletteId: "--atom-palette-white"
        },
        {
          key: "borderColor",
          label: "\uD328\uB110 \uD14C\uB450\uB9AC (Border Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-200"
        },
        {
          key: "textColor",
          label: "\uAE30\uBCF8 \uB178\uB4DC \uD14D\uC2A4\uD2B8 (Text Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-800"
        },
        {
          key: "activeBackground",
          label: "\uC120\uD0DD \uB178\uB4DC \uBC30\uACBD (Selected BG)",
          category: "color",
          defaultPaletteId: "--atom-palette-blue-50"
        },
        {
          key: "activeText",
          label: "\uC120\uD0DD \uB178\uB4DC \uD14D\uC2A4\uD2B8 (Selected Text)",
          category: "color",
          defaultPaletteId: "--atom-color-primary"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-md"
        },
        {
          key: "padding",
          label: "\uCEE8\uD14C\uC774\uB108 \uD328\uB529 (Padding)",
          category: "spacing",
          defaultPaletteId: "--atom-space-3"
        }
      ],
      types: [
        {
          id: "directory",
          name: "Directory (\uD30C\uC77C \uD0D0\uC0C9 \uD2B8\uB9AC)",
          description: "\uD3F4\uB354\uC640 \uD30C\uC77C\uC744 \uC810\uC120 \uAC00\uC774\uB4DC \uBC0F \uC811\uAE30/\uD3BC\uCE58\uAE30 \uD654\uC0B4\uD45C\uB85C \uD45C\uD604\uD558\uB294 \uAE30\uBCF8 \uD2B8\uB9AC",
          whenToUse: "\uD504\uB85C\uC81D\uD2B8 \uD30C\uC77C \uD0D0\uC0C9\uAE30, MIB/OID \uD2B8\uB9AC, \uB2E4\uB2E8\uACC4 \uCE74\uD14C\uACE0\uB9AC \uD0D0\uC0C9\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        explorer: {
          name: "\uD30C\uC77C \uD0D0\uC0C9\uAE30 \uD2B8\uB9AC (File Explorer)",
          $description: "\uC88C\uCE21 \uD328\uB110\uC5D0 \uBC30\uCE58\uB418\uC5B4 \uC18C\uC2A4 \uCF54\uB4DC\uB098 \uB514\uC790\uC778 \uD1A0\uD070 \uACC4\uCE35\uC744 \uD0D0\uC0C9\uD558\uB294 \uAE30\uBCF8 \uD2B8\uB9AC",
          variableRole: "primary",
          type: {
            id: "tree-explorer",
            name: "\uD30C\uC77C \uD0D0\uC0C9\uAE30 \uD2B8\uB9AC (File Explorer)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 explorer \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            textColor: {
              $value: "{palette.color.gray.800}",
              targetVariable: "--atom-palette-gray-800"
            },
            activeBackground: {
              $value: "{palette.color.blue.50}",
              targetVariable: "--atom-palette-blue-50"
            },
            activeText: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            padding: {
              $value: "{palette.spacing.3}",
              targetVariable: "--atom-space-3"
            }
          }
        },
        "dark-sidebar": {
          name: "\uB2E4\uD06C \uCF58\uC194 \uD2B8\uB9AC (Dark Console Tree)",
          $description: "\uAC1C\uBC1C\uC790 IDE \uBC0F \uC778\uD504\uB77C \uAD00\uB9AC \uB3C4\uAD6C\uC5D0 \uC5B4\uC6B8\uB9AC\uB294 \uB2E4\uD06C \uC11C\uD53C\uC2A4 \uD2B8\uB9AC",
          variableRole: "primary",
          type: {
            id: "tree-dark-sidebar",
            name: "\uB2E4\uD06C \uCF58\uC194 \uD2B8\uB9AC (Dark Console Tree)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 dark-sidebar \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            borderColor: {
              $value: "{palette.color.gray.800}",
              targetVariable: "--atom-palette-gray-800"
            },
            textColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            activeBackground: {
              $value: "{palette.color.blue.600}",
              targetVariable: "--atom-palette-blue-600"
            },
            activeText: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            padding: {
              $value: "{palette.spacing.3}",
              targetVariable: "--atom-space-3"
            }
          }
        }
      }
    },
    "token-select": {
      name: "TokenSelect (\uD1A0\uD070 \uAC80\uC0C9 \uB4DC\uB86D\uB2E4\uC6B4)",
      category: "Form",
      $description: "\uB514\uC790\uC778 \uD1A0\uD070\uBA85, CSS \uBCC0\uC218 ID, \uCEEC\uB7EC \uC2A4\uC640\uCE58 \uBC0F \uACC4\uC5F4 \uD544\uD130\uB97C \uC2E4\uC2DC\uAC04 \uAC80\uC0C9\xB7\uC120\uD0DD\uD558\uB294 \uC804\uBB38 \uC140\uB809\uD2B8 \uCEF4\uD3EC\uB10C\uD2B8",
      sourceFile: "components/ui/TokenSelect.tsx",
      properties: [
        {
          key: "background",
          label: "\uD2B8\uB9AC\uAC70 \uBC30\uACBD\uC0C9 (Background)",
          category: "color",
          defaultPaletteId: "--atom-palette-white"
        },
        {
          key: "borderColor",
          label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-300"
        },
        {
          key: "textColor",
          label: "\uD14D\uC2A4\uD2B8 \uC0C9\uC0C1 (Text Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-900"
        },
        {
          key: "focusBorderColor",
          label: "\uC5F4\uB9BC/\uD3EC\uCEE4\uC2A4 \uBCF4\uB354 (Focus Border)",
          category: "color",
          defaultPaletteId: "--atom-color-primary"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-sm"
        },
        {
          key: "paddingX",
          label: "\uC88C\uC6B0 \uD328\uB529 (Padding X)",
          category: "spacing",
          defaultPaletteId: "--atom-space-2-5"
        }
      ],
      types: [
        {
          id: "outlined",
          name: "Outlined (\uD45C\uC900 \uAC80\uC0C9 \uB4DC\uB86D\uB2E4\uC6B4)",
          description: "\uBA85\uD655\uD55C 1px \uD14C\uB450\uB9AC\uC640 \uAC80\uC0C9 \uC778\uD48B, \uCEEC\uB7EC \uC2A4\uC640\uCE58 \uD504\uB9AC\uBDF0\uB97C \uC81C\uACF5\uD558\uB294 \uD45C\uC900 \uD1A0\uD070 \uC140\uB809\uD2B8",
          whenToUse: "\uC778\uC2A4\uD399\uD130 \uC18D\uC131 \uBC14\uC778\uB529, \uD14C\uB9C8 \uC5D0\uB514\uD130 \uD1A0\uD070 \uC120\uD0DD \uB4F1 \uC815\uBC00\uD55C \uD1A0\uD070 \uC870\uD68C\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "filled",
          name: "Filled (\uBC30\uACBD \uCC44\uC6C0\uD615 \uC140\uB809\uD2B8)",
          description: "\uC740\uC740\uD55C \uC11C\uD53C\uC2A4 \uBC30\uACBD\uC774 \uCC44\uC6CC\uC838 \uD074\uB9AD \uC601\uC5ED\uC774 \uBA85\uD655\uD55C \uD544\uD130\uB9C1\uC6A9 \uD1A0\uD070 \uC140\uB809\uD2B8",
          whenToUse: "\uD234\uBC14 \uD544\uD130, \uBAA8\uB2EC \uC0C1\uB2E8 \uBE60\uB978 \uD1A0\uD070 \uC804\uD658 \uCEE8\uD2B8\uB864\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "subtle",
          name: "Subtle (\uBBF8\uB2C8\uBA40 \uC778\uB77C\uC778 \uC140\uB809\uD2B8)",
          description: "\uD14C\uB450\uB9AC\uB97C \uC228\uAE30\uACE0 \uD638\uBC84 \uC2DC\uC5D0\uB9CC \uBC18\uC751\uD558\uC5EC \uC881\uC740 \uACF5\uAC04\uC5D0 \uB179\uC544\uB4DC\uB294 \uC778\uB77C\uC778 \uC140\uB809\uD2B8",
          whenToUse: "\uD14C\uC774\uBE14 \uC140 \uB0B4\uBD80 \uD3B8\uC9D1, \uACE0\uBC00\uB3C4 \uC778\uC2A4\uD399\uD130 \uD5E4\uB354\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        primary: {
          name: "\uD45C\uC900 \uD1A0\uD070 \uAC80\uC0C9 (Primary Token Picker)",
          $description: "\uC778\uC2A4\uD399\uD130\uC640 \uD14C\uB9C8 \uB9E4\uB2C8\uC800\uC5D0\uC11C \uCEEC\uB7EC/\uC0AC\uC774\uC988/\uACE1\uB960 \uD1A0\uD070\uC744 \uC989\uC2DC \uAC80\uC0C9\uD574 \uBC14\uC778\uB529",
          variableRole: "primary",
          type: {
            id: "token-select-primary",
            name: "\uD45C\uC900 \uD1A0\uD070 \uAC80\uC0C9 (Primary Token Picker)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 primary \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{palette.color.gray.300}",
              targetVariable: "--atom-palette-gray-300"
            },
            textColor: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            focusBorderColor: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            borderRadius: {
              $value: "{palette.radius.sm}",
              targetVariable: "--atom-radius-sm"
            },
            paddingX: {
              $value: "{palette.spacing.2-5}",
              targetVariable: "--atom-space-2-5"
            }
          }
        },
        "subtle-surface": {
          name: "\uC11C\uD53C\uC2A4 \uBCF4\uC870 \uC140\uB809\uD2B8 (Subtle Filled Picker)",
          $description: "\uC5F0\uD55C \uD68C\uC0C9 \uBC30\uACBD\uC73C\uB85C \uD3FC \uC601\uC5ED\uACFC \uC870\uD654\uB86D\uAC8C \uC5B4\uC6B0\uB7EC\uC9C0\uB294 \uD1A0\uD070 \uC140\uB809\uD2B8",
          variableRole: "secondary",
          type: {
            id: "token-select-subtle-surface",
            name: "\uC11C\uD53C\uC2A4 \uBCF4\uC870 \uC140\uB809\uD2B8 (Subtle Filled Picker)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 subtle-surface \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "secondary",
            label: "\uC138\uCEE8\uB354\uB9AC (Secondary)",
            meaning: "\uCDE8\uC18C, \uB2EB\uAE30, \uC774\uC804 \uB2E8\uACC4 \uB4F1 \uC0AC\uC6A9\uC790 \uC778\uD130\uB799\uC158\uC744 \uC9C0\uC6D0\uD558\uB418 \uC2DC\uAC01\uC801 \uBD80\uB2F4\uC744 \uC904\uC774\uB294 \uC911\uB9BD \uD1A4 \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.gray.50}",
              targetVariable: "--atom-palette-gray-50"
            },
            borderColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            textColor: {
              $value: "{palette.color.gray.800}",
              targetVariable: "--atom-palette-gray-800"
            },
            focusBorderColor: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            paddingX: {
              $value: "{palette.spacing.3}",
              targetVariable: "--atom-space-3"
            }
          }
        }
      }
    },
    alert: {
      name: "Alert (\uC54C\uB9BC \uCF5C\uC544\uC6C3)",
      category: "Feedback",
      $description: "\uD654\uBA74 \uC778\uB77C\uC778 \uC601\uC5ED\uC5D0 \uC815\uBCF4, \uC131\uACF5, \uACBD\uACE0, \uC704\uD5D8 \uBA54\uC2DC\uC9C0\uB97C \uAD6C\uC870\uD654\uD558\uC5EC \uAC15\uC870 \uD45C\uC2DC\uD558\uB294 \uC54C\uB9BC \uBC30\uB108",
      sourceFile: "components/ui/Alert.tsx",
      properties: [
        {
          key: "background",
          label: "\uCF5C\uC544\uC6C3 \uBC30\uACBD\uC0C9 (Background)",
          category: "color",
          defaultPaletteId: "--atom-palette-blue-50"
        },
        {
          key: "borderColor",
          label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-blue-200"
        },
        {
          key: "textColor",
          label: "\uBCF8\uBB38 \uD14D\uC2A4\uD2B8 (Text Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-900"
        },
        {
          key: "iconColor",
          label: "\uC544\uC774\uCF58 \uAC15\uC870\uC0C9 (Icon Color)",
          category: "color",
          defaultPaletteId: "--atom-color-primary"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-md"
        },
        {
          key: "padding",
          label: "\uB0B4\uBD80 \uD328\uB529 (Padding)",
          category: "spacing",
          defaultPaletteId: "--atom-space-4"
        }
      ],
      types: [
        {
          id: "soft",
          name: "Soft (\uC5F0\uD55C \uD2F4\uD2B8 \uCF5C\uC544\uC6C3)",
          description: "\uC2DC\uB9E8\uD2F1 \uC0C9\uC0C1\uC758 10% \uD2F4\uD2B8 \uBC30\uACBD\uC73C\uB85C \uBD80\uB4DC\uB7FD\uAC8C \uC8FC\uC758\uB97C \uD658\uAE30\uD558\uB294 \uAE30\uBCF8 \uC54C\uB9BC \uBC30\uB108",
          whenToUse: "\uD398\uC774\uC9C0 \uC0C1\uB2E8 \uC548\uB0B4, \uD3FC \uAC80\uC99D \uACB0\uACFC, \uD301 \uCF5C\uC544\uC6C3\uC5D0 \uAC00\uC7A5 \uB110\uB9AC \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "outlined",
          name: "Outlined (\uC120\uBA85\uD55C \uC678\uACFD\uC120\uD615)",
          description: "\uAE68\uB057\uD55C \uBC30\uACBD \uC704\uC5D0 \uC2DC\uB9E8\uD2F1 1px \uD14C\uB450\uB9AC\uB85C \uACBD\uACC4\uB97C \uAC15\uC870\uD558\uB294 \uC815\uAC08\uD55C \uC54C\uB9BC",
          whenToUse: "\uBC30\uACBD \uC0C9\uC0C1 \uAC04\uC12D\uC774 \uC801\uC740 \uCE74\uB4DC \uB0B4\uBD80\uB098 \uBBF8\uB2C8\uBA40 \uBB38\uC11C \uC139\uC158\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "solid",
          name: "Solid (\uACE0\uB300\uBE44 \uCC44\uC6C0\uD615)",
          description: "\uC2DC\uB9E8\uD2F1 \uCEEC\uB7EC\uAC00 \uAF49 \uCC28\uC11C \uC989\uAC01\uC801\uC778 \uC2DC\uC120 \uC9D1\uC911\uC744 \uC720\uB3C4\uD558\uB294 \uACE0\uAC15\uB3C4 \uC54C\uB9BC \uBC30\uB108",
          whenToUse: "\uCE58\uBA85\uC801 \uC2DC\uC2A4\uD15C \uC7A5\uC560, \uC11C\uBE44\uC2A4 \uC810\uAC80 \uACF5\uC9C0 \uB4F1 \uCD5C\uC6B0\uC120 \uC54C\uB9BC\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "accent-border",
          name: "Accent-Border (\uC88C\uCE21 \uAC15\uC870 \uBC14\uD615)",
          description: "\uC88C\uCE21 4px \uCEEC\uB7EC \uC778\uB514\uCF00\uC774\uD130 \uBC14\uAC00 \uD2B9\uC9D5\uC778 \uBB38\uC11C\xB7\uB178\uD2B8 \uC2A4\uD0C0\uC77C \uCF5C\uC544\uC6C3",
          whenToUse: "\uAC00\uC774\uB4DC \uBB38\uC11C \uC8FC\uC758\uC0AC\uD56D, AI \uC81C\uC548 \uC694\uC57D, \uC778\uC6A9 \uBE14\uB85D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        info: {
          name: "\uC548\uB0B4 \uCF5C\uC544\uC6C3 (Info Alert)",
          $description: "\uC5C5\uB370\uC774\uD2B8 \uACF5\uC9C0, \uAC00\uC774\uB4DC \uD301 \uB4F1 \uC77C\uBC18 \uC815\uBCF4\uB97C \uC804\uB2EC\uD558\uB294 \uBE14\uB8E8 \uD1A4 \uC54C\uB9BC",
          variableRole: "info",
          type: {
            id: "alert-info",
            name: "\uC548\uB0B4 \uCF5C\uC544\uC6C3 (Info Alert)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 info \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "info",
            label: "\uC548\uB0B4/\uC815\uBCF4 (Info)",
            meaning: "\uD30C\uB791\uC740 \uC548\uB0B4! \uC77C\uBC18 \uB3C4\uC6C0\uB9D0, \uC2E0\uADDC \uAE30\uB2A5 \uBC30\uC9C0 \uB4F1 \uC2DC\uC2A4\uD15C \uC815\uBCF4 \uACE0\uC9C0\uB97C \uB098\uD0C0\uB0B4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.blue.50}",
              targetVariable: "--atom-palette-blue-50"
            },
            borderColor: {
              $value: "{palette.color.blue.200}",
              targetVariable: "--atom-palette-blue-200"
            },
            textColor: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            iconColor: {
              $value: "{theme.semantic.primary}",
              targetVariable: "--atom-color-primary"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            padding: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            }
          }
        },
        success: {
          name: "\uC131\uACF5 \uD655\uC778 (Success Alert)",
          $description: "\uC800\uC7A5, \uBC30\uD3EC, \uC778\uC99D \uC644\uB8CC \uC0C1\uD0DC\uB97C \uC54C\uB9AC\uB294 \uC5D0\uBA54\uB784\uB4DC \uCF5C\uC544\uC6C3",
          variableRole: "success",
          type: {
            id: "alert-success",
            name: "\uC131\uACF5 \uD655\uC778 (Success Alert)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 success \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "success",
            label: "\uC131\uACF5/\uC644\uB8CC (Success)",
            meaning: "\uCD08\uB85D\uC740 \uC131\uACF5! \uACB0\uC81C \uC644\uB8CC, \uC815\uC0C1 \uAC00\uB3D9, \uB370\uC774\uD130 \uC800\uC7A5 \uC644\uB8CC \uB4F1 \uAE0D\uC815\uC801 \uACB0\uACFC\uB97C \uC2DC\uAC01\uD654\uD558\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.emerald.50}",
              targetVariable: "--atom-palette-emerald-50"
            },
            borderColor: {
              $value: "{palette.color.emerald.200}",
              targetVariable: "--atom-palette-emerald-200"
            },
            textColor: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            iconColor: {
              $value: "{theme.semantic.success}",
              targetVariable: "--atom-color-success"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            padding: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            }
          }
        },
        warning: {
          name: "\uC8FC\uC758 \uACBD\uACE0 (Warning Alert)",
          $description: "\uB9CC\uB8CC \uC784\uBC15, \uBE44\uAD8C\uC7A5 \uC635\uC158 \uB4F1 \uC0AC\uC804 \uC8FC\uC758\uB97C \uD658\uAE30\uD558\uB294 \uC570\uBC84 \uCF5C\uC544\uC6C3",
          variableRole: "warning",
          type: {
            id: "alert-warning",
            name: "\uC8FC\uC758 \uACBD\uACE0 (Warning Alert)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 warning \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "warning",
            label: "\uC8FC\uC758/\uACBD\uACE0 (Warning)",
            meaning: "\uB178\uB791\uC740 \uACBD\uACE0! \uC8FC\uC758 \uD658\uAE30, \uB9CC\uB8CC \uC784\uBC15, \uB300\uAE30/\uBCF4\uB958 \uB4F1 \uC0AC\uC6A9\uC790\uC758 \uCD94\uAC00 \uD655\uC778\uC774 \uD544\uC694\uD55C \uC0C1\uD669\uC744 \uC54C\uB9AC\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.amber.50}",
              targetVariable: "--atom-palette-amber-50"
            },
            borderColor: {
              $value: "{palette.color.amber.200}",
              targetVariable: "--atom-palette-amber-200"
            },
            textColor: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            iconColor: {
              $value: "{theme.semantic.warning}",
              targetVariable: "--atom-color-warning"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            padding: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            }
          }
        },
        destructive: {
          name: "\uC704\uD5D8 \uC624\uB958 (Destructive Alert)",
          $description: "\uAD8C\uD55C \uCC28\uB2E8, \uAC80\uC99D \uC2E4\uD328 \uB4F1 \uC989\uAC01\uC801 \uB300\uC751\uC774 \uD544\uC694\uD55C \uB85C\uC988 \uB808\uB4DC \uCF5C\uC544\uC6C3",
          variableRole: "danger",
          type: {
            id: "alert-destructive",
            name: "\uC704\uD5D8 \uC624\uB958 (Destructive Alert)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 destructive \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "danger",
            label: "\uC704\uD5D8/\uC5D0\uB7EC (Danger / Destructive)",
            meaning: "\uBE68\uAC15\uC740 \uC704\uD5D8! \uC601\uAD6C \uC0AD\uC81C, \uACC4\uC57D \uD574\uC9C0, \uBCF5\uAD6C \uBD88\uAC00 \uC791\uC5C5 \uB4F1 \uCE58\uBA85\uC801 \uACB0\uACFC\uB97C \uACBD\uACE0\uD558\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.rose.50}",
              targetVariable: "--atom-palette-rose-50"
            },
            borderColor: {
              $value: "{palette.color.rose.200}",
              targetVariable: "--atom-palette-rose-200"
            },
            textColor: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            iconColor: {
              $value: "{theme.semantic.danger}",
              targetVariable: "--atom-color-danger"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            padding: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            }
          }
        }
      }
    },
    sheet: {
      name: "Sheet (\uBC14\uD140\uC2DC\uD2B8 & \uB4DC\uB85C\uC5B4)",
      category: "Feedback",
      $description: "\uD654\uBA74 \uD558\uB2E8\uC774\uB098 \uCE21\uBA74\uC5D0\uC11C \uBD80\uB4DC\uB7FD\uAC8C \uC2AC\uB77C\uC774\uB4DC\uB418\uC5B4 \uD544\uD130\xB7\uC0C1\uC138\xB7\uD655\uC778 \uD50C\uB85C\uC6B0\uB97C \uC81C\uACF5\uD558\uB294 \uC624\uBC84\uB808\uC774 \uC2DC\uD2B8",
      properties: [
        {
          key: "background",
          label: "\uC2DC\uD2B8 \uBC30\uACBD\uC0C9 (Background)",
          category: "color",
          defaultPaletteId: "--atom-palette-white"
        },
        {
          key: "borderColor",
          label: "\uACBD\uACC4\uC120 \uC0C9\uC0C1 (Border Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-200"
        },
        {
          key: "textColor",
          label: "\uBCF8\uBB38 \uD14D\uC2A4\uD2B8 (Text Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-900"
        },
        {
          key: "headerBackground",
          label: "\uC0C1\uB2E8 \uD5E4\uB354 \uBC30\uACBD (Header BG)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-50"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-xl"
        },
        {
          key: "padding",
          label: "\uB0B4\uBD80 \uD328\uB529 (Padding)",
          category: "spacing",
          defaultPaletteId: "--atom-space-4"
        }
      ],
      types: [
        {
          id: "bottom-sheet",
          name: "Bottom Sheet (\uD558\uB2E8 \uC2AC\uB77C\uC774\uB4DC \uC2DC\uD2B8)",
          description: "\uBAA8\uBC14\uC77C/\uD0DC\uBE14\uB9BF \uBDF0\uD3EC\uD2B8 \uD558\uB2E8\uC5D0\uC11C \uC704\uB85C \uBBF8\uB044\uB7EC\uC838 \uC62C\uB77C\uC624\uB294 \uB465\uADFC \uC0C1\uB2E8 \uC561\uC158 \uC2DC\uD2B8",
          whenToUse: "\uD544\uD130 \uC120\uD0DD, \uACF5\uC720 \uBA54\uB274, \uACB0\uC81C \uD655\uC778 \uB4F1 \uC5C4\uC9C0 \uC190\uAC00\uB77D \uC601\uC5ED \uC778\uD130\uB799\uC158\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "side-drawer",
          name: "Side Drawer (\uC6B0\uCE21 \uC0C1\uC138 \uC2DC\uD2B8)",
          description: "\uD604\uC7AC \uBAA9\uB85D \uCEE8\uD14D\uC2A4\uD2B8\uB97C \uC720\uC9C0\uD55C \uCC44 \uC6B0\uCE21\uC5D0\uC11C \uC2AC\uB77C\uC774\uB4DC \uC778 \uB418\uB294 \uC0C1\uC138 \uD3B8\uC9D1 \uC2DC\uD2B8",
          whenToUse: "\uD56D\uBAA9 \uC0C1\uC138 \uC870\uD68C, \uC778\uC2A4\uD399\uD130 \uD3B8\uC9D1, \uC7A5\uBC14\uAD6C\uB2C8 \uBBF8\uB9AC\uBCF4\uAE30\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        },
        {
          id: "floating-sheet",
          name: "Floating Sheet (\uC5EC\uBC31 \uD50C\uB85C\uD305 \uC2DC\uD2B8)",
          description: "\uD654\uBA74 \uAC00\uC7A5\uC790\uB9AC\uC5D0\uC11C \uC57D\uAC04 \uB744\uC6CC\uC838 \uC785\uCCB4 \uADF8\uB9BC\uC790\uB97C \uAC16\uB294 \uBAA8\uB358 \uD50C\uB85C\uD305 \uC2DC\uD2B8",
          whenToUse: "\uB300\uC2DC\uBCF4\uB4DC \uBA40\uD2F0 \uD0DC\uC2A4\uD0B9 \uD328\uB110, AI \uCF54\uD30C\uC77C\uB7FF \uBCF4\uC870 \uCC3D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        "bottom-action": {
          name: "\uBAA8\uBC14\uC77C \uBC14\uD140 \uC2DC\uD2B8 (Bottom Action Sheet)",
          $description: "\uBAA8\uBC14\uC77C \uD558\uB2E8\uC5D0\uC11C \uC62C\uB77C\uC640 \uBE60\uB978 \uC120\uD0DD\uACFC \uD655\uC778 \uC561\uC158\uC744 \uC81C\uACF5\uD558\uB294 \uB465\uADFC \uBC14\uD140\uC2DC\uD2B8",
          variableRole: "primary",
          type: {
            id: "sheet-bottom-action",
            name: "\uBAA8\uBC14\uC77C \uBC14\uD140 \uC2DC\uD2B8 (Bottom Action Sheet)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 bottom-action \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            textColor: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            headerBackground: {
              $value: "{palette.color.gray.50}",
              targetVariable: "--atom-palette-gray-50"
            },
            borderRadius: {
              $value: "{palette.radius.xl}",
              targetVariable: "--atom-radius-xl"
            },
            padding: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            }
          }
        },
        "side-detail": {
          name: "\uCE21\uBA74 \uC0C1\uC138 \uB4DC\uB85C\uC5B4 (Side Detail Sheet)",
          $description: "\uC6B0\uCE21\uC5D0\uC11C \uC5F4\uB824 \uBAA9\uB85D\uC744 \uAC00\uB9AC\uC9C0 \uC54A\uACE0 \uC138\uBD80 \uC815\uBCF4\uB97C \uC218\uC815\uD558\uB294 \uC0AC\uC774\uB4DC \uC2DC\uD2B8",
          variableRole: "primary",
          type: {
            id: "sheet-side-detail",
            name: "\uCE21\uBA74 \uC0C1\uC138 \uB4DC\uB85C\uC5B4 (Side Detail Sheet)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 side-detail \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            borderColor: {
              $value: "{palette.color.gray.300}",
              targetVariable: "--atom-palette-gray-300"
            },
            textColor: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            headerBackground: {
              $value: "{palette.color.gray.50}",
              targetVariable: "--atom-palette-gray-50"
            },
            borderRadius: {
              $value: "{palette.radius.lg}",
              targetVariable: "--atom-radius-lg"
            },
            padding: {
              $value: "{palette.spacing.5}",
              targetVariable: "--atom-space-5"
            }
          }
        }
      }
    },
    "theme-switcher": {
      name: "ThemeSwitcher (theme-switcher)",
      category: "Form",
      $description: "components/ui/ThemeSwitcher.tsx\uC5D0\uC11C \uC790\uB3D9 \uAC10\uC9C0\uB41C \uCEF4\uD3EC\uB10C\uD2B8",
      sourceFile: "components/ui/ThemeSwitcher.tsx",
      autoDiscovered: true,
      supportedStatuses: [
        "default",
        "hover",
        "active",
        "focus",
        "disabled"
      ],
      properties: [
        {
          key: "background",
          label: "\uBC30\uACBD \uC0C9\uC0C1 (Background)",
          category: "color",
          defaultPaletteId: "--atom-palette-white"
        },
        {
          key: "textColor",
          label: "\uD14D\uC2A4\uD2B8 \uC0C9\uC0C1 (Text Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-900"
        },
        {
          key: "borderColor",
          label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)",
          category: "color",
          defaultPaletteId: "--atom-palette-gray-200"
        },
        {
          key: "borderRadius",
          label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)",
          category: "radius",
          defaultPaletteId: "--atom-radius-md"
        },
        {
          key: "padding",
          label: "\uB0B4\uBD80 \uD328\uB529 (Padding)",
          category: "spacing",
          defaultPaletteId: "--atom-space-4"
        }
      ],
      types: [
        {
          id: "standard",
          name: "Standard (\uD45C\uC900\uD615)",
          description: "\uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uBC14\uC778\uB529\uB41C \uAE30\uBCF8 \uC678\uD615",
          whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uBC30\uCE58 \uBC0F \uAE30\uBCF8 \uC778\uD130\uB799\uC158\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
        }
      ],
      variables: {
        default: {
          name: "\uAE30\uBCF8 (Default)",
          $description: "ThemeSwitcher \uAE30\uBCF8 \uC2DC\uB9E8\uD2F1 \uC2A4\uD0C0\uC77C",
          variableRole: "primary",
          type: {
            id: "theme-switcher-default",
            name: "\uAE30\uBCF8 (Default)",
            whenToUse: "\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 default \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
          },
          variable: {
            role: "primary",
            label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
            meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8"
          },
          statuses: {
            default: {
              behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9"
            },
            hover: {
              behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer"
            },
            active: {
              behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31"
            },
            focus: {
              behavior: "outline 2px solid primary, outline-offset 2px"
            },
            disabled: {
              behavior: "opacity 40%, cursor: not-allowed"
            },
            loading: {
              behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none"
            }
          },
          tokens: {
            background: {
              $value: "{palette.color.neutral.white}",
              targetVariable: "--atom-palette-white"
            },
            textColor: {
              $value: "{palette.color.gray.900}",
              targetVariable: "--atom-palette-gray-900"
            },
            borderColor: {
              $value: "{palette.color.gray.200}",
              targetVariable: "--atom-palette-gray-200"
            },
            borderRadius: {
              $value: "{palette.radius.md}",
              targetVariable: "--atom-radius-md"
            },
            padding: {
              $value: "{palette.spacing.4}",
              targetVariable: "--atom-space-4"
            }
          }
        }
      }
    }
  }
};

// lib/data/studioData.ts
var INITIAL_SEMANTIC_STATUS_TOKENS = [
  {
    id: "--atom-color-primary",
    key: "primary",
    name: "Primary (\uC8FC\uC694 \uBE0C\uB79C\uB4DC \uC561\uC158)",
    description: "\uD575\uC2EC \uC561\uC158 \uBC84\uD2BC, \uB9C1\uD06C, \uD65C\uC131 \uD0ED \uC778\uB514\uCF00\uC774\uD130, \uD3EC\uCEE4\uC2A4 \uD558\uC774\uB77C\uC774\uD2B8",
    paletteId: "--atom-palette-blue-500",
    hoverPaletteId: "--atom-palette-blue-600",
    subtlePaletteId: "--atom-palette-blue-50"
  },
  {
    id: "--atom-color-secondary",
    key: "secondary",
    name: "Secondary (\uBCF4\uC870 \uC561\uC158 \uBC0F \uC11C\uD53C\uC2A4)",
    description: "\uCDE8\uC18C, \uB2EB\uAE30 \uBC84\uD2BC, \uBCF4\uC870 \uBC30\uC9C0, \uC911\uB9BD \uC778\uD130\uB799\uC158 \uC601\uC5ED",
    paletteId: "--atom-palette-gray-200",
    hoverPaletteId: "--atom-palette-gray-300",
    subtlePaletteId: "--atom-palette-gray-50"
  },
  {
    id: "--atom-color-success",
    key: "success",
    name: "Success (\uC131\uACF5 \uBC0F \uAE0D\uC815 \uC9C0\uD45C)",
    description: "\uACB0\uC81C/\uC2B9\uC778 \uC644\uB8CC \uBC84\uD2BC, \uC0C1\uD0DC \uC131\uACF5 \uBC30\uC9C0, \uC815\uC0C1 \uAC00\uB3D9 \uC0C1\uD0DC",
    paletteId: "--atom-palette-emerald-500",
    hoverPaletteId: "--atom-palette-emerald-600",
    subtlePaletteId: "--atom-palette-emerald-50"
  },
  {
    id: "--atom-color-danger",
    key: "danger",
    name: "Danger / Destructive (\uC704\uD5D8 \uBC0F \uC5D0\uB7EC)",
    description: "\uC601\uAD6C \uC0AD\uC81C/\uCDE8\uC18C \uBC84\uD2BC, \uD3FC \uC720\uD6A8\uC131 \uC5D0\uB7EC \uBCF4\uB354, \uCE58\uBA85\uC801 \uACBD\uACE0 \uBC30\uC9C0",
    paletteId: "--atom-palette-rose-500",
    hoverPaletteId: "--atom-palette-rose-600",
    subtlePaletteId: "--atom-palette-rose-50"
  },
  {
    id: "--atom-color-warning",
    key: "warning",
    name: "Warning (\uC8FC\uC758 \uBC0F \uB300\uAE30)",
    description: "\uC8FC\uC758 \uD658\uAE30 \uBC84\uD2BC, \uAC80\uD1A0 \uB300\uAE30 \uBC30\uC9C0, \uB9CC\uB8CC \uC784\uBC15 \uC54C\uB9BC",
    paletteId: "--atom-palette-amber-500",
    hoverPaletteId: "--atom-palette-amber-600",
    subtlePaletteId: "--atom-palette-amber-50"
  }
];
var DEFAULT_COMPONENT_TYPES = {
  button: [
    {
      id: "solid",
      name: "Solid (\uC194\uB9AC\uB4DC \uCC44\uC6C0\uD615)",
      description: "\uBC30\uACBD \uC0C9\uC0C1\uC774 \uAF49 \uCC2C \uAC00\uC7A5 \uC9C1\uAD00\uC801\uC774\uACE0 \uD45C\uC900\uC801\uC778 \uBC84\uD2BC \uC678\uD615",
      whenToUse: "\uD654\uBA74\uC5D0\uC11C \uAC00\uC7A5 \uC8FC\uBAA9\uC744 \uBC1B\uC544\uC57C \uD558\uB294 \uC8FC\uC694 \uC804\uD658 \uBAA9\uD45C(CTA)\uB098 \uC2DC\uAC01\uC801 \uBE44\uC911\uC774 \uD070 \uC561\uC158\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
      whenToUseEn: "Use for high-priority CTA actions where visual prominence is paramount.",
      antiPattern: "\uD55C \uD654\uBA74\uC5D0 \uB108\uBB34 \uB9CE\uC740 \uC194\uB9AC\uB4DC \uBC84\uD2BC\uC744 \uBC30\uCE58\uD558\uBA74 \uC2DC\uAC01\uC801 \uC704\uACC4\uAC00 \uBB34\uB108\uC9D1\uB2C8\uB2E4."
    },
    {
      id: "outline",
      name: "Outline (\uC678\uACFD\uC120\uD615)",
      description: "\uBC30\uACBD\uC774 \uD22C\uBA85\uD558\uACE0 \uD14C\uB450\uB9AC\uB85C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uC815\uB3C8\uB41C \uC678\uD615",
      whenToUse: "\uC194\uB9AC\uB4DC \uBC84\uD2BC\uC744 \uBCF4\uC870\uD558\uAC70\uB098, \uD544\uD130 \uC5F4\uAE30, \uB2E4\uC6B4\uB85C\uB4DC \uB4F1 2\uCC28 \uC561\uC158\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
      whenToUseEn: "Use to complement solid buttons for secondary actions like filters or downloads.",
      antiPattern: "\uC5B4\uB450\uC6B4 \uBC30\uACBD\uC5D0\uC11C \uC2DC\uC778\uC131\uC774 \uB5A8\uC5B4\uC9C0\uC9C0 \uC54A\uB3C4\uB85D \uCDA9\uBD84\uD55C \uB300\uBE44\uC758 \uBCF4\uB354 \uCEEC\uB7EC\uB97C \uC9C0\uC815\uD558\uC138\uC694."
    },
    {
      id: "ghost",
      name: "Ghost (\uACE0\uC2A4\uD2B8 \uD22C\uBA85\uD615)",
      description: "\uD3C9\uC0C1\uC2DC \uBC30\uACBD\uACFC \uD14C\uB450\uB9AC\uAC00 \uC5C6\uACE0 \uB9C8\uC6B0\uC2A4 \uC624\uBC84 \uC2DC\uC5D0\uB9CC \uC11C\uD53C\uC2A4\uAC00 \uBC18\uC751\uD558\uB294 \uBBF8\uB2C8\uBA40 \uC678\uD615",
      whenToUse: "\uD234\uBC14, \uD14C\uC774\uBE14 \uD589 \uB0B4 \uBA54\uB274, \uC0C1\uB2E8 \uB124\uBE44\uAC8C\uC774\uC158 \uB4F1 \uC8FC\uBCC0 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uCD5C\uC18C\uD654\uD574\uC57C \uD558\uB294 \uD658\uACBD\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
      whenToUseEn: "Use in dense toolbars or table actions to eliminate visual clutter.",
      antiPattern: "\uB2E8\uB3C5\uC73C\uB85C \uC911\uC694\uD55C CTA \uC561\uC158\uC5D0 \uACE0\uC2A4\uD2B8 \uBC84\uD2BC\uC744 \uC0AC\uC6A9\uD558\uBA74 \uC0AC\uC6A9\uC790\uAC00 \uBC84\uD2BC\uC778\uC9C0 \uC778\uC9C0\uD558\uC9C0 \uBABB\uD569\uB2C8\uB2E4."
    },
    {
      id: "soft",
      name: "Soft (\uC18C\uD504\uD2B8 \uC5F0\uD55C\uBC30\uACBD\uD615)",
      description: "10% \uC774\uD558\uC758 \uC740\uC740\uD55C \uD2F4\uD2B8 \uBC30\uACBD\uC774 \uAE54\uB824 \uBD80\uB4DC\uB7EC\uC6B4 \uB290\uB08C\uC744 \uC8FC\uB294 \uBAA8\uB358 SaaS \uC678\uD615",
      whenToUse: "\uC194\uB9AC\uB4DC\uBCF4\uB2E4 \uAC00\uBCCD\uC9C0\uB9CC \uC544\uC6C3\uB77C\uC778\uBCF4\uB2E4 \uB69C\uB837\uD55C \uC601\uC5ED\uAC10\uC744 \uC6D0\uD560 \uB54C, \uC815\uBCF4\uC131 \uD0DC\uADF8 \uBC84\uD2BC\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
      whenToUseEn: "Use for subtle emphasis softer than solid but more distinct than outline."
    },
    {
      id: "pill",
      name: "Pill (\uB77C\uC6B4\uB4DC \uCEA1\uC290\uD615)",
      description: "\uACE1\uB960 9999px(full)\uB85C \uC591 \uB05D\uC774 \uC644\uC804\uD788 \uB465\uAE00\uAC8C \uAC10\uC2F8\uC9C4 \uB77C\uC6B4\uB4DC\uD615 \uC678\uD615",
      whenToUse: "\uB79C\uB529 \uD398\uC774\uC9C0\uC758 \uD788\uC5B4\uB85C CTA, \uBAA8\uBC14\uC77C \uC571\uC758 \uD035 \uC561\uC158 \uB4F1 \uCE5C\uADFC\uD558\uACE0 \uCE90\uC8FC\uC5BC\uD55C \uB8E9\uC564\uD544\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
      whenToUseEn: "Use for consumer apps or hero CTA sections seeking a friendly aesthetic."
    },
    {
      id: "elevated",
      name: "Elevated (\uADF8\uB9BC\uC790 \uC785\uCCB4\uD615)",
      description: "\uBC14\uB2E5\uBA74\uC5D0\uC11C \uB5A0 \uC788\uB294 \uB4EF\uD55C \uC785\uCCB4\uC801 \uC100\uB3C4\uC6B0\uB97C \uAC00\uC9C4 \uD50C\uB85C\uD305 \uC678\uD615",
      whenToUse: "\uC9C0\uB3C4 \uC704 \uBC84\uD2BC, \uD50C\uB85C\uD305 \uC561\uC158 \uBC84\uD2BC(FAB)\uCC98\uB7FC \uB2E4\uB978 \uBCF5\uC7A1\uD55C \uCF58\uD150\uCE20 \uC704\uC5D0 \uB744\uC6CC\uC57C \uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
      whenToUseEn: "Use for Floating Action Buttons (FAB) resting above complex underlying content.",
      antiPattern: "\uD3C9\uBA74\uC801\uC778 \uBBF8\uB2C8\uBA40 \uB808\uC774\uC544\uC6C3\uC5D0 \uB0A8\uBC1C\uD558\uBA74 \uC2DC\uAC01\uC801 \uC704\uACC4\uAC00 \uC5B4\uC9C0\uB7EC\uC6CC\uC9D1\uB2C8\uB2E4."
    },
    {
      id: "glassmorphic",
      name: "Glassmorphic (\uAE00\uB798\uC2A4\uBAA8\uD53C\uC998 \uBC18\uD22C\uBA85\uD615)",
      description: "\uBC18\uD22C\uBA85 \uC720\uB9AC \uC9C8\uAC10(backdrop-blur)\uACFC \uBBF8\uC138\uD55C \uBE5B \uBC18\uC0AC \uBCF4\uB354\uB97C \uAC00\uC9C4 \uBBF8\uB798\uC9C0\uD5A5\uC801 \uC678\uD615",
      whenToUse: "\uBC30\uACBD\uC5D0 \uC774\uBBF8\uC9C0, \uBE44\uB514\uC624, \uC77C\uB7EC\uC2A4\uD2B8\uAC00 \uAE54\uB824 \uC788\uB294 \uD788\uC5B4\uB85C \uC139\uC158\uC774\uB098 \uB2E4\uD06C\uBAA8\uB4DC \uB300\uC2DC\uBCF4\uB4DC\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
      whenToUseEn: "Use over rich backgrounds, video heroes, or dark mode surfaces.",
      antiPattern: "\uB2E8\uC0C9 \uB2E8\uC870\uB85C\uC6B4 \uD770\uC0C9 \uBC30\uACBD \uC704\uC5D0 \uC0AC\uC6A9\uD558\uBA74 \uBE14\uB7EC \uD6A8\uACFC\uAC00 \uB4DC\uB7EC\uB098\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4."
    },
    {
      id: "link",
      name: "Link (\uD14D\uC2A4\uD2B8 \uC5B8\uB354\uB77C\uC778\uD615)",
      description: "\uBC15\uC2A4 \uD328\uB529 \uC5C6\uC774 \uBCF8\uBB38 \uC778\uB77C\uC778 \uB9C1\uD06C\uCC98\uB7FC \uBC11\uC904 \uC778\uD130\uB799\uC158\uC73C\uB85C \uB3D9\uC791\uD558\uB294 \uBBF8\uB2C8\uBA40 \uC678\uD615",
      whenToUse: "\uC57D\uAD00 \uC804\uBB38 \uBCF4\uAE30, \uB354 \uC54C\uC544\uBCF4\uAE30, \uC774\uC804 \uB2E8\uACC4 \uAC74\uB108\uB6F0\uAE30 \uB4F1 \uD14D\uC2A4\uD2B8 \uC911\uC2EC \uBCF4\uC870 \uB3D9\uC791\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
      whenToUseEn: 'Use for inline text actions like "Learn more" or "Skip step".'
    },
    {
      id: "neumorphic",
      name: "Neumorphic (\uC18C\uD504\uD2B8 \uC5E0\uBCF4\uC2F1 \uC785\uCCB4\uD615)",
      description: "\uBC14\uB2E5 \uC11C\uD53C\uC2A4\uC5D0\uC11C \uBD80\uB4DC\uB7FD\uAC8C \uC19F\uC544\uC624\uB978 \uB4EF\uD55C \uC774\uC911 \uC74C\uC591 \uC100\uB3C4\uC6B0\uB97C \uAC00\uC9C4 \uC2A4\uD050\uC5B4\uBAA8\uD53D \uC678\uD615",
      whenToUse: "\uC2A4\uB9C8\uD2B8 \uD648 IoT \uC81C\uC5B4\uAE30, \uBBF8\uB514\uC5B4 \uD50C\uB808\uC774\uC5B4 \uD1A0\uAE00 \uBC84\uD2BC, \uC2E4\uD5D8\uC801 \uB300\uC2DC\uBCF4\uB4DC\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
      whenToUseEn: "Use for tactile physical control metaphors like smart home IoT controls."
    },
    {
      id: "floating-action",
      name: "Floating Action (FAB \uD50C\uB85C\uD305 \uC11C\uD074)",
      description: "\uD654\uBA74 \uC6B0\uD558\uB2E8\uC774\uB098 \uCF58\uD150\uCE20 \uC0C1\uB2E8\uC5D0 \uD56D\uC0C1 \uB5A0 \uC788\uB294 \uACE0\uB300\uBE44 \uC6D0\uD615 \uACE0\uC815 \uC561\uC158 \uC678\uD615",
      whenToUse: "\uBAA8\uBC14\uC77C/\uC6F9\uC758 \uBA54\uC778 \uAE00\uC4F0\uAE30(+), \uACE0\uAC1D \uC9C0\uC6D0 \uCC44\uD305 \uD31D\uC5C5 \uB4F1 \uD575\uC2EC \uD035 \uC561\uC158\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
      whenToUseEn: "Use for persistent quick-trigger actions like compose or chat support."
    }
  ],
  card: [
    {
      id: "outlined",
      name: "Outlined (\uC678\uACFD\uC120 \uD14C\uB450\uB9AC\uD615)",
      description: "\uC740\uC740\uD55C 1px \uD14C\uB450\uB9AC\uB85C \uCF58\uD150\uCE20 \uC601\uC5ED\uC744 \uC815\uAC08\uD558\uAC8C \uAD6C\uD68D\uD558\uB294 \uAE30\uBCF8 \uCE74\uB4DC",
      whenToUse: "\uB300\uC2DC\uBCF4\uB4DC \uC704\uC82F, \uADF8\uB9AC\uB4DC \uBAA9\uB85D \uB4F1 \uC815\uB3C8\uB41C \uAD6C\uC870\uC801 \uC815\uBCF4 \uD45C\uC2DC\uC5D0 \uC801\uD569\uD569\uB2C8\uB2E4."
    },
    {
      id: "elevated",
      name: "Elevated (\uADF8\uB9BC\uC790 \uBD80\uAC01\uD615)",
      description: "\uBD80\uB4DC\uB7EC\uC6B4 \uC785\uCCB4 \uC74C\uC601\uC744 \uD1B5\uD574 \uBC14\uB2E5\uBA74\uACFC \uBD84\uB9AC\uB418\uB294 \uD50C\uB85C\uD305 \uCE74\uB4DC",
      whenToUse: "\uCD94\uCC9C \uC694\uAE08\uC81C, \uD074\uB9AD \uAC00\uB2A5\uD55C \uC778\uD130\uB799\uD2F0\uBE0C \uCE74\uB4DC \uB4F1 \uC2DC\uAC01\uC801 \uBAB0\uC785\uC774 \uD544\uC694\uD55C \uACF3\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    },
    {
      id: "flat",
      name: "Flat (\uD3C9\uBA74 \uBC30\uACBD\uD615)",
      description: "\uD14C\uB450\uB9AC \uC5C6\uC774 \uC740\uC740\uD55C \uBCF4\uC870 \uBC30\uACBD\uC0C9\uC73C\uB85C\uB9CC \uC601\uC5ED\uC744 \uAD6C\uBD84\uD558\uB294 \uBBF8\uB2C8\uBA40 \uCE74\uB4DC",
      whenToUse: "\uBC30\uACBD\uC774 \uBCF5\uC7A1\uD558\uC9C0 \uC54A\uC740 \uAE54\uB054\uD55C \uD654\uBA74\uC5D0\uC11C \uAC00\uBCBC\uC6B4 \uADF8\uB8F9\uD551\uC5D0 \uC801\uD569\uD569\uB2C8\uB2E4."
    },
    {
      id: "accent-border",
      name: "Accent-Border (\uAC15\uC870 \uB77C\uC778\uD615)",
      description: "\uC0C1\uB2E8\uC774\uB098 \uC88C\uCE21\uC5D0 \uBE0C\uB79C\uB4DC \uC561\uC13C\uD2B8 \uCEEC\uB7EC \uBC14\uAC00 \uB4E4\uC5B4\uAC04 \uC0C1\uD0DC \uAC15\uC870\uD615 \uCE74\uB4DC",
      whenToUse: "\uACF5\uC9C0\uC0AC\uD56D, \uACBD\uACE0 \uCE74\uB4DC, \uD504\uB9AC\uBBF8\uC5C4 \uD61C\uD0DD \uCE74\uB4DC \uB4F1 \uD2B9\uC815 \uC0C1\uD0DC\uB098 \uB4F1\uAE09\uC744 \uAC15\uC870\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    }
  ],
  badge: [
    {
      id: "solid",
      name: "Solid (\uCC44\uC6C0\uD615)",
      description: "\uC120\uBA85\uD55C \uBC30\uACBD\uC0C9\uC73C\uB85C \uC2DC\uC120\uC744 \uB044\uB294 \uACE0\uB300\uBE44 \uBC30\uC9C0",
      whenToUse: "\uC2E0\uADDC(New), \uAE34\uAE09 \uC54C\uB9BC \uB4F1 \uC989\uAC01\uC801\uC778 \uC8FC\uC758\uAC00 \uD544\uC694\uD55C \uACBD\uC6B0\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    },
    {
      id: "subtle",
      name: "Subtle (\uC18C\uD504\uD2B8\uD615)",
      description: "\uC5F0\uD55C \uD2F4\uD2B8 \uBC30\uACBD\uACFC \uC9D9\uC740 \uD14D\uC2A4\uD2B8\uC758 \uC870\uD654\uB85C \uD3B8\uC548\uD55C \uAC00\uB3C5\uC131\uC744 \uC81C\uACF5\uD558\uB294 \uBC30\uC9C0",
      whenToUse: "\uD14C\uC774\uBE14 \uC0C1\uD0DC \uD0DC\uADF8, \uCE74\uD14C\uACE0\uB9AC \uBD84\uB958 \uB4F1 \uC77C\uC0C1\uC801\uC778 \uC815\uBCF4 \uD45C\uC2DC\uC5D0 \uAC00\uC7A5 \uAD8C\uC7A5\uB429\uB2C8\uB2E4."
    },
    {
      id: "outline",
      name: "Outline (\uC678\uACFD\uC120\uD615)",
      description: "\uD22C\uBA85 \uBC30\uACBD\uC5D0 1px \uD14C\uB450\uB9AC\uB9CC \uC788\uB294 \uBBF8\uB2C8\uBA40 \uBC30\uC9C0",
      whenToUse: "\uBC84\uC804 \uD0DC\uADF8, \uBA54\uD0C0\uB370\uC774\uD130 \uB4F1 \uBC30\uACBD \uC0C9\uC0C1\uC744 \uC624\uC5FC\uC2DC\uD0A4\uC9C0 \uC54A\uC544\uC57C \uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    },
    {
      id: "dot",
      name: "Dot (\uC778\uB514\uCF00\uC774\uD130\uD615)",
      description: "\uC88C\uCE21\uC5D0 \uC2E4\uC2DC\uAC04 \uC0C1\uD0DC\uB97C \uC54C\uB9AC\uB294 \uC791\uC740 \uC6D0\uD615 \uC810(Dot)\uC774 \uD3EC\uD568\uB41C \uBC30\uC9C0",
      whenToUse: "\uC11C\uBC84 \uC0C1\uD0DC(\uC628\uB77C\uC778/\uC624\uD504\uB77C\uC778), \uBE4C\uB4DC \uC9C4\uD589 \uC5EC\uBD80 \uB4F1 \uB77C\uC774\uBE0C \uC0C1\uD0DC \uD45C\uC2DC\uC5D0 \uC801\uD569\uD569\uB2C8\uB2E4."
    }
  ],
  input: [
    {
      id: "outlined",
      name: "Outlined (\uD14C\uB450\uB9AC\uD615)",
      description: "1px \uC678\uACFD\uC120\uC73C\uB85C \uC785\uB825 \uD544\uB4DC\uC758 \uACBD\uACC4\uB97C \uBA85\uD655\uD788 \uC804\uB2EC\uD558\uB294 \uD45C\uC900 \uC778\uD48B",
      whenToUse: "\uB300\uBD80\uBD84\uC758 \uC6F9 \uD3FC, \uD68C\uC6D0\uAC00\uC785, \uACB0\uC81C \uB4F1 \uC2E0\uB8B0\uB3C4 \uB192\uC740 \uC785\uB825 \uC591\uC2DD\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    },
    {
      id: "filled",
      name: "Filled (\uBC30\uACBD \uCC44\uC6C0\uD615)",
      description: "\uC740\uC740\uD55C \uD68C\uC0C9 \uBC30\uACBD\uC73C\uB85C \uD130\uCE58 \uC601\uC5ED\uC744 \uC9C1\uAD00\uC801\uC73C\uB85C \uBCF4\uC5EC\uC8FC\uB294 \uBAA8\uBC14\uC77C \uCE5C\uD654\uD615 \uC778\uD48B",
      whenToUse: "\uBAA8\uBC14\uC77C \uBDF0\uD3EC\uD2B8, \uBE60\uB978 \uD14D\uC2A4\uD2B8 \uC785\uB825\uCC3D \uB4F1\uC5D0 \uC801\uD569\uD569\uB2C8\uB2E4."
    },
    {
      id: "underlined",
      name: "Underlined (\uBC11\uC904\uD615)",
      description: "\uD558\uB2E8\uC5D0\uB9CC 1px \uACBD\uACC4\uC120\uC774 \uC788\uB294 \uBBF8\uB2C8\uBA40 \uD14D\uC2A4\uD2B8 \uC778\uD48B",
      whenToUse: "\uB514\uC790\uC778 \uC704\uC8FC\uC758 \uB7ED\uC154\uB9AC \uCEE4\uBA38\uC2A4\uB098 \uAC00\uBCBC\uC6B4 \uC778\uB77C\uC778 \uD3B8\uC9D1\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    }
  ],
  container: [
    {
      id: "boxed",
      name: "Boxed (\uD45C\uC900 \uC911\uC559 \uC815\uB82C \uCEE8\uD14C\uC774\uB108)",
      description: "\uCD5C\uB300 \uB108\uBE44(max-width)\uC640 \uC88C\uC6B0 \uAC70\uD130(gutter)\uB97C \uC720\uC9C0\uD558\uB294 \uD45C\uC900 \uD398\uC774\uC9C0 \uCEE8\uD14C\uC774\uB108",
      whenToUse: "\uB300\uBD80\uBD84\uC758 \uBCF8\uBB38 \uCF58\uD150\uCE20, \uB300\uC2DC\uBCF4\uB4DC, \uBB38\uC11C \uD398\uC774\uC9C0\uC758 \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uB798\uD37C\uB85C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    },
    {
      id: "fluid",
      name: "Fluid (\uD480 \uC640\uC774\uB4DC \uCEE8\uD14C\uC774\uB108)",
      description: "\uD654\uBA74 \uC804\uCCB4 \uB108\uBE44\uB97C \uCC44\uC6B0\uBA70 \uC88C\uC6B0 \uC5EC\uBC31\uB9CC \uC720\uC9C0\uD558\uB294 \uD655\uC7A5\uD615 \uCEE8\uD14C\uC774\uB108",
      whenToUse: "\uB370\uC774\uD130 \uADF8\uB9AC\uB4DC, \uCE94\uBC84\uC2A4, \uC2A4\uD29C\uB514\uC624 \uB4F1 \uB113\uC740 \uC791\uC5C5 \uACF5\uAC04\uC774 \uD544\uC694\uD55C \uD654\uBA74\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    },
    {
      id: "bordered",
      name: "Bordered (\uD14C\uB450\uB9AC \uC139\uC158 \uCEE8\uD14C\uC774\uB108)",
      description: "\uC678\uACFD\uC120\uACFC \uACE1\uB960\uC774 \uC801\uC6A9\uB418\uC5B4 \uB3C5\uB9BD\uB41C \uC139\uC158 \uAD6C\uD68D\uC744 \uD615\uC131\uD558\uB294 \uCE74\uB4DC\uD615 \uCEE8\uD14C\uC774\uB108",
      whenToUse: "\uC124\uC815 \uADF8\uB8F9, \uC694\uC57D \uD328\uB110 \uB4F1 \uC2DC\uAC01\uC801 \uACBD\uACC4\uAC00 \uD544\uC694\uD55C \uCEE8\uD14C\uC774\uB108\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    },
    {
      id: "centered",
      name: "Centered (\uB0B4\uB85C\uC6B0 \uD3EC\uCEE4\uC2A4 \uCEE8\uD14C\uC774\uB108)",
      description: "\uC77D\uAE30 \uAC00\uB3C5\uC131\uC744 \uC704\uD574 \uC881\uC740 \uD3ED(sm/md)\uC73C\uB85C \uC911\uC559 \uC9D1\uC911 \uBC30\uCE58\uD55C \uCEE8\uD14C\uC774\uB108",
      whenToUse: "\uB85C\uADF8\uC778 \uD3FC, \uC544\uD2F0\uD074 \uBCF8\uBB38, \uCCB4\uD06C\uC544\uC6C3 \uB2E8\uACC4 \uB4F1\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    }
  ],
  layout: [
    {
      id: "stack-vertical",
      name: "Vertical Stack (\uC218\uC9C1 \uC2A4\uD0DD)",
      description: "\uC77C\uC815\uD55C gap \uAC04\uACA9\uC73C\uB85C \uC694\uC18C\uB4E4\uC744 \uC218\uC9C1\uC73C\uB85C \uC313\uB294 1\uCC28\uC6D0 \uC2A4\uD0DD \uB808\uC774\uC544\uC6C3",
      whenToUse: "\uD3FC \uD544\uB4DC, \uCE74\uB4DC \uB9AC\uC2A4\uD2B8, \uC124\uC815 \uC139\uC158\uC744 \uC704\uC544\uB798\uB85C \uC815\uB82C\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    },
    {
      id: "stack-horizontal",
      name: "Horizontal Stack (\uC218\uD3C9 \uC2A4\uD0DD)",
      description: "\uC544\uC774\uD15C\uB4E4\uC744 \uC218\uD3C9 \uD589\uC73C\uB85C \uADE0\uC77C\uD558\uAC8C \uB098\uC5F4\uD558\uB294 \uC778\uB77C\uC778 \uD50C\uB809\uC2A4 \uC2A4\uD0DD",
      whenToUse: "\uD234\uBC14 \uC561\uC158, \uBC30\uC9C0 \uBAA9\uB85D, \uD3FC \uB77C\uBCA8-\uC785\uB825 \uC9DD\uC744 \uBC30\uCE58\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    },
    {
      id: "grid-3col",
      name: "Responsive Grid (\uBC18\uC751\uD615 \uADF8\uB9AC\uB4DC)",
      description: "\uBDF0\uD3EC\uD2B8\uC5D0 \uB9DE\uCDB0 \uC5F4(Column) \uAC1C\uC218\uAC00 \uC720\uB3D9\uC801\uC73C\uB85C \uC804\uD658\uB418\uB294 \uB2E4\uB2E8 \uADF8\uB9AC\uB4DC",
      whenToUse: "\uB300\uC2DC\uBCF4\uB4DC KPI \uCE74\uB4DC, \uCEF4\uD3EC\uB10C\uD2B8 \uCE74\uD0C8\uB85C\uADF8 \uAC24\uB7EC\uB9AC \uB4F1\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    },
    {
      id: "app-shell",
      name: "App Shell (\uC571 \uC258 \uACE8\uACA9)",
      description: "\uD5E4\uB354\xB7\uC0AC\uC774\uB4DC\uBC14\xB7\uBA54\uC778 \uBCF8\uBB38\xB7\uD478\uD130\uB85C \uAD6C\uC131\uB41C \uC804\uCCB4 \uC560\uD50C\uB9AC\uCF00\uC774\uC158 \uC258 \uAD6C\uC870",
      whenToUse: "SaaS \uCF58\uC194, \uC5B4\uB4DC\uBBFC \uB300\uC2DC\uBCF4\uB4DC, \uC2A4\uD29C\uB514\uC624 \uBA54\uC778 \uD504\uB808\uC784\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    }
  ],
  tree: [
    {
      id: "directory",
      name: "Directory (\uD30C\uC77C \uD0D0\uC0C9 \uD2B8\uB9AC)",
      description: "\uD3F4\uB354\uC640 \uD30C\uC77C\uC744 \uC810\uC120 \uAC00\uC774\uB4DC \uBC0F \uC811\uAE30/\uD3BC\uCE58\uAE30 \uD654\uC0B4\uD45C\uB85C \uD45C\uD604\uD558\uB294 \uAE30\uBCF8 \uD2B8\uB9AC",
      whenToUse: "\uD504\uB85C\uC81D\uD2B8 \uD30C\uC77C \uD0D0\uC0C9\uAE30, MIB/OID \uD2B8\uB9AC, \uB2E4\uB2E8\uACC4 \uCE74\uD14C\uACE0\uB9AC \uD0D0\uC0C9\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    },
    {
      id: "compact",
      name: "Compact (\uACE0\uBC00\uB3C4 \uC555\uCD95 \uD2B8\uB9AC)",
      description: "\uD589 \uB192\uC774\uC640 \uB4E4\uC5EC\uC4F0\uAE30\uB97C \uC904\uC5EC \uB9CE\uC740 \uB178\uB4DC\uB97C \uD55C\uB208\uC5D0 \uC870\uB9DD\uD558\uB294 \uC555\uCD95 \uD2B8\uB9AC",
      whenToUse: "\uB300\uADDC\uBAA8 \uB370\uC774\uD130 \uC2A4\uD0A4\uB9C8, \uCF54\uB4DC \uC544\uC6C3\uB77C\uC778, \uC870\uC9C1\uB3C4 \uD328\uB110\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    },
    {
      id: "bordered",
      name: "Bordered (\uCE74\uB4DC \uD328\uB110\uD615 \uD2B8\uB9AC)",
      description: "\uC678\uACFD\uC120 \uBCF4\uB354\uC640 \uC11C\uD53C\uC2A4 \uBC30\uACBD\uC774 \uACB0\uD569\uB41C \uB3C5\uB9BD \uD328\uB110\uD615 \uD2B8\uB9AC \uBDF0",
      whenToUse: "\uC124\uC815 \uB9C8\uBC95\uC0AC, \uAD8C\uD55C \uC120\uD0DD \uD2B8\uB9AC, \uC88C\uCE21 \uC0AC\uC774\uB4DC \uC778\uC2A4\uD399\uD130\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    }
  ],
  "token-select": [
    {
      id: "outlined",
      name: "Outlined (\uD45C\uC900 \uAC80\uC0C9 \uB4DC\uB86D\uB2E4\uC6B4)",
      description: "\uBA85\uD655\uD55C 1px \uD14C\uB450\uB9AC\uC640 \uAC80\uC0C9 \uC778\uD48B, \uCEEC\uB7EC \uC2A4\uC640\uCE58 \uD504\uB9AC\uBDF0\uB97C \uC81C\uACF5\uD558\uB294 \uD45C\uC900 \uD1A0\uD070 \uC140\uB809\uD2B8",
      whenToUse: "\uC778\uC2A4\uD399\uD130 \uC18D\uC131 \uBC14\uC778\uB529, \uD14C\uB9C8 \uC5D0\uB514\uD130 \uD1A0\uD070 \uC120\uD0DD \uB4F1 \uC815\uBC00\uD55C \uD1A0\uD070 \uC870\uD68C\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    },
    {
      id: "filled",
      name: "Filled (\uBC30\uACBD \uCC44\uC6C0\uD615 \uC140\uB809\uD2B8)",
      description: "\uC740\uC740\uD55C \uC11C\uD53C\uC2A4 \uBC30\uACBD\uC774 \uCC44\uC6CC\uC838 \uD074\uB9AD \uC601\uC5ED\uC774 \uBA85\uD655\uD55C \uD544\uD130\uB9C1\uC6A9 \uD1A0\uD070 \uC140\uB809\uD2B8",
      whenToUse: "\uD234\uBC14 \uD544\uD130, \uBAA8\uB2EC \uC0C1\uB2E8 \uBE60\uB978 \uD1A0\uD070 \uC804\uD658 \uCEE8\uD2B8\uB864\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    },
    {
      id: "subtle",
      name: "Subtle (\uBBF8\uB2C8\uBA40 \uC778\uB77C\uC778 \uC140\uB809\uD2B8)",
      description: "\uD14C\uB450\uB9AC\uB97C \uC228\uAE30\uACE0 \uD638\uBC84 \uC2DC\uC5D0\uB9CC \uBC18\uC751\uD558\uC5EC \uC881\uC740 \uACF5\uAC04\uC5D0 \uB179\uC544\uB4DC\uB294 \uC778\uB77C\uC778 \uC140\uB809\uD2B8",
      whenToUse: "\uD14C\uC774\uBE14 \uC140 \uB0B4\uBD80 \uD3B8\uC9D1, \uACE0\uBC00\uB3C4 \uC778\uC2A4\uD399\uD130 \uD5E4\uB354\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    }
  ],
  alert: [
    {
      id: "soft",
      name: "Soft (\uC5F0\uD55C \uD2F4\uD2B8 \uCF5C\uC544\uC6C3)",
      description: "\uC2DC\uB9E8\uD2F1 \uC0C9\uC0C1\uC758 10% \uD2F4\uD2B8 \uBC30\uACBD\uC73C\uB85C \uBD80\uB4DC\uB7FD\uAC8C \uC8FC\uC758\uB97C \uD658\uAE30\uD558\uB294 \uAE30\uBCF8 \uC54C\uB9BC \uBC30\uB108",
      whenToUse: "\uD398\uC774\uC9C0 \uC0C1\uB2E8 \uC548\uB0B4, \uD3FC \uAC80\uC99D \uACB0\uACFC, \uD301 \uCF5C\uC544\uC6C3\uC5D0 \uAC00\uC7A5 \uB110\uB9AC \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    },
    {
      id: "outlined",
      name: "Outlined (\uC120\uBA85\uD55C \uC678\uACFD\uC120\uD615)",
      description: "\uAE68\uB057\uD55C \uBC30\uACBD \uC704\uC5D0 \uC2DC\uB9E8\uD2F1 1px \uD14C\uB450\uB9AC\uB85C \uACBD\uACC4\uB97C \uAC15\uC870\uD558\uB294 \uC815\uAC08\uD55C \uC54C\uB9BC",
      whenToUse: "\uBC30\uACBD \uC0C9\uC0C1 \uAC04\uC12D\uC774 \uC801\uC740 \uCE74\uB4DC \uB0B4\uBD80\uB098 \uBBF8\uB2C8\uBA40 \uBB38\uC11C \uC139\uC158\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    },
    {
      id: "solid",
      name: "Solid (\uACE0\uB300\uBE44 \uCC44\uC6C0\uD615)",
      description: "\uC2DC\uB9E8\uD2F1 \uCEEC\uB7EC\uAC00 \uAF49 \uCC28\uC11C \uC989\uAC01\uC801\uC778 \uC2DC\uC120 \uC9D1\uC911\uC744 \uC720\uB3C4\uD558\uB294 \uACE0\uAC15\uB3C4 \uC54C\uB9BC \uBC30\uB108",
      whenToUse: "\uCE58\uBA85\uC801 \uC2DC\uC2A4\uD15C \uC7A5\uC560, \uC11C\uBE44\uC2A4 \uC810\uAC80 \uACF5\uC9C0 \uB4F1 \uCD5C\uC6B0\uC120 \uC54C\uB9BC\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    },
    {
      id: "accent-border",
      name: "Accent-Border (\uC88C\uCE21 \uAC15\uC870 \uBC14\uD615)",
      description: "\uC88C\uCE21 4px \uCEEC\uB7EC \uC778\uB514\uCF00\uC774\uD130 \uBC14\uAC00 \uD2B9\uC9D5\uC778 \uBB38\uC11C\xB7\uB178\uD2B8 \uC2A4\uD0C0\uC77C \uCF5C\uC544\uC6C3",
      whenToUse: "\uAC00\uC774\uB4DC \uBB38\uC11C \uC8FC\uC758\uC0AC\uD56D, AI \uC81C\uC548 \uC694\uC57D, \uC778\uC6A9 \uBE14\uB85D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    }
  ],
  sheet: [
    {
      id: "bottom-sheet",
      name: "Bottom Sheet (\uD558\uB2E8 \uC2AC\uB77C\uC774\uB4DC \uC2DC\uD2B8)",
      description: "\uBAA8\uBC14\uC77C/\uD0DC\uBE14\uB9BF \uBDF0\uD3EC\uD2B8 \uD558\uB2E8\uC5D0\uC11C \uC704\uB85C \uBBF8\uB044\uB7EC\uC838 \uC62C\uB77C\uC624\uB294 \uB465\uADFC \uC0C1\uB2E8 \uC561\uC158 \uC2DC\uD2B8",
      whenToUse: "\uD544\uD130 \uC120\uD0DD, \uACF5\uC720 \uBA54\uB274, \uACB0\uC81C \uD655\uC778 \uB4F1 \uC5C4\uC9C0 \uC190\uAC00\uB77D \uC601\uC5ED \uC778\uD130\uB799\uC158\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    },
    {
      id: "side-drawer",
      name: "Side Drawer (\uC6B0\uCE21 \uC0C1\uC138 \uC2DC\uD2B8)",
      description: "\uD604\uC7AC \uBAA9\uB85D \uCEE8\uD14D\uC2A4\uD2B8\uB97C \uC720\uC9C0\uD55C \uCC44 \uC6B0\uCE21\uC5D0\uC11C \uC2AC\uB77C\uC774\uB4DC \uC778 \uB418\uB294 \uC0C1\uC138 \uD3B8\uC9D1 \uC2DC\uD2B8",
      whenToUse: "\uD56D\uBAA9 \uC0C1\uC138 \uC870\uD68C, \uC778\uC2A4\uD399\uD130 \uD3B8\uC9D1, \uC7A5\uBC14\uAD6C\uB2C8 \uBBF8\uB9AC\uBCF4\uAE30\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    },
    {
      id: "floating-sheet",
      name: "Floating Sheet (\uC5EC\uBC31 \uD50C\uB85C\uD305 \uC2DC\uD2B8)",
      description: "\uD654\uBA74 \uAC00\uC7A5\uC790\uB9AC\uC5D0\uC11C \uC57D\uAC04 \uB744\uC6CC\uC838 \uC785\uCCB4 \uADF8\uB9BC\uC790\uB97C \uAC16\uB294 \uBAA8\uB358 \uD50C\uB85C\uD305 \uC2DC\uD2B8",
      whenToUse: "\uB300\uC2DC\uBCF4\uB4DC \uBA40\uD2F0 \uD0DC\uC2A4\uD0B9 \uD328\uB110, AI \uCF54\uD30C\uC77C\uB7FF \uBCF4\uC870 \uCC3D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    }
  ]
};
var STUDIO_ID_ALIASES = {
  dialog: "modal",
  selection: "switch",
  sidemenu: "sidebar",
  "side-menu": "sidebar",
  tokenselect: "token-select"
};
function resolveStudioComponentId(rawId) {
  const normalized = (rawId || "").trim().toLowerCase();
  return STUDIO_ID_ALIASES[normalized] || normalized;
}
function getComponentTypes(componentId, customTypes) {
  if (customTypes && customTypes.length > 0) return customTypes;
  const resolvedId = resolveStudioComponentId(componentId);
  const presets = DEFAULT_COMPONENT_TYPES[resolvedId];
  if (presets && presets.length > 0) return presets;
  return [
    {
      id: "default-type",
      name: "Standard (\uD45C\uC900 \uB514\uC790\uC778\uD615)",
      description: "\uAE30\uBCF8 \uC2DC\uC2A4\uD15C \uD1A0\uD070\uC5D0 \uAE30\uBC18\uD55C \uD45C\uC900 \uB514\uC790\uC778 \uC591\uC2DD",
      whenToUse: "\uC77C\uBC18\uC801\uC778 UI \uAD6C\uC131 \uBC0F \uAE30\uBCF8 \uB808\uC774\uC544\uC6C3 \uBC30\uCE58\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    },
    {
      id: "outlined-type",
      name: "Outlined (\uC678\uACFD\uC120\uD615)",
      description: "\uD14C\uB450\uB9AC\uB97C \uC911\uC2EC\uC73C\uB85C \uAC00\uBCCD\uAC8C \uACBD\uACC4\uB97C \uD45C\uD604\uD558\uB294 \uBCF4\uC870 \uB514\uC790\uC778 \uC591\uC2DD",
      whenToUse: "\uC8FC\uBCC0 \uCF58\uD150\uCE20\uC640\uC758 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uC904\uC774\uACE0 \uC2F6\uC744 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    }
  ];
}
var SEMANTIC_VARIABLE_DICTIONARY = {
  primary: {
    role: "primary",
    label: "\uD504\uB77C\uC774\uBA38\uB9AC (Primary)",
    meaning: "\uBE0C\uB79C\uB4DC \uB300\uD45C \uCEEC\uB7EC\uB97C \uC801\uC6A9\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uB2E8 \uD558\uB098\uC758 \uACB0\uC815\uC801 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uD575\uC2EC \uC561\uC158)\uB97C \uC9D1\uC911\uC2DC\uD0A4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8",
    badgeColorClass: "bg-(--accent-primary)/10 text-(--accent-primary) border-(--accent-primary)/20 dark:text-blue-400"
  },
  secondary: {
    role: "secondary",
    label: "\uC138\uCEE8\uB354\uB9AC (Secondary)",
    meaning: "\uCDE8\uC18C, \uB2EB\uAE30, \uC774\uC804 \uB2E8\uACC4 \uB4F1 \uC0AC\uC6A9\uC790 \uC778\uD130\uB799\uC158\uC744 \uC9C0\uC6D0\uD558\uB418 \uC2DC\uAC01\uC801 \uBD80\uB2F4\uC744 \uC904\uC774\uB294 \uC911\uB9BD \uD1A4 \uC758\uBBF8",
    badgeColorClass: "bg-(--bg-secondary)/10 text-(--text-secondary) border-gray-500/20 dark:text-(--text-muted)"
  },
  danger: {
    role: "danger",
    label: "\uC704\uD5D8/\uC5D0\uB7EC (Danger / Destructive)",
    meaning: "\uBE68\uAC15\uC740 \uC704\uD5D8! \uC601\uAD6C \uC0AD\uC81C, \uACC4\uC57D \uD574\uC9C0, \uBCF5\uAD6C \uBD88\uAC00 \uC791\uC5C5 \uB4F1 \uCE58\uBA85\uC801 \uACB0\uACFC\uB97C \uACBD\uACE0\uD558\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8",
    badgeColorClass: "bg-rose-500/10 text-rose-600 border-rose-500/20 dark:text-rose-400"
  },
  warning: {
    role: "warning",
    label: "\uC8FC\uC758/\uACBD\uACE0 (Warning)",
    meaning: "\uB178\uB791\uC740 \uACBD\uACE0! \uC8FC\uC758 \uD658\uAE30, \uB9CC\uB8CC \uC784\uBC15, \uB300\uAE30/\uBCF4\uB958 \uB4F1 \uC0AC\uC6A9\uC790\uC758 \uCD94\uAC00 \uD655\uC778\uC774 \uD544\uC694\uD55C \uC0C1\uD669\uC744 \uC54C\uB9AC\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8",
    badgeColorClass: "bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400"
  },
  success: {
    role: "success",
    label: "\uC131\uACF5/\uC644\uB8CC (Success)",
    meaning: "\uCD08\uB85D\uC740 \uC131\uACF5! \uACB0\uC81C \uC644\uB8CC, \uC815\uC0C1 \uAC00\uB3D9, \uB370\uC774\uD130 \uC800\uC7A5 \uC644\uB8CC \uB4F1 \uAE0D\uC815\uC801 \uACB0\uACFC\uB97C \uC2DC\uAC01\uD654\uD558\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8",
    badgeColorClass: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400"
  },
  info: {
    role: "info",
    label: "\uC548\uB0B4/\uC815\uBCF4 (Info)",
    meaning: "\uD30C\uB791\uC740 \uC548\uB0B4! \uC77C\uBC18 \uB3C4\uC6C0\uB9D0, \uC2E0\uADDC \uAE30\uB2A5 \uBC30\uC9C0 \uB4F1 \uC2DC\uC2A4\uD15C \uC815\uBCF4 \uACE0\uC9C0\uB97C \uB098\uD0C0\uB0B4\uB294 \uBE44\uC8FC\uC5BC \uC758\uBBF8",
    badgeColorClass: "bg-sky-500/10 text-sky-600 border-sky-500/20 dark:text-sky-400"
  },
  outline: {
    role: "outline",
    label: "\uC678\uACFD\uC120 (Outline)",
    meaning: "\uC740\uC740\uD55C \uD14C\uB450\uB9AC\uB97C \uAC15\uC870\uD558\uC5EC \uBC30\uACBD \uCC44\uC6B0\uAE30 \uC5C6\uC774 \uAC00\uBCCD\uACE0 \uC815\uB3C8\uB41C \uB290\uB08C\uC744 \uC8FC\uB294 \uBCF4\uC870 \uC120\uD0DD \uC758\uBBF8",
    badgeColorClass: "bg-slate-500/10 text-slate-600 border-slate-500/20 dark:text-slate-400"
  },
  ghost: {
    role: "ghost",
    label: "\uACE0\uC2A4\uD2B8 (Ghost)",
    meaning: "\uBC30\uACBD\uACFC \uD14C\uB450\uB9AC\uAC00 \uC5C6\uB294 \uC644\uC804 \uD22C\uBA85 \uD615\uD0DC\uB85C \uD638\uBC84 \uC2DC\uC5D0\uB9CC \uBC18\uC751\uD558\uC5EC \uC8FC\uBCC0 \uC2DC\uAC01\uC801 \uC7A1\uC74C\uC744 \uCD5C\uC18C\uD654\uD558\uB294 \uC758\uBBF8",
    badgeColorClass: "bg-purple-500/10 text-purple-600 border-purple-500/20 dark:text-purple-400"
  }
};
var COMPONENT_STATUS_PRESETS = [
  {
    status: "default",
    label: "\uAE30\uBCF8 (Default)",
    description: "\uC778\uD130\uB799\uC158 \uBC1C\uC0DD \uC804\uC758 \uD3C9\uC0C1\uC2DC \uC0C1\uD0DC",
    descriptionEn: "Resting state before any user interaction",
    behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9",
    behaviorEn: "Standard background and border tokens applied"
  },
  {
    status: "hover",
    label: "\uD638\uBC84 (Hover)",
    description: "\uB9C8\uC6B0\uC2A4 \uD3EC\uC778\uD130\uAC00 \uC694\uC18C \uC704\uC5D0 \uC704\uCE58\uD588\uC744 \uB54C\uC758 \uC2DC\uAC01\uC801 \uD53C\uB4DC\uBC31 \uC0C1\uD0DC",
    descriptionEn: "Visual feedback state when mouse pointer hovers over element",
    behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer, \uC740\uC740\uD55C \uC74C\uC601 \uD53C\uB4DC\uBC31",
    behaviorEn: "hoverBackground token applied, cursor: pointer, subtle shadow"
  },
  {
    status: "active",
    label: "\uD074\uB9AD (Active)",
    description: "\uB9C8\uC6B0\uC2A4 \uBC84\uD2BC\uC744 \uB204\uB974\uACE0 \uC788\uB294 \uC21C\uAC04\uC758 \uC555\uCD95 \uC0C1\uD0DC",
    descriptionEn: "Pressed state while mouse button or touch is held",
    behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31",
    behaviorEn: "scale-[0.97] press animation with emphasized color"
  },
  {
    status: "focus",
    label: "\uD3EC\uCEE4\uC2A4 (Focus)",
    description: "\uD0A4\uBCF4\uB4DC Tab \uC811\uADFC\uC131 \uCD08\uC810\uC774 \uB9DE\uCDB0\uC9C4 \uC0C1\uD0DC",
    descriptionEn: "Accessibility state when keyboard focus is received",
    behavior: "outline 2px solid primary, outline-offset 2px \uD3EC\uCEE4\uC2A4 \uB9C1 \uD45C\uC2DC",
    behaviorEn: "outline 2px solid primary, outline-offset 2px focus ring"
  },
  {
    status: "disabled",
    label: "\uBE44\uD65C\uC131 (Disabled)",
    description: "\uC785\uB825 \uBBF8\uC644\uB8CC \uB610\uB294 \uAD8C\uD55C \uBD80\uC871\uC73C\uB85C \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uB294 \uC0C1\uD0DC",
    descriptionEn: "Unavailable state due to incomplete input or missing permissions",
    behavior: "opacity 40%, cursor: not-allowed, \uBAA8\uB4E0 \uB9C8\uC6B0\uC2A4/\uD0A4\uBCF4\uB4DC \uC774\uBCA4\uD2B8 \uCC28\uB2E8",
    behaviorEn: "opacity 40%, cursor: not-allowed, all mouse/keyboard events blocked"
  },
  {
    status: "loading",
    label: "\uB85C\uB529 (Loading)",
    description: "\uBE44\uB3D9\uAE30 \uD1B5\uC2E0 \uB610\uB294 \uC791\uC5C5\uC774 \uCC98\uB9AC \uC911\uC778 \uC9C4\uD589 \uC0C1\uD0DC",
    descriptionEn: "In-progress state during async operations or network requests",
    behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD45C\uC2DC, pointer-events: none, \uC911\uBCF5 \uD074\uB9AD \uBC29\uC9C0",
    behaviorEn: "Spinner indicator displayed, pointer-events: none, prevents re-clicks"
  }
];
function resolveVariableRole(variableId) {
  const lower = variableId.toLowerCase();
  if (lower.includes("destructive") || lower.includes("danger") || lower.includes("error")) return "danger";
  if (lower.includes("warning") || lower.includes("pending") || lower.includes("amber")) return "warning";
  if (lower.includes("success") || lower.includes("approved") || lower.includes("emerald")) return "success";
  if (lower.includes("info") || lower.includes("guide") || lower.includes("sky")) return "info";
  if (lower.includes("ghost")) return "ghost";
  if (lower.includes("outline")) return "outline";
  if (lower.includes("secondary")) return "secondary";
  return "primary";
}
function resolveTypeSpec(componentId, variableId, customName) {
  const role = resolveVariableRole(variableId);
  const comp = componentId.toLowerCase();
  if (comp === "button") {
    if (role === "primary") {
      return {
        id: "primary-cta",
        name: "\uC8FC\uC694 \uC2E4\uD589 (Primary CTA)",
        whenToUse: "\uD654\uBA74\uC5D0\uC11C \uC0AC\uC6A9\uC790\uAC00 \uBC18\uB4DC\uC2DC \uB3C4\uB2EC\uD574\uC57C \uD558\uB294 1\uC21C\uC704 \uD575\uC2EC \uC804\uD658 \uBAA9\uD45C(\uACB0\uC81C, \uC81C\uCD9C, \uAC00\uC785 \uB4F1)\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
        whenToUseEn: "Use for the primary, high-priority conversion goal on screen (checkout, submit, sign up).",
        antiPattern: "\uD55C \uD654\uBA74\uC5D0 \uC5EC\uB7EC \uAC1C\uC758 Primary \uBC84\uD2BC\uC744 \uB098\uC5F4\uD558\uBA74 \uC0AC\uC6A9\uC790\uC758 \uACB0\uC815 \uD53C\uB85C\uB97C \uC720\uBC1C\uD569\uB2C8\uB2E4."
      };
    }
    if (role === "danger") {
      return {
        id: "destructive-action",
        name: "\uC704\uD5D8/\uC0AD\uC81C \uC2E4\uD589 (Destructive Action)",
        whenToUse: "\uC601\uAD6C \uC0AD\uC81C, \uACC4\uC815 \uD0C8\uD1F4, \uBCF5\uAD6C \uBD88\uAC00\uB2A5\uD55C \uB370\uC774\uD130 \uD3D0\uAE30 \uB4F1 \uC704\uD5D8\uD558\uACE0 \uCE58\uBA85\uC801\uC778 \uC791\uC5C5\uC744 \uC2E4\uD589\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
        whenToUseEn: "Use for hazardous or irreversible actions such as permanent deletion or account termination.",
        antiPattern: "\uB2E8\uC21C\uD55C \uCDE8\uC18C\uB098 \uB4A4\uB85C \uAC00\uAE30 \uB3D9\uC791\uC5D0 \uBD89\uC740\uC0C9 \uD30C\uAD34\uC801 \uBC84\uD2BC\uC744 \uC0AC\uC6A9\uD558\uC9C0 \uB9C8\uC138\uC694."
      };
    }
    if (role === "warning") {
      return {
        id: "caution-action",
        name: "\uC8FC\uC758 \uD658\uAE30 (Caution / Warning Action)",
        whenToUse: "\uBE44\uC6A9 \uBC1C\uC0DD \uACBD\uACE0, \uC124\uC815 \uC784\uC2DC \uC911\uB2E8, \uC8FC\uC758\uAC00 \uD544\uC694\uD55C \uC870\uAC74\uBD80 \uC2B9\uC778\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
        whenToUseEn: "Use for actions requiring caution, cost warnings, or temporary suspension."
      };
    }
    if (role === "success") {
      return {
        id: "confirm-action",
        name: "\uC2B9\uC778/\uC644\uB8CC \uC2E4\uD589 (Confirm / Success Action)",
        whenToUse: "\uACB0\uC81C \uCD5C\uC885 \uC2B9\uC778, \uAC00\uC785 \uC644\uB8CC, \uBCC0\uACBD \uC0AC\uD56D \uD655\uC815 \uB4F1 \uAE0D\uC815\uC801 \uC561\uC158\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
        whenToUseEn: "Use for positive completion actions like final payment approval or confirmation."
      };
    }
    if (role === "secondary") {
      return {
        id: "secondary-action",
        name: "\uBCF4\uC870 \uB3D9\uC791 (Secondary Action)",
        whenToUse: "\uCDE8\uC18C, \uB2EB\uAE30, \uC774\uC804 \uB2E8\uACC4\uB85C \uB3CC\uC544\uAC00\uAE30 \uB4F1 \uC8FC\uC694 \uC561\uC158\uC744 \uBCF4\uC870\uD558\uB294 \uC0C1\uD669\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
        whenToUseEn: "Use for supporting actions like cancel, close, or navigating back."
      };
    }
    if (role === "ghost") {
      return {
        id: "subtle-action",
        name: "\uBBF8\uB2C8\uBA40 \uC800\uAC15\uB3C4 \uC561\uC158 (Ghost / Subtle)",
        whenToUse: "\uD14C\uC774\uBE14 \uD589 \uB0B4 \uC635\uC158 \uBA54\uB274, \uD234\uBC14\uC758 \uB3C4\uAD6C \uC120\uD0DD \uB4F1 \uC2DC\uAC01\uC801 \uAC04\uC12D\uC744 \uCD5C\uC18C\uD654\uD574\uC57C \uD558\uB294 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
        whenToUseEn: "Use in table rows or toolbars where visual noise should be minimized."
      };
    }
    return {
      id: "standard-action",
      name: "\uC678\uACFD\uC120 \uBCF4\uC870 \uC561\uC158 (Outline Action)",
      whenToUse: "\uD544\uD130 \uC5F4\uAE30, \uB2E4\uC6B4\uB85C\uB4DC \uB4F1 2\uCC28 \uC561\uC158\uC758 \uACBD\uACC4\uB97C \uAC00\uBCCD\uAC8C \uAC15\uC870\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
      whenToUseEn: "Use to subtly highlight borders of secondary actions like filters or downloads."
    };
  }
  if (comp === "badge") {
    if (role === "danger") {
      return {
        id: "error-status",
        name: "\uC5D0\uB7EC/\uC704\uD5D8 \uC0C1\uD0DC (Error Status)",
        whenToUse: "\uC11C\uBE44\uC2A4 \uC7A5\uC560, \uACB0\uC81C \uC2E4\uD328, \uC720\uD6A8\uAE30\uAC04 \uB9CC\uB8CC \uB4F1 \uAE34\uAE09 \uC870\uCE58\uAC00 \uD544\uC694\uD55C \uC0C1\uD669\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
      };
    }
    if (role === "warning") {
      return {
        id: "pending-status",
        name: "\uAC80\uD1A0/\uB300\uAE30 \uC0C1\uD0DC (Warning / Pending)",
        whenToUse: "\uC2B9\uC778 \uB300\uAE30 \uC911, \uAC80\uD1A0 \uD544\uC694, \uC794\uC5EC \uC77C\uC218 \uC784\uBC15 \uB4F1 \uC8FC\uC758\uB97C \uC694\uAD6C\uD558\uB294 \uC0C1\uD669\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
      };
    }
    if (role === "success") {
      return {
        id: "success-status",
        name: "\uC815\uC0C1/\uC131\uACF5 \uC0C1\uD0DC (Active / Success)",
        whenToUse: "\uC11C\uBE44\uC2A4 \uD65C\uC131(Active), \uACB0\uC81C \uC644\uB8CC, \uC778\uC99D \uC131\uACF5 \uB4F1 \uC815\uC0C1 \uC6B4\uC601 \uC0C1\uD0DC\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
      };
    }
    return {
      id: "info-tag",
      name: "\uCE74\uD14C\uACE0\uB9AC/\uB77C\uBCA8 \uD0DC\uADF8 (Category / Label Tag)",
      whenToUse: "\uD56D\uBAA9\uC758 \uCE74\uD14C\uACE0\uB9AC, \uBC84\uC804 \uD0DC\uADF8, \uC2E0\uADDC(New) \uC9C0\uD45C\uB97C \uAC04\uACB0\uD558\uAC8C \uD45C\uD604\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    };
  }
  if (comp === "input" || comp === "textarea") {
    if (role === "danger") {
      return {
        id: "error-input",
        name: "\uC720\uD6A8\uC131 \uC624\uB958 \uC785\uB825 (Validation Error)",
        whenToUse: "\uD544\uC218 \uD56D\uBAA9 \uB204\uB77D, \uD615\uC2DD \uBD88\uC77C\uCE58 \uB4F1 \uC0AC\uC6A9\uC790\uC758 \uC989\uAC01\uC801\uC778 \uC218\uC815\uC774 \uD544\uC694\uD55C \uC0C1\uD669\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
        antiPattern: "\uC624\uB958 \uBA54\uC2DC\uC9C0 \uC5C6\uC774 \uD14C\uB450\uB9AC\uB9CC \uBD89\uAC8C \uD45C\uC2DC\uD558\uC9C0 \uB9C8\uC138\uC694."
      };
    }
    if (role === "success") {
      return {
        id: "success-input",
        name: "\uAC80\uC99D \uC644\uB8CC \uC785\uB825 (Validation Success)",
        whenToUse: "\uC544\uC774\uB514 \uC911\uBCF5 \uAC80\uC0AC \uD1B5\uACFC, \uBCF4\uC548 \uBE44\uBC00\uBC88\uD638 \uCDA9\uC871 \uB4F1 \uC720\uD6A8\uC131 \uAC80\uC99D\uC774 \uC644\uB8CC\uB41C \uC0C1\uD669\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
      };
    }
    return {
      id: "default-input",
      name: "\uD45C\uC900 \uD14D\uC2A4\uD2B8 \uC785\uB825 (Standard Field)",
      whenToUse: "\uC77C\uBC18\uC801\uC778 \uD14D\uC2A4\uD2B8, \uC774\uBA54\uC77C, \uAC80\uC0C9\uC5B4, \uC22B\uC790 \uB4F1\uC758 \uB370\uC774\uD130\uB97C \uC785\uB825\uBC1B\uB294 \uC0C1\uD669\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    };
  }
  if (comp === "chart") {
    if (role === "success") {
      return {
        id: "growth-metric",
        name: "\uC131\uC7A5 \uC9C0\uD45C \uD2B8\uB80C\uB4DC (Growth Metric)",
        whenToUse: "\uB9E4\uCD9C \uC131\uC7A5, \uD65C\uC131 \uC0AC\uC6A9\uC790 \uC99D\uAC00, \uBAA9\uD45C \uB2EC\uC131 \uB4F1 \uAE0D\uC815\uC801 \uC131\uACFC\uB97C \uC2DC\uAC01\uD654\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
        whenToUseEn: "Use to visualize positive outcomes like revenue growth or target completion."
      };
    }
    if (role === "danger") {
      return {
        id: "alert-metric",
        name: "\uC704\uD5D8/\uC190\uC2E4 \uACBD\uACE0 (Risk / Deficit Alert)",
        whenToUse: "\uC11C\uBC84 \uC7A5\uC560\uC728, \uC190\uC2E4\uC561 \uC99D\uAC00, \uBCD1\uBAA9 \uAD6C\uAC04 \uB4F1 \uC989\uAC01\uC801\uC778 \uC870\uCE58\uAC00 \uD544\uC694\uD55C \uC774\uC0C1 \uC9C0\uD45C\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
        whenToUseEn: "Use for anomaly metrics like incident rates or deficit increases needing action."
      };
    }
    if (variableId.includes("bar")) {
      return {
        id: "category-comparison",
        name: "\uD56D\uBAA9\uBCC4 \uC2E4\uC801 \uBE44\uAD50 (Category Comparison)",
        whenToUse: "\uC6D4\uBCC4 \uC2E4\uC801\uC774\uB098 \uBD80\uC11C\uBCC4 \uB370\uC774\uD130 \uB4F1 \uCE74\uD14C\uACE0\uB9AC \uAC04\uC758 \uC218\uCE58\uB97C \uBA85\uD655\uD558\uAC8C \uB300\uC870\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
        whenToUseEn: "Use to clearly compare values across distinct categories or time periods."
      };
    }
    if (variableId.includes("area")) {
      return {
        id: "volume-trend",
        name: "\uB204\uC801 \uBCFC\uB968 \uCD94\uC138 (Cumulative Volume)",
        whenToUse: "\uD2B8\uB798\uD53D \uB204\uC801\uB7C9, \uCD1D \uAC70\uB798\uC561 \uB4F1 \uBA74\uC801\uACFC \uBCFC\uB968\uAC10\uC744 \uD568\uAED8 \uAC15\uC870\uD574\uC57C \uD558\uB294 \uC9C0\uD45C\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
        whenToUseEn: "Use for metrics emphasizing volume such as cumulative traffic or total volume."
      };
    }
    return {
      id: "trend-tracking",
      name: "\uC2DC\uACC4\uC5F4 \uCD94\uC138 \uCD94\uC801 (TimeSeries Trend)",
      whenToUse: "\uC8FC\uAC00, \uC628\uB3C4, \uC131\uB2A5 \uC9C0\uD45C \uB4F1 \uC2DC\uAC04 \uD750\uB984\uC5D0 \uB530\uB978 \uC5F0\uC18D\uC801 \uB370\uC774\uD130 \uBCC0\uD654\uB97C \uBAA8\uB2C8\uD130\uB9C1\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
      whenToUseEn: "Use to monitor continuous data changes over time such as performance or prices."
    };
  }
  if (comp === "offcanvas") {
    if (variableId.includes("left") || variableId.includes("nav")) {
      return {
        id: "mobile-navigation",
        name: "\uBAA8\uBC14\uC77C \uD0D0\uC0C9 \uC11C\uB78D (Mobile Navigation Drawer)",
        whenToUse: "\uBAA8\uBC14\uC77C \uBDF0\uD3EC\uD2B8\uB098 \uC881\uC740 \uD654\uBA74\uC5D0\uC11C \uAE00\uB85C\uBC8C \uB124\uBE44\uAC8C\uC774\uC158 \uBA54\uB274\uB97C \uC2AC\uB77C\uC774\uB4DC\uB85C \uC81C\uACF5\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
        whenToUseEn: "Use to provide global navigation menus via slide-out drawer on mobile or narrow screens."
      };
    }
    if (variableId.includes("bottom") || variableId.includes("sheet")) {
      return {
        id: "bottom-filter-sheet",
        name: "\uD558\uB2E8 \uD544\uD130/\uC791\uC5C5 \uC2DC\uD2B8 (Bottom Filter Sheet)",
        whenToUse: "\uBAA8\uBC14\uC77C \uC5C4\uC9C0 \uC601\uC5ED\uC5D0 \uCD5C\uC801\uD654\uB41C \uD544\uD130 \uC124\uC815, \uC815\uB82C \uC635\uC158, \uBD80\uAC00 \uC791\uC5C5 \uC561\uC158\uC744 \uB178\uCD9C\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
        whenToUseEn: "Use for filter controls, sorting options, or supplementary actions optimized for thumb reach."
      };
    }
    if (variableId.includes("settings")) {
      return {
        id: "settings-inspector",
        name: "\uD658\uACBD\uC124\uC815 \uC2AC\uB77C\uC774\uB4DC\uC624\uBC84 (Settings Slide-over)",
        whenToUse: "\uC0AC\uC6A9\uC790 \uD658\uACBD\uC124\uC815, \uD14C\uB9C8 \uC870\uC815, \uC2DC\uC2A4\uD15C \uD30C\uB77C\uBBF8\uD130 \uBCC0\uACBD \uB4F1 \uBCF4\uC870 \uC124\uC815 \uC791\uC5C5\uC744 \uBD84\uB9AC\uD558\uC5EC \uC81C\uACF5\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
        whenToUseEn: "Use for secondary configuration tasks like user preferences, theme controls, or system params."
      };
    }
    return {
      id: "detail-inspector",
      name: "\uC0C1\uC138\uC815\uBCF4 \uC778\uC2A4\uD399\uD130 (Detail Inspector Drawer)",
      whenToUse: "\uD14C\uC774\uBE14\uC774\uB098 \uB9AC\uC2A4\uD2B8\uC758 \uD2B9\uC815 \uD56D\uBAA9\uC744 \uC120\uD0DD\uD588\uC744 \uB54C \uD604\uC7AC \uD654\uBA74 \uCEE8\uD14D\uC2A4\uD2B8\uB97C \uC720\uC9C0\uD55C \uCC44 \uC138\uBD80 \uC18D\uC131\uC744 \uAC80\uD1A0\uD558\uACE0 \uD3B8\uC9D1\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
      whenToUseEn: "Use to review and edit item details in a side panel without leaving the current list context."
    };
  }
  if (comp === "toast") {
    if (role === "success" || variableId.includes("success")) {
      return {
        id: "success-feedback",
        name: "\uC131\uACF5 \uC644\uB8CC \uD53C\uB4DC\uBC31 (Operation Success)",
        whenToUse: "\uB370\uC774\uD130 \uC800\uC7A5, \uC804\uC1A1 \uC644\uB8CC, \uD56D\uBAA9 \uC0DD\uC131 \uB4F1 \uC0AC\uC6A9\uC790\uC758 \uC791\uC5C5\uC774 \uC131\uACF5\uC801\uC73C\uB85C \uCC98\uB9AC\uB418\uC5C8\uC74C\uC744 \uC2E0\uC18D\uD788 \uD53C\uB4DC\uBC31\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
        whenToUseEn: "Use to quickly inform users of successful operations like data saved, sent, or created."
      };
    }
    if (role === "warning" || variableId.includes("warning")) {
      return {
        id: "warning-alert",
        name: "\uC8FC\uC758 \uC694\uB9DD \uC54C\uB9BC (Warning Caution)",
        whenToUse: "\uB124\uD2B8\uC6CC\uD06C \uC9C0\uC5F0, \uC138\uC158 \uB9CC\uB8CC \uC784\uBC15, \uC800\uC7A5\uB418\uC9C0 \uC54A\uC740 \uBCC0\uACBD\uC0AC\uD56D \uB4F1 \uC8FC\uC758\uAC00 \uD544\uC694\uD55C \uBE44\uCE58\uBA85\uC801 \uC0C1\uD669\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
        whenToUseEn: "Use for non-fatal situations requiring attention such as expiring sessions or network latency."
      };
    }
    if (role === "danger" || variableId.includes("danger") || variableId.includes("error")) {
      return {
        id: "error-alert",
        name: "\uC624\uB958 \uBC1C\uC0DD \uACBD\uACE0 (Error Alert)",
        whenToUse: "\uC694\uCCAD \uC2E4\uD328, \uC778\uC99D \uC624\uB958, \uC720\uD6A8\uC131 \uAC80\uC99D \uC2E4\uD328 \uB4F1 \uC989\uAC01\uC801\uC778 \uC7AC\uC2DC\uB3C4\uB098 \uD655\uC778\uC774 \uD544\uC694\uD55C \uAE34\uAE09 \uBB38\uC81C\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
        whenToUseEn: "Use for critical failures like request errors or authentication issues requiring user action."
      };
    }
    if (variableId.includes("action") || variableId.includes("undo")) {
      return {
        id: "action-undo",
        name: "\uC561\uC158 \uC2E4\uD589 \uCDE8\uC18C (Action with Undo)",
        whenToUse: "\uD56D\uBAA9 \uC0AD\uC81C\uB098 \uC774\uB3D9 \uD6C4 \uC77C\uC815 \uC2DC\uAC04 \uB3D9\uC548 \uC0AC\uC6A9\uC790\uAC00 \uD574\uB2F9 \uC791\uC5C5\uC744 \uB418\uB3CC\uB9B4 \uC218 \uC788\uB294 Undo \uBC84\uD2BC\uC744 \uC81C\uACF5\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
        whenToUseEn: "Use when providing an interactive Undo button after actions like item deletion or movement."
      };
    }
    return {
      id: "info-notification",
      name: "\uC77C\uBC18 \uC548\uB0B4 \uC54C\uB9BC (Informational Notification)",
      whenToUse: "\uC2DC\uC2A4\uD15C \uC5C5\uB370\uC774\uD2B8, \uD074\uB9BD\uBCF4\uB4DC \uBCF5\uC0AC \uC644\uB8CC, \uC0C8\uB85C\uC6B4 \uC54C\uB9BC \uC218\uC2E0 \uB4F1 \uC77C\uBC18\uC801\uC778 \uC0C1\uD0DC \uC815\uBCF4\uB97C \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uC548\uB0B4\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
      whenToUseEn: "Use to convey general status information such as clipboard copy or system notices."
    };
  }
  return {
    id: `${comp}-${variableId}`,
    name: customName || `${variableId} \uD0C0\uC785`,
    whenToUse: `\uD574\uB2F9 \uCEF4\uD3EC\uB10C\uD2B8\uC758 ${variableId} \uC2A4\uD0C0\uC77C\uC774 \uD544\uC694\uD55C \uD654\uBA74 \uB9E5\uB77D\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.`
  };
}
function getComponentStatusProperties(componentId, status, baseProperties = []) {
  if (status === "default") {
    return baseProperties.filter(
      (p) => !p.key.startsWith("hover") && !p.key.startsWith("active") && !p.key.startsWith("focus") && !p.key.startsWith("disabled")
    );
  }
  if (status === "hover") {
    return [
      { key: "hoverBackground", label: "\uD638\uBC84 \uBC30\uACBD\uC0C9 (Hover BG)", category: "color", defaultPaletteId: "--atom-palette-blue-600" },
      { key: "hoverTextColor", label: "\uD638\uBC84 \uD14D\uC2A4\uD2B8 (Hover Text)", category: "color", defaultPaletteId: "--atom-palette-white" },
      { key: "hoverBorderColor", label: "\uD638\uBC84 \uD14C\uB450\uB9AC (Hover Border)", category: "color", defaultPaletteId: "--atom-palette-blue-600" }
    ];
  }
  if (status === "active") {
    return [
      { key: "activeBackground", label: "\uD074\uB9AD \uC2DC \uBC30\uACBD\uC0C9 (Active BG)", category: "color", defaultPaletteId: "--atom-palette-blue-700" },
      { key: "activeTextColor", label: "\uD074\uB9AD \uC2DC \uD14D\uC2A4\uD2B8 (Active Text)", category: "color", defaultPaletteId: "--atom-palette-white" },
      { key: "activeBorderColor", label: "\uD074\uB9AD \uC2DC \uD14C\uB450\uB9AC (Active Border)", category: "color", defaultPaletteId: "--atom-palette-blue-700" }
    ];
  }
  if (status === "focus") {
    return [
      { key: "focusBorderColor", label: "\uD3EC\uCEE4\uC2A4 \uB9C1 / \uD14C\uB450\uB9AC (Focus Border)", category: "color", defaultPaletteId: "--atom-color-primary" },
      { key: "focusBackground", label: "\uD3EC\uCEE4\uC2A4 \uBC30\uACBD\uC0C9 (Focus BG)", category: "color", defaultPaletteId: "--atom-palette-white" }
    ];
  }
  if (status === "disabled") {
    return [
      { key: "disabledBackground", label: "\uBE44\uD65C\uC131 \uBC30\uACBD\uC0C9 (Disabled BG)", category: "color", defaultPaletteId: "--atom-palette-gray-200" },
      { key: "disabledTextColor", label: "\uBE44\uD65C\uC131 \uD14D\uC2A4\uD2B8 (Disabled Text)", category: "color", defaultPaletteId: "--atom-palette-gray-400" },
      { key: "disabledBorderColor", label: "\uBE44\uD65C\uC131 \uD14C\uB450\uB9AC (Disabled Border)", category: "color", defaultPaletteId: "--atom-palette-gray-200" }
    ];
  }
  if (status === "loading") {
    return [
      { key: "loadingSpinnerColor", label: "\uB85C\uB529 \uC2A4\uD53C\uB108 \uC0C9\uC0C1 (Spinner Color)", category: "color", defaultPaletteId: "--atom-palette-white" },
      { key: "background", label: "\uB85C\uB529 \uC2DC \uBC30\uACBD\uC0C9 (Loading BG)", category: "color", defaultPaletteId: "--atom-color-primary" }
    ];
  }
  return baseProperties;
}
var INITIAL_PALETTE_VARIABLES = [
  // ==========================================
  // 0. SEMANTIC SYSTEM STATUS TOKENS
  // ==========================================
  { id: "--atom-color-primary", name: "Primary (\uC8FC\uC694 \uBE0C\uB79C\uB4DC \uC561\uC158)", category: "status", value: "var(--atom-palette-blue-500)", description: "\uC804\uCCB4 \uC2DC\uC2A4\uD15C Primary \uC561\uC158, \uD3EC\uCEE4\uC2A4\uB9C1, \uD0ED \uB300\uD45C \uC0C9\uC0C1", family: "status" },
  { id: "--atom-color-secondary", name: "Secondary (\uBCF4\uC870 \uC561\uC158)", category: "status", value: "var(--atom-palette-gray-200)", description: "\uC804\uCCB4 \uC2DC\uC2A4\uD15C Secondary \uBCF4\uC870 \uBC84\uD2BC \uBC0F \uC911\uB9BD \uBC30\uC9C0 \uC0C9\uC0C1", family: "status" },
  { id: "--atom-color-success", name: "Success (\uC131\uACF5/\uC644\uB8CC)", category: "status", value: "var(--atom-palette-emerald-500)", description: "\uC131\uACF5 \uC644\uB8CC \uBC84\uD2BC, \uC2B9\uC778 \uBC30\uC9C0, \uAE0D\uC815 \uC9C0\uD45C \uC0C9\uC0C1", family: "status" },
  { id: "--atom-color-danger", name: "Danger (\uC704\uD5D8/\uC624\uB958)", category: "status", value: "var(--atom-palette-rose-500)", description: "\uC704\uD5D8 \uC0AD\uC81C \uBC84\uD2BC, \uC5D0\uB7EC \uC778\uD48B \uBCF4\uB354, \uCE58\uBA85\uC801 \uACBD\uACE0 \uC0C9\uC0C1", family: "status" },
  { id: "--atom-color-warning", name: "Warning (\uC8FC\uC758/\uB300\uAE30)", category: "status", value: "var(--atom-palette-amber-500)", description: "\uC8FC\uC758 \uACBD\uACE0 \uBC84\uD2BC, \uB300\uAE30 \uBC30\uC9C0, \uBCF4\uB958 \uC0C1\uD0DC \uC0C9\uC0C1", family: "status" },
  // ==========================================
  // 1. COLOR PALETTES (50 ~ 900 Full Scale)
  // ==========================================
  // --- Blue Scale (Brand & Primary Action) ---
  { id: "--atom-palette-blue-50", name: "Blue 50", category: "color", value: "#eff6ff", description: "\uB9E4\uC6B0 \uC5F0\uD55C \uBE14\uB8E8 \uD2F4\uD2B8 \uBC30\uACBD", family: "blue" },
  { id: "--atom-palette-blue-100", name: "Blue 100", category: "color", value: "#dbeafe", description: "\uC5F0\uD55C \uBE14\uB8E8 \uC11C\uD53C\uC2A4 \uBC0F \uD0DC\uADF8 \uBC30\uACBD", family: "blue" },
  { id: "--atom-palette-blue-200", name: "Blue 200", category: "color", value: "#bfdbfe", description: "\uC18C\uD504\uD2B8 \uBE14\uB8E8 \uBCF4\uB354 \uBC0F \uD638\uBC84 \uBC30\uACBD", family: "blue" },
  { id: "--atom-palette-blue-300", name: "Blue 300", category: "color", value: "#93c5fd", description: "\uD65C\uC131 \uD14C\uB450\uB9AC \uBC0F \uD3EC\uCEE4\uC2A4 \uB9C1", family: "blue" },
  { id: "--atom-palette-blue-400", name: "Blue 400", category: "color", value: "#60a5fa", description: "\uBC1D\uC740 \uBE14\uB8E8 \uC778\uB514\uCF00\uC774\uD130", family: "blue" },
  { id: "--atom-palette-blue-500", name: "Blue 500 (Brand Primary)", category: "color", value: "var(--accent-primary)", description: "\uD575\uC2EC \uBE0C\uB79C\uB4DC \uD504\uB77C\uC774\uBA38\uB9AC \uC561\uC158 \uCEEC\uB7EC", family: "blue" },
  { id: "--atom-palette-blue-600", name: "Blue 600 (Primary Hover)", category: "color", value: "var(--accent-primary-hover)", description: "\uBC84\uD2BC \uD638\uBC84 \uBC0F \uAC15\uC870 \uB525 \uCEEC\uB7EC", family: "blue" },
  { id: "--atom-palette-blue-700", name: "Blue 700", category: "color", value: "#1d4ed8", description: "\uC9C4\uD55C \uBE14\uB8E8 \uD074\uB9AD \uC561\uD2F0\uBE0C \uC0C1\uD0DC", family: "blue" },
  { id: "--atom-palette-blue-800", name: "Blue 800", category: "color", value: "#1e40af", description: "\uB124\uC774\uBE44 \uD1A4 \uD14D\uC2A4\uD2B8 \uBC0F \uD5E4\uB354 \uBC30\uACBD", family: "blue" },
  { id: "--atom-palette-blue-900", name: "Blue 900", category: "color", value: "#1e3a8a", description: "\uADF9\uC9C4\uD55C \uB2E4\uD06C \uB124\uC774\uBE44", family: "blue" },
  // --- Slate / Gray Scale (Surface, Border, Text) ---
  { id: "--atom-palette-gray-50", name: "Gray 50 (Surface Subtle)", category: "color", value: "#f8fafc", description: "\uBCF4\uC870 \uC11C\uD53C\uC2A4 \uBC0F \uBC30\uACBD", family: "gray" },
  { id: "--atom-palette-gray-100", name: "Gray 100 (Surface Muted)", category: "color", value: "#f1f5f9", description: "\uBE44\uD65C\uC131 \uCE74\uB4DC \uBC30\uACBD \uBC0F \uC605\uC740 \uAD6C\uBD84\uC120", family: "gray" },
  { id: "--atom-palette-gray-200", name: "Gray 200 (Border Subtle)", category: "color", value: "#e2e8f0", description: "\uAE30\uBCF8 \uC605\uC740 \uACBD\uACC4\uC120", family: "gray" },
  { id: "--atom-palette-gray-300", name: "Gray 300 (Border Strong)", category: "color", value: "#cbd5e1", description: "\uAC15\uC870 \uACBD\uACC4\uC120 \uBC0F \uB514\uBC14\uC774\uB354", family: "gray" },
  { id: "--atom-palette-gray-400", name: "Gray 400 (Placeholder)", category: "color", value: "#94a3b8", description: "\uD50C\uB808\uC774\uC2A4\uD640\uB354 \uBC0F \uBE44\uD65C\uC131 \uB77C\uBCA8", family: "gray" },
  { id: "--atom-palette-gray-500", name: "Gray 500 (Text Muted)", category: "color", value: "#64748b", description: "\uBD80\uC5F0 \uC124\uBA85 \uBC0F \uCEA1\uC158 \uD14D\uC2A4\uD2B8", family: "gray" },
  { id: "--atom-palette-gray-600", name: "Gray 600", category: "color", value: "#475569", description: "\uC11C\uBE0C \uB808\uC774\uBE14 \uD14D\uC2A4\uD2B8", family: "gray" },
  { id: "--atom-palette-gray-700", name: "Gray 700 (Text Secondary)", category: "color", value: "#334155", description: "\uBCF4\uC870 \uBCF8\uBB38 \uD14D\uC2A4\uD2B8", family: "gray" },
  { id: "--atom-palette-gray-800", name: "Gray 800", category: "color", value: "#1e293b", description: "\uAC15\uC870 \uD14D\uC2A4\uD2B8 \uBC0F \uB2E4\uD06C \uBAA8\uB4DC \uCE74\uB4DC", family: "gray" },
  { id: "--atom-palette-gray-900", name: "Gray 900 (Text Primary)", category: "color", value: "#0f172a", description: "\uD5E4\uB4DC\uB77C\uC778 \uBC0F \uC8FC\uC694 \uBCF8\uBB38 \uD14D\uC2A4\uD2B8", family: "gray" },
  { id: "--atom-palette-gray-950", name: "Gray 950 (Ultra Dark)", category: "color", value: "#020617", description: "\uCD5C\uACE0 \uB300\uBE44 \uB2E4\uD06C \uC11C\uD53C\uC2A4 \uBC0F \uB2E4\uD06C \uD14D\uC2A4\uD2B8", family: "gray" },
  // --- Emerald / Green Scale (Success, Online, Positive) ---
  { id: "--atom-palette-emerald-50", name: "Emerald 50", category: "color", value: "#ecfdf5", description: "\uC131\uACF5 \uC18C\uD504\uD2B8 \uD2F4\uD2B8 \uBC30\uACBD", family: "emerald" },
  { id: "--atom-palette-emerald-100", name: "Emerald 100", category: "color", value: "#d1fae5", description: "\uC644\uB8CC \uBC30\uC9C0 \uBC30\uACBD", family: "emerald" },
  { id: "--atom-palette-emerald-200", name: "Emerald 200", category: "color", value: "#a7f3d0", description: "\uC131\uACF5 \uC18C\uD504\uD2B8 \uBCF4\uB354", family: "emerald" },
  { id: "--atom-palette-emerald-300", name: "Emerald 300", category: "color", value: "#6ee7b7", description: "\uAE0D\uC815 \uC9C0\uD45C \uAC15\uC870 \uB77C\uC778", family: "emerald" },
  { id: "--atom-palette-emerald-400", name: "Emerald 400", category: "color", value: "#34d399", description: "\uC131\uACF5 \uD65C\uC131 \uC778\uB514\uCF00\uC774\uD130", family: "emerald" },
  { id: "--atom-palette-emerald-500", name: "Emerald 500 (Success)", category: "color", value: "#10b981", description: "\uC131\uACF5 \uBC0F \uC644\uB8CC \uB300\uD45C \uC561\uC13C\uD2B8", family: "emerald" },
  { id: "--atom-palette-emerald-600", name: "Emerald 600", category: "color", value: "#059669", description: "\uC131\uACF5 \uBC84\uD2BC \uD638\uBC84 \uC0C9\uC0C1", family: "emerald" },
  { id: "--atom-palette-emerald-700", name: "Emerald 700", category: "color", value: "#047857", description: "\uC131\uACF5 \uC0C1\uD0DC \uD14D\uC2A4\uD2B8", family: "emerald" },
  { id: "--atom-palette-emerald-800", name: "Emerald 800", category: "color", value: "#065f46", description: "\uC9C4\uD55C \uC131\uACF5 \uD14D\uC2A4\uD2B8", family: "emerald" },
  { id: "--atom-palette-emerald-900", name: "Emerald 900", category: "color", value: "#064e3b", description: "\uB525 \uC5D0\uBA54\uB784\uB4DC \uB2E4\uD06C", family: "emerald" },
  // --- Rose / Red Scale (Destructive, Error, Negative) ---
  { id: "--atom-palette-rose-50", name: "Rose 50", category: "color", value: "#fff1f2", description: "\uC5D0\uB7EC/\uC0AD\uC81C \uC18C\uD504\uD2B8 \uBC30\uACBD", family: "rose" },
  { id: "--atom-palette-rose-100", name: "Rose 100", category: "color", value: "#ffe4e6", description: "\uC2E4\uD328 \uBC30\uC9C0 \uBC30\uACBD", family: "rose" },
  { id: "--atom-palette-rose-200", name: "Rose 200", category: "color", value: "#fecdd3", description: "\uC5D0\uB7EC \uC18C\uD504\uD2B8 \uD14C\uB450\uB9AC", family: "rose" },
  { id: "--atom-palette-rose-300", name: "Rose 300", category: "color", value: "#fda4af", description: "\uACBD\uACE0 \uAC15\uC870 \uB77C\uC778", family: "rose" },
  { id: "--atom-palette-rose-400", name: "Rose 400", category: "color", value: "#fb7185", description: "\uACBD\uACE0 \uD65C\uC131 \uC778\uB514\uCF00\uC774\uD130", family: "rose" },
  { id: "--atom-palette-rose-500", name: "Rose 500 (Destructive)", category: "color", value: "#ef4444", description: "\uACBD\uACE0, \uC0AD\uC81C, \uC5D0\uB7EC \uB300\uD45C \uC561\uC13C\uD2B8", family: "rose" },
  { id: "--atom-palette-rose-600", name: "Rose 600", category: "color", value: "#e11d48", description: "\uC0AD\uC81C \uBC84\uD2BC \uD638\uBC84 \uC0C9\uC0C1", family: "rose" },
  { id: "--atom-palette-rose-700", name: "Rose 700", category: "color", value: "#be123c", description: "\uC5D0\uB7EC \uC0C1\uD0DC \uD14D\uC2A4\uD2B8", family: "rose" },
  { id: "--atom-palette-rose-800", name: "Rose 800", category: "color", value: "#9f1239", description: "\uC9C4\uD55C \uC704\uD5D8 \uACBD\uACE0 \uD14D\uC2A4\uD2B8", family: "rose" },
  { id: "--atom-palette-rose-900", name: "Rose 900", category: "color", value: "#881337", description: "\uB525 \uB85C\uC988 \uB2E4\uD06C", family: "rose" },
  // --- Amber / Yellow Scale (Warning, Pending, Attention) ---
  { id: "--atom-palette-amber-50", name: "Amber 50", category: "color", value: "#fffbeb", description: "\uC8FC\uC758/\uC548\uB0B4 \uC18C\uD504\uD2B8 \uBC30\uACBD", family: "amber" },
  { id: "--atom-palette-amber-100", name: "Amber 100", category: "color", value: "#fef3c7", description: "\uB300\uAE30 \uC911 \uBC30\uC9C0 \uBC30\uACBD", family: "amber" },
  { id: "--atom-palette-amber-200", name: "Amber 200", category: "color", value: "#fde68a", description: "\uC8FC\uC758 \uD14C\uB450\uB9AC", family: "amber" },
  { id: "--atom-palette-amber-300", name: "Amber 300", category: "color", value: "#fcd34d", description: "\uC8FC\uC758 \uAC15\uC870 \uB77C\uC778", family: "amber" },
  { id: "--atom-palette-amber-400", name: "Amber 400", category: "color", value: "#fbbf24", description: "\uBCC4\uC810/\uD3C9\uC810 \uACE8\uB4DC \uD1A4", family: "amber" },
  { id: "--atom-palette-amber-500", name: "Amber 500 (Warning)", category: "color", value: "#f59e0b", description: "\uC8FC\uC758 \uBC0F \uBCF4\uB958 \uC0C1\uD0DC \uC561\uC13C\uD2B8", family: "amber" },
  { id: "--atom-palette-amber-600", name: "Amber 600", category: "color", value: "#d97706", description: "\uC8FC\uC758 \uBC84\uD2BC \uD638\uBC84 \uC0C9\uC0C1", family: "amber" },
  { id: "--atom-palette-amber-700", name: "Amber 700", category: "color", value: "#b45309", description: "\uC8FC\uC758 \uC548\uB0B4 \uD14D\uC2A4\uD2B8", family: "amber" },
  { id: "--atom-palette-amber-800", name: "Amber 800", category: "color", value: "#92400e", description: "\uC9C4\uD55C \uC8FC\uC758 \uD14D\uC2A4\uD2B8", family: "amber" },
  { id: "--atom-palette-amber-900", name: "Amber 900", category: "color", value: "#78350f", description: "\uB525 \uC570\uBC84 \uB2E4\uD06C", family: "amber" },
  // --- Purple / Violet Scale (AI, Innovation, Premium) ---
  { id: "--atom-palette-purple-50", name: "Purple 50", category: "color", value: "#faf5ff", description: "AI \uD504\uB86C\uD504\uD2B8 \uC18C\uD504\uD2B8 \uBC30\uACBD", family: "purple" },
  { id: "--atom-palette-purple-100", name: "Purple 100", category: "color", value: "#f3e8ff", description: "\uD504\uB9AC\uBBF8\uC5C4 \uBC30\uC9C0 \uBC30\uACBD", family: "purple" },
  { id: "--atom-palette-purple-200", name: "Purple 200", category: "color", value: "#e9d5ff", description: "\uBCF4\uB77C\uC0C9 \uC18C\uD504\uD2B8 \uBCF4\uB354", family: "purple" },
  { id: "--atom-palette-purple-300", name: "Purple 300", category: "color", value: "#d8b4fe", description: "\uBC14\uC774\uC62C\uB81B \uD3EC\uCEE4\uC2A4 \uB9C1", family: "purple" },
  { id: "--atom-palette-purple-400", name: "Purple 400", category: "color", value: "#c084fc", description: "\uBC1D\uC740 AI \uC774\uD399\uD2B8 \uB77C\uC778", family: "purple" },
  { id: "--atom-palette-purple-500", name: "Purple 500 (AI Accent)", category: "color", value: "#8b5cf6", description: "AI \uBC0F \uD504\uB9AC\uBBF8\uC5C4 \uB300\uD45C \uC561\uC13C\uD2B8", family: "purple" },
  { id: "--atom-palette-purple-600", name: "Purple 600", category: "color", value: "#9333ea", description: "\uBC14\uC774\uC62C\uB81B \uBC84\uD2BC \uD638\uBC84", family: "purple" },
  { id: "--atom-palette-purple-700", name: "Purple 700", category: "color", value: "#7e22ce", description: "\uBCF4\uB77C\uC0C9 \uD14D\uC2A4\uD2B8", family: "purple" },
  { id: "--atom-palette-purple-800", name: "Purple 800", category: "color", value: "#6b21a8", description: "\uC9C4\uD55C \uBC14\uC774\uC62C\uB81B \uD14D\uC2A4\uD2B8", family: "purple" },
  { id: "--atom-palette-purple-900", name: "Purple 900", category: "color", value: "#581c87", description: "\uB525 \uBC14\uC774\uC62C\uB81B \uB2E4\uD06C", family: "purple" },
  // --- Neutral Pure ---
  { id: "--atom-palette-white", name: "Pure White", category: "color", value: "#ffffff", description: "\uAE30\uBCF8 \uCE94\uBC84\uC2A4 \uBC0F \uD14D\uC2A4\uD2B8 \uBC18\uC804\uC0C9", family: "neutral" },
  { id: "--atom-palette-black", name: "Pure Black", category: "color", value: "#000000", description: "\uC21C\uC218 \uBE14\uB799 \uBC0F \uC808\uB300 \uC554\uBD80", family: "neutral" },
  // ==========================================
  // 2. SIZE & SPACING PALETTES
  // ==========================================
  { id: "--atom-space-1", name: "Space 1 (4px)", category: "spacing", value: "4px", description: "\uCD08\uBBF8\uC138 \uC5EC\uBC31 \uBC0F \uC544\uC774\uCF58 \uAC2D" },
  { id: "--atom-space-1-5", name: "Space 1.5 (6px)", category: "spacing", value: "6px", description: "\uCF64\uD329\uD2B8 \uBC30\uC9C0 \uBC0F \uBC84\uD2BC \uC778\uB77C\uC778 \uAC2D" },
  { id: "--atom-space-2", name: "Space 2 (8px)", category: "spacing", value: "8px", description: "\uBC84\uD2BC \uB0B4\uBD80 \uD328\uB529 \uBC0F \uBBF8\uC138 \uAC04\uACA9" },
  { id: "--atom-space-2-5", name: "Space 2.5 (10px)", category: "spacing", value: "10px", description: "\uC2AC\uB9BC \uCEF4\uD3EC\uB10C\uD2B8 \uC5EC\uBC31" },
  { id: "--atom-space-3", name: "Space 3 (12px)", category: "spacing", value: "12px", description: "\uC778\uD48B \uBC0F \uCE74\uB4DC \uB0B4\uBD80 \uAE30\uBCF8 \uAC2D" },
  { id: "--atom-space-3-5", name: "Space 3.5 (14px)", category: "spacing", value: "14px", description: "\uBAA8\uB2EC \uD5E4\uB354 \uBC0F \uC544\uC774\uD15C \uAC04\uACA9" },
  { id: "--atom-space-4", name: "Space 4 (16px)", category: "spacing", value: "16px", description: "\uD45C\uC900 \uCEF4\uD3EC\uB10C\uD2B8 \uB0B4\uBD80 \uD328\uB529" },
  { id: "--atom-space-5", name: "Space 5 (20px)", category: "spacing", value: "20px", description: "\uC911\uAC04 \uD06C\uAE30 \uCE74\uB4DC \uD328\uB529" },
  { id: "--atom-space-6", name: "Space 6 (24px)", category: "spacing", value: "24px", description: "\uB300\uD615 \uCE74\uB4DC \uBC0F \uC139\uC158 \uAC04\uACA9" },
  { id: "--atom-space-8", name: "Space 8 (32px)", category: "spacing", value: "32px", description: "\uC139\uC158 \uB514\uBC14\uC774\uB354 \uBC0F \uBE14\uB85D \uAC04\uACA9" },
  { id: "--atom-space-10", name: "Space 10 (40px)", category: "spacing", value: "40px", description: "\uB300\uD615 \uCEE8\uD14C\uC774\uB108 \uD328\uB529" },
  { id: "--atom-space-12", name: "Space 12 (48px)", category: "spacing", value: "48px", description: "\uD398\uC774\uC9C0 \uC0C1\uD558 \uD5E4\uB354 \uC5EC\uBC31" },
  { id: "--atom-space-16", name: "Space 16 (64px)", category: "spacing", value: "64px", description: "\uD788\uC5B4\uB85C \uC139\uC158 \uBC0F \uBDF0\uD3EC\uD2B8 \uC5EC\uBC31" },
  // ==========================================
  // 3. RADIUS PALETTES (Border Curvature)
  // ==========================================
  { id: "--atom-radius-none", name: "Radius None (0px)", category: "radius", value: "0px", description: "\uAC01\uC9C4 \uC9C1\uC0AC\uAC01" },
  { id: "--atom-radius-xs", name: "Radius XS (2px)", category: "radius", value: "2px", description: "\uBBF8\uC138 \uB77C\uC6B4\uB529" },
  { id: "--atom-radius-sm", name: "Radius Small (4px)", category: "radius", value: "4px", description: "\uCF64\uD329\uD2B8 \uD0DC\uADF8 \uBC0F \uBC30\uC9C0 \uACE1\uB960" },
  { id: "--atom-radius-md", name: "Radius Medium (8px)", category: "radius", value: "8px", description: "\uD45C\uC900 \uBC84\uD2BC \uBC0F \uC778\uD48B \uACE1\uB960" },
  { id: "--atom-radius-lg", name: "Radius Large (12px)", category: "radius", value: "12px", description: "\uCE74\uB4DC \uBC0F \uB2E4\uC774\uC5BC\uB85C\uADF8 \uBAA8\uB2EC \uACE1\uB960" },
  { id: "--atom-radius-xl", name: "Radius XL (16px)", category: "radius", value: "16px", description: "\uBCFC\uB4DC \uB77C\uC6B4\uB529 \uD328\uB110" },
  { id: "--atom-radius-2xl", name: "Radius 2XL (24px)", category: "radius", value: "24px", description: "\uBAA8\uBC14\uC77C \uBC14\uD140 \uC2DC\uD2B8 \uACE1\uB960" },
  { id: "--atom-radius-full", name: "Radius Full (9999px)", category: "radius", value: "9999px", description: "\uC644\uC804 \uB465\uADFC \uC54C\uC57D(Pill) \uACE1\uB960" },
  // ==========================================
  // 4. TYPOGRAPHY PALETTES
  // ==========================================
  {
    id: "--atom-font-sans",
    name: "Font Family Sans (\uAE30\uBCF8 \uBCF8\uBB38 \uD3F0\uD2B8)",
    category: "typography",
    family: "font-family",
    value: "'Spoqa Han Sans Neo', -apple-system, BlinkMacSystemFont, system-ui, Roboto, sans-serif",
    cdnUrl: "https://spoqa.github.io/spoqa-han-sans/css/SpoqaHanSansNeo.css",
    description: "\uC804\uC5ED \uAE30\uBCF8 \uC0B0\uC138\uB9AC\uD504 \uD3F0\uD2B8 (Spoqa Han Sans Neo CDN \uAE30\uBCF8 \uC801\uC6A9)"
  },
  {
    id: "--atom-font-mono",
    name: "Font Family Mono (\uCF54\uB4DC/\uBAA8\uB178 \uD3F0\uD2B8)",
    category: "typography",
    family: "font-family",
    value: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
    cdnUrl: "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&display=swap",
    description: "\uCF54\uB4DC \uBE14\uB85D, \uD1A0\uD070 \uC2DD\uBCC4\uC790, \uC218\uCE58 \uB370\uC774\uD130\uC6A9 \uBAA8\uB178\uC2A4\uD398\uC774\uC2A4 \uD3F0\uD2B8"
  },
  { id: "--atom-typography-xs", name: "Font XS (12px / 16px)", category: "typography", value: "12px", description: "\uCEA1\uC158, \uD78C\uD2B8, \uBC30\uC9C0 \uB77C\uBCA8" },
  { id: "--atom-typography-sm", name: "Font SM (14px / 20px)", category: "typography", value: "14px", description: "\uC11C\uBE0C \uB808\uC774\uBE14, \uD3FC \uD5EC\uD37C \uD14D\uC2A4\uD2B8" },
  { id: "--atom-typography-base", name: "Font Base (16px / 24px)", category: "typography", value: "16px", description: "\uAE30\uBCF8 \uBCF8\uBB38 \uD14D\uC2A4\uD2B8 \uADDC\uACA9" },
  { id: "--atom-typography-lg", name: "Font LG (18px / 28px)", category: "typography", value: "18px", description: "\uC18C\uC81C\uBAA9 \uBC0F \uAC15\uC870 \uBB38\uAD6C" },
  { id: "--atom-typography-xl", name: "Font XL (20px / 28px)", category: "typography", value: "20px", description: "\uCE74\uB4DC \uD0C0\uC774\uD2C0 \uBC0F \uC139\uC158 \uD5E4\uB354" },
  { id: "--atom-typography-2xl", name: "Font 2XL (24px / 32px)", category: "typography", value: "24px", description: "\uC911\uD615 \uD398\uC774\uC9C0 \uD0C0\uC774\uD2C0" },
  { id: "--atom-typography-3xl", name: "Font 3XL (30px / 36px)", category: "typography", value: "30px", description: "\uB300\uD615 \uBA54\uC778 \uD0C0\uC774\uD2C0" },
  { id: "--atom-typography-4xl", name: "Font 4XL (36px / 40px)", category: "typography", value: "36px", description: "\uD788\uC5B4\uB85C \uB514\uC2A4\uD50C\uB808\uC774 \uD0C0\uC774\uD2C0" },
  { id: "--atom-font-weight-regular", name: "Weight Regular (400)", category: "typography", value: "400", description: "\uC77C\uBC18 \uBCF8\uBB38 \uAD75\uAE30" },
  { id: "--atom-font-weight-medium", name: "Weight Medium (500)", category: "typography", value: "500", description: "\uC138\uBBF8 \uAC15\uC870 \uBCF8\uBB38 \uAD75\uAE30" },
  { id: "--atom-font-weight-semibold", name: "Weight Semibold (600)", category: "typography", value: "600", description: "\uBC84\uD2BC \uBC0F \uD14C\uC774\uBE14 \uD5E4\uB354 \uAD75\uAE30" },
  { id: "--atom-font-weight-bold", name: "Weight Bold (700)", category: "typography", value: "700", description: "\uD0C0\uC774\uD2C0 \uBC0F \uD575\uC2EC \uAC15\uC870 \uAD75\uAE30" }
];
var INITIAL_STUDIO_COMPONENTS = [
  // 1. Button
  {
    id: "button",
    name: "Button (\uBC84\uD2BC)",
    category: "Form",
    description: "\uC0AC\uC6A9\uC790 \uC778\uD130\uB799\uC158\uC744 \uC720\uB3C4\uD558\uB294 \uD575\uC2EC \uC561\uC158 \uCEF4\uD3EC\uB10C\uD2B8",
    types: DEFAULT_COMPONENT_TYPES["button"],
    properties: [
      { key: "background", label: "\uBC30\uACBD \uC0C9\uC0C1 (Background)", category: "color", defaultPaletteId: "--atom-palette-blue-500" },
      { key: "hoverBackground", label: "\uD638\uBC84 \uBC30\uACBD (Hover BG)", category: "color", defaultPaletteId: "--atom-palette-blue-600" },
      { key: "textColor", label: "\uD14D\uC2A4\uD2B8 \uC0C9\uC0C1 (Text Color)", category: "color", defaultPaletteId: "--atom-palette-white" },
      { key: "borderColor", label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)", category: "color", defaultPaletteId: "--atom-palette-blue-500" },
      { key: "borderRadius", label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-md" },
      { key: "paddingX", label: "\uC88C\uC6B0 \uD328\uB529 (Padding X)", category: "spacing", defaultPaletteId: "--atom-space-4" },
      { key: "paddingY", label: "\uC0C1\uD558 \uD328\uB529 (Padding Y)", category: "spacing", defaultPaletteId: "--atom-space-2" }
    ],
    variables: [
      {
        id: "primary",
        name: "\uD504\uB77C\uC774\uBA38\uB9AC \uC561\uC158 (Primary)",
        description: "\uB514\uC790\uC778 \uD14C\uB9C8\uC758 \uB300\uD45C \uBE0C\uB79C\uB4DC \uC561\uC158 \uC2DC\uC2A4\uD15C \uD1A0\uD070",
        variableRole: "primary",
        tokenBindings: {
          background: "--atom-color-primary",
          hoverBackground: "--atom-color-primary-hover",
          textColor: "--atom-palette-white",
          borderColor: "--atom-color-primary",
          borderRadius: "--atom-radius-md",
          paddingX: "--atom-space-4",
          paddingY: "--atom-space-2"
        }
      },
      {
        id: "secondary",
        name: "\uC138\uCEE8\uB354\uB9AC \uBCF4\uC870 (Secondary)",
        description: "\uCDE8\uC18C, \uB2EB\uAE30 \uB4F1 \uBCF4\uC870 \uB3D9\uC791\uC5D0 \uC0AC\uC6A9\uD558\uB294 \uC911\uB9BD \uD1A4 \uC2DC\uC2A4\uD15C \uD1A0\uD070",
        variableRole: "secondary",
        tokenBindings: {
          background: "--atom-color-secondary",
          hoverBackground: "--atom-color-secondary-hover",
          textColor: "--atom-palette-gray-900",
          borderColor: "--atom-color-secondary",
          borderRadius: "--atom-radius-md",
          paddingX: "--atom-space-4",
          paddingY: "--atom-space-2"
        }
      },
      {
        id: "destructive",
        name: "\uC704\uD5D8/\uC0AD\uC81C \uC2E4\uD589 (Destructive)",
        description: "\uC601\uAD6C \uC0AD\uC81C, \uBCF5\uAD6C \uBD88\uAC00 \uC791\uC5C5\uC5D0 \uACBD\uACE0\uB97C \uC8FC\uB294 \uC704\uD5D8 \uC2DC\uC2A4\uD15C \uD1A0\uD070",
        variableRole: "danger",
        tokenBindings: {
          background: "--atom-color-danger",
          hoverBackground: "--atom-color-danger-hover",
          textColor: "--atom-palette-white",
          borderColor: "--atom-color-danger",
          borderRadius: "--atom-radius-md",
          paddingX: "--atom-space-4",
          paddingY: "--atom-space-2"
        }
      },
      {
        id: "warning",
        name: "\uC8FC\uC758/\uB300\uAE30 \uD658\uAE30 (Warning)",
        description: "\uC8FC\uC758 \uD658\uAE30, \uBCF4\uB958 \uC0C1\uD0DC \uBCC0\uACBD\uC5D0 \uC0AC\uC6A9\uD558\uB294 \uACBD\uACE0 \uC2DC\uC2A4\uD15C \uD1A0\uD070",
        variableRole: "warning",
        tokenBindings: {
          background: "--atom-color-warning",
          hoverBackground: "--atom-color-warning-hover",
          textColor: "--atom-palette-white",
          borderColor: "--atom-color-warning",
          borderRadius: "--atom-radius-md",
          paddingX: "--atom-space-4",
          paddingY: "--atom-space-2"
        }
      },
      {
        id: "success",
        name: "\uC2B9\uC778/\uC131\uACF5 \uC644\uB8CC (Success)",
        description: "\uC644\uB8CC, \uC2B9\uC778, \uAE0D\uC815\uC801 \uC561\uC158\uC5D0 \uC0AC\uC6A9\uD558\uB294 \uC131\uACF5 \uC2DC\uC2A4\uD15C \uD1A0\uD070",
        variableRole: "success",
        tokenBindings: {
          background: "--atom-color-success",
          hoverBackground: "--atom-color-success-hover",
          textColor: "--atom-palette-white",
          borderColor: "--atom-color-success",
          borderRadius: "--atom-radius-md",
          paddingX: "--atom-space-4",
          paddingY: "--atom-space-2"
        }
      },
      {
        id: "info",
        name: "\uC548\uB0B4/\uC815\uBCF4 \uACE0\uC9C0 (Info)",
        description: "\uC2DC\uC2A4\uD15C \uC54C\uB9BC \uBC0F \uAC00\uC774\uB4DC\uC5D0 \uC0AC\uC6A9\uD558\uB294 \uC815\uBCF4 \uC2DC\uC2A4\uD15C \uD1A0\uD070",
        variableRole: "info",
        tokenBindings: {
          background: "--atom-palette-blue-500",
          hoverBackground: "--atom-palette-blue-600",
          textColor: "--atom-palette-white",
          borderColor: "--atom-palette-blue-500",
          borderRadius: "--atom-radius-md",
          paddingX: "--atom-space-4",
          paddingY: "--atom-space-2"
        }
      }
    ]
  },
  // 2. Badge
  {
    id: "badge",
    name: "Badge (\uBC30\uC9C0)",
    category: "Feedback",
    description: "\uC0C1\uD0DC\uAC12, \uCE74\uC6B4\uD2B8, \uCE74\uD14C\uACE0\uB9AC\uB97C \uC9C1\uAD00\uC801\uC73C\uB85C \uB098\uD0C0\uB0B4\uB294 \uCE69 \uCEF4\uD3EC\uB10C\uD2B8",
    types: DEFAULT_COMPONENT_TYPES["badge"],
    properties: [
      { key: "background", label: "\uBC30\uACBD \uC0C9\uC0C1 (Background)", category: "color", defaultPaletteId: "--atom-palette-blue-50" },
      { key: "textColor", label: "\uD14D\uC2A4\uD2B8 \uC0C9\uC0C1 (Text Color)", category: "color", defaultPaletteId: "--atom-palette-blue-600" },
      { key: "borderColor", label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)", category: "color", defaultPaletteId: "--atom-palette-blue-50" },
      { key: "borderRadius", label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-full" },
      { key: "paddingX", label: "\uC88C\uC6B0 \uD328\uB529 (Padding X)", category: "spacing", defaultPaletteId: "--atom-space-2" },
      { key: "paddingY", label: "\uC0C1\uD558 \uD328\uB529 (Padding Y)", category: "spacing", defaultPaletteId: "--atom-space-1" }
    ],
    variables: [
      {
        id: "active",
        name: "\uD65C\uC131 \uC0C1\uD0DC \uBC30\uC9C0 (Active / Primary)",
        description: "\uC2E0\uADDC \uAE30\uB2A5, \uC9C4\uD589 \uC911\uC778 \uC0C1\uD0DC\uB97C \uB098\uD0C0\uB0B4\uB294 \uC18C\uD504\uD2B8 \uBE14\uB8E8 \uD1A4",
        tokenBindings: {
          background: "--atom-color-primary-subtle",
          textColor: "--atom-color-primary",
          borderColor: "--atom-color-primary-subtle",
          borderRadius: "--atom-radius-full",
          paddingX: "--atom-space-2",
          paddingY: "--atom-space-1"
        }
      },
      {
        id: "success",
        name: "\uC131\uACF5 \uBC30\uC9C0 (Success)",
        description: "\uACB0\uC81C \uC644\uB8CC, \uC2B9\uC778 \uC0C1\uD0DC\uB97C \uB098\uD0C0\uB0B4\uB294 \uC5D0\uBA54\uB784\uB4DC \uD1A4",
        tokenBindings: {
          background: "--atom-color-success-subtle",
          textColor: "--atom-color-success",
          borderColor: "--atom-color-success",
          borderRadius: "--atom-radius-full",
          paddingX: "--atom-space-2",
          paddingY: "--atom-space-1"
        }
      },
      {
        id: "warning",
        name: "\uC8FC\uC758 \uBC30\uC9C0 (Warning)",
        description: "\uB9CC\uB8CC \uC784\uBC15, \uB300\uAE30 \uC0C1\uD0DC\uB97C \uB098\uD0C0\uB0B4\uB294 \uC570\uBC84 \uD1A4",
        tokenBindings: {
          background: "--atom-color-warning-subtle",
          textColor: "--atom-color-warning",
          borderColor: "--atom-color-warning",
          borderRadius: "--atom-radius-full",
          paddingX: "--atom-space-2",
          paddingY: "--atom-space-1"
        }
      },
      {
        id: "destructive",
        name: "\uC704\uD5D8/\uC5D0\uB7EC \uBC30\uC9C0 (Destructive / Danger)",
        description: "\uC624\uB958, \uC2E4\uD328, \uC704\uD5D8 \uC0C1\uD0DC\uB97C \uB098\uD0C0\uB0B4\uB294 \uB85C\uC988/\uB808\uB4DC \uD1A4 \uBC30\uC9C0",
        tokenBindings: {
          background: "--atom-color-danger-subtle",
          textColor: "--atom-color-danger",
          borderColor: "--atom-color-danger",
          borderRadius: "--atom-radius-full",
          paddingX: "--atom-space-2",
          paddingY: "--atom-space-1"
        }
      },
      {
        id: "sharp-neutral",
        name: "\uC0E4\uD504 \uB274\uD2B8\uB7F4 (Sharp Neutral)",
        description: "\uBC84\uC804 \uC815\uBCF4, \uCF54\uB4DC \uD0DC\uADF8 \uB4F1\uC5D0 \uC4F0\uC774\uB294 \uAC01\uC9C4 \uB77C\uC6B4\uB529 \uBC30\uC9C0",
        tokenBindings: {
          background: "--atom-palette-gray-100",
          textColor: "--atom-palette-gray-700",
          borderColor: "--atom-palette-gray-200",
          borderRadius: "--atom-radius-sm",
          paddingX: "--atom-space-2",
          paddingY: "--atom-space-1"
        }
      }
    ]
  },
  // 3. Card
  {
    id: "card",
    name: "Card (\uCE74\uB4DC)",
    category: "Layout",
    description: "\uCF58\uD150\uCE20\uB97C \uB17C\uB9AC\uC801 \uBE14\uB85D\uC73C\uB85C \uBB36\uC5B4\uC8FC\uB294 \uAE30\uBCF8 \uCEE8\uD14C\uC774\uB108 \uD45C\uBA74",
    types: DEFAULT_COMPONENT_TYPES["card"],
    properties: [
      { key: "background", label: "\uBC30\uACBD \uC0C9\uC0C1 (Background)", category: "color", defaultPaletteId: "--atom-palette-white" },
      { key: "borderColor", label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)", category: "color", defaultPaletteId: "--atom-palette-gray-200" },
      { key: "borderRadius", label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-lg" },
      { key: "padding", label: "\uB0B4\uBD80 \uC5EC\uBC31 (Padding)", category: "spacing", defaultPaletteId: "--atom-space-4" }
    ],
    variables: [
      {
        id: "elevated",
        name: "\uAE30\uBCF8 \uBCF4\uB354 \uCE74\uB4DC (Default Bordered)",
        description: "\uC740\uC740\uD55C \uD14C\uB450\uB9AC\uC640 \uC5EC\uBC31\uC744 \uAC00\uC9C4 \uD45C\uC900 \uCF58\uD150\uCE20 \uCE74\uB4DC",
        tokenBindings: {
          background: "--atom-palette-white",
          borderColor: "--atom-palette-gray-200",
          borderRadius: "--atom-radius-lg",
          padding: "--atom-space-4"
        }
      },
      {
        id: "surface-muted",
        name: "\uC18C\uD504\uD2B8 \uC11C\uD53C\uC2A4 \uCE74\uB4DC (Muted Surface)",
        description: "\uBCF4\uB354 \uC5C6\uC774 \uC11C\uD53C\uC2A4 \uBC30\uACBD\uC0C9\uB9CC\uC73C\uB85C \uC601\uC5ED\uC744 \uAD6C\uBD84\uD558\uB294 \uCE74\uB4DC",
        tokenBindings: {
          background: "--atom-palette-gray-50",
          borderColor: "--atom-palette-gray-100",
          borderRadius: "--atom-radius-xl",
          padding: "--atom-space-6"
        }
      },
      {
        id: "accent-brand",
        name: "\uBE0C\uB79C\uB4DC \uD558\uC774\uB77C\uC774\uD2B8 \uCE74\uB4DC (Brand Highlight)",
        description: "\uCD94\uCC9C \uC694\uAE08\uC81C, \uAC15\uC870 \uC139\uC158\uC5D0 \uC4F0\uC774\uB294 \uBE14\uB8E8 \uD2F4\uD2B8 \uCE74\uB4DC",
        tokenBindings: {
          background: "--atom-palette-blue-50",
          borderColor: "--atom-palette-blue-500",
          borderRadius: "--atom-radius-lg",
          padding: "--atom-space-6"
        }
      }
    ]
  },
  // 4. Input
  {
    id: "input",
    name: "Input (\uC785\uB825 \uD544\uB4DC)",
    category: "Form",
    description: "\uD14D\uC2A4\uD2B8 \uC785\uB825\uC744 \uC218\uC9D1\uD558\uB294 \uD45C\uC900 \uD3FC \uCEE8\uD2B8\uB864",
    types: DEFAULT_COMPONENT_TYPES["input"],
    properties: [
      { key: "background", label: "\uBC30\uACBD \uC0C9\uC0C1 (Background)", category: "color", defaultPaletteId: "--atom-palette-white" },
      { key: "borderColor", label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)", category: "color", defaultPaletteId: "--atom-palette-gray-300" },
      { key: "focusBorderColor", label: "\uD3EC\uCEE4\uC2A4 \uD14C\uB450\uB9AC (Focus Border)", category: "color", defaultPaletteId: "--atom-palette-blue-500" },
      { key: "textColor", label: "\uD14D\uC2A4\uD2B8 \uC0C9\uC0C1 (Text Color)", category: "color", defaultPaletteId: "--atom-palette-gray-900" },
      { key: "borderRadius", label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-md" },
      { key: "paddingX", label: "\uC88C\uC6B0 \uD328\uB529 (Padding X)", category: "spacing", defaultPaletteId: "--atom-space-3" },
      { key: "paddingY", label: "\uC0C1\uD558 \uD328\uB529 (Padding Y)", category: "spacing", defaultPaletteId: "--atom-space-2" }
    ],
    variables: [
      {
        id: "standard",
        name: "\uD45C\uC900 \uD3FC \uC778\uD48B (Standard Form)",
        description: "\uC77C\uBC18\uC801\uC778 \uC591\uC2DD \uC785\uB825\uC5D0 \uCD5C\uC801\uD654\uB41C \uD14C\uB450\uB9AC \uC778\uD48B",
        tokenBindings: {
          background: "--atom-palette-white",
          borderColor: "--atom-palette-gray-300",
          focusBorderColor: "--atom-palette-blue-500",
          textColor: "--atom-palette-gray-900",
          borderRadius: "--atom-radius-md",
          paddingX: "--atom-space-3",
          paddingY: "--atom-space-2"
        }
      },
      {
        id: "pill-search",
        name: "\uAC80\uC0C9\uC6A9 \uC54C\uC57D \uC778\uD48B (Pill Search)",
        description: "\uAC80\uC0C9 \uBC14\uB098 \uB0B4\uBE44\uAC8C\uC774\uC158 \uD544\uD130\uC5D0 \uC801\uD569\uD55C \uB465\uADFC \uC778\uD48B",
        tokenBindings: {
          background: "--atom-palette-gray-100",
          borderColor: "--atom-palette-gray-200",
          focusBorderColor: "--atom-palette-blue-500",
          textColor: "--atom-palette-gray-900",
          borderRadius: "--atom-radius-full",
          paddingX: "--atom-space-4",
          paddingY: "--atom-space-2"
        }
      }
    ]
  },
  // 5. Textarea
  {
    id: "textarea",
    name: "Textarea (\uB2E4\uC911\uD589 \uC785\uB825)",
    category: "Form",
    description: "\uC5EC\uB7EC \uC904\uC758 \uD14D\uC2A4\uD2B8 \uBCF8\uBB38\uC774\uB098 \uD53C\uB4DC\uBC31\uC744 \uC785\uB825\uBC1B\uB294 \uC601\uC5ED",
    properties: [
      { key: "background", label: "\uBC30\uACBD \uC0C9\uC0C1 (Background)", category: "color", defaultPaletteId: "--atom-palette-white" },
      { key: "borderColor", label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)", category: "color", defaultPaletteId: "--atom-palette-gray-300" },
      { key: "borderRadius", label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-md" },
      { key: "padding", label: "\uB0B4\uBD80 \uC5EC\uBC31 (Padding)", category: "spacing", defaultPaletteId: "--atom-space-3" }
    ],
    variables: [
      {
        id: "standard",
        name: "\uD45C\uC900 \uD14D\uC2A4\uD2B8\uC5D0\uC5B4\uB9AC\uC5B4 (Standard)",
        description: "\uAE30\uBCF8 8px \uB77C\uC6B4\uB529 \uB2E4\uC911\uD589 \uD3FC \uD544\uB4DC",
        tokenBindings: {
          background: "--atom-palette-white",
          borderColor: "--atom-palette-gray-300",
          borderRadius: "--atom-radius-md",
          padding: "--atom-space-3"
        }
      }
    ]
  },
  // 6. Switch
  {
    id: "switch",
    name: "Switch (\uD1A0\uAE00 \uC2A4\uC704\uCE58)",
    category: "Form",
    description: "\uC628/\uC624\uD504 \uBC14\uC774\uB108\uB9AC \uC124\uC815\uC744 \uC989\uC2DC \uBCC0\uACBD\uD558\uB294 \uC2A4\uC704\uCE58",
    properties: [
      { key: "activeBackground", label: "\uD65C\uC131 \uBC30\uACBD (Active BG)", category: "color", defaultPaletteId: "--atom-palette-blue-500" },
      { key: "inactiveBackground", label: "\uBE44\uD65C\uC131 \uBC30\uACBD (Inactive BG)", category: "color", defaultPaletteId: "--atom-palette-gray-200" },
      { key: "thumbColor", label: "\uC6D0\uD615 \uC190\uC7A1\uC774 \uC0C9\uC0C1 (Thumb Color)", category: "color", defaultPaletteId: "--atom-palette-white" },
      { key: "borderRadius", label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-full" }
    ],
    variables: [
      {
        id: "brand",
        name: "\uBE0C\uB79C\uB4DC \uC2A4\uC704\uCE58 (Brand Primary)",
        description: "\uC2DC\uADF8\uB2C8\uCC98 \uBE14\uB8E8 \uD1A0\uAE00",
        tokenBindings: {
          activeBackground: "--atom-palette-blue-500",
          inactiveBackground: "--atom-palette-gray-200",
          thumbColor: "--atom-palette-white",
          borderRadius: "--atom-radius-full"
        }
      },
      {
        id: "emerald",
        name: "\uC5D0\uCF54 \uC5D0\uBA54\uB784\uB4DC \uC2A4\uC704\uCE58 (Emerald Active)",
        description: "\uC790\uC5F0\uC2A4\uB7EC\uC6B4 \uC131\uACF5 \uAC10\uC131\uC758 \uB179\uC0C9 \uD1A0\uAE00",
        tokenBindings: {
          activeBackground: "--atom-palette-emerald-500",
          inactiveBackground: "--atom-palette-gray-200",
          thumbColor: "--atom-palette-white",
          borderRadius: "--atom-radius-full"
        }
      }
    ]
  },
  // 7. Tabs
  {
    id: "tabs",
    name: "Tabs (\uD0ED \uB124\uBE44\uAC8C\uC774\uC158)",
    category: "Navigation",
    description: "\uB3D9\uC77C \uD654\uBA74 \uB0B4\uC5D0\uC11C \uC5F0\uAD00\uB41C \uBDF0\uB97C \uC804\uD658\uD558\uB294 \uD0ED \uBC14",
    properties: [
      { key: "activeIndicator", label: "\uD65C\uC131 \uC778\uB514\uCF00\uC774\uD130 (Active Line/BG)", category: "color", defaultPaletteId: "--atom-palette-blue-500" },
      { key: "activeText", label: "\uD65C\uC131 \uD14D\uC2A4\uD2B8 (Active Text)", category: "color", defaultPaletteId: "--atom-palette-blue-500" },
      { key: "inactiveText", label: "\uBE44\uD65C\uC131 \uD14D\uC2A4\uD2B8 (Inactive Text)", category: "color", defaultPaletteId: "--atom-palette-gray-700" },
      { key: "borderRadius", label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-md" }
    ],
    variables: [
      {
        id: "underlined",
        name: "\uC5B8\uB354\uB77C\uC778 \uD0ED (Underlined)",
        description: "\uD558\uB2E8 \uACBD\uACC4\uC120 \uC778\uB514\uCF00\uC774\uD130\uAC00 \uB530\uB77C\uB2E4\uB2C8\uB294 \uD074\uB798\uC2DD \uD0ED",
        tokenBindings: {
          activeIndicator: "--atom-palette-blue-500",
          activeText: "--atom-palette-blue-500",
          inactiveText: "--atom-palette-gray-700",
          borderRadius: "--atom-radius-none"
        }
      },
      {
        id: "pills",
        name: "\uC54C\uC57D \uC138\uADF8\uBA3C\uD2B8 \uD0ED (Pill Segments)",
        description: "\uBC15\uC2A4 \uBC30\uACBD\uC774 \uD65C\uC131\uD654\uB418\uB294 \uBAA8\uB358 \uC138\uADF8\uBA3C\uD2B8 \uCEE8\uD2B8\uB864",
        tokenBindings: {
          activeIndicator: "--atom-palette-blue-500",
          activeText: "--atom-palette-white",
          inactiveText: "--atom-palette-gray-700",
          borderRadius: "--atom-radius-full"
        }
      }
    ]
  },
  // 8. Table
  {
    id: "table",
    name: "Table (\uB370\uC774\uD130 \uD14C\uC774\uBE14)",
    category: "Data",
    description: "\uD589\uACFC \uC5F4 \uAD6C\uC870\uB85C \uBC29\uB300\uD55C \uB370\uC774\uD130\uB97C \uCCB4\uACC4\uD654\uD558\uC5EC \uBCF4\uC5EC\uC8FC\uB294 \uD14C\uC774\uBE14",
    properties: [
      { key: "headerBackground", label: "\uD5E4\uB354 \uBC30\uACBD (Header BG)", category: "color", defaultPaletteId: "--atom-palette-gray-50" },
      { key: "borderColor", label: "\uAD6C\uBD84\uC120 (Border Color)", category: "color", defaultPaletteId: "--atom-palette-gray-200" },
      { key: "borderRadius", label: "\uC678\uACFD \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-lg" },
      { key: "cellPadding", label: "\uC140 \uB0B4\uBD80 \uC5EC\uBC31 (Cell Padding)", category: "spacing", defaultPaletteId: "--atom-space-3" }
    ],
    variables: [
      {
        id: "standard",
        name: "\uAE30\uBCF8 \uBCF4\uB354 \uD14C\uC774\uBE14 (Bordered)",
        description: "\uC740\uC740\uD55C \uD14C\uB450\uB9AC\uC640 \uAE54\uB054\uD55C \uD5E4\uB354\uB97C \uAC16\uCD98 \uAE30\uBCF8 \uD14C\uC774\uBE14",
        tokenBindings: {
          headerBackground: "--atom-palette-gray-50",
          borderColor: "--atom-palette-gray-200",
          borderRadius: "--atom-radius-lg",
          cellPadding: "--atom-space-3"
        }
      }
    ]
  },
  // 9. Modal
  {
    id: "modal",
    name: "Modal (\uBAA8\uB2EC \uB2E4\uC774\uC5BC\uB85C\uADF8)",
    category: "Feedback",
    description: "\uC911\uC694 \uD655\uC778 \uBC0F \uC791\uC5C5 \uD3EC\uCEE4\uC2A4\uB97C \uC704\uD55C \uB808\uC774\uC5B4 \uC624\uBC84\uB808\uC774",
    properties: [
      { key: "background", label: "\uBC30\uACBD \uC0C9\uC0C1 (Background)", category: "color", defaultPaletteId: "--atom-palette-white" },
      { key: "borderColor", label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)", category: "color", defaultPaletteId: "--atom-palette-gray-200" },
      { key: "borderRadius", label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-xl" },
      { key: "padding", label: "\uB0B4\uBD80 \uC5EC\uBC31 (Padding)", category: "spacing", defaultPaletteId: "--atom-space-6" }
    ],
    variables: [
      {
        id: "standard",
        name: "\uD45C\uC900 \uB300\uD654 \uC0C1\uC790 (Standard Dialog)",
        description: "16px \uBCFC\uB4DC \uB77C\uC6B4\uB529\uACFC 24px \uD328\uB529\uC774 \uC801\uC6A9\uB41C \uC815\uD615\uD654\uB41C \uBAA8\uB2EC",
        tokenBindings: {
          background: "--atom-palette-white",
          borderColor: "--atom-palette-gray-200",
          borderRadius: "--atom-radius-xl",
          padding: "--atom-space-6"
        }
      }
    ]
  },
  // 10. Avatar
  {
    id: "avatar",
    name: "Avatar (\uD504\uB85C\uD544 \uC544\uBC14\uD0C0)",
    category: "Data",
    description: "\uC0AC\uC6A9\uC790 \uD504\uB85C\uD544 \uC774\uBBF8\uC9C0\uB098 \uC774\uB2C8\uC15C\uC744 \uB098\uD0C0\uB0B4\uB294 \uC6D0\uD615 \uCEF4\uD3EC\uB10C\uD2B8",
    properties: [
      { key: "background", label: "\uBC30\uACBD \uC0C9\uC0C1 (Background)", category: "color", defaultPaletteId: "--atom-palette-blue-50" },
      { key: "textColor", label: "\uC774\uB2C8\uC15C \uD14D\uC2A4\uD2B8 (Text Color)", category: "color", defaultPaletteId: "--atom-palette-blue-600" },
      { key: "borderRadius", label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-full" }
    ],
    variables: [
      {
        id: "circle",
        name: "\uC6D0\uD615 \uC544\uBC14\uD0C0 (Circle)",
        description: "\uC644\uC804 \uC6D0\uD615 \uD504\uB85C\uD544",
        tokenBindings: {
          background: "--atom-palette-blue-50",
          textColor: "--atom-palette-blue-600",
          borderRadius: "--atom-radius-full"
        }
      },
      {
        id: "rounded-square",
        name: "\uC2A4\uD018\uC5B4\uB4DC \uC544\uBC14\uD0C0 (Squircle)",
        description: "\uBD80\uB4DC\uB7EC\uC6B4 \uC0AC\uAC01 \uACE1\uB960\uC758 \uBAA8\uB358 \uC544\uBC14\uD0C0",
        tokenBindings: {
          background: "--atom-palette-purple-50",
          textColor: "--atom-palette-purple-500",
          borderRadius: "--atom-radius-lg"
        }
      }
    ]
  },
  // 11. Navbar (Global Navigation)
  {
    id: "navbar",
    name: "Navbar (\uAE00\uB85C\uBC8C \uB124\uBE44\uAC8C\uC774\uC158)",
    category: "Navigation",
    description: "\uC0C1\uB2E8 \uBE0C\uB79C\uB4DC \uB85C\uACE0, \uB124\uBE44\uAC8C\uC774\uC158 \uBA54\uB274 \uBC0F \uC720\uC800 \uCEE8\uD2B8\uB864\uC744 \uC81C\uACF5\uD558\uB294 \uAE00\uB85C\uBC8C \uD5E4\uB354",
    properties: [
      { key: "background", label: "\uBC30\uACBD \uC0C9\uC0C1 (Background)", category: "color", defaultPaletteId: "--atom-palette-white" },
      { key: "borderColor", label: "\uD558\uB2E8 \uD14C\uB450\uB9AC (Border Color)", category: "color", defaultPaletteId: "--atom-palette-gray-200" },
      { key: "activeText", label: "\uD65C\uC131 \uB9C1\uD06C \uC0C9\uC0C1 (Active Link Text)", category: "color", defaultPaletteId: "--atom-color-primary" },
      { key: "textColor", label: "\uAE30\uBCF8 \uD14D\uC2A4\uD2B8 \uC0C9\uC0C1 (Text Color)", category: "color", defaultPaletteId: "--atom-palette-gray-700" },
      { key: "borderRadius", label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-none" }
    ],
    variables: [
      {
        id: "default",
        name: "\uD45C\uC900 \uC2A4\uD2F0\uD0A4 \uD5E4\uB354 (Standard Sticky)",
        description: "\uD558\uB2E8 \uC605\uC740 \uBCF4\uB354\uC640 \uBE0C\uB79C\uB4DC \uB85C\uACE0\uB97C \uD3EC\uD568\uD558\uB294 \uD074\uB798\uC2DD \uC0C1\uB2E8 \uB124\uBE44\uAC8C\uC774\uC158",
        tokenBindings: {
          background: "--atom-palette-white",
          borderColor: "--atom-palette-gray-200",
          activeText: "--atom-color-primary",
          textColor: "--atom-palette-gray-700",
          borderRadius: "--atom-radius-none"
        }
      },
      {
        id: "floating",
        name: "\uD50C\uB85C\uD305 \uB77C\uC6B4\uB4DC \uBC14 (Floating Pill)",
        description: "\uB79C\uB529 \uD398\uC774\uC9C0\uB098 \uBAA8\uBC14\uC77C \uC6F9\uC5D0 \uC801\uD569\uD55C \uC644\uC804 \uB465\uADFC \uD50C\uB85C\uD305 \uD5E4\uB354",
        tokenBindings: {
          background: "--atom-palette-white",
          borderColor: "--atom-palette-gray-300",
          activeText: "--atom-color-primary",
          textColor: "--atom-palette-gray-700",
          borderRadius: "--atom-radius-full"
        }
      }
    ]
  },
  // 12. Sidebar & SideMenu (Side Navigation System)
  {
    id: "sidebar",
    name: "Sidebar & SideMenu (\uC0AC\uC774\uB4DC\uBC14 / \uC0AC\uC774\uB4DC\uBA54\uB274)",
    category: "Navigation",
    description: "\uC88C\uCE21 \uACC4\uCE35 \uBA54\uB274, 2-Depth \uC544\uCF54\uB514\uC5B8 \uC11C\uBE0C\uBA54\uB274(SidebarSubMenu), \uD504\uB85C\uC81D\uD2B8 \uC2A4\uC704\uCC98 \uBC0F \uC811\uAE30/\uD3BC\uCE58\uAE30\uB97C \uC81C\uACF5\uD558\uB294 \uC0AC\uC774\uB4DC \uB124\uBE44\uAC8C\uC774\uC158 \uC2DC\uC2A4\uD15C",
    properties: [
      { key: "background", label: "\uC0AC\uC774\uB4DC\uBC14 \uBC30\uACBD (Background)", category: "color", defaultPaletteId: "--atom-palette-gray-50" },
      { key: "borderColor", label: "\uACBD\uACC4 \uD14C\uB450\uB9AC (Border Color)", category: "color", defaultPaletteId: "--atom-palette-gray-200" },
      { key: "activeBackground", label: "\uD65C\uC131 \uBA54\uB274 \uBC30\uACBD (Active BG)", category: "color", defaultPaletteId: "--atom-color-primary" },
      { key: "activeText", label: "\uD65C\uC131 \uBA54\uB274 \uD14D\uC2A4\uD2B8 (Active Text)", category: "color", defaultPaletteId: "--atom-palette-white" },
      { key: "textColor", label: "\uAE30\uBCF8 \uBA54\uB274 \uD14D\uC2A4\uD2B8 (Text Color)", category: "color", defaultPaletteId: "--atom-palette-gray-700" },
      { key: "borderRadius", label: "\uC544\uC774\uD15C \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-sm" }
    ],
    variables: [
      {
        id: "default",
        name: "\uD45C\uC900 \uC5D4\uD130\uD504\uB77C\uC774\uC988 (Standard Enterprise)",
        description: "\uC88C\uCE21 \uACE0\uC815\uD615 \uACC4\uCE35 \uB124\uBE44\uAC8C\uC774\uC158 \uBC0F \uC138\uB828\uB41C \uC194\uB9AC\uB4DC \uD65C\uC131 \uD558\uC774\uB77C\uC774\uD2B8",
        tokenBindings: {
          background: "--atom-palette-gray-50",
          borderColor: "--atom-palette-gray-200",
          activeBackground: "--atom-color-primary",
          activeText: "--atom-palette-white",
          textColor: "--atom-palette-gray-700",
          borderRadius: "--atom-radius-sm"
        }
      },
      {
        id: "pills",
        name: "\uC54C\uC57D\uD615 \uB77C\uC6B4\uB4DC \uBA54\uB274 (Pills Highlight)",
        description: "\uB465\uADFC \uC54C\uC57D\uD615 \uBA54\uB274 \uC544\uC774\uD15C \uACE1\uB960\uACFC \uD604\uB300\uC801\uC778 \uC5EC\uBC31 \uC2A4\uD0C0\uC77C",
        tokenBindings: {
          background: "--atom-palette-white",
          borderColor: "--atom-palette-gray-200",
          activeBackground: "--atom-color-primary",
          activeText: "--atom-palette-white",
          textColor: "--atom-palette-gray-700",
          borderRadius: "--atom-radius-full"
        }
      },
      {
        id: "bordered",
        name: "\uC88C\uCE21 \uC561\uC13C\uD2B8 \uBCF4\uB354 (Accent Border)",
        description: "\uC88C\uCE21 \uC138\uB85C \uAC15\uC870 \uBCF4\uB354\uC640 \uC605\uC740 \uBC30\uACBD\uC758 \uD3EC\uBA40\uD55C \uC0AC\uC774\uB4DC\uBC14 \uC2A4\uD0C0\uC77C",
        tokenBindings: {
          background: "--atom-palette-gray-50",
          borderColor: "--atom-palette-gray-200",
          activeBackground: "--atom-palette-blue-50",
          activeText: "--atom-color-primary",
          textColor: "--atom-palette-gray-700",
          borderRadius: "--atom-radius-sm"
        }
      },
      {
        id: "floating",
        name: "\uD50C\uB85C\uD305 \uCE74\uB4DC \uC0AC\uC774\uB4DC\uBC14 (Floating Card)",
        description: "\uBC30\uACBD\uACFC \uBD84\uB9AC\uB41C \uB3C5\uB9BD \uCE74\uB4DC \uD615\uD0DC\uC758 \uBAA8\uB358 \uC0AC\uC774\uB4DC\uBC14",
        tokenBindings: {
          background: "--atom-palette-white",
          borderColor: "--atom-palette-gray-300",
          activeBackground: "--atom-color-primary",
          activeText: "--atom-palette-white",
          textColor: "--atom-palette-gray-700",
          borderRadius: "--atom-radius-lg"
        }
      }
    ]
  },
  // 13. Nav (Universal Navigation: Nav, NavItem, NavLink)
  {
    id: "nav",
    name: "Nav & NavItem (\uC720\uB2C8\uBC84\uC124 \uD0D0\uC0C9)",
    category: "Navigation",
    description: "\uD654\uBA74 \uB0B4 \uD0ED, \uC54C\uC57D\uD615 \uD544\uD130, \uC138\uADF8\uBA3C\uD2B8 \uBD84\uD560 \uBC14 \uB4F1 \uB2E4\uBAA9\uC801 \uBA54\uB274\uB97C \uAD6C\uC131\uD558\uB294 \uD0D0\uC0C9 \uC6D0\uC790 (Nav, NavItem, NavLink)",
    properties: [
      { key: "activeBackground", label: "\uD65C\uC131 \uC544\uC774\uD15C \uBC30\uACBD (Active BG)", category: "color", defaultPaletteId: "--atom-color-primary" },
      { key: "activeText", label: "\uD65C\uC131 \uC544\uC774\uD15C \uD14D\uC2A4\uD2B8 (Active Text)", category: "color", defaultPaletteId: "--atom-palette-white" },
      { key: "textColor", label: "\uAE30\uBCF8 \uD14D\uC2A4\uD2B8 \uC0C9\uC0C1 (Text Color)", category: "color", defaultPaletteId: "--atom-palette-gray-600" },
      { key: "borderRadius", label: "\uC544\uC774\uD15C \uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-sm" },
      { key: "paddingX", label: "\uAC00\uB85C \uD328\uB529 (Padding X)", category: "spacing", defaultPaletteId: "--atom-space-3" },
      { key: "paddingY", label: "\uC138\uB85C \uD328\uB529 (Padding Y)", category: "spacing", defaultPaletteId: "--atom-space-1" }
    ],
    variables: [
      {
        id: "pills",
        name: "\uC54C\uC57D\uD615 \uD544\uD130 (Pills)",
        description: "\uCE74\uD14C\uACE0\uB9AC \uC120\uD0DD \uBC0F \uD544\uD130\uB9C1\uC5D0 \uC801\uD569\uD55C \uC54C\uC57D\uD615 \uB124\uBE44\uAC8C\uC774\uC158",
        tokenBindings: {
          activeBackground: "--atom-color-primary",
          activeText: "--atom-palette-white",
          textColor: "--atom-palette-gray-600",
          borderRadius: "--atom-radius-full",
          paddingX: "--atom-space-3",
          paddingY: "--atom-space-1"
        }
      },
      {
        id: "segmented",
        name: "\uC138\uADF8\uBA3C\uD2B8 \uCEE8\uD2B8\uB864 (Segmented)",
        description: "\uBC15\uC2A4\uD615 \uBD84\uD560 \uD1A0\uAE00 \uCEE8\uD2B8\uB864 \uC2A4\uD0C0\uC77C \uB124\uBE44\uAC8C\uC774\uC158",
        tokenBindings: {
          activeBackground: "--atom-color-primary",
          activeText: "--atom-palette-white",
          textColor: "--atom-palette-gray-600",
          borderRadius: "--atom-radius-sm",
          paddingX: "--atom-space-3",
          paddingY: "--atom-space-1"
        }
      },
      {
        id: "default",
        name: "\uAE30\uBCF8 \uD14D\uC2A4\uD2B8 \uB9C1\uD06C (Default)",
        description: "\uC0C1\uB2E8 \uBC14\uB098 \uC11C\uBE0C\uBA54\uB274\uC758 \uAE30\uBCF8 \uD14D\uC2A4\uD2B8 \uB9C1\uD06C \uB124\uBE44\uAC8C\uC774\uC158",
        tokenBindings: {
          activeBackground: "--atom-palette-gray-200",
          activeText: "--atom-palette-gray-900",
          textColor: "--atom-palette-gray-600",
          borderRadius: "--atom-radius-sm",
          paddingX: "--atom-space-3",
          paddingY: "--atom-space-1"
        }
      },
      {
        id: "tabs",
        name: "\uC5B8\uB354\uB77C\uC778 \uD0ED (Tabs)",
        description: "\uD558\uB2E8 \uACBD\uACC4 \uBCF4\uB354\uC640 \uD65C\uC131 \uBC11\uC904 \uD558\uC774\uB77C\uC774\uD2B8",
        tokenBindings: {
          activeBackground: "--atom-palette-white",
          activeText: "--atom-color-primary",
          textColor: "--atom-palette-gray-600",
          borderRadius: "--atom-radius-none",
          paddingX: "--atom-space-4",
          paddingY: "--atom-space-2"
        }
      }
    ]
  },
  // 14. Checkbox (Form Control)
  {
    id: "checkbox",
    name: "Checkbox (\uCCB4\uD06C\uBC15\uC2A4)",
    category: "Form",
    description: "\uB2E8\uC77C \uB610\uB294 \uB2E4\uC911 \uD56D\uBAA9 \uC120\uD0DD\uC744 \uC704\uD55C \uC811\uADFC\uC131 \uC900\uC218 \uCCB4\uD06C\uBC15\uC2A4",
    properties: [
      { key: "checkedBackground", label: "\uC120\uD0DD \uC2DC \uBC30\uACBD (Checked BG)", category: "color", defaultPaletteId: "--atom-color-primary" },
      { key: "borderColor", label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)", category: "color", defaultPaletteId: "--atom-palette-gray-300" },
      { key: "borderRadius", label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-sm" },
      { key: "textColor", label: "\uB77C\uBCA8 \uD14D\uC2A4\uD2B8 (Label Text)", category: "color", defaultPaletteId: "--atom-palette-gray-800" }
    ],
    variables: [
      {
        id: "default",
        name: "\uD45C\uC900 \uC0AC\uAC01 \uCCB4\uD06C\uBC15\uC2A4 (Default)",
        description: "\uC791\uC740 \uACE1\uB960\uC758 \uD45C\uC900 \uCCB4\uD06C\uBC15\uC2A4",
        tokenBindings: {
          checkedBackground: "--atom-color-primary",
          borderColor: "--atom-palette-gray-300",
          borderRadius: "--atom-radius-sm",
          textColor: "--atom-palette-gray-800"
        }
      },
      {
        id: "rounded",
        name: "\uC644\uC804 \uB465\uADFC \uCCB4\uD06C\uBC15\uC2A4 (Rounded)",
        description: "\uC6D0\uD615\uC5D0 \uAC00\uAE4C\uC6B4 \uBD80\uB4DC\uB7EC\uC6B4 \uCCB4\uD06C\uBC15\uC2A4",
        tokenBindings: {
          checkedBackground: "--atom-color-primary",
          borderColor: "--atom-palette-gray-300",
          borderRadius: "--atom-radius-full",
          textColor: "--atom-palette-gray-800"
        }
      }
    ]
  },
  // 15. Select (Form Control)
  {
    id: "select",
    name: "Select (\uC120\uD0DD \uC0C1\uC790)",
    category: "Form",
    description: "\uB4DC\uB86D\uB2E4\uC6B4 \uC635\uC158 \uC120\uD0DD\uC744 \uC81C\uACF5\uD558\uB294 \uB124\uC774\uD2F0\uBE0C \uC140\uB809\uD2B8 \uCEE8\uD2B8\uB864",
    properties: [
      { key: "background", label: "\uBC30\uACBD \uC0C9\uC0C1 (Background)", category: "color", defaultPaletteId: "--atom-palette-white" },
      { key: "borderColor", label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)", category: "color", defaultPaletteId: "--atom-palette-gray-300" },
      { key: "textColor", label: "\uD14D\uC2A4\uD2B8 \uC0C9\uC0C1 (Text Color)", category: "color", defaultPaletteId: "--atom-palette-gray-800" },
      { key: "borderRadius", label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-sm" },
      { key: "padding", label: "\uD328\uB529 (Padding)", category: "spacing", defaultPaletteId: "--atom-space-2" }
    ],
    variables: [
      {
        id: "default",
        name: "\uD45C\uC900 \uC140\uB809\uD2B8 (Default)",
        description: "\uC785\uB825 \uD3FC\uC758 \uAE30\uBCF8 \uB4DC\uB86D\uB2E4\uC6B4 \uC0C1\uC790",
        tokenBindings: {
          background: "--atom-palette-white",
          borderColor: "--atom-palette-gray-300",
          textColor: "--atom-palette-gray-800",
          borderRadius: "--atom-radius-sm",
          padding: "--atom-space-2"
        }
      }
    ]
  },
  // 16. Radio (Form Control)
  {
    id: "radio",
    name: "Radio (\uB77C\uB514\uC624 \uBC84\uD2BC)",
    category: "Form",
    description: "\uB2E8\uC77C \uBC30\uD0C0\uC801 \uD56D\uBAA9 \uC120\uD0DD\uC744 \uC704\uD55C \uC6D0\uD615 \uB77C\uB514\uC624 \uC778\uB514\uCF00\uC774\uD130",
    properties: [
      { key: "activeColor", label: "\uD65C\uC131 \uC0C9\uC0C1 (Active Color)", category: "color", defaultPaletteId: "--atom-color-primary" },
      { key: "borderColor", label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)", category: "color", defaultPaletteId: "--atom-palette-gray-300" },
      { key: "textColor", label: "\uB77C\uBCA8 \uD14D\uC2A4\uD2B8 (Label Text)", category: "color", defaultPaletteId: "--atom-palette-gray-800" }
    ],
    variables: [
      {
        id: "default",
        name: "\uD45C\uC900 \uB77C\uB514\uC624 (Default)",
        description: "\uAE30\uBCF8 \uB2E8\uC77C \uC120\uD0DD \uC6D0\uD615 \uB77C\uB514\uC624 \uBC84\uD2BC",
        tokenBindings: {
          activeColor: "--atom-color-primary",
          borderColor: "--atom-palette-gray-300",
          textColor: "--atom-palette-gray-800"
        }
      }
    ]
  },
  // 17. Slider (Form Control)
  {
    id: "slider",
    name: "Slider (\uBC94\uC704 \uC2AC\uB77C\uC774\uB354)",
    category: "Form",
    description: "\uC5F0\uC18D\uC801 \uBC94\uC704 \uAC12 \uC870\uC808\uC744 \uC704\uD55C \uC2AC\uB77C\uC774\uB354 \uBC14",
    properties: [
      { key: "trackBackground", label: "\uD2B8\uB799 \uBC30\uACBD (Track BG)", category: "color", defaultPaletteId: "--atom-palette-gray-200" },
      { key: "activeTrack", label: "\uD65C\uC131 \uD2B8\uB799 (Active Track)", category: "color", defaultPaletteId: "--atom-color-primary" },
      { key: "thumbBackground", label: "\uD578\uB4E4 \uC0C9\uC0C1 (Thumb BG)", category: "color", defaultPaletteId: "--atom-palette-white" },
      { key: "thumbBorder", label: "\uD578\uB4E4 \uD14C\uB450\uB9AC (Thumb Border)", category: "color", defaultPaletteId: "--atom-color-primary" }
    ],
    variables: [
      {
        id: "default",
        name: "\uD45C\uC900 \uC2AC\uB77C\uC774\uB354 (Default)",
        description: "\uAE30\uBCF8 \uB2E8\uC77C \uD578\uB4E4 \uC218\uD3C9 \uC2AC\uB77C\uC774\uB354",
        tokenBindings: {
          trackBackground: "--atom-palette-gray-200",
          activeTrack: "--atom-color-primary",
          thumbBackground: "--atom-palette-white",
          thumbBorder: "--atom-color-primary"
        }
      }
    ]
  },
  // 18. Progress (Feedback)
  {
    id: "progress",
    name: "Progress (\uC9C4\uD589 \uC0C1\uD0DC \uBC14)",
    category: "Feedback",
    description: "\uC791\uC5C5 \uC9C4\uD589\uB960 \uBC0F \uD37C\uC13C\uD2F0\uC9C0\uB97C \uC2DC\uAC01\uD654\uD558\uB294 \uC778\uB514\uCF00\uC774\uD130",
    properties: [
      { key: "background", label: "\uD2B8\uB799 \uBC30\uACBD (Track BG)", category: "color", defaultPaletteId: "--atom-palette-gray-200" },
      { key: "fillColor", label: "\uC9C4\uD589 \uC0C9\uC0C1 (Fill Color)", category: "color", defaultPaletteId: "--atom-color-primary" },
      { key: "borderRadius", label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-full" }
    ],
    variables: [
      {
        id: "default",
        name: "\uAE30\uBCF8 \uC9C4\uD589 \uBC14 (Default)",
        description: "\uBE0C\uB79C\uB4DC \uBA54\uC778 \uCEEC\uB7EC\uC758 \uC9C4\uD589 \uBC14",
        tokenBindings: {
          background: "--atom-palette-gray-200",
          fillColor: "--atom-color-primary",
          borderRadius: "--atom-radius-full"
        }
      },
      {
        id: "success",
        name: "\uC644\uB8CC \uC9C4\uD589 \uBC14 (Success)",
        description: "\uC131\uACF5 \uC0C1\uD0DC \uB179\uC0C9 \uC9C4\uD589 \uBC14",
        tokenBindings: {
          background: "--atom-palette-gray-200",
          fillColor: "--atom-palette-emerald-500",
          borderRadius: "--atom-radius-full"
        }
      }
    ]
  },
  // 19. Skeleton (Feedback)
  {
    id: "skeleton",
    name: "Skeleton (\uC2A4\uCF08\uB808\uD1A4 \uB85C\uB354)",
    category: "Feedback",
    description: "\uCF58\uD150\uCE20 \uB85C\uB529 \uC911 \uB808\uC774\uC544\uC6C3 \uC26C\uD504\uD2B8\uB97C \uBC29\uC9C0\uD558\uB294 \uD384\uC2A4 \uD50C\uB808\uC774\uC2A4\uD640\uB354",
    properties: [
      { key: "background", label: "\uBCA0\uC774\uC2A4 \uC0C9\uC0C1 (Background)", category: "color", defaultPaletteId: "--atom-palette-gray-200" },
      { key: "borderRadius", label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-sm" }
    ],
    variables: [
      {
        id: "default",
        name: "\uD14D\uC2A4\uD2B8 \uC2A4\uCF08\uB808\uD1A4 (Text Line)",
        description: "\uC77C\uBC18 \uD14D\uC2A4\uD2B8 \uB77C\uC778 \uD50C\uB808\uC774\uC2A4\uD640\uB354",
        tokenBindings: {
          background: "--atom-palette-gray-200",
          borderRadius: "--atom-radius-sm"
        }
      },
      {
        id: "circle",
        name: "\uC6D0\uD615 \uC2A4\uCF08\uB808\uD1A4 (Circle Avatar)",
        description: "\uC544\uBC14\uD0C0 \uBC0F \uC544\uC774\uCF58\uC6A9 \uC6D0\uD615 \uD50C\uB808\uC774\uC2A4\uD640\uB354",
        tokenBindings: {
          background: "--atom-palette-gray-200",
          borderRadius: "--atom-radius-full"
        }
      }
    ]
  },
  // 20. Tooltip (Feedback)
  {
    id: "tooltip",
    name: "Tooltip (\uD234\uD301 \uB9D0\uD48D\uC120)",
    category: "Feedback",
    description: "\uB9C8\uC6B0\uC2A4 \uD638\uBC84 \uB610\uB294 \uD3EC\uCEE4\uC2A4 \uC2DC \uBD80\uAC00 \uC124\uBA85\uC744 \uB744\uC6CC\uC8FC\uB294 \uD31D\uC624\uBC84",
    properties: [
      { key: "background", label: "\uBC30\uACBD \uC0C9\uC0C1 (Background)", category: "color", defaultPaletteId: "--atom-palette-gray-900" },
      { key: "textColor", label: "\uD14D\uC2A4\uD2B8 \uC0C9\uC0C1 (Text Color)", category: "color", defaultPaletteId: "--atom-palette-white" },
      { key: "borderRadius", label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-sm" }
    ],
    variables: [
      {
        id: "default",
        name: "\uB2E4\uD06C \uD234\uD301 (Dark)",
        description: "\uACE0\uB300\uBE44 \uC5B4\uB450\uC6B4 \uBC30\uACBD\uC758 \uB9D0\uD48D\uC120",
        tokenBindings: {
          background: "--atom-palette-gray-900",
          textColor: "--atom-palette-white",
          borderRadius: "--atom-radius-sm"
        }
      },
      {
        id: "light",
        name: "\uB77C\uC774\uD2B8 \uD234\uD301 (Light)",
        description: "\uBC1D\uC740 \uBC30\uACBD\uACFC \uC605\uC740 \uBCF4\uB354\uC758 \uB9D0\uD48D\uC120",
        tokenBindings: {
          background: "--atom-palette-white",
          textColor: "--atom-palette-gray-800",
          borderRadius: "--atom-radius-sm"
        }
      }
    ]
  },
  // 21. Accordion (Data)
  {
    id: "accordion",
    name: "Accordion (\uC544\uCF54\uB514\uC5B8 \uC811\uAE30)",
    category: "Data",
    description: "FAQ \uBC0F \uBB38\uC11C\uC758 \uC139\uC158\uBCC4 \uC811\uAE30/\uD3BC\uCE58\uAE30 \uC778\uD130\uB799\uD2F0\uBE0C \uCEF4\uD3EC\uB10C\uD2B8",
    properties: [
      { key: "borderColor", label: "\uAD6C\uBD84\uC120 \uC0C9\uC0C1 (Border Color)", category: "color", defaultPaletteId: "--atom-palette-gray-200" },
      { key: "textColor", label: "\uD5E4\uB354 \uD14D\uC2A4\uD2B8 (Header Text)", category: "color", defaultPaletteId: "--atom-palette-gray-900" },
      { key: "contentColor", label: "\uBCF8\uBB38 \uD14D\uC2A4\uD2B8 (Content Text)", category: "color", defaultPaletteId: "--atom-palette-gray-600" }
    ],
    variables: [
      {
        id: "default",
        name: "\uD074\uB798\uC2DD \uC5B8\uB354\uB77C\uC778 (Default)",
        description: "\uD558\uB2E8 \uAD6C\uBD84\uC120\uB9CC \uC788\uB294 \uAE54\uB054\uD55C \uC544\uCF54\uB514\uC5B8",
        tokenBindings: {
          borderColor: "--atom-palette-gray-200",
          textColor: "--atom-palette-gray-900",
          contentColor: "--atom-palette-gray-600"
        }
      }
    ]
  },
  // 22. Breadcrumb (Navigation)
  {
    id: "breadcrumb",
    name: "Breadcrumb (\uACBD\uB85C \uD0D0\uC0C9)",
    category: "Navigation",
    description: "\uD398\uC774\uC9C0 \uACC4\uCE35 \uAD6C\uC870\uC640 \uD604\uC7AC \uC704\uCE58\uB97C \uD45C\uC2DC\uD558\uB294 \uACBD\uB85C \uD45C\uC2DC\uAE30",
    properties: [
      { key: "textColor", label: "\uB9C1\uD06C \uD14D\uC2A4\uD2B8 (Link Text)", category: "color", defaultPaletteId: "--atom-palette-gray-500" },
      { key: "activeColor", label: "\uD604\uC7AC \uC704\uCE58 (Active Text)", category: "color", defaultPaletteId: "--atom-palette-gray-900" },
      { key: "separatorColor", label: "\uAD6C\uBD84\uC790 \uC0C9\uC0C1 (Separator)", category: "color", defaultPaletteId: "--atom-palette-gray-400" }
    ],
    variables: [
      {
        id: "default",
        name: "\uD45C\uC900 \uBE0C\uB808\uB4DC\uD06C\uB7FC (Default)",
        description: "\uC2AC\uB798\uC2DC(/) \uAD6C\uBD84\uC790\uB97C \uD3EC\uD568\uD55C \uD14D\uC2A4\uD2B8 \uACBD\uB85C",
        tokenBindings: {
          textColor: "--atom-palette-gray-500",
          activeColor: "--atom-palette-gray-900",
          separatorColor: "--atom-palette-gray-400"
        }
      }
    ]
  },
  // 23. Pagination (Navigation)
  {
    id: "pagination",
    name: "Pagination (\uD398\uC774\uC9C0\uB124\uC774\uC158)",
    category: "Navigation",
    description: "\uB300\uC6A9\uB7C9 \uB370\uC774\uD130 \uBAA9\uB85D \uD0D0\uC0C9\uC744 \uC704\uD55C \uD398\uC774\uC9C0 \uC774\uB3D9 \uCEE8\uD2B8\uB864\uB7EC",
    properties: [
      { key: "activeBackground", label: "\uD65C\uC131 \uD398\uC774\uC9C0 \uBC30\uACBD (Active BG)", category: "color", defaultPaletteId: "--atom-color-primary" },
      { key: "activeText", label: "\uD65C\uC131 \uD398\uC774\uC9C0 \uD14D\uC2A4\uD2B8 (Active Text)", category: "color", defaultPaletteId: "--atom-palette-white" },
      { key: "textColor", label: "\uAE30\uBCF8 \uD14D\uC2A4\uD2B8 \uC0C9\uC0C1 (Text Color)", category: "color", defaultPaletteId: "--atom-palette-gray-700" },
      { key: "borderRadius", label: "\uBC84\uD2BC \uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-sm" }
    ],
    variables: [
      {
        id: "default",
        name: "\uC0AC\uAC01 \uD398\uC774\uC9C0\uB124\uC774\uC158 (Default)",
        description: "\uC791\uC740 \uACE1\uB960\uC758 \uAE30\uBCF8 \uD398\uC774\uC9C0 \uBC88\uD638 \uBC84\uD2BC",
        tokenBindings: {
          activeBackground: "--atom-color-primary",
          activeText: "--atom-palette-white",
          textColor: "--atom-palette-gray-700",
          borderRadius: "--atom-radius-sm"
        }
      },
      {
        id: "rounded",
        name: "\uC6D0\uD615 \uD398\uC774\uC9C0\uB124\uC774\uC158 (Rounded)",
        description: "\uC644\uC804 \uB465\uADFC \uC6D0\uD615 \uD398\uC774\uC9C0 \uBC88\uD638 \uBC84\uD2BC",
        tokenBindings: {
          activeBackground: "--atom-color-primary",
          activeText: "--atom-palette-white",
          textColor: "--atom-palette-gray-700",
          borderRadius: "--atom-radius-full"
        }
      }
    ]
  },
  // 24. Separator (Layout)
  {
    id: "separator",
    name: "Separator (\uAD6C\uBD84\uC120)",
    category: "Layout",
    description: "\uCF58\uD150\uCE20 \uC601\uC5ED\uC744 \uC2DC\uAC01\uC801\uC73C\uB85C \uBD84\uB9AC\uD558\uB294 \uC218\uD3C9 \uB610\uB294 \uC218\uC9C1 \uB514\uBC14\uC774\uB354",
    properties: [
      { key: "color", label: "\uAD6C\uBD84\uC120 \uC0C9\uC0C1 (Color)", category: "color", defaultPaletteId: "--atom-palette-gray-200" }
    ],
    variables: [
      {
        id: "horizontal",
        name: "\uC218\uD3C9\uC120 (Horizontal)",
        description: "\uB108\uBE44 100%\uC758 \uAE30\uBCF8 \uAC00\uB85C \uAD6C\uBD84\uC120",
        tokenBindings: {
          color: "--atom-palette-gray-200"
        }
      }
    ]
  },
  // 25. Calendar (Data)
  {
    id: "calendar",
    name: "Calendar (\uB2EC\uB825)",
    category: "Data",
    description: "\uB0A0\uC9DC \uC120\uD0DD \uBC0F \uC6D4\uAC04 \uBDF0\uB97C \uC81C\uACF5\uD558\uB294 \uC778\uD130\uB799\uD2F0\uBE0C \uCE98\uB9B0\uB354",
    properties: [
      { key: "background", label: "\uBC30\uACBD \uC0C9\uC0C1 (Background)", category: "color", defaultPaletteId: "--atom-palette-white" },
      { key: "selectedBackground", label: "\uC120\uD0DD \uB0A0\uC9DC \uBC30\uACBD (Selected BG)", category: "color", defaultPaletteId: "--atom-color-primary" },
      { key: "selectedText", label: "\uC120\uD0DD \uB0A0\uC9DC \uD14D\uC2A4\uD2B8 (Selected Text)", category: "color", defaultPaletteId: "--atom-palette-white" },
      { key: "textColor", label: "\uC77C\uBC18 \uB0A0\uC9DC \uD14D\uC2A4\uD2B8 (Day Text)", category: "color", defaultPaletteId: "--atom-palette-gray-800" },
      { key: "borderRadius", label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-md" }
    ],
    variables: [
      {
        id: "default",
        name: "\uD45C\uC900 \uB2EC\uB825 (Default)",
        description: "\uD5E4\uB354\uC640 \uC694\uC77C \uADF8\uB9AC\uB4DC\uB97C \uD3EC\uD568\uD55C \uAE30\uBCF8 \uB2EC\uB825 \uBDF0",
        tokenBindings: {
          background: "--atom-palette-white",
          selectedBackground: "--atom-color-primary",
          selectedText: "--atom-palette-white",
          textColor: "--atom-palette-gray-800",
          borderRadius: "--atom-radius-md"
        }
      }
    ]
  },
  // 26. Chart (Data)
  {
    id: "chart",
    name: "Chart (\uCC28\uD2B8)",
    category: "Data",
    description: "\uB77C\uC778, \uBC14, \uC601\uC5ED \uADF8\uB798\uD504\uB97C \uD1B5\uD574 \uC2DC\uACC4\uC5F4 \uB370\uC774\uD130\uC640 \uC2E4\uC801 \uC9C0\uD45C\uB97C \uC2DC\uAC01\uD654\uD558\uB294 \uCC28\uD2B8 \uCEF4\uD3EC\uB10C\uD2B8",
    properties: [
      { key: "strokeColor", label: "\uCC28\uD2B8 \uC120 \uC0C9\uC0C1 (Stroke Color)", category: "color", defaultPaletteId: "--atom-color-primary" },
      { key: "fillColor", label: "\uC601\uC5ED \uCC44\uC6B0\uAE30 \uC0C9\uC0C1 (Fill Color)", category: "color", defaultPaletteId: "--atom-color-primary" },
      { key: "gridColor", label: "\uADF8\uB9AC\uB4DC \uB77C\uC778 \uC0C9\uC0C1 (Grid Color)", category: "color", defaultPaletteId: "--atom-palette-gray-200" },
      { key: "hoverColor", label: "\uD638\uBC84 \uD3EC\uC778\uD2B8 \uC0C9\uC0C1 (Hover Point)", category: "color", defaultPaletteId: "--atom-color-primary-hover" },
      { key: "borderRadius", label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-md" },
      { key: "padding", label: "\uB0B4\uBD80 \uD328\uB529 (Padding)", category: "spacing", defaultPaletteId: "--atom-space-4" }
    ],
    variables: [
      {
        id: "primary",
        name: "\uB77C\uC778 \uD2B8\uB80C\uB4DC \uCC28\uD2B8 (Line Trend)",
        description: "\uC2DC\uACC4\uC5F4 \uB370\uC774\uD130\uC758 \uCD94\uC138\uB97C \uBA85\uD655\uD558\uAC8C \uBCF4\uC5EC\uC8FC\uB294 \uB300\uD45C \uB77C\uC778 \uCC28\uD2B8",
        tokenBindings: {
          strokeColor: "--atom-color-primary",
          fillColor: "--atom-color-primary",
          gridColor: "--atom-palette-gray-200",
          hoverColor: "--atom-color-primary-hover",
          borderRadius: "--atom-radius-md",
          padding: "--atom-space-4"
        }
      },
      {
        id: "area-volume",
        name: "\uB204\uC801 \uC601\uC5ED \uCC28\uD2B8 (Area Volume)",
        description: "\uD558\uB2E8 \uADF8\uB77C\uB370\uC774\uC158 \uCC44\uC6B0\uAE30\uB97C \uD1B5\uD574 \uBCFC\uB968\uAC10\uACFC \uCD94\uC138\uB97C \uB3D9\uC2DC\uC5D0 \uD45C\uD604\uD558\uB294 \uC601\uC5ED \uCC28\uD2B8",
        tokenBindings: {
          strokeColor: "--atom-color-primary",
          fillColor: "--atom-palette-blue-500",
          gridColor: "--atom-palette-gray-200",
          hoverColor: "--atom-color-primary-hover",
          borderRadius: "--atom-radius-md",
          padding: "--atom-space-4"
        }
      },
      {
        id: "success",
        name: "\uC0C1\uC2B9 \uC9C0\uD45C \uCC28\uD2B8 (Success Trend)",
        description: "\uC8FC\uAC00 \uC0C1\uC2B9, \uC218\uC775\uB960 \uC99D\uAC00, \uAE0D\uC815\uC801 \uC9C0\uD45C\uB97C \uB098\uD0C0\uB0B4\uB294 \uC5D0\uBA54\uB784\uB4DC \uADF8\uB9B0 \uCC28\uD2B8",
        tokenBindings: {
          strokeColor: "--atom-color-success",
          fillColor: "--atom-palette-emerald-500",
          gridColor: "--atom-palette-gray-200",
          hoverColor: "--atom-color-success-hover",
          borderRadius: "--atom-radius-md",
          padding: "--atom-space-4"
        }
      },
      {
        id: "danger",
        name: "\uC704\uD5D8/\uD558\uB77D \uC9C0\uD45C \uCC28\uD2B8 (Danger Alert)",
        description: "\uC624\uB958 \uBC1C\uC0DD\uB960, \uC190\uC2E4 \uC9C0\uD45C, \uC784\uACC4\uCE58 \uCD08\uACFC\uB97C \uACBD\uACE0\uD558\uB294 \uB85C\uC988 \uB808\uB4DC \uCC28\uD2B8",
        tokenBindings: {
          strokeColor: "--atom-color-danger",
          fillColor: "--atom-palette-rose-500",
          gridColor: "--atom-palette-gray-200",
          hoverColor: "--atom-color-danger-hover",
          borderRadius: "--atom-radius-md",
          padding: "--atom-space-4"
        }
      },
      {
        id: "bar-metric",
        name: "\uBC14 \uBE44\uAD50 \uCC28\uD2B8 (Bar Comparison)",
        description: "\uD56D\uBAA9\uBCC4 \uC2E4\uC801\uC774\uB098 \uAE30\uAC04\uBCC4 \uC9D1\uACC4\uB97C \uC9C1\uAD00\uC801\uC73C\uB85C \uBE44\uAD50\uD558\uB294 \uB9C9\uB300 \uCC28\uD2B8",
        tokenBindings: {
          strokeColor: "--atom-color-primary",
          fillColor: "--atom-color-primary",
          gridColor: "--atom-palette-gray-200",
          hoverColor: "--atom-color-primary-hover",
          borderRadius: "--atom-radius-md",
          padding: "--atom-space-4"
        }
      }
    ]
  },
  // 27. Offcanvas (Layout / Overlay)
  {
    id: "offcanvas",
    name: "Offcanvas (\uC624\uD504\uCE94\uBC84\uC2A4 / \uC11C\uB78D)",
    category: "Layout",
    description: "\uD654\uBA74 \uAC00\uC7A5\uC790\uB9AC\uC5D0\uC11C \uC2AC\uB77C\uC774\uB4DC\uB418\uC5B4 \uB098\uD0C0\uB098\uB294 \uC624\uD504\uCE94\uBC84\uC2A4 \uD328\uB110 \uBC0F \uC11C\uB78D\uD615 \uC624\uBC84\uB808\uC774",
    properties: [
      { key: "background", label: "\uC11C\uD53C\uC2A4 \uBC30\uACBD\uC0C9 (Background)", category: "color", defaultPaletteId: "--atom-palette-white" },
      { key: "borderColor", label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)", category: "color", defaultPaletteId: "--atom-palette-gray-200" },
      { key: "textColor", label: "\uBCF8\uBB38 \uD14D\uC2A4\uD2B8 (Text Color)", category: "color", defaultPaletteId: "--atom-palette-gray-800" },
      { key: "headerBackground", label: "\uD5E4\uB354 \uBC30\uACBD\uC0C9 (Header BG)", category: "color", defaultPaletteId: "--atom-palette-gray-50" },
      { key: "borderRadius", label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-lg" },
      { key: "padding", label: "\uB0B4\uBD80 \uD328\uB529 (Padding)", category: "spacing", defaultPaletteId: "--atom-space-4" },
      { key: "hoverBackground", label: "\uD638\uBC84 \uBC30\uACBD\uC0C9 (Hover BG)", category: "color", defaultPaletteId: "--atom-palette-blue-50" },
      { key: "activeBackground", label: "\uD65C\uC131 \uBC30\uACBD\uC0C9 (Active BG)", category: "color", defaultPaletteId: "--atom-palette-blue-100" }
    ],
    variables: [
      {
        id: "right-drawer",
        name: "\uC6B0\uCE21 \uC778\uC2A4\uD399\uD130 \uC11C\uB78D (Right Drawer)",
        description: "\uB370\uC774\uD130 \uB9AC\uC2A4\uD2B8\uC5D0\uC11C \uD56D\uBAA9 \uC138\uBD80 \uC815\uBCF4 \uBC0F \uD3B8\uC9D1 \uD3FC\uC744 \uD45C\uC2DC\uD558\uB294 \uC6B0\uCE21 \uC0AC\uC774\uB4DC \uD328\uB110",
        tokenBindings: {
          background: "--atom-palette-white",
          borderColor: "--atom-palette-gray-200",
          textColor: "--atom-palette-gray-800",
          headerBackground: "--atom-palette-gray-50",
          borderRadius: "--atom-radius-lg",
          padding: "--atom-space-4",
          hoverBackground: "--atom-palette-blue-50",
          activeBackground: "--atom-palette-blue-100"
        }
      },
      {
        id: "left-nav",
        name: "\uC88C\uCE21 \uBAA8\uBC14\uC77C \uD0D0\uC0C9 \uC11C\uB78D (Left Navigation)",
        description: "\uBAA8\uBC14\uC77C \uD658\uACBD\uC5D0\uC11C \uC0AC\uC774\uD2B8 \uC804\uCCB4 \uBA54\uB274 \uBC0F \uD504\uB85C\uD544 \uBC14\uB85C\uAC00\uAE30\uB97C \uC81C\uACF5\uD558\uB294 \uC88C\uCE21 \uC11C\uB78D",
        tokenBindings: {
          background: "--atom-palette-gray-900",
          borderColor: "--atom-palette-gray-800",
          textColor: "--atom-palette-gray-100",
          headerBackground: "--atom-palette-gray-950",
          borderRadius: "--atom-radius-lg",
          padding: "--atom-space-4",
          hoverBackground: "--atom-palette-gray-800",
          activeBackground: "--atom-palette-gray-700"
        }
      },
      {
        id: "bottom-sheet",
        name: "\uD558\uB2E8 \uD544\uD130 \uC2DC\uD2B8 (Bottom Sheet)",
        description: "\uBAA8\uBC14\uC77C \uBDF0\uD3EC\uD2B8 \uD558\uB2E8\uC5D0\uC11C \uC704\uB85C \uC62C\uB77C\uC624\uB294 \uD544\uD130 \uBC0F \uC561\uC158 \uC2DC\uD2B8 \uC624\uBC84\uB808\uC774",
        tokenBindings: {
          background: "--atom-palette-white",
          borderColor: "--atom-palette-gray-200",
          textColor: "--atom-palette-gray-800",
          headerBackground: "--atom-palette-gray-50",
          borderRadius: "--atom-radius-xl",
          padding: "--atom-space-4",
          hoverBackground: "--atom-palette-blue-50",
          activeBackground: "--atom-palette-blue-100"
        }
      },
      {
        id: "settings-panel",
        name: "\uC124\uC815 \uC2AC\uB77C\uC774\uB4DC\uC624\uBC84 (Settings Panel)",
        description: "\uC0AC\uC6A9\uC790 \uD658\uACBD\uC124\uC815, \uD14C\uB9C8 \uC635\uC158 \uBC0F \uC54C\uB9BC \uAD6C\uC131\uC744 \uC870\uC815\uD558\uB294 \uC2AC\uB77C\uC774\uB4DC \uD328\uB110",
        tokenBindings: {
          background: "--atom-palette-white",
          borderColor: "--atom-palette-gray-200",
          textColor: "--atom-palette-gray-800",
          headerBackground: "--atom-palette-gray-50",
          borderRadius: "--atom-radius-lg",
          padding: "--atom-space-4",
          hoverBackground: "--atom-palette-blue-50",
          activeBackground: "--atom-palette-blue-100"
        }
      }
    ]
  },
  // 28. Toast (Feedback)
  {
    id: "toast",
    name: "Toast (\uD1A0\uC2A4\uD2B8 \uC54C\uB9BC)",
    category: "Feedback",
    description: "\uC791\uC5C5 \uACB0\uACFC \uD53C\uB4DC\uBC31 \uBC0F \uC0C1\uD0DC \uBCC0\uD654\uB97C \uD654\uBA74 \uAD6C\uC11D\uC5D0 \uC77C\uC2DC\uC801\uC73C\uB85C \uC54C\uB9AC\uB294 \uD50C\uB85C\uD305 \uD1A0\uC2A4\uD2B8 \uCEF4\uD3EC\uB10C\uD2B8",
    properties: [
      { key: "background", label: "\uC11C\uD53C\uC2A4 \uBC30\uACBD\uC0C9 (Background)", category: "color", defaultPaletteId: "--atom-palette-white" },
      { key: "borderColor", label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)", category: "color", defaultPaletteId: "--atom-palette-gray-200" },
      { key: "textColor", label: "\uBCF8\uBB38 \uD14D\uC2A4\uD2B8 (Text Color)", category: "color", defaultPaletteId: "--atom-palette-gray-800" },
      { key: "iconColor", label: "\uC544\uC774\uCF58 \uC0C9\uC0C1 (Icon Color)", category: "color", defaultPaletteId: "--atom-color-primary" },
      { key: "borderRadius", label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-md" },
      { key: "padding", label: "\uB0B4\uBD80 \uD328\uB529 (Padding)", category: "spacing", defaultPaletteId: "--atom-space-4" },
      { key: "hoverBackground", label: "\uD638\uBC84 \uBC30\uACBD\uC0C9 (Hover BG)", category: "color", defaultPaletteId: "--atom-palette-gray-50" },
      { key: "activeBackground", label: "\uD65C\uC131 \uBC30\uACBD\uC0C9 (Active BG)", category: "color", defaultPaletteId: "--atom-palette-gray-100" }
    ],
    variables: [
      {
        id: "info",
        name: "\uC548\uB0B4 \uD1A0\uC2A4\uD2B8 (Info Toast)",
        description: "\uC0C8\uB85C\uC6B4 \uC2DC\uC2A4\uD15C \uC54C\uB9BC\uC774\uB098 \uC77C\uBC18 \uC815\uBCF4\uB97C \uC804\uB2EC\uD558\uB294 \uBE14\uB8E8 \uD1A4\uC758 \uC548\uB0B4 \uD1A0\uC2A4\uD2B8",
        tokenBindings: {
          background: "--atom-palette-white",
          borderColor: "--atom-palette-blue-200",
          textColor: "--atom-palette-gray-900",
          iconColor: "--atom-color-primary",
          borderRadius: "--atom-radius-md",
          padding: "--atom-space-4",
          hoverBackground: "--atom-palette-blue-50",
          activeBackground: "--atom-palette-blue-100"
        }
      },
      {
        id: "success",
        name: "\uC131\uACF5 \uC644\uB8CC \uD1A0\uC2A4\uD2B8 (Success Toast)",
        description: "\uC791\uC5C5\uC774 \uC131\uACF5\uC801\uC73C\uB85C \uC800\uC7A5\uB418\uAC70\uB098 \uC644\uB8CC\uB418\uC5C8\uC74C\uC744 \uC804\uB2EC\uD558\uB294 \uC5D0\uBA54\uB784\uB4DC \uD1A0\uC2A4\uD2B8",
        tokenBindings: {
          background: "--atom-palette-white",
          borderColor: "--atom-palette-emerald-200",
          textColor: "--atom-palette-gray-900",
          iconColor: "--atom-color-success",
          borderRadius: "--atom-radius-md",
          padding: "--atom-space-4",
          hoverBackground: "--atom-palette-emerald-50",
          activeBackground: "--atom-palette-emerald-100"
        }
      },
      {
        id: "warning",
        name: "\uC8FC\uC758 \uC694\uB9DD \uD1A0\uC2A4\uD2B8 (Warning Toast)",
        description: "\uC138\uC158 \uB9CC\uB8CC\uB098 \uB124\uD2B8\uC6CC\uD06C \uBD88\uC548\uC815 \uB4F1 \uC8FC\uC758\uAC00 \uD544\uC694\uD55C \uC0C1\uD669\uC744 \uC54C\uB9AC\uB294 \uC570\uBC84 \uD1A0\uC2A4\uD2B8",
        tokenBindings: {
          background: "--atom-palette-white",
          borderColor: "--atom-palette-amber-200",
          textColor: "--atom-palette-gray-900",
          iconColor: "--atom-color-warning",
          borderRadius: "--atom-radius-md",
          padding: "--atom-space-4",
          hoverBackground: "--atom-palette-amber-50",
          activeBackground: "--atom-palette-amber-100"
        }
      },
      {
        id: "danger",
        name: "\uC624\uB958 \uACBD\uACE0 \uD1A0\uC2A4\uD2B8 (Danger Toast)",
        description: "\uC694\uCCAD \uC2E4\uD328\uB098 \uC608\uC678 \uBC1C\uC0DD\uC744 \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uC989\uC2DC \uC804\uB2EC\uD558\uB294 \uB85C\uC988 \uB808\uB4DC \uD1A0\uC2A4\uD2B8",
        tokenBindings: {
          background: "--atom-palette-white",
          borderColor: "--atom-palette-rose-200",
          textColor: "--atom-palette-gray-900",
          iconColor: "--atom-color-danger",
          borderRadius: "--atom-radius-md",
          padding: "--atom-space-4",
          hoverBackground: "--atom-palette-rose-50",
          activeBackground: "--atom-palette-rose-100"
        }
      },
      {
        id: "action-undo",
        name: "\uC2E4\uD589 \uCDE8\uC18C \uC561\uC158 \uD1A0\uC2A4\uD2B8 (Action Undo Toast)",
        description: "\uC0AD\uC81C\uB098 \uC774\uB3D9 \uC791\uC5C5\uC744 \uB418\uB3CC\uB9B4 \uC218 \uC788\uB294 \uC2E4\uD589 \uCDE8\uC18C \uBC84\uD2BC\uC774 \uD3EC\uD568\uB41C \uB2E4\uD06C \uBAA8\uB358 \uD1A0\uC2A4\uD2B8",
        tokenBindings: {
          background: "--atom-palette-gray-900",
          borderColor: "--atom-palette-gray-800",
          textColor: "--atom-palette-gray-100",
          iconColor: "--atom-palette-blue-400",
          borderRadius: "--atom-radius-md",
          padding: "--atom-space-4",
          hoverBackground: "--atom-palette-gray-800",
          activeBackground: "--atom-palette-gray-700"
        }
      }
    ]
  },
  // 29. Container (Layout)
  {
    id: "container",
    name: "Container (\uCEE8\uD14C\uC774\uB108)",
    category: "Layout",
    description: "\uD654\uBA74 \uB108\uBE44\uC5D0 \uB9DE\uCDB0 \uCD5C\uB300 \uD3ED\uACFC \uC88C\uC6B0 \uC5EC\uBC31(Gutter)\uC744 \uC77C\uC815\uD558\uAC8C \uC720\uC9C0\uD558\uB294 \uC911\uC2EC \uB808\uC774\uC544\uC6C3 \uB798\uD37C",
    properties: [
      { key: "background", label: "\uCEE8\uD14C\uC774\uB108 \uBC30\uACBD\uC0C9 (Background)", category: "color", defaultPaletteId: "--atom-palette-white" },
      { key: "borderColor", label: "\uC678\uACFD\uC120 \uC0C9\uC0C1 (Border Color)", category: "color", defaultPaletteId: "--atom-palette-gray-200" },
      { key: "textColor", label: "\uB0B4\uBD80 \uD14D\uC2A4\uD2B8 (Text Color)", category: "color", defaultPaletteId: "--atom-palette-gray-900" },
      { key: "borderRadius", label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-lg" },
      { key: "paddingX", label: "\uC88C\uC6B0 \uAC70\uD130 \uC5EC\uBC31 (Gutter X)", category: "spacing", defaultPaletteId: "--atom-space-6" },
      { key: "paddingY", label: "\uC0C1\uD558 \uD328\uB529 (Padding Y)", category: "spacing", defaultPaletteId: "--atom-space-4" }
    ],
    variables: [
      {
        id: "standard",
        name: "\uD45C\uC900 \uCF58\uD150\uCE20 \uCEE8\uD14C\uC774\uB108 (Standard Boxed)",
        description: "\uC77C\uBC18 \uBB38\uC11C \uBC0F \uB300\uC2DC\uBCF4\uB4DC \uBCF8\uBB38\uC744 \uAC10\uC2F8\uB294 \uAE30\uBCF8 1280px \uAE30\uC900 \uCEE8\uD14C\uC774\uB108",
        tokenBindings: {
          background: "--atom-palette-white",
          borderColor: "--atom-palette-gray-200",
          textColor: "--atom-palette-gray-900",
          borderRadius: "--atom-radius-lg",
          paddingX: "--atom-space-6",
          paddingY: "--atom-space-4"
        }
      },
      {
        id: "surface",
        name: "\uAC15\uC870 \uC11C\uD53C\uC2A4 \uCEE8\uD14C\uC774\uB108 (Subtle Surface)",
        description: "\uD788\uC5B4\uB85C \uC139\uC158\uC774\uB098 \uC694\uC57D \uBE14\uB85D\uC744 \uAD6C\uBD84\uD558\uAE30 \uC704\uD574 \uBCF4\uC870 \uBC30\uACBD\uC0C9\uC774 \uC785\uD600\uC9C4 \uCEE8\uD14C\uC774\uB108",
        tokenBindings: {
          background: "--atom-palette-gray-50",
          borderColor: "--atom-palette-gray-300",
          textColor: "--atom-palette-gray-900",
          borderRadius: "--atom-radius-xl",
          paddingX: "--atom-space-8",
          paddingY: "--atom-space-6"
        }
      },
      {
        id: "compact",
        name: "\uBAA8\uBC14\uC77C\xB7\uB0B4\uB85C\uC6B0 \uCEE8\uD14C\uC774\uB108 (Compact Focused)",
        description: "\uACB0\uC81C/\uB85C\uADF8\uC778 \uB4F1 \uB2E8\uC77C \uD0DC\uC2A4\uD06C \uC9D1\uC911\uC744 \uC704\uD55C \uCEF4\uD329\uD2B8 \uB108\uBE44 \uCEE8\uD14C\uC774\uB108",
        tokenBindings: {
          background: "--atom-palette-white",
          borderColor: "--atom-palette-blue-200",
          textColor: "--atom-palette-gray-900",
          borderRadius: "--atom-radius-md",
          paddingX: "--atom-space-4",
          paddingY: "--atom-space-4"
        }
      }
    ]
  },
  // 30. Layout & Stack (Layout)
  {
    id: "layout",
    name: "Layout & Stack (\uB808\uC774\uC544\uC6C3 & \uC2A4\uD0DD)",
    category: "Layout",
    description: "\uC694\uC18C \uAC04 \uC77C\uC815\uD55C \uAC04\uACA9(Gap)\uACFC \uB2E4\uB2E8 \uADF8\uB9AC\uB4DC, \uC571 \uC258 \uBC30\uCE58\uB97C \uC81C\uC5B4\uD558\uB294 \uAD6C\uC870\uC801 \uB808\uC774\uC544\uC6C3 \uD504\uB9AC\uBBF8\uD2F0\uBE0C",
    properties: [
      { key: "background", label: "\uC140 \uBC30\uACBD\uC0C9 (Background)", category: "color", defaultPaletteId: "--atom-palette-gray-50" },
      { key: "borderColor", label: "\uAC00\uC774\uB4DC \uD14C\uB450\uB9AC (Border Color)", category: "color", defaultPaletteId: "--atom-palette-gray-200" },
      { key: "textColor", label: "\uB77C\uBCA8 \uC0C9\uC0C1 (Text Color)", category: "color", defaultPaletteId: "--atom-palette-gray-800" },
      { key: "gap", label: "\uC544\uC774\uD15C \uAC04\uACA9 (Gap Spacing)", category: "spacing", defaultPaletteId: "--atom-space-4" },
      { key: "padding", label: "\uCEE8\uD14C\uC774\uB108 \uD328\uB529 (Padding)", category: "spacing", defaultPaletteId: "--atom-space-4" },
      { key: "borderRadius", label: "\uC140 \uBAA8\uC11C\uB9AC \uACE1\uB960 (Radius)", category: "radius", defaultPaletteId: "--atom-radius-md" }
    ],
    variables: [
      {
        id: "balanced",
        name: "\uD45C\uC900 \uADE0\uD615 \uAC04\uACA9 (Balanced Stack)",
        description: "16px \uAE30\uBCF8 \uAC04\uACA9\uC73C\uB85C \uCE74\uB4DC\uC640 \uC785\uB825 \uD544\uB4DC\uB97C \uC815\uAC08\uD558\uAC8C \uBC30\uCE58\uD558\uB294 \uD45C\uC900 \uC2A4\uD0DD",
        tokenBindings: {
          background: "--atom-palette-gray-50",
          borderColor: "--atom-palette-gray-200",
          textColor: "--atom-palette-gray-800",
          gap: "--atom-space-4",
          padding: "--atom-space-4",
          borderRadius: "--atom-radius-md"
        }
      },
      {
        id: "dense",
        name: "\uACE0\uBC00\uB3C4 \uCEF4\uD329\uD2B8 (Dense Grid)",
        description: "8px \uC870\uBC00\uD55C \uAC04\uACA9\uC73C\uB85C \uB300\uB7C9 \uC815\uBCF4\uB97C \uC555\uCD95 \uBC30\uCE58\uD558\uB294 \uC5B4\uB4DC\uBBFC \uADF8\uB9AC\uB4DC \uB808\uC774\uC544\uC6C3",
        tokenBindings: {
          background: "--atom-palette-white",
          borderColor: "--atom-palette-gray-300",
          textColor: "--atom-palette-gray-900",
          gap: "--atom-space-2",
          padding: "--atom-space-3",
          borderRadius: "--atom-radius-sm"
        }
      },
      {
        id: "spacious",
        name: "\uC5EC\uC720\uB85C\uC6B4 \uC139\uC158 (Spacious Editorial)",
        description: "24px \uC774\uC0C1\uC758 \uB109\uB109\uD55C \uC5EC\uBC31\uC73C\uB85C \uCF58\uD150\uCE20 \uBAB0\uC785\uB3C4\uB97C \uB192\uC774\uB294 \uB79C\uB529\xB7\uC1FC\uCF00\uC774\uC2A4 \uB808\uC774\uC544\uC6C3",
        tokenBindings: {
          background: "--atom-palette-blue-50",
          borderColor: "--atom-palette-blue-200",
          textColor: "--atom-palette-gray-900",
          gap: "--atom-space-6",
          padding: "--atom-space-6",
          borderRadius: "--atom-radius-lg"
        }
      }
    ]
  },
  // 31. Tree View (Data)
  {
    id: "tree",
    name: "Tree View (\uD2B8\uB9AC \uBDF0)",
    category: "Data",
    description: "\uACC4\uCE35\uD615 \uD3F4\uB354\xB7\uD30C\uC77C\xB7\uCE74\uD14C\uACE0\uB9AC \uB178\uB4DC\uB97C \uC811\uACE0 \uD3BC\uCE58\uBA70 \uD0D0\uC0C9\uD558\uB294 \uC778\uD130\uB799\uD2F0\uBE0C \uD2B8\uB9AC \uCEF4\uD3EC\uB10C\uD2B8",
    properties: [
      { key: "background", label: "\uD328\uB110 \uBC30\uACBD\uC0C9 (Background)", category: "color", defaultPaletteId: "--atom-palette-white" },
      { key: "borderColor", label: "\uD328\uB110 \uD14C\uB450\uB9AC (Border Color)", category: "color", defaultPaletteId: "--atom-palette-gray-200" },
      { key: "textColor", label: "\uAE30\uBCF8 \uB178\uB4DC \uD14D\uC2A4\uD2B8 (Text Color)", category: "color", defaultPaletteId: "--atom-palette-gray-800" },
      { key: "activeBackground", label: "\uC120\uD0DD \uB178\uB4DC \uBC30\uACBD (Selected BG)", category: "color", defaultPaletteId: "--atom-palette-blue-50" },
      { key: "activeText", label: "\uC120\uD0DD \uB178\uB4DC \uD14D\uC2A4\uD2B8 (Selected Text)", category: "color", defaultPaletteId: "--atom-color-primary" },
      { key: "borderRadius", label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-md" },
      { key: "padding", label: "\uCEE8\uD14C\uC774\uB108 \uD328\uB529 (Padding)", category: "spacing", defaultPaletteId: "--atom-space-3" }
    ],
    variables: [
      {
        id: "explorer",
        name: "\uD30C\uC77C \uD0D0\uC0C9\uAE30 \uD2B8\uB9AC (File Explorer)",
        description: "\uC88C\uCE21 \uD328\uB110\uC5D0 \uBC30\uCE58\uB418\uC5B4 \uC18C\uC2A4 \uCF54\uB4DC\uB098 \uB514\uC790\uC778 \uD1A0\uD070 \uACC4\uCE35\uC744 \uD0D0\uC0C9\uD558\uB294 \uAE30\uBCF8 \uD2B8\uB9AC",
        tokenBindings: {
          background: "--atom-palette-white",
          borderColor: "--atom-palette-gray-200",
          textColor: "--atom-palette-gray-800",
          activeBackground: "--atom-palette-blue-50",
          activeText: "--atom-color-primary",
          borderRadius: "--atom-radius-md",
          padding: "--atom-space-3"
        }
      },
      {
        id: "dark-sidebar",
        name: "\uB2E4\uD06C \uCF58\uC194 \uD2B8\uB9AC (Dark Console Tree)",
        description: "\uAC1C\uBC1C\uC790 IDE \uBC0F \uC778\uD504\uB77C \uAD00\uB9AC \uB3C4\uAD6C\uC5D0 \uC5B4\uC6B8\uB9AC\uB294 \uB2E4\uD06C \uC11C\uD53C\uC2A4 \uD2B8\uB9AC",
        tokenBindings: {
          background: "--atom-palette-gray-900",
          borderColor: "--atom-palette-gray-800",
          textColor: "--atom-palette-gray-200",
          activeBackground: "--atom-palette-blue-600",
          activeText: "--atom-palette-white",
          borderRadius: "--atom-radius-md",
          padding: "--atom-space-3"
        }
      }
    ]
  },
  // 32. TokenSelect (Form)
  {
    id: "token-select",
    name: "TokenSelect (\uD1A0\uD070 \uAC80\uC0C9 \uB4DC\uB86D\uB2E4\uC6B4)",
    category: "Form",
    description: "\uB514\uC790\uC778 \uD1A0\uD070\uBA85, CSS \uBCC0\uC218 ID, \uCEEC\uB7EC \uC2A4\uC640\uCE58 \uBC0F \uACC4\uC5F4 \uD544\uD130\uB97C \uC2E4\uC2DC\uAC04 \uAC80\uC0C9\xB7\uC120\uD0DD\uD558\uB294 \uC804\uBB38 \uC140\uB809\uD2B8 \uCEF4\uD3EC\uB10C\uD2B8",
    properties: [
      { key: "background", label: "\uD2B8\uB9AC\uAC70 \uBC30\uACBD\uC0C9 (Background)", category: "color", defaultPaletteId: "--atom-palette-white" },
      { key: "borderColor", label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)", category: "color", defaultPaletteId: "--atom-palette-gray-300" },
      { key: "textColor", label: "\uD14D\uC2A4\uD2B8 \uC0C9\uC0C1 (Text Color)", category: "color", defaultPaletteId: "--atom-palette-gray-900" },
      { key: "focusBorderColor", label: "\uC5F4\uB9BC/\uD3EC\uCEE4\uC2A4 \uBCF4\uB354 (Focus Border)", category: "color", defaultPaletteId: "--atom-color-primary" },
      { key: "borderRadius", label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-sm" },
      { key: "paddingX", label: "\uC88C\uC6B0 \uD328\uB529 (Padding X)", category: "spacing", defaultPaletteId: "--atom-space-2-5" }
    ],
    variables: [
      {
        id: "primary",
        name: "\uD45C\uC900 \uD1A0\uD070 \uAC80\uC0C9 (Primary Token Picker)",
        description: "\uC778\uC2A4\uD399\uD130\uC640 \uD14C\uB9C8 \uB9E4\uB2C8\uC800\uC5D0\uC11C \uCEEC\uB7EC/\uC0AC\uC774\uC988/\uACE1\uB960 \uD1A0\uD070\uC744 \uC989\uC2DC \uAC80\uC0C9\uD574 \uBC14\uC778\uB529",
        variableRole: "primary",
        tokenBindings: {
          background: "--atom-palette-white",
          borderColor: "--atom-palette-gray-300",
          textColor: "--atom-palette-gray-900",
          focusBorderColor: "--atom-color-primary",
          borderRadius: "--atom-radius-sm",
          paddingX: "--atom-space-2-5"
        }
      },
      {
        id: "subtle-surface",
        name: "\uC11C\uD53C\uC2A4 \uBCF4\uC870 \uC140\uB809\uD2B8 (Subtle Filled Picker)",
        description: "\uC5F0\uD55C \uD68C\uC0C9 \uBC30\uACBD\uC73C\uB85C \uD3FC \uC601\uC5ED\uACFC \uC870\uD654\uB86D\uAC8C \uC5B4\uC6B0\uB7EC\uC9C0\uB294 \uD1A0\uD070 \uC140\uB809\uD2B8",
        variableRole: "secondary",
        tokenBindings: {
          background: "--atom-palette-gray-50",
          borderColor: "--atom-palette-gray-200",
          textColor: "--atom-palette-gray-800",
          focusBorderColor: "--atom-color-primary",
          borderRadius: "--atom-radius-md",
          paddingX: "--atom-space-3"
        }
      }
    ]
  },
  // 33. Alert (Feedback)
  {
    id: "alert",
    name: "Alert (\uC54C\uB9BC \uCF5C\uC544\uC6C3)",
    category: "Feedback",
    description: "\uD654\uBA74 \uC778\uB77C\uC778 \uC601\uC5ED\uC5D0 \uC815\uBCF4, \uC131\uACF5, \uACBD\uACE0, \uC704\uD5D8 \uBA54\uC2DC\uC9C0\uB97C \uAD6C\uC870\uD654\uD558\uC5EC \uAC15\uC870 \uD45C\uC2DC\uD558\uB294 \uC54C\uB9BC \uBC30\uB108",
    properties: [
      { key: "background", label: "\uCF5C\uC544\uC6C3 \uBC30\uACBD\uC0C9 (Background)", category: "color", defaultPaletteId: "--atom-palette-blue-50" },
      { key: "borderColor", label: "\uD14C\uB450\uB9AC \uC0C9\uC0C1 (Border Color)", category: "color", defaultPaletteId: "--atom-palette-blue-200" },
      { key: "textColor", label: "\uBCF8\uBB38 \uD14D\uC2A4\uD2B8 (Text Color)", category: "color", defaultPaletteId: "--atom-palette-gray-900" },
      { key: "iconColor", label: "\uC544\uC774\uCF58 \uAC15\uC870\uC0C9 (Icon Color)", category: "color", defaultPaletteId: "--atom-color-primary" },
      { key: "borderRadius", label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-md" },
      { key: "padding", label: "\uB0B4\uBD80 \uD328\uB529 (Padding)", category: "spacing", defaultPaletteId: "--atom-space-4" }
    ],
    variables: [
      {
        id: "info",
        name: "\uC548\uB0B4 \uCF5C\uC544\uC6C3 (Info Alert)",
        description: "\uC5C5\uB370\uC774\uD2B8 \uACF5\uC9C0, \uAC00\uC774\uB4DC \uD301 \uB4F1 \uC77C\uBC18 \uC815\uBCF4\uB97C \uC804\uB2EC\uD558\uB294 \uBE14\uB8E8 \uD1A4 \uC54C\uB9BC",
        variableRole: "info",
        tokenBindings: {
          background: "--atom-palette-blue-50",
          borderColor: "--atom-palette-blue-200",
          textColor: "--atom-palette-gray-900",
          iconColor: "--atom-color-primary",
          borderRadius: "--atom-radius-md",
          padding: "--atom-space-4"
        }
      },
      {
        id: "success",
        name: "\uC131\uACF5 \uD655\uC778 (Success Alert)",
        description: "\uC800\uC7A5, \uBC30\uD3EC, \uC778\uC99D \uC644\uB8CC \uC0C1\uD0DC\uB97C \uC54C\uB9AC\uB294 \uC5D0\uBA54\uB784\uB4DC \uCF5C\uC544\uC6C3",
        variableRole: "success",
        tokenBindings: {
          background: "--atom-palette-emerald-50",
          borderColor: "--atom-palette-emerald-200",
          textColor: "--atom-palette-gray-900",
          iconColor: "--atom-color-success",
          borderRadius: "--atom-radius-md",
          padding: "--atom-space-4"
        }
      },
      {
        id: "warning",
        name: "\uC8FC\uC758 \uACBD\uACE0 (Warning Alert)",
        description: "\uB9CC\uB8CC \uC784\uBC15, \uBE44\uAD8C\uC7A5 \uC635\uC158 \uB4F1 \uC0AC\uC804 \uC8FC\uC758\uB97C \uD658\uAE30\uD558\uB294 \uC570\uBC84 \uCF5C\uC544\uC6C3",
        variableRole: "warning",
        tokenBindings: {
          background: "--atom-palette-amber-50",
          borderColor: "--atom-palette-amber-200",
          textColor: "--atom-palette-gray-900",
          iconColor: "--atom-color-warning",
          borderRadius: "--atom-radius-md",
          padding: "--atom-space-4"
        }
      },
      {
        id: "destructive",
        name: "\uC704\uD5D8 \uC624\uB958 (Destructive Alert)",
        description: "\uAD8C\uD55C \uCC28\uB2E8, \uAC80\uC99D \uC2E4\uD328 \uB4F1 \uC989\uAC01\uC801 \uB300\uC751\uC774 \uD544\uC694\uD55C \uB85C\uC988 \uB808\uB4DC \uCF5C\uC544\uC6C3",
        variableRole: "danger",
        tokenBindings: {
          background: "--atom-palette-rose-50",
          borderColor: "--atom-palette-rose-200",
          textColor: "--atom-palette-gray-900",
          iconColor: "--atom-color-danger",
          borderRadius: "--atom-radius-md",
          padding: "--atom-space-4"
        }
      }
    ]
  },
  // 34. Sheet (Feedback)
  {
    id: "sheet",
    name: "Sheet (\uBC14\uD140\uC2DC\uD2B8 & \uB4DC\uB85C\uC5B4)",
    category: "Feedback",
    description: "\uD654\uBA74 \uD558\uB2E8\uC774\uB098 \uCE21\uBA74\uC5D0\uC11C \uBD80\uB4DC\uB7FD\uAC8C \uC2AC\uB77C\uC774\uB4DC\uB418\uC5B4 \uD544\uD130\xB7\uC0C1\uC138\xB7\uD655\uC778 \uD50C\uB85C\uC6B0\uB97C \uC81C\uACF5\uD558\uB294 \uC624\uBC84\uB808\uC774 \uC2DC\uD2B8",
    properties: [
      { key: "background", label: "\uC2DC\uD2B8 \uBC30\uACBD\uC0C9 (Background)", category: "color", defaultPaletteId: "--atom-palette-white" },
      { key: "borderColor", label: "\uACBD\uACC4\uC120 \uC0C9\uC0C1 (Border Color)", category: "color", defaultPaletteId: "--atom-palette-gray-200" },
      { key: "textColor", label: "\uBCF8\uBB38 \uD14D\uC2A4\uD2B8 (Text Color)", category: "color", defaultPaletteId: "--atom-palette-gray-900" },
      { key: "headerBackground", label: "\uC0C1\uB2E8 \uD5E4\uB354 \uBC30\uACBD (Header BG)", category: "color", defaultPaletteId: "--atom-palette-gray-50" },
      { key: "borderRadius", label: "\uBAA8\uC11C\uB9AC \uACE1\uB960 (Border Radius)", category: "radius", defaultPaletteId: "--atom-radius-xl" },
      { key: "padding", label: "\uB0B4\uBD80 \uD328\uB529 (Padding)", category: "spacing", defaultPaletteId: "--atom-space-4" }
    ],
    variables: [
      {
        id: "bottom-action",
        name: "\uBAA8\uBC14\uC77C \uBC14\uD140 \uC2DC\uD2B8 (Bottom Action Sheet)",
        description: "\uBAA8\uBC14\uC77C \uD558\uB2E8\uC5D0\uC11C \uC62C\uB77C\uC640 \uBE60\uB978 \uC120\uD0DD\uACFC \uD655\uC778 \uC561\uC158\uC744 \uC81C\uACF5\uD558\uB294 \uB465\uADFC \uBC14\uD140\uC2DC\uD2B8",
        tokenBindings: {
          background: "--atom-palette-white",
          borderColor: "--atom-palette-gray-200",
          textColor: "--atom-palette-gray-900",
          headerBackground: "--atom-palette-gray-50",
          borderRadius: "--atom-radius-xl",
          padding: "--atom-space-4"
        }
      },
      {
        id: "side-detail",
        name: "\uCE21\uBA74 \uC0C1\uC138 \uB4DC\uB85C\uC5B4 (Side Detail Sheet)",
        description: "\uC6B0\uCE21\uC5D0\uC11C \uC5F4\uB824 \uBAA9\uB85D\uC744 \uAC00\uB9AC\uC9C0 \uC54A\uACE0 \uC138\uBD80 \uC815\uBCF4\uB97C \uC218\uC815\uD558\uB294 \uC0AC\uC774\uB4DC \uC2DC\uD2B8",
        tokenBindings: {
          background: "--atom-palette-white",
          borderColor: "--atom-palette-gray-300",
          textColor: "--atom-palette-gray-900",
          headerBackground: "--atom-palette-gray-50",
          borderRadius: "--atom-radius-lg",
          padding: "--atom-space-5"
        }
      }
    ]
  }
];
var AI_COMPONENT_SUBMISSION_TEMPLATE = {
  id: "rating-chip",
  name: "Rating Chip (\uBCC4\uC810 \uD3C9\uAC00 \uCE69)",
  category: "Feedback",
  description: "\uC0AC\uC6A9\uC790\uC758 \uD3C9\uC810, \uB9AC\uBDF0 \uC810\uC218, \uC2E0\uB8B0 \uB4F1\uAE09\uC744 Type\xB7Variable\xB7Status \uAD6C\uC870\uB85C \uD45C\uC2DC\uD558\uB294 \uD3C9\uAC00 \uBC30\uC9C0",
  types: [
    {
      id: "soft",
      name: "Soft (\uC5F0\uD55C \uD2F4\uD2B8\uD615)",
      description: "\uC740\uC740\uD55C \uC2DC\uB9E8\uD2F1 \uBC30\uACBD \uC704\uC5D0 \uBCC4\uC810\uACFC \uC810\uC218\uB97C \uD45C\uC2DC\uD558\uB294 \uAE30\uBCF8 \uC678\uD615",
      whenToUse: "\uC0C1\uD488 \uCE74\uB4DC, \uB9AC\uC2A4\uD2B8 \uD589, \uC694\uC57D \uD5E4\uB354\uC5D0\uC11C \uC2DC\uAC01\uC801 \uBD80\uB2F4 \uC5C6\uC774 \uC810\uC218\uB97C \uB178\uCD9C\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    },
    {
      id: "solid",
      name: "Solid (\uACE0\uB300\uBE44 \uCC44\uC6C0\uD615)",
      description: "\uC120\uBA85\uD55C \uAC15\uC870 \uBC30\uACBD\uC73C\uB85C \uCD94\uCC9C\xB7\uC6B0\uC218 \uB4F1\uAE09\uC744 \uB3CB\uBCF4\uC774\uAC8C \uD558\uB294 \uC678\uD615",
      whenToUse: "\uC5D0\uB514\uD130 \uCD94\uCC9C, \uBCA0\uC2A4\uD2B8\uC140\uB7EC \uB4F1 \uCD5C\uC6B0\uC120 \uAC15\uC870\uAC00 \uD544\uC694\uD55C \uC601\uC5ED\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    },
    {
      id: "outlined",
      name: "Outlined (\uC678\uACFD\uC120\uD615)",
      description: "\uD22C\uBA85 \uBC30\uACBD\uACFC 1px \uC2DC\uB9E8\uD2F1 \uBCF4\uB354\uB85C \uC815\uB3C8\uB41C \uC678\uD615",
      whenToUse: "\uC774\uBBF8 \uBC30\uACBD\uC0C9\uC774 \uAE54\uB9B0 \uCE74\uB4DC \uC704\uC5D0\uC11C \uACBD\uACC4\uB97C \uC120\uBA85\uD788 \uBD84\uB9AC\uD560 \uB54C \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    }
  ],
  variables: [
    {
      id: "primary",
      name: "\uAE30\uBCF8 \uBE0C\uB79C\uB4DC \uD3C9\uC810 (Primary)",
      description: "\uBE0C\uB79C\uB4DC \uD504\uB77C\uC774\uBA38\uB9AC \uD1A0\uD070 \uAE30\uBC18 \uAE30\uBCF8 \uD3C9\uC810 \uD45C\uC2DC",
      variableRole: "primary",
      tokenBindings: {
        background: "--atom-color-primary-subtle",
        textColor: "--atom-color-primary",
        borderColor: "--atom-color-primary",
        borderRadius: "--atom-radius-full",
        paddingX: "--atom-space-3",
        paddingY: "--atom-space-1"
      }
    },
    {
      id: "warning",
      name: "\uACE8\uB4DC \uBCC4\uC810 \uAC15\uC870 (Warning / Star)",
      description: "\uBCC4\uC810 \uBC0F \uC8FC\uC758 \uD658\uAE30\uC5D0 \uC0AC\uC6A9\uD558\uB294 \uC570\uBC84/\uACE8\uB4DC \uC2DC\uB9E8\uD2F1 \uD1A0\uD070 \uC870\uD569",
      variableRole: "warning",
      tokenBindings: {
        background: "--atom-palette-amber-50",
        textColor: "--atom-palette-amber-700",
        borderColor: "--atom-palette-amber-300",
        borderRadius: "--atom-radius-full",
        paddingX: "--atom-space-3",
        paddingY: "--atom-space-1"
      }
    }
  ],
  supportedStatuses: ["default", "hover", "active", "focus", "disabled"],
  docs: {
    useCases: ["\uC0C1\uD488 \uBAA9\uB85D \uBCC4\uC810 \uBC43\uC9C0", "\uC804\uBB38\uAC00 \uC2E0\uB8B0\uB3C4 \uC694\uC57D \uD5E4\uB354", "AI \uC751\uB2F5 \uD488\uC9C8 \uD53C\uB4DC\uBC31 \uC810\uC218 \uD45C\uC2DC"],
    usagePatterns: [
      "Type(soft/solid/outlined)\uC73C\uB85C \uC2DC\uAC01\uC801 \uBB34\uAC8C\uAC10\uC744 \uC120\uD0DD\uD558\uACE0 Variable(primary/warning)\uB85C \uC758\uBBF8\uB97C \uBD80\uC5EC\uD569\uB2C8\uB2E4."
    ]
  }
};
function buildAiComponentSubmissionPrompt(componentRequest = "\uC0C8 UI \uCEF4\uD3EC\uB10C\uD2B8") {
  return `\uC544\uB798 AtomSystem \uC2A4\uD0A4\uB9C8(JSON) \uD615\uC2DD\uC5D0 \uB9DE\uCDB0 "${componentRequest}" \uCEF4\uD3EC\uB10C\uD2B8\uB97C \uC124\uACC4\uD574\uC918.
\uADDC\uCE59:
1. \uBC18\uB4DC\uC2DC [Type (\uC678\uD615 \uC591\uC2DD) \xB7 Variable (\uC2DC\uC2A4\uD15C \uC0C9\uC0C1/\uC635\uC158) \xB7 Status (default/hover/active/focus/disabled)] 3\uB300 \uC544\uD0A4\uD14D\uCC98\uB97C \uBAA8\uB450 \uD3EC\uD568\uD560 \uAC83.
2. tokenBindings \uAC12\uC5D0\uB294 \uBC18\uB4DC\uC2DC '--atom-'\uB85C \uC2DC\uC791\uD558\uB294 \uC2DC\uB9E8\uD2F1/\uD314\uB808\uD2B8 CSS \uBCC0\uC218 ID\uB9CC \uC0AC\uC6A9\uD560 \uAC83 (HEX \uD558\uB4DC\uCF54\uB529 \uAE08\uC9C0).
3. componentCode\uB97C \uD3EC\uD568\uD560 \uACBD\uC6B0 '@/components/ui' \uCEF4\uD3EC\uB10C\uD2B8\uC640 \uC2DC\uB9E8\uD2F1 CSS \uBCC0\uC218(var(--atom-...))\uB9CC \uC0AC\uC6A9\uD558\uACE0 \uC6D0\uC2DC <button>/<input>/<select>/<table> \uD0DC\uADF8 \uBC0F \uC784\uC758 HEX \uCEEC\uB7EC\uB97C \uC4F0\uC9C0 \uB9D0 \uAC83.
4. \uC81C\uCD9C \uC591\uC2DD(JSON Only):
\`\`\`json
${JSON.stringify(AI_COMPONENT_SUBMISSION_TEMPLATE, null, 2)}
\`\`\`
\uC704 JSON\uC744 \uC644\uC131\uD55C \uB4A4 AtomSystem \uB85C\uCEEC \uC2A4\uD29C\uB514\uC624(+ AI \uC81C\uCD9C) \uB610\uB294 'npx atomsystem submit <file.atom.json>'\uC73C\uB85C \uB4F1\uB85D\uD558\uBA74 components/ui/, tokens/studio.registry.json, tokens/token.json, css/atom-ui.css\uC5D0 \uC790\uB3D9 \uBC18\uC601\uB429\uB2C8\uB2E4.`;
}

// lib/tokens/ComponentTokens.ts
var DEFAULT_STATUS_BEHAVIORS = {
  default: { behavior: "\uD45C\uC900 background \uBC0F border \uD1A0\uD070 \uC801\uC6A9" },
  hover: { behavior: "hoverBackground \uD1A0\uD070 \uC801\uC6A9, cursor: pointer" },
  active: { behavior: "scale-[0.97] \uC555\uCD95 \uC560\uB2C8\uBA54\uC774\uC158 \uBC0F \uC9C4\uD55C \uC0C9\uC0C1 \uD53C\uB4DC\uBC31" },
  focus: { behavior: "outline 2px solid primary, outline-offset 2px" },
  disabled: { behavior: "opacity 40%, cursor: not-allowed" },
  loading: { behavior: "\uC2A4\uD53C\uB108 \uC778\uB514\uCF00\uC774\uD130 \uD68C\uC804, pointer-events: none" }
};
var ComponentTokenLayer = class {
  constructor(raw, palette, theme, resolver) {
    this.raw = raw;
    this.palette = palette;
    this.theme = theme;
    this.resolver = resolver;
  }
  ids() {
    return Object.keys(this.raw);
  }
  get(componentId) {
    return this.raw[componentId];
  }
  resolveBinding(componentId, variableId, propKey) {
    const binding = this.raw[componentId]?.variables?.[variableId]?.tokens?.[propKey];
    if (!binding) return void 0;
    const targetVariable = binding.targetVariable || this.resolver.getVariableByPath(binding.$value) || "";
    const resolvedValue = this.resolver.resolveValue(binding.$value) || binding.resolvedValue || "";
    const chain = this.resolver.resolveChain(binding.$value);
    return {
      alias: binding.$value,
      targetVariable,
      resolvedValue,
      chain
    };
  }
  toStudioComponents() {
    const result = [];
    for (const [compId, node] of Object.entries(this.raw || {})) {
      const variables = Object.entries(node.variables || {}).map(
        ([varId, vNode]) => {
          const tokenBindings = {};
          for (const [propKey, binding] of Object.entries(vNode.tokens || {})) {
            tokenBindings[propKey] = binding.targetVariable || this.resolver.getVariableByPath(binding.$value) || this.resolver.resolveValue(binding.$value);
          }
          const role = vNode.variableRole || vNode.variable?.role;
          return {
            id: varId,
            name: vNode.name || varId,
            ...vNode.$description ? { description: vNode.$description } : {},
            ...role ? { variableRole: role } : {},
            ...vNode.supportedStatuses ? { supportedStatuses: vNode.supportedStatuses } : {},
            tokenBindings
          };
        }
      );
      result.push({
        id: compId,
        name: node.name || compId,
        category: node.category || "Form",
        description: node.$description || "",
        ...node.types ? { types: node.types } : {},
        ...node.typeGuide ? { typeGuide: node.typeGuide } : {},
        ...node.supportedStatuses ? { supportedStatuses: node.supportedStatuses } : {},
        properties: node.properties || [],
        variables,
        ...node.sourceFile ? { sourceFile: node.sourceFile } : {},
        ...node.autoDiscovered !== void 0 ? { autoDiscovered: node.autoDiscovered } : {},
        ...node.customCss ? { customCss: node.customCss } : {},
        ...node.docs ? { docs: node.docs } : {}
      });
    }
    return result;
  }
  static fromStudioComponents(components, resolver) {
    const map = {};
    for (const comp of components) {
      const resolvedTypes = getComponentTypes(comp.id, comp.types);
      const variables = {};
      for (const v of comp.variables || []) {
        const tokens = {};
        for (const [propKey, paletteOrStatusId] of Object.entries(v.tokenBindings || {})) {
          const alias = resolver.toAliasByVariable(paletteOrStatusId);
          tokens[propKey] = {
            $value: alias,
            targetVariable: paletteOrStatusId
          };
        }
        const typeSpec = resolveTypeSpec(comp.id, v.id, v.name);
        const role = v.variableRole || resolveVariableRole(v.id);
        variables[v.id] = {
          name: v.name,
          $description: v.description || "",
          ...v.variableRole ? { variableRole: v.variableRole } : {},
          type: {
            id: typeSpec.id,
            name: typeSpec.name,
            whenToUse: typeSpec.whenToUse
          },
          variable: {
            role,
            label: SEMANTIC_VARIABLE_DICTIONARY[role]?.label || role,
            meaning: SEMANTIC_VARIABLE_DICTIONARY[role]?.meaning || ""
          },
          statuses: { ...DEFAULT_STATUS_BEHAVIORS },
          ...v.supportedStatuses ? { supportedStatuses: v.supportedStatuses } : {},
          tokens
        };
      }
      map[comp.id] = {
        name: comp.name,
        category: comp.category,
        $description: comp.description,
        ...comp.sourceFile ? { sourceFile: comp.sourceFile } : {},
        ...comp.autoDiscovered !== void 0 ? { autoDiscovered: comp.autoDiscovered } : {},
        ...comp.customCss ? { customCss: comp.customCss } : {},
        ...comp.typeGuide ? { typeGuide: comp.typeGuide } : {},
        ...comp.docs ? { docs: comp.docs } : {},
        ...comp.supportedStatuses ? { supportedStatuses: comp.supportedStatuses } : {},
        properties: comp.properties,
        types: resolvedTypes.map((tp) => ({
          id: tp.id,
          name: tp.name,
          ...tp.description ? { description: tp.description } : {},
          whenToUse: tp.whenToUse,
          ...tp.whenToUseEn ? { whenToUseEn: tp.whenToUseEn } : {},
          ...tp.antiPattern ? { antiPattern: tp.antiPattern } : {},
          ...tp.visualTraits ? { visualTraits: tp.visualTraits } : {}
        })),
        variables
      };
    }
    return map;
  }
};

// lib/tokens/PaletteTokens.ts
function stripVarPrefix(id, prefixes) {
  for (const prefix of prefixes) {
    if (id.startsWith(prefix)) {
      return id.slice(prefix.length);
    }
  }
  return id.replace(/^--atom-/, "").replace(/^--/, "");
}
function inferColorFamily(id) {
  const match = id.match(/^--atom-palette-([a-z0-9]+)-/i);
  if (match) return match[1].toLowerCase();
  if (id === "--atom-palette-white" || id === "--atom-palette-black") return "neutral";
  return "custom";
}
function parsePxNumber(val) {
  const m = String(val).trim().match(/^(-?\d+(?:\.\d+)?)px$/);
  return m ? Number(m[1]) : void 0;
}
function toPaletteVariable(leaf, category, fallbackId) {
  return {
    id: leaf.variable || fallbackId,
    name: leaf.name || leaf.$description || fallbackId,
    category,
    value: leaf.$value,
    ...leaf.family ? { family: leaf.family } : {},
    ...leaf.cdnUrl ? { cdnUrl: leaf.cdnUrl } : {},
    ...leaf.$description ? { description: leaf.$description } : {}
  };
}
var PaletteTokenLayer = class {
  constructor(raw, resolver) {
    this.raw = raw;
    this.resolver = resolver;
  }
  getColor(family, step) {
    return this.raw.color?.[family]?.[String(step)];
  }
  getColorValue(family, step) {
    return this.getColor(family, step)?.$value;
  }
  getSpacing(key) {
    return this.raw.spacing?.[key];
  }
  getRadius(key) {
    return this.raw.radius?.[key];
  }
  getShadow(key) {
    return this.raw.shadow?.[key];
  }
  getTypography(group, key) {
    return this.raw.typography?.[group]?.[key];
  }
  getLayout(group, key) {
    return this.raw.layout?.[group]?.[key];
  }
  byVariable(cssVar) {
    const path2 = this.resolver.getPathByVariable(cssVar);
    if (!path2 || !path2.startsWith("palette.")) return void 0;
    return this.resolver.getNode(path2);
  }
  getPathForVariable(cssVar) {
    const path2 = this.resolver.getPathByVariable(cssVar);
    return path2 && path2.startsWith("palette.") ? path2 : void 0;
  }
  /**
   * Reconstructs the flat `PaletteVariable[]` array expected by Studio UI & repositories.
   */
  toPaletteVariables(statusTokens) {
    const result = [];
    if (statusTokens && statusTokens.length > 0) {
      for (const st of statusTokens) {
        result.push({
          id: st.id,
          name: st.name,
          category: "status",
          family: "status",
          value: `var(${st.paletteId})`,
          description: st.description
        });
      }
    }
    for (const [family, group] of Object.entries(this.raw.color || {})) {
      for (const [step, leaf] of Object.entries(group || {})) {
        result.push(
          toPaletteVariable(
            { ...leaf, family: leaf.family || family },
            "color",
            `--atom-palette-${family}-${step}`
          )
        );
      }
    }
    for (const [key, leaf] of Object.entries(this.raw.spacing || {})) {
      result.push(toPaletteVariable(leaf, "spacing", `--atom-space-${key}`));
    }
    for (const [key, leaf] of Object.entries(this.raw.size || {})) {
      result.push(toPaletteVariable(leaf, "size", `--atom-size-${key}`));
    }
    for (const [key, leaf] of Object.entries(this.raw.radius || {})) {
      result.push(toPaletteVariable(leaf, "radius", `--atom-radius-${key}`));
    }
    for (const [key, leaf] of Object.entries(this.raw.typography?.font || {})) {
      result.push(
        toPaletteVariable({ ...leaf, family: leaf.family || "font-family" }, "typography", `--atom-font-${key}`)
      );
    }
    for (const [key, leaf] of Object.entries(this.raw.typography?.size || {})) {
      result.push(toPaletteVariable(leaf, "typography", `--atom-typography-${key}`));
    }
    for (const [key, leaf] of Object.entries(this.raw.typography?.weight || {})) {
      result.push(toPaletteVariable(leaf, "typography", `--atom-font-weight-${key}`));
    }
    return result;
  }
  /**
   * Builds a structured `PaletteTokenTree` from Studio's `PaletteVariable[]` list,
   * preserving shadow, layout, and composite typography scale nodes from `basePalette`.
   */
  static fromPaletteVariables(vars, basePalette) {
    const tree = {
      color: {},
      spacing: {},
      radius: {},
      shadow: basePalette?.shadow ? { ...basePalette.shadow } : {},
      typography: {
        font: {},
        size: {},
        weight: {},
        ...basePalette?.typography?.scale ? { scale: basePalette.typography.scale } : {}
      },
      layout: basePalette?.layout ? {
        container: { ...basePalette.layout.container || {} },
        gutter: { ...basePalette.layout.gutter || {} },
        gap: { ...basePalette.layout.gap || {} }
      } : { container: {}, gutter: {}, gap: {} }
    };
    for (const p of vars) {
      if (p.category === "status") {
        continue;
      }
      if (p.category === "color") {
        const family = (p.family || inferColorFamily(p.id)).toLowerCase();
        const key = stripVarPrefix(p.id, [`--atom-palette-${family}-`, "--atom-palette-"]);
        if (!tree.color[family]) tree.color[family] = {};
        tree.color[family][key] = {
          $value: p.value,
          $type: "color",
          $description: p.description || p.name,
          name: p.name,
          family,
          variable: p.id
        };
        continue;
      }
      if (p.category === "spacing") {
        const key = stripVarPrefix(p.id, ["--atom-space-", "--atom-spacing-"]);
        const px = parsePxNumber(p.value);
        tree.spacing[key] = {
          $value: p.value,
          $type: "dimension",
          $description: p.description || p.name,
          name: p.name,
          variable: p.id,
          ...px !== void 0 ? { px } : {}
        };
        continue;
      }
      if (p.category === "size") {
        if (!tree.size) tree.size = {};
        const key = stripVarPrefix(p.id, ["--atom-size-"]);
        tree.size[key] = {
          $value: p.value,
          $type: "dimension",
          $description: p.description || p.name,
          name: p.name,
          variable: p.id
        };
        continue;
      }
      if (p.category === "radius") {
        const key = stripVarPrefix(p.id, ["--atom-radius-"]);
        tree.radius[key] = {
          $value: p.value,
          $type: "dimension",
          $description: p.description || p.name,
          name: p.name,
          variable: p.id
        };
        continue;
      }
      if (p.category === "typography") {
        const isFontFamily = p.family === "font-family" || p.id.includes("font-sans") || p.id.includes("font-mono");
        if (isFontFamily) {
          const key = stripVarPrefix(p.id, ["--atom-font-"]);
          tree.typography.font[key] = {
            $value: p.value,
            $type: "fontFamily",
            $description: p.description || p.name,
            name: p.name,
            family: "font-family",
            variable: p.id,
            ...p.cdnUrl ? { cdnUrl: p.cdnUrl } : {}
          };
        } else if (p.id.includes("weight")) {
          const key = stripVarPrefix(p.id, ["--atom-font-weight-"]);
          tree.typography.weight[key] = {
            $value: p.value,
            $type: "fontWeight",
            $description: p.description || p.name,
            name: p.name,
            variable: p.id
          };
        } else {
          const key = stripVarPrefix(p.id, ["--atom-typography-", "--atom-font-size-"]);
          tree.typography.size[key] = {
            $value: p.value,
            $type: "dimension",
            $description: p.description || p.name,
            name: p.name,
            variable: p.id
          };
        }
      }
    }
    return tree;
  }
};

// lib/tokens/ThemeTokens.ts
var STATUS_KEYS = [
  "primary",
  "secondary",
  "success",
  "danger",
  "warning"
];
var THEME_TOKEN_KEYS = [
  "primary",
  "primaryHover",
  "primaryLight",
  "secondary",
  "secondaryHover",
  "secondaryLight",
  "bgPrimary",
  "bgSecondary",
  "textPrimary",
  "textSecondary",
  "textMuted",
  "borderSubtle",
  "borderStrong",
  "statusSuccess",
  "statusDanger",
  "statusWarning"
];
function isSemanticStatusGroup(val) {
  return Boolean(
    val && typeof val === "object" && "$value" in val && "variable" in val && "hover" in val && "subtle" in val
  );
}
var ThemeTokenLayer = class {
  constructor(raw, palette, resolver) {
    this.raw = raw;
    this.palette = palette;
    this.resolver = resolver;
  }
  get activeThemeId() {
    return this.raw.activeThemeId || "ocean-blue";
  }
  getSemanticStatus(key) {
    const entry = this.raw.semantic?.[key];
    const node = isSemanticStatusGroup(entry) ? entry : void 0;
    return {
      node,
      value: node ? this.resolver.resolveValue(node.$value) : "",
      hoverValue: node?.hover ? this.resolver.resolveValue(node.hover.$value) : "",
      subtleValue: node?.subtle ? this.resolver.resolveValue(node.subtle.$value) : ""
    };
  }
  getSemanticGroup(group) {
    const candidate = this.raw.semantic?.[group];
    if (!candidate || isSemanticStatusGroup(candidate)) return {};
    return candidate;
  }
  toStatusTokens() {
    const result = [];
    for (const key of STATUS_KEYS) {
      const node = this.raw.semantic?.[key];
      if (!isSemanticStatusGroup(node)) continue;
      result.push({
        id: node.variable,
        key,
        name: node.name || key,
        description: node.$description || "",
        paletteId: this.resolver.getVariableByPath(node.$value) || this.resolver.stripAlias(node.$value),
        hoverPaletteId: this.resolver.getVariableByPath(node.hover.$value) || this.resolver.stripAlias(node.hover.$value),
        subtlePaletteId: this.resolver.getVariableByPath(node.subtle.$value) || this.resolver.stripAlias(node.subtle.$value)
      });
    }
    return result;
  }
  getPreset(themeId) {
    const preset = this.raw.presets?.[themeId];
    return preset ? this.hydratePreset(preset) : void 0;
  }
  getActiveTheme() {
    return this.getPreset(this.activeThemeId) || this.toStudioThemes()[0];
  }
  toStudioThemes() {
    return Object.values(this.raw.presets || {}).map((preset) => this.hydratePreset(preset));
  }
  hydratePreset(preset) {
    const paletteBindings = {};
    const resolvedColors = {};
    for (const key of THEME_TOKEN_KEYS) {
      const leaf = preset.tokens?.[key];
      if (!leaf) continue;
      const targetVar = leaf.targetVariable || this.resolver.getVariableByPath(leaf.$value);
      if (targetVar && targetVar.startsWith("--")) {
        paletteBindings[key] = targetVar;
      }
      resolvedColors[key] = this.resolver.resolveValue(leaf.$value);
    }
    const brandColor = this.resolver.resolveValue(preset.brandColor);
    const borderRadius = this.resolver.resolveValue(preset.borderRadius);
    const fontFamily = preset.fontFamily ? this.resolver.resolveValue(preset.fontFamily) : void 0;
    return {
      id: preset.id,
      name: preset.name,
      description: preset.description,
      mode: preset.mode,
      category: preset.category,
      brandColor: brandColor || resolvedColors.primary || "var(--accent-primary)",
      borderRadius: borderRadius || "8px",
      ...fontFamily ? { fontFamily } : {},
      ...preset.isCustom ? { isCustom: true } : {},
      ...Object.keys(paletteBindings).length > 0 ? { paletteBindings } : {},
      colors: resolvedColors
    };
  }
  static fromStudioState(params) {
    const { activeThemeId, statusTokens, palette, resolver, themes, baseTheme } = params;
    const semantic = {
      primary: baseTheme?.semantic?.primary,
      secondary: baseTheme?.semantic?.secondary,
      success: baseTheme?.semantic?.success,
      danger: baseTheme?.semantic?.danger,
      warning: baseTheme?.semantic?.warning,
      ...baseTheme?.semantic?.surface ? { surface: baseTheme.semantic.surface } : {},
      ...baseTheme?.semantic?.text ? { text: baseTheme.semantic.text } : {},
      ...baseTheme?.semantic?.border ? { border: baseTheme.semantic.border } : {}
    };
    for (const st of statusTokens) {
      semantic[st.key] = {
        $value: resolver.toAliasByVariable(st.paletteId),
        $type: "color",
        $description: st.description,
        name: st.name,
        variable: st.id,
        hover: {
          $value: resolver.toAliasByVariable(st.hoverPaletteId),
          $type: "color",
          $description: `${st.name} hover state`,
          variable: `${st.id}-hover`
        },
        subtle: {
          $value: resolver.toAliasByVariable(st.subtlePaletteId),
          $type: "color",
          $description: `${st.name} subtle surface`,
          variable: `${st.id}-subtle`
        }
      };
    }
    const radiusEntries = Object.entries(palette.raw.radius || {});
    const resolveRadiusAlias = (radiusValue) => {
      const matched = radiusEntries.find(([, leaf]) => leaf.$value === radiusValue);
      return matched ? `{palette.radius.${matched[0]}}` : radiusValue;
    };
    let presets = {};
    if (themes && themes.length > 0) {
      for (const th of themes) {
        const tokens = {};
        for (const key of THEME_TOKEN_KEYS) {
          const boundVar = th.paletteBindings?.[key];
          const colorVal = th.colors?.[key];
          if (!boundVar && !colorVal) continue;
          const alias = boundVar ? resolver.toAliasByVariable(boundVar) : void 0;
          tokens[key] = {
            $value: alias || colorVal,
            ...boundVar ? { targetVariable: boundVar } : {}
          };
        }
        const primaryAlias = th.paletteBindings?.primary ? resolver.toAliasByVariable(th.paletteBindings.primary) : void 0;
        const brandResolved = primaryAlias ? resolver.resolveValue(primaryAlias) : void 0;
        const brandRef = primaryAlias && brandResolved?.toLowerCase() === th.brandColor?.toLowerCase() ? primaryAlias : th.brandColor;
        presets[th.id] = {
          id: th.id,
          name: th.name,
          description: th.description,
          mode: th.mode,
          category: th.category,
          brandColor: brandRef,
          borderRadius: resolveRadiusAlias(th.borderRadius),
          ...th.fontFamily ? { fontFamily: th.fontFamily } : {},
          ...th.isCustom ? { isCustom: true } : {},
          tokens
        };
      }
    } else if (baseTheme?.presets) {
      presets = { ...baseTheme.presets };
    }
    return {
      activeThemeId: activeThemeId || baseTheme?.activeThemeId || "ocean-blue",
      semantic,
      presets
    };
  }
};

// lib/tokens/TokenReferenceResolver.ts
var ALIAS_PATTERN = /^\{([^}]+)\}$/;
var SKIP_LEAF_KEYS = /* @__PURE__ */ new Set([
  "$value",
  "$type",
  "$description",
  "variable",
  "name",
  "family",
  "cdnUrl",
  "px",
  "fontSizeLabel",
  "weightLabel",
  "sample",
  "targetVariable"
]);
var TokenReferenceResolver = class {
  constructor(doc) {
    this.doc = doc;
    this.pathIndex = /* @__PURE__ */ new Map();
    this.variableIndex = /* @__PURE__ */ new Map();
    this.orderedEntries = [];
    if (doc.palette) {
      this.indexSubtree(doc.palette, "palette");
    }
    if (doc.theme?.semantic) {
      this.indexSubtree(doc.theme.semantic, "theme.semantic");
    }
  }
  indexSubtree(node, currentPath) {
    if (!node || typeof node !== "object" || Array.isArray(node)) return;
    const record = node;
    if (typeof record.$value === "string") {
      const leaf = record;
      this.pathIndex.set(currentPath, leaf);
      this.orderedEntries.push({ path: currentPath, node: leaf });
      if (typeof leaf.variable === "string" && leaf.variable.trim()) {
        this.variableIndex.set(leaf.variable.trim(), currentPath);
      }
    }
    for (const [key, child] of Object.entries(record)) {
      if (SKIP_LEAF_KEYS.has(key) || key.startsWith("$")) continue;
      if (child && typeof child === "object") {
        const nextPath = currentPath ? `${currentPath}.${key}` : key;
        this.indexSubtree(child, nextPath);
      }
    }
  }
  isAlias(value) {
    return typeof value === "string" && ALIAS_PATTERN.test(value.trim());
  }
  stripAlias(aliasOrPath) {
    const trimmed = aliasOrPath.trim();
    const match = trimmed.match(ALIAS_PATTERN);
    return match ? match[1].trim() : trimmed;
  }
  getNode(dotPathOrCssVar) {
    const key = this.stripAlias(dotPathOrCssVar);
    if (this.pathIndex.has(key)) {
      return this.pathIndex.get(key);
    }
    const mappedPath = this.variableIndex.get(key);
    return mappedPath ? this.pathIndex.get(mappedPath) : void 0;
  }
  getPathByVariable(cssVar) {
    return this.variableIndex.get(cssVar.trim());
  }
  getVariableByPath(dotPathOrAlias) {
    const clean = this.stripAlias(dotPathOrAlias);
    if (clean.startsWith("--")) return clean;
    return this.pathIndex.get(clean)?.variable;
  }
  toAliasByVariable(cssVarOrAlias) {
    const trimmed = cssVarOrAlias.trim();
    if (!trimmed) return trimmed;
    if (this.isAlias(trimmed)) {
      const inner = this.stripAlias(trimmed);
      if (inner.startsWith("--")) {
        const mapped = this.variableIndex.get(inner);
        return mapped ? `{${mapped}}` : trimmed;
      }
      return `{${inner}}`;
    }
    const foundPath = this.variableIndex.get(trimmed);
    return foundPath ? `{${foundPath}}` : trimmed;
  }
  getAllEntries() {
    return this.orderedEntries;
  }
  resolveChain(refOrPath, maxDepth = 10) {
    const chain = [];
    const visited = /* @__PURE__ */ new Set();
    let current = refOrPath.trim();
    for (let depth = 0; depth < maxDepth; depth++) {
      if (!current) break;
      const lookupKey = this.isAlias(current) ? this.stripAlias(current) : current;
      const node = this.getNode(lookupKey);
      if (!node) break;
      const canonicalPath = this.variableIndex.get(lookupKey) || lookupKey;
      if (visited.has(canonicalPath)) break;
      visited.add(canonicalPath);
      chain.push({
        path: canonicalPath,
        alias: `{${canonicalPath}}`,
        variable: node.variable,
        value: node.$value
      });
      if (!this.isAlias(node.$value)) {
        break;
      }
      current = node.$value;
    }
    return chain;
  }
  resolveValue(refOrValue, maxDepth = 10) {
    const trimmed = (refOrValue || "").trim();
    if (!trimmed) return "";
    const visited = /* @__PURE__ */ new Set();
    let current = trimmed;
    for (let depth = 0; depth < maxDepth; depth++) {
      const isDirectPath = !this.isAlias(current) && this.pathIndex.has(current);
      if (!this.isAlias(current) && !current.startsWith("--") && !isDirectPath) {
        return current;
      }
      const key = this.stripAlias(current);
      const canonical = this.variableIndex.get(key) || key;
      if (visited.has(canonical)) {
        return current;
      }
      visited.add(canonical);
      const node = this.getNode(canonical);
      if (!node) {
        return current;
      }
      current = node.$value;
    }
    return current;
  }
  /**
   * Resolves an alias or CSS variable to a browser-usable `var(--...)` expression
   * when the referenced token declares a CSS variable, falling back to raw concrete value.
   */
  resolveCssReference(refOrValue) {
    const trimmed = (refOrValue || "").trim();
    if (!trimmed) return "";
    if (this.isAlias(trimmed)) {
      const targetNode = this.getNode(trimmed);
      if (targetNode?.variable) {
        return `var(${targetNode.variable})`;
      }
      const resolved = this.resolveValue(trimmed);
      if (resolved.startsWith("--")) return `var(${resolved})`;
      return resolved;
    }
    if (trimmed.startsWith("--")) {
      return `var(${trimmed})`;
    }
    return trimmed;
  }
  /**
   * Audits all `{...}` references across Palette scale, Theme, and Component layers.
   */
  findUnresolvedAliases() {
    const issues = [];
    const check = (location, candidate) => {
      if (typeof candidate === "string" && this.isAlias(candidate)) {
        if (!this.getNode(candidate)) {
          issues.push({ location, alias: candidate });
        }
      }
    };
    if (this.doc.palette?.typography?.scale) {
      for (const [k, scaleNode] of Object.entries(this.doc.palette.typography.scale)) {
        check(`palette.typography.scale.${k}.$value.fontSize`, scaleNode.$value?.fontSize);
        check(`palette.typography.scale.${k}.$value.fontWeight`, scaleNode.$value?.fontWeight);
      }
    }
    if (this.doc.theme?.semantic) {
      for (const [key, entry] of Object.entries(this.doc.theme.semantic)) {
        if (!entry || typeof entry !== "object") continue;
        if ("$value" in entry) {
          const g = entry;
          check(`theme.semantic.${key}.$value`, g.$value);
          if (g.hover) check(`theme.semantic.${key}.hover.$value`, g.hover.$value);
          if (g.subtle) check(`theme.semantic.${key}.subtle.$value`, g.subtle.$value);
        } else {
          for (const [subKey, leaf] of Object.entries(entry)) {
            check(`theme.semantic.${key}.${subKey}.$value`, leaf?.$value);
          }
        }
      }
    }
    if (this.doc.theme?.presets) {
      for (const [presetId, preset] of Object.entries(this.doc.theme.presets)) {
        check(`theme.presets.${presetId}.brandColor`, preset.brandColor);
        check(`theme.presets.${presetId}.borderRadius`, preset.borderRadius);
        check(`theme.presets.${presetId}.fontFamily`, preset.fontFamily);
        for (const [tKey, leaf] of Object.entries(preset.tokens || {})) {
          check(`theme.presets.${presetId}.tokens.${tKey}.$value`, leaf?.$value);
        }
      }
    }
    if (this.doc.components) {
      for (const [compId, comp] of Object.entries(this.doc.components)) {
        for (const [varId, v] of Object.entries(comp.variables || {})) {
          for (const [propKey, binding] of Object.entries(v.tokens || {})) {
            check(`components.${compId}.variables.${varId}.tokens.${propKey}.$value`, binding?.$value);
          }
        }
      }
    }
    return issues;
  }
};

// lib/tokens/AtomTokenSystem.ts
function isUnifiedTokensDocument(val) {
  if (!val || typeof val !== "object") return false;
  const candidate = val;
  return Boolean(
    candidate.palette && typeof candidate.palette === "object" && "color" in candidate.palette && "spacing" in candidate.palette && "radius" in candidate.palette && candidate.theme && typeof candidate.theme === "object" && "semantic" in candidate.theme && "presets" in candidate.theme && candidate.components && typeof candidate.components === "object"
  );
}
var AtomTokenSystem = class _AtomTokenSystem {
  constructor(document2) {
    this.document = document2;
    this.resolver = new TokenReferenceResolver(document2);
    this.palette = new PaletteTokenLayer(document2.palette, this.resolver);
    this.theme = new ThemeTokenLayer(document2.theme, this.palette, this.resolver);
    this.components = new ComponentTokenLayer(
      document2.components,
      this.palette,
      this.theme,
      this.resolver
    );
  }
  static fromDocument(doc) {
    return new _AtomTokenSystem(doc);
  }
  static fromStudioRegistry(registry, options) {
    const paletteTree = PaletteTokenLayer.fromPaletteVariables(
      registry.paletteVariables || [],
      options?.baseDocument?.palette
    );
    const paletteResolver = new TokenReferenceResolver({ palette: paletteTree });
    const tempPaletteLayer = new PaletteTokenLayer(paletteTree, paletteResolver);
    const themeTree = ThemeTokenLayer.fromStudioState({
      activeThemeId: registry.activeThemeId || "ocean-blue",
      statusTokens: registry.statusTokens || [],
      palette: tempPaletteLayer,
      resolver: paletteResolver,
      themes: options?.themes || registry.themes,
      baseTheme: options?.baseDocument?.theme
    });
    const fullResolver = new TokenReferenceResolver({
      palette: paletteTree,
      theme: themeTree
    });
    const componentsTree = ComponentTokenLayer.fromStudioComponents(
      registry.components || [],
      fullResolver
    );
    const brand = registry.brand || options?.baseDocument?.brand;
    const unifiedDoc = {
      $schema: "https://design-tokens.github.io/community-group/format/",
      registrySchema: registry.$schema || options?.baseDocument?.registrySchema || "https://system.atomground.com/schemas/studio-registry.schema.json",
      name: options?.baseDocument?.name || "AtomDesignToken System",
      version: registry.version || options?.baseDocument?.version || "0.14.2",
      updatedAt: registry.updatedAt || (/* @__PURE__ */ new Date()).toISOString(),
      ...brand ? { brand } : {},
      palette: paletteTree,
      theme: themeTree,
      components: componentsTree
    };
    return new _AtomTokenSystem(unifiedDoc);
  }
  resolve(refOrPath) {
    return this.resolver.resolveValue(refOrPath);
  }
  resolveChain(refOrPath) {
    return this.resolver.resolveChain(refOrPath);
  }
  toDocument() {
    return this.document;
  }
  toJson(pretty = true) {
    return JSON.stringify(this.document, null, pretty ? 2 : 0);
  }
  toRegistry() {
    const statusTokens = this.theme.toStatusTokens();
    const paletteVariables = this.palette.toPaletteVariables(statusTokens);
    const components = this.components.toStudioComponents();
    const themes = this.theme.toStudioThemes();
    return {
      $schema: this.document.registrySchema || "https://system.atomground.com/schemas/studio-registry.schema.json",
      version: this.document.version || "0.14.2",
      updatedAt: this.document.updatedAt || (/* @__PURE__ */ new Date()).toISOString(),
      activeThemeId: this.theme.activeThemeId,
      statusTokens,
      paletteVariables,
      components,
      ...themes.length > 0 ? { themes } : {}
    };
  }
};

// lib/tokens/index.ts
var UNIFIED_TOKENS_DOCUMENT = tokens_default;
var atomTokens = AtomTokenSystem.fromDocument(
  UNIFIED_TOKENS_DOCUMENT
);
var paletteTokens = atomTokens.palette;
var themeTokens = atomTokens.theme;
var componentTokens = atomTokens.components;
var tokenResolver = atomTokens.resolver;

// lib/data/tokens.ts
var BRAND_THEME_IDS = ["ocean-blue", "warm-orange", "violet-tech", "emerald-eco"];
var BRAND_PRESETS = (() => {
  const allThemes = atomTokens.theme.toStudioThemes();
  const picked = BRAND_THEME_IDS.map((id) => allThemes.find((t) => t.id === id)).filter(
    (t) => Boolean(t)
  );
  const source = picked.length > 0 ? picked : allThemes.slice(0, 4);
  return source.map((t) => ({
    id: t.id,
    name: t.name,
    brandColor: t.brandColor,
    radius: t.borderRadius,
    description: t.description
  }));
})();
function toSemanticColorEntry(leaf, category, fallbackName, fallbackVar) {
  if (!leaf) return null;
  return {
    name: leaf.name || fallbackName,
    variable: leaf.variable || fallbackVar,
    value: atomTokens.resolve(leaf.$value),
    description: leaf.$description || "",
    category
  };
}
function appendStatusTriplet(list, node, category, labels) {
  if (!node) return;
  const base = toSemanticColorEntry(node, category, labels.base, node.variable);
  const hover = toSemanticColorEntry(node.hover, category, labels.hover, `${node.variable}-hover`);
  const subtle = toSemanticColorEntry(node.subtle, category, labels.subtle, `${node.variable}-subtle`);
  if (base) list.push(base);
  if (hover) list.push(hover);
  if (subtle) list.push(subtle);
}
var BASE_COLOR_TOKENS = (() => {
  const sem = atomTokens.theme.raw.semantic;
  const list = [];
  appendStatusTriplet(list, sem.primary, "brand", {
    base: "Primary Accent",
    hover: "Primary Hover",
    subtle: "Primary Subtle / Light"
  });
  const appendGroup = (group, category, prefix) => {
    if (!group) return;
    for (const [k, leaf] of Object.entries(group)) {
      const entry = toSemanticColorEntry(leaf, category, `${prefix} ${k}`, `--atom-${category}-${k}`);
      if (entry) list.push(entry);
    }
  };
  appendGroup(sem.surface, "surface", "Background");
  appendGroup(sem.text, "text", "Text");
  appendGroup(sem.border, "border", "Border");
  appendStatusTriplet(list, sem.success, "status", {
    base: "Status Success",
    hover: "Status Success Hover",
    subtle: "Status Success Subtle"
  });
  appendStatusTriplet(list, sem.danger, "status", {
    base: "Status Danger / Destructive",
    hover: "Status Danger Hover",
    subtle: "Status Danger Subtle"
  });
  appendStatusTriplet(list, sem.warning, "status", {
    base: "Status Warning",
    hover: "Status Warning Hover",
    subtle: "Status Warning Subtle"
  });
  if (sem.success) {
    list.push({
      name: "Legacy Status Success",
      variable: "--atom-status-success",
      value: `var(${sem.success.variable})`,
      description: "\uAE30\uC874 \uD638\uD658\uC6A9 \uC0C1\uD0DC \uD1A0\uD070 (Success)",
      category: "status"
    });
  }
  if (sem.danger) {
    list.push({
      name: "Legacy Status Danger",
      variable: "--atom-status-danger",
      value: `var(${sem.danger.variable})`,
      description: "\uAE30\uC874 \uD638\uD658\uC6A9 \uC0C1\uD0DC \uD1A0\uD070 (Danger)",
      category: "status"
    });
  }
  if (sem.warning) {
    list.push({
      name: "Legacy Status Warning",
      variable: "--atom-status-warning",
      value: `var(${sem.warning.variable})`,
      description: "\uAE30\uC874 \uD638\uD658\uC6A9 \uC0C1\uD0DC \uD1A0\uD070 (Warning)",
      category: "status"
    });
  }
  return list;
})();
function formatFontSizeLabel(rawOrRef, presetLabel) {
  const resolved = atomTokens.resolve(rawOrRef);
  if (presetLabel && presetLabel.startsWith(resolved)) {
    return presetLabel;
  }
  const pxMatch = resolved.match(/^(\d+(?:\.\d+)?)px$/);
  if (pxMatch) {
    const px = Number(pxMatch[1]);
    const rem = Number((px / 16).toFixed(4));
    return `${resolved} (${rem}rem)`;
  }
  return presetLabel || resolved;
}
var TYPOGRAPHY_TOKENS = Object.entries(
  atomTokens.palette.raw.typography?.scale || {}
).map(([key, node]) => ({
  name: node.name || key,
  variable: node.variable || `--atom-font-${key}`,
  fontSize: formatFontSizeLabel(node.$value.fontSize, node.fontSizeLabel),
  lineHeight: node.$value.lineHeight,
  weight: node.weightLabel || atomTokens.resolve(node.$value.fontWeight),
  sample: node.sample
}));
var RADIUS_TOKENS = Object.entries(atomTokens.palette.raw.radius || {}).map(
  ([key, leaf]) => ({
    name: leaf.name || key,
    variable: leaf.variable || `--atom-radius-${key}`,
    value: leaf.$value,
    description: leaf.$description || ""
  })
);
var SPACING_TOKENS = Object.entries(atomTokens.palette.raw.spacing || {}).map(
  ([key, leaf]) => {
    const pxMatch = leaf.$value.match(/^(\d+(?:\.\d+)?)px$/);
    return {
      name: leaf.name || `Space ${key}`,
      variable: leaf.variable || `--atom-space-${key}`,
      value: leaf.$value,
      px: leaf.px ?? (pxMatch ? Number(pxMatch[1]) : 0)
    };
  }
);
var SHADOW_TOKENS = Object.entries(atomTokens.palette.raw.shadow || {}).map(
  ([key, leaf]) => ({
    name: leaf.name || key,
    variable: leaf.variable || `--atom-shadow-${key}`,
    value: leaf.$value,
    description: leaf.$description || ""
  })
);
var LAYOUT_TOKENS = (() => {
  const layout = atomTokens.palette.raw.layout;
  const list = [];
  const pushGroup = (group, type) => {
    if (!group) return;
    for (const [key, leaf] of Object.entries(group)) {
      list.push({
        name: leaf.name || key,
        variable: leaf.variable || `--atom-layout-${key}`,
        value: leaf.$value,
        description: leaf.$description || "",
        type
      });
    }
  };
  pushGroup(layout?.container, "container");
  pushGroup(layout?.gutter, "gutter");
  pushGroup(layout?.gap, "gap");
  return list;
})();

// lib/data/components.ts
var GALLERY_COMPONENTS = [
  {
    id: "layout-spacing",
    name: "\uB808\uC774\uC544\uC6C3 & \uAC04\uACA9 (Layout & Spacing)",
    category: "foundation",
    source: "W3C DTCG 8-Point Grid",
    description: "8-Point \uBC30\uC218 \uAE30\uBC18 \uC77C\uAD00\uB41C Spacing \uC2A4\uCF00\uC77C\uACFC Container, Stack, Grid \uB808\uC774\uC544\uC6C3 \uAE30\uBCF8 \uADDC\uACA9",
    callout: {
      type: "tip",
      title: "8-Point \uADF8\uB9AC\uB4DC \uAC04\uACA9 \uC2DC\uC2A4\uD15C",
      text: "\uBAA8\uB4E0 \uCEF4\uD3EC\uB10C\uD2B8\uC758 \uD328\uB529, \uB9C8\uC9C4, \uC544\uC774\uD15C \uAC04\uACA9(gap)\uC740 8px\uC758 \uBC30\uC218(4px, 8px, 12px, 16px, 24px, 32px \uB4F1)\uB85C \uC815\uC758\uB41C CSS \uD1A0\uD070\uC744 \uC0AC\uC6A9\uD558\uC5EC \uC778\uC9C0 \uC77C\uAD00\uC131\uC744 \uC720\uC9C0\uD569\uB2C8\uB2E4."
    },
    useCases: [
      "\uBAA8\uB4E0 \uCEF4\uD3EC\uB10C\uD2B8\uC758 \uD328\uB529(Padding) \uBC0F \uB9C8\uC9C4(Margin) \uD45C\uC900\uD654 (space-1: 4px ~ space-16: 64px)",
      "\uC218\uD3C9/\uC218\uC9C1 \uC694\uC18C \uBC30\uCE58 \uC2DC Stack\uACFC Flex Gap \uC77C\uAD00\uC131 \uD655\uBCF4",
      "\uBC18\uC751\uD615 \uD654\uBA74 \uBD84\uD560\uC744 \uC704\uD55C Container \uCD5C\uB300 \uB108\uBE44 \uBC0F Grid \uC5F4 \uAC04\uACA9(Gutter) \uD1B5\uC77C",
      "\uCE74\uB4DC, \uBAA8\uB2EC \uB4F1 \uD45C\uBA74 \uCEF4\uD3EC\uB10C\uD2B8 \uB0B4\uBD80\uC758 \uC77C\uAD00\uB41C \uC5EC\uBC31 \uC870\uC131"
    ],
    usagePatterns: [
      "\uC784\uC758\uC758 px \uD558\uB4DC\uCF54\uB529 \uB300\uC2E0 \uBC18\uB4DC\uC2DC CSS \uBCC0\uC218(var(--atom-space-*)) \uD1A0\uD070\uC744 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
      "\uBBF8\uC138 \uC870\uC815\uC740 4px(space-1), \uAE30\uBCF8 \uC694\uC18C \uAC04\uACA9\uC740 8px(space-2), \uCEF4\uD3EC\uB10C\uD2B8 \uADF8\uB8F9 \uAC04\uACA9\uC740 16px(space-4), \uC139\uC158 \uAC04\uACA9\uC740 24px(space-6) \uC774\uC0C1\uC744 \uAD8C\uC7A5\uD569\uB2C8\uB2E4.",
      "\uBAA8\uBC14\uC77C \uD658\uACBD\uC5D0\uC11C\uB294 \uD328\uB529\uC744 1\uB2E8\uACC4 \uCD95\uC18C\uD558\uC5EC \uBDF0\uD3EC\uD2B8 \uACF5\uAC04\uC744 \uCD5C\uC801\uD654\uD569\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: "\uBAA8\uB4E0 \uC694\uC18C \uAC04\uACA9\uC5D0 8\uC758 \uBC30\uC218 \uD1A0\uD070(8px, 16px, 24px, 32px)\uC744 \uC6B0\uC120 \uC801\uC6A9\uD569\uB2C8\uB2E4.",
        dont: "gap-[13px], p-[7px] \uB4F1 \uB514\uC790\uC778 \uC2DC\uC2A4\uD15C \uBC94\uC704\uB97C \uBC97\uC5B4\uB09C \uC784\uC758 \uC778\uB77C\uC778 \uAC12\uC744 \uC4F0\uC9C0 \uB9C8\uC138\uC694."
      },
      {
        do: "Stack \uCEF4\uD3EC\uB10C\uD2B8\uC758 gap \uC18D\uC131\uC744 \uD65C\uC6A9\uD558\uC5EC \uC790\uC2DD \uC694\uC18C \uAC04\uC758 \uADE0\uC77C\uD55C \uAC04\uACA9\uC744 \uC120\uC5B8\uD569\uB2C8\uB2E4.",
        dont: "\uC790\uC2DD \uC694\uC18C\uB9C8\uB2E4 \uAC01\uAC01 \uB2E4\uB978 margin-bottom\uC744 \uAC1C\uBCC4 \uBD80\uC5EC\uD558\uC5EC \uB808\uC774\uC544\uC6C3 \uD750\uB984\uC744 \uBCF5\uC7A1\uD558\uAC8C \uB9CC\uB4E4\uC9C0 \uB9C8\uC138\uC694."
      }
    ],
    relatedPatternIds: ["saas-dashboard", "developer-docs"],
    propsSpec: [
      { name: "gap", type: "string", defaultValue: "'var(--atom-space-4)'", description: "\uC694\uC18C \uAC04 \uAC04\uACA9 \uD1A0\uD070" },
      { name: "padding", type: "string", defaultValue: "'var(--atom-space-4)'", description: "\uCEE8\uD14C\uC774\uB108 \uB0B4\uBD80 \uD328\uB529 \uD1A0\uD070" },
      { name: "maxWidth", type: "string", defaultValue: "'1200px'", description: "\uBC18\uC751\uD615 \uCEE8\uD14C\uC774\uB108 \uCD5C\uB300 \uB108\uBE44" }
    ],
    htmlSnippet: `<!-- Layout & Spacing Tokens -->
<div style="display: flex; flex-direction: column; gap: var(--atom-space-4); padding: var(--atom-space-6);">
  <div style="padding: var(--atom-space-3); background: var(--atom-bg-secondary); border-radius: var(--atom-radius-md);">
    Space-3 (12px)
  </div>
  <div style="padding: var(--atom-space-4); background: var(--atom-bg-secondary); border-radius: var(--atom-radius-md);">
    Space-4 (16px)
  </div>
</div>`,
    reactSnippet: `import { Stack, Container } from '@/components/ui';

export function SpacingDemo() {
  return (
    <Container size="md">
      <Stack gap="4">
        <div className="p-3 bg-(--bg-secondary) rounded-(--radius)">Space-3 (12px)</div>
        <div className="p-4 bg-(--bg-secondary) rounded-(--radius)">Space-4 (16px)</div>
        <div className="p-6 bg-(--bg-secondary) rounded-(--radius)">Space-6 (24px)</div>
      </Stack>
    </Container>
  );
}`
  },
  {
    id: "color-status",
    name: "\uC0C9\uC0C1 & \uC0C1\uD0DC (Color & Status)",
    category: "foundation",
    source: "W3C DTCG Semantic Colors",
    description: "\uBE0C\uB79C\uB4DC Primary/Secondary\uC640 \uC2DC\uC2A4\uD15C \uC2DC\uB9E8\uD2F1 \uC0C1\uD0DC(Success, Warning, Destructive, Info) \uBC0F \uB2E4\uD06C\uBAA8\uB4DC \uB300\uC751 \uD45C\uBA74 \uC0C9\uC0C1",
    callout: {
      type: "tip",
      title: "\uAE30\uB2A5-\uC0C9\uC0C1 \uC2DC\uB9E8\uD2F1 1:1 \uB9E4\uD551",
      text: "\uC0C9\uC0C1\uC740 \uB2E8\uC21C \uC7A5\uC2DD\uC774 \uC544\uB2D9\uB2C8\uB2E4. \uBE0C\uB79C\uB4DC(Primary), \uC131\uACF5(Green), \uACBD\uACE0(Amber), \uC704\uD5D8(Red), \uC815\uBCF4(Blue)\uB85C \uC0AC\uC6A9\uC790\uC758 \uC778\uC9C0 \uBC18\uC751\uACFC \uC815\uD655\uD788 \uC77C\uCE58\uD558\uB3C4\uB85D \uB9E4\uD551\uB429\uB2C8\uB2E4."
    },
    useCases: [
      "\uBE0C\uB79C\uB4DC \uC544\uC774\uB374\uD2F0\uD2F0\uB97C \uC804\uB2EC\uD558\uB294 Primary CTA \uBC0F \uD0A4 \uC778\uD130\uB799\uC158 \uC694\uC18C",
      "\uC131\uACF5(Success/Green), \uACBD\uACE0(Warning/Orange), \uC704\uD5D8(Destructive/Red) \uC0C1\uD0DC \uD53C\uB4DC\uBC31 \uB9E4\uD551",
      "\uB77C\uC774\uD2B8/\uB2E4\uD06C \uBAA8\uB4DC \uC790\uB3D9 \uC804\uD658\uC744 \uC704\uD55C \uD45C\uBA74 \uBC30\uACBD(bg-primary, bg-secondary) \uBC0F \uD14D\uC2A4\uD2B8(text-primary, text-secondary) \uD1A0\uD070",
      "WCAG 2.1 AA \uAE30\uC900 4.5:1 \uC774\uC0C1\uC758 \uB192\uC740 \uB300\uBE44 \uAC00\uB3C5\uC131 \uBCF4\uC7A5"
    ],
    usagePatterns: [
      "\uD558\uB4DC\uCF54\uB529\uB41C hex \uCF54\uB4DC \uB300\uC2E0 \uC2DC\uB9E8\uD2F1 \uC758\uB3C4 \uD1A0\uD070(var(--atom-color-*), var(--atom-status-*))\uC744 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
      "\uD14D\uC2A4\uD2B8\uC640 \uBC30\uACBD\uC758 \uB300\uBE44\uB294 WCAG 2.1 AA \uAE30\uC900 4.5:1 \uC774\uC0C1\uC744 \uCDA9\uC871\uD558\uB294 \uD1A0\uD070 \uD398\uC5B4\uB9C1\uC744 \uB530\uB985\uB2C8\uB2E4.",
      "\uB2E4\uD06C\uBAA8\uB4DC \uC804\uD658 \uC2DC \uC6D0\uC2DC \uC0C9\uC0C1\uC744 \uBC14\uAFB8\uB294 \uB300\uC2E0 \uC2DC\uB9E8\uD2F1 CSS \uBCC0\uC218\uC758 \uB9E4\uD551\uAC12\uB9CC \uC790\uB3D9 \uC804\uD658\uB429\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: "\uC0AD\uC81C\uB098 \uD0C8\uD1F4 \uB4F1 \uD30C\uAD34\uC801 \uC704\uD5D8 \uC561\uC158\uC5D0\uB294 \uBC18\uB4DC\uC2DC Destructive \uC0C1\uD0DC \uC0C9\uC0C1\uC744 \uB9E4\uD551\uD569\uB2C8\uB2E4.",
        dont: "\uB2E8\uC21C \uAC15\uC870\uB098 \uC7A5\uC2DD\uC744 \uC704\uD574 \uBE68\uAC04\uC0C9(Destructive)\uC744 \uC77C\uBC18 UI\uC5D0 \uB0A8\uBC1C\uD558\uC9C0 \uB9C8\uC138\uC694."
      },
      {
        do: "\uD14D\uC2A4\uD2B8 \uC0C9\uC0C1\uC5D0\uB294 \uBC18\uB4DC\uC2DC var(--text-primary), var(--text-secondary)\uB97C \uC0AC\uC6A9\uD558\uC5EC \uB2E4\uD06C\uBAA8\uB4DC \uAC00\uB3C5\uC131\uC744 \uBCF4\uC7A5\uD569\uB2C8\uB2E4.",
        dont: "Tailwind text-black, text-gray-800 \uB4F1\uC744 \uD558\uB4DC\uCF54\uB529\uD558\uC5EC \uB2E4\uD06C\uBAA8\uB4DC\uC5D0\uC11C \uD14D\uC2A4\uD2B8\uAC00 \uC0AC\uB77C\uC9C0\uAC8C \uB9CC\uB4E4\uC9C0 \uB9C8\uC138\uC694."
      }
    ],
    relatedPatternIds: ["fintech-transfer", "ecommerce-checkout"],
    propsSpec: [
      { name: "color.brand.primary", type: "color", defaultValue: "var(--accent-primary)", description: "\uC8FC\uC694 \uD589\uB3D9 \uBE0C\uB79C\uB4DC \uC0C9\uC0C1" },
      { name: "color.status.success", type: "color", defaultValue: "#10b981", description: "\uAE0D\uC815/\uC644\uB8CC \uC0C1\uD0DC \uC0C9\uC0C1" },
      { name: "color.status.warning", type: "color", defaultValue: "#f59e0b", description: "\uC8FC\uC758/\uACBD\uACE0 \uC0C1\uD0DC \uC0C9\uC0C1" },
      { name: "color.status.danger", type: "color", defaultValue: "#ef4444", description: "\uC704\uD5D8/\uD30C\uAD34 \uC561\uC158 \uC0C9\uC0C1" }
    ],
    htmlSnippet: `<!-- Semantic Color Tokens -->
<div style="background-color: var(--atom-color-primary); color: #fff; padding: 12px; border-radius: 8px;">
  Brand Primary (var(--accent-primary))
</div>
<div style="background-color: var(--atom-status-success); color: #fff; padding: 12px; border-radius: 8px;">
  Success (#10b981)
</div>
<div style="background-color: var(--atom-status-danger); color: #fff; padding: 12px; border-radius: 8px;">
  Destructive (#ef4444)
</div>`,
    reactSnippet: `export function ColorStatusDemo() {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="p-3 bg-(--color-primary) text-white rounded">Brand Primary</div>
      <div className="p-3 bg-(--status-success) text-white rounded">Success</div>
      <div className="p-3 bg-(--status-warning) text-white rounded">Warning</div>
      <div className="p-3 bg-(--status-danger) text-white rounded">Destructive</div>
    </div>
  );
}`
  },
  {
    id: "typography",
    name: "\uD3F0\uD2B8 & \uD0C0\uC774\uD3EC\uADF8\uB798\uD53C (Font & Typography)",
    category: "foundation",
    source: "Swiss Modern Hierarchy",
    description: "\uAC00\uB3C5\uC131\uACFC \uC2DC\uAC01\uC801 \uC704\uACC4\uB97C \uBCF4\uC7A5\uD558\uB294 \uD45C\uC900 \uD0C0\uC774\uD3EC\uADF8\uB798\uD53C \uC2A4\uCF00\uC77C (Display, Heading, Body, Caption)",
    callout: {
      type: "tip",
      title: "\uC2A4\uC704\uC2A4 \uBAA8\uB354\uB2C8\uC998 \uD0C0\uC774\uD3EC\uADF8\uB798\uD53C \uC704\uACC4",
      text: "\uC815\uBCF4\uC758 \uC911\uC694\uB3C4\uC5D0 \uB530\uB77C Display > Heading 1~4 > Body 1~2 > Caption\uC73C\uB85C \uBA85\uD655\uD55C \uC2DC\uAC01\uC801 \uC0AC\uB2E4\uB9AC\uB97C \uD615\uC131\uD569\uB2C8\uB2E4. \uBAA8\uB4E0 \uC2A4\uCF00\uC77C\uC740 \uD3F0\uD2B8 \uD06C\uAE30, \uD589\uAC04, \uC790\uAC04, \uAD75\uAE30\uAC00 \uC77C\uCCB4\uD615\uC73C\uB85C \uC815\uBC00 \uD29C\uB2DD\uB418\uC5B4 \uC788\uC2B5\uB2C8\uB2E4."
    },
    useCases: [
      "\uD654\uBA74\uC758 \uCD5C\uC0C1\uB2E8 \uAC15\uC870\uB97C \uC704\uD55C Display \uBC0F Hero \uD0C0\uC774\uD2C0",
      "\uBB38\uC11C \uAD6C\uC870\uC640 \uC815\uBCF4 \uAD6C\uD68D\uC744 \uBA85\uD655\uD788 \uD558\uB294 \uACC4\uCE35\uD615 H1 ~ H4 \uC81C\uBAA9",
      "\uBCF8\uBB38 \uAC00\uB3C5\uC131\uC744 \uC704\uD55C Body-1 (14px) / Body-2 (16px)",
      "\uBA54\uD0C0\uB370\uC774\uD130, \uD0C0\uC784\uC2A4\uD0EC\uD504, \uBD80\uAC00 \uC124\uBA85\uC744 \uC704\uD55C Caption (12px)"
    ],
    usagePatterns: [
      "\uD14D\uC2A4\uD2B8 \uD06C\uAE30, \uD589\uAC04(line-height), \uAD75\uAE30(font-weight)\uAC00 \uBB36\uC778 \uBCF5\uD569 \uD1A0\uD070\uC744 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
      "\uBCF8\uBB38 \uAE30\uBCF8 \uD06C\uAE30\uB294 14px(var(--atom-font-body-1))\uC744 \uD45C\uC900\uC73C\uB85C \uC801\uC6A9\uD569\uB2C8\uB2E4.",
      "\uC81C\uBAA9\uACFC \uBCF8\uBB38 \uAC04\uC758 \uCDA9\uBD84\uD55C \uD589\uAC04(1.4~1.6)\uC744 \uC720\uC9C0\uD558\uC5EC \uAE34 \uAE00 \uC77D\uAE30 \uD53C\uB85C\uB3C4\uB97C \uB0AE\uCDA5\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: "\uC2DC\uAC01\uC801 \uC704\uACC4(H1 > H2 > Body > Caption)\uC5D0 \uB530\uB77C \uC62C\uBC14\uB978 \uC2DC\uB9E8\uD2F1 HTML \uD0DC\uADF8\uB97C \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
        dont: "\uBAA8\uBC14\uC77C\uC774\uB098 \uC881\uC740 \uACF5\uAC04\uC774\uB77C\uACE0 \uD574\uC11C 10px \uC774\uD558\uC758 \uADF9\uC18C \uD3F0\uD2B8\uB97C \uB0A8\uBC1C\uD558\uC9C0 \uB9C8\uC138\uC694."
      },
      {
        do: "\uC22B\uC790\uB098 \uB0A0\uC9DC, \uCF54\uB4DC \uB370\uC774\uD130\uB294 \uACE0\uC815\uD3ED(font-mono) \uB610\uB294 \uD45C\uC900 tabular-nums\uB97C \uC801\uC6A9\uD569\uB2C8\uB2E4.",
        dont: "\uD55C \uD654\uBA74\uC5D0 4\uAC1C \uC774\uC0C1\uC758 \uC11C\uB85C \uB2E4\uB978 \uD3F0\uD2B8 \uAD75\uAE30\uB97C \uC11E\uC5B4 \uC0B0\uB9CC\uD558\uAC8C \uB9CC\uB4E4\uC9C0 \uB9C8\uC138\uC694."
      }
    ],
    relatedPatternIds: ["developer-docs", "saas-dashboard"],
    propsSpec: [
      { name: "typography.font-display", type: "font", defaultValue: "36px / 1.2 / 700", description: "\uB300\uD615 \uB514\uC2A4\uD50C\uB808\uC774 \uD0C0\uC774\uD2C0" },
      { name: "typography.font-heading-1", type: "font", defaultValue: "24px / 1.3 / 700", description: "H1 \uBA54\uC778 \uC81C\uBAA9" },
      { name: "typography.font-heading-2", type: "font", defaultValue: "20px / 1.35 / 600", description: "H2 \uC139\uC158 \uC81C\uBAA9" },
      { name: "typography.font-body-1", type: "font", defaultValue: "14px / 1.5 / 400", description: "\uD45C\uC900 \uBCF8\uBB38 \uD14D\uC2A4\uD2B8 (14px)" },
      { name: "typography.font-caption-1", type: "font", defaultValue: "12px / 1.4 / 400", description: "\uCEA1\uC158 \uBC0F \uBD80\uAC00 \uBA54\uD0C0\uB370\uC774\uD130 (12px)" }
    ],
    htmlSnippet: `<!-- Typography Scale -->
<h1 style="font: var(--atom-font-heading-1); color: var(--atom-text-primary);">Heading 1 (24px)</h1>
<h2 style="font: var(--atom-font-heading-2); color: var(--atom-text-primary);">Heading 2 (20px)</h2>
<p style="font: var(--atom-font-body-1); color: var(--atom-text-secondary);">Body Text (14px)</p>
<span style="font: var(--atom-font-caption-1); color: var(--atom-text-muted);">Caption (12px)</span>`,
    reactSnippet: `export function TypographyDemo() {
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold text-(--text-primary)">Heading 1 (24px)</h1>
      <h2 className="text-xl font-semibold text-(--text-primary)">Heading 2 (20px)</h2>
      <p className="text-sm text-(--text-secondary) leading-relaxed">Body Text (14px)</p>
      <span className="text-xs text-(--text-muted)">Caption (12px)</span>
    </div>
  );
}`
  },
  {
    id: "button",
    name: "\uBC84\uD2BC (Button Variants)",
    category: "form",
    source: "shadcn + bootstrap",
    description: "3\uB2E8\uACC4 \uC2DC\uAC01\uC801 \uC704\uACC4(Primary, Secondary, Ghost/Icon)\uC640 \uC2DC\uC2A4\uD15C \uC2DC\uB9E8\uD2F1 \uC0C1\uD0DC(Brand, Success, Warning, Destructive)\uB97C \uACB0\uD569\uD55C \uC644\uC131\uD615 \uBC84\uD2BC \uD480\uC138\uD2B8",
    callout: {
      type: "tip",
      title: "\uBC84\uD2BC 3\uACC4\uCE35 \uC704\uACC4 & \uC2DC\uC2A4\uD15C \uC0C9\uC0C1 \uB9E4\uD551",
      text: "\uD55C \uD654\uBA74\uC5D0\uB294 \uB2E8 1\uAC1C\uC758 Primary(\uC8FC \uD589\uB3D9) \uBC84\uD2BC\uC744 \uB450\uACE0, \uBCF4\uC870 \uD589\uB3D9\uC740 Secondary/Outline, \uBD80\uAC00 \uC81C\uC5B4\uB294 Ghost \uB610\uB294 Icon-Only \uBC84\uD2BC\uC744 \uBC30\uCE58\uD558\uC138\uC694. \uC0C9\uC0C1\uC740 \uC784\uC758 \uD5E5\uC2A4\uAC00 \uC544\uB2CC \uBE0C\uB79C\uB4DC(Primary), \uC131\uACF5(Green), \uACBD\uACE0(Amber), \uC704\uD5D8(Red) \uC2DC\uB9E8\uD2F1 \uD1A0\uD070\uC5D0 \uC5F0\uB3D9\uB429\uB2C8\uB2E4."
    },
    useCases: [
      "\uD654\uBA74\uC758 \uAC00\uC7A5 \uD575\uC2EC\uC801\uC778 \uB2E8\uC77C \uC804\uD658 \uD589\uB3D9 - Primary CTA (\uC800\uC7A5, \uACB0\uC81C, \uD68C\uC6D0\uAC00\uC785 \uB4F1 \uBE0C\uB79C\uB4DC \uC0C9\uC0C1)",
      "\uB2E4\uC774\uC5BC\uB85C\uADF8 \uBAA8\uB2EC \uB0B4 \uCDE8\uC18C, \uC774\uC804 \uB2E8\uACC4 \uB4F1 \uC911\uB9BD \uBCF4\uC870 \uD589\uB3D9 - Secondary / Outline",
      "\uD14C\uC774\uBE14 \uD589 \uC561\uC158, \uB124\uBE44\uAC8C\uC774\uC158 \uC11C\uBE0C \uBA54\uB274, \uD234\uBC14 \uB4F1 \uC2DC\uAC01\uC801 \uBD80\uB2F4\uC744 \uC904\uC5EC\uC57C \uD558\uB294 \uBD80\uAC00 \uC561\uC158 - Ghost",
      "\uC88B\uC544\uC694, \uC990\uACA8\uCC3E\uAE30, \uB2EB\uAE30(X), \uB354\uBCF4\uAE30(...) \uB4F1 \uACF5\uAC04 \uC808\uC57D\uD615 \uC6D0\uC790 \uBC84\uD2BC - Icon-Only Button",
      "\uC1A1\uAE08 \uC644\uB8CC, \uC2B9\uC778, \uC0C1\uD0DC \uBCC0\uACBD \uB4F1 \uAE0D\uC815\uC801 \uD655\uC815 \uD589\uB3D9 - Success (\uCD08\uB85D\uC0C9)",
      "\uB370\uC774\uD130 \uC601\uAD6C \uC0AD\uC81C, \uD68C\uC6D0 \uD0C8\uD1F4, \uACB0\uC81C \uCDE8\uC18C \uB4F1 \uBD88\uAC00\uC5ED\uC801 \uD30C\uAD34\uC801 \uC561\uC158 - Destructive (\uBE68\uAC04\uC0C9)",
      "\uC8FC\uC758 \uD655\uC778, \uC784\uC2DC \uBCF4\uAD00 \uD30C\uAE30 \uB4F1 \uACBD\uACE0 \uC218\uBC18 \uC561\uC158 - Warning (\uC8FC\uD669\uC0C9)"
    ],
    usagePatterns: [
      "\uD654\uBA74\uB2F9 \uB2E8 1\uAC1C\uC758 Primary \uBC84\uD2BC\uB9CC \uBC30\uCE58\uD558\uC5EC \uC0AC\uC6A9\uC790\uC758 \uC2DC\uAC01\uC801 \uC704\uACC4\uC640 \uC778\uC9C0 \uACFC\uBD80\uD558\uB97C \uBC29\uC9C0\uD569\uB2C8\uB2E4 (1-Primary \uC6D0\uCE59).",
      "3\uACC4\uCE35 \uC704\uACC4 \uADDC\uCE59: Primary(\uC8FC \uD589\uB3D9, \uC194\uB9AC\uB4DC) > Secondary/Outline(\uBCF4\uC870 \uD589\uB3D9, \uD14C\uB450\uB9AC) > Ghost(\uCD5C\uC800 \uC2DC\uAC01\uC801 \uAC00\uC911\uCE58, \uD22C\uBA85 \uBC30\uACBD).",
      "\uC2DC\uC2A4\uD15C \uC0C1\uD0DC \uC0C9\uC0C1 \uADDC\uCE59: \uBE68\uAC15=\uC704\uD5D8(Destructive), \uC8FC\uD669=\uACBD\uACE0(Warning), \uCD08\uB85D=\uC131\uACF5(Success), Primary=\uBE0C\uB79C\uB4DC(Primary CTA).",
      "\uC544\uC774\uCF58 \uB2E8\uB3C5 \uBC84\uD2BC(isIconOnly)\uC740 \uBC18\uB4DC\uC2DC aria-label \uC18D\uC131\uC744 \uD568\uAED8 \uC9C0\uC815\uD558\uC5EC \uC2A4\uD06C\uB9B0\uB9AC\uB354 \uC811\uADFC\uC131\uC744 \uBCF4\uC7A5\uD569\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: '"\uC800\uC7A5\uD558\uAE30", "\uACC4\uC88C\uB85C \uC1A1\uAE08\uD558\uAE30", "\uC7A5\uBC14\uAD6C\uB2C8 \uB2F4\uAE30"\uC640 \uAC19\uC774 \uBA85\uD655\uD55C \uB3D9\uC0AC\uD615 \uB77C\uBCA8\uC744 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.',
        dont: '"\uD655\uC778", "\uD074\uB9AD", "\uB124"\uC640 \uAC19\uC774 \uC0AC\uC6A9\uC790\uAC00 \uBC84\uD2BC \uD074\uB9AD \uD6C4 \uC77C\uC5B4\uB0A0 \uACB0\uACFC\uB97C \uC608\uCE21\uD558\uAE30 \uC5B4\uB824\uC6B4 \uBAA8\uD638\uD55C \uB77C\uBCA8\uC744 \uC4F0\uC9C0 \uB9C8\uC138\uC694.'
      },
      {
        do: "\uC704\uD5D8 \uD589\uB3D9(\uC0AD\uC81C)\uC5D0\uB294 Destructive(\uBE68\uAC04\uC0C9), \uAE0D\uC815 \uD655\uC815 \uD589\uB3D9\uC5D0\uB294 Success(\uCD08\uB85D\uC0C9) \uB4F1 \uAE30\uB2A5\uACFC \uC2DC\uB9E8\uD2F1 \uC0C9\uC0C1\uC744 \uC77C\uCE58\uC2DC\uD0B5\uB2C8\uB2E4.",
        dont: "\uB2E8\uC21C \uAC15\uC870\uB97C \uC704\uD574 \uC77C\uBC18 \uD655\uC778 \uBC84\uD2BC\uC5D0 \uBE68\uAC04\uC0C9(Destructive)\uC744 \uB0A8\uBC1C\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uBD88\uC548\uAC10\uC744 \uC8FC\uC9C0 \uB9C8\uC138\uC694."
      },
      {
        do: "\uB85C\uB529 \uC911\uC77C \uB54C\uB294 \uBC84\uD2BC \uB108\uBE44\uAC00 \uC904\uC5B4\uB4E4\uAC70\uB098 \uD14D\uC2A4\uD2B8\uAC00 \uAE5C\uBE61\uC774\uC9C0 \uC54A\uB3C4\uB85D \uC778\uB77C\uC778 \uC2A4\uD53C\uB108\uB97C \uC720\uC9C0\uD569\uB2C8\uB2E4.",
        dont: "\uB85C\uB529 \uC0C1\uD0DC\uC778\uB370\uB3C4 \uC0AC\uC6A9\uC790\uAC00 \uBC84\uD2BC\uC744 2\uBC88 \uC5F0\uC18D \uD074\uB9AD\uD560 \uC218 \uC788\uAC8C \uBC29\uCE58\uD558\uC9C0 \uB9C8\uC138\uC694."
      }
    ],
    relatedPatternIds: ["fintech-transfer", "ecommerce-checkout", "saas-dashboard", "developer-docs"],
    propsSpec: [
      { name: "variant", type: "'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'success' | 'warning'", defaultValue: "'primary'", description: "\uC2DC\uAC01\uC801 \uC704\uACC4 \uBC0F \uC2DC\uC2A4\uD15C \uC0C1\uD0DC \uC0C9\uC0C1 \uC2A4\uD0C0\uC77C" },
      { name: "size", type: "'sm' | 'md' | 'lg'", defaultValue: "'md'", description: "\uBC84\uD2BC \uD328\uB529 \uBC0F \uAE00\uC790 \uD06C\uAE30 \uC2A4\uCF00\uC77C" },
      { name: "paddingY", type: "string", defaultValue: "'var(--atom-btn-py)'", description: "\uBC84\uD2BC \uC0C1\uD558\uB2E8 \uB0B4\uBD80 \uC5EC\uBC31 \uCEE4\uC2A4\uD140 \uD1A0\uD070\uAC12 (Vertical Padding)" },
      { name: "paddingX", type: "string", defaultValue: "'var(--atom-btn-px)'", description: "\uBC84\uD2BC \uC88C\uC6B0 \uB0B4\uBD80 \uC5EC\uBC31 \uCEE4\uC2A4\uD140 \uD1A0\uD070\uAC12 (Horizontal Padding)" },
      { name: "isIconOnly", type: "boolean", defaultValue: "false", description: "\uD14D\uC2A4\uD2B8 \uC5C6\uC774 \uC815\uC0AC\uAC01\uD615 \uC544\uC774\uCF58 \uB2E8\uB3C5 \uBC84\uD2BC \uBAA8\uB4DC (\uD328\uB529 \uBC0F \uACE1\uB960 \uCD5C\uC801\uD654)" },
      { name: "loading", type: "boolean", defaultValue: "false", description: "\uB85C\uB529 \uC2A4\uD53C\uB108 \uD65C\uC131\uD654 \uBC0F \uC0C1\uD638\uC791\uC6A9 \uCC28\uB2E8" },
      { name: "disabled", type: "boolean", defaultValue: "false", description: "\uD074\uB9AD \uCC28\uB2E8 \uBC0F \uBD88\uD22C\uBA85\uB3C4 \uCD95\uC18C" }
    ],
    htmlSnippet: `<!-- 1. \uACC4\uCE35\uBCC4 (Hierarchy) -->
<button class="atom-btn atom-btn-primary">Primary (1\uACC4\uCE35)</button>
<button class="atom-btn atom-btn-secondary">Secondary (2\uACC4\uCE35)</button>
<button class="atom-btn atom-btn-ghost">Ghost (3\uACC4\uCE35)</button>

<!-- 2. \uC2DC\uC2A4\uD15C \uC2DC\uB9E8\uD2F1 \uC0C9\uC0C1 (System Status) -->
<button class="atom-btn atom-btn-success">\uC131\uACF5 (Success)</button>
<button class="atom-btn atom-btn-warning">\uACBD\uACE0 (Warning)</button>
<button class="atom-btn atom-btn-destructive">\uC704\uD5D8 (Destructive)</button>

<!-- 3. \uC544\uC774\uCF58 \uB2E8\uB3C5 (Icon-Only) -->
<button class="atom-btn atom-btn-icon atom-btn-secondary" aria-label="\uC990\uACA8\uCC3E\uAE30">\u2605</button>`,
    reactSnippet: `import { Button } from '@/components/ui';
import { Sparkles, Trash2, ArrowRight } from 'lucide-react';

export function ButtonDemo() {
  return (
    <div className="flex flex-col gap-5">
      {/* 1. Type (\uC678\uD615 \uC591\uC2DD) */}
      <div className="flex flex-wrap gap-2">
        <Button componentType="solid" variable="primary">Solid</Button>
        <Button componentType="outline" variable="primary">Outline</Button>
        <Button componentType="ghost" variable="primary">Ghost</Button>
        <Button componentType="soft" variable="primary">Soft</Button>
        <Button componentType="pill" variable="primary">Pill</Button>
        <Button componentType="elevated" variable="primary">Elevated</Button>
      </div>

      {/* 2. Variable (\uC2DC\uB9E8\uD2F1 \uC2DC\uC2A4\uD15C \uC0C9\uC0C1) */}
      <div className="flex flex-wrap gap-2">
        <Button variable="primary">Primary</Button>
        <Button variable="secondary">Secondary</Button>
        <Button variable="destructive">Destructive</Button>
        <Button variable="warning">Warning</Button>
        <Button variable="success">Success</Button>
        <Button variable="info">Info</Button>
      </div>

      {/* 3. Status (\uC0C1\uD0DC \uD53C\uB4DC\uBC31) */}
      <div className="flex flex-wrap gap-2 items-center">
        <Button variable="primary">Default</Button>
        <Button variable="primary" status="hover">Hover</Button>
        <Button variable="primary" status="active">Active</Button>
        <Button variable="primary" disabled>Disabled</Button>
        <Button variable="primary" loading>Loading</Button>
      </div>
    </div>
  );
}`,
    vueSnippet: `<template>
  <div class="flex gap-2">
    <AtomButton variant="primary">\uC800\uC7A5\uD558\uAE30</AtomButton>
    <AtomButton variant="outline">\uCDE8\uC18C</AtomButton>
    <AtomButton :loading="isLoading">\uCC98\uB9AC \uC911...</AtomButton>
  </div>
</template>`
  },
  {
    id: "input",
    name: "\uC778\uD48B \uD544\uB4DC (Input with Status)",
    category: "form",
    source: "shadcn + bootstrap",
    description: "\uD50C\uB85C\uD305 \uB77C\uBCA8, \uD544\uC218\uAC12 \uC778\uB514\uCF00\uC774\uD130, \uC720\uD6A8\uC131 \uD1B5\uACFC \uBC0F \uC5D0\uB7EC \uD53C\uB4DC\uBC31 \uC778\uD48B",
    callout: {
      type: "note",
      title: "\uD3FC \uC720\uD6A8\uC131 \uAC80\uC0AC \uADDC\uCE59",
      text: '\uC5D0\uB7EC \uBC1C\uC0DD \uC2DC aria-invalid="true"\uC640 aria-describedby="error-id"\uB97C \uC5F0\uACB0\uD558\uC5EC \uC2A4\uD06C\uB9B0 \uB9AC\uB354\uC5D0 \uC624\uB958 \uBA54\uC2DC\uC9C0\uB97C \uC804\uB2EC\uD569\uB2C8\uB2E4.'
    },
    useCases: [
      "\uC774\uBA54\uC77C, \uBE44\uBC00\uBC88\uD638, \uC131\uBA85, \uC8FC\uC18C \uB4F1 \uD45C\uC900 \uD14D\uC2A4\uD2B8 \uC815\uBCF4 \uC218\uC9D1",
      "\uAE08\uC561, \uC804\uD654\uBC88\uD638, 6\uC790\uB9AC SMS OTP \uC778\uC99D \uB4F1 \uC22B\uC790 \uC804\uC6A9 \uC785\uB825",
      "\uC2E4\uC2DC\uAC04 \uC790\uB3D9\uC644\uC131 \uBC0F \uD0DC\uADF8 \uCE69\uC774 \uC5F0\uB3D9\uB418\uB294 \uAC80\uC0C9 \uC785\uB825\uCC3D",
      "\uB2E4\uAD6D\uC5B4 \uD14D\uC2A4\uD2B8, \uC7A5\uBB38\uC758 \uBB38\uC758\uC0AC\uD56D \uC785\uB825 \uD14D\uC2A4\uD2B8\uC5D0\uC5B4\uB9AC\uC5B4"
    ],
    usagePatterns: [
      "\uD50C\uB808\uC774\uC2A4\uD640\uB354(Placeholder)\uB294 \uC608\uC2DC\uB97C \uBCF4\uC5EC\uC8FC\uB294 \uC6A9\uB3C4\uB85C\uB9CC \uC4F0\uACE0 \uB77C\uBCA8(Label)\uC744 \uC808\uB300 \uB300\uCCB4\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.",
      "\uC624\uB958 \uBC1C\uC0DD \uC2DC \uD14C\uB450\uB9AC \uC0C9\uC0C1 \uBCC0\uD654\uBFD0\uB9CC \uC544\uB2C8\uB77C \uC778\uD48B \uD558\uB2E8\uC5D0 \uBA85\uD655\uD55C \uC5D0\uB7EC \uC0AC\uC720 \uD14D\uC2A4\uD2B8\uB97C \uBC18\uB4DC\uC2DC \uD568\uAED8 \uC81C\uACF5\uD569\uB2C8\uB2E4.",
      '\uBAA8\uBC14\uC77C \uD658\uACBD\uC5D0\uC11C\uB294 type="email", inputmode="numeric" \uB4F1\uC744 \uBA85\uC2DC\uD558\uC5EC \uC801\uC808\uD55C \uAC00\uC0C1 \uD0A4\uBCF4\uB4DC\uAC00 \uB728\uB3C4\uB85D \uB3D5\uC2B5\uB2C8\uB2E4.'
    ],
    dosAndDonts: [
      {
        do: "\uC624\uD0C0\uB97C \uC27D\uAC8C \uC815\uC815\uD560 \uC218 \uC788\uB3C4\uB85D \uC6B0\uCE21\uC5D0 \uC6D0\uD074\uB9AD \uC9C0\uC6B0\uAE30(X) \uD074\uB9AC\uC5B4 \uBC84\uD2BC\uC744 \uBC30\uCE58\uD569\uB2C8\uB2E4.",
        dont: "\uC0AC\uC6A9\uC790\uAC00 \uD0C0\uC774\uD551\uD558\uB294 \uAE00\uC790 \uC218\uB9C8\uB2E4 \uB9E4\uBC88 \uD654\uBA74\uC744 \uAE5C\uBE61\uAC70\uB9AC\uBA70 \uC720\uD6A8\uC131 \uACBD\uACE0\uB97C \uB744\uC6B0\uC9C0 \uB9C8\uC138\uC694(\uB514\uBC14\uC6B4\uC2A4 \uD544\uC694)."
      }
    ],
    relatedPatternIds: ["kyc-verification", "fintech-transfer", "search-empty", "blog-editor"],
    propsSpec: [
      { name: "label", type: "string", defaultValue: "undefined", description: "\uC778\uD48B \uC0C1\uB2E8\uC5D0 \uD45C\uC2DC\uB418\uB294 \uD14D\uC2A4\uD2B8 \uB77C\uBCA8" },
      { name: "placeholder", type: "string", defaultValue: "''", description: "\uC785\uB825 \uAC00\uC774\uB4DC \uD50C\uB808\uC774\uC2A4\uD640\uB354" },
      { name: "error", type: "string", defaultValue: "undefined", description: "\uC5D0\uB7EC \uBA54\uC2DC\uC9C0 \uBC0F \uB808\uB4DC \uD14C\uB450\uB9AC \uC0C1\uD0DC \uD45C\uC2DC" },
      { name: "clearable", type: "boolean", defaultValue: "true", description: "\uD14D\uC2A4\uD2B8 \uC6D0\uD074\uB9AD \uD074\uB9AC\uC5B4(X) \uBC84\uD2BC \uB178\uCD9C" }
    ],
    htmlSnippet: `<div class="atom-form-group">
  <label class="atom-label">\uC774\uBA54\uC77C \uC8FC\uC18C</label>
  <input type="email" class="atom-input" placeholder="name@company.com" />
  <span class="atom-error-text">\uC720\uD6A8\uD55C \uC774\uBA54\uC77C\uC744 \uC785\uB825\uD558\uC138\uC694.</span>
</div>`,
    reactSnippet: `import { Input } from '@/components/ui/input';

export function InputDemo() {
  return (
    <Input
      label="\uC774\uBA54\uC77C \uC8FC\uC18C"
      type="email"
      placeholder="name@company.com"
      error="\uC720\uD6A8\uD55C \uC774\uBA54\uC77C \uD615\uC2DD\uC744 \uC785\uB825\uD558\uC138\uC694."
      clearable
    />
  );
}`,
    vueSnippet: `<template>
  <AtomInput
    v-model="email"
    label="\uC774\uBA54\uC77C \uC8FC\uC18C"
    placeholder="name@company.com"
    :error="emailError"
  />
</template>`
  },
  {
    id: "selection",
    name: "\uC2A4\uC704\uCE58 & \uCCB4\uD06C\uBC15\uC2A4 (Switch & Checkbox)",
    category: "form",
    source: "shadcn + bootstrap",
    description: "\uBD80\uD2B8\uC2A4\uD2B8\uB7A9 \uC2A4\uC704\uCE58 \uD1A0\uAE00, shadcn \uC2A4\uD0C0\uC77C \uCCB4\uD06C\uBC15\uC2A4 \uBC0F \uB77C\uB514\uC624 \uADF8\uB8F9",
    callout: {
      type: "tip",
      title: "\uC989\uAC01 \uBC18\uC751 \uD53C\uB4DC\uBC31",
      text: "\uC2A4\uC704\uCE58 \uD1A0\uAE00\uC740 \uBCC4\uB3C4\uC758 [\uC800\uC7A5] \uBC84\uD2BC \uC5C6\uC774\uB3C4 \uC0C1\uD0DC\uAC00 \uC989\uC2DC \uC800\uC7A5\uB418\uB294 \uD658\uACBD \uC124\uC815 UX\uC5D0 \uAD8C\uC7A5\uB429\uB2C8\uB2E4."
    },
    useCases: [
      "\uC54C\uB9BC On/Off, \uB2E4\uD06C\uBAA8\uB4DC, \uC0DD\uCCB4\uC778\uC99D \uD65C\uC131\uD654 \uB4F1 \uC989\uC2DC \uBC18\uC601\uB418\uB294 \uD658\uACBD\uC124\uC815 (Switch)",
      "\uD68C\uC6D0\uAC00\uC785 \uC57D\uAD00 \uD544\uC218/\uC120\uD0DD \uB3D9\uC758 \uBC0F \uC804\uCCB4 \uB3D9\uC758 \uD1A0\uAE00 (Checkbox)",
      "\uC1FC\uD551\uBAB0 \uC7A5\uBC14\uAD6C\uB2C8 \uC0C1\uD488 \uC804\uCCB4 \uC120\uD0DD \uBC0F \uAC1C\uBCC4 \uC120\uD0DD",
      "\uB2E8\uC77C \uC635\uC158 \uC911 \uBC18\uB4DC\uC2DC \uD558\uB098\uB9CC \uACE8\uB77C\uC57C \uD558\uB294 \uACB0\uC81C \uC218\uB2E8/\uBC30\uC1A1\uC9C0 \uC120\uD0DD (Radio)"
    ],
    usagePatterns: [
      "\uC2A4\uC704\uCE58\uB294 \uB204\uB974\uB294 \uC989\uC2DC \uC2DC\uC2A4\uD15C\uC5D0 \uBC18\uC601\uB418\uB294 \uC124\uC815\uC5D0 \uC4F0\uACE0, \uCCB4\uD06C\uBC15\uC2A4\uB294 \uD3FC \uC804\uC1A1 \uBC84\uD2BC\uC744 \uB204\uB97C \uB54C\uAE4C\uC9C0 \uBCF4\uB958\uB418\uB294 \uC120\uD0DD\uC5D0 \uC501\uB2C8\uB2E4.",
      "\uD130\uCE58 \uC601\uC5ED\uC744 \uC791\uC740 \uCCB4\uD06C\uBC15\uC2A4 \uB124\uBAA8\uC5D0\uB9CC \uD55C\uC815\uD558\uC9C0 \uC54A\uACE0 \uD14D\uC2A4\uD2B8 \uB77C\uBCA8 \uC804\uCCB4\uB85C \uD655\uC7A5\uD558\uC5EC \uD074\uB9AD \uD3B8\uC758\uC131\uC744 \uB192\uC785\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: "\uC804\uCCB4 \uB3D9\uC758 \uCCB4\uD06C\uBC15\uC2A4 \uC120\uD0DD \uC2DC \uD558\uC704 \uC790\uC2DD \uCCB4\uD06C\uBC15\uC2A4\uB4E4\uC774 \uC77C\uAD04 \uB3D9\uAE30\uD654\uB418\uB3C4\uB85D \uAD6C\uD604\uD569\uB2C8\uB2E4.",
        dont: "\uB9C8\uCF00\uD305 \uC120\uD0DD \uB3D9\uC758\uB97C \uD544\uC218 \uB3D9\uC758\uC640 \uBB36\uC5B4 \uC804\uCCB4 \uB3D9\uC758\uB97C \uAC15\uC81C\uD558\uC9C0 \uB9C8\uC138\uC694."
      }
    ],
    relatedPatternIds: ["kyc-verification", "ecommerce-checkout", "onboarding-wizard"],
    propsSpec: [
      { name: "checked", type: "boolean", defaultValue: "false", description: "\uD65C\uC131\uD654 \uC120\uD0DD \uC5EC\uBD80" },
      { name: "onChange", type: "(checked: boolean) => void", defaultValue: "undefined", description: "\uC0C1\uD0DC \uBCC0\uACBD \uC774\uBCA4\uD2B8 \uCF5C\uBC31" },
      { name: "label", type: "string", defaultValue: "undefined", description: "\uC778\uB77C\uC778 \uB77C\uBCA8 \uD14D\uC2A4\uD2B8" }
    ],
    htmlSnippet: `<label class="atom-switch">
  <input type="checkbox" checked />
  <span class="atom-slider"></span>
</label>`,
    reactSnippet: `import { Switch, Checkbox } from '@/components/ui/selection';

export function SelectionDemo() {
  return (
    <div className="flex flex-col gap-3">
      <Switch checked={isEnabled} onChange={setIsEnabled} label="\uC57C\uAC04 \uD478\uC2DC \uC54C\uB9BC \uC218\uC2E0" />
      <Checkbox checked={isAgreed} onChange={setIsAgreed} label="\uC774\uC6A9\uC57D\uAD00 \uC804\uCCB4 \uB3D9\uC758" />
    </div>
  );
}`,
    vueSnippet: `<template>
  <AtomSwitch v-model="notifications" label="\uC54C\uB9BC \uC218\uC2E0" />
  <AtomCheckbox v-model="termsAll" label="\uC57D\uAD00 \uC804\uCCB4 \uB3D9\uC758" />
</template>`
  },
  {
    id: "dialog",
    name: "\uBAA8\uB2EC \uB2E4\uC774\uC5BC\uB85C\uADF8 (Modal / Dialog)",
    category: "feedback",
    source: "shadcn + bootstrap",
    description: "\uC811\uADFC\uC131(A11y aria-modal, ESC \uB2EB\uAE30)\uC744 \uBCF4\uC7A5\uD558\uB294 \uC911\uC559 \uD31D\uC5C5 \uB2E4\uC774\uC5BC\uB85C\uADF8",
    callout: {
      type: "warning",
      title: "\uD3EC\uCEE4\uC2A4 \uD2B8\uB7A9(Focus Trap)",
      text: "\uBAA8\uB2EC\uC774 \uC5F4\uB838\uC744 \uB54C \uBC31\uB4DC\uB86D \uBC14\uAE65\uC758 \uB2E4\uB978 \uC694\uC18C\uB85C Tab \uD3EC\uCEE4\uC2A4\uAC00 \uD0C8\uCD9C\uD558\uC9C0 \uC54A\uB3C4\uB85D \uD3EC\uCEE4\uC2A4 \uD2B8\uB7A9\uC744 \uD544\uC218 \uC801\uC6A9\uD558\uC138\uC694."
    },
    useCases: [
      "\uB370\uC774\uD130 \uC601\uAD6C \uC0AD\uC81C, \uC11C\uBE44\uC2A4 \uD0C8\uD1F4 \uB4F1 \uB418\uB3CC\uB9B4 \uC218 \uC5C6\uB294 \uD589\uB3D9 \uC9C1\uC804 2\uB2E8\uACC4 \uD655\uC778",
      "\uC1A1\uAE08 \uCD5C\uC885 \uB2E8\uACC4\uC5D0\uC11C \uC218\uCDE8\uC778 \uC774\uB984, \uACC4\uC88C, \uAE08\uC561\uC744 \uCD5C\uC885 \uD655\uC778\uD558\uB294 \uB2E4\uC774\uC5BC\uB85C\uADF8",
      "\uC2E0\uBD84\uC99D \uCD2C\uC601 \uC548\uB0B4, \uC57D\uAD00 \uC804\uBB38 \uC77D\uAE30 \uD31D\uC5C5",
      "\uC138\uC158 \uB9CC\uB8CC \uACBD\uACE0 \uBC0F \uB85C\uADF8\uC778 \uC5F0\uC7A5 \uC54C\uB9BC"
    ],
    usagePatterns: [
      "ESC \uD0A4 \uC785\uB825 \uB610\uB294 \uBAA8\uB2EC \uBC14\uAE65 \uBC31\uB4DC\uB86D \uD130\uCE58 \uC2DC \uC989\uAC01 \uBAA8\uB2EC\uC774 \uB2EB\uD788\uB3C4\uB85D \uB2EB\uAE30 \uC778\uD130\uB799\uC158\uC744 \uBCF4\uC7A5\uD569\uB2C8\uB2E4.",
      "\uBAA8\uB2EC \uC624\uD508 \uC2DC \uBC31\uADF8\uB77C\uC6B4\uB4DC \uBCF8\uBB38 \uC2A4\uD06C\uB864(Scroll Lock)\uC744 \uC7A0\uAC00 \uC774\uC911 \uC2A4\uD06C\uB864 \uCDA9\uB3CC\uC744 \uBC29\uC9C0\uD569\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: "\uBAA8\uB2EC\uC774 \uB2EB\uD788\uBA74 \uC774\uC804\uC5D0 \uBAA8\uB2EC\uC744 \uC5F4\uC5C8\uB358 \uD2B8\uB9AC\uAC70 \uBC84\uD2BC\uC73C\uB85C \uD3EC\uCEE4\uC2A4\uB97C \uBCF5\uADC0\uC2DC\uD0B5\uB2C8\uB2E4.",
        dont: "\uD655\uC778 \uBAA8\uB2EC \uC704\uC5D0 \uB610 \uB2E4\uB978 \uBAA8\uB2EC\uC744 2\uC911, 3\uC911\uC73C\uB85C \uACB9\uCCD0 \uB744\uC6B0\uC9C0 \uB9C8\uC138\uC694."
      }
    ],
    relatedPatternIds: ["fintech-transfer", "blog-editor", "flight-booking"],
    propsSpec: [
      { name: "open", type: "boolean", defaultValue: "false", description: "\uB2E4\uC774\uC5BC\uB85C\uADF8 \uB178\uCD9C \uC5EC\uBD80" },
      { name: "onClose", type: "() => void", defaultValue: "undefined", description: "ESC \uB610\uB294 \uBC14\uAE65 \uD074\uB9AD \uC2DC \uB2EB\uAE30 \uCF5C\uBC31" },
      { name: "title", type: "string", defaultValue: "''", description: "\uB2E4\uC774\uC5BC\uB85C\uADF8 \uD5E4\uB354 \uC81C\uBAA9" }
    ],
    htmlSnippet: `<div class="atom-modal-backdrop">
  <div class="atom-modal" role="dialog" aria-modal="true">
    <h3 class="atom-modal-title">\uC815\uB9D0 \uC0AD\uC81C\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?</h3>
    <p class="atom-modal-body">\uC0AD\uC81C\uB41C \uB370\uC774\uD130\uB294 \uBCF5\uAD6C\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.</p>
    <div class="atom-modal-actions">
      <button class="atom-btn atom-btn-outline">\uCDE8\uC18C</button>
      <button class="atom-btn atom-btn-destructive">\uC0AD\uC81C</button>
    </div>
  </div>
</div>`,
    reactSnippet: `import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export function ModalDemo({ isOpen, onClose }) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>\uC1A1\uAE08 \uC815\uBCF4\uB97C \uD655\uC778\uD574\uC8FC\uC138\uC694</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-(--text-secondary)">\uD64D\uAE38\uB3D9\uB2D8\uC5D0\uAC8C 500,000\uC6D0\uC744 \uC1A1\uAE08\uD569\uB2C8\uB2E4.</p>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>\uCDE8\uC18C</Button>
          <Button variant="primary" onClick={onClose}>\uC1A1\uAE08 \uC2E4\uD589</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}`,
    vueSnippet: `<template>
  <AtomDialog v-model="isOpen" title="\uD655\uC778">
    <p>\uC9C4\uD589\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?</p>
  </AtomDialog>
</template>`
  },
  {
    id: "sheet",
    name: "\uBC14\uD140\uC2DC\uD2B8 & \uC0AC\uC774\uB4DC \uB4DC\uB85C\uC5B4 (Sheet / Drawer)",
    category: "feedback",
    source: "shadcn + bootstrap",
    description: "\uBAA8\uBC14\uC77C \uD558\uB2E8 \uBC14\uD140\uC2DC\uD2B8 \uBC0F \uB370\uC2A4\uD06C\uD1B1 \uC6B0\uCE21 \uC2AC\uB77C\uC774\uB4DC \uD328\uB110",
    callout: {
      type: "note",
      title: "\uBDF0\uD3EC\uD2B8 \uCD5C\uC801\uD654",
      text: "\uBAA8\uBC14\uC77C \uBDF0\uD3EC\uD2B8(768px \uBBF8\uB9CC)\uC5D0\uC11C\uB294 bottom \uBC14\uD140\uC2DC\uD2B8\uB85C, \uB370\uC2A4\uD06C\uD1B1\uC5D0\uC11C\uB294 right \uC2AC\uB77C\uC774\uB4DC \uB4DC\uB85C\uC5B4\uB85C \uC790\uB3D9 \uC801\uC751\uB429\uB2C8\uB2E4."
    },
    useCases: [
      "\uC9C0\uB3C4 \uC571\uC5D0\uC11C \uD2B9\uC815 \uD540\uC744 \uD0ED\uD588\uC744 \uB54C \uD558\uB2E8\uC5D0\uC11C \uC62C\uB77C\uC624\uB294 \uB9E4\uC7A5 \uC0C1\uC138 \uC815\uBCF4 (\uB124\uC774\uBC84/\uCE74\uCE74\uC624 \uC9C0\uB3C4 \uC2A4\uD0C0\uC77C)",
      "\uC1FC\uD551\uBAB0 \uBCF5\uD569 \uD544\uD130(\uAC00\uACA9\uB300, \uBE0C\uB79C\uB4DC, \uBC30\uC1A1 \uC870\uAC74) \uC124\uC815 \uB4DC\uB85C\uC5B4",
      "\uBAA8\uBC14\uC77C \uD584\uBC84\uAC70 \uBA54\uB274 \uD074\uB9AD \uC2DC \uC6B0\uCE21\uC5D0\uC11C \uC2AC\uB77C\uC774\uB4DC\uB418\uB294 \uAE00\uB85C\uBC8C \uB0B4\uBE44\uAC8C\uC774\uC158",
      "SNS \uD53C\uB4DC \uB313\uAE00 \uBAA9\uB85D \uBC0F \uC791\uC131 \uC2DC\uD2B8"
    ],
    usagePatterns: [
      "\uD558\uB2E8 \uC2DC\uD2B8 \uC0C1\uB2E8\uC5D0 \uC2DC\uAC01\uC801 \uD578\uB4E4\uB7EC \uBC14(Handle Bar)\uB97C \uBC30\uCE58\uD558\uC5EC \uB4DC\uB798\uADF8 \uAC00\uB2A5\uD55C \uC778\uD130\uD398\uC774\uC2A4\uC784\uC744 \uC554\uC2DC\uD569\uB2C8\uB2E4.",
      "1\uB2E8(\uC694\uC57D 120px) \u2794 2\uB2E8(\uBC18 \uD654\uBA74 50%) \u2794 3\uB2E8(\uC804\uCCB4 \uD654\uBA74 90%) \uC2A4\uB0C5 \uD3EC\uC778\uD2B8\uB97C \uC81C\uACF5\uD569\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: "\uC2DC\uD2B8\uB97C \uC544\uB798\uB85C \uC4F8\uC5B4\uB0B4\uB9AC\uB294(Swipe Down) \uC81C\uC2A4\uCC98\uB85C \uC27D\uAC8C \uB2EB\uC744 \uC218 \uC788\uAC8C \uD569\uB2C8\uB2E4.",
        dont: "\uC9C0\uB3C4 \uD654\uBA74 \uC804\uCCB4\uB97C \uC644\uC804\uD788 \uB36E\uC5B4\uBC84\uB824 \uC0AC\uC6A9\uC790\uAC00 \uD604\uC7AC \uC704\uCE58 \uB9E5\uB77D\uC744 \uC783\uC9C0 \uC54A\uAC8C \uD558\uC138\uC694."
      }
    ],
    relatedPatternIds: ["map-location", "ecommerce-checkout"],
    propsSpec: [
      { name: "open", type: "boolean", defaultValue: "false", description: "\uC2DC\uD2B8 \uC624\uD508 \uC0C1\uD0DC" },
      { name: "side", type: "'bottom' | 'right' | 'left' | 'top'", defaultValue: "'bottom'", description: "\uC2AC\uB77C\uC774\uB4DC \uC778 \uC9C4\uC785 \uBC29\uD5A5" }
    ],
    htmlSnippet: `<div class="atom-sheet atom-sheet-bottom">
  <div class="atom-sheet-handle"></div>
  <div class="atom-sheet-content">
    <h3>\uBE14\uB8E8\uBCF4\uD2C0 \uC131\uC218\uC810</h3>
    <p>\uC601\uC5C5 \uC911 \xB7 21:00 \uB9C8\uAC10</p>
  </div>
</div>`,
    reactSnippet: `import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';

export function SheetDemo({ isOpen, onClose }) {
  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent side="bottom">
        <SheetHeader>
          <SheetTitle>\uC0C1\uC138 \uD544\uD130 \uC635\uC158</SheetTitle>
        </SheetHeader>
        <div className="py-4">\uC635\uC158 \uD56D\uBAA9\uB4E4...</div>
      </SheetContent>
    </Sheet>
  );
}`,
    vueSnippet: `<template>
  <AtomSheet v-model="isSheetOpen" side="bottom">
    <div>\uC2DC\uD2B8 \uB0B4\uC6A9</div>
  </AtomSheet>
</template>`
  },
  {
    id: "alert",
    name: "\uC54C\uB9BC \uCF5C\uC544\uC6C3 (Alert Callout)",
    category: "feedback",
    source: "shadcn + bootstrap",
    description: "\uBD80\uD2B8\uC2A4\uD2B8\uB7A9 alert-dismissible \uBC0F shadcn Callout \uC815\uBCF4/\uC131\uACF5/\uC5D0\uB7EC \uC54C\uB9BC",
    callout: {
      type: "tip",
      title: "\uC2A4\uD06C\uB9B0 \uB9AC\uB354 \uC54C\uB9BC",
      text: '\uB3D9\uC801\uC73C\uB85C \uCD94\uAC00\uB418\uB294 \uC911\uC694\uD55C \uACBD\uACE0\uBB38\uAD6C\uC5D0\uB294 role="alert" \uB610\uB294 aria-live="assertive"\uB97C \uC120\uC5B8\uD558\uC138\uC694.'
    },
    useCases: [
      "\uC0C8 \uBC84\uC804 \uAE30\uB2A5 \uC5C5\uB370\uC774\uD2B8 \uBC0F \uC2DC\uC2A4\uD15C \uC815\uAE30 \uC810\uAC80 \uACF5\uC9C0",
      "\uD3FC \uC804\uC1A1 \uD6C4 \uBC1C\uC0DD\uD55C \uC11C\uBC84 \uC5D0\uB7EC \uBAA9\uB85D \uC77C\uAD04 \uACF5\uC9C0",
      "\uD68C\uC6D0\uAC00\uC785 \uC644\uB8CC \uBC0F \uC774\uBA54\uC77C \uC778\uC99D \uB9C1\uD06C \uC804\uC1A1 \uD53C\uB4DC\uBC31",
      "\uACB0\uC81C \uC2E4\uD328 \uB610\uB294 \uC77C\uC2DC\uC801 \uB124\uD2B8\uC6CC\uD06C \uB04A\uAE40 \uACBD\uACE0"
    ],
    usagePatterns: [
      "\uBA54\uC2DC\uC9C0 \uC131\uACA9\uC5D0 \uB9DE\uB294 4\uB300 \uC2DC\uAC01 \uD14C\uB9C8(Info, Success, Warning, Danger)\uB97C \uC5C4\uACA9\uD788 \uC900\uC218\uD569\uB2C8\uB2E4.",
      "\uC911\uC694\uD55C \uC791\uC5C5 \uD50C\uB85C\uC6B0\uB97C \uC644\uC804\uD788 \uAC00\uB85C\uB9C9\uB294 \uBAA8\uB2EC \uB300\uC2E0, \uC778\uB77C\uC778\uC73C\uB85C \uD750\uB984\uC744 \uBC29\uD574\uD558\uC9C0 \uC54A\uB294 \uC54C\uB9BC\uC5D0 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: "\uB2EB\uAE30(X) \uBC84\uD2BC\uC744 \uC81C\uACF5\uD558\uC5EC \uC0AC\uC6A9\uC790\uAC00 \uD655\uC778\uD55C \uBA54\uC2DC\uC9C0\uB97C \uC9C1\uC811 \uC228\uAE38 \uC218 \uC788\uAC8C \uD569\uB2C8\uB2E4.",
        dont: "\uD398\uC774\uC9C0 \uC811\uC18D \uC2DC \uD654\uBA74\uC758 \uC808\uBC18\uC744 \uCC28\uC9C0\uD558\uB294 \uAC70\uB300\uD55C \uACBD\uACE0 \uBC30\uB108\uB85C \uBCF8\uBB38\uC744 \uAC00\uB9AC\uC9C0 \uB9C8\uC138\uC694."
      }
    ],
    relatedPatternIds: ["chat-support", "file-uploader", "developer-docs"],
    propsSpec: [
      { name: "variant", type: "'info' | 'success' | 'warning' | 'danger'", defaultValue: "'info'", description: "\uC54C\uB9BC \uD14C\uB9C8 \uBC0F \uC544\uC774\uCF58 \uC0C9\uC0C1" },
      { name: "dismissible", type: "boolean", defaultValue: "true", description: "\uB2EB\uAE30(X) \uBC84\uD2BC \uD45C\uC2DC \uC5EC\uBD80" }
    ],
    htmlSnippet: `<div class="atom-alert atom-alert-info">
  <span class="atom-icon">\u2139\uFE0F</span>
  <div>\uC0C8\uB85C\uC6B4 \uD1A0\uD070 \uC2DC\uC2A4\uD15C\uC774 \uC801\uC6A9\uB418\uC5C8\uC2B5\uB2C8\uB2E4.</div>
</div>`,
    reactSnippet: `import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

export function AlertDemo() {
  return (
    <Alert variant="info" dismissible>
      <AlertTitle>\uC54C\uB9BC \uC548\uB0B4</AlertTitle>
      <AlertDescription>\uC0C8\uB85C\uC6B4 \uC5C5\uB370\uC774\uD2B8 \uBC84\uC804\uC774 \uBC30\uD3EC\uB418\uC5C8\uC2B5\uB2C8\uB2E4.</AlertDescription>
    </Alert>
  );
}`,
    vueSnippet: `<template>
  <AtomAlert variant="info" dismissible>
    \uC5C5\uB370\uC774\uD2B8\uAC00 \uC644\uB8CC\uB418\uC5C8\uC2B5\uB2C8\uB2E4.
  </AtomAlert>
</template>`
  },
  {
    id: "tabs",
    name: "\uC138\uADF8\uBA3C\uD2B8 \uD0ED\uC2A4 (Segment Tabs)",
    category: "navigation",
    source: "shadcn + bootstrap",
    description: "\uC138\uADF8\uBA3C\uD2B8 \uCEE8\uD2B8\uB864 \uD615\uD0DC \uBC0F \uC5B8\uB354\uB77C\uC778\uD615 \uD45C\uC900 \uD0ED \uB0B4\uBE44\uAC8C\uC774\uC158",
    callout: {
      type: "note",
      title: "\uD0A4\uBCF4\uB4DC \uB124\uBE44\uAC8C\uC774\uC158",
      text: "\uC88C\uC6B0 \uBC29\uD5A5\uD0A4(ArrowLeft/ArrowRight)\uB85C \uD0ED \uAC04 \uC774\uB3D9\uC774 \uAC00\uB2A5\uD574\uC57C \uD569\uB2C8\uB2E4 (WAI-ARIA Tabs \uD328\uD134)."
    },
    useCases: [
      "\uB300\uC2DC\uBCF4\uB4DC \uC131\uACFC \uC9C0\uD45C \uAE30\uAC04 \uD544\uD130 (\uC624\uB298 / 7\uC77C / 30\uC77C / 90\uC77C)",
      "\uD56D\uACF5\uAD8C \uC5EC\uC815 \uC120\uD0DD (\uC655\uBCF5 / \uD3B8\uB3C4 / \uB2E4\uAD6C\uAC04)",
      "\uAC1C\uBC1C \uBB38\uC11C \uCF54\uB4DC \uC5B8\uC5B4 \uC804\uD658 (React / Vue / Vanilla)",
      "\uACC4\uC815 \uAD00\uB9AC \uC11C\uBE0C\uD398\uC774\uC9C0 (\uD504\uB85C\uD544 / \uBE44\uBC00\uBC88\uD638 / \uACB0\uC81C\uC218\uB2E8)"
    ],
    usagePatterns: [
      "\uD0ED \uD074\uB9AD \uC2DC \uC804\uCCB4 \uD398\uC774\uC9C0 \uB9AC\uB85C\uB4DC\uAC00 \uBC1C\uC0DD\uD558\uC9C0 \uC54A\uACE0 \uD574\uB2F9 \uD328\uB110 \uC601\uC5ED\uB9CC \uC989\uC2DC \uAD50\uCCB4\uB418\uC5B4\uC57C \uD569\uB2C8\uB2E4.",
      "\uCD5C\uB300 4~5\uAC1C \uC774\uD558\uC758 \uC0C1\uD638 \uBC30\uD0C0\uC801\uC778 \uBDF0\uB97C \uC804\uD658\uD560 \uB54C\uB9CC \uD0ED\uC744 \uC0AC\uC6A9\uD569\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: "\uD604\uC7AC \uD65C\uC131\uD654\uB41C \uD0ED\uC5D0 \uACE0\uB300\uBE44 \uBC30\uACBD\uACFC \uBE0C\uB79C\uB4DC \uD558\uC774\uB77C\uC774\uD2B8 \uC778\uB514\uCF00\uC774\uD130\uB97C \uBD80\uC5EC\uD569\uB2C8\uB2E4.",
        dont: "\uAC00\uB85C \uC2A4\uD06C\uB864\uC774 \uB4E4\uC5B4\uAC00\uB294 \uBCF5\uC7A1\uD55C \uB2E4\uB2E8 \uD0ED\uC744 \uBAA8\uBC14\uC77C \uBDF0\uC5D0 \uBB34\uB9AC\uD558\uAC8C \uB123\uC9C0 \uB9C8\uC138\uC694."
      }
    ],
    relatedPatternIds: ["saas-dashboard", "flight-booking", "developer-docs"],
    propsSpec: [
      { name: "defaultValue", type: "string", defaultValue: "undefined", description: "\uCD08\uAE30 \uD65C\uC131\uD654 \uD0ED \uC2DD\uBCC4\uAC12" },
      { name: "onChange", type: "(tab: string) => void", defaultValue: "undefined", description: "\uD0ED \uC804\uD658 \uC2DC \uCF5C\uBC31" }
    ],
    htmlSnippet: `<div class="atom-tabs">
  <button class="atom-tab active">\uACC4\uC815 \uC124\uC815</button>
  <button class="atom-tab">\uBCF4\uC548</button>
  <button class="atom-tab">\uACB0\uC81C \uC218\uB2E8</button>
</div>`,
    reactSnippet: `import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

export function TabsDemo() {
  return (
    <Tabs defaultValue="overview">
      <TabsList>
        <TabsTrigger value="overview">\uAC1C\uC694</TabsTrigger>
        <TabsTrigger value="analytics">\uBD84\uC11D</TabsTrigger>
        <TabsTrigger value="reports">\uBCF4\uACE0\uC11C</TabsTrigger>
      </TabsList>
      <TabsContent value="overview">\uAC1C\uC694 \uB0B4\uC6A9...</TabsContent>
    </Tabs>
  );
}`,
    vueSnippet: `<template>
  <AtomTabs v-model="currentTab" :tabs="['\uAC1C\uC694', '\uBD84\uC11D', '\uC124\uC815']" />
</template>`
  },
  {
    id: "badge",
    name: "\uC0C1\uD0DC \uBC30\uC9C0 (Pill Badge)",
    category: "data",
    source: "shadcn + bootstrap",
    description: "\uC0C1\uD0DC \uC2DD\uBCC4 \uD384\uC2A4 \uB3C4\uD2B8 \uBC43\uC9C0, \uBC84\uC804 \uD0DC\uADF8, \uCEA1\uC290\uD615 \uCE69",
    callout: {
      type: "tip",
      title: "\uC0C9\uC0C1 \uB3C5\uB9BD\uC131",
      text: '\uC0C9\uC57D\uC790\uB97C \uC704\uD574 \uB2E8\uC21C \uC0C9\uC0C1\uBFD0\uB9CC \uC544\uB2C8\uB77C \uC544\uC774\uCF58\uC774\uB098 \uD14D\uC2A4\uD2B8(\uC608: "\uD65C\uC131", "\uC624\uD504\uB77C\uC778")\uB97C \uD568\uAED8 \uBCD1\uAE30\uD558\uC138\uC694.'
    },
    useCases: [
      '\uC2E0\uADDC \uAE30\uB2A5 \uC54C\uB9BC \uCE69 ("NEW", "BETA")',
      '\uC2E4\uC2DC\uAC04 \uC6F9\uC18C\uCF13 \uC11C\uBC84 \uC5F0\uACB0 \uC0C1\uD0DC ("\uC628\uB77C\uC778", "\uC624\uD504\uB77C\uC778")',
      '\uC8FC\uBB38 \uBC0F \uC2EC\uC0AC \uCC98\uB9AC \uC0C1\uD0DC ("\uACB0\uC81C\uC644\uB8CC", "\uBC30\uC1A1\uC911", "\uC2EC\uC0AC\uB300\uAE30")',
      "\uC7A5\uBC14\uAD6C\uB2C8 \uBC0F \uC54C\uB9BC \uBCA8 \uC548 \uC77D\uC740 \uBA54\uC2DC\uC9C0 \uCE74\uC6B4\uD2B8 \uBC43\uC9C0"
    ],
    usagePatterns: [
      "\uC0C1\uD0DC \uBCC0\uD654\uAC00 \uC2E4\uC2DC\uAC04\uC77C \uACBD\uC6B0 \uCD08\uB85D\uC0C9 \uD384\uC2A4(Pulse) \uB3C4\uD2B8 \uC560\uB2C8\uBA54\uC774\uC158\uC744 \uD568\uAED8 \uC870\uD569\uD569\uB2C8\uB2E4.",
      "\uCEA1\uC290 \uD615\uD0DC\uC758 \uB465\uADFC \uBAA8\uC11C\uB9AC(--atom-radius-full)\uC640 \uC791\uC740 \uD3F0\uD2B8(--atom-font-body-2)\uB97C \uC720\uC9C0\uD569\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: "\uC131\uACF5\uC740 \uCD08\uB85D, \uACBD\uACE0\uB294 \uC8FC\uD669, \uC704\uD5D8\uC740 \uBE68\uAC15 \uB4F1 \uD45C\uC900\uC801\uC778 \uC0C9\uC0C1 \uC758\uBBF8\uB97C \uC77C\uAD00\uB418\uAC8C \uC9C0\uD0B5\uB2C8\uB2E4.",
        dont: "\uD14D\uC2A4\uD2B8\uAC00 2\uC904 \uC774\uC0C1 \uB118\uC5B4\uAC00\uB294 \uAE34 \uBB38\uC7A5\uC744 \uBC43\uC9C0 \uC548\uC5D0 \uC6B1\uC5EC\uB123\uC9C0 \uB9C8\uC138\uC694."
      }
    ],
    relatedPatternIds: ["saas-dashboard", "chat-support", "developer-docs"],
    propsSpec: [
      { name: "variant", type: "'primary' | 'success' | 'warning' | 'danger' | 'neutral'", defaultValue: "'primary'", description: "\uBC30\uC9C0 \uC0C9\uC0C1 \uC2A4\uD0C0\uC77C" },
      { name: "pulse", type: "boolean", defaultValue: "false", description: "\uC2E4\uC2DC\uAC04 \uC5F0\uACB0 \uD384\uC2A4 \uC560\uB2C8\uBA54\uC774\uC158 \uB3C4\uD2B8 \uD45C\uC2DC" }
    ],
    htmlSnippet: `<span class="atom-badge atom-badge-primary">NEW</span>
<span class="atom-badge atom-badge-success">\uD65C\uC131</span>
<span class="atom-badge atom-badge-warning">\uB300\uAE30</span>`,
    reactSnippet: `import { Badge } from '@/components/ui/badge';

export function BadgeDemo() {
  return (
    <div className="flex gap-2">
      <Badge variant="primary">v1.2.4</Badge>
      <Badge variant="success" pulse>\uC628\uB77C\uC778</Badge>
      <Badge variant="warning">\uC2EC\uC0AC \uB300\uAE30\uC911</Badge>
    </div>
  );
}`,
    vueSnippet: `<template>
  <AtomBadge variant="success" pulse>\uC628\uB77C\uC778</AtomBadge>
</template>`
  },
  {
    id: "card",
    name: "\uC778\uD130\uB799\uD2F0\uBE0C \uCE74\uB4DC (Card Surface)",
    category: "data",
    source: "shadcn + bootstrap",
    description: "\uC74C\uC601 \uBC0F \uD14C\uB450\uB9AC \uC11C\uD53C\uC2A4, \uD638\uBC84 \uB9AC\uD504\uD2B8 \uC778\uD130\uB799\uC158\uC774 \uB0B4\uC7A5\uB41C \uBC94\uC6A9 \uCE74\uB4DC",
    callout: {
      type: "note",
      title: "\uD1A0\uD070 \uBC14\uC778\uB529",
      text: "\uCE74\uB4DC\uC758 \uBC30\uACBD\uC0C9\uC740 --atom-bg-surface, \uD14C\uB450\uB9AC\uB294 --atom-border-subtle, \uADF8\uB9BC\uC790\uB294 --atom-shadow-sm \uD1A0\uD070\uACFC \uC5F0\uB3D9\uB429\uB2C8\uB2E4."
    },
    useCases: [
      "SaaS \uBE44\uC988\uB2C8\uC2A4 4\uB300 \uD575\uC2EC \uC9C0\uD45C(MRR, MAU, Churn) \uC694\uC57D \uCE74\uB4DC",
      "\uD540\uD14C\uD06C \uC740\uD589 \uACC4\uC88C \uC794\uC561 \uBC0F \uBCF4\uC720 \uC790\uC0B0 \uD604\uD669 \uC11C\uD53C\uC2A4",
      "\uC774\uCEE4\uBA38\uC2A4 \uC1FC\uD551\uBAB0 \uC0C1\uD488 \uC378\uB124\uC77C/\uAC00\uACA9/\uD3C9\uC810 \uAC24\uB7EC\uB9AC \uCE74\uB4DC",
      "\uC628\uBCF4\uB529 \uC704\uC800\uB4DC \uC0AC\uC6A9\uC790 \uC9C1\uBB34 \uC120\uD0DD \uB77C\uB514\uC624 \uCE74\uB4DC"
    ],
    usagePatterns: [
      "\uD074\uB9AD \uAC00\uB2A5\uD55C \uCE74\uB4DC\uC5D0\uB294 \uB9C8\uC6B0\uC2A4 \uD638\uBC84 \uC2DC \uBBF8\uC138\uD558\uAC8C \uC704\uB85C \uB5A0\uC624\uB974\uB294(-2px) \uB9AC\uD504\uD2B8 \uD6A8\uACFC\uC640 \uD14C\uB450\uB9AC \uD558\uC774\uB77C\uC774\uD2B8\uB97C \uBD80\uC5EC\uD569\uB2C8\uB2E4.",
      "\uCE74\uB4DC \uB0B4\uBD80 \uD328\uB529\uC744 16px~24px\uB85C \uB109\uB109\uD788 \uC8FC\uC5B4 \uC815\uBCF4\uC758 \uC2DC\uAC01\uC801 \uD638\uD761\uC744 \uB3D5\uC2B5\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: "\uC11C\uB85C \uB2E4\uB978 \uCE74\uD14C\uACE0\uB9AC\uC758 \uC815\uBCF4\uB97C \uBCC4\uAC1C\uC758 \uB3C5\uB9BD\uB41C \uCE74\uB4DC\uB85C \uC2DC\uAC01\uC801\uC73C\uB85C \uADF8\uB8F9\uD551\uD569\uB2C8\uB2E4.",
        dont: "\uCE74\uB4DC \uC548\uC5D0 \uACFC\uB3C4\uD558\uAC8C \uBCF5\uC7A1\uD55C \uC911\uCCA9 \uCE74\uB4DC\uB098 \uC218\uC2ED \uAC1C\uC758 \uC561\uC158\uC744 \uB09C\uC7A1\uD558\uAC8C \uBC30\uCE58\uD558\uC9C0 \uB9C8\uC138\uC694."
      }
    ],
    relatedPatternIds: ["saas-dashboard", "onboarding-wizard", "map-location"],
    propsSpec: [
      { name: "interactive", type: "boolean", defaultValue: "false", description: "\uD638\uBC84 \uB9AC\uD504\uD2B8 \uBC0F \uD074\uB9AD \uD53C\uB4DC\uBC31 \uD65C\uC131\uD654" }
    ],
    htmlSnippet: `<div class="atom-card atom-card-interactive">
  <h4 class="atom-card-title">\uACC4\uC88C \uC794\uC561</h4>
  <p class="atom-card-body">1,500,000\uC6D0</p>
</div>`,
    reactSnippet: `import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

export function CardDemo() {
  return (
    <Card interactive>
      <CardHeader>
        <CardTitle>\uC2A4\uB9C8\uD2B8 \uC790\uC720\uC801\uAE08</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">\u20A9 12,450,000</div>
        <p className="text-xs text-(--text-secondary)">\uC5F0 4.5% \uCD5C\uACE0 \uAE08\uB9AC \uC801\uC6A9 \uC911</p>
      </CardContent>
    </Card>
  );
}`,
    vueSnippet: `<template>
  <AtomCard interactive title="\uBCF4\uC720 \uC790\uC0B0">
    <div>\u20A9 12,450,000</div>
  </AtomCard>
</template>`
  },
  {
    id: "table",
    name: "\uB370\uC774\uD130 \uD14C\uC774\uBE14 (Responsive Table)",
    category: "data",
    source: "shadcn + bootstrap",
    description: "\uBD80\uD2B8\uC2A4\uD2B8\uB7A9 table-hover \uBC0F shadcn \uC2A4\uD0C0\uC77C \uD074\uB9B0 \uBC18\uC751\uD615 \uB370\uC774\uD130 \uD14C\uC774\uBE14",
    callout: {
      type: "tip",
      title: "\uAC00\uB85C \uC2A4\uD06C\uB864 \uBCF4\uD638",
      text: "\uD14C\uC774\uBE14 \uC678\uACFD\uC5D0 overflow-x-auto\uB97C \uB798\uD551\uD558\uC5EC \uBAA8\uBC14\uC77C \uBDF0\uD3EC\uD2B8\uC5D0\uC11C \uD398\uC774\uC9C0 \uC804\uCCB4\uAC00 \uAE68\uC9C0\uB294 \uD604\uC0C1\uC744 \uBC29\uC9C0\uD558\uC138\uC694."
    },
    useCases: [
      "\uD68C\uC6D0 \uBAA9\uB85D, \uACB0\uC81C \uB0B4\uC5ED, \uC8FC\uBB38\uC11C \uB85C\uADF8 \uB4F1 \uB2E4\uC911 \uCEEC\uB7FC \uC815\uD615 \uB370\uC774\uD130 \uC870\uD68C",
      "API \uC5D4\uB4DC\uD3EC\uC778\uD2B8 \uD30C\uB77C\uBBF8\uD130 \uBC0F Props \uADDC\uACA9 \uBA85\uC138\uC11C",
      "\uD56D\uACF5\uAD8C / \uD638\uD154 \uAC00\uACA9 \uBC0F \uC635\uC158 \uBE44\uAD50\uD45C",
      "\uAD8C\uD55C \uB9E4\uD2B8\uB9AD\uC2A4 \uC124\uC815 \uD14C\uC774\uBE14"
    ],
    usagePatterns: [
      "\uD589(Row)\uC5D0 \uB9C8\uC6B0\uC2A4\uC624\uBC84 \uC2DC \uC740\uC740\uD55C \uBC30\uACBD\uC0C9 \uBCC0\uD654\uB97C \uC8FC\uC5B4 \uD604\uC7AC \uC77D\uACE0 \uC788\uB294 \uD589\uC744 \uC2DC\uAC01\uC801\uC73C\uB85C \uACE0\uC815\uD569\uB2C8\uB2E4.",
      "\uB370\uC774\uD130\uAC00 0\uAC74\uC77C \uB54C\uB294 \uD14C\uC774\uBE14\uC774 \uD145 \uBE48 \uCC44 \uAE68\uC9C0\uC9C0 \uC54A\uB3C4\uB85D \uBE48 \uC0C1\uD0DC(Empty State) \uD589\uC744 \uC911\uC559\uC5D0 \uB178\uCD9C\uD569\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: "\uC22B\uC790 \uB370\uC774\uD130\uB294 \uC6B0\uCE21 \uC815\uB82C, \uD14D\uC2A4\uD2B8 \uB370\uC774\uD130\uB294 \uC88C\uCE21 \uC815\uB82C, \uC0C1\uD0DC \uBC43\uC9C0\uB294 \uC911\uC559 \uC815\uB82C\uD569\uB2C8\uB2E4.",
        dont: "\uBAA8\uBC14\uC77C \uD654\uBA74\uC5D0\uC11C \uAC00\uB85C \uC2A4\uD06C\uB864 \uC548\uB0B4 \uC5C6\uC774 \uC624\uB978\uCABD \uCEEC\uB7FC\uC744 \uC798\uB77C\uBA39\uC9C0 \uB9C8\uC138\uC694."
      }
    ],
    relatedPatternIds: ["saas-dashboard", "developer-docs"],
    propsSpec: [
      { name: "striped", type: "boolean", defaultValue: "false", description: "\uD640\uC218 \uD589 \uBC30\uACBD \uC2A4\uD2B8\uB77C\uC774\uD504 \uD6A8\uACFC" },
      { name: "hoverable", type: "boolean", defaultValue: "true", description: "\uB9C8\uC6B0\uC2A4 \uC624\uBC84 \uC2DC \uD589 \uD558\uC774\uB77C\uC774\uD2B8" }
    ],
    htmlSnippet: `<table class="atom-table">
  <thead><tr><th>\uC774\uB984</th><th>\uC0C1\uD0DC</th><th>\uC5ED\uD560</th></tr></thead>
  <tbody><tr><td>\uAE40\uBBFC\uC218</td><td>\uC815\uC0C1</td><td>\uAD00\uB9AC\uC790</td></tr></tbody>
</table>`,
    reactSnippet: `import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';

export function TableDemo() {
  return (
    <Table hoverable>
      <TableHeader>
        <TableRow>
          <TableHead>\uC0AC\uC6A9\uC790</TableHead>
          <TableHead>\uC0C1\uD0DC</TableHead>
          <TableHead>\uC5ED\uD560</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>\uAE40\uBBFC\uC218</TableCell>
          <TableCell>\uD65C\uC131</TableCell>
          <TableCell>\uC18C\uC720\uC790</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}`,
    vueSnippet: `<template>
  <AtomTable :headers="['\uC774\uB984', '\uC0C1\uD0DC']" :rows="userRows" hoverable />
</template>`
  },
  {
    id: "calendar",
    name: "\uCE98\uB9B0\uB354 & \uB0A0\uC9DC \uC120\uD0DD\uAE30 (Calendar & DatePicker)",
    category: "form",
    source: "shadcn + react-day-picker",
    description: "\uC6D4\uBCC4 \uB2EC\uB825 \uB0B4\uBE44\uAC8C\uC774\uC158, \uB2E8\uC77C \uBC0F \uBC94\uC704 \uB0A0\uC9DC \uC120\uD0DD, \uC624\uB298 \uD45C\uC2DC, \uBE44\uD65C\uC131\uD654 \uB0A0\uC9DC\uB97C \uC9C0\uC6D0\uD558\uB294 W3C \uC811\uADFC\uC131 \uC900\uC218 \uCE98\uB9B0\uB354",
    callout: {
      type: "tip",
      title: "\uD0A4\uBCF4\uB4DC \uD0D0\uC0C9 \uC811\uADFC\uC131(A11y)",
      text: '\uBC29\uD5A5\uD0A4(\uC0C1/\uD558/\uC88C/\uC6B0)\uB85C \uB0A0\uC9DC \uC140 \uAC04 \uD3EC\uCEE4\uC2A4\uB97C \uC774\uB3D9\uD558\uACE0 Space \uB610\uB294 Enter\uB85C \uC120\uD0DD\uD560 \uC218 \uC788\uB3C4\uB85D aria-selected \uBC0F role="grid" \uAD6C\uC870\uB97C \uC900\uC218\uD569\uB2C8\uB2E4.'
    },
    useCases: [
      "\uC608\uC57D \uC2DC\uC2A4\uD15C (\uC219\uC18C \uC608\uC57D, \uD56D\uACF5\uAD8C \uC77C\uC815, \uC9C4\uB8CC \uC608\uC57D \uB4F1)\uC758 \uC785\uC2E4/\uD1F4\uC2E4 \uC77C\uC790 \uC120\uD0DD",
      "\uAE08\uC735 \uBC0F \uB300\uC2DC\uBCF4\uB4DC\uC758 \uAE30\uAC04\uBCC4 \uAC70\uB798 \uB0B4\uC5ED \uC870\uD68C (\uCD5C\uADFC 7\uC77C, \uC774\uBC88 \uB2EC, \uB9DE\uCDA4 \uAE30\uAC04)",
      "\uC0DD\uB144\uC6D4\uC77C \uBC0F \uB9CC\uB8CC\uC77C \uC785\uB825 \uD3FC",
      "\uD560 \uC77C(To-Do) \uBC0F \uD504\uB85C\uC81D\uD2B8 \uB9C8\uC77C\uC2A4\uD1A4 \uB9C8\uAC10 \uAE30\uD55C \uC124\uC815"
    ],
    usagePatterns: [
      '\uD604\uC7AC \uC120\uD0DD\uB41C \uB0A0\uC9DC\uC640 "\uC624\uB298(Today)"\uC758 \uC2DC\uAC01\uC801 \uC704\uACC4\uB97C \uAD6C\uBD84\uD558\uC5EC \uC0AC\uC6A9\uC790\uAC00 \uB2EC\uB825 \uB0B4\uC5D0\uC11C \uD604\uC7AC \uC2DC\uC810\uC744 \uBE60\uB974\uAC8C \uC778\uC9C0\uD558\uB3C4\uB85D \uD569\uB2C8\uB2E4.',
      "\uC608\uC57D \uBD88\uAC00\uB2A5\uD55C \uACFC\uAC70 \uB0A0\uC9DC\uB098 \uD734\uBB34\uC77C\uC740 \uBE44\uD65C\uC131\uD654(Disabled) \uCC98\uB9AC\uD558\uACE0 \uBA85\uB3C4 \uB300\uBE44\uB97C \uB0AE\uCDB0 \uC9C1\uAD00\uC801\uC73C\uB85C \uC120\uD0DD\uC744 \uBC29\uC9C0\uD569\uB2C8\uB2E4.",
      "\uBAA8\uBC14\uC77C \uD658\uACBD\uC5D0\uC11C\uB294 \uB0A0\uC9DC \uC140 \uD130\uCE58 \uD0C0\uAE43\uC744 \uCD5C\uC18C 36x36px \uC774\uC0C1\uC73C\uB85C \uB109\uB109\uD558\uAC8C \uD655\uBCF4\uD569\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: "\uC120\uD0DD\uB41C \uB0A0\uC9DC\uC758 \uC5F0/\uC6D4/\uC77C\uC744 \uC0C1\uB2E8 \uB610\uB294 \uC778\uD48B \uD544\uB4DC\uC5D0 \uBA85\uD655\uD55C \uD3EC\uB9F7(YYYY-MM-DD)\uC73C\uB85C \uC989\uC2DC \uD53C\uB4DC\uBC31\uD569\uB2C8\uB2E4.",
        dont: "\uACFC\uAC70 \uC77C\uC790 \uC120\uD0DD \uBD88\uAC00 \uADDC\uCE59\uC774 \uC788\uB294\uB370\uB3C4 \uD074\uB9AD \uD6C4\uC5D0\uC57C \uC5D0\uB7EC \uD1A0\uC2A4\uD2B8\uB97C \uB744\uC6B0\uC9C0 \uB9C8\uC138\uC694. \uB2EC\uB825 \uC140 \uC790\uCCB4\uB97C \uBE44\uD65C\uC131\uD654\uD558\uC138\uC694."
      },
      {
        do: "\uC774\uC804 \uB2EC/\uB2E4\uC74C \uB2EC\uB85C \uC774\uB3D9\uD560 \uC218 \uC788\uB294 \uC9C1\uAD00\uC801\uC778 \uD654\uC0B4\uD45C \uBC84\uD2BC\uACFC \uC5F0/\uC6D4 \uC140\uB809\uD130\uB97C \uD568\uAED8 \uC81C\uACF5\uD569\uB2C8\uB2E4.",
        dont: "10\uB144 \uC804 \uC0DD\uB144\uC6D4\uC77C\uC744 \uC120\uD0DD\uD574\uC57C \uD558\uB294\uB370 \uC6D4 \uB2E8\uC704 \uD654\uC0B4\uD45C \uD074\uB9AD\uB9CC \uAC15\uC694\uD558\uC9C0 \uB9C8\uC138\uC694. \uC5F0\uB3C4 \uC810\uD504 \uAE30\uB2A5\uC744 \uC81C\uACF5\uD558\uC138\uC694."
      }
    ],
    relatedPatternIds: ["ecommerce-checkout", "saas-dashboard"],
    propsSpec: [
      { name: "selectedDate", type: "Date | null", defaultValue: "null", description: "\uD604\uC7AC \uC120\uD0DD\uB41C \uC77C\uC790 \uAC1D\uCCB4" },
      { name: "mode", type: "'single' | 'range'", defaultValue: "'single'", description: "\uB2E8\uC77C \uB0A0\uC9DC \uC120\uD0DD \uB610\uB294 \uAE30\uAC04 \uBC94\uC704 \uC120\uD0DD \uBAA8\uB4DC" },
      { name: "minDate", type: "Date", defaultValue: "undefined", description: "\uC120\uD0DD \uAC00\uB2A5\uD55C \uCD5C\uC18C \uC77C\uC790 (\uC774\uC804 \uB0A0\uC9DC \uBE44\uD65C\uC131\uD654)" },
      { name: "onSelect", type: "(date: Date) => void", defaultValue: "undefined", description: "\uB0A0\uC9DC \uC120\uD0DD \uC2DC \uD638\uCD9C\uB418\uB294 \uCF5C\uBC31 \uD578\uB4E4\uB7EC" }
    ],
    htmlSnippet: `<div class="atom-calendar">
  <div class="atom-calendar-header">
    <button class="atom-calendar-nav-btn" aria-label="\uC774\uC804 \uB2EC">&lt;</button>
    <span class="atom-calendar-title">2026\uB144 11\uC6D4</span>
    <button class="atom-calendar-nav-btn" aria-label="\uB2E4\uC74C \uB2EC">&gt;</button>
  </div>
  <div class="atom-calendar-grid">
    <div class="atom-calendar-weekday">\uC77C</div>
    <div class="atom-calendar-weekday">\uC6D4</div>
    <div class="atom-calendar-weekday">\uD654</div>
    <div class="atom-calendar-weekday">\uC218</div>
    <div class="atom-calendar-weekday">\uBAA9</div>
    <div class="atom-calendar-weekday">\uAE08</div>
    <div class="atom-calendar-weekday">\uD1A0</div>
    <button class="atom-calendar-day">1</button>
    <button class="atom-calendar-day atom-calendar-day-selected">6</button>
  </div>
</div>`,
    reactSnippet: `import { Calendar } from '@/components/ui/calendar';
import { useState } from 'react';

export function CalendarDemo() {
  const [date, setDate] = useState<Date | undefined>(new Date());

  return (
    <div className="p-4 border rounded-2xl bg-white dark:bg-neutral-900 w-fit">
      <Calendar
        selected={date}
        onSelect={setDate}
        mode="single"
      />
    </div>
  );
}`,
    vueSnippet: `<template>
  <AtomCalendar v-model="selectedDate" mode="single" />
</template>`
  },
  {
    id: "select",
    name: "\uCEE4\uC2A4\uD140 \uC140\uB809\uD2B8 (Select & Dropdown)",
    category: "form",
    source: "radix-ui + shadcn",
    description: "\uD0A4\uBCF4\uB4DC \uB124\uBE44\uAC8C\uC774\uC158, \uAC80\uC0C9 \uD544\uD130\uB9C1, \uADF8\uB8F9 \uB77C\uBCA8\uC744 \uC644\uBCBD\uD788 \uC9C0\uC6D0\uD558\uB294 \uCEE4\uC2A4\uD140 \uB4DC\uB86D\uB2E4\uC6B4 \uC120\uD0DD\uAE30",
    callout: {
      type: "tip",
      title: "\uBAA8\uBC14\uC77C OS \uAE30\uBCF8 \uD53C\uCEE4 \uD638\uD658",
      text: "\uBAA8\uBC14\uC77C \uBDF0\uD3EC\uD2B8\uC5D0\uC11C\uB294 \uB124\uC774\uD2F0\uBE0C <select> \uC694\uC18C\uB97C \uBCF4\uC774\uC9C0 \uC54A\uAC8C \uC624\uBC84\uB808\uC774\uD558\uC5EC OS \uC790\uCCB4 \uD720 \uD53C\uCEE4(iOS \uB864\uB7EC/Android \uBC14\uD140 \uB4DC\uB85C\uC5B4)\uB97C \uC790\uC5F0\uC2A4\uB7FD\uAC8C \uB744\uC6B8 \uC218 \uC788\uC2B5\uB2C8\uB2E4."
    },
    useCases: [
      "\uAD6D\uAC00/\uC9C0\uC5ED \uCF54\uB4DC, \uD1B5\uD654(KRW/USD), \uC740\uD589 \uACC4\uC88C \uBAA9\uB85D \uC120\uD0DD",
      "\uC0C1\uD488 \uC815\uB82C \uAE30\uC900 (\uCD5C\uC2E0\uC21C, \uC778\uAE30\uC21C, \uB0AE\uC740 \uAC00\uACA9\uC21C, \uB9AC\uBDF0 \uB9CE\uC740 \uC21C)",
      "\uAD00\uB9AC\uC790 \uB300\uC2DC\uBCF4\uB4DC\uC758 \uAE30\uAC04 \uD544\uD130\uB9C1 \uBC0F \uAD8C\uD55C(Role) \uD560\uB2F9",
      "\uC218\uB7C9 \uBC0F \uBC30\uC1A1 \uBA54\uBAA8 \uC120\uD0DD \uB4DC\uB86D\uB2E4\uC6B4"
    ],
    usagePatterns: [
      "\uC635\uC158 \uAC1C\uC218\uAC00 5\uAC1C \uC774\uC0C1\uC77C \uB54C\uB294 \uB77C\uB514\uC624 \uBC84\uD2BC \uB300\uC2E0 \uB4DC\uB86D\uB2E4\uC6B4 \uC140\uB809\uD2B8\uB97C \uC0AC\uC6A9\uD558\uC5EC \uD654\uBA74 \uACF5\uAC04\uC744 \uC808\uC57D\uD569\uB2C8\uB2E4.",
      "\uC635\uC158\uC774 15\uAC1C \uC774\uC0C1\uC73C\uB85C \uB9CE\uC744 \uACBD\uC6B0 \uC0C1\uB2E8\uC5D0 \uC778\uB77C\uC778 \uAC80\uC0C9\uCC3D(Filter Input)\uC744 \uD3EC\uD568\uD558\uC5EC \uBE60\uB978 \uD0D0\uC0C9\uC744 \uB3D5\uC2B5\uB2C8\uB2E4.",
      "\uC120\uD0DD \uC644\uB8CC \uD6C4 \uD2B8\uB9AC\uAC70 \uBC84\uD2BC\uC5D0 \uC120\uD0DD\uB41C \uB77C\uBCA8\uACFC \uC544\uC774\uCF58\uC744 \uC9C1\uAD00\uC801\uC73C\uB85C \uD45C\uAE30\uD569\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: '\uC544\uBB34\uAC83\uB3C4 \uC120\uD0DD\uB418\uC9C0 \uC54A\uC558\uC744 \uB54C "\uC635\uC158\uC744 \uC120\uD0DD\uD558\uC138\uC694"\uC640 \uAC19\uC740 \uBA85\uD655\uD55C \uD50C\uB808\uC774\uC2A4\uD640\uB354\uB97C \uC81C\uACF5\uD569\uB2C8\uB2E4.',
        dont: "\uC635\uC158\uC774 2~3\uAC1C\uBC16\uC5D0 \uC548 \uB418\uB294\uB370 \uB4DC\uB86D\uB2E4\uC6B4 \uC548\uC5D0 \uC228\uACA8\uB450\uC9C0 \uB9C8\uC138\uC694. \uC138\uADF8\uBA3C\uD2B8 \uD0ED\uC774\uB098 \uB77C\uB514\uC624 \uBC84\uD2BC\uC774 \uD6E8\uC52C \uD3B8\uB9AC\uD569\uB2C8\uB2E4."
      }
    ],
    relatedPatternIds: ["fintech-transfer", "ecommerce-checkout"],
    propsSpec: [
      { name: "options", type: "Array<{ value: string; label: string; icon?: ReactNode }>", defaultValue: "[]", description: "\uB4DC\uB86D\uB2E4\uC6B4 \uBAA9\uB85D\uC5D0 \uB178\uCD9C\uB420 \uC635\uC158 \uBC30\uC5F4" },
      { name: "value", type: "string", defaultValue: "''", description: "\uD604\uC7AC \uC120\uD0DD\uB41C \uC635\uC158\uC758 \uACE0\uC720 \uC2DD\uBCC4 \uAC12" },
      { name: "placeholder", type: "string", defaultValue: "'\uC120\uD0DD\uD558\uC138\uC694'", description: "\uBBF8\uC120\uD0DD \uC0C1\uD0DC\uC758 \uC548\uB0B4 \uBB38\uAD6C" },
      { name: "onChange", type: "(value: string) => void", defaultValue: "undefined", description: "\uC635\uC158 \uC120\uD0DD \uBCC0\uACBD \uC2DC \uC774\uBCA4\uD2B8 \uD578\uB4E4\uB7EC" }
    ],
    htmlSnippet: `<div class="atom-select">
  <button class="atom-select-trigger" aria-haspopup="listbox">
    <span>\uC120\uD0DD\uD558\uC138\uC694</span>
    <span class="atom-select-arrow">\u25BC</span>
  </button>
  <ul class="atom-select-menu" role="listbox">
    <li class="atom-select-option" role="option">\uC635\uC158 1</li>
    <li class="atom-select-option" role="option">\uC635\uC158 2</li>
  </ul>
</div>`,
    reactSnippet: `import { Select } from '@/components/ui/select';
import { useState } from 'react';

const BANK_OPTIONS = [
  { value: 'standard', label: '\uC2A4\uB9C8\uD2B8\uC740\uD589' },
  { value: 'digital', label: '\uB514\uC9C0\uD138\uBC45\uD06C' },
  { value: 'prime', label: '\uD504\uB77C\uC784\uC740\uD589' },
];

export function SelectDemo() {
  const [bank, setBank] = useState('standard');
  return <Select options={BANK_OPTIONS} value={bank} onChange={setBank} />;
}`,
    vueSnippet: `<template>
  <AtomSelect v-model="selectedBank" :options="bankOptions" />
</template>`
  },
  {
    id: "accordion",
    name: "\uC544\uCF54\uB514\uC5B8 (Accordion & Collapse)",
    category: "data",
    source: "shadcn + radix-ui",
    description: "FAQ, \uC57D\uAD00, \uC0C1\uC138 \uC124\uC815 \uB4F1 \uC218\uC9C1\uC73C\uB85C \uCEE8\uD150\uCE20\uB97C \uD655\uC7A5/\uCD95\uC18C\uD558\uC5EC \uC2DC\uAC01\uC801 \uBCF5\uC7A1\uB3C4\uB97C \uB0AE\uCD94\uB294 \uC544\uCF54\uB514\uC5B8 \uCEF4\uD3EC\uB10C\uD2B8",
    callout: {
      type: "tip",
      title: "\uB2E8\uC77C vs \uB2E4\uC911 \uC5F4\uB9BC \uBAA8\uB4DC",
      text: '\uD55C \uBC88\uC5D0 \uD558\uB098\uC758 \uC139\uC158\uB9CC \uC5F4\uB824\uC57C \uD558\uB294 FAQ\uB098 \uC704\uC800\uB4DC \uB2E8\uACC4\uB294 type="single"\uC744, \uC5EC\uB7EC \uC124\uC815\uC744 \uB3D9\uC2DC\uC5D0 \uC5F4\uC5B4 \uBE44\uAD50\uD574\uC57C \uD558\uB294 \uACF3\uC740 type="multiple"\uC744 \uC0AC\uC6A9\uD558\uC138\uC694.'
    },
    useCases: [
      "\uC790\uC8FC \uBB3B\uB294 \uC9C8\uBB38(FAQ) \uBC0F \uACE0\uAC1D\uC13C\uD130 \uC548\uB0B4",
      "\uC7A5\uBC14\uAD6C\uB2C8 \uACB0\uC81C \uB2E8\uACC4\uBCC4 \uC0C1\uC138 \uB0B4\uC5ED (\uD560\uC778 \uCFE0\uD3F0, \uBC30\uC1A1\uC9C0 \uC815\uBCF4, \uACB0\uC81C \uC218\uB2E8)",
      "\uBAA8\uBC14\uC77C \uC124\uC815 \uBA54\uB274 \uBC0F \uAD8C\uD55C \uAD00\uB9AC \uD56D\uBAA9",
      "\uBCF5\uC7A1\uD55C \uC57D\uAD00 \uBC0F \uAC1C\uC778\uC815\uBCF4 \uCC98\uB9AC\uBC29\uCE68 \uC804\uBB38 \uC811\uAE30/\uD3BC\uCE58\uAE30"
    ],
    usagePatterns: [
      "\uAC01 \uD56D\uBAA9 \uC6B0\uCE21\uC5D0 \uD68C\uC804\uD558\uB294 \uD654\uC0B4\uD45C(Chevron) \uC544\uC774\uCF58\uC744 \uBC30\uCE58\uD558\uC5EC \uC5F4\uB9BC/\uB2EB\uD798 \uC0C1\uD0DC\uB97C \uBA85\uD655\uD788 \uC548\uB0B4\uD569\uB2C8\uB2E4.",
      "\uC560\uB2C8\uBA54\uC774\uC158 \uC804\uD658 \uC2DC \uB192\uC774(Height) \uBCC0\uD654\uB97C \uBD80\uB4DC\uB7FD\uAC8C \uCC98\uB9AC\uD558\uC5EC \uD654\uBA74\uC774 \uAC11\uC790\uAE30 \uD280\uB294 \uB808\uC774\uC544\uC6C3 \uC26C\uD504\uD2B8(CLS)\uB97C \uBC29\uC9C0\uD569\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: "\uD5E4\uB354 \uD14D\uC2A4\uD2B8\uB294 \uAC04\uACB0\uD55C \uC758\uBB38\uBB38\uC774\uB098 \uD575\uC2EC \uBA85\uC0AC\uB85C \uC791\uC131\uD558\uC5EC \uC0AC\uC6A9\uC790\uAC00 \uC6D0\uD558\uB294 \uC815\uBCF4\uB97C \uD55C\uB208\uC5D0 \uD6D1\uC5B4\uBCFC \uC218 \uC788\uAC8C \uD569\uB2C8\uB2E4.",
        dont: "\uD398\uC774\uC9C0 \uC9C4\uC785 \uC2DC \uBAA8\uB4E0 \uD56D\uBAA9\uC744 \uD3BC\uCCD0\uB450\uC9C0 \uB9C8\uC138\uC694. \uC2A4\uD06C\uB864\uC774 \uBD88\uD544\uC694\uD558\uAC8C \uAE38\uC5B4\uC9D1\uB2C8\uB2E4."
      }
    ],
    relatedPatternIds: ["developer-docs", "saas-dashboard"],
    propsSpec: [
      { name: "items", type: "Array<{ id: string; title: string; content: ReactNode }>", defaultValue: "[]", description: "\uC544\uCF54\uB514\uC5B8 \uD328\uB110 \uBAA9\uB85D" },
      { name: "type", type: "'single' | 'multiple'", defaultValue: "'single'", description: "\uB2E8\uC77C \uD65C\uC131\uD654 \uB610\uB294 \uB2E4\uC911 \uD65C\uC131\uD654 \uD5C8\uC6A9 \uC5EC\uBD80" }
    ],
    htmlSnippet: `<div class="atom-accordion">
  <div class="atom-accordion-item">
    <button class="atom-accordion-trigger">
      <span>\uC218\uC218\uB8CC\uB294 \uC5BC\uB9C8\uC778\uAC00\uC694?</span>
      <span class="atom-accordion-icon">\u25BE</span>
    </button>
    <div class="atom-accordion-content">
      <p>\uD3C9\uC0DD \uBB34\uC81C\uD55C \uBB34\uB8CC \uC1A1\uAE08\uC744 \uC9C0\uC6D0\uD569\uB2C8\uB2E4.</p>
    </div>
  </div>
</div>`,
    reactSnippet: `import { Accordion } from '@/components/ui/accordion';

const FAQ_ITEMS = [
  { id: '1', title: '\uC1A1\uAE08 \uD55C\uB3C4\uB294 \uC5BC\uB9C8\uC778\uAC00\uC694?', content: '1\uD68C 1,000\uB9CC\uC6D0, 1\uC77C 5,000\uB9CC\uC6D0\uAE4C\uC9C0 \uC1A1\uAE08 \uAC00\uB2A5\uD569\uB2C8\uB2E4.' },
  { id: '2', title: '\uD574\uC678 \uC1A1\uAE08\uB3C4 \uC9C0\uC6D0\uD558\uB098\uC694?', content: '\uC804 \uC138\uACC4 30\uAC1C\uAD6D\uC73C\uB85C \uB2F9\uC77C \uD574\uC678 \uC1A1\uAE08\uC744 \uC9C0\uC6D0\uD569\uB2C8\uB2E4.' }
];

export function AccordionDemo() {
  return <Accordion items={FAQ_ITEMS} type="single" />;
}`,
    vueSnippet: `<template>
  <AtomAccordion :items="faqItems" type="single" />
</template>`
  },
  {
    id: "tooltip",
    name: "\uD234\uD301 & \uD31D\uC624\uBC84 (Tooltip & Popover)",
    category: "feedback",
    source: "radix-ui + floating-ui",
    description: "\uC544\uC774\uCF58\uC774\uB098 \uCD95\uC57D\uB41C \uC815\uBCF4\uC5D0 \uB9C8\uC6B0\uC2A4\uB97C \uC62C\uB9AC\uAC70\uB098 \uD3EC\uCEE4\uC2A4\uD588\uC744 \uB54C \uBCF4\uCDA9 \uC124\uBA85\uC744 \uB744\uC6CC\uC8FC\uB294 \uBD80\uB3D9\uD615 \uCEE8\uD14D\uC2A4\uD2B8 \uC624\uBC84\uB808\uC774",
    callout: {
      type: "tip",
      title: "\uD0A4\uBCF4\uB4DC \uD3EC\uCEE4\uC2A4 \uBC18\uC751",
      text: "\uB9C8\uC6B0\uC2A4 hover\uBFD0\uB9CC \uC544\uB2C8\uB77C \uD0A4\uBCF4\uB4DC Tab \uD0A4\uB85C \uD3EC\uCEE4\uC2A4 \uC9C4\uC785(focus-visible)\uD588\uC744 \uB54C\uB3C4 \uD234\uD301\uC774 \uB3D9\uC77C\uD558\uAC8C \uB178\uCD9C\uB418\uC5B4\uC57C \uC2A4\uD06C\uB9B0\uB9AC\uB354 \uC0AC\uC6A9\uC790\uAC00 \uC18C\uC678\uB418\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4."
    },
    useCases: [
      "\uD14D\uC2A4\uD2B8 \uCD95\uC57D(Truncation) \uC2DC \uB9D0\uC904\uC784\uD45C(...)\uB85C \uC798\uB9B0 \uC6D0\uBCF8 \uC804\uCCB4 \uD14D\uC2A4\uD2B8 \uD655\uC778",
      "\uBCF5\uC7A1\uD55C \uAE08\uC735 \uC6A9\uC5B4 (APR, \uC6D0\uB9AC\uAE08\uADE0\uB4F1\uC0C1\uD658, DSR) \uC606 \uBB3C\uC74C\uD45C(?) \uC544\uC774\uCF58\uC758 \uB3C4\uC6C0\uB9D0 \uC124\uBA85",
      "\uC544\uC774\uCF58 \uC804\uC6A9 \uBC84\uD2BC(Icon Button - \uBCF5\uC0AC, \uB2E4\uC6B4\uB85C\uB4DC, \uC124\uC815 \uB4F1)\uC758 \uAE30\uB2A5 \uB77C\uBCA8 \uC548\uB0B4",
      '\uBE44\uD65C\uC131\uD654\uB41C \uBC84\uD2BC\uC5D0 \uB9C8\uC6B0\uC2A4\uC624\uBC84 \uC2DC "\uAD8C\uD55C\uC774 \uC5C6\uC2B5\uB2C8\uB2E4"\uC640 \uAC19\uC740 \uBE44\uD65C\uC131\uD654 \uC0AC\uC720 \uD53C\uB4DC\uBC31'
    ],
    usagePatterns: [
      "\uC0AC\uC6A9\uC790\uAC00 \uC758\uB3C4\uCE58 \uC54A\uAC8C \uC2A4\uCE58\uBA70 \uC9C0\uB098\uAC08 \uB54C \uAE5C\uBE61\uC774\uC9C0 \uC54A\uB3C4\uB85D 150~200ms\uC758 \uC801\uC808\uD55C \uB178\uCD9C \uC9C0\uC5F0(delay)\uC744 \uB461\uB2C8\uB2E4.",
      "\uD654\uBA74 \uAC00\uC7A5\uC790\uB9AC\uC5D0 \uB2FF\uC558\uC744 \uB54C \uC790\uB3D9\uC73C\uB85C \uBC18\uB300 \uBC29\uD5A5\uC73C\uB85C \uB4A4\uC9D1\uD788\uB294 \uBDF0\uD3EC\uD2B8 \uCDA9\uB3CC \uD68C\uD53C(collision flip)\uB97C \uC9C0\uC6D0\uD569\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: "1~2\uC904 \uC774\uB0B4\uC758 \uC9E7\uACE0 \uBA85\uB8CC\uD55C \uBCF4\uC870 \uC124\uBA85\uBB38\uC73C\uB85C \uAC04\uACB0\uD558\uAC8C \uAD6C\uC131\uD569\uB2C8\uB2E4.",
        dont: "\uD234\uD301 \uC548\uC5D0 \uD074\uB9AD\uD574\uC57C \uD558\uB294 \uB9C1\uD06C\uB098 \uBC84\uD2BC \uAC19\uC740 \uC778\uD130\uB799\uD2F0\uBE0C \uC694\uC18C\uB97C \uB123\uC9C0 \uB9C8\uC138\uC694. \uADF8 \uACBD\uC6B0\uC5D4 Popover\uB098 Dialog\uB97C \uC4F0\uC138\uC694."
      }
    ],
    relatedPatternIds: ["saas-dashboard", "developer-docs"],
    propsSpec: [
      { name: "content", type: "string | ReactNode", defaultValue: "''", description: "\uD234\uD301 \uB9D0\uD48D\uC120 \uC548\uC5D0 \uB4E4\uC5B4\uAC08 \uB3C4\uC6C0\uB9D0 \uD14D\uC2A4\uD2B8" },
      { name: "position", type: "'top' | 'bottom' | 'left' | 'right'", defaultValue: "'top'", description: "\uD234\uD301\uC774 \uB178\uCD9C\uB420 \uAE30\uC900 \uBC29\uD5A5" }
    ],
    htmlSnippet: `<div class="atom-tooltip-wrapper">
  <button class="atom-btn atom-btn-outline">\uC815\uBCF4</button>
  <div class="atom-tooltip-bubble atom-tooltip-top" role="tooltip">
    \uCD94\uAC00 \uC124\uBA85 \uB0B4\uC6A9\uC785\uB2C8\uB2E4.
  </div>
</div>`,
    reactSnippet: `import { Tooltip } from '@/components/ui/tooltip';

export function TooltipDemo() {
  return (
    <Tooltip content="\uD074\uB9AD \uC2DC \uD074\uB9BD\uBCF4\uB4DC\uC5D0 \uBCF5\uC0AC\uB429\uB2C8\uB2E4" position="top">
      <button className="atom-btn atom-btn-outline">\uBCF5\uC0AC</button>
    </Tooltip>
  );
}`,
    vueSnippet: `<template>
  <AtomTooltip content="\uACC4\uC88C\uBC88\uD638\uAC00 \uBCF5\uC0AC\uB429\uB2C8\uB2E4" position="top">
    <button class="atom-btn">\uBCF5\uC0AC</button>
  </AtomTooltip>
</template>`
  },
  {
    id: "pagination",
    name: "\uD398\uC774\uC9C0\uB124\uC774\uC158 (Pagination)",
    category: "navigation",
    source: "shadcn + bootstrap",
    description: "\uB300\uC6A9\uB7C9 \uB370\uC774\uD130 \uB9AC\uC2A4\uD2B8\uB97C \uC5EC\uB7EC \uD398\uC774\uC9C0\uB85C \uB098\uB204\uC5B4 \uBC88\uD638\uBCC4 \uBC0F \uC774\uC804/\uB2E4\uC74C \uD0D0\uC0C9\uC744 \uC9C0\uC6D0\uD558\uB294 \uD398\uC774\uC9C0\uB124\uC774\uC158 \uB124\uBE44\uAC8C\uC774\uC158",
    callout: {
      type: "tip",
      title: "\uC811\uADFC\uC131(A11y) \uB124\uBE44\uAC8C\uC774\uC158 \uD0DC\uADF8",
      text: '<nav aria-label="\uD398\uC774\uC9C0 \uD0D0\uC0C9">\uC73C\uB85C \uB798\uD551\uD558\uACE0 \uD604\uC7AC \uD65C\uC131\uD654\uB41C \uD398\uC774\uC9C0 \uBC88\uD638 \uBC84\uD2BC\uC5D0 aria-current="page" \uC18D\uC131\uC744 \uBC18\uB4DC\uC2DC \uBD80\uC5EC\uD558\uC138\uC694.'
    },
    useCases: [
      "\uAC8C\uC2DC\uD310 \uBAA9\uB85D, \uACF5\uC9C0\uC0AC\uD56D, FAQ \uC9C8\uBB38 \uB9AC\uC2A4\uD2B8 \uD0D0\uC0C9",
      "\uC804\uC790\uC0C1\uAC70\uB798 \uC1FC\uD551\uBAB0\uC758 \uC0C1\uD488 \uAC80\uC0C9 \uACB0\uACFC \uBAA9\uB85D (1\uD398\uC774\uC9C0\uB2F9 20/40/60\uAC1C)",
      "\uAD00\uB9AC\uC790 \uB300\uC2DC\uBCF4\uB4DC\uC758 \uD68C\uC6D0 \uAD00\uB9AC \uBC0F \uC8FC\uBB38 \uB85C\uADF8 \uD14C\uC774\uBE14",
      "\uAC80\uC0C9\uC5D4\uC9C4\uC758 \uAC80\uC0C9 \uACB0\uACFC \uD398\uC774\uC9C0 \uC774\uB3D9"
    ],
    usagePatterns: [
      "\uD398\uC774\uC9C0 \uBC88\uD638\uAC00 10\uAC1C\uB97C \uCD08\uACFC\uD560 \uACBD\uC6B0 \uC911\uAC04 \uBC88\uD638\uB97C \uC0DD\uB7B5 \uAE30\uD638(...)\uB85C \uCD95\uC57D\uD558\uC5EC \uBAA8\uBC14\uC77C\uC5D0\uC11C\uB3C4 \uB808\uC774\uC544\uC6C3\uC774 \uD130\uC9C0\uC9C0 \uC54A\uB3C4\uB85D \uD569\uB2C8\uB2E4.",
      '\uCCAB \uD398\uC774\uC9C0\uC5D0\uC11C\uB294 "\uC774\uC804" \uBC84\uD2BC\uC744, \uB9C8\uC9C0\uB9C9 \uD398\uC774\uC9C0\uC5D0\uC11C\uB294 "\uB2E4\uC74C" \uBC84\uD2BC\uC744 \uBE44\uD65C\uC131\uD654(disabled)\uD558\uC5EC \uACBD\uACC4 \uC0C1\uD0DC\uB97C \uC548\uB0B4\uD569\uB2C8\uB2E4.'
    ],
    dosAndDonts: [
      {
        do: "\uD604\uC7AC \uBA87 \uBC88\uC9F8 \uD398\uC774\uC9C0\uB97C \uBCF4\uACE0 \uC788\uB294\uC9C0 \uBA85\uD655\uD55C \uD65C\uC131(Active) \uD558\uC774\uB77C\uC774\uD2B8\uB97C \uC81C\uACF5\uD569\uB2C8\uB2E4.",
        dont: "\uBAA8\uBC14\uC77C \uD658\uACBD\uC5D0\uC11C 1\uBD80\uD130 20\uAE4C\uC9C0\uC758 \uBAA8\uB4E0 \uC22B\uC790 \uBC84\uD2BC\uC744 \uAC00\uB85C\uB85C \uAE38\uAC8C \uB298\uC5B4\uB193\uC544 \uD654\uBA74\uC744 \uB6AB\uACE0 \uB098\uAC00\uAC8C \uD558\uC9C0 \uB9C8\uC138\uC694."
      }
    ],
    relatedPatternIds: ["saas-dashboard", "developer-docs"],
    propsSpec: [
      { name: "currentPage", type: "number", defaultValue: "1", description: "\uD604\uC7AC \uD65C\uC131\uD654\uB41C \uD398\uC774\uC9C0 \uBC88\uD638" },
      { name: "totalPages", type: "number", defaultValue: "10", description: "\uC804\uCCB4 \uD398\uC774\uC9C0 \uCD1D \uAC1C\uC218" },
      { name: "onPageChange", type: "(page: number) => void", defaultValue: "undefined", description: "\uD398\uC774\uC9C0 \uBC88\uD638 \uD074\uB9AD \uC2DC \uBCC0\uACBD \uD578\uB4E4\uB7EC" }
    ],
    htmlSnippet: `<nav class="atom-pagination" aria-label="\uD398\uC774\uC9C0 \uB124\uBE44\uAC8C\uC774\uC158">
  <button class="atom-pagination-btn" disabled>&lt; \uC774\uC804</button>
  <button class="atom-pagination-btn atom-pagination-active">1</button>
  <button class="atom-pagination-btn">2</button>
  <button class="atom-pagination-btn">3</button>
  <button class="atom-pagination-btn">\uB2E4\uC74C &gt;</button>
</nav>`,
    reactSnippet: `import { Pagination } from '@/components/ui/pagination';
import { useState } from 'react';

export function PaginationDemo() {
  const [page, setPage] = useState(1);
  return <Pagination currentPage={page} totalPages={10} onPageChange={setPage} />;
}`,
    vueSnippet: `<template>
  <AtomPagination :current-page="page" :total-pages="10" @change="p => page = p" />
</template>`
  },
  {
    id: "radio",
    name: "\uB77C\uB514\uC624 \uADF8\uB8F9 (Radio Group & Cards)",
    category: "form",
    source: "shadcn + radix-ui",
    description: "\uC11C\uB85C \uBC30\uD0C0\uC801\uC778 \uB2E8\uC77C \uC120\uD0DD\uC744 \uC81C\uACF5\uD558\uBA70, \uAE30\uBCF8 \uC6D0\uD615 \uB77C\uB514\uC624 \uBC0F \uCE74\uB4DC\uD615 \uC120\uD0DD \uC635\uC158\uC744 \uC9C0\uC6D0\uD558\uB294 \uB77C\uB514\uC624 \uADF8\uB8F9",
    callout: {
      type: "tip",
      title: "\uD0A4\uBCF4\uB4DC \uB0B4\uBE44\uAC8C\uC774\uC158 \uC811\uADFC\uC131",
      text: 'role="radiogroup"\uACFC role="radio"\uB97C \uC801\uC6A9\uD558\uACE0 \uBC29\uD5A5\uD0A4(\uC0C1/\uD558/\uC88C/\uC6B0)\uB85C \uC635\uC158 \uAC04 \uD3EC\uCEE4\uC2A4\uB97C \uC989\uC2DC \uC804\uD658\uD560 \uC218 \uC788\uC5B4\uC57C \uD569\uB2C8\uB2E4.'
    },
    useCases: [
      "\uACB0\uC81C \uC218\uB2E8 \uC120\uD0DD (\uC2E0\uC6A9\uCE74\uB4DC, \uAC04\uD3B8\uACB0\uC81C, \uACC4\uC88C\uC774\uCCB4, \uBB34\uD1B5\uC7A5\uC785\uAE08)",
      "\uBC30\uC1A1 \uC635\uC158 \uC120\uD0DD (\uC77C\uBC18 \uD0DD\uBC30, \uC0C8\uBCBD \uBC30\uC1A1, \uB9E4\uC7A5 \uD53D\uC5C5)",
      "\uC131\uBCC4 \uBC0F \uD68C\uC6D0 \uB4F1\uAE09 \uC120\uD0DD \uD3FC",
      "\uC694\uAE08\uC81C \uD50C\uB79C \uC120\uD0DD \uCE74\uB4DC (Basic, Pro, Enterprise)"
    ],
    usagePatterns: [
      "\uC635\uC158\uC774 2~4\uAC1C \uC0AC\uC774\uC77C \uB54C \uB4DC\uB86D\uB2E4\uC6B4 \uB300\uC2E0 \uB77C\uB514\uC624\uB97C \uC0AC\uC6A9\uD558\uC5EC \uBAA8\uB4E0 \uC120\uD0DD\uC9C0\uB97C \uD55C\uB208\uC5D0 \uBE44\uAD50\uD560 \uC218 \uC788\uAC8C \uD569\uB2C8\uB2E4.",
      '\uC911\uC694\uD55C \uACFC\uAE08 \uD50C\uB79C\uC774\uB098 \uACB0\uC81C \uC218\uB2E8\uC740 \uB2E8\uC21C \uD14D\uC2A4\uD2B8 \uB77C\uB514\uC624 \uB300\uC2E0 \uD0C0\uC774\uD2C0, \uC124\uBA85, \uBC43\uC9C0\uAC00 \uD3EC\uD568\uB41C "\uB77C\uB514\uC624 \uCE74\uB4DC" \uD615\uD0DC\uB97C \uAD8C\uC7A5\uD569\uB2C8\uB2E4.'
    ],
    dosAndDonts: [
      {
        do: "\uC0AC\uC6A9\uC790\uAC00 \uC635\uC158\uC758 \uC758\uBBF8\uB97C \uD30C\uC545\uD558\uAE30 \uC27D\uB3C4\uB85D \uAE30\uBCF8\uAC12(Default Value)\uC744 \uD558\uB098 \uC9C0\uC815\uD574 \uB461\uB2C8\uB2E4.",
        dont: "\uB2E4\uC911 \uC120\uD0DD\uC774 \uAC00\uB2A5\uD55C \uD56D\uBAA9\uC5D0 \uCCB4\uD06C\uBC15\uC2A4 \uB300\uC2E0 \uB77C\uB514\uC624 \uBC84\uD2BC\uC744 \uC4F0\uC9C0 \uB9C8\uC138\uC694."
      }
    ],
    relatedPatternIds: ["ecommerce-checkout", "fintech-transfer"],
    propsSpec: [
      { name: "name", type: "string", defaultValue: "''", description: "\uB77C\uB514\uC624 \uD3FC \uD544\uB4DC \uADF8\uB8F9\uBA85" },
      { name: "options", type: "Array<{ value: string; label: string; description?: string }>", defaultValue: "[]", description: "\uB77C\uB514\uC624 \uC120\uD0DD \uC635\uC158 \uBAA9\uB85D" },
      { name: "value", type: "string", defaultValue: "''", description: "\uD604\uC7AC \uC120\uD0DD\uB41C \uAC12" },
      { name: "onChange", type: "(val: string) => void", defaultValue: "undefined", description: "\uC120\uD0DD \uBCC0\uACBD \uD578\uB4E4\uB7EC" }
    ],
    htmlSnippet: `<div class="atom-radio-group" role="radiogroup">
  <label class="atom-radio-label">
    <input type="radio" name="payment" value="card" class="atom-radio" checked />
    <span>\uC2E0\uC6A9/\uCCB4\uD06C\uCE74\uB4DC</span>
  </label>
  <label class="atom-radio-label">
    <input type="radio" name="payment" value="easy" class="atom-radio" />
    <span>\uAC04\uD3B8\uACB0\uC81C</span>
  </label>
</div>`,
    reactSnippet: `import { RadioGroup, RadioItem } from '@/components/ui/radio';
import { useState } from 'react';

export function RadioDemo() {
  const [pay, setPay] = useState('card');
  return (
    <RadioGroup value={pay} onChange={setPay}>
      <RadioItem value="card" label="\uC2E0\uC6A9/\uCCB4\uD06C\uCE74\uB4DC" />
      <RadioItem value="easy" label="\uAC04\uD3B8\uACB0\uC81C" />
    </RadioGroup>
  );
}`,
    vueSnippet: `<template>
  <AtomRadioGroup v-model="selectedPay" :options="payOptions" />
</template>`
  },
  {
    id: "slider",
    name: "\uC2AC\uB77C\uC774\uB354 (Range Slider)",
    category: "form",
    source: "radix-ui + shadcn",
    description: "\uC5F0\uC18D\uC801\uC778 \uC218\uCE58(\uAC00\uACA9, \uBCFC\uB968, \uAE30\uAC04 \uB4F1)\uB97C \uB9C8\uC6B0\uC2A4 \uB4DC\uB798\uADF8\uB098 \uD130\uCE58\uB85C \uC9C1\uAD00\uC801\uC73C\uB85C \uC870\uC808\uD560 \uC218 \uC788\uB294 \uC2AC\uB77C\uC774\uB354 \uBC14",
    callout: {
      type: "tip",
      title: "\uD0A4\uBCF4\uB4DC \uC2A4\uD15D \uC870\uC808(A11y)",
      text: "Thumb \uD578\uB4E4\uC5D0 \uD3EC\uCEE4\uC2A4\uB41C \uC0C1\uD0DC\uC5D0\uC11C \uC88C/\uC6B0 \uBC29\uD5A5\uD0A4\uB85C step \uB2E8\uC704, PageUp/PageDown\uC73C\uB85C 10\uBC30 \uB2E8\uC704\uB85C \uC99D\uAC10\uD560 \uC218 \uC788\uB3C4\uB85D \uC9C0\uC6D0\uD569\uB2C8\uB2E4."
    },
    useCases: [
      "\uC1FC\uD551\uBAB0 \uC0C1\uD488 \uAC00\uACA9 \uD544\uD130 (\uC608: 10,000\uC6D0 ~ 150,000\uC6D0)",
      "\uB300\uCD9C \uAE08\uC561 \uBC0F \uC0C1\uD658 \uAE30\uAC04 \uC124\uC815 \uC2DC\uBBAC\uB808\uC774\uD130",
      "\uBBF8\uB514\uC5B4 \uD50C\uB808\uC774\uC5B4 \uC74C\uB7C9 \uBC0F \uC7AC\uC0DD \uC704\uCE58 \uC870\uC808",
      "\uD654\uBA74 \uBC1D\uAE30, \uD3F0\uD2B8 \uD06C\uAE30 \uB4F1 \uC0AC\uC6A9\uC790 \uAC1C\uC778\uD654 \uC124\uC815"
    ],
    usagePatterns: [
      "\uC2AC\uB77C\uC774\uB354 \uC870\uC808 \uC911 \uD604\uC7AC \uC120\uD0DD\uB41C \uC218\uCE58\uB97C Thumb \uC0C1\uB2E8 \uD234\uD301\uC774\uB098 \uC778\uC811 \uC778\uD48B \uD544\uB4DC\uC5D0 \uC2E4\uC2DC\uAC04\uC73C\uB85C \uD45C\uC2DC\uD569\uB2C8\uB2E4.",
      "\uCD5C\uC18C\uAC12(min), \uCD5C\uB300\uAC12(max), \uD604\uC7AC\uAC12(value)\uC744 \uD2B8\uB799 \uC591 \uB05D\uC5D0 \uB77C\uBCA8\uB85C \uBC30\uCE58\uD558\uC5EC \uC9C1\uAD00\uC131\uC744 \uB192\uC785\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: "\uC6D0\uD558\uB294 \uAC12\uC5D0 \uB531 \uB9DE\uCDB0 \uB5A8\uC5B4\uC9C0\uB3C4\uB85D \uC801\uC808\uD55C step(\uC608: 1,000\uC6D0 \uB2E8\uC704, 5% \uB2E8\uC704)\uC744 \uC124\uC815\uD569\uB2C8\uB2E4.",
        dont: "\uC815\uBC00\uD55C \uC22B\uC790\uB97C \uC9C1\uC811 \uC785\uB825\uD574\uC57C \uD558\uB294 \uD544\uB4DC\uC5D0 \uC2AC\uB77C\uC774\uB354\uB9CC \uB2E8\uB3C5\uC73C\uB85C \uC81C\uACF5\uD558\uC9C0 \uB9C8\uC138\uC694."
      }
    ],
    relatedPatternIds: ["saas-dashboard", "ecommerce-checkout"],
    propsSpec: [
      { name: "value", type: "number", defaultValue: "50", description: "\uD604\uC7AC \uC2AC\uB77C\uC774\uB354 \uC218\uCE58" },
      { name: "min", type: "number", defaultValue: "0", description: "\uCD5C\uC18C\uAC12" },
      { name: "max", type: "number", defaultValue: "100", description: "\uCD5C\uB300\uAC12" },
      { name: "step", type: "number", defaultValue: "1", description: "\uB2E8\uACC4\uBCC4 \uC99D\uAC10 \uD3ED" },
      { name: "onChange", type: "(val: number) => void", defaultValue: "undefined", description: "\uC218\uCE58 \uBCC0\uACBD \uCF5C\uBC31" }
    ],
    htmlSnippet: `<div class="atom-slider">
  <input type="range" class="atom-slider-input" min="0" max="100" value="50" />
</div>`,
    reactSnippet: `import { Slider } from '@/components/ui/slider';
import { useState } from 'react';

export function SliderDemo() {
  const [val, setVal] = useState(50);
  return <Slider value={val} onChange={setVal} min={0} max={100} />;
}`,
    vueSnippet: `<template>
  <AtomSlider v-model="volume" :min="0" :max="100" />
</template>`
  },
  {
    id: "avatar",
    name: "\uC544\uBC14\uD0C0 (User Avatar & Stack)",
    category: "data",
    source: "shadcn + radix-ui",
    description: "\uC0AC\uC6A9\uC790 \uD504\uB85C\uD544 \uC774\uBBF8\uC9C0, \uC774\uBBF8\uC9C0 \uB85C\uB529 \uC2E4\uD328 \uC2DC \uC774\uB2C8\uC15C \uD3F4\uBC31, \uC811\uC18D \uC0C1\uD0DC \uBC30\uC9C0 \uBC0F \uC911\uCCA9 \uC544\uBC14\uD0C0 \uC2A4\uD0DD \uC9C0\uC6D0",
    callout: {
      type: "tip",
      title: "\uC774\uBBF8\uC9C0 \uC2E4\uD328 \uC2DC \uC989\uAC01\uC801 Fallback",
      text: "\uD504\uB85C\uD544 \uC774\uBBF8\uC9C0\uAC00 \uAE68\uC9C0\uAC70\uB098 \uC5C6\uC744 \uB54C\uB294 \uC0AC\uC6A9\uC790\uC758 \uC774\uB984 \uC55E \uAE00\uC790(\uC774\uB2C8\uC15C)\uB97C \uBE0C\uB79C\uB4DC \uCEEC\uB7EC \uBC30\uACBD \uC704\uC5D0 \uAE54\uB054\uD558\uAC8C \uB744\uC6CC \uC2DC\uAC01\uC801 \uACB0\uD568\uC744 \uBC29\uC9C0\uD569\uB2C8\uB2E4."
    },
    useCases: [
      "\uAE00\uB85C\uBC8C \uD5E4\uB354 \uC6B0\uCE21 \uC0C1\uB2E8\uC758 \uB0B4 \uD504\uB85C\uD544 \uBA54\uB274 \uC544\uC774\uCF58",
      "\uB313\uAE00 \uC791\uC131\uC790 \uBC0F \uCC44\uD305 \uB300\uD654 \uC0C1\uB300 \uD504\uB85C\uD544",
      "\uD504\uB85C\uC81D\uD2B8 \uD611\uC5C5 \uBA64\uBC84 \uBAA9\uB85D \uBC0F \uBC30\uC815\uC790 \uC544\uBC14\uD0C0 \uC2A4\uD0DD (+3\uBA85 \uB4F1)",
      "\uC628\uB77C\uC778/\uC624\uD504\uB77C\uC778 \uC811\uC18D \uC0C1\uD0DC\uB97C \uB098\uD0C0\uB0B4\uB294 \uC0C1\uD0DC \uC810(Green Dot)"
    ],
    usagePatterns: [
      "\uC6D0\uD615(Circular) \uD615\uD0DC\uB97C \uAE30\uBCF8\uC73C\uB85C \uD558\uB418, \uD300/\uC870\uC9C1\uC774\uB098 \uBE0C\uB79C\uB4DC \uB85C\uACE0\uB294 \uB465\uADFC \uC0AC\uAC01\uD615(Rounded Rect) \uD615\uD0DC\uB97C \uAD8C\uC7A5\uD569\uB2C8\uB2E4.",
      "\uD611\uC5C5 \uB3C4\uAD6C\uC5D0\uC11C\uB294 \uC5EC\uB7EC \uC544\uBC14\uD0C0\uAC00 \uACB9\uCCD0\uC9C4 \uC544\uBC14\uD0C0 \uC2A4\uD0DD(Overlap Stack)\uC73C\uB85C \uACF5\uAC04\uC744 \uC808\uC57D\uD569\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: "alt \uC18D\uC131\uC5D0 \uC0AC\uC6A9\uC790 \uC774\uB984\uC744 \uBA85\uC2DC\uD558\uC5EC \uC2A4\uD06C\uB9B0\uB9AC\uB354\uAC00 \uB204\uAD6C\uC758 \uD504\uB85C\uD544\uC778\uC9C0 \uC77D\uC744 \uC218 \uC788\uAC8C \uD569\uB2C8\uB2E4.",
        dont: "\uC774\uBBF8\uC9C0\uAC00 \uB85C\uB4DC\uB418\uB294 \uB3D9\uC548 \uAE68\uC9C4 \uC774\uBBF8\uC9C0 \uC544\uC774\uCF58\uC774 \uD654\uBA74\uC5D0 \uADF8\uB300\uB85C \uB178\uCD9C\uB418\uAC8C \uB450\uC9C0 \uB9C8\uC138\uC694."
      }
    ],
    relatedPatternIds: ["saas-dashboard"],
    propsSpec: [
      { name: "src", type: "string", defaultValue: "''", description: "\uD504\uB85C\uD544 \uC774\uBBF8\uC9C0 URL" },
      { name: "alt", type: "string", defaultValue: "''", description: "\uC0AC\uC6A9\uC790 \uC774\uB984/\uB300\uCCB4 \uD14D\uC2A4\uD2B8" },
      { name: "fallback", type: "string", defaultValue: "''", description: "\uB300\uCCB4 \uC774\uB2C8\uC15C (\uC608: \uAE40\uBBFC\uC218 -> KM)" },
      { name: "size", type: "'sm' | 'md' | 'lg' | 'xl'", defaultValue: "'md'", description: "\uC544\uBC14\uD0C0 \uD06C\uAE30" },
      { name: "status", type: "'online' | 'offline' | 'busy'", defaultValue: "undefined", description: "\uC811\uC18D \uC0C1\uD0DC \uD45C\uC2DC" }
    ],
    htmlSnippet: `<div class="atom-avatar atom-avatar-md">
  <img src="https://images.unsplash.com/photo-1534528741775-53994a69daeb" alt="\uC774\uC9C0\uC740" class="atom-avatar-img" />
  <span class="atom-avatar-status atom-avatar-status-online"></span>
</div>`,
    reactSnippet: `import { Avatar } from '@/components/ui/avatar';

export function AvatarDemo() {
  return (
    <div className="flex items-center gap-3">
      <Avatar src="/user.jpg" alt="\uAE40\uCCA0\uC218" fallback="CS" size="md" status="online" />
      <Avatar fallback="JD" size="md" />
    </div>
  );
}`,
    vueSnippet: `<template>
  <AtomAvatar src="/user.jpg" alt="\uD64D\uAE38\uB3D9" fallback="HG" status="online" />
</template>`
  },
  {
    id: "progress",
    name: "\uC9C4\uD589\uB3C4 (Progress Bar & Step)",
    category: "feedback",
    source: "shadcn + bootstrap",
    description: "\uC791\uC5C5\uC758 \uC644\uB8CC \uC9C4\uD589\uB960(%) \uB610\uB294 \uB2E4\uB2E8\uACC4 \uC704\uC800\uB4DC\uC758 \uD604\uC7AC \uB2E8\uACC4\uB97C \uC2DC\uAC01\uC801\uC73C\uB85C \uC804\uB2EC\uD558\uB294 \uD504\uB85C\uADF8\uB808\uC2A4 \uBC14",
    callout: {
      type: "tip",
      title: "\uC811\uADFC\uC131(A11y) \uC2E4\uC2DC\uAC04 \uAC12 \uC804\uB2EC",
      text: 'role="progressbar"\uC640 \uD568\uAED8 aria-valuenow, aria-valuemin, aria-valuemax\uB97C \uB3D9\uAE30\uD654\uD558\uC5EC \uC2A4\uD06C\uB9B0\uB9AC\uB354\uC5D0 \uC9C4\uD589\uB960\uC744 \uC804\uB2EC\uD558\uC138\uC694.'
    },
    useCases: [
      "\uB300\uC6A9\uB7C9 \uD30C\uC77C \uC5C5\uB85C\uB4DC/\uB2E4\uC6B4\uB85C\uB4DC \uC804\uC1A1\uB960 \uAC8C\uC774\uC9C0",
      "\uD68C\uC6D0\uAC00\uC785, \uC2E0\uC6A9\uB300\uCD9C \uC2EC\uC0AC, \uC124\uBB38\uC870\uC0AC \uB4F1 1/4\uB2E8\uACC4 \uC2A4\uD15D \uC9C4\uD589\uB3C4",
      "\uD06C\uB77C\uC6B0\uB4DC\uD380\uB529 \uBAA8\uAE08 \uBAA9\uD45C \uB2EC\uC131\uB960 (\uC608: 124% \uB2EC\uC131)",
      "\uC2A4\uD1A0\uB9AC\uC9C0 \uC6A9\uB7C9 \uC0AC\uC6A9\uB7C9 (\uC608: 15GB \uC911 12GB \uC0AC\uC6A9)"
    ],
    usagePatterns: [
      "\uC9C4\uD589\uB960\uC774 100%\uC5D0 \uB3C4\uB2EC\uD558\uBA74 \uC0C9\uC0C1\uC744 \uC131\uACF5(Emerald) \uCEEC\uB7EC\uB85C \uC804\uD658\uD558\uC5EC \uC644\uACB0\uC131\uC744 \uBD80\uC5EC\uD569\uB2C8\uB2E4.",
      "\uC11C\uBC84 \uC751\uB2F5 \uB300\uAE30 \uC911 \uC9C4\uD589\uB960\uC744 \uC54C \uC218 \uC5C6\uC744 \uB54C\uB294 \uBB34\uD55C \uC655\uBCF5\uD558\uB294 \uC778\uB514\uD130\uBBF8\uB2DB(Indeterminate) \uC560\uB2C8\uBA54\uC774\uC158\uC744 \uC801\uC6A9\uD569\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: '\uBC14 \uC6B0\uCE21\uC774\uB098 \uC0C1\uB2E8\uC5D0 "75%"\uC640 \uAC19\uC774 \uAD6C\uCCB4\uC801\uC778 \uC22B\uC790\uB97C \uD568\uAED8 \uD45C\uAE30\uD569\uB2C8\uB2E4.',
        dont: "\uC9C4\uD589\uB960\uC774 0%\uC77C \uB54C \uBC14 \uC804\uCCB4\uAC00 \uC0AC\uB77C\uC838 \uC5B4\uB514\uC5D0 \uAC8C\uC774\uC9C0\uAC00 \uC788\uB294\uC9C0 \uBAA8\uB974\uAC8C \uD558\uC9C0 \uB9C8\uC138\uC694."
      }
    ],
    relatedPatternIds: ["fintech-transfer", "ecommerce-checkout"],
    propsSpec: [
      { name: "value", type: "number", defaultValue: "0", description: "\uD604\uC7AC \uC9C4\uD589 \uC218\uCE58 (0~100)" },
      { name: "max", type: "number", defaultValue: "100", description: "\uCD5C\uB300 \uC218\uCE58" },
      { name: "variant", type: "'primary' | 'success' | 'warning'", defaultValue: "'primary'", description: "\uC9C4\uD589\uB3C4 \uBC14 \uC0C9\uC0C1" },
      { name: "indeterminate", type: "boolean", defaultValue: "false", description: "\uC218\uCE58 \uBBF8\uC815 \uBB34\uD55C \uC560\uB2C8\uBA54\uC774\uC158 \uBAA8\uB4DC" }
    ],
    htmlSnippet: `<div class="atom-progress" role="progressbar" aria-valuenow="70" aria-valuemin="0" aria-valuemax="100">
  <div class="atom-progress-bar atom-progress-primary" style="width: 70%"></div>
</div>`,
    reactSnippet: `import { Progress } from '@/components/ui/progress';

export function ProgressDemo() {
  return <Progress value={75} variant="primary" showLabel />;
}`,
    vueSnippet: `<template>
  <AtomProgress :value="uploadPercent" variant="success" />
</template>`
  },
  {
    id: "skeleton",
    name: "\uC2A4\uCF08\uB808\uD1A4 \uB85C\uB354 (Skeleton Shimmer)",
    category: "feedback",
    source: "shadcn + tailwind",
    description: "\uCF58\uD150\uCE20 \uB85C\uB529 \uC911 \uD654\uBA74 \uAE5C\uBE61\uC784\uC744 \uBC29\uC9C0\uD558\uACE0 \uB808\uC774\uC544\uC6C3 \uACE8\uACA9\uC744 \uC740\uC740\uD55C \uC2DC\uBA38(Shimmer) \uC560\uB2C8\uBA54\uC774\uC158\uC73C\uB85C \uBBF8\uB9AC \uBCF4\uC5EC\uC8FC\uB294 \uD50C\uB808\uC774\uC2A4\uD640\uB354",
    callout: {
      type: "tip",
      title: "\uCCB4\uAC10 \uB85C\uB529 \uC18D\uB3C4(Perceived Performance)",
      text: "\uBE59\uAE00\uBE59\uAE00 \uB3C4\uB294 \uC2A4\uD53C\uB108\uBCF4\uB2E4 \uC2E4\uC81C \uB80C\uB354\uB9C1\uB420 \uCE74\uB4DC\uC640 \uD14D\uC2A4\uD2B8 \uBAA8\uC591\uC758 \uC2A4\uCF08\uB808\uD1A4\uC744 \uB178\uCD9C\uD560 \uB54C \uC0AC\uC6A9\uC790\uAC00 \uCCB4\uAC10\uD558\uB294 \uB300\uAE30 \uC2DC\uAC04\uC774 \uCD5C\uB300 40% \uB2E8\uCD95\uB429\uB2C8\uB2E4."
    },
    useCases: [
      "\uD53C\uB4DC \uB9AC\uC2A4\uD2B8, \uB274\uC2A4 \uCE74\uB4DC, \uC0C1\uD488 \uC378\uB124\uC77C \uCD5C\uCD08 \uB85C\uB4DC \uC2DC",
      "\uC0AC\uC6A9\uC790 \uD504\uB85C\uD544 \uBC0F \uB300\uC2DC\uBCF4\uB4DC \uC704\uC82F API \uD328\uCE58 \uB300\uAE30 \uC911",
      "\uD14C\uC774\uBE14 \uB370\uC774\uD130 \uD589(Row) \uBE44\uB3D9\uAE30 \uB85C\uB529 \uD50C\uB808\uC774\uC2A4\uD640\uB354",
      "\uB313\uAE00 \uC601\uC5ED \uB85C\uB529 \uB300\uAE30 \uC0C1\uD0DC"
    ],
    usagePatterns: [
      "\uC2E4\uC81C \uB178\uCD9C\uB420 \uCEF4\uD3EC\uB10C\uD2B8\uC758 \uAC00\uB85C/\uC138\uB85C/\uB77C\uC6B4\uB529 \uBE44\uC728\uACFC \uCD5C\uB300\uD55C 1:1\uB85C \uC77C\uCE58\uC2DC\uCF1C \uB808\uC774\uC544\uC6C3 \uC26C\uD504\uD2B8(CLS)\uB97C \uC81C\uB85C\uD654\uD569\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: "\uD14D\uC2A4\uD2B8 \uB77C\uC778\uC740 3\uC904 \uC911 \uB9C8\uC9C0\uB9C9 \uC904\uC758 \uB108\uBE44\uB97C 60% \uC815\uB3C4\uB85C \uC904\uC5EC \uC2E4\uC81C \uBB38\uB2E8\uCC98\uB7FC \uBCF4\uC774\uAC8C \uD569\uB2C8\uB2E4.",
        dont: "\uC2A4\uCF08\uB808\uD1A4\uC758 \uC560\uB2C8\uBA54\uC774\uC158\uC744 \uB108\uBB34 \uBE60\uB974\uAC70\uB098 \uBC88\uCA4D\uC774\uAC8C \uB9CC\uB4E4\uC5B4 \uC0AC\uC6A9\uC790 \uB208\uC744 \uD53C\uB85C\uD558\uAC8C \uD558\uC9C0 \uB9C8\uC138\uC694."
      }
    ],
    relatedPatternIds: ["saas-dashboard", "ecommerce-checkout"],
    propsSpec: [
      { name: "width", type: "string | number", defaultValue: "'100%'", description: "\uB108\uBE44" },
      { name: "height", type: "string | number", defaultValue: "'1rem'", description: "\uB192\uC774" },
      { name: "rounded", type: "'sm' | 'md' | 'lg' | 'full'", defaultValue: "'md'", description: "\uBAA8\uC11C\uB9AC \uACE1\uB960" }
    ],
    htmlSnippet: `<div class="atom-skeleton-card">
  <div class="atom-skeleton atom-skeleton-circle" style="width: 48px; height: 48px"></div>
  <div class="atom-skeleton atom-skeleton-text" style="width: 80%"></div>
  <div class="atom-skeleton atom-skeleton-text" style="width: 50%"></div>
</div>`,
    reactSnippet: `import { Skeleton } from '@/components/ui/skeleton';

export function SkeletonDemo() {
  return (
    <div className="flex items-center gap-3">
      <Skeleton width="48px" height="48px" rounded="full" />
      <div className="space-y-2 flex-1">
        <Skeleton width="70%" height="16px" />
        <Skeleton width="40%" height="12px" />
      </div>
    </div>
  );
}`,
    vueSnippet: `<template>
  <div class="flex gap-3">
    <AtomSkeleton width="40px" height="40px" rounded="full" />
    <AtomSkeleton width="80%" height="20px" />
  </div>
</template>`
  },
  {
    id: "breadcrumb",
    name: "\uBE0C\uB808\uB4DC\uD06C\uB7FC (Breadcrumb Navigation)",
    category: "navigation",
    source: "shadcn + bootstrap",
    description: "\uC6F9\uC0AC\uC774\uD2B8\uC758 \uC815\uBCF4 \uAD6C\uC870(IA)\uC5D0\uC11C \uC0AC\uC6A9\uC790\uC758 \uD604\uC7AC \uC704\uCE58\uB97C \uACC4\uCE35 \uACBD\uB85C\uB85C \uB098\uD0C0\uB0B4\uACE0 \uC0C1\uC704 \uB2E8\uACC4\uB85C \uC989\uC2DC \uC774\uB3D9\uD560 \uC218 \uC788\uB294 \uD0D0\uC0C9 \uACBD\uB85C",
    callout: {
      type: "tip",
      title: "\uC811\uADFC\uC131(A11y)\uACFC SEO \uAD6C\uC870\uD654 \uB370\uC774\uD130",
      text: '<nav aria-label="Breadcrumb"> \uD0DC\uADF8\uB97C \uC0AC\uC6A9\uD558\uACE0 \uD604\uC7AC \uB9C8\uC9C0\uB9C9 \uD398\uC774\uC9C0\uC5D0\uB294 aria-current="page"\uB97C \uC9C0\uC815\uD558\uC5EC \uAC80\uC0C9\uC5D4\uC9C4\uACFC \uC2A4\uD06C\uB9B0\uB9AC\uB354\uB97C \uBAA8\uB450 \uB9CC\uC871\uC2DC\uD0B5\uB2C8\uB2E4.'
    },
    useCases: [
      "\uC804\uC790\uC0C1\uAC70\uB798 \uC1FC\uD551\uBAB0\uC758 \uCE74\uD14C\uACE0\uB9AC \uACC4\uCE35 (\uD648 > \uC5EC\uC131\uD328\uC158 > \uC544\uC6B0\uD130 > \uCF54\uD2B8)",
      "\uAC1C\uBC1C\uC790 \uAE30\uC220 \uBB38\uC11C \uACC4\uCE35 (Docs > Components > Form > Calendar)",
      "\uAD00\uB9AC\uC790 \uB300\uC2DC\uBCF4\uB4DC\uC758 \uD558\uC704 \uD3F4\uB354 \uBC0F \uC138\uBD80 \uC124\uC815 \uD0D0\uC0C9",
      "\uBD80\uB3D9\uC0B0 \uB9E4\uBB3C \uACC4\uCE35 (\uC11C\uC6B8\uC2DC > \uAC15\uB0A8\uAD6C > \uC5ED\uC0BC\uB3D9)"
    ],
    usagePatterns: [
      "\uAD6C\uBD84\uC790(Separator)\uB85C\uB294 \uC2AC\uB798\uC2DC(/) \uB610\uB294 \uC6B0\uCE21 \uAEBE\uC1E0(Chevron Right >) \uC544\uC774\uCF58\uC744 \uC0AC\uC6A9\uD558\uC5EC \uC2DC\uAC01\uC801 \uD750\uB984\uC744 \uC548\uB0B4\uD569\uB2C8\uB2E4.",
      "\uBAA8\uBC14\uC77C \uD658\uACBD\uC5D0\uC11C \uACBD\uB85C\uAC00 \uB108\uBB34 \uAE38 \uACBD\uC6B0 \uC911\uAC04 \uB2E8\uACC4\uB97C \uB4DC\uB86D\uB2E4\uC6B4 \uB610\uB294 \uB9D0\uC904\uC784\uD45C(...)\uB85C \uCD95\uC57D\uD569\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: "\uACBD\uB85C\uC758 \uB9C8\uC9C0\uB9C9 \uD56D\uBAA9\uC740 \uD604\uC7AC \uBA38\uBB3C\uACE0 \uC788\uB294 \uD398\uC774\uC9C0\uC774\uBBC0\uB85C \uD074\uB9AD\uD560 \uC218 \uC5C6\uB294 \uC77C\uBC18 \uD14D\uC2A4\uD2B8\uB85C \uCC98\uB9AC\uD569\uB2C8\uB2E4.",
        dont: "1\uB2E8\uACC4 \uAE4A\uC774\uC758 \uC595\uC740 \uD398\uC774\uC9C0\uC5D0 \uBD88\uD544\uC694\uD558\uAC8C \uBE0C\uB808\uB4DC\uD06C\uB7FC\uC744 \uB0A8\uBC1C\uD558\uC9C0 \uB9C8\uC138\uC694."
      }
    ],
    relatedPatternIds: ["developer-docs", "ecommerce-checkout"],
    propsSpec: [
      { name: "items", type: "Array<{ label: string; href?: string }>", defaultValue: "[]", description: "\uACBD\uB85C \uB2E8\uACC4\uBCC4 \uB77C\uBCA8 \uBC0F \uB9C1\uD06C \uBC30\uC5F4" },
      { name: "separator", type: "string | ReactNode", defaultValue: "'/'", description: "\uD56D\uBAA9 \uAC04 \uAD6C\uBD84\uC790" }
    ],
    htmlSnippet: `<nav class="atom-breadcrumb" aria-label="\uBE0C\uB808\uB4DC\uD06C\uB7FC">
  <ol class="atom-breadcrumb-list">
    <li class="atom-breadcrumb-item"><a href="/">\uD648</a></li>
    <li class="atom-breadcrumb-separator">/</li>
    <li class="atom-breadcrumb-item"><a href="/components">\uCEF4\uD3EC\uB10C\uD2B8</a></li>
    <li class="atom-breadcrumb-separator">/</li>
    <li class="atom-breadcrumb-item atom-breadcrumb-current" aria-current="page">\uCE98\uB9B0\uB354</li>
  </ol>
</nav>`,
    reactSnippet: `import { Breadcrumb } from '@/components/ui/breadcrumb';

const PATH = [
  { label: '\uD648', href: '/' },
  { label: '\uBB38\uC11C', href: '/guide' },
  { label: '\uCEF4\uD3EC\uB10C\uD2B8' }
];

export function BreadcrumbDemo() {
  return <Breadcrumb items={PATH} />;
}`,
    vueSnippet: `<template>
  <AtomBreadcrumb :items="pathItems" />
</template>`
  },
  {
    id: "separator",
    name: "\uB514\uBC14\uC774\uB354 (Separator & Divider)",
    category: "data",
    source: "radix-ui + shadcn",
    description: "\uCF58\uD150\uCE20 \uADF8\uB8F9\uC774\uB098 UI \uC694\uC18C \uAC04\uC758 \uC2DC\uAC01\uC801 \uACBD\uACC4\uB97C \uAE54\uB054\uD558\uAC8C \uB098\uB204\uB294 \uAC00\uB85C/\uC138\uB85C \uC2DC\uBA58\uD2F1 \uAD6C\uBD84\uC120",
    callout: {
      type: "tip",
      title: '\uC2DC\uBA58\uD2F1 \uC5ED\uD560(role="separator")',
      text: '\uB2E8\uC21C \uC7A5\uC2DD\uC6A9 \uAD6C\uBD84\uC120\uC77C \uB54C\uB294 aria-hidden="true"\uB97C, \uC758\uBBF8 \uC788\uB294 \uAD6C\uD68D \uBD84\uB9AC\uC77C \uB54C\uB294 role="separator" \uBC0F aria-orientation \uC18D\uC131\uC744 \uC9C0\uC815\uD569\uB2C8\uB2E4.'
    },
    useCases: [
      "\uB4DC\uB86D\uB2E4\uC6B4 \uBA54\uB274\uB098 \uB124\uBE44\uAC8C\uC774\uC158 \uB0B4 \uACC4\uC815 \uC124\uC815 / \uB85C\uADF8\uC544\uC6C3 \uC0AC\uC774\uC758 \uACBD\uACC4\uC120",
      '\uD3FC \uC601\uC5ED\uC5D0\uC11C \uAC04\uD3B8 \uB85C\uADF8\uC778(SNS)\uACFC \uC77C\uBC18 \uC774\uBA54\uC77C \uC785\uB825 \uC0AC\uC774\uC758 "\uB610\uB294(OR)" \uB77C\uBCA8 \uAD6C\uBD84\uC120',
      "\uD5E4\uB354 \uBA54\uB274 \uD56D\uBAA9\uB4E4 \uC0AC\uC774\uC758 \uC138\uB85C \uBC84\uD2F0\uCEEC \uBC14(|)",
      "\uCE74\uB4DC \uB0B4 \uD5E4\uB354, \uBCF8\uBB38, \uD478\uD130 \uC561\uC158 \uC601\uC5ED \uBD84\uB9AC"
    ],
    usagePatterns: [
      "\uBBF8\uB2C8\uBA40 \uB514\uC790\uC778\uC5D0\uC11C\uB294 \uB108\uBB34 \uC9D9\uC740 \uAC80\uC740\uC0C9 \uC120 \uB300\uC2E0 \uC11C\uBE0C\uD2C0(Subtle) \uD14C\uB9C8 \uD1A0\uD070\uC744 \uC0AC\uC6A9\uD558\uC5EC \uBD80\uB4DC\uB7FD\uAC8C \uC601\uC5ED\uC744 \uBD84\uB9AC\uD569\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: "\uAC00\uB85C(Horizontal)\uC640 \uC138\uB85C(Vertical) \uBC29\uD5A5\uC5D0 \uB9DE\uB294 \uC801\uC808\uD55C \uB9C8\uC9C4\uACFC \uB192\uC774\uB97C \uBD80\uC5EC\uD569\uB2C8\uB2E4.",
        dont: "\uAD6C\uBD84\uC120\uC744 \uB108\uBB34 \uAD75\uACE0 \uC5B4\uB461\uAC8C \uB9CC\uB4E4\uC5B4 \uCF58\uD150\uCE20\uBCF4\uB2E4 \uB208\uC5D0 \uB744\uAC8C \uD558\uC9C0 \uB9C8\uC138\uC694."
      }
    ],
    relatedPatternIds: ["saas-dashboard", "developer-docs"],
    propsSpec: [
      { name: "orientation", type: "'horizontal' | 'vertical'", defaultValue: "'horizontal'", description: "\uAD6C\uBD84\uC120 \uBC29\uD5A5" },
      { name: "label", type: "string", defaultValue: "''", description: "\uAD6C\uBD84\uC120 \uC911\uC559\uC5D0 \uB4E4\uC5B4\uAC08 \uC778\uB77C\uC778 \uB77C\uBCA8 (\uC608: OR)" }
    ],
    htmlSnippet: `<div class="atom-separator atom-separator-horizontal"></div>
<div class="atom-separator-with-label">
  <span>\uB610\uB294</span>
</div>`,
    reactSnippet: `import { Separator } from '@/components/ui/separator';

export function SeparatorDemo() {
  return (
    <div className="space-y-4">
      <div>\uC139\uC158 A</div>
      <Separator label="\uB610\uB294" />
      <div>\uC139\uC158 B</div>
    </div>
  );
}`,
    vueSnippet: `<template>
  <AtomSeparator orientation="horizontal" />
</template>`
  },
  {
    id: "textarea",
    name: "\uD14D\uC2A4\uD2B8\uC5D0\uB9AC\uC5B4 (Textarea with Counter)",
    category: "form",
    source: "shadcn + bootstrap",
    description: "\uBB38\uC758 \uB0B4\uC6A9, \uB313\uAE00, \uAE34 \uBCF8\uBB38 \uC791\uC131\uC744 \uC704\uD55C \uB2E4\uC911 \uD589 \uC785\uB825 \uD544\uB4DC \uBC0F \uC2E4\uC2DC\uAC04 \uAE00\uC790\uC218 \uCE74\uC6B4\uD130 \uC9C0\uC6D0",
    callout: {
      type: "tip",
      title: "\uC785\uB825 \uAE38\uC774\uC5D0 \uB9DE\uCD98 \uC790\uB3D9 \uB192\uC774 \uC870\uC808",
      text: "\uACE0\uC815\uB41C \uB192\uC774\uC5D0\uC11C \uB0B4\uBD80 \uC2A4\uD06C\uB864\uC774 \uC0DD\uACA8 \uAE00\uC774 \uC798\uB824 \uBCF4\uC774\uB294 \uB2F5\uB2F5\uD568\uC744 \uC5C6\uC560\uAE30 \uC704\uD574 \uC791\uC131 \uB0B4\uC6A9\uC5D0 \uB9DE\uCDB0 \uB192\uC774\uAC00 \uBD80\uB4DC\uB7FD\uAC8C \uD655\uC7A5\uB418\uB294 auto-resize\uB97C \uAD8C\uC7A5\uD569\uB2C8\uB2E4."
    },
    useCases: [
      "\uACE0\uAC1D\uC13C\uD130 1:1 \uBB38\uC758\uC0AC\uD56D \uBC0F \uC0C1\uC138 \uD53C\uB4DC\uBC31 \uC791\uC131",
      "\uBE14\uB85C\uADF8/\uCEE4\uBBA4\uB2C8\uD2F0 \uAC8C\uC2DC\uAE00 \uBC0F \uB313\uAE00 \uC791\uC131\uCC3D",
      "\uBC30\uC1A1 \uC694\uCCAD\uC0AC\uD56D \uBC0F \uC0C1\uC138 \uC8FC\uC18C \uC785\uB825",
      "AI \uD504\uB86C\uD504\uD2B8 \uC785\uB825\uCC3D (\uBA40\uD2F0\uB77C\uC778)"
    ],
    usagePatterns: [
      '\uCD5C\uB300 \uAE00\uC790\uC218 \uC81C\uD55C\uC774 \uC788\uB294 \uACBD\uC6B0 \uC6B0\uCE21 \uD558\uB2E8\uC5D0 "34 / 500\uC790"\uC640 \uAC19\uC740 \uCE74\uC6B4\uD130\uB97C \uC81C\uACF5\uD558\uC5EC \uCD08\uACFC \uC785\uB825\uC744 \uBC29\uC9C0\uD569\uB2C8\uB2E4.',
      '\uB0B4\uC6A9\uC774 \uBE44\uC5B4\uC788\uC744 \uB54C\uB294 "\uC0C1\uC138 \uB0B4\uC6A9\uC744 \uC785\uB825\uD574 \uC8FC\uC138\uC694"\uC640 \uAC19\uC740 \uC548\uB0B4 \uD50C\uB808\uC774\uC2A4\uD640\uB354\uB97C \uC81C\uACF5\uD569\uB2C8\uB2E4.'
    ],
    dosAndDonts: [
      {
        do: "\uC5D0\uB7EC \uC0C1\uD0DC\uC77C \uB54C\uB294 \uC778\uD48B\uACFC \uB3D9\uC77C\uD558\uAC8C \uBD89\uC740\uC0C9 \uD14C\uB450\uB9AC\uC640 \uD558\uB2E8 \uC5D0\uB7EC \uBA54\uC2DC\uC9C0\uB97C \uB178\uCD9C\uD569\uB2C8\uB2E4.",
        dont: "\uBAA8\uBC14\uC77C \uD654\uBA74\uC5D0\uC11C \uD14D\uC2A4\uD2B8\uC5D0\uB9AC\uC5B4\uAC00 \uB108\uBB34 \uC791\uC544 \uB450\uC138 \uAE00\uC790\uB9CC \uBCF4\uC774\uACE0 \uC2A4\uD06C\uB864\uB418\uAC8C \uB9CC\uB4E4\uC9C0 \uB9C8\uC138\uC694."
      }
    ],
    relatedPatternIds: ["developer-docs", "saas-dashboard"],
    propsSpec: [
      { name: "value", type: "string", defaultValue: "''", description: "\uC785\uB825\uB41C \uD14D\uC2A4\uD2B8" },
      { name: "maxLength", type: "number", defaultValue: "undefined", description: "\uCD5C\uB300 \uAE00\uC790\uC218" },
      { name: "rows", type: "number", defaultValue: "4", description: "\uAE30\uBCF8 \uB178\uCD9C \uD589 \uC218" },
      { name: "placeholder", type: "string", defaultValue: "''", description: "\uC548\uB0B4 \uBB38\uAD6C" },
      { name: "onChange", type: "(val: string) => void", defaultValue: "undefined", description: "\uC785\uB825\uAC12 \uBCC0\uACBD \uD578\uB4E4\uB7EC" }
    ],
    htmlSnippet: `<div class="atom-textarea-group">
  <textarea class="atom-textarea" rows="4" placeholder="\uB0B4\uC6A9\uC744 \uC785\uB825\uD558\uC138\uC694"></textarea>
  <div class="atom-textarea-counter">0 / 500\uC790</div>
</div>`,
    reactSnippet: `import { Textarea } from '@/components/ui/textarea';
import { useState } from 'react';

export function TextareaDemo() {
  const [text, setText] = useState('');
  return <Textarea value={text} onChange={setText} maxLength={500} placeholder="\uD53C\uB4DC\uBC31\uC744 \uB0A8\uACA8\uC8FC\uC138\uC694." />;
}`,
    vueSnippet: `<template>
  <AtomTextarea v-model="comment" :max-length="300" />
</template>`
  },
  {
    id: "tree",
    name: "\uD2B8\uB9AC \uBDF0 (Tree View)",
    category: "data",
    source: "shadcn + vs-code",
    description: "\uD3F4\uB354/\uD30C\uC77C \uD0D0\uC0C9\uAE30, \uC870\uC9C1\uB3C4, \uAD8C\uD55C \uACC4\uCE35 \uB4F1 \uC911\uCCA9\uB41C \uD2B8\uB9AC \uB370\uC774\uD130\uB97C \uC2DC\uAC01\uD654\uD558\uACE0 \uD3BC\uCE68/\uC811\uAE30/\uC120\uD0DD\uC744 \uC9C0\uC6D0\uD558\uB294 \uACE0\uC811\uADFC\uC131 \uD2B8\uB9AC \uCEF4\uD3EC\uB10C\uD2B8",
    callout: {
      type: "tip",
      title: "\uC811\uADFC\uC131(A11y) \uD45C\uC900 \uC900\uC218",
      text: 'WAI-ARIA Treeview \uD328\uD134\uC744 \uC900\uC218\uD558\uC5EC \uCEE8\uD14C\uC774\uB108\uC5D0 role="tree", \uAC01 \uD589\uC5D0 role="treeitem", \uC790\uC2DD \uBCF4\uC720 \uC2DC aria-expanded\uC640 \uD0A4\uBCF4\uB4DC \uD0D0\uC0C9(Enter/Space)\uC744 \uC9C0\uC6D0\uD569\uB2C8\uB2E4.'
    },
    propsSpec: [
      { name: "data", type: "TreeNode[]", defaultValue: "[]", description: "\uD2B8\uB9AC \uB178\uB4DC \uACC4\uCE35 \uB370\uC774\uD130 \uBC30\uC5F4 ({ id, label, icon, children, disabled })" },
      { name: "selectedId", type: "string", defaultValue: "undefined", description: "\uD604\uC7AC \uC120\uD0DD\uB41C \uB178\uB4DC\uC758 \uACE0\uC720 ID" },
      { name: "onSelect", type: "(node: TreeNode) => void", defaultValue: "undefined", description: "\uB178\uB4DC \uC120\uD0DD \uC2DC \uD638\uCD9C\uB418\uB294 \uCF5C\uBC31 \uD568\uC218" },
      { name: "defaultExpandedIds", type: "string[]", defaultValue: "[]", description: "\uCD08\uAE30\uC5D0 \uAE30\uBCF8\uC73C\uB85C \uD3BC\uCCD0\uB458 \uB178\uB4DC ID \uBAA9\uB85D" },
      { name: "className", type: "string", defaultValue: "''", description: "\uB8E8\uD2B8 \uCEE8\uD14C\uC774\uB108\uC5D0 \uC804\uB2EC\uD560 \uCD94\uAC00 CSS \uD074\uB798\uC2A4" }
    ],
    useCases: [
      "IDE \uBC0F \uCF54\uB4DC \uC5D0\uB514\uD130\uC758 \uC18C\uC2A4\uCF54\uB4DC \uD30C\uC77C/\uB514\uB809\uD1A0\uB9AC \uACC4\uCE35 \uD0D0\uC0C9\uAE30",
      "\uBD80\uC11C \uBC0F \uD300\uC6D0 \uC870\uC9C1\uB3C4, \uC0AC\uB0B4 \uAD8C\uD55C/\uC5ED\uD560(RBAC) \uBD80\uC5EC \uD2B8\uB9AC \uBDF0",
      "\uB300\uADDC\uBAA8 \uC804\uC790\uC0C1\uAC70\uB798 \uC0C1\uD488 \uCE74\uD14C\uACE0\uB9AC \uB2E4\uB2E8\uACC4 \uBD84\uB958 \uD0D0\uC0C9",
      "\uBB38\uC11C \uBC0F \uC9C0\uC2DD\uBCA0\uC774\uC2A4(Knowledge Base) \uCC55\uD130/\uC139\uC158 \uBAA9\uCC28 \uB0B4\uBE44\uAC8C\uC774\uC158"
    ],
    usagePatterns: [
      "\uC790\uC2DD \uB178\uB4DC\uAC00 \uC788\uB294 \uBD80\uBAA8 \uB178\uB4DC\uB294 \uC811\uAE30/\uD3BC\uCE58\uAE30 \uD1A0\uAE00(\u25B6)\uC744 \uBA85\uD655\uD788 \uC81C\uACF5\uD558\uACE0, \uD68C\uC804 \uC560\uB2C8\uBA54\uC774\uC158\uC73C\uB85C \uC0C1\uD0DC\uB97C \uC778\uC9C0\uC2DC\uD0B5\uB2C8\uB2E4.",
      "\uC120\uD0DD\uB41C \uB178\uB4DC\uB294 \uCD0C\uC2A4\uB7EC\uC6B4 \uAD75\uC740 \uB2E8\uBA74 \uBCF4\uB354(side-tab) \uB300\uC2E0 \uC740\uC740\uD55C \uBE0C\uB79C\uB4DC \uD2F4\uD2B8 \uBC30\uACBD\uACFC \uD3F0\uD2B8 \uAD75\uAE30(font-semibold)\uB85C \uC138\uB828\uB418\uAC8C \uD45C\uD604\uD569\uB2C8\uB2E4.",
      "\uAE4A\uC740 \uC911\uCCA9 \uC2DC\uC5D0\uB294 \uAC00\uC774\uB4DC \uB77C\uC778(dashed border)\uC744 \uAC00\uBCCD\uAC8C \uB450\uC5B4 \uC2DC\uAC01\uC801 \uC704\uACC4\uB97C \uD55C\uB208\uC5D0 \uD30C\uC545\uD560 \uC218 \uC788\uB3C4\uB85D \uB3D5\uC2B5\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: "\uB178\uB4DC\uAC00 \uB9CE\uC744 \uACBD\uC6B0 \uAE30\uBCF8\uC801\uC73C\uB85C 1~2\uB2E8\uACC4\uAE4C\uC9C0\uB9CC \uD3BC\uCE58\uACE0 \uD544\uC694 \uC2DC \uC0AC\uC6A9\uC790\uAC00 \uB4DC\uB9B4\uB2E4\uC6B4\uD558\uB3C4\uB85D \uC124\uACC4\uD569\uB2C8\uB2E4.",
        dont: "\uC218\uBC31 \uAC1C\uC758 \uB178\uB4DC\uB97C \uD55C \uBC88\uC5D0 \uC804\uBD80 \uD3BC\uCCD0\uC11C \uC138\uB85C \uC2A4\uD06C\uB864\uC744 \uBB34\uD55C\uD788 \uAE38\uC5B4\uC9C0\uAC8C \uBC29\uCE58\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4."
      },
      {
        do: "\uD0A4\uBCF4\uB4DC \uC0AC\uC6A9\uC790\uB3C4 \uC811\uADFC\uD560 \uC218 \uC788\uB3C4\uB85D Space\uB098 Enter \uD0A4\uB85C \uD3BC\uCE68/\uC811\uAE30 \uBC0F \uC120\uD0DD\uC744 \uC9C0\uC6D0\uD569\uB2C8\uB2E4.",
        dont: "\uB9C8\uC6B0\uC2A4 \uB354\uBE14\uD074\uB9AD\uC5D0\uB9CC \uC758\uC874\uD558\uAC70\uB098 \uD3EC\uCEE4\uC2A4 \uC544\uC6C3\uB77C\uC778\uC744 \uC81C\uAC70(outline: none)\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4."
      }
    ],
    relatedPatternIds: ["dashboard-overview", "filter-search"],
    htmlSnippet: '<div class="atom-tree" role="tree">\n  <ul class="atom-tree-list">\n    <li class="atom-tree-item" role="treeitem" aria-expanded="true">\n      <div class="atom-tree-node is-selected">\n        <button class="atom-tree-toggle is-expanded">\u25B6</button>\n        <span class="atom-tree-label">src</span>\n      </div>\n    </li>\n  </ul>\n</div>',
    reactSnippet: "import { Tree, TreeNode } from 'atomsystem/components/Tree';\nimport { useState } from 'react';\n\nconst treeData: TreeNode[] = [\n  {\n    id: 'src',\n    label: 'src',\n    children: [\n      { id: 'components', label: 'components', children: [{ id: 'Button.tsx', label: 'Button.tsx' }] },\n      { id: 'index.ts', label: 'index.ts' },\n    ],\n  },\n  { id: 'package.json', label: 'package.json' },\n];\n\nexport function TreeDemo() {\n  const [selectedId, setSelectedId] = useState('index.ts');\n  return <Tree data={treeData} selectedId={selectedId} onSelect={(node) => setSelectedId(node.id)} defaultExpandedIds={['src']} />;\n}",
    vueSnippet: `<template>
  <AtomTree :data="treeData" v-model:selected="selectedId" :default-expanded="['src']" />
</template>`
  },
  {
    id: "container",
    name: "\uCEE8\uD14C\uC774\uB108 (Container)",
    category: "layout",
    source: "AtomSystem Universal",
    description: "\uB514\uC790\uC778 \uD1A0\uD070(--atom-container-*)\uACFC \uC5F0\uB3D9\uB418\uC5B4 \uD654\uBA74 \uD3ED\uC5D0 \uB9DE\uCD98 \uCD5C\uC801 \uB108\uBE44 \uBC0F \uBC18\uC751\uD615 \uC548\uC804 \uC5EC\uBC31(Gutter)\uC744 \uC81C\uACF5\uD558\uB294 \uB798\uD37C \uCEF4\uD3EC\uB10C\uD2B8",
    callout: {
      type: "tip",
      title: "\uD1A0\uD070 \uAE30\uBC18 \uB108\uBE44 \uC81C\uC5B4",
      text: '\uD558\uB4DC\uCF54\uB529\uB41C max-w-[1200px] \uB300\uC2E0 size="sm"|"md"|"lg"|"xl"|"2xl"|"full"\uC744 \uC0AC\uC6A9\uD558\uC5EC DTCG \uD45C\uC900 \uD1A0\uD070\uACFC 100% \uC5F0\uB3D9\uB429\uB2C8\uB2E4.'
    },
    propsSpec: [
      { name: "size", type: "'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full'", defaultValue: "'xl'", description: "\uCEE8\uD14C\uC774\uB108 \uCD5C\uB300 \uB108\uBE44 \uADDC\uACA9 \uD1A0\uD070 (--atom-container-*)" },
      { name: "gutters", type: "boolean", defaultValue: "true", description: "\uD654\uBA74 \uC88C\uC6B0 \uBC18\uC751\uD615 \uC548\uC804 \uD328\uB529 \uC801\uC6A9 \uC5EC\uBD80 (--atom-layout-gutter)" },
      { name: "center", type: "boolean", defaultValue: "true", description: "\uC911\uC559 \uC815\uB82C(mx-auto) \uC801\uC6A9 \uC5EC\uBD80" },
      { name: "as", type: "ElementType", defaultValue: "'div'", description: "\uB80C\uB354\uB9C1\uD560 \uC2DC\uB9E8\uD2F1 HTML \uD0DC\uADF8 (div, section, main \uB4F1)" },
      { name: "className", type: "string", defaultValue: "''", description: "\uCD94\uAC00 \uCEE4\uC2A4\uD140 \uD074\uB798\uC2A4" }
    ],
    useCases: [
      "\uB300\uC2DC\uBCF4\uB4DC \uBA54\uC778 \uBDF0\uC5B4 \uBC0F \uCE74\uD0C8\uB85C\uADF8\uC758 \uCD5C\uB300 \uAC00\uB85C\uD3ED \uD1B5\uC77C",
      '\uB2E8\uC77C \uD3FC, \uACB0\uC81C \uD398\uC774\uC9C0, \uC778\uC99D \uD654\uBA74\uC758 \uC881\uC740 \uC911\uC559 \uC815\uB82C (size="sm")',
      '\uBE14\uB85C\uADF8, \uC544\uD2F0\uD074, \uC9C0\uC2DD \uBCA0\uC774\uC2A4\uC758 \uAC00\uB3C5\uC131 \uC911\uC2EC \uCEE8\uD14C\uC774\uB108 (size="md")',
      '\uCD08\uAD11\uD3ED \uB370\uC774\uD130 \uADF8\uB9AC\uB4DC \uBC0F \uD2B8\uB808\uC774\uB529 \uCC28\uD2B8\uC758 \uC640\uC774\uB4DC \uCEE8\uD14C\uC774\uB108 (size="2xl")'
    ],
    usagePatterns: [
      "\uBAA8\uB4E0 \uD398\uC774\uC9C0 \uBDF0\uC5B4\uC758 \uCD5C\uC0C1\uC704 \uBCF8\uBB38 \uB798\uD37C\uB85C Container\uB97C \uC0AC\uC6A9\uD558\uC5EC \uBAA8\uBC14\uC77C/\uB370\uC2A4\uD06C\uD1B1 \uAC70\uD130\uB97C \uC77C\uAD00\uB418\uAC8C \uC720\uC9C0\uD569\uB2C8\uB2E4.",
      "\uC911\uCCA9 \uCEE8\uD14C\uC774\uB108\uB97C \uD53C\uD558\uACE0, \uC139\uC158 \uB0B4\uBD80\uC5D0\uC11C\uB294 Grid \uB610\uB294 Stack\uC744 \uC0AC\uC6A9\uD558\uC5EC \uAD6C\uC870\uD654\uD569\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: "\uD398\uC774\uC9C0 \uC131\uACA9\uC5D0 \uB9DE\uB294 size \uD1A0\uD070(sm, md, lg, xl, 2xl)\uC744 \uC9C0\uC815\uD558\uC5EC \uC77C\uAD00\uB41C \uBDF0\uD3EC\uD2B8 \uACC4\uCE35\uC744 \uD615\uC131\uD569\uB2C8\uB2E4.",
        dont: "\uD398\uC774\uC9C0\uB9C8\uB2E4 \uC784\uC758\uC758 max-w-[1140px], max-w-[1250px] \uB4F1 \uBE44\uD45C\uC900 \uD558\uB4DC\uCF54\uB529 \uAC12\uC744 \uB09C\uB9BD\uC2DC\uD0A4\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4."
      }
    ],
    relatedPatternIds: ["dashboard-overview", "checkout-flow"],
    htmlSnippet: '<div class="atom-container atom-container-xl">\n  <h1>\uCEE8\uD14C\uC774\uB108 \uBCF8\uBB38</h1>\n</div>',
    reactSnippet: `import { Container } from 'atomsystem/components/Container';

export function ContainerDemo() {
  return (
    <Container size="xl">
      <h1 className="text-xl font-bold">\uB300\uC2DC\uBCF4\uB4DC \uBDF0\uC5B4</h1>
      <p>\uD1A0\uD070 \uC2DC\uC2A4\uD15C\uACFC \uC5F0\uB3D9\uB41C \uC548\uC804 \uD328\uB529\uACFC \uB108\uBE44\uAC00 \uC790\uB3D9 \uC801\uC6A9\uB429\uB2C8\uB2E4.</p>
    </Container>
  );
}`,
    vueSnippet: '<template>\n  <div class="atom-container atom-container-xl">\n    <slot />\n  </div>\n</template>'
  },
  {
    id: "layout",
    name: "\uB808\uC774\uC544\uC6C3 & \uC2A4\uD0DD (Layout & Stack)",
    category: "layout",
    source: "AtomSystem Universal",
    description: "\uC804\uCCB4 \uD398\uC774\uC9C0 \uC258(Header, Sidebar, Content, Footer) \uBC0F \uC2A4\uD398\uC774\uC2F1 \uD1A0\uD070 \uAE30\uBC18\uC758 \uC120\uD615/\uACA9\uC790 \uC870\uB9BD \uB3C4\uAD6C(Stack, Grid, Section)",
    callout: {
      type: "tip",
      title: "\uB808\uACE0 \uC870\uB9BD\uC758 \uBF08\uB300",
      text: "Layout.Header, Layout.Sidebar, Layout.Content, Layout.Stack, Layout.Grid\uB97C \uD65C\uC6A9\uD558\uC5EC 100% \uD1A0\uD070\uD654\uB41C \uB808\uC774\uC544\uC6C3\uC744 \uAD6C\uCD95\uD569\uB2C8\uB2E4."
    },
    propsSpec: [
      { name: "direction", type: "'vertical' | 'horizontal'", defaultValue: "'vertical'", description: "Stack \uBC30\uCE58 \uBC29\uD5A5" },
      { name: "gap", type: "'1' | '2' | '3' | '4' | '6' | '8' | '12'", defaultValue: "'4'", description: "\uC2A4\uD398\uC774\uC2F1 \uD1A0\uD070 \uB2E8\uC704 \uAC04\uACA9 (--atom-space-*)" },
      { name: "align", type: "'start' | 'center' | 'end' | 'stretch'", defaultValue: "'stretch'", description: "\uAD50\uCC28\uCD95 \uC815\uB82C" },
      { name: "justify", type: "'start' | 'center' | 'end' | 'between' | 'around'", defaultValue: "'start'", description: "\uC8FC\uCD95 \uC815\uB82C" },
      { name: "cols", type: "1 | 2 | 3 | 4 | 6 | 12", defaultValue: "3", description: "Grid \uCEEC\uB7FC \uC218" }
    ],
    useCases: [
      "\uB300\uC2DC\uBCF4\uB4DC \uAE00\uB85C\uBC8C \uC258 (\uC0C1\uB2E8 \uB124\uBE44\uBC14 + \uC88C\uCE21 \uC0AC\uC774\uB4DC\uBC14 + \uBA54\uC778 \uBCF8\uBB38)",
      '\uD3FC \uD544\uB4DC \uAC04\uC758 \uC218\uC9C1 \uC2A4\uD0DD \uC815\uB82C (gap="4")',
      '\uBC84\uD2BC \uADF8\uB8F9 \uBC0F \uC561\uC158 \uD234\uBC14\uC758 \uC218\uD3C9 \uC2A4\uD0DD \uC815\uB82C (direction="horizontal", gap="2")',
      '\uBC18\uC751\uD615 \uCE74\uB4DC \uB9AC\uC2A4\uD2B8\uC758 3\uC5F4 \uADF8\uB9AC\uB4DC \uBC30\uCE58 (Grid cols={3} gap="4")'
    ],
    usagePatterns: [
      "\uC784\uC758\uC758 margin-bottom, padding-top \uB300\uC2E0 Stack\uC758 gap \uC18D\uC131\uC744 \uD1B5\uD574 \uD1A0\uD070 \uAE30\uBC18 \uC77C\uAD00\uB41C \uB9AC\uB4EC\uC744 \uC720\uC9C0\uD569\uB2C8\uB2E4.",
      "\uCE74\uB4DC \uBAA9\uB85D\uC5D0\uB294 Grid \uCEF4\uD3EC\uB10C\uD2B8\uB97C \uC0AC\uC6A9\uD558\uC5EC \uBAA8\uBC14\uC77C(1\uC5F4) -> \uD0DC\uBE14\uB9BF(2\uC5F4) -> \uB370\uC2A4\uD06C\uD1B1(3\uC5F4) \uBC18\uC751\uD615 \uC804\uD658\uC744 \uBCF4\uC7A5\uD569\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: 'Stack\uACFC Grid\uC5D0 \uC815\uC758\uB41C \uD1A0\uD070 gap("2", "4", "6", "8")\uC744 \uC0AC\uC6A9\uD558\uC5EC \uC5EC\uBC31\uC744 \uCCB4\uACC4\uD654\uD569\uB2C8\uB2E4.',
        dont: "\uC790\uC2DD \uC5D8\uB9AC\uBA3C\uD2B8\uB9C8\uB2E4 \uC81C\uAC01\uAC01 mb-[17px], mt-[23px] \uB4F1 \uBD88\uADDC\uCE59\uD55C \uC778\uB77C\uC778 \uB9C8\uC9C4\uC744 \uBD80\uC5EC\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4."
      }
    ],
    relatedPatternIds: ["dashboard-overview", "filter-search"],
    htmlSnippet: '<div class="atom-layout-shell">\n  <header class="atom-layout-header">\uD5E4\uB354</header>\n  <main class="atom-layout-content">\n    <div class="atom-stack-v atom-gap-4">\uC2A4\uD0DD \uBCF8\uBB38</div>\n  </main>\n</div>',
    reactSnippet: `import { Layout, Container, Stack, Grid } from 'atomsystem/components/Layout';

export function LayoutDemo() {
  return (
    <Layout>
      <Layout.Header>\uD5E4\uB354</Layout.Header>
      <Layout.Content>
        <Container size="xl">
          <Stack gap="6">
            <h1 className="text-2xl font-bold">\uB300\uC2DC\uBCF4\uB4DC</h1>
            <Grid cols={3} gap="4">
              <div>\uCE74\uB4DC 1</div>
              <div>\uCE74\uB4DC 2</div>
              <div>\uCE74\uB4DC 3</div>
            </Grid>
          </Stack>
        </Container>
      </Layout.Content>
    </Layout>
  );
}`,
    vueSnippet: '<template>\n  <div class="atom-layout-shell">\n    <slot />\n  </div>\n</template>'
  },
  {
    id: "navbar",
    name: "\uAE00\uB85C\uBC8C \uB124\uBE44\uAC8C\uC774\uC158 (Global Navbar)",
    category: "navigation",
    source: "AtomSystem Universal",
    description: "\uC0C1\uB2E8 \uBE0C\uB79C\uB4DC \uB85C\uACE0, \uB124\uBE44\uAC8C\uC774\uC158 \uBA54\uB274 \uBC0F \uC720\uC800 \uCEE8\uD2B8\uB864\uC744 \uC81C\uACF5\uD558\uB294 \uAE00\uB85C\uBC8C \uD5E4\uB354",
    callout: {
      type: "tip",
      title: "\uAE00\uB85C\uBC8C \uD5E4\uB354 \uB124\uBE44\uAC8C\uC774\uC158",
      text: "\uBAA8\uB4E0 \uD398\uC774\uC9C0\uC758 \uCD5C\uC0C1\uB2E8\uC5D0 \uC704\uCE58\uD558\uBA70, \uBE0C\uB79C\uB4DC \uB85C\uACE0, \uC8FC\uC694 \uC139\uC158 \uB9C1\uD06C, \uAE00\uB85C\uBC8C \uAC80\uC0C9 \uBC0F \uC0AC\uC6A9\uC790 \uD504\uB85C\uD544 \uBA54\uB274\uB97C \uC77C\uAD00\uB418\uAC8C \uC81C\uACF5\uD569\uB2C8\uB2E4."
    },
    propsSpec: [
      { name: "sticky", type: "boolean", defaultValue: "false", description: "\uC0C1\uB2E8 \uACE0\uC815 \uC2A4\uD2F0\uD0A4 \uD65C\uC131\uD654 \uC5EC\uBD80" },
      { name: "bordered", type: "boolean", defaultValue: "true", description: "\uD558\uB2E8 \uD14C\uB450\uB9AC \uAD6C\uBD84\uC120 \uD45C\uC2DC \uC5EC\uBD80" },
      { name: "blur", type: "boolean", defaultValue: "true", description: "\uBC18\uD22C\uBA85 \uAE00\uB798\uC2A4\uBAA8\uD53C\uC998(backdrop-blur) \uBC30\uACBD \uC801\uC6A9" },
      { name: "variable", type: "'default' | 'floating' | string", defaultValue: "'default'", description: "\uC2A4\uD29C\uB514\uC624 \uC124\uC815 \uBCC0\uC218 \uD074\uB798\uC2A4 (atom-navbar--*)" }
    ],
    useCases: [
      "\uC6F9 \uC560\uD50C\uB9AC\uCF00\uC774\uC158 \uBC0F SaaS \uC81C\uD488\uC758 \uCD5C\uC0C1\uB2E8 \uAE00\uB85C\uBC8C \uD5E4\uB354",
      "\uBE0C\uB79C\uB4DC \uB85C\uACE0, \uAE00\uB85C\uBC8C \uAC80\uC0C9, \uC54C\uB9BC, \uD504\uB85C\uD544 \uC544\uBC14\uD0C0 \uD1B5\uD569 \uC81C\uC5B4",
      "\uBAA8\uBC14\uC77C \uBC18\uC751\uD615 \uD1A0\uAE00 \uBA54\uB274 \uC5F0\uB3D9"
    ],
    usagePatterns: [
      "sticky \uC18D\uC131\uC744 \uD65C\uC131\uD654\uD558\uC5EC \uAE34 \uC2A4\uD06C\uB864 \uD398\uC774\uC9C0\uC5D0\uC11C\uB3C4 \uD56D\uC0C1 \uC0C1\uB2E8\uC5D0 \uACE0\uC815\uD569\uB2C8\uB2E4.",
      "backdrop-blur\uC640 \uC870\uD569\uD558\uC5EC \uC2A4\uD06C\uB864 \uC2DC \uC138\uB828\uB41C \uAE00\uB798\uC2A4\uBAA8\uD53C\uC998 \uD6A8\uACFC\uB97C \uC5F0\uCD9C\uD569\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: "\uBAA8\uBC14\uC77C \uBDF0\uD3EC\uD2B8\uC5D0\uC11C\uB294 NavbarToggle\uC744 \uD1B5\uD574 \uD584\uBC84\uAC70 \uBA54\uB274\uB85C \uBC18\uC751\uD615 \uC804\uD658\uD569\uB2C8\uB2E4.",
        dont: "\uB124\uBE44\uBC14 \uC548\uC5D0 \uACFC\uB3C4\uD558\uAC8C \uB9CE\uC740 \uD14D\uC2A4\uD2B8 \uB9C1\uD06C\uB97C \uB098\uC5F4\uD558\uC5EC \uBDF0\uD3EC\uD2B8 \uD3ED\uC744 \uCD08\uACFC\uD558\uC9C0 \uC54A\uB3C4\uB85D \uD569\uB2C8\uB2E4."
      }
    ],
    relatedPatternIds: ["saas-dashboard", "developer-docs"],
    htmlSnippet: `<header class="atom-navbar">
  <div class="atom-navbar-brand">AtomSystem</div>
  <nav class="atom-navbar-nav">
    <a href="#" class="atom-navbar-link active">Home</a>
    <a href="#" class="atom-navbar-link">Docs</a>
  </nav>
</header>`,
    reactSnippet: `import {
  Navbar,
  NavbarBrand,
  NavbarNav,
  NavbarLink,
  NavbarActions,
  Button
} from '@/components/ui';

export function NavbarDemo() {
  return (
    <Navbar sticky bordered blur variable="default">
      <NavbarBrand href="/">
        <span className="w-2.5 h-2.5 rounded-full bg-(--accent-primary)" />
        <span>AtomSystem</span>
      </NavbarBrand>
      <NavbarNav>
        <NavbarLink href="#overview" active>\uB300\uC2DC\uBCF4\uB4DC</NavbarLink>
        <NavbarLink href="#analytics">\uD1B5\uACC4 \uBD84\uC11D</NavbarLink>
        <NavbarLink href="#settings">\uC2DC\uC2A4\uD15C \uC124\uC815</NavbarLink>
      </NavbarNav>
      <NavbarActions>
        <Button variant="outline" size="sm">\uB85C\uADF8\uC778</Button>
        <Button variant="primary" size="sm">\uC2DC\uC791\uD558\uAE30</Button>
      </NavbarActions>
    </Navbar>
  );
}`
  },
  {
    id: "sidebar",
    name: "\uC0AC\uC774\uB4DC\uBC14 & \uC0AC\uC774\uB4DC\uBA54\uB274 (Sidebar & SideMenu)",
    category: "navigation",
    source: "AtomSystem Universal",
    description: "\uC5C5\uBB34\uC6A9 \uB300\uC2DC\uBCF4\uB4DC \uBC0F \uBCF5\uC7A1\uD55C \uC6F9 \uC571\uC758 \uACC4\uCE35\uD615 \uBA54\uB274, \uD504\uB85C\uC81D\uD2B8 \uC2A4\uC704\uCC98 \uBC0F \uC0AC\uC6A9\uC790 \uC124\uC815\uC744 \uC81C\uACF5\uD558\uB294 \uC0AC\uC774\uB4DC\uBC14",
    callout: {
      type: "tip",
      title: "\uACC4\uCE35\uD615 \uC0AC\uC774\uB4DC\uBC14",
      text: "SidebarHeader, SidebarContent, SidebarGroup, SidebarMenuButton, SidebarFooter \uAD6C\uC870\uB85C 100% \uD1A0\uD070\uD654\uB41C \uC0AC\uC774\uB4DC \uB124\uBE44\uAC8C\uC774\uC158\uC744 \uC870\uB9BD\uD569\uB2C8\uB2E4."
    },
    propsSpec: [
      { name: "collapsed", type: "boolean", defaultValue: "false", description: "\uC2AC\uB9BC \uBAA8\uB4DC(\uC544\uC774\uCF58 \uC804\uC6A9 72px) \uC811\uD798 \uC5EC\uBD80" },
      { name: "width", type: "string", defaultValue: "'260px'", description: "\uAE30\uBCF8 \uD3BC\uCCD0\uC9C4 \uB108\uBE44" },
      { name: "collapsedWidth", type: "string", defaultValue: "'72px'", description: "\uC811\uD78C \uC0C1\uD0DC\uC758 \uC2AC\uB9BC \uB108\uBE44" },
      { name: "variable", type: "'default' | 'floating' | string", defaultValue: "'default'", description: "\uC2A4\uD29C\uB514\uC624 \uC124\uC815 \uBCC0\uC218 \uD074\uB798\uC2A4 (atom-sidebar--*)" }
    ],
    useCases: [
      "\uC5B4\uB4DC\uBBFC \uCF58\uC194, SaaS \uB300\uC2DC\uBCF4\uB4DC\uC758 \uBA54\uC778 \uC0AC\uC774\uB4DC \uB124\uBE44\uAC8C\uC774\uC158",
      "\uC544\uC774\uCF58 \uAE30\uBC18 \uC2AC\uB9BC \uBAA8\uB4DC (collapsed)\uC640 \uD655\uC7A5 \uBAA8\uB4DC \uD1A0\uAE00 \uC804\uD658",
      "\uADF8\uB8F9\uBCC4 \uACC4\uCE35 \uBA54\uB274(SidebarGroup) \uBC0F \uD65C\uC131 \uC778\uB514\uCF00\uC774\uD130 \uBC30\uC9C0 \uD45C\uC2DC"
    ],
    usagePatterns: [
      "\uBCF5\uC7A1\uD55C \uBA54\uB274 \uD56D\uBAA9\uC740 SidebarGroup\uACFC SidebarGroupLabel\uB85C \uCE74\uD14C\uACE0\uB9AC\uD654\uD569\uB2C8\uB2E4.",
      "\uD604\uC7AC \uD65C\uC131\uD654\uB41C \uBA54\uB274\uB294 active \uC18D\uC131\uC744 \uBD80\uC5EC\uD558\uC5EC \uBE0C\uB79C\uB4DC \uCEEC\uB7EC\uB85C \uBA85\uD655\uD558\uAC8C \uAC15\uC870\uD569\uB2C8\uB2E4."
    ],
    dosAndDonts: [
      {
        do: "collapsed \uC0C1\uD0DC\uC77C \uB54C\uB294 \uC544\uC774\uCF58\uB9CC \uB178\uCD9C\uD558\uACE0 \uD234\uD301\uC774\uB098 \uD0C0\uC774\uD2C0 \uC18D\uC131\uC744 \uC81C\uACF5\uD569\uB2C8\uB2E4.",
        dont: "\uC0AC\uC774\uB4DC\uBC14 \uB0B4\uBD80\uC5D0 \uBD88\uD544\uC694\uD558\uAC8C \uAE4A\uC740 3\uB2E8\uACC4 \uC774\uC0C1\uC758 \uB2E4\uB2E8\uACC4 \uC11C\uBE0C\uBA54\uB274\uB97C \uB0A8\uBC1C\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4."
      }
    ],
    relatedPatternIds: ["saas-dashboard", "developer-docs"],
    htmlSnippet: `<aside class="atom-sidebar">
  <div class="atom-sidebar-header">\uB300\uC2DC\uBCF4\uB4DC</div>
  <ul class="atom-sidebar-menu">
    <li><a class="atom-sidebar-item active">\uD648</a></li>
  </ul>
</aside>`,
    reactSnippet: `import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter
} from '@/components/ui';
import { LayoutDashboard, Users, Settings } from 'lucide-react';

export function SidebarDemo() {
  return (
    <Sidebar variable="default">
      <SidebarHeader>
        <span className="font-bold text-sm">Atom Console</span>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Core</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton active icon={<LayoutDashboard className="w-4 h-4" />}>
                \uB300\uC2DC\uBCF4\uB4DC
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton icon={<Users className="w-4 h-4" />}>
                \uC0AC\uC6A9\uC790 \uAD00\uB9AC
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton icon={<Settings className="w-4 h-4" />}>
                \uC124\uC815
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <span className="text-xs text-(--text-muted)">v1.2.0</span>
      </SidebarFooter>
    </Sidebar>
  );
}`
  },
  {
    id: "nav",
    name: "\uC720\uB2C8\uBC84\uC124 \uD0D0\uC0C9 (Nav & NavItem)",
    category: "navigation",
    source: "AtomSystem Universal",
    description: "\uD654\uBA74 \uB0B4 \uD0ED \uBC14, \uC54C\uC57D\uD615 \uD544\uD130, \uC138\uADF8\uBA3C\uD2B8 \uBC15\uC2A4, 2-Depth \uB4DC\uB86D\uB2E4\uC6B4\uC744 \uC77C\uAD00\uB418\uAC8C \uC81C\uACF5\uD558\uB294 \uB9CC\uB2A5 \uB124\uBE44\uAC8C\uC774\uC158 \uC6D0\uC790 (Nav, NavItem, NavLink, NavDropdown)",
    callout: {
      type: "tip",
      title: "\uC720\uB2C8\uBC84\uC124 \uD0D0\uC0C9 \uCEF4\uD3EC\uB10C\uD2B8",
      text: 'Nav\uB294 variant="default" | "pills" | "tabs" | "segmented" \uBC0F orientation="horizontal" | "vertical"\uC744 \uC81C\uACF5\uD558\uBA70, \uB0B4\uBD80 \uC0C1\uD0DC\uAC00 \uCEA1\uC290\uD654\uB41C NavDropdown\uACFC \uD568\uAED8 \uBCF5\uC7A1\uD55C 2-Depth \uBA54\uB274\uB97C \uC120\uC5B8\uC801\uC73C\uB85C \uC870\uB9BD\uD569\uB2C8\uB2E4.'
    },
    propsSpec: [
      { name: "variant", type: "'default' | 'pills' | 'tabs' | 'segmented'", defaultValue: "'default'", description: "\uD0D0\uC0C9 \uC2A4\uD0C0\uC77C (\uAE30\uBCF8 \uB9C1\uD06C, \uC54C\uC57D\uD615 \uD544\uD130, \uBC11\uC904 \uD0ED, \uBC15\uC2A4\uD615 \uBD84\uD560)" },
      { name: "orientation", type: "'horizontal' | 'vertical'", defaultValue: "'horizontal'", description: "\uBC30\uCE58 \uBC29\uD5A5" },
      { name: "size", type: "'sm' | 'md' | 'lg'", defaultValue: "'md'", description: "\uD06C\uAE30 \uC2A4\uCF00\uC77C" },
      { name: "fluid", type: "boolean", defaultValue: "false", description: "\uB108\uBE44 100% \uC5EC\uBD80" }
    ],
    useCases: [
      "\uAE00\uB85C\uBC8C \uD5E4\uB354 \uBC0F \uC0AC\uC774\uB4DC\uBC14 \uB0B4 1-Depth / 2-Depth \uBA54\uB274 \uAD6C\uC131",
      "\uB370\uC774\uD130 \uD14C\uC774\uBE14 \uBC0F \uBAA9\uB85D \uC0C1\uB2E8\uC758 \uCE74\uD14C\uACE0\uB9AC \uD544\uD130\uB9C1 \uC54C\uC57D \uBC14 (pills)",
      "\uD3FC \uB610\uB294 \uBDF0 \uBAA8\uB4DC \uC804\uD658\uC6A9 \uBD84\uD560 \uCEE8\uD2B8\uB864 (segmented)",
      "\uBB38\uC11C \uBC0F \uC124\uC815 \uD398\uC774\uC9C0\uC758 \uC139\uC158 \uD0ED (tabs)"
    ],
    usagePatterns: [
      "\uCEF4\uD3EC\uB10C\uD2B8 \uB0B4\uC5D0 \uC778\uB77C\uC778\uC73C\uB85C div\uB098 \uB0A0\uB9BC \uD0DC\uADF8\uB97C \uC791\uC131\uD558\uC9C0 \uC54A\uACE0 Nav + NavItem + NavLink\uB85C \uC870\uB9BD",
      "2-Depth \uD558\uC704 \uBA54\uB274\uB294 NavDropdown \uBC0F NavDropdownItem\uC744 \uC0AC\uC6A9\uD558\uC5EC \uC774\uBCA4\uD2B8 \uCEA1\uC290\uD654",
      "\uBC84\uD2BC \uC561\uC158 \uD544\uC694 \uC2DC NavLink asButton prop \uD65C\uC6A9"
    ],
    dosAndDonts: [
      {
        do: '\uCE74\uD14C\uACE0\uB9AC \uD544\uD130\uB098 \uD0ED \uBC14 \uC791\uC131 \uC2DC <Nav variant="pills"> \uB610\uB294 <Nav variant="tabs">\uB97C \uC0AC\uC6A9\uD558\uC2ED\uC2DC\uC624.',
        dont: '\uC784\uC758\uC758 <div className="flex gap-2">\uC640 \uB0A0\uB9BC \uBC84\uD2BC \uBB36\uC74C\uC744 \uC9C1\uC811 \uAD6C\uD604\uD558\uC9C0 \uB9C8\uC2ED\uC2DC\uC624.'
      },
      {
        do: '2-Depth \uB4DC\uB86D\uB2E4\uC6B4\uC774 \uD544\uC694\uD560 \uB54C\uB294 <NavDropdown label="..."> \uCEF4\uD3EC\uB10C\uD2B8\uB97C \uC0AC\uC6A9\uD558\uC2ED\uC2DC\uC624.',
        dont: "\uB9C8\uC6B0\uC2A4 \uC5D4\uD130/\uB9AC\uBE0C \uD0C0\uC774\uBA38\uB098 \uC704\uCE58 \uACC4\uC0B0\uC744 \uAC1C\uBCC4 \uD398\uC774\uC9C0 \uCEF4\uD3EC\uB10C\uD2B8\uC5D0 \uC9C1\uC811 \uC778\uB77C\uC778\uC73C\uB85C \uC791\uC131\uD558\uC9C0 \uB9C8\uC2ED\uC2DC\uC624."
      }
    ],
    relatedPatternIds: ["dashboard-analytics", "table-master-detail"],
    htmlSnippet: `<nav class="atom-nav atom-nav--pills" role="navigation">
  <div class="atom-nav-item">
    <a href="#" class="atom-nav-link atom-nav-link--active">\uC804\uCCB4</a>
  </div>
  <div class="atom-nav-item">
    <a href="#" class="atom-nav-link">\uB514\uC790\uC778</a>
  </div>
  <div class="atom-nav-item">
    <a href="#" class="atom-nav-link">\uAC1C\uBC1C</a>
  </div>
</nav>`,
    reactSnippet: `import { Nav, NavItem, NavLink, NavDropdown, NavDropdownItem } from '@/components/ui';

export function ExampleNav() {
  return (
    <Nav variant="pills" size="sm">
      <NavItem active>
        <NavLink asButton active>\uC804\uCCB4 (All)</NavLink>
      </NavItem>
      <NavItem>
        <NavLink asButton>\uB514\uC790\uC778 (Design)</NavLink>
      </NavItem>
      <NavItem>
        <NavLink asButton>\uC5D4\uC9C0\uB2C8\uC5B4\uB9C1 (Engineering)</NavLink>
      </NavItem>
      <NavItem>
        <NavDropdown label="\uB77C\uC774\uBE0C\uB7EC\uB9AC">
          <NavDropdownItem title="\uD1A0\uD070 (Tokens)" description="W3C DTCG \uC0AC\uC591" />
          <NavDropdownItem title="\uCEF4\uD3EC\uB10C\uD2B8 (Components)" description="28\uAC1C \uC6D0\uC790/\uBD84\uC790" />
        </NavDropdown>
      </NavItem>
    </Nav>
  );
}`
  },
  {
    id: "chart",
    name: "\uB370\uC774\uD130 \uCC28\uD2B8 (Chart)",
    category: "feedback",
    source: "AtomSystem Universal",
    description: "\uC2DC\uACC4\uC5F4 \uB370\uC774\uD130, \uB9E4\uCD9C \uCD94\uC774, \uCE74\uD14C\uACE0\uB9AC \uBE44\uAD50\uB97C \uC120\uC5B8\uC801\uC73C\uB85C \uC2DC\uAC01\uD654\uD558\uB294 \uACE0\uC131\uB2A5 \uBCA1\uD130 \uCC28\uD2B8 \uCEF4\uD3EC\uB10C\uD2B8 (Line, Bar, Area)",
    callout: {
      type: "tip",
      title: "\uC81C\uB85C \uB7F0\uD0C0\uC784 \uCE5C\uD654\uC801 \uBCA1\uD130 \uCC28\uD2B8",
      text: "Chart \uCEF4\uD3EC\uB10C\uD2B8\uB294 \uBB34\uAC70\uC6B4 \uC11C\uB4DC\uD30C\uD2F0 \uB77C\uC774\uBE0C\uB7EC\uB9AC \uC5C6\uC774 \uBE0C\uB77C\uC6B0\uC800 \uB124\uC774\uD2F0\uBE0C SVG \uBC0F W3C DTCG \uC2DC\uB9E8\uD2F1 \uD1A0\uD070(var(--accent-primary), var(--atom-color-success) \uB4F1)\uACFC 100% \uACB0\uD569\uD558\uC5EC \uB80C\uB354\uB9C1 \uC624\uBC84\uD5E4\uB4DC\uAC00 \uC81C\uB85C\uC785\uB2C8\uB2E4."
    },
    propsSpec: [
      { name: "data", type: "ChartDataPoint[]", defaultValue: "[]", description: "\uCC28\uD2B8 \uB370\uC774\uD130 \uBC30\uC5F4 ({ label, value })" },
      { name: "type", type: "'line' | 'bar' | 'area'", defaultValue: "'line'", description: "\uCC28\uD2B8 \uC720\uD615 (\uB77C\uC778, \uBC14, \uC601\uC5ED)" },
      { name: "variant", type: "'primary' | 'secondary' | 'success' | 'danger' | 'warning'", defaultValue: "'primary'", description: "\uC2DC\uB9E8\uD2F1 \uC0C9\uC0C1 \uD14C\uB9C8" },
      { name: "height", type: "number", defaultValue: "200", description: "\uCC28\uD2B8 \uB192\uC774(px)" },
      { name: "showGrid", type: "boolean", defaultValue: "true", description: "\uC218\uD3C9 \uBC30\uACBD \uADF8\uB9AC\uB4DC \uD45C\uC2DC \uC5EC\uBD80" },
      { name: "showPoints", type: "boolean", defaultValue: "true", description: "\uB370\uC774\uD130 \uD3EC\uC778\uD2B8 \uC810 \uD45C\uC2DC \uC5EC\uBD80" },
      { name: "showLabels", type: "boolean", defaultValue: "true", description: "X\uCD95 \uB77C\uBCA8 \uD45C\uC2DC \uC5EC\uBD80" },
      { name: "showTooltip", type: "boolean", defaultValue: "true", description: "\uD638\uBC84 \uD234\uD301 \uD45C\uC2DC \uC5EC\uBD80" }
    ],
    useCases: [
      "\uC5D4\uD130\uD504\uB77C\uC774\uC988 \uB300\uC2DC\uBCF4\uB4DC\uC758 \uC2E4\uC2DC\uAC04 \uB9E4\uCD9C \uBC0F \uD2B8\uB798\uD53D \uC2DC\uACC4\uC5F4 \uBAA8\uB2C8\uD130\uB9C1",
      "\uC6D4\uBCC4/\uBD84\uAE30\uBCC4 \uC131\uACFC \uC9C0\uD45C \uBE44\uAD50 (Bar \uCC28\uD2B8)",
      "\uB204\uC801 \uBCFC\uB968 \uBC0F \uC804\uD658\uC728 \uCD94\uC138 \uBD84\uC11D (Area \uCC28\uD2B8)",
      "\uD575\uC2EC KPI \uCE74\uB4DC \uD558\uB2E8\uC758 \uBBF8\uB2C8 \uC2A4\uD30C\uD06C\uB77C\uC778 \uD2B8\uB80C\uB4DC \uC2DC\uAC01\uD654"
    ],
    usagePatterns: [
      '\uB370\uC774\uD130 \uD3EC\uC778\uD2B8\uB294 { label: "1\uC6D4", value: 120 } \uD615\uD0DC\uC758 \uD45C\uC900 \uBC30\uC5F4\uB85C \uC804\uB2EC',
      '\uC0C1\uC2B9/\uC131\uACF5 \uC9C0\uD45C\uC5D0\uB294 variant="success", \uC190\uC2E4/\uACBD\uACE0 \uC9C0\uD45C\uC5D0\uB294 variant="danger" \uC801\uC6A9',
      "\uC778\uC2A4\uD399\uD130\uC5D0\uC11C \uD1A0\uD070(strokeColor, fillColor, gridColor)\uACFC 1:1 \uBC14\uC778\uB529\uD558\uC5EC \uC2E4\uC2DC\uAC04 \uCEE4\uC2A4\uD130\uB9C8\uC774\uC9D5"
    ],
    dosAndDonts: [
      {
        do: '\uC2DC\uACC4\uC5F4 \uCD94\uC138\uB97C \uD45C\uD604\uD560 \uB54C\uB294 <Chart type="line" data={...} />\uB97C \uC0AC\uC6A9\uD558\uC2ED\uC2DC\uC624.',
        dont: "\uBCF5\uC7A1\uD558\uACE0 \uBB34\uAC70\uC6B4 \uC678\uBD80 \uB77C\uC774\uBE0C\uB7EC\uB9AC(Chart.js, Recharts \uB4F1 500KB+)\uB97C \uBB34\uBD84\uBCC4\uD558\uAC8C \uCD94\uAC00\uD558\uC5EC \uBC88\uB4E4 \uD06C\uAE30\uB97C \uD0A4\uC6B0\uC9C0 \uB9C8\uC2ED\uC2DC\uC624."
      },
      {
        do: '\uC0C1\uC2B9\uC774\uB098 \uC704\uD5D8 \uAC19\uC740 \uBE44\uC988\uB2C8\uC2A4 \uC758\uBBF8\uAC00 \uB2F4\uAE34 \uCC28\uD2B8\uB294 variant="success" \uB610\uB294 variant="danger"\uB97C \uD65C\uC6A9\uD558\uC2ED\uC2DC\uC624.',
        dont: "\uD558\uB4DC\uCF54\uB529\uB41C HEX \uCEEC\uB7EC(var(--accent-primary), #10b981)\uB97C \uCC28\uD2B8\uC5D0 \uC778\uB77C\uC778\uC73C\uB85C \uC9C1\uC811 \uC791\uC131\uD558\uC9C0 \uB9C8\uC2ED\uC2DC\uC624."
      }
    ],
    relatedPatternIds: ["dashboard-analytics", "metric-stat-card"],
    htmlSnippet: `<div class="atom-chart" data-component="chart" data-type="line">
  <svg viewBox="0 0 600 200" class="w-full">
    <!-- W3C Token-bound SVG elements -->
  </svg>
</div>`,
    reactSnippet: `import { Chart } from '@/components/ui';

export function ExampleChart() {
  const data = [
    { label: '1\uC6D4', value: 120 },
    { label: '2\uC6D4', value: 180 },
    { label: '3\uC6D4', value: 150 },
    { label: '4\uC6D4', value: 240 },
    { label: '5\uC6D4', value: 310 },
  ];

  return <Chart type="area" variant="primary" data={data} height={200} />;
}`
  },
  {
    id: "offcanvas",
    name: "\uC624\uD504\uCE94\uBC84\uC2A4 \uC11C\uB78D (Offcanvas)",
    category: "layout",
    source: "AtomSystem Universal",
    description: "\uD654\uBA74 \uAC00\uC7A5\uC790\uB9AC(\uC88C, \uC6B0, \uC0C1, \uD558)\uC5D0\uC11C \uBD80\uB4DC\uB7FD\uAC8C \uC2AC\uB77C\uC774\uB4DC\uB418\uC5B4 \uB098\uD0C0\uB098\uB294 \uC624\uD504\uCE94\uBC84\uC2A4 \uD328\uB110 \uBC0F \uC11C\uB78D\uD615 \uC624\uBC84\uB808\uC774 \uCEF4\uD3EC\uB10C\uD2B8",
    callout: {
      type: "tip",
      title: "\uACE0\uC811\uADFC\uC131 \uC2AC\uB77C\uC774\uB4DC\uC624\uBC84 \uC11C\uB78D",
      text: "Offcanvas \uCEF4\uD3EC\uB10C\uD2B8\uB294 \uBA54\uC778 \uD654\uBA74\uC758 \uC791\uC5C5 \uD750\uB984\uC744 \uC720\uC9C0\uD55C \uCC44 \uC138\uBD80 \uC18D\uC131 \uD3B8\uC9D1, \uBAA8\uBC14\uC77C \uAE00\uB85C\uBC8C \uB0B4\uBE44\uAC8C\uC774\uC158, \uD544\uD130 \uC2DC\uD2B8\uB97C \uC81C\uACF5\uD558\uBA70 W3C DTCG \uC2DC\uB9E8\uD2F1 \uD1A0\uD070\uACFC \uC644\uC804\uD558\uAC8C \uACB0\uD569\uB429\uB2C8\uB2E4."
    },
    propsSpec: [
      { name: "isOpen", type: "boolean", defaultValue: "false", description: "\uC624\uD504\uCE94\uBC84\uC2A4 \uC11C\uB78D\uC758 \uC5F4\uB9BC/\uB2EB\uD798 \uC0C1\uD0DC\uB97C \uC81C\uC5B4\uD569\uB2C8\uB2E4." },
      { name: "onClose", type: "() => void", defaultValue: "-", description: "\uC11C\uB78D \uB2EB\uAE30 \uC694\uCCAD \uC2DC \uD638\uCD9C\uB418\uB294 \uCF5C\uBC31 \uD568\uC218\uC785\uB2C8\uB2E4." },
      { name: "placement", type: "'left' | 'right' | 'top' | 'bottom'", defaultValue: "'right'", description: "\uC11C\uB78D\uC774 \uC2AC\uB77C\uC774\uB4DC\uB418\uC5B4 \uB098\uD0C0\uB098\uB294 \uD654\uBA74 \uC704\uCE58\uC785\uB2C8\uB2E4." },
      { name: "size", type: "'sm' | 'md' | 'lg' | 'full'", defaultValue: "'md'", description: "\uC11C\uB78D\uC758 \uB108\uBE44 \uB610\uB294 \uB192\uC774 \uD06C\uAE30 \uADDC\uACA9\uC785\uB2C8\uB2E4." },
      { name: "title", type: "ReactNode", defaultValue: "-", description: "\uC11C\uB78D \uC0C1\uB2E8 \uD5E4\uB354\uC5D0 \uD45C\uC2DC\uD560 \uD0C0\uC774\uD2C0 \uD14D\uC2A4\uD2B8 \uB610\uB294 \uB178\uB4DC\uC785\uB2C8\uB2E4." },
      { name: "description", type: "string", defaultValue: "-", description: "\uC11C\uB78D \uD5E4\uB354 \uD558\uB2E8\uC5D0 \uD45C\uC2DC\uD560 \uBCF4\uC870 \uC124\uBA85 \uBB38\uAD6C\uC785\uB2C8\uB2E4." },
      { name: "footer", type: "ReactNode", defaultValue: "-", description: "\uC11C\uB78D \uD558\uB2E8 \uACE0\uC815 \uC601\uC5ED\uC5D0 \uBC30\uCE58\uD560 \uC561\uC158 \uBC84\uD2BC \uBB36\uC74C\uC785\uB2C8\uB2E4." },
      { name: "showCloseButton", type: "boolean", defaultValue: "true", description: "\uC6B0\uCE21 \uC0C1\uB2E8 \uB2EB\uAE30 \uC544\uC774\uCF58 \uBC84\uD2BC\uC758 \uD45C\uC2DC \uC5EC\uBD80\uC785\uB2C8\uB2E4." },
      { name: "closeOnBackdrop", type: "boolean", defaultValue: "true", description: "\uBC30\uACBD \uBC31\uB4DC\uB86D \uD074\uB9AD \uC2DC \uC790\uB3D9\uC73C\uB85C onClose\uB97C \uD638\uCD9C\uD560\uC9C0 \uC5EC\uBD80\uC785\uB2C8\uB2E4." },
      { name: "inline", type: "boolean", defaultValue: "false", description: "\uBB38\uC11C\uB098 \uC2A4\uD29C\uB514\uC624 \uD504\uB9AC\uBDF0\uC6A9 \uC778\uB77C\uC778 \uCEE8\uD14C\uC774\uB108 \uC784\uBCA0\uB529 \uBAA8\uB4DC\uC785\uB2C8\uB2E4." }
    ],
    useCases: [
      "\uB370\uC774\uD130 \uD14C\uC774\uBE14 \uB610\uB294 \uCE74\uB4DC \uB9AC\uC2A4\uD2B8\uC758 \uD56D\uBAA9 \uC0C1\uC138 \uC815\uBCF4 \uC778\uC2A4\uD399\uD130 \uD328\uB110",
      "\uBAA8\uBC14\uC77C \uBC0F \uBC18\uC751\uD615 \uBDF0\uD3EC\uD2B8\uC758 \uAE00\uB85C\uBC8C \uD584\uBC84\uAC70 \uB0B4\uBE44\uAC8C\uC774\uC158 \uB4DC\uB85C\uC5B4",
      "\uC804\uC790\uC0C1\uAC70\uB798 \uB610\uB294 \uBAA9\uB85D \uAC80\uC0C9\uC758 \uD558\uB2E8 \uD544\uD130/\uC815\uB82C \uBC14\uD140 \uC2DC\uD2B8",
      "\uC2DC\uC2A4\uD15C \uD658\uACBD\uC124\uC815 \uBC0F \uC0AC\uC6A9\uC790 \uD504\uB85C\uD544 \uAD00\uB9AC \uC2AC\uB77C\uC774\uB4DC\uC624\uBC84"
    ],
    usagePatterns: [
      "\uC624\uD504\uCE94\uBC84\uC2A4 \uB0B4\uBD80 \uC561\uC158 \uBC84\uD2BC\uC740 @/components/ui/Button \uCEF4\uD3EC\uB10C\uD2B8\uB97C \uC0AC\uC6A9",
      "\uBB38\uC11C\uB098 \uCE74\uD0C8\uB85C\uADF8 \uD504\uB9AC\uBDF0 \uCE74\uB4DC\uC5D0\uC11C\uB294 inline={true}\uB97C \uC804\uB2EC\uD558\uC5EC \uCEE8\uD14C\uC774\uB108 \uB0B4 \uC548\uC804\uD55C \uC784\uBCA0\uB529",
      "\uC2A4\uD29C\uB514\uC624\uC5D0\uC11C \uD5E4\uB354 \uBC30\uACBD\uC0C9, \uBCF4\uB354, \uD328\uB529 \uD1A0\uD070\uC744 \uC2E4\uC2DC\uAC04\uC73C\uB85C \uCEE4\uC2A4\uD130\uB9C8\uC774\uC9D5"
    ],
    dosAndDonts: [
      {
        do: '\uBAA8\uBC14\uC77C \uB0B4\uBE44\uAC8C\uC774\uC158\uC774\uB098 \uC138\uBD80 \uC815\uBCF4 \uAC80\uD1A0 \uC2DC placement="left" \uB610\uB294 placement="right"\uB97C \uC9C0\uC815\uD558\uC2ED\uC2DC\uC624.',
        dont: "raw <button>\uC744 \uC11C\uB78D \uB0B4\uBD80\uB098 \uB2EB\uAE30 \uBC84\uD2BC\uC5D0 \uC9C1\uC811 \uC791\uC131\uD558\uC9C0 \uB9C8\uC2ED\uC2DC\uC624. \uBC18\uB4DC\uC2DC @/components/ui\uC758 Button\uC744 \uC0AC\uC6A9\uD558\uC2ED\uC2DC\uC624."
      },
      {
        do: '\uBAA8\uBC14\uC77C \uD658\uACBD\uC5D0\uC11C \uD544\uD130\uB098 \uC635\uC158 \uC2DC\uD2B8\uB97C \uC81C\uACF5\uD560 \uB54C\uB294 placement="bottom"\uC744 \uD65C\uC6A9\uD558\uC2ED\uC2DC\uC624.',
        dont: "\uC778\uB77C\uC778 \uD558\uB4DC\uCF54\uB529\uB41C HEX \uCEEC\uB7EC(#ffffff, #000000)\uB97C \uC4F0\uC9C0 \uB9D0\uACE0 W3C DTCG \uC2DC\uB9E8\uD2F1 \uD1A0\uD070(var(--bg-primary))\uC744 \uC0AC\uC6A9\uD558\uC2ED\uC2DC\uC624."
      }
    ],
    relatedPatternIds: ["navigation-drawer", "detail-inspector-panel"],
    htmlSnippet: `<aside class="atom-offcanvas atom-offcanvas--right atom-offcanvas--open" role="dialog" aria-modal="true">
  <div class="atom-offcanvas__header">
    <h3 class="atom-offcanvas__title">\uC11C\uB78D \uD0C0\uC774\uD2C0</h3>
    <button class="atom-button atom-button--ghost atom-button--sm">\u2715</button>
  </div>
  <div class="atom-offcanvas__body">
    <p>\uC624\uD504\uCE94\uBC84\uC2A4 \uBCF8\uBB38 \uCF58\uD150\uCE20</p>
  </div>
  <div class="atom-offcanvas__footer">
    <button class="atom-button atom-button--primary">\uD655\uC778</button>
  </div>
</aside>`,
    reactSnippet: `import { useState } from 'react';
import { Offcanvas, Button } from '@/components/ui';

export function ExampleDrawer() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>\uC11C\uB78D \uC5F4\uAE30</Button>
      <Offcanvas
        isOpen={open}
        onClose={() => setOpen(false)}
        placement="right"
        title="\uD56D\uBAA9 \uC0C1\uC138 \uC18D\uC131"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>\uB2EB\uAE30</Button>
            <Button variant="primary">\uC800\uC7A5</Button>
          </div>
        }
      >
        <div className="space-y-4">
          <p>\uC5EC\uAE30\uC5D0 \uC0C1\uC138 \uC815\uBCF4 \uB610\uB294 \uD3FC\uC774 \uB80C\uB354\uB9C1\uB429\uB2C8\uB2E4.</p>
        </div>
      </Offcanvas>
    </>
  );
}`
  },
  {
    id: "toast",
    name: "\uD1A0\uC2A4\uD2B8 \uC54C\uB9BC (Toast)",
    category: "feedback",
    source: "AtomSystem Universal",
    description: "\uC791\uC5C5 \uACB0\uACFC \uD53C\uB4DC\uBC31 \uBC0F \uC0C1\uD0DC \uBCC0\uD654\uB97C \uD654\uBA74 \uAD6C\uC11D\uC5D0 \uC77C\uC2DC\uC801\uC73C\uB85C \uC54C\uB9AC\uB294 \uD50C\uB85C\uD305 \uD1A0\uC2A4\uD2B8 \uCEF4\uD3EC\uB10C\uD2B8",
    callout: {
      type: "tip",
      title: "\uBE44\uCE68\uC2B5\uC801 \uC0C1\uD0DC \uC54C\uB9BC \uD53C\uB4DC\uBC31",
      text: "Toast \uCEF4\uD3EC\uB10C\uD2B8\uB294 \uBAA8\uB2EC\uACFC \uB2EC\uB9AC \uC0AC\uC6A9\uC790\uC758 \uD654\uBA74 \uC0C1\uD638\uC791\uC6A9 \uD750\uB984\uC744 \uAC00\uB85C\uB9C9\uC9C0 \uC54A\uACE0 \uC131\uACF5, \uACBD\uACE0, \uC624\uB958 \uBC0F \uC2E4\uD589 \uCDE8\uC18C(Undo) \uC561\uC158\uC744 \uC790\uC5F0\uC2A4\uB7FD\uAC8C \uC804\uB2EC\uD569\uB2C8\uB2E4."
    },
    propsSpec: [
      { name: "variant", type: "'info' | 'success' | 'warning' | 'danger' | 'action'", defaultValue: "'info'", description: "\uD1A0\uC2A4\uD2B8 \uC2DC\uB9E8\uD2F1 \uC54C\uB9BC \uC720\uD615" },
      { name: "title", type: "ReactNode", defaultValue: "-", description: "\uD1A0\uC2A4\uD2B8 \uC0C1\uB2E8 \uD5E4\uB354 \uD0C0\uC774\uD2C0" },
      { name: "description", type: "ReactNode", defaultValue: "-", description: "\uD1A0\uC2A4\uD2B8 \uBCF8\uBB38 \uC138\uBD80 \uC124\uBA85 \uBB38\uAD6C" },
      { name: "icon", type: "ReactNode", defaultValue: "\uC790\uB3D9 \uC124\uC815", description: "\uC54C\uB9BC \uC720\uD615\uC5D0 \uB530\uB978 \uC2DC\uB9E8\uD2F1 \uC544\uC774\uCF58" },
      { name: "action", type: "ToastAction | ReactNode", defaultValue: "-", description: "\uC2E4\uD589 \uCDE8\uC18C(Undo) \uB4F1 \uBD80\uAC00 \uC561\uC158 \uBC84\uD2BC" },
      { name: "onClose", type: "() => void", defaultValue: "-", description: "\uD1A0\uC2A4\uD2B8 \uB2EB\uAE30 \uCF5C\uBC31 \uD568\uC218" },
      { name: "duration", type: "number", defaultValue: "0", description: "\uC790\uB3D9 \uC18C\uBA78 \uC2DC\uAC04 (ms, 0\uC740 \uC218\uB3D9 \uB2EB\uAE30)" },
      { name: "inline", type: "boolean", defaultValue: "false", description: "\uBB38\uC11C\uB098 \uC2A4\uD29C\uB514\uC624 \uD504\uB9AC\uBDF0\uC6A9 \uC778\uB77C\uC778 \uCEE8\uD14C\uC774\uB108 \uC784\uBCA0\uB529 \uBAA8\uB4DC" }
    ],
    useCases: [
      "\uB370\uC774\uD130 \uC800\uC7A5, \uD30C\uC77C \uC5C5\uB85C\uB4DC \uC644\uB8CC \uC131\uACF5 \uD53C\uB4DC\uBC31",
      "\uB124\uD2B8\uC6CC\uD06C \uC7A5\uC560 \uB610\uB294 API \uC694\uCCAD \uC2E4\uD328 \uC2DC \uC7AC\uC2DC\uB3C4 \uC548\uB0B4",
      "\uD56D\uBAA9 \uC0AD\uC81C \uD6C4 \uB418\uB3CC\uB9B4 \uC218 \uC788\uB294 \uC2E4\uD589 \uCDE8\uC18C(Undo) \uC561\uC158 \uC81C\uACF5",
      "\uC2DC\uC2A4\uD15C \uC810\uAC80 \uC548\uB0B4 \uBC0F \uD074\uB9BD\uBCF4\uB4DC \uBCF5\uC0AC \uC644\uB8CC \uC54C\uB9BC"
    ],
    usagePatterns: [
      '\uC54C\uB9BC \uBAA9\uC801\uC5D0 \uB9DE\uAC8C variant="success", "warning", "danger"\uB97C \uC120\uC5B8',
      '\uC0AD\uC81C \uAC19\uC740 \uC704\uD5D8 \uC791\uC5C5 \uD6C4\uC5D0\uB294 action={{ label: "\uC2E4\uD589 \uCDE8\uC18C", onClick: handleUndo }} \uACB0\uD569',
      "\uC2A4\uD29C\uB514\uC624\uC5D0\uC11C \uBC30\uACBD\uC0C9, \uBCF4\uB354, \uD328\uB529 \uD1A0\uD070\uC744 \uC2E4\uC2DC\uAC04\uC73C\uB85C \uCEE4\uC2A4\uD130\uB9C8\uC774\uC9D5"
    ],
    dosAndDonts: [
      {
        do: '\uC131\uACF5 \uC644\uB8CC\uB294 variant="success", \uC624\uB958 \uC0C1\uD669\uC740 variant="danger"\uB97C \uC9C0\uC815\uD558\uC5EC \uC0C9\uC0C1\uACFC \uC544\uC774\uCF58\uC774 \uC77C\uAD00\uB418\uAC8C \uD45C\uD604\uB418\uB3C4\uB85D \uD558\uC2ED\uC2DC\uC624.',
        dont: "raw <button>\uC744 \uD1A0\uC2A4\uD2B8 \uC561\uC158\uC5D0 \uC0AC\uC6A9\uD558\uC9C0 \uB9C8\uC2ED\uC2DC\uC624. \uBC18\uB4DC\uC2DC @/components/ui\uC758 Button \uCEF4\uD3EC\uB10C\uD2B8\uB97C \uC0AC\uC6A9\uD558\uC2ED\uC2DC\uC624."
      },
      {
        do: "\uB418\uB3CC\uB9B4 \uC218 \uC788\uB294 \uC791\uC5C5 \uD6C4\uC5D0\uB294 \uC2E4\uD589 \uCDE8\uC18C \uC561\uC158\uC744 \uC81C\uACF5\uD558\uC2ED\uC2DC\uC624.",
        dont: "\uD1A0\uC2A4\uD2B8 \uB0B4\uBD80\uC5D0 \uAE34 \uC7A5\uBB38\uC758 \uBB38\uB2E8\uC744 \uB123\uC5B4 \uC0AC\uC6A9\uC790\uC758 \uAC00\uB3C5\uC131\uC744 \uD574\uCE58\uC9C0 \uB9C8\uC2ED\uC2DC\uC624."
      }
    ],
    relatedPatternIds: ["system-notification", "interactive-chat-block"],
    htmlSnippet: `<div class="atom-toast atom-toast--success" role="status" aria-live="polite">
  <div class="atom-toast__icon">\u2713</div>
  <div class="atom-toast__content">
    <div class="atom-toast__title">\uC800\uC7A5 \uC644\uB8CC</div>
    <div class="atom-toast__desc">\uBCC0\uACBD \uC0AC\uD56D\uC774 \uD074\uB77C\uC6B0\uB4DC\uC5D0 \uBC18\uC601\uB418\uC5C8\uC2B5\uB2C8\uB2E4.</div>
  </div>
  <button class="atom-button atom-button--ghost atom-button--sm">\u2715</button>
</div>`,
    reactSnippet: `import { Toast } from '@/components/ui';

export function ExampleToast() {
  return (
    <Toast
      variant="success"
      title="\uC800\uC7A5 \uC644\uB8CC"
      description="\uBCC0\uACBD \uC0AC\uD56D\uC774 \uC548\uC804\uD558\uAC8C \uD074\uB77C\uC6B0\uB4DC\uC5D0 \uB3D9\uAE30\uD654\uB418\uC5C8\uC2B5\uB2C8\uB2E4."
      onClose={() => {}}
    />
  );
}`
  },
  {
    id: "token-select",
    name: "\uD1A0\uD070 \uAC80\uC0C9 \uB4DC\uB86D\uB2E4\uC6B4 (TokenSelect)",
    category: "form",
    source: "AtomSystem Universal",
    description: "\uB514\uC790\uC778 \uD1A0\uD070(\uCEEC\uB7EC, \uC5EC\uBC31, \uACE1\uB960 \uB4F1)\uC744 \uD328\uBC00\uB9AC \uD544\uD130 \uCE69\uACFC \uD0A4\uC6CC\uB4DC \uAC80\uC0C9\uC73C\uB85C \uD0D0\uC0C9\uD558\uACE0 \uC2E4\uC2DC\uAC04 \uC2A4\uC640\uCE58\uC640 \uD568\uAED8 \uC120\uD0DD\uD558\uB294 \uC2DC\uB9E8\uD2F1 \uC140\uB809\uD2B8 \uCEF4\uD3EC\uB10C\uD2B8",
    callout: {
      type: "tip",
      title: "\uB514\uC790\uC778 \uD1A0\uD070 \uBC14\uC778\uB529 \uC804\uC6A9 \uC140\uB809\uD2B8",
      text: "\uC77C\uBC18 \uD14D\uC2A4\uD2B8 \uBAA9\uB85D\uC744 \uACE0\uB974\uB294 Select\uC640 \uB2EC\uB9AC TokenSelect\uB294 \uCEEC\uB7EC \uC2A4\uC640\uCE58, CSS \uBCC0\uC218\uBA85(--atom-*), \uC2E4\uC81C \uC801\uC6A9\uAC12\uC744 \uB3D9\uC2DC\uC5D0 \uD504\uB9AC\uBDF0\uD558\uC5EC \uC778\uC2A4\uD399\uD130\uC640 \uD14C\uB9C8 \uD3B8\uC9D1\uAE30\uC5D0\uC11C \uC815\uD655\uD55C \uD1A0\uD070 \uB9E4\uD551\uC744 \uC9C0\uC6D0\uD569\uB2C8\uB2E4."
    },
    propsSpec: [
      { name: "options", type: "TokenOption[]", defaultValue: "[]", description: "id, name, value, category, family\uB97C \uD3EC\uD568\uD558\uB294 \uD1A0\uD070 \uC635\uC158 \uBC30\uC5F4" },
      { name: "value", type: "string", defaultValue: "''", description: "\uD604\uC7AC \uC120\uD0DD\uB41C \uD1A0\uD070 id \uB610\uB294 CSS \uBCC0\uC218 \uAC12" },
      { name: "onChange", type: "(value: string, option?: TokenOption) => void", defaultValue: "-", description: "\uD1A0\uD070 \uC120\uD0DD \uBCC0\uACBD \uCF5C\uBC31" },
      { name: "variant", type: "'outlined' | 'filled' | 'subtle'", defaultValue: "'outlined'", description: "\uD2B8\uB9AC\uAC70 \uC678\uD615 \uC2A4\uD0C0\uC77C" },
      { name: "size", type: "'sm' | 'md' | 'lg'", defaultValue: "'md'", description: "\uCEE8\uD2B8\uB864 \uB192\uC774 \uBC0F \uD0C0\uC774\uD3EC \uADDC\uACA9" },
      { name: "showColorSwatch", type: "boolean", defaultValue: "true", description: "\uC0C9\uC0C1 \uD1A0\uD070\uC77C \uACBD\uC6B0 \uCEEC\uB7EC \uC2A4\uC640\uCE58 \uCE69 \uD45C\uC2DC \uC5EC\uBD80" }
    ],
    useCases: [
      "\uCEF4\uD3EC\uB10C\uD2B8 \uC2A4\uD29C\uB514\uC624 \uC778\uC2A4\uD399\uD130\uC5D0\uC11C \uBC30\uACBD\uC0C9\xB7\uD14D\uC2A4\uD2B8\xB7\uBCF4\uB354 \uC2DC\uB9E8\uD2F1 \uD1A0\uD070 \uBC14\uC778\uB529",
      "\uD14C\uB9C8 \uD3B8\uC9D1\uAE30\uC5D0\uC11C \uBE0C\uB79C\uB4DC Primary/Accent \uD314\uB808\uD2B8 \uD1A0\uD070 \uC120\uD0DD",
      "\uAC04\uACA9(Spacing) \uBC0F \uBAA8\uC11C\uB9AC \uACE1\uB960(Radius) \uB514\uC790\uC778 \uC2DC\uC2A4\uD15C \uD1A0\uD070 \uD53C\uCEE4"
    ],
    usagePatterns: [
      "\uC218\uC2ED \uAC1C \uC774\uC0C1\uC758 \uD314\uB808\uD2B8 \uBCC0\uC218\uB97C \uACE0\uB97C \uB54C\uB294 \uD328\uBC00\uB9AC \uD544\uD130 \uCE69\uACFC \uAC80\uC0C9 \uC785\uB825\uC744 \uD568\uAED8 \uD65C\uC131\uD654\uD558\uC138\uC694.",
      "\uC120\uD0DD\uB41C \uAC12\uC740 CSS \uBCC0\uC218 \uC2DD\uBCC4\uC790(--atom-palette-blue-500 \uB4F1)\uC640 \uC5F0\uACC4\uD558\uC5EC \uD14C\uB9C8 \uBCC0\uACBD \uC2DC \uC790\uB3D9\uC73C\uB85C \uCD94\uC801\uB418\uAC8C \uC720\uC9C0\uD558\uC138\uC694."
    ],
    dosAndDonts: [
      {
        do: "\uC0C9\uC0C1\xB7\uAC04\uACA9\xB7\uACE1\uB960 \uD1A0\uD070 \uC120\uD0DD UI\uC5D0\uB294 \uC77C\uBC18 Select \uB300\uC2E0 TokenSelect\uB97C \uC0AC\uC6A9\uD574 \uD1A0\uD070 ID\uC640 \uC2DC\uAC01 \uBBF8\uB9AC\uBCF4\uAE30\uB97C \uD568\uAED8 \uC81C\uACF5\uD558\uC138\uC694.",
        dont: "\uD558\uB4DC\uCF54\uB529\uB41C HEX \uBB38\uC790\uC5F4\uB9CC \uB098\uC5F4\uD558\uC9C0 \uB9D0\uACE0 \uBC18\uB4DC\uC2DC \uC2DC\uB9E8\uD2F1 \uBCC0\uC218 \uC2DD\uBCC4\uC790(id)\uB97C \uD568\uAED8 \uC804\uB2EC\uD558\uC138\uC694."
      }
    ],
    relatedPatternIds: ["settings-preference"],
    htmlSnippet: `<div class="atom-token-select">
  <button type="button" class="atom-token-select__trigger">
    <span class="atom-token-select__swatch" style="background: var(--accent-primary)"></span>
    <span>--atom-palette-blue-500</span>
  </button>
</div>`,
    reactSnippet: `import { TokenSelect } from '@/components/ui';
import { INITIAL_PALETTE_VARIABLES } from '@/lib/data/studioData';

export function ExampleTokenSelect() {
  const [tokenId, setTokenId] = useState('--atom-palette-blue-500');
  return (
    <TokenSelect
      label="\uBE0C\uB79C\uB4DC \uCEEC\uB7EC \uD1A0\uD070"
      options={INITIAL_PALETTE_VARIABLES.filter((p) => p.category === 'color')}
      value={tokenId}
      onChange={(val) => setTokenId(val)}
    />
  );
}`
  }
];

// lib/data/patterns.ts
var PATTERNS_COLLECTION = [
  {
    id: "saas-dashboard",
    platform: "web",
    wireframeType: "dashboard-grid",
    title: "SaaS \uB370\uC774\uD130 \uBD84\uC11D & KPI \uB300\uC2DC\uBCF4\uB4DC",
    categoryName: "Analytics & SaaS",
    badge: "\uB300\uC2DC\uBCF4\uB4DC/\uB370\uC774\uD130",
    iconName: "dashboard",
    summary: "\uAE30\uAC04 \uD544\uD130(7d/30d), 4\uB300 \uD575\uC2EC KPI \uC9C0\uD45C \uCE74\uB4DC, \uC804\uC8FC \uB300\uBE44 \uC99D\uAC10 \uD2B8\uB80C\uB4DC(+14.8%), \uC77C\uBCC4 \uCD94\uC774 \uBC14 \uCC28\uD2B8 \uBC0F \uC815\uB82C \uAC00\uB2A5\uD55C \uB370\uC774\uD130 \uD14C\uC774\uBE14.",
    recommendedComponentIds: ["card", "badge", "button", "tabs", "table"],
    checklist: [
      "KPI \uC694\uC57D \uCE74\uB4DC\uB9C8\uB2E4 \uC804\uC8FC/\uC804\uC6D4 \uB300\uBE44 \uC99D\uAC10\uB960(+, -) \uBC0F \uC2DC\uAC01\uC801 \uC0C9\uC0C1(\uCD08\uB85D/\uBE68\uAC15) \uC778\uB514\uCF00\uC774\uD130 \uC81C\uACF5",
      "\uB0A0\uC9DC \uBC94\uC704 \uD544\uD130(\uC624\uB298, \uC9C0\uB09C 7\uC77C, \uC9C0\uB09C 30\uC77C, \uC9C1\uC811 \uC124\uC815) \uC6D0\uD074\uB9AD \uC804\uD658 \uD0ED \uBC30\uCE58",
      "\uCC28\uD2B8 \uB85C\uB529 \uC2DC \uB808\uC774\uC544\uC6C3 \uBB34\uB108\uC9D0(CLS)\uC744 \uBC29\uC9C0\uD558\uB294 \uCC28\uD2B8 \uC804\uC6A9 \uC2A4\uCF08\uB808\uD1A4 UI \uC9C0\uC6D0",
      "\uB370\uC774\uD130 \uD14C\uC774\uBE14\uC758 \uCEEC\uB7FC \uC815\uB82C(\uC624\uB984\uCC28\uC21C/\uB0B4\uB9BC\uCC28\uC21C) \uBC0F \uC0C1\uD0DC \uBC30\uC9C0(\uD65C\uC131/\uB300\uAE30/\uB9CC\uB8CC) \uBA85\uD655\uD654"
    ],
    antiPatterns: [
      "\uC22B\uC790 \uC9C0\uD45C\uAC00 \uB108\uBB34 \uB9CE\uC544 \uD55C\uB208\uC5D0 \uD575\uC2EC \uC131\uACFC\uB97C \uD30C\uC545\uD560 \uC218 \uC5C6\uB294 \uC815\uBCF4 \uACFC\uBD80\uD558(Visual Noise)",
      "\uB370\uC774\uD130\uAC00 0\uAC74\uC77C \uB54C \uCC28\uD2B8\uAC00 \uC5D0\uB7EC \uB098\uAC70\uB098 \uAE68\uC9C4 \uCC44\uB85C \uBC29\uCE58\uB418\uB294 \uBE48 \uC0C1\uD0DC(Empty State) \uACB0\uC5EC",
      "\uBAA8\uBC14\uC77C \uD658\uACBD\uC5D0\uC11C \uD14C\uC774\uBE14 \uAC00\uB85C \uC2A4\uD06C\uB864 \uC548\uB0B4\uAC00 \uC5C6\uC5B4 \uC624\uB978\uCABD \uCEEC\uB7FC\uC774 \uC798\uB824 \uBCF4\uC774\uB294 \uD604\uC0C1"
    ],
    variants: [
      {
        id: "kpi-analytics-view",
        name: "\uBE44\uC988\uB2C8\uC2A4 \uC131\uACFC KPI \uCE74\uB4DC & \uC2DC\uACC4\uC5F4 \uCC28\uD2B8",
        description: "\uC758\uC0AC\uACB0\uC815\uAD8C\uC790\uAC00 \uC11C\uBE44\uC2A4 \uD575\uC2EC \uC131\uACFC \uC9C0\uD45C(ARR, MAU, Churn)\uB97C \uD55C\uB208\uC5D0 \uD30C\uC545\uD558\uACE0 \uB4DC\uB9B4\uB2E4\uC6B4\uD560 \uC218 \uC788\uB294 \uB300\uC2DC\uBCF4\uB4DC \uD328\uD134.",
        checklist: [
          "4\uB300 \uD575\uC2EC \uC9C0\uD45C \uCE74\uB4DC \uCD5C\uC0C1\uB2E8 \uBC30\uCE58",
          "\uC2DC\uACC4\uC5F4 \uCC28\uD2B8 \uD638\uBC84 \uD234\uD301(Tooltip) \uC9C0\uC6D0",
          "\uBAA8\uBC14\uC77C\uC5D0\uC11C\uB294 2\uC5F4 \uADF8\uB9AC\uB4DC\uB85C \uC790\uB3D9 \uB9AC\uD50C\uB85C\uC6B0"
        ],
        antiPatterns: ["\uBC94\uB840(Legend) \uC124\uBA85\uC774 \uB204\uB77D\uB418\uC5B4 \uC0C9\uC0C1\uC774 \uBB34\uC5C7\uC744 \uC758\uBBF8\uD558\uB294\uC9C0 \uBAA8\uB984"],
        markdown: `# [UX Pattern] B2B SaaS \uC131\uACFC \uBD84\uC11D \uB300\uC2DC\uBCF4\uB4DC \uD328\uD134

## 1. \uAC1C\uC694
\uD575\uC2EC \uBE44\uC988\uB2C8\uC2A4 \uC9C0\uD45C(KPI)\uC640 \uC2DC\uACC4\uC5F4 \uD2B8\uB80C\uB4DC\uB97C \uC2DC\uAC01\uD654\uD558\uC5EC \uC0AC\uC6A9\uC790\uAC00 \uBE60\uB978 \uC758\uC0AC\uACB0\uC815\uC744 \uB0B4\uB9B4 \uC218 \uC788\uB3C4\uB85D \uB3D5\uC2B5\uB2C8\uB2E4.

## 2. \uD544\uC218 \uAD6C\uD604 \uADDC\uCE59
- **KPI Metrics Card**: \uC218\uCE58 + \uB2E8\uC704 + \uC804\uAE30 \uB300\uBE44 \uC99D\uAC10(Badge).
- **Date Range Picker / Tabs**: 7\uC77C, 30\uC77C, 90\uC77C \uD1A0\uAE00.
- **Data Table**: \uC815\uB82C \uAC00\uB2A5\uD55C \uD5E4\uB354, \uD398\uC774\uC9C0\uB124\uC774\uC158 \uB610\uB294 \uBB34\uD55C \uC2A4\uD06C\uB864.
`
      }
    ]
  },
  {
    id: "chat-support",
    platform: "mobile",
    wireframeType: "chat-stream",
    title: "1:1 \uACE0\uAC1D\uC9C0\uC6D0 & AI \uCC57\uBD07 \uC0C1\uB2F4 \uD328\uD134",
    categoryName: "Communication",
    badge: "\uCC44\uD305/CS",
    iconName: "chat",
    summary: "\uB9D0\uD48D\uC120 \uBA54\uC2DC\uC9C0 \uC2A4\uD2B8\uB9BC, \uCD94\uCC9C \uBE60\uB978 \uC9C8\uBB38 \uCE69(Quick Reply), \uD30C\uC77C \uCCA8\uBD80, \uD0C0\uC774\uD551 \uC911 \uC778\uB514\uCF00\uC774\uD130, \uC0C1\uB2F4\uC6D0 \uC5F0\uACB0 \uC0C1\uD0DC \uC548\uB0B4.",
    recommendedComponentIds: ["input", "button", "badge", "card", "alert"],
    checklist: [
      "\uC0C8 \uBA54\uC2DC\uC9C0 \uC218\uC2E0 \uC2DC \uC790\uB3D9\uC73C\uB85C \uC2A4\uD06C\uB864\uC744 \uCD5C\uD558\uB2E8\uC73C\uB85C \uBD80\uB4DC\uB7FD\uAC8C \uB0B4\uB9AC\uB294 \uC790\uB3D9 \uC2A4\uD06C\uB864(Auto-scroll)",
      "\uC0AC\uC6A9\uC790\uAC00 \uC790\uC8FC \uBB3B\uB294 \uC9C8\uBB38(FAQ)\uC744 \uC6D0\uD074\uB9AD\uC73C\uB85C \uBCF4\uB0BC \uC218 \uC788\uB294 \uAC00\uB85C \uC2A4\uD06C\uB864 \uCD94\uCC9C \uCE69 \uC81C\uACF5",
      "\uC0C1\uB300\uBC29(\uB610\uB294 AI)\uC774 \uC751\uB2F5 \uC791\uC131 \uC911\uC77C \uB54C 3\uAC1C \uC810\uC774 \uAE5C\uBE61\uC774\uB294 \uD0C0\uC774\uD551 \uC560\uB2C8\uBA54\uC774\uC158(Typing Indicator) \uB178\uCD9C",
      "\uC774\uBBF8\uC9C0/\uCEA1\uCC98 \uD30C\uC77C \uCCA8\uBD80 \uC2DC \uC804\uC1A1 \uC804 \uBBF8\uB9AC\uBCF4\uAE30 \uBC0F \uC6A9\uB7C9 \uCD08\uACFC \uC778\uB77C\uC778 \uC5D0\uB7EC"
    ],
    antiPatterns: [
      "\uBA54\uC2DC\uC9C0\uB97C \uBCF4\uB0B8 \uD6C4 \uC804\uC1A1 \uC131\uACF5 \uC5EC\uBD80\uB97C \uC54C \uC218 \uC5C6\uC5B4 \uC0AC\uC6A9\uC790\uAC00 \uAC19\uC740 \uC9C8\uBB38\uC744 \uC5F0\uD0C0\uD558\uB294 \uBB38\uC81C",
      "\uBD07\uC774 \uB2F5\uBCC0\uD558\uC9C0 \uBABB\uD588\uC744 \uB54C \uC778\uAC04 \uC0C1\uB2F4\uC6D0 \uC778\uACC4 \uACBD\uB85C(Escalation)\uB97C \uC81C\uACF5\uD558\uC9C0 \uC54A\uC74C",
      "\uBAA8\uBC14\uC77C \uD0A4\uBCF4\uB4DC\uAC00 \uC62C\uB77C\uC62C \uB54C \uC785\uB825\uCC3D\uC774 \uD0A4\uBCF4\uB4DC \uB4A4\uB85C \uC228\uC5B4\uBC84\uB9AC\uB294 \uBDF0\uD3EC\uD2B8 \uBC84\uADF8"
    ],
    variants: [
      {
        id: "live-chatbot-stream",
        name: "\uC2E4\uC2DC\uAC04 \uC2A4\uD2B8\uB9AC\uBC0D \uB300\uD654\uD615 \uC778\uD130\uD398\uC774\uC2A4",
        description: "AI \uBAA8\uB378\uC758 \uD1A0\uD070 \uB2E8\uC704 \uC2A4\uD2B8\uB9AC\uBC0D \uC751\uB2F5\uACFC \uD035 \uB9AC\uD50C\uB77C\uC774 \uCE69\uC744 \uACB0\uD569\uD55C \uBAA8\uB358 \uB300\uD654\uCC3D.",
        checklist: ["\uC2A4\uD2B8\uB9AC\uBC0D \uB3C4\uC911 \uB9C8\uD06C\uB2E4\uC6B4 \uC2E4\uC2DC\uAC04 \uD30C\uC2F1", "\uB2F5\uBCC0 \uBCF5\uC0AC \uBC0F \uC7AC\uC0DD\uC131 \uC561\uC158 \uBC84\uD2BC \uC81C\uACF5"],
        antiPatterns: ["\uC2A4\uD2B8\uB9AC\uBC0D \uC911 \uC0AC\uC6A9\uC790\uC758 \uCD94\uAC00 \uC785\uB825\uC744 \uC644\uC804\uD788 \uCC28\uB2E8\uD574\uBC84\uB9AC\uB294 \uD589\uC704"],
        markdown: `# [UX Pattern] 1:1 \uACE0\uAC1D\uC9C0\uC6D0 & AI \uCC57\uBD07 \uD328\uD134

## 1. \uAC1C\uC694
\uC0AC\uC6A9\uC790\uC758 \uBB38\uC758 \uC0AC\uD56D\uC744 \uC2E4\uC2DC\uAC04 \uB300\uD654 \uD615\uD0DC\uB85C \uC218\uB834\uD558\uACE0 AI \uC5B4\uC2DC\uC2A4\uD134\uD2B8\uAC00 \uC989\uC2DC \uD574\uACB0\uD569\uB2C8\uB2E4.

## 2. \uD544\uC218 UX \uBA85\uC138
- **Message Bubble Layout**: \uC1A1\uC2E0\uC790 \uC6B0\uCE21 \uC815\uB82C(Primary \uCEEC\uB7EC), \uC218\uC2E0\uC790 \uC88C\uCE21 \uC815\uB82C(Muted Surface).
- **Quick Actions**: \uAC00\uB85C \uC2A4\uD06C\uB864 \uCD94\uCC9C \uC9C8\uBB38 \uCE69.
`
      }
    ]
  },
  {
    id: "kyc-verification",
    platform: "mobile",
    wireframeType: "kyc-camera",
    title: "\uBCF8\uC778\uD655\uC778 & KYC \uC778\uC99D\uC2E0\uCCAD \uD328\uD134",
    categoryName: "Identity & Security",
    badge: "\uC778\uC99D/\uBCF4\uC548",
    iconName: "kyc",
    summary: "\uD734\uB300\uD3F0 SMS/PASS \uC778\uC99D, \uC2E0\uBD84\uC99D/\uC11C\uB958 \uCD2C\uC601 \uC5C5\uB85C\uB4DC, \uD544\uC218/\uC120\uD0DD \uC57D\uAD00 \uC77C\uAD04 \uB3D9\uC758, \uC2E4\uC2DC\uAC04 \uC2EC\uC0AC \uC0C1\uD0DC \uC548\uB0B4.",
    recommendedComponentIds: ["input", "button", "selection", "card", "badge", "alert"],
    checklist: [
      "\uD734\uB300\uD3F0 6\uC790\uB9AC \uC778\uC99D\uBC88\uD638 \uC785\uB825 \uC2DC 3\uBD84 \uCE74\uC6B4\uD2B8\uB2E4\uC6B4 \uD0C0\uC774\uBA38 \uBC0F \uC7AC\uC804\uC1A1(Resend) CTA \uC0C1\uC2DC \uC81C\uACF5",
      "[\uC804\uCCB4 \uB3D9\uC758] \uD1A0\uAE00 \uC2DC \uD558\uC704 \uD544\uC218(14\uC138 \uC774\uC0C1, \uAC1C\uC778\uC815\uBCF4 \uB4F1) \uBC0F \uC120\uD0DD \uC57D\uAD00 \uC77C\uAD04 \uB3D9\uAE30\uD654",
      "\uC2E0\uBD84\uC99D \uD30C\uC77C \uC5C5\uB85C\uB4DC \uC2DC \uC989\uC2DC \uD30C\uC77C\uBA85 \uBC0F \uBBF8\uB9AC\uBCF4\uAE30 \uC12C\uB124\uC77C \uB178\uCD9C, 10MB \uCD08\uACFC \uD30C\uC77C \uC778\uB77C\uC778 \uACBD\uACE0",
      "\uC81C\uCD9C \uC644\uB8CC \uD6C4 [\uC2EC\uC0AC \uB300\uAE30\uC911 / \uBCF4\uC644 \uD544\uC694 / \uC2B9\uC778 \uC644\uB8CC] \uB2E8\uACC4\uBCC4 \uD504\uB85C\uADF8\uB808\uC2A4 \uC2A4\uD15D \uBC14 \uC81C\uACF5"
    ],
    antiPatterns: [
      "\uC778\uC99D\uBC88\uD638 \uC2DC\uAC04 \uCD08\uACFC \uC2DC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uC544\uBB34\uB7F0 \uC5D0\uB7EC \uBA54\uC2DC\uC9C0 \uC5C6\uC774 \uBB34\uC751\uB2F5 \uBC29\uCE58",
      "\uD544\uC218 \uC57D\uAD00\uACFC \uB9C8\uCF00\uD305 \uC120\uD0DD \uC57D\uAD00\uC744 \uBB36\uC5B4\uB450\uC5B4 \uAC15\uC81C \uB3D9\uC758\uD558\uAC8C \uC720\uB3C4",
      "\uD30C\uC77C \uC5C5\uB85C\uB4DC \uC6A9\uB7C9 \uC81C\uD55C\uC744 \uC5C5\uB85C\uB4DC \uC2E4\uD328 \uD6C4\uC5D0\uC57C alert \uD31D\uC5C5\uC73C\uB85C \uB744\uC6B0\uB294 \uD589\uC704"
    ],
    variants: [
      {
        id: "otp-id-verification",
        name: "SMS OTP & \uC2E0\uBD84\uC99D \uC5C5\uB85C\uB4DC \uD50C\uB85C\uC6B0",
        description: "\uAE08\uC735 \uBC0F \uBCF8\uC778\uD655\uC778\uC774 \uD544\uC694\uD55C \uC11C\uBE44\uC2A4\uC5D0\uC11C \uC774\uD0C8 \uC5C6\uC774 \uC2E0\uC18D\uD788 \uC778\uC99D\uC744 \uC644\uACB0\uD558\uB294 \uD328\uD134.",
        checklist: ['\uC790\uB3D9 \uC644\uC131 \uC9C0\uC6D0(autocomplete="one-time-code")', "\uC11C\uB958 \uC5C5\uB85C\uB4DC \uB4DC\uB798\uADF8\uC564\uB4DC\uB86D \uC9C0\uC6D0"],
        antiPatterns: ["\uBC31\uC2A4\uD398\uC774\uC2A4 \uC785\uB825 \uC2DC \uC774\uC804 \uC778\uD48B\uC73C\uB85C \uCEE4\uC11C\uAC00 \uC774\uB3D9\uD558\uC9C0 \uC54A\uC74C"],
        markdown: `# [UX Pattern] \uBCF8\uC778\uD655\uC778 & KYC \uC778\uC99D \uD50C\uB85C\uC6B0

## 1. \uAC1C\uC694
\uAE08\uC735, \uACB0\uC81C, \uC131\uC778\uC778\uC99D \uC11C\uBE44\uC2A4\uC5D0\uC11C \uC0AC\uC6A9\uC790\uC758 \uC2E0\uC6D0\uC744 \uC548\uC804\uD558\uAC8C \uAC80\uC99D\uD569\uB2C8\uB2E4.

## 2. \uD544\uC218 \uADDC\uC57D
- **Timer**: 180\uCD08 \uCE74\uC6B4\uD2B8\uB2E4\uC6B4. \uB9CC\uB8CC \uC2DC \uC785\uB825 \uBE44\uD65C\uC131\uD654 \uBC0F \uC7AC\uC804\uC1A1 \uD65C\uC131\uD654.
- **Terms Agreement**: \uC804\uCCB4 \uB3D9\uC758 \uD1A0\uAE00 \uC2DC \uC790\uC2DD \uD56D\uBAA9 \uC77C\uAD04 \uBCC0\uACBD.
`
      }
    ]
  },
  {
    id: "blog-editor",
    platform: "web",
    wireframeType: "editor-toolbar",
    title: "\uBE14\uB85C\uADF8 \uAE00 \uC791\uC131 & \uBC1C\uD589 \uC5D0\uB514\uD130 \uD328\uD134",
    categoryName: "Content & Publishing",
    badge: "\uCF58\uD150\uCE20/\uC5D0\uB514\uD130",
    iconName: "blog",
    summary: "\uC81C\uBAA9/\uBCF8\uBB38 \uB9AC\uCE58 \uC5D0\uB514\uD130, \uD0DC\uADF8 \uCE69 \uC785\uB825\uAE30, \uCEE4\uBC84 \uC774\uBBF8\uC9C0 \uB4F1\uB85D, 30\uCD08 \uBB34\uC911\uB2E8 \uC790\uB3D9 \uC784\uC2DC\uC800\uC7A5, \uACF5\uAC1C \uC124\uC815 \uBAA8\uB2EC.",
    recommendedComponentIds: ["input", "button", "badge", "dialog", "selection", "tabs"],
    checklist: [
      '30\uCD08 \uC8FC\uAE30 \uBB34\uC911\uB2E8 \uC790\uB3D9 \uC784\uC2DC\uC800\uC7A5(Autosave) \uBC0F "\uB9C8\uC9C0\uB9C9 \uC800\uC7A5: \uBC29\uAE08 \uC804" \uC0C1\uD0DC \uC2E4\uC2DC\uAC04 \uD45C\uAE30',
      "\uC81C\uBAA9 \uC785\uB825\uB780\uC5D0\uC11C \uC5D4\uD130 \uD0A4 \uC785\uB825 \uC2DC \uBCF8\uBB38 \uCCAB \uB2E8\uB77D\uC73C\uB85C \uD3EC\uCEE4\uC2A4 \uC790\uB3D9 \uC804\uD658",
      "\uD0DC\uADF8 \uC785\uB825 \uC2DC \uC27C\uD45C/\uC5D4\uD130 \uC785\uB825 \uC989\uC2DC \uCEA1\uC290 \uCE69(Chip)\uC73C\uB85C \uBCC0\uD658 \uBC0F \uAC1C\uBCC4 \uC0AD\uC81C(X) \uC9C0\uC6D0",
      "[\uBC1C\uD589\uD558\uAE30] \uD074\uB9AD \uC2DC \uACF5\uAC1C \uBC94\uC704(\uC804\uCCB4/\uBE44\uACF5\uAC1C/\uBCF4\uD638) \uBC0F URL \uC2AC\uB7EC\uADF8, \uBC1C\uD589 \uC608\uC57D \uC77C\uC2DC \uC124\uC815 \uBAA8\uB2EC \uD31D\uC5C5"
    ],
    antiPatterns: [
      "\uC0AC\uC6A9\uC790\uAC00 \uC2E4\uC218\uB85C \uB4A4\uB85C\uAC00\uAE30\uB098 \uD0ED\uC744 \uB2EB\uC744 \uB54C \uC791\uC131 \uC911\uC778 \uBCF8\uBB38 \uC190\uC2E4 \uACBD\uACE0\uCC3D \uBBF8\uC81C\uACF5",
      "\uC5D0\uB514\uD130 \uBCF8\uBB38 \uD3F0\uD2B8 \uD06C\uAE30\uAC00 \uC2E4\uC81C \uBC1C\uD589\uB41C \uD654\uBA74\uACFC \uB2EC\uB77C \uC0AC\uC6A9\uC790\uAC00 \uB808\uC774\uC544\uC6C3\uC744 \uC624\uC778\uD568",
      "\uB300\uD45C \uC774\uBBF8\uC9C0\uB97C \uB4F1\uB85D\uD558\uC9C0 \uC54A\uC558\uC744 \uB54C \uAE30\uBCF8 Fallback \uC774\uBBF8\uC9C0 \uADDC\uCE59 \uBD80\uC7AC"
    ],
    variants: [
      {
        id: "markdown-rich-editor",
        name: "\uB9AC\uCE58 \uB9C8\uD06C\uB2E4\uC6B4 \uC5D0\uB514\uD130 & \uBA54\uD0C0\uB370\uC774\uD130 \uBC1C\uD589",
        description: "\uAE00 \uC791\uC131\uC790\uC758 \uBAB0\uC785\uAC10\uC744 \uC720\uC9C0\uD558\uBA74\uC11C \uD0DC\uADF8, \uC2AC\uB7EC\uADF8, \uBC1C\uD589 \uC77C\uC815\uC744 \uC190\uC27D\uAC8C \uC124\uC815\uD558\uB294 \uD328\uD134.",
        checklist: ["\uB2E8\uCD95\uD0A4(Ctrl+B, Ctrl+I) \uC9C0\uC6D0", "\uC774\uBBF8\uC9C0 \uBD99\uC5EC\uB123\uAE30(Paste) \uC790\uB3D9 \uC5C5\uB85C\uB4DC"],
        antiPatterns: ["\uC5D0\uB514\uD130 \uC2A4\uD06C\uB864\uACFC \uBBF8\uB9AC\uBCF4\uAE30 \uC2A4\uD06C\uB864\uC774 \uBE44\uB3D9\uAE30\uB418\uC5B4 \uC5C9\uB6B1\uD55C \uC704\uCE58\uB97C \uBCF4\uC5EC\uC90C"],
        markdown: `# [UX Pattern] \uBE14\uB85C\uADF8 \uAE00 \uC791\uC131 \uBC0F \uBC1C\uD589 \uD328\uD134

## 1. \uAC1C\uC694
\uCF58\uD150\uCE20 \uC81C\uC791\uC790\uAC00 \uBC29\uD574\uBC1B\uC9C0 \uC54A\uACE0 \uAE00\uC744 \uC9D1\uD544\uD558\uACE0 \uC548\uC804\uD558\uAC8C \uBC1C\uD589\uD569\uB2C8\uB2E4.
`
      }
    ]
  },
  {
    id: "map-location",
    platform: "mobile",
    wireframeType: "map-sheet",
    title: "\uC9C0\uB3C4 & \uC704\uCE58 \uAE30\uBC18 POI \uD0D0\uC0C9 \uD328\uD134",
    categoryName: "Location & Mobility",
    badge: "\uC9C0\uB3C4/\uB85C\uCF00\uC774\uC158",
    iconName: "map",
    summary: "\uC778\uD130\uB799\uD2F0\uBE0C \uC9C0\uB3C4 \uBDF0\uD3EC\uD2B8, \uD604 \uC9C0\uB3C4 \uC704\uCE58\uC5D0\uC11C \uC7AC\uAC80\uC0C9, \uD540(Marker) \uC778\uD130\uB799\uC158, \uBC14\uD140\uC2DC\uD2B8 \uC7A5\uC18C \uC0C1\uC138 \uC815\uBCF4.",
    recommendedComponentIds: ["card", "button", "badge", "input", "sheet"],
    checklist: [
      '\uC9C0\uB3C4 \uD328\uB2DD/\uC90C \uC774\uB3D9 \uC2DC \uC0C1\uB2E8\uC5D0 "\uD604 \uC704\uCE58\uC5D0\uC11C \uC7AC\uAC80\uC0C9" \uD50C\uB85C\uD305 \uCE69 \uC790\uB3D9 \uB178\uCD9C',
      "\uC9C0\uB3C4 \uC704 \uD540 \uB9C8\uCEE4 \uD130\uCE58 \uC2DC \uD558\uB2E8 \uBC14\uD140\uC2DC\uD2B8\uAC00 \uB9E4\uB044\uB7FD\uAC8C \uC2AC\uB77C\uC774\uB4DC \uC5C5\uB418\uBA70 \uB9E4\uC7A5 \uD575\uC2EC \uC815\uBCF4 \uB178\uCD9C",
      "\uD604\uC7AC \uC2DC\uAC01 \uAE30\uC900 [\uC601\uC5C5 \uC911 / \uC601\uC5C5 \uC885\uB8CC] \uC5EC\uBD80\uB97C \uCEEC\uB7EC \uBC30\uC9C0(\uCD08\uB85D/\uD68C\uC0C9)\uB85C \uBA85\uD655\uD788 \uD45C\uC2DC",
      '\uBAA8\uBC14\uC77C \uD55C \uC190 \uC870\uC791\uC744 \uC704\uD55C "\uAE38\uCC3E\uAE30" \uBC0F "\uC804\uD654\uAC78\uAE30" \uC8FC\uC694 CTA \uBC84\uD2BC \uC0C1\uC2DC \uD558\uB2E8 \uACE0\uC815'
    ],
    antiPatterns: [
      "\uC9C0\uB3C4\uB97C \uC2A4\uD06C\uB864\uD560 \uB54C \uC6F9 \uD398\uC774\uC9C0 \uC804\uCCB4\uAC00 \uD568\uAED8 \uC704\uC544\uB798\uB85C \uBC00\uB824 \uC9C0\uB3C4\uAC00 \uC870\uC791\uB418\uC9C0 \uC54A\uB294 \uD604\uC0C1",
      "\uB9C8\uCEE4\uAC00 \uACB9\uCE60 \uB54C \uD074\uB7EC\uC2A4\uD130\uB9C1(\uBB36\uC74C) \uCC98\uB9AC\uAC00 \uC548 \uB418\uC5B4 \uD654\uBA74\uC774 \uD540\uC73C\uB85C \uB4A4\uB36E\uC784",
      "\uBC14\uD140\uC2DC\uD2B8\uAC00 \uC804\uCCB4 \uD654\uBA74\uC744 \uAC00\uB824 \uC9C0\uB3C4 \uCEE8\uD14D\uC2A4\uD2B8\uB97C \uC783\uC5B4\uBC84\uB9AC\uB294 \uD604\uC0C1"
    ],
    variants: [
      {
        id: "poi-bottom-sheet",
        name: "\uD540 \uB9C8\uCEE4 \uD074\uB9AD & \uC2AC\uB77C\uC774\uB529 \uBC14\uD140\uC2DC\uD2B8",
        description: "\uC9C0\uB3C4\uC758 \uB113\uC740 \uC2DC\uC57C\uB97C \uD655\uBCF4\uD558\uBA74\uC11C \uC7A5\uC18C\uC758 \uC6B4\uC601\uC2DC\uAC04\uACFC \uAE38\uCC3E\uAE30\uB97C \uC81C\uACF5\uD558\uB294 \uD328\uD134.",
        checklist: ["\uBC14\uD140\uC2DC\uD2B8 2\uB2E8\uACC4 \uB192\uC774 \uC81C\uC5B4(\uC2A4\uB0C5 \uD3EC\uC778\uD2B8)", "\uAC70\uB9AC \uC21C \uC815\uB82C \uD544\uD130"],
        antiPatterns: ["\uC9C0\uB3C4 \uB85C\uB529 \uC911 \uC544\uBB34\uB7F0 \uC548\uB0B4 \uC5C6\uC774 \uD68C\uC0C9 \uD0C0\uC77C\uB9CC \uB178\uCD9C"],
        markdown: `# [UX Pattern] \uC9C0\uB3C4 \uBC0F \uC704\uCE58 \uAE30\uBC18 POI \uD0D0\uC0C9 \uD328\uD134`
      }
    ]
  },
  {
    id: "flight-booking",
    platform: "web",
    wireframeType: "flight-swap",
    title: "\uD56D\uACF5\uAD8C / \uC5EC\uD589 \uC77C\uC815 \uC608\uC57D \uD328\uD134",
    categoryName: "Travel & Booking",
    badge: "\uC608\uC57D/\uC77C\uC815",
    iconName: "flight",
    summary: "\uCD9C\uBC1C\uC9C0-\uB3C4\uCC29\uC9C0 \uC6D0\uD074\uB9AD \uC2A4\uC651(Swap), \uC655\uBCF5/\uD3B8\uB3C4 \uD0ED, \uCE98\uB9B0\uB354 \uB0A0\uC9DC \uBC94\uC704 \uBC0F \uC2B9\uAC1D \uC218(\uC131\uC778/\uC18C\uC544) \uCE74\uC6B4\uD130.",
    recommendedComponentIds: ["tabs", "input", "button", "badge", "card", "dialog"],
    checklist: [
      "\uCD9C\uBC1C\uC9C0\uC640 \uB3C4\uCC29\uC9C0\uB97C \uD55C \uBC88\uC5D0 \uB9DE\uBC14\uAFB8\uB294 \uC778\uD130\uB799\uD2F0\uBE0C 360\uB3C4 \uC2A4\uC651 \uBC84\uD2BC \uC81C\uACF5",
      "\uC655\uBCF5 \uC120\uD0DD \uC2DC [\uAC00\uB294 \uB0A0 - \uC624\uB294 \uB0A0] \uB0A0\uC9DC \uBC94\uC704\uB97C \uD55C \uD654\uBA74\uC5D0\uC11C \uC120\uD0DD\uD558\uB294 \uB4C0\uC5BC \uCE98\uB9B0\uB354",
      "\uC131\uC778/\uC18C\uC544/\uC720\uC544 \uC2B9\uAC1D \uC218 \uC99D\uAC10 (+/-) \uCE74\uC6B4\uD130 \uBC0F \uC720\uC544 \uB098\uC774 \uAE30\uC900 \uD234\uD301 \uC81C\uACF5",
      "\uAC80\uC0C9 \uC911\uC77C \uB54C \uB85C\uB529 \uC2A4\uCF08\uB808\uD1A4 \uBC0F \uC9C1\uD56D/\uACBD\uC720, \uAC00\uACA9\uB300\uBCC4 \uD544\uD130 \uCE69 \uC0C1\uB2E8 \uBC30\uCE58"
    ],
    antiPatterns: [
      "\uC624\uB294 \uB0A0\uC744 \uAC00\uB294 \uB0A0\uBCF4\uB2E4 \uC55E\uC120 \uACFC\uAC70 \uB0A0\uC9DC\uB85C \uC120\uD0DD\uD560 \uC218 \uC788\uAC8C \uBC29\uCE58\uD558\uB294 \uC624\uB958",
      "\uCD9C\uBC1C\uC9C0 \uC120\uD0DD \uC2DC \uACF5\uD56D \uCF54\uB4DC(ICN, GMP)\uC640 \uD55C\uAE00 \uB3C4\uC2DC\uBA85 \uAC80\uC0C9\uC774 \uBD84\uB9AC\uB418\uC5B4 \uAC80\uC0C9 \uC2E4\uD328 \uC720\uBC1C",
      "\uC720\uB958\uD560\uC99D\uB8CC/\uC138\uAE08\uC774 \uCD5C\uC885 \uACB0\uC81C \uB2E8\uACC4\uC5D0\uC11C \uAC11\uC790\uAE30 \uCD94\uAC00\uB418\uC5B4 \uAC00\uACA9 \uBD88\uC2E0 \uCD08\uB798"
    ],
    variants: [
      {
        id: "flight-search-bar",
        name: "\uBA40\uD2F0 \uD30C\uB77C\uBBF8\uD130 \uD56D\uACF5\uAD8C \uAC80\uC0C9 \uD3FC",
        description: "\uBCF5\uC7A1\uD55C \uB0A0\uC9DC, \uC2B9\uAC1D, \uACF5\uD56D \uC870\uD569\uC744 \uC624\uCC28 \uC5C6\uC774 \uBE60\uB974\uAC8C \uC124\uC815\uD558\uB294 \uD328\uD134.",
        checklist: ["\uCD5C\uADFC \uAC80\uC0C9 \uC5EC\uC815 \uC790\uB3D9 \uC800\uC7A5", "\uD2B9\uAC00 \uCE98\uB9B0\uB354 \uAC00\uACA9 \uBC43\uC9C0"],
        antiPatterns: ["\uB0A0\uC9DC \uC120\uD0DD \uC2DC \uC8FC\uB9D0/\uACF5\uD734\uC77C \uC0C9\uC0C1 \uBBF8\uAD6C\uBD84"],
        markdown: `# [UX Pattern] \uD56D\uACF5\uAD8C \uAC80\uC0C9 \uBC0F \uC608\uC57D \uD50C\uB85C\uC6B0`
      }
    ]
  },
  {
    id: "onboarding-wizard",
    platform: "mobile",
    wireframeType: "wizard-steps",
    title: "\uC628\uBCF4\uB529 \uD29C\uD1A0\uB9AC\uC5BC & \uB2E4\uB2E8\uACC4 \uC2A4\uD15D \uC704\uC800\uB4DC",
    categoryName: "User Onboarding",
    badge: "\uC628\uBCF4\uB529/\uAC00\uC785",
    iconName: "onboarding",
    summary: "\uC9C4\uD589\uB960 \uD504\uB85C\uADF8\uB808\uC2A4 \uBC14(1~3\uB2E8\uACC4), \uC5ED\uD560 \uC120\uD0DD \uCE74\uB4DC(\uB514\uC790\uC774\uB108/\uC5D4\uC9C0\uB2C8\uC5B4/\uAE30\uD68D\uC790), \uC774\uC804/\uB2E4\uC74C \uC720\uD6A8\uC131 \uAC80\uC0AC, \uAC74\uB108\uB6F0\uAE30(Skip).",
    recommendedComponentIds: ["card", "button", "badge", "selection", "input"],
    checklist: [
      "\uD604\uC7AC \uB2E8\uACC4\uC640 \uCD1D \uB2E8\uACC4\uB97C \uBA85\uC2DC\uD558\uB294 \uC0C1\uB2E8 \uC2A4\uD15D \uD504\uB85C\uADF8\uB808\uC2A4 \uBC14(\uC608: 2/3\uB2E8\uACC4)",
      "\uC120\uD0DD\uC9C0\uB97C \uD070 \uCE74\uB4DC \uD615\uD0DC\uB85C \uBC30\uCE58\uD558\uC5EC \uBAA8\uBC14\uC77C \uD130\uCE58 \uD0C0\uAE43(\uCD5C\uC18C 48px) \uADF9\uB300\uD654",
      "\uC120\uD0DD\uD558\uC9C0 \uC54A\uACE0 \uB2E4\uC74C\uC73C\uB85C \uB118\uC5B4\uAC00\uC9C0 \uBABB\uD558\uB3C4\uB85D \uBC84\uD2BC \uBE44\uD65C\uC131\uD654(Disabled) \uC0C1\uD0DC \uBA85\uD655\uD654",
      '\uD544\uC218\uAC00 \uC544\uB2CC \uC9C8\uBB38\uC758 \uACBD\uC6B0 \uC6B0\uC0C1\uB2E8 "\uAC74\uB108\uB6F0\uAE30" \uBC84\uD2BC\uC744 \uC81C\uACF5\uD558\uC5EC \uC774\uD0C8\uB960 \uBC29\uC9C0'
    ],
    antiPatterns: [
      "\uC774\uC804 \uB2E8\uACC4\uB85C \uB3CC\uC544\uAC14\uC744 \uB54C \uC774\uBBF8 \uC785\uB825\uD55C \uB370\uC774\uD130\uAC00 \uC804\uBD80 \uCD08\uAE30\uD654\uB418\uB294 \uBC84\uADF8",
      "\uB2E8\uACC4\uAC00 \uCD1D \uBA87 \uB2E8\uACC4\uC778\uC9C0 \uC54C\uB824\uC8FC\uC9C0 \uC54A\uC544 \uC0AC\uC6A9\uC790\uAC00 \uB05D\uC5C6\uB294 \uC124\uBB38\uCC98\uB7FC \uB290\uAEF4 \uC774\uD0C8",
      "\uAC01 \uC9C8\uBB38\uC758 \uC120\uD0DD \uC774\uC720\uB97C \uC124\uBA85\uD558\uC9C0 \uC54A\uC544 \uC0AC\uC6A9\uC790\uAC00 \uAC1C\uC778\uC815\uBCF4 \uC218\uC9D1\uC5D0 \uAC70\uBD80\uAC10\uC744 \uB290\uB08C"
    ],
    variants: [
      {
        id: "multi-step-form",
        name: "\uB2E8\uACC4\uBCC4 \uC815\uBCF4 \uC218\uC9D1 \uC704\uC800\uB4DC",
        description: "\uBCF5\uC7A1\uD55C \uAC00\uC785/\uC628\uBCF4\uB529 \uD504\uB85C\uC138\uC2A4\uB97C \uCCAD\uD0B9(Chunking)\uD558\uC5EC \uC644\uB8CC\uC728\uC744 \uADF9\uB300\uD654\uD558\uB294 \uD328\uD134.",
        checklist: ["\uC5D4\uD130 \uD0A4 \uC785\uB825 \uC2DC \uB2E4\uC74C \uB2E8\uACC4\uB85C \uC790\uB3D9 \uC9C4\uD589", "\uB4A4\uB85C\uAC00\uAE30 \uC2DC \uC0C1\uD0DC \uC644\uBCBD \uBCF5\uC6D0"],
        antiPatterns: ["\uC9C4\uD589 \uC911 \uC0C8\uB85C\uACE0\uCE68 \uC2DC 1\uB2E8\uACC4\uB85C \uAC15\uC81C \uB9AC\uC14B"],
        markdown: `# [UX Pattern] \uC628\uBCF4\uB529 \uBC0F \uB2E4\uB2E8\uACC4 \uC704\uC800\uB4DC \uD328\uD134`
      }
    ]
  },
  {
    id: "file-uploader",
    platform: "web",
    wireframeType: "uploader-dropzone",
    title: "\uD30C\uC77C \uB4DC\uB798\uADF8\uC564\uB4DC\uB86D \uC5C5\uB85C\uB354 & \uBBF8\uB514\uC5B4 \uAD00\uB9AC",
    categoryName: "File & Media",
    badge: "\uD30C\uC77C/\uC5C5\uB85C\uB4DC",
    iconName: "uploader",
    summary: "\uB300\uD615 \uC810\uC120 \uB4DC\uB86D\uC874(Dropzone), \uC2E4\uC2DC\uAC04 \uC5C5\uB85C\uB4DC \uC9C4\uD589\uB960 \uBC14(0%~100%), \uD30C\uC77C \uD615\uC2DD/\uC6A9\uB7C9 \uAC80\uC99D, \uCCA8\uBD80 \uD30C\uC77C \uB9AC\uC2A4\uD2B8 \uBC0F \uC0AD\uC81C.",
    recommendedComponentIds: ["card", "button", "badge", "alert", "input"],
    checklist: [
      "\uD30C\uC77C\uC744 \uB4DC\uB86D\uC874 \uC704\uB85C \uB4DC\uB798\uADF8\uD588\uC744 \uB54C \uD14C\uB450\uB9AC \uC0C9\uC0C1\uACFC \uBC30\uACBD\uC774 \uD558\uC774\uB77C\uC774\uD2B8\uB418\uB294 \uC2DC\uAC01 \uD53C\uB4DC\uBC31",
      "\uD5C8\uC6A9 \uD655\uC7A5\uC790(JPG, PNG, PDF) \uBC0F \uCD5C\uB300 \uD30C\uC77C \uD06C\uAE30(\uC608: \uCD5C\uB300 20MB)\uB97C \uB4DC\uB86D\uC874 \uB0B4 \uBA85\uC2DC",
      "\uC5C5\uB85C\uB4DC \uC911\uC778 \uD30C\uC77C\uB9C8\uB2E4 \uD504\uB85C\uADF8\uB808\uC2A4 \uBC14 \uBC0F \uC911\uB2E8/\uCDE8\uC18C(X) \uBC84\uD2BC \uC81C\uACF5",
      "\uC5C5\uB85C\uB4DC \uC644\uB8CC\uB41C \uD30C\uC77C\uC758 \uD30C\uC77C\uBA85, \uC6A9\uB7C9, \uC131\uACF5 \uC544\uC774\uCF58 \uBC0F \uAC1C\uBCC4 \uC0AD\uC81C \uAE30\uB2A5"
    ],
    antiPatterns: [
      "\uD5C8\uC6A9\uB418\uC9C0 \uC54A\uC740 \uD655\uC7A5\uC790 \uD30C\uC77C\uC744 \uC62C\uB838\uC744 \uB54C \uD30C\uC77C \uC120\uD0DD \uCC3D\uC774 \uB2EB\uD78C \uB4A4\uC5D0\uC57C alert\uC744 \uB744\uC6C0",
      "\uC5C5\uB85C\uB4DC \uC911 \uBE0C\uB77C\uC6B0\uC800 \uD0ED\uC744 \uB2EB\uC73C\uB824\uACE0 \uD560 \uB54C \uACBD\uACE0\uCC3D\uC744 \uB744\uC6B0\uC9C0 \uC54A\uC544 \uC5C5\uB85C\uB4DC \uC911\uB2E8",
      "\uC774\uBBF8\uC9C0 \uD30C\uC77C\uC778\uB370 \uC378\uB124\uC77C \uBBF8\uB9AC\uBCF4\uAE30\uB97C \uC81C\uACF5\uD558\uC9C0 \uC54A\uACE0 \uD14D\uC2A4\uD2B8 \uD30C\uC77C\uBA85\uB9CC \uB178\uCD9C\uD568"
    ],
    variants: [
      {
        id: "dropzone-progress-list",
        name: "\uB4DC\uB798\uADF8\uC564\uB4DC\uB86D\uC874 & \uC9C4\uD589\uB960 \uB9AC\uC2A4\uD2B8",
        description: "\uB2E4\uC911 \uB300\uC6A9\uB7C9 \uD30C\uC77C \uCCA8\uBD80 \uC2DC \uC2DC\uAC01\uC801 \uC548\uC815\uC131\uACFC \uC9C4\uD589 \uC0C1\uD669\uC744 \uC804\uB2EC\uD558\uB294 \uD328\uD134.",
        checklist: ["\uBCF5\uC218 \uD30C\uC77C \uB3D9\uC2DC \uC5C5\uB85C\uB4DC \uBCD1\uB82C \uCC98\uB9AC", "\uC2E4\uD328 \uC2DC \uC7AC\uC2DC\uB3C4(Retry) \uBC84\uD2BC"],
        antiPatterns: ["\uC5C5\uB85C\uB4DC \uC9C4\uD589\uB960\uC774 \uBA48\uCD98 \uCC44 \uC5BC\uC5B4\uBD99\uB294 \uD604\uC0C1"],
        markdown: `# [UX Pattern] \uD30C\uC77C \uB4DC\uB798\uADF8\uC564\uB4DC\uB86D \uC5C5\uB85C\uB354 \uD328\uD134`
      }
    ]
  },
  {
    id: "fintech-transfer",
    platform: "mobile",
    wireframeType: "keypad-transfer",
    title: "\uACC4\uC88C \uC1A1\uAE08 & \uAC04\uD3B8 \uC774\uCCB4 \uD328\uD134",
    categoryName: "Fintech & Pay",
    badge: "\uD540\uD14C\uD06C/\uC774\uCCB4",
    iconName: "fintech",
    summary: "\uB300\uD615 \uAE08\uC561 \uC785\uB825(\uC2E4\uC2DC\uAC04 \uD55C\uAE00 \uBCC0\uD658), \uC218\uC218\uB8CC \uBA74\uC81C \uC548\uB0B4 \uBC30\uC9C0, \uBE60\uB978 \uCD9C\uAE08 \uACC4\uC88C \uC120\uD0DD, \uD655\uC778 \uBAA8\uB2EC \uBC0F \uC644\uB8CC \uC778\uD130\uB799\uC158.",
    recommendedComponentIds: ["button", "input", "dialog", "badge", "card"],
    checklist: [
      '\uC22B\uC790 \uC785\uB825 \uC2DC "5\uB9CC \uC6D0", "150\uB9CC \uC6D0" \uB4F1 \uC2E4\uC2DC\uAC04 \uD55C\uAE00 \uAE08\uC561 \uB2E8\uC704 \uB3D9\uC2DC \uBCC0\uD658 \uB178\uCD9C',
      "\uCD9C\uAE08 \uAC00\uB2A5 \uC794\uC561 \uCD08\uACFC \uC2DC \uC989\uC2DC \uACBD\uACE0 \uD14D\uC2A4\uD2B8 \uBC0F \uC794\uC561 \uCC44\uC6B0\uAE30 CTA \uC5F0\uACC4",
      "\uCD5C\uC885 \uC1A1\uAE08 \uC9C1\uC804 \uBC1B\uB294 \uBD84 \uC774\uB984, \uC740\uD589, \uACC4\uC88C\uBC88\uD638\uB97C \uC7AC\uD655\uC778\uD558\uB294 2\uB2E8\uACC4 \uD655\uC778 \uB2E4\uC774\uC5BC\uB85C\uADF8",
      "\uC1A1\uAE08 \uC131\uACF5 \uC2DC \uBD80\uB4DC\uB7EC\uC6B4 \uCCB4\uD06C \uC560\uB2C8\uBA54\uC774\uC158\uACFC \uC794\uC561 \uAC31\uC2E0 \uBC0F \uCE74\uCE74\uC624\uD1A1 \uC601\uC218\uC99D \uACF5\uC720 CTA"
    ],
    antiPatterns: [
      "\uAE08\uC561 \uB2E8\uC704 \uCF64\uB9C8(, ) \uC11C\uC2DD\uC774 \uC785\uB825 \uC911\uC5D0 \uAE68\uC838 \uC0AC\uC6A9\uC790\uAC00 \uC22B\uC790\uB97C \uD5F7\uAC08\uB9AC\uAC8C \uB9CC\uB4E6",
      "\uD655\uC778 \uBAA8\uB2EC \uC5C6\uC774 \uD55C \uBC88 \uD074\uB9AD\uC73C\uB85C \uBC14\uB85C \uB3C8\uC774 \uBE60\uC838\uB098\uAC00\uB294 \uC704\uD5D8\uD55C \uD750\uB984",
      "\uB124\uD2B8\uC6CC\uD06C \uC9C0\uC5F0 \uC2DC \uC1A1\uAE08 \uBC84\uD2BC\uC744 \uC5F0\uD0C0\uD558\uC5EC \uC911\uBCF5 \uC774\uCCB4 \uC0AC\uACE0 \uBC1C\uC0DD"
    ],
    variants: [
      {
        id: "two-step-transfer",
        name: "\uC22B\uC790 \uD0A4\uD328\uB4DC \uC1A1\uAE08 & \uC774\uC911 \uD655\uC778 \uBAA8\uB2EC",
        description: "\uC624\uC1A1\uAE08 \uC704\uD5D8\uC744 \uC6D0\uCC9C \uCC28\uB2E8\uD558\uBA74\uC11C \uC6D0\uD130\uCE58\uB85C \uC1A1\uAE08\uC744 \uC644\uB8CC\uD558\uB294 \uAC04\uD3B8 \uC1A1\uAE08 \uD328\uD134.",
        checklist: ["\uCD5C\uADFC \uC1A1\uAE08 \uACC4\uC88C \uC990\uACA8\uCC3E\uAE30 \uCE69", "\uC0DD\uCCB4 \uC778\uC99D(\uC9C0\uBB38/FaceID) \uC778\uD130\uD398\uC774\uC2A4 \uC9C0\uC6D0"],
        antiPatterns: ["\uC740\uD589 \uC810\uAC80 \uC2DC\uAC04 \uC548\uB0B4 \uC5C6\uC774 \uC774\uCCB4 \uC2E4\uD328 \uCC98\uB9AC"],
        markdown: `# [UX Pattern] \uACC4\uC88C \uC1A1\uAE08 \uBC0F \uAC04\uD3B8 \uC774\uCCB4 \uD328\uD134`
      }
    ]
  },
  {
    id: "ecommerce-checkout",
    platform: "mobile",
    wireframeType: "cart-sticky",
    title: "\uC7A5\uBC14\uAD6C\uB2C8 & \uC8FC\uBB38 \uACB0\uC81C\uC11C \uD328\uD134",
    categoryName: "Commerce & Order",
    badge: "\uCEE4\uBA38\uC2A4/\uACB0\uC81C",
    iconName: "commerce",
    summary: "\uC218\uB7C9 \uC99D\uAC10(+/-) \uC2E4\uC2DC\uAC04 \uAE08\uC561 \uC7AC\uACC4\uC0B0, \uCFE0\uD3F0/\uC801\uB9BD\uAE08 \uC778\uB77C\uC778 \uC801\uC6A9, \uAC04\uD3B8\uACB0\uC81C \uC218\uB2E8 \uC120\uD0DD, \uD558\uB2E8 \uACB0\uC81C CTA \uACE0\uC815 \uBC14.",
    recommendedComponentIds: ["card", "button", "input", "badge", "selection"],
    checklist: [
      "\uC218\uB7C9 \uC99D\uAC10(+/-) \uC2DC \uBC30\uC1A1\uBE44 \uBC0F \uCD1D \uACB0\uC81C \uC608\uC815 \uAE08\uC561 \uC2E4\uC2DC\uAC04 \uC7AC\uACC4\uC0B0",
      "\uBCF4\uC720 \uCFE0\uD3F0 \uBC0F \uC801\uB9BD\uAE08 \uC785\uB825\uB780\uC5D0 [\uCD5C\uB300 \uC0AC\uC6A9] \uC6D0\uD074\uB9AD \uC801\uC6A9 \uBC84\uD2BC \uC81C\uACF5",
      "\uC2A4\uD06C\uB864 \uC704\uCE58\uC640 \uC0C1\uAD00\uC5C6\uC774 \uACB0\uC81C \uAE08\uC561\uACFC [OOO\uC6D0 \uACB0\uC81C\uD558\uAE30] \uBC84\uD2BC\uC744 \uD654\uBA74 \uD558\uB2E8 \uACE0\uC815(Sticky)",
      "\uD488\uC808 \uC0C1\uD488 \uBC1C\uC0DD \uC2DC \uCCB4\uD06C\uBC15\uC2A4 \uC790\uB3D9 \uD574\uC81C \uBC0F \uD488\uC808 \uBC43\uC9C0 \uBA85\uD655\uD788 \uD45C\uAE30"
    ],
    antiPatterns: [
      "\uC218\uB7C9\uC744 \uBC14\uAFC0 \uB54C\uB9C8\uB2E4 \uD654\uBA74 \uC804\uCCB4\uAC00 \uAE5C\uBE61\uC774\uBA70 \uB9AC\uB85C\uB4DC\uB418\uB294 \uAD6C\uC2DD \uBC29\uC2DD",
      "\uCD5C\uC885 \uACB0\uC81C \uAE08\uC561\uC5D0 \uBC30\uC1A1\uBE44\uB098 \uD560\uC778\uC774 \uC5B4\uB5BB\uAC8C \uACC4\uC0B0\uB418\uC5C8\uB294\uC9C0 \uC0C1\uC138 \uB0B4\uC5ED \uBBF8\uD45C\uC2DC",
      "\uACB0\uC81C \uC2E4\uD328 \uC2DC \uC7A5\uBC14\uAD6C\uB2C8\uC5D0 \uB2F4\uC544\uB454 \uC0C1\uD488 \uC815\uBCF4\uAC00 \uC804\uBD80 \uB0A0\uC544\uAC00\uB294 \uD604\uC0C1"
    ],
    variants: [
      {
        id: "sticky-checkout-bar",
        name: "\uC8FC\uBB38\uC11C \uACB0\uC81C & \uD558\uB2E8 \uACE0\uC815 \uBC14",
        description: "\uACB0\uC81C \uACFC\uC815\uC758 \uC774\uD0C8\uC744 \uC904\uC774\uACE0 \uCD5C\uC885 \uACB0\uC81C \uAE08\uC561\uC744 \uBA85\uB8CC\uD558\uAC8C \uC720\uC9C0\uD558\uB294 \uD328\uD134.",
        checklist: ["\uAC04\uD3B8\uACB0\uC81C \uC6D0\uD074\uB9AD \uD0ED \uC120\uD0DD", "\uC801\uB9BD \uC608\uC815 \uD3EC\uC778\uD2B8 \uC548\uB0B4"],
        antiPatterns: ["\uACB0\uC81C \uC218\uB2E8 \uC120\uD0DD \uC2DC \uCD94\uAC00 \uC218\uC218\uB8CC \uC228\uAE40"],
        markdown: `# [UX Pattern] \uC774\uCEE4\uBA38\uC2A4 \uC7A5\uBC14\uAD6C\uB2C8 \uBC0F \uACB0\uC81C \uC8FC\uBB38\uC11C \uD328\uD134`
      }
    ]
  },
  {
    id: "search-empty",
    platform: "web",
    wireframeType: "search-empty",
    title: "\uC2E4\uC2DC\uAC04 \uAC80\uC0C9 & Empty UX \uD328\uD134",
    categoryName: "Discovery",
    badge: "\uD0D0\uC0C9/\uBCF5\uAD6C",
    iconName: "search",
    summary: "300ms \uB514\uBC14\uC6B4\uC2A4 \uC785\uB825, \uAC80\uC0C9\uC5B4 \uC989\uC2DC \uCD08\uAE30\uD654(X) \uBC84\uD2BC, \uACB0\uACFC \uC5C6\uC74C \uC2DC \uBCF5\uAD6C \uCD94\uCC9C \uD0DC\uADF8 \uBC0F \uCD5C\uADFC \uAC80\uC0C9\uC5B4 \uC81C\uACF5.",
    recommendedComponentIds: ["input", "badge", "card", "button"],
    checklist: [
      "300ms \uB514\uBC14\uC6B4\uC2A4 \uC801\uC6A9\uC73C\uB85C \uD0C0\uC790 \uCE60 \uB54C\uB9C8\uB2E4 \uC11C\uBC84\uC5D0 \uBB34\uC758\uBBF8\uD55C API \uC694\uCCAD \uBC29\uC9C0",
      '\uACB0\uACFC\uAC00 \uC5C6\uC744 \uB54C "\uAC80\uC0C9 \uACB0\uACFC\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4"\uC640 \uD568\uAED8 \uB300\uC548 \uCD94\uCC9C \uD0A4\uC6CC\uB4DC \uD0DC\uADF8 3\uAC1C \uC774\uC0C1 \uC81C\uACF5',
      "\uC785\uB825\uCC3D \uC6B0\uCE21 \uC6D0\uD074\uB9AD \uD074\uB9AC\uC5B4(X) \uBC84\uD2BC \uBC0F \uCD5C\uADFC \uAC80\uC0C9\uC5B4 \uAE30\uB85D \uB85C\uCEEC \uC800\uC7A5",
      "\uAC80\uC0C9 \uC911\uC77C \uB54C\uB294 \uC778\uB77C\uC778 \uC2A4\uD53C\uB108\uB098 \uC2A4\uCF08\uB808\uD1A4\uC73C\uB85C \uC9C4\uD589 \uC0C1\uD0DC \uBA85\uD655\uD654"
    ],
    antiPatterns: [
      "\uACB0\uACFC\uAC00 \uC5C6\uC744 \uB54C \uD558\uC580 \uBC31\uC9C0 \uD654\uBA74\uB9CC \uB35C\uB801 \uB178\uCD9C\uD558\uC5EC \uC0AC\uC6A9\uC790\uB97C \uC774\uD0C8\uC2DC\uD0B4",
      "\uD0C0\uC774\uD551 \uC911 \uC9C0\uC6B0\uAE30(X) \uBC84\uD2BC\uC774 \uC5C6\uC5B4 \uBC31\uC2A4\uD398\uC774\uC2A4\uB97C \uC5F0\uD0C0\uD558\uAC8C \uB9CC\uB4DC\uB294 \uBD88\uD3B8\uD568",
      '\uC624\uD0C0 \uC785\uB825 \uC2DC \uC720\uC0AC \uAC80\uC0C9\uC5B4 \uCD94\uCC9C("\uD639\uC2DC \uC774\uAC83\uC744 \uCC3E\uC73C\uC168\uB098\uC694?") \uBBF8\uC81C\uACF5'
    ],
    variants: [
      {
        id: "autocomplete-recovery",
        name: "\uC2E4\uC2DC\uAC04 \uC790\uB3D9\uC644\uC131 & \uBE48 \uC0C1\uD0DC \uBCF5\uAD6C \uD750\uB984",
        description: "\uC0AC\uC6A9\uC790\uAC00 \uC624\uD0C0\uB97C \uB0B4\uAC70\uB098 \uACB0\uACFC\uAC00 \uC5C6\uC5B4\uB3C4 \uC11C\uBE44\uC2A4 \uC774\uD0C8\uC744 \uB9C9\uB294 \uD68C\uBCF5\uD0C4\uB825\uC801 UX.",
        checklist: ["\uCD5C\uADFC \uAC80\uC0C9\uC5B4 \uC0AD\uC81C \uAE30\uB2A5", "\uC778\uAE30 \uAC80\uC0C9\uC5B4 \uB7AD\uD0B9 \uD45C\uC2DC"],
        antiPatterns: ["\uAC80\uC0C9\uC5B4\uAC00 1\uAE00\uC790\uC77C \uB54C \uBB34\uC870\uAC74 \uC804\uCCB4 DB\uB97C \uC870\uD68C\uD558\uC5EC \uBE0C\uB77C\uC6B0\uC800 \uB809 \uC720\uBC1C"],
        markdown: `# [UX Pattern] \uC2E4\uC2DC\uAC04 \uAC80\uC0C9 \uBC0F \uACB0\uACFC \uC5C6\uC74C \uBCF5\uAD6C \uD328\uD134`
      }
    ]
  },
  {
    id: "developer-docs",
    platform: "web",
    wireframeType: "docs-layout",
    title: "\uAC1C\uBC1C\uC790 \uAE30\uC220 \uBB38\uC11C & API Docs \uD328\uD134",
    categoryName: "Documentation & DX",
    badge: "\uAE30\uC220\uBB38\uC11C/API",
    iconName: "docs",
    summary: "\uC88C\uCE21 \uACC4\uCE35 \uD2B8\uB9AC \uB0B4\uBE44\uAC8C\uC774\uC158, \uC911\uC559 \uCF54\uB4DC \uC2A4\uB2C8\uD3AB(\uC6D0\uD074\uB9AD \uBCF5\uC0AC/\uC5B8\uC5B4 \uD0ED), \uC778\uB77C\uC778 API \uD30C\uB77C\uBBF8\uD130 \uD14C\uC774\uBE14, \uC6B0\uCE21 \uBAA9\uCC28(On this page) \uC2A4\uD06C\uB864 \uC2A4\uD30C\uC774.",
    recommendedComponentIds: ["table", "badge", "tabs", "button", "card"],
    checklist: [
      "\uBAA8\uB4E0 \uCF54\uB4DC \uBE14\uB85D \uC0C1\uB2E8\uC5D0 \uD504\uB85C\uADF8\uB798\uBC0D \uC5B8\uC5B4 \uBC30\uC9C0 \uBC0F \uC6D0\uD074\uB9AD \uBCF5\uC0AC(Copy) \uD53C\uB4DC\uBC31 \uC81C\uACF5",
      "\uC804\uC5ED \uB2E8\uCD95\uD0A4(Cmd+K / Ctrl+K) \uC9C0\uC6D0 \uBB38\uC11C \uD1B5\uD569 \uAC80\uC0C9 \uC624\uBC84\uB808\uC774 \uC81C\uACF5",
      "\uD604\uC7AC \uBCF4\uACE0 \uC788\uB294 \uC139\uC158\uC744 \uC6B0\uCE21 \uBAA9\uCC28(TOC)\uC5D0\uC11C \uC2E4\uC2DC\uAC04 \uD558\uC774\uB77C\uC774\uD2B8\uD558\uB294 \uC2A4\uD06C\uB864 \uC2A4\uD30C\uC774(Scroll Spy)",
      "API \uC5D4\uB4DC\uD3EC\uC778\uD2B8\uB9C8\uB2E4 HTTP Method \uBC30\uC9C0(GET/POST/DELETE) \uBC0F \uC694\uCCAD/\uC751\uB2F5 \uD30C\uB77C\uBBF8\uD130 \uD0C0\uC785 \uD45C\uAE30"
    ],
    antiPatterns: [
      "\uAE34 \uCF54\uB4DC \uBE14\uB85D\uC5D0 \uAC00\uB85C \uC2A4\uD06C\uB864\uC774 \uC5C6\uC5B4 \uC624\uB978\uCABD \uCF54\uB4DC\uAC00 \uAC15\uC81C\uB85C \uC798\uB824 \uBCF4\uC774\uB294 \uD604\uC0C1",
      "\uAC80\uC0C9 \uACB0\uACFC\uB97C \uD074\uB9AD\uD588\uC744 \uB54C \uD574\uB2F9 \uC575\uCEE4(#section)\uB85C \uC815\uD655\uD788 \uC774\uB3D9\uD558\uC9C0 \uC54A\uB294 \uB525\uB9C1\uD06C \uB204\uB77D",
      "\uBC84\uC804 \uC120\uD0DD(v1, v2) \uC2DC \uAE30\uC874\uC5D0 \uBCF4\uACE0 \uC788\uB358 \uD398\uC774\uC9C0 \uCEE8\uD14D\uC2A4\uD2B8\uB97C \uC783\uC5B4\uBC84\uB9AC\uB294 \uD604\uC0C1"
    ],
    variants: [
      {
        id: "api-reference-3col",
        name: "3\uB2E8 \uBD84\uD560 \uAC1C\uBC1C\uC790 \uAE30\uC220 \uB808\uD37C\uB7F0\uC2A4",
        description: "Stripe, Next.js \uC2A4\uD0C0\uC77C. \uC88C\uCE21 \uD0D0\uC0C9 \uC0AC\uC774\uB4DC\uBC14, \uC911\uC559 \uC0C1\uC138 \uAC00\uC774\uB4DC, \uC6B0\uCE21 \uC2E4\uC2DC\uAC04 \uCF54\uB4DC \uC608\uC81C \uBC0F TOC.",
        checklist: ["\uCF54\uB4DC \uC2A4\uB2C8\uD3AB cURL / JavaScript / Python \uD0ED \uC804\uD658", "API \uC751\uB2F5 JSON \uAD6C\uBB38 \uD558\uC774\uB77C\uC774\uD2B8"],
        antiPatterns: ["\uB2E4\uD06C\uBAA8\uB4DC \uC9C0\uC6D0 \uBBF8\uBE44\uB85C \uC5B4\uB450\uC6B4 \uD658\uACBD\uC5D0\uC11C \uCF54\uB4DC \uAC00\uB3C5\uC131 \uC800\uD558"],
        markdown: `# [UX Pattern] \uAC1C\uBC1C\uC790 \uAE30\uC220 \uBB38\uC11C & API \uB808\uD37C\uB7F0\uC2A4 \uD328\uD134

## 1. \uAC1C\uC694
\uAC1C\uBC1C\uC790\uAC00 \uBE60\uB974\uAC8C \uB77C\uC774\uBE0C\uB7EC\uB9AC\uB97C \uC124\uCE58\uD558\uACE0 API \uADDC\uACA9\uC744 \uD655\uC778\uD558\uC5EC \uBCF5\uC0AC-\uBD99\uC5EC\uB123\uAE30\uB85C \uC989\uC2DC \uC5F0\uB3D9\uD560 \uC218 \uC788\uB294 3\uB2E8 \uAE30\uC220 \uBB38\uC11C \uB808\uC774\uC544\uC6C3\uC785\uB2C8\uB2E4.

## 2. \uD544\uC218 \uB808\uC774\uC544\uC6C3 \uAD6C\uC870
- **Left Column (Sidebar)**: \uCE74\uD14C\uACE0\uB9AC \uD2B8\uB9AC, \uBC84\uC804 \uC2E4\uB809\uD130, \uAC80\uC0C9\uCC3D
- **Center Column (Content)**: \uB9C8\uD06C\uB2E4\uC6B4 \uB80C\uB354\uB9C1, Callout(Note/Tip/Warning), \uC778\uD130\uB799\uD2F0\uBE0C \uCF54\uB4DC \uBE14\uB85D
- **Right Column (TOC)**: \uD398\uC774\uC9C0 \uB0B4 \uBAA9\uCC28 (H2/H3 \uACC4\uCE35)

## 3. \uD544\uC218 \uC778\uD130\uB799\uC158
- \`navigator.clipboard.writeText()\`: \uCF54\uB4DC \uBCF5\uC0AC \uC2DC "Copied!" \uD234\uD301 \uD53C\uB4DC\uBC31.
- \`IntersectionObserver\`: \uBCF8\uBB38 \uC2A4\uD06C\uB864\uC5D0 \uB530\uB978 \uBAA9\uCC28 \uD65C\uC131 \uB9C1\uD06C \uB3D9\uAE30\uD654.
`
      }
    ]
  },
  {
    id: "complex-form-settings",
    platform: "web",
    wireframeType: "complex-form",
    title: "\uBCF5\uC7A1\uD55C \uC5D4\uD130\uD504\uB77C\uC774\uC988 \uD658\uACBD\uC124\uC815 & \uB2E4\uB2E8\uACC4 \uD3FC \uD328\uD134",
    categoryName: "Settings & Configuration",
    badge: "\uBCF5\uD569 \uD3FC/\uD658\uACBD\uC124\uC815",
    iconName: "settings",
    summary: "\uC139\uC158 \uCCAD\uD0B9(\uC88C\uCE21 \uB124\uBE44\uAC8C\uC774\uC158), \uC870\uAC74\uBD80 \uC885\uC18D \uC785\uB825(Progressive Disclosure), \uC2E4\uC2DC\uAC04 \uC778\uB77C\uC778 \uC720\uD6A8\uC131 \uAC80\uC0AC, \uD558\uB2E8 \uD50C\uB85C\uD305 \uBBF8\uC800\uC7A5 \uBCC0\uACBD\uC0AC\uD56D(Unsaved Changes) \uBC14, \uD30C\uAD34\uC801 \uC124\uC815 \uC548\uC804\uC7A5\uCE58.",
    recommendedComponentIds: ["input", "selection", "button", "badge", "alert", "tabs", "card"],
    checklist: [
      "\uC815\uBCF4 \uAD6C\uC870 \uCCAD\uD0B9(Chunking): \uC88C\uCE21 \uACE0\uC815 \uB124\uBE44\uAC8C\uC774\uC158\uC73C\uB85C \uC139\uC158(\uAE30\uBCF8 \uC124\uC815, \uBCF4\uC548 \uC815\uCC45, \uACB0\uC81C/\uC6F9\uD6C5 \uB4F1)\uC744 \uBA85\uD655\uD788 \uBD84\uB9AC\uD558\uC5EC \uC778\uC9C0 \uACFC\uBD80\uD558 \uBC29\uC9C0",
      '\uC810\uC9C4\uC801 \uB178\uCD9C(Progressive Disclosure): "\uACE0\uAE09 \uC124\uC815" \uB610\uB294 \uC0C1\uC704 \uD1A0\uAE00 \uD65C\uC131\uD654 \uC2DC\uC5D0\uB9CC \uD558\uC704 \uC870\uAC74\uBD80 \uC778\uD48B\uC774 \uBD80\uB4DC\uB7FD\uAC8C \uB178\uCD9C',
      "\uC2E4\uC2DC\uAC04 \uC778\uB77C\uC778 \uC720\uD6A8\uC131 \uAC80\uC99D: Blur \uBC0F \uB514\uBC14\uC6B4\uC2A4 \uC2E4\uC2DC\uAC04 \uAC80\uC0AC\uB85C \uC5D0\uB7EC \uC704\uCE58\uC640 \uD574\uACB0 \uD78C\uD2B8\uB97C \uD544\uB4DC \uBC14\uB85C \uBC11\uC5D0 \uBA85\uD655\uD788 \uD45C\uAE30",
      "\uBBF8\uC800\uC7A5 \uBCC0\uACBD\uC0AC\uD56D \uD50C\uB85C\uD305 \uBC14(Sticky Unsaved Bar): \uD544\uB4DC \uC218\uC815 \uC2DC \uD654\uBA74 \uD558\uB2E8\uC5D0 [\uC800\uC7A5\uB418\uC9C0 \uC54A\uC740 \uBCC0\uACBD\uC0AC\uD56D\uC774 \uC788\uC2B5\uB2C8\uB2E4 | \uCDE8\uC18C | \uC800\uC7A5] \uBC14\uAC00 \uC2AC\uB77C\uC774\uB4DC \uC5C5",
      "\uD30C\uAD34\uC801 \uC561\uC158 2\uB2E8\uACC4 \uC548\uC804\uC7A5\uCE58: \uB370\uC774\uD130 \uC0AD\uC81C/API \uC7AC\uBC1C\uAE09 \uB4F1 \uC704\uD5D8 \uC791\uC5C5 \uC2DC \uBA85\uC2DC\uC801 \uD14D\uC2A4\uD2B8 \uC785\uB825 \uD655\uC778(\uC608: \uD504\uB85C\uC81D\uD2B8\uBA85 \uC9C1\uC811 \uC785\uB825) \uB2E4\uC774\uC5BC\uB85C\uADF8 \uC81C\uACF5",
      "\uC2A4\uB9C8\uD2B8 \uAE30\uBCF8\uAC12(Sensible Defaults) & \uD5EC\uD37C \uD234\uD301: \uBCF5\uC7A1\uD55C \uAE30\uC220 \uC6A9\uC5B4 \uC606\uC5D0 \uC548\uB0B4 \uD234\uD301\uACFC \uC6D0\uD074\uB9AD \uBCF5\uC0AC/\uC0DD\uC131 \uBC84\uD2BC \uBC30\uCE58"
    ],
    antiPatterns: [
      "\uC218\uC2ED \uAC1C\uC758 \uC778\uD48B\uC744 \uC2A4\uD06C\uB864 \uC5C6\uC774 \uB2E8\uC77C \uD398\uC774\uC9C0\uC5D0 \uC77C\uB82C \uBC30\uCE58\uD558\uC5EC \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uC2DC\uAC01\uC801 \uACF5\uD3EC\uC640 \uC778\uC9C0 \uACFC\uBD80\uD558\uB97C \uC8FC\uB294 \uD615\uD0DC",
      '\uC81C\uCD9C \uBC84\uD2BC\uC744 \uB20C\uB800\uC744 \uB54C \uD654\uBA74 \uC0C1\uB2E8\uC5D0\uC11C\uB9CC "\uC785\uB825\uAC12\uC744 \uD655\uC778\uD558\uC138\uC694"\uB77C\uB294 \uBAA8\uD638\uD55C alert\uC744 \uB744\uC6B0\uACE0 \uC5B4\uB514\uC11C \uC5D0\uB7EC\uAC00 \uB0AC\uB294\uC9C0 \uC54C\uB824\uC8FC\uC9C0 \uC54A\uB294 \uBD88\uCE5C\uC808\uD568',
      "\uC124\uC815\uAC12\uC744 \uBC14\uAFE8\uB294\uB370 \uD398\uC774\uC9C0 \uC774\uB3D9 \uC2DC \uACBD\uACE0 \uC5C6\uC774 \uC791\uC131 \uB0B4\uC6A9\uC774 \uBAA8\uB450 \uC99D\uBC1C\uD558\uB294 \uB370\uC774\uD130 \uC720\uC2E4 \uBC84\uADF8",
      "\uBE44\uD65C\uC131\uD654\uB41C(Disabled) \uD544\uB4DC\uC778\uB370 \uC65C \uBE44\uD65C\uC131\uD654\uB418\uC5B4 \uC788\uB294\uC9C0 \uC774\uC720(\uC0C1\uC704 \uAD8C\uD55C \uD544\uC694, \uD544\uC218 \uC120\uD589 \uC870\uAC74 \uB4F1)\uB97C \uD234\uD301\uC73C\uB85C \uC124\uBA85\uD558\uC9C0 \uC54A\uC74C"
    ],
    variants: [
      {
        id: "enterprise-settings-form",
        name: "\uC5D4\uD130\uD504\uB77C\uC774\uC988 \uBA40\uD2F0 \uC139\uC158 \uD3FC & \uC870\uAC74\uBD80 \uD544\uB4DC",
        description: "Vercel, Stripe, GitHub \uC2A4\uD0C0\uC77C\uC758 \uBCF5\uC7A1\uD55C \uC2DC\uC2A4\uD15C \uC124\uC815 \uD3FC. \uC88C\uCE21 \uC575\uCEE4 \uD0ED\uACFC \uC6B0\uCE21 \uBCF8\uBB38, \uC2E4\uC2DC\uAC04 \uAC80\uC99D \uBC0F \uD50C\uB85C\uD305 \uC138\uC774\uBE0C \uBC14 \uC9C0\uC6D0.",
        checklist: [
          "\uC218\uC815 \uC989\uC2DC \uD558\uB2E8 \uD50C\uB85C\uD305 \uC138\uC774\uBE0C \uBC14 \uD45C\uC2DC",
          "URL \uD615\uC2DD \uAC80\uC99D \uBC0F \uC2E4\uC2DC\uAC04 \uCCB4\uD06C \uC544\uC774\uCF58",
          "\uD1A0\uAE00 \uC2A4\uC704\uCE58\uC5D0 \uB530\uB978 \uC870\uAC74\uBD80 \uC785\uB825\uCC3D \uC560\uB2C8\uBA54\uC774\uC158 \uB178\uCD9C"
        ],
        antiPatterns: ["\uC800\uC7A5 \uBC84\uD2BC\uC744 \uCC3E\uC73C\uB824\uACE0 \uC0AC\uC6A9\uC790\uAC00 \uD398\uC774\uC9C0 \uB9E8 \uBC11\uAE4C\uC9C0 \uC2A4\uD06C\uB864\uD574\uC57C \uD558\uB294 \uD53C\uB85C\uAC10"],
        markdown: `# [UX Pattern] \uBCF5\uC7A1\uD55C \uC5D4\uD130\uD504\uB77C\uC774\uC988 \uD658\uACBD\uC124\uC815 & \uB2E4\uB2E8\uACC4 \uD3FC \uD328\uD134

## 1. \uD328\uD134 \uAC1C\uC694
\uC218\uC2ED \uAC00\uC9C0\uC758 \uC778\uD48B, \uC140\uB809\uD2B8, \uD1A0\uAE00 \uC2A4\uC704\uCE58\uAC00 \uC874\uC7AC\uD558\uB294 \uBCF5\uC7A1\uD55C \uBE44\uC988\uB2C8\uC2A4 \uC124\uC815 \uD654\uBA74\uC5D0\uC11C \uC0AC\uC6A9\uC790\uC758 \uC778\uC9C0 \uBD80\uD558(Cognitive Load)\uB97C \uCD5C\uC18C\uD654\uD558\uACE0, \uC785\uB825 \uC624\uB958\uC640 \uB370\uC774\uD130 \uC720\uC2E4\uC744 \uBC29\uC9C0\uD558\uB294 \uC5D4\uD130\uD504\uB77C\uC774\uC988\uAE09 \uD3FC \uC124\uACC4 \uD328\uD134\uC785\uB2C8\uB2E4.

## 2. \uD575\uC2EC 5\uB300 UX \uC124\uACC4 \uC6D0\uCE59

### 1) \uC810\uC9C4\uC801 \uACF5\uAC1C (Progressive Disclosure)
- \uC0C1\uC704 \uD1A0\uAE00(\uC608: "\uC6F9\uD6C5 \uD65C\uC131\uD654", "2\uB2E8\uACC4 \uC778\uC99D \uAC15\uC81C")\uC744 \uCF30\uC744 \uB54C\uB9CC \uC885\uC18D\uB41C \uD558\uC704 URL \uC785\uB825\uCC3D, \uC2DC\uD06C\uB9BF \uD0A4 \uB4F1\uC774 \uC560\uB2C8\uBA54\uC774\uC158\uACFC \uD568\uAED8 \uB178\uCD9C\uB429\uB2C8\uB2E4.
- \uCD08\uAE30 \uC9C4\uC785 \uC2DC \uD654\uBA74\uC758 \uC2DC\uAC01\uC801 \uB178\uC774\uC988\uB97C 70% \uC774\uC0C1 \uC904\uC5EC\uC90D\uB2C8\uB2E4.

### 2) \uBBF8\uC800\uC7A5 \uBCC0\uACBD\uC0AC\uD56D \uACE0\uC815 \uBC14 (Sticky Unsaved Changes Bar)
- \uC0AC\uC6A9\uC790\uAC00 \uC5B4\uB5A4 \uD544\uB4DC\uB77C\uB3C4 \uC218\uC815(Dirty \uC0C1\uD0DC)\uD558\uBA74 \uD654\uBA74 \uD558\uB2E8\uC5D0 \uD50C\uB85C\uD305 \uBC14\uAC00 \uC19F\uC544\uC624\uB985\uB2C8\uB2E4.
- \`[ \uBCC0\uACBD\uB418\uC9C0 \uC54A\uC740 \uC124\uC815\uC774 \uC788\uC2B5\uB2C8\uB2E4 | \uB418\uB3CC\uB9AC\uAE30 | \uBCC0\uACBD\uC0AC\uD56D \uC800\uC7A5 ]\`
- \uD398\uC774\uC9C0 \uCD5C\uD558\uB2E8\uAE4C\uC9C0 \uC2A4\uD06C\uB864\uD558\uC9C0 \uC54A\uACE0\uB3C4 \uC989\uC2DC \uC800\uC7A5\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.

### 3) \uC2E4\uC2DC\uAC04 \uC778\uB77C\uC778 \uAC80\uC99D (Real-time Inline Validation)
- \uD3FC \uC804\uCCB4\uB97C \uC81C\uCD9C\uD55C \uB4A4\uC5D0 \uC11C\uBC84 \uC5D0\uB7EC \uD31D\uC5C5\uC744 \uB744\uC6B0\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.
- \uC0AC\uC6A9\uC790\uAC00 \uD3EC\uCEE4\uC2A4\uB97C \uC783\uC5C8\uC744 \uB54C(onBlur) \uC989\uC2DC \uD3EC\uB9F7\uC744 \uAC80\uC0AC\uD558\uACE0, \uC720\uD6A8\uD560 \uB54C\uB294 \uCD08\uB85D\uC0C9 \uCCB4\uD06C \uC544\uC774\uCF58, \uC624\uB958 \uC2DC \uD544\uB4DC \uBC14\uB85C \uC544\uB798\uC5D0 \uAD6C\uCCB4\uC801\uC778 \uC218\uC815 \uAC00\uC774\uB4DC\uB97C \uBD89\uC740\uC0C9 \uD14D\uC2A4\uD2B8\uB85C \uB178\uCD9C\uD569\uB2C8\uB2E4.

### 4) \uD30C\uAD34\uC801 \uC791\uC5C5 \uC548\uC804\uC7A5\uCE58 (Confirmation Safeguard)
- '\uD504\uB85C\uC81D\uD2B8 \uC0AD\uC81C'\uB098 'API \uD0A4 \uC7AC\uC0DD\uC131' \uAC19\uC740 \uBCF5\uAD6C \uBD88\uAC00\uB2A5\uD55C \uC561\uC158\uC740 \uBE68\uAC04\uC0C9 Danger Card\uB85C \uBCC4\uB3C4 \uACA9\uB9AC\uD558\uBA70, \uBC18\uB4DC\uC2DC \uD655\uC778 \uBB38\uC790\uC5F4(\uC608: \`delete my-project\`)\uC744 \uC9C1\uC811 \uC785\uB825\uD574\uC57C\uB9CC \uBC84\uD2BC\uC774 \uD65C\uC131\uD654\uB429\uB2C8\uB2E4.
`
      }
    ]
  }
];

// lib/data/themeEditorDefaults.ts
var DEFAULT_BRAND_CONFIG = {
  name: "AtomDesignToken",
  logoUrl: null,
  slogan: "Universal Design Token & Agentic UI System",
  logoHeight: 24
};
var DEFAULT_THEME_CONFIG = {
  color: {
    primary: "var(--accent-primary)",
    primaryHover: "var(--accent-primary-hover)",
    primaryLight: "#e8f3ff",
    bgPrimary: "#ffffff",
    bgSecondary: "#f8f9fa",
    textPrimary: "#191f28",
    textSecondary: "#8b95a1",
    textMuted: "#b0b8c1",
    borderSubtle: "#f2f4f6",
    borderStrong: "#e5e8eb",
    statusSuccess: "#10b981",
    statusDanger: "#f43f5e",
    statusWarning: "#f59e0b"
  },
  typography: {
    fontFamily: "'Spoqa Han Sans Neo', -apple-system, BlinkMacSystemFont, system-ui, Roboto, sans-serif",
    h1: {
      fontSize: 36,
      lineHeight: 1.25,
      fontWeight: 800,
      letterSpacing: "-0.025em"
    },
    h2: {
      fontSize: 28,
      lineHeight: 1.3,
      fontWeight: 700,
      letterSpacing: "-0.02em"
    },
    h3: {
      fontSize: 22,
      lineHeight: 1.35,
      fontWeight: 700,
      letterSpacing: "-0.015em"
    },
    h4: {
      fontSize: 18,
      lineHeight: 1.4,
      fontWeight: 600,
      letterSpacing: "-0.01em"
    },
    h5: {
      fontSize: 16,
      lineHeight: 1.45,
      fontWeight: 600,
      letterSpacing: "0em"
    },
    h6: {
      fontSize: 14,
      lineHeight: 1.5,
      fontWeight: 600,
      letterSpacing: "0em"
    },
    body: {
      fontSize: 15,
      lineHeight: 1.6,
      fontWeight: 400,
      letterSpacing: "-0.005em"
    },
    sm: {
      fontSize: 13,
      lineHeight: 1.5,
      fontWeight: 400,
      letterSpacing: "0em"
    },
    xs: {
      fontSize: 11,
      lineHeight: 1.4,
      fontWeight: 500,
      letterSpacing: "0.01em"
    }
  },
  borderRadius: "14px",
  buttonSpacing: {
    paddingY: "8px",
    paddingX: "16px"
  },
  selectedIcon: "Sparkles"
};
var COLOR_PRESETS = [
  {
    id: "ocean-blue",
    name: "\uC624\uC158 \uBE14\uB8E8 (Ocean Blue)",
    description: "\uCCAD\uB7C9\uD55C \uBE44\uBE44\uB4DC \uBE14\uB8E8\uC640 \uBAA8\uB358 \uB77C\uC6B4\uB529",
    borderRadius: "16px",
    colors: {
      primary: "var(--accent-primary)",
      primaryHover: "var(--accent-primary-hover)",
      primaryLight: "#e8f3ff",
      bgPrimary: "#ffffff",
      bgSecondary: "#f8f9fa",
      textPrimary: "#191f28",
      textSecondary: "#8b95a1",
      textMuted: "#b0b8c1",
      borderSubtle: "#f2f4f6",
      borderStrong: "#e5e8eb",
      statusSuccess: "#10b981",
      statusDanger: "#f43f5e",
      statusWarning: "#f59e0b"
    }
  },
  {
    id: "warm-orange",
    name: "\uC6DC \uC624\uB80C\uC9C0 (Warm Orange)",
    description: "\uB530\uB73B\uD55C \uC624\uB80C\uC9C0\uC640 \uCE5C\uADFC\uD55C \uB77C\uC6B4\uB529 \uAC10\uC131",
    borderRadius: "12px",
    colors: {
      primary: "#ff6f0f",
      primaryHover: "#e05900",
      primaryLight: "#fff2e8",
      bgPrimary: "#ffffff",
      bgSecondary: "#fbf7f2",
      textPrimary: "#212124",
      textSecondary: "#868b94",
      textMuted: "#b2b5ba",
      borderSubtle: "#f5f0eb",
      borderStrong: "#e4ddd3",
      statusSuccess: "#10b981",
      statusDanger: "#ff4b4b",
      statusWarning: "#ff9800"
    }
  },
  {
    id: "violet-tech",
    name: "\uBC14\uC774\uC62C\uB81B (Modern Violet)",
    description: "B2B \uD14C\uD06C \uBC0F \uAC1C\uBC1C\uC790 \uC9C0\uD5A5\uC758 \uAC10\uAC01\uC801\uC778 \uBCF4\uB77C\uC0C9",
    borderRadius: "10px",
    colors: {
      primary: "#7c3aed",
      primaryHover: "#6d28d9",
      primaryLight: "#f3e8ff",
      bgPrimary: "#ffffff",
      bgSecondary: "#faf7ff",
      textPrimary: "#18181b",
      textSecondary: "#71717a",
      textMuted: "#a1a1aa",
      borderSubtle: "#f4f4f5",
      borderStrong: "#e4e4e7",
      statusSuccess: "#059669",
      statusDanger: "#e11d48",
      statusWarning: "#d97706"
    }
  },
  {
    id: "emerald",
    name: "\uC5D0\uBA54\uB784\uB4DC (Forest Eco)",
    description: "\uD3B8\uC548\uD55C \uC790\uC5F0 \uAC10\uC131\uC758 \uB525 \uADF8\uB9B0 \uD540\uD14C\uD06C/\uC6F0\uB2C8\uC2A4",
    borderRadius: "14px",
    colors: {
      primary: "#059669",
      primaryHover: "#047857",
      primaryLight: "#ecfdf5",
      bgPrimary: "#ffffff",
      bgSecondary: "#f0fdf4",
      textPrimary: "#064e3b",
      textSecondary: "#6ee7b7",
      textMuted: "#94a3b8",
      borderSubtle: "#e6f7ec",
      borderStrong: "#d1fae5",
      statusSuccess: "#10b981",
      statusDanger: "#f43f5e",
      statusWarning: "#f59e0b"
    }
  },
  {
    id: "dark-cyber",
    name: "\uB2E4\uD06C \uC0AC\uC774\uBC84 (Dark Cyber)",
    description: "\uC138\uB828\uB41C \uB124\uC628 \uC2DC\uC548\uACFC \uB9E4\uD2B8 \uB2E4\uD06C \uC11C\uD53C\uC2A4",
    borderRadius: "12px",
    colors: {
      primary: "#06b6d4",
      primaryHover: "#0891b2",
      primaryLight: "#164e63",
      bgPrimary: "#0f172a",
      bgSecondary: "#1e293b",
      textPrimary: "#f8fafc",
      textSecondary: "#94a3b8",
      textMuted: "#64748b",
      borderSubtle: "#334155",
      borderStrong: "#475569",
      statusSuccess: "#34d399",
      statusDanger: "#fb7185",
      statusWarning: "#fbbf24"
    }
  },
  {
    id: "sunset-rose",
    name: "\uC120\uC14B \uB85C\uC988 (Sunset Rose)",
    description: "\uC6B0\uC544\uD558\uACE0 \uB85C\uB9E8\uD2F1\uD55C \uD551\uD06C \uB85C\uC988 \uD14C\uB9C8",
    borderRadius: "16px",
    colors: {
      primary: "#e11d48",
      primaryHover: "#be123c",
      primaryLight: "#ffe4e6",
      bgPrimary: "#ffffff",
      bgSecondary: "#fff1f2",
      textPrimary: "#1e1b18",
      textSecondary: "#9f1239",
      textMuted: "#fda4af",
      borderSubtle: "#fecdd3",
      borderStrong: "#f43f5e",
      statusSuccess: "#10b981",
      statusDanger: "#e11d48",
      statusWarning: "#f59e0b"
    }
  }
];
var FONT_FAMILY_PRESETS = [
  {
    id: "spoqa",
    name: "Spoqa Han Sans Neo (\uAE30\uBCF8 \uAD8C\uC7A5 \xB7 CDN)",
    value: "'Spoqa Han Sans Neo', -apple-system, BlinkMacSystemFont, system-ui, Roboto, sans-serif",
    cdnUrl: "https://spoqa.github.io/spoqa-han-sans/css/SpoqaHanSansNeo.css",
    category: "sans",
    description: "\uD55C\uAE00\xB7\uC601\uBB38\xB7\uC22B\uC790 \uAC00\uB3C5\uC131\uC774 \uD0C1\uC6D4\uD55C \uC2A4\uD3EC\uCE74 \uD55C \uC0B0\uC2A4 \uB124\uC624 \uC6F9\uD3F0\uD2B8 (CDN \uAE30\uBCF8 \uD0D1\uC7AC)"
  },
  {
    id: "pretendard",
    name: "Pretendard (CDN)",
    value: '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, system-ui, Roboto, sans-serif',
    cdnUrl: "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css",
    category: "sans",
    description: "\uD604\uB300\uC801\uC778 UI/\uD504\uB85C\uB355\uD2B8 \uB514\uC790\uC778\uC5D0 \uCD5C\uC801\uD654\uB41C \uB2E4\uC774\uB098\uBBF9 \uC11C\uBE0C\uC14B \uC6F9\uD3F0\uD2B8"
  },
  {
    id: "noto-sans-kr",
    name: "Noto Sans KR (Google CDN)",
    value: '"Noto Sans KR", -apple-system, BlinkMacSystemFont, sans-serif',
    cdnUrl: "https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;900&display=swap",
    category: "sans",
    description: "\uAD6C\uAE00/\uC5B4\uB3C4\uBE44 \uD45C\uC900 \uACE0\uB515 \uD3F0\uD2B8"
  },
  {
    id: "inter",
    name: "Inter (\uAE00\uB85C\uBC8C \uD14C\uD06C \xB7 Google CDN)",
    value: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    cdnUrl: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap",
    category: "sans",
    description: "\uAE00\uB85C\uBC8C SaaS \uBC0F \uC601\uBB38 \uB300\uC2DC\uBCF4\uB4DC \uD45C\uC900 \uC0B0\uC138\uB9AC\uD504"
  },
  {
    id: "plus-jakarta",
    name: "Plus Jakarta Sans (\uBAA8\uB358 \uAE30\uD558\uD559 \xB7 Google CDN)",
    value: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    cdnUrl: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap",
    category: "sans",
    description: "\uAE30\uD558\uD559\uC801 \uC870\uD615\uBBF8\uB97C \uAC16\uCD98 \uBAA8\uB358 UI \uD3F0\uD2B8"
  },
  {
    id: "system",
    name: "System UI (\uC2DC\uC2A4\uD15C \uB124\uC774\uD2F0\uBE0C)",
    value: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    category: "sans",
    description: "\uBCC4\uB3C4 CDN \uB85C\uB4DC \uC5C6\uC774 OS \uAE30\uBCF8 \uD3F0\uD2B8\uB97C \uC0AC\uC6A9\uD558\uB294 \uC81C\uB85C \uB808\uC774\uD134\uC2DC \uC2A4\uD0DD"
  },
  {
    id: "jetbrains-mono",
    name: "JetBrains Mono (\uCF54\uB4DC / \uBAA8\uB178 \xB7 Google CDN)",
    value: '"JetBrains Mono", "Fira Code", ui-monospace, monospace',
    cdnUrl: "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&display=swap",
    category: "mono",
    description: "\uD1A0\uD070 ID, \uCF54\uB4DC \uC2A4\uB2C8\uD3AB, \uC218\uCE58 \uD45C\uC2DC\uC6A9 \uB4F1\uD3ED \uD3F0\uD2B8"
  }
];

// lib/data/themeData.ts
var INITIAL_STUDIO_THEMES = atomTokens.theme.toStudioThemes();
function resolveThemeColors(theme, paletteVariables) {
  if (!paletteVariables || !theme.paletteBindings) {
    return theme.colors;
  }
  const lookup = /* @__PURE__ */ new Map();
  for (const p of paletteVariables) {
    lookup.set(p.id, p.value);
  }
  const pb = theme.paletteBindings;
  return {
    primary: pb.primary && lookup.get(pb.primary) || theme.colors.primary,
    primaryHover: pb.primaryHover && lookup.get(pb.primaryHover) || theme.colors.primaryHover,
    primaryLight: pb.primaryLight && lookup.get(pb.primaryLight) || theme.colors.primaryLight,
    secondary: pb.secondary && lookup.get(pb.secondary) || theme.colors.secondary || (theme.mode === "dark" ? "#334155" : "#e2e8f0"),
    secondaryHover: pb.secondaryHover && lookup.get(pb.secondaryHover) || theme.colors.secondaryHover || (theme.mode === "dark" ? "#475569" : "#cbd5e1"),
    secondaryLight: pb.secondaryLight && lookup.get(pb.secondaryLight) || theme.colors.secondaryLight || (theme.mode === "dark" ? "#1e293b" : "#f8fafc"),
    bgPrimary: pb.bgPrimary && lookup.get(pb.bgPrimary) || theme.colors.bgPrimary,
    bgSecondary: pb.bgSecondary && lookup.get(pb.bgSecondary) || theme.colors.bgSecondary,
    textPrimary: pb.textPrimary && lookup.get(pb.textPrimary) || theme.colors.textPrimary,
    textSecondary: pb.textSecondary && lookup.get(pb.textSecondary) || theme.colors.textSecondary,
    textMuted: pb.textMuted && lookup.get(pb.textMuted) || theme.colors.textMuted,
    borderSubtle: pb.borderSubtle && lookup.get(pb.borderSubtle) || theme.colors.borderSubtle,
    borderStrong: pb.borderStrong && lookup.get(pb.borderStrong) || theme.colors.borderStrong,
    statusSuccess: pb.statusSuccess && lookup.get(pb.statusSuccess) || theme.colors.statusSuccess,
    statusDanger: pb.statusDanger && lookup.get(pb.statusDanger) || theme.colors.statusDanger,
    statusWarning: pb.statusWarning && lookup.get(pb.statusWarning) || theme.colors.statusWarning
  };
}
function studioThemeToThemeConfig(st, palettes) {
  const resolvedColors = palettes ? resolveThemeColors(st, palettes) : st.colors;
  const fontSansToken = palettes?.find((p) => p.id === "--atom-font-sans")?.value;
  return {
    color: { ...resolvedColors },
    borderRadius: st.borderRadius,
    typography: {
      ...DEFAULT_THEME_CONFIG.typography,
      fontFamily: fontSansToken || st.fontFamily || DEFAULT_THEME_CONFIG.typography.fontFamily
    },
    buttonSpacing: {
      paddingY: "8px",
      paddingX: "16px"
    }
  };
}
var Button = React34__default.default.forwardRef(
  ({
    variant = "primary",
    variable,
    status = "default",
    componentType,
    size = "md",
    loading = false,
    isIconOnly = false,
    paddingX,
    paddingY,
    disabled,
    className = "",
    style,
    children,
    ...props
  }, ref) => {
    const activeVariable = variable || (variant === "danger" ? "destructive" : variant);
    const normalizedVariant = activeVariable === "danger" ? "destructive" : activeVariable;
    const variantClass = normalizedVariant === "primary" ? "atom-btn-primary" : `atom-btn-${normalizedVariant}`;
    const dangerClass = activeVariable === "danger" || activeVariable === "destructive" ? "atom-btn-danger" : "";
    const variableClass = `atom-button--${activeVariable}`;
    const typeClass = componentType ? `atom-btn--type-${componentType}` : "";
    const statusClass = status && status !== "default" ? `atom-status--${status}` : "";
    const sizeClass = size === "sm" ? "text-xs px-2.5 py-1.5" : size === "lg" ? "text-base px-5 py-3" : "";
    const iconClass = isIconOnly ? "p-2 aspect-square inline-flex items-center justify-center" : "";
    const isActuallyDisabled = disabled || status === "disabled" || loading || status === "loading";
    const isActuallyLoading = loading || status === "loading";
    const customStyle = {
      ...style,
      ...paddingX ? { paddingLeft: paddingX, paddingRight: paddingX } : {},
      ...paddingY ? { paddingTop: paddingY, paddingBottom: paddingY } : {}
    };
    const alignClass = className.includes("justify-start") || className.includes("text-left") ? "atom-btn--left" : className.includes("justify-between") ? "atom-btn--between" : "";
    return /* @__PURE__ */ React34__default.default.createElement(
      "button",
      {
        ref,
        "data-component": "button",
        "data-variable": activeVariable,
        "data-status": status,
        "data-type": componentType,
        disabled: isActuallyDisabled,
        "aria-disabled": isActuallyDisabled,
        "aria-busy": isActuallyLoading,
        className: `atom-btn ${typeClass} ${variantClass} ${dangerClass} ${variableClass} ${statusClass} ${sizeClass} ${iconClass} ${alignClass} ${className}`,
        style: customStyle,
        ...props
      },
      isActuallyLoading && /* @__PURE__ */ React34__default.default.createElement("svg", { className: "animate-spin -ml-1 mr-2 h-4 w-4 shrink-0", fill: "none", viewBox: "0 0 24 24" }, /* @__PURE__ */ React34__default.default.createElement("circle", { className: "opacity-25", cx: "12", cy: "12", r: "10", stroke: "currentColor", strokeWidth: "4" }), /* @__PURE__ */ React34__default.default.createElement("path", { className: "opacity-75", fill: "currentColor", d: "M4 12a8 8 0 018-8v8H4z" })),
      children
    );
  }
);
Button.displayName = "Button";
var Input = React34__default.default.forwardRef(
  ({ label, error, helperText, variable = "standard", status = "default", componentType, leftIcon, rightIcon, className = "", id, disabled, style, ...props }, ref) => {
    const inputId = id || React34__default.default.useId();
    const isActuallyDisabled = disabled || status === "disabled" || status === "loading";
    const statusClass = status && status !== "default" ? `atom-status--${status}` : "";
    const plMatch = className.match(/\bpl-([0-9]+)\b/);
    const prMatch = className.match(/\bpr-([0-9]+)\b/);
    const computedPaddingLeft = leftIcon ? "2.25rem" : plMatch ? `${Number(plMatch[1]) * 0.25}rem` : void 0;
    const computedPaddingRight = rightIcon ? "2.25rem" : prMatch ? `${Number(prMatch[1]) * 0.25}rem` : void 0;
    return /* @__PURE__ */ React34__default.default.createElement("div", { className: "w-full flex flex-col gap-1.5" }, label && /* @__PURE__ */ React34__default.default.createElement("label", { htmlFor: inputId, className: "text-sm font-medium text-[var(--atom-text-primary)]" }, label), /* @__PURE__ */ React34__default.default.createElement("div", { className: "relative w-full" }, leftIcon && /* @__PURE__ */ React34__default.default.createElement("div", { className: "absolute left-2.5 top-1/2 -translate-y-1/2 text-(--text-muted) pointer-events-none z-10 flex items-center justify-center" }, leftIcon), /* @__PURE__ */ React34__default.default.createElement(
      "input",
      {
        ref,
        id: inputId,
        "data-component": "input",
        "data-variable": variable,
        "data-status": status,
        "data-type": componentType,
        disabled: isActuallyDisabled,
        "aria-disabled": isActuallyDisabled,
        "aria-invalid": !!error || variable === "error",
        style: {
          ...computedPaddingLeft ? { paddingLeft: computedPaddingLeft } : {},
          ...computedPaddingRight ? { paddingRight: computedPaddingRight } : {},
          ...style
        },
        className: `atom-input ${error ? "atom-input-error" : ""} atom-input--${variable} ${statusClass} ${leftIcon ? "!pl-9" : ""} ${className}`,
        ...props
      }
    ), rightIcon && /* @__PURE__ */ React34__default.default.createElement("div", { className: "absolute right-2.5 top-1/2 -translate-y-1/2 text-(--text-muted) z-10 flex items-center justify-center" }, rightIcon)), error ? /* @__PURE__ */ React34__default.default.createElement("span", { className: "text-xs text-[var(--atom-destructive,#dc2626)]" }, error) : helperText ? /* @__PURE__ */ React34__default.default.createElement("span", { className: "text-xs text-[var(--atom-text-secondary,#8b95a1)]" }, helperText) : null);
  }
);
Input.displayName = "Input";
var Card = React34__default.default.forwardRef(
  ({ interactive = false, variable = "elevated", className = "", children, ...props }, ref) => {
    return /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        ref,
        "data-component": "card",
        "data-variable": variable,
        className: `atom-card ${interactive ? "atom-card-interactive cursor-pointer" : ""} atom-card--${variable} ${className}`,
        ...props
      },
      children
    );
  }
);
Card.displayName = "Card";
var Badge = React34__default.default.forwardRef(
  ({ variant = "neutral", variable, status = "default", componentType, className = "", children, ...props }, ref) => {
    const activeVariable = variable || variant;
    const statusClass = status && status !== "default" ? `atom-status--${status}` : "";
    return /* @__PURE__ */ React34__default.default.createElement(
      "span",
      {
        ref,
        "data-component": "badge",
        "data-variable": activeVariable,
        "data-status": status,
        "data-type": componentType,
        className: `atom-badge atom-badge-${variant} atom-badge--${activeVariable} ${statusClass} ${className}`,
        ...props
      },
      children
    );
  }
);
Badge.displayName = "Badge";
var MODAL_SIZE_MAP = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
  "2xl": "max-w-5xl"
};
var Modal = ({
  isOpen,
  onClose,
  title,
  size = "md",
  className = "",
  children
}) => {
  React34.useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);
  if (!isOpen) return null;
  return /* @__PURE__ */ React34__default.default.createElement(
    "div",
    {
      role: "dialog",
      "aria-modal": "true",
      className: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm",
      onClick: onClose
    },
    /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        className: `atom-card w-full ${MODAL_SIZE_MAP[size]} p-6 bg-[var(--atom-bg-surface)] rounded-[var(--atom-radius-lg)] shadow-2xl relative animate-in fade-in zoom-in-95 duration-150 ${className}`.trim(),
        onClick: (e) => e.stopPropagation()
      },
      title && /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex items-center justify-between pb-4 border-b border-[var(--atom-border-subtle)]" }, /* @__PURE__ */ React34__default.default.createElement("h3", { className: "text-lg font-bold text-[var(--atom-text-primary)]" }, title), /* @__PURE__ */ React34__default.default.createElement(
        Button,
        {
          variant: "ghost",
          size: "sm",
          isIconOnly: true,
          onClick: onClose,
          "aria-label": "\uB2EB\uAE30",
          className: "text-[var(--atom-text-secondary)] hover:text-[var(--atom-text-primary)] text-base leading-none"
        },
        "\u2715"
      )),
      /* @__PURE__ */ React34__default.default.createElement("div", { className: "py-4" }, children)
    )
  );
};
var Calendar = ({ selected, onSelect, className = "" }) => {
  const [currentDate, setCurrentDate] = React34.useState(selected || /* @__PURE__ */ new Date());
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const handlePrevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const handleNextMonth = () => setCurrentDate(new Date(year, month + 1, 1));
  const days = [];
  for (let i = 0; i < firstDay; i++) {
    days.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(new Date(year, month, i));
  }
  const isSelected = (d) => {
    if (!d || !selected) return false;
    return d.getFullYear() === selected.getFullYear() && d.getMonth() === selected.getMonth() && d.getDate() === selected.getDate();
  };
  return /* @__PURE__ */ React34__default.default.createElement("div", { className: `atom-calendar ${className}` }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "atom-calendar-header" }, /* @__PURE__ */ React34__default.default.createElement("button", { type: "button", onClick: handlePrevMonth, className: "atom-calendar-nav-btn", "aria-label": "\uC774\uC804 \uB2EC" }, "<"), /* @__PURE__ */ React34__default.default.createElement("span", { className: "atom-calendar-title" }, year, "\uB144 ", month + 1, "\uC6D4"), /* @__PURE__ */ React34__default.default.createElement("button", { type: "button", onClick: handleNextMonth, className: "atom-calendar-nav-btn", "aria-label": "\uB2E4\uC74C \uB2EC" }, ">")), /* @__PURE__ */ React34__default.default.createElement("div", { className: "atom-calendar-grid" }, ["\uC77C", "\uC6D4", "\uD654", "\uC218", "\uBAA9", "\uAE08", "\uD1A0"].map((w) => /* @__PURE__ */ React34__default.default.createElement("div", { key: w, className: "atom-calendar-weekday" }, w)), days.map(
    (d, idx) => d ? /* @__PURE__ */ React34__default.default.createElement(
      "button",
      {
        key: idx,
        type: "button",
        onClick: () => onSelect?.(d),
        className: `atom-calendar-day ${isSelected(d) ? "atom-calendar-day-selected" : ""}`
      },
      d.getDate()
    ) : /* @__PURE__ */ React34__default.default.createElement("div", { key: idx })
  )));
};
var Select = ({
  options,
  value,
  onChange,
  placeholder = "\uC120\uD0DD\uD558\uC138\uC694",
  className = ""
}) => {
  const [isOpen, setIsOpen] = React34.useState(false);
  const containerRef = React34.useRef(null);
  const selectedOption = options.find((opt) => opt.value === value);
  React34.useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  return /* @__PURE__ */ React34__default.default.createElement("div", { ref: containerRef, className: `atom-select ${className}` }, /* @__PURE__ */ React34__default.default.createElement(
    "button",
    {
      type: "button",
      className: "atom-select-trigger",
      onClick: () => setIsOpen(!isOpen),
      "aria-haspopup": "listbox",
      "aria-expanded": isOpen
    },
    /* @__PURE__ */ React34__default.default.createElement("span", null, selectedOption ? selectedOption.label : placeholder),
    /* @__PURE__ */ React34__default.default.createElement("span", { className: "atom-select-arrow", style: { transform: isOpen ? "rotate(180deg)" : "none" } }, "\u25BC")
  ), isOpen && /* @__PURE__ */ React34__default.default.createElement("ul", { className: "atom-select-menu", role: "listbox" }, options.map((opt) => /* @__PURE__ */ React34__default.default.createElement(
    "li",
    {
      key: opt.value,
      className: "atom-select-option",
      role: "option",
      "aria-selected": opt.value === value,
      onClick: () => {
        onChange?.(opt.value);
        setIsOpen(false);
      }
    },
    opt.label
  ))));
};
var NativeSelect = React34__default.default.forwardRef(
  ({ className = "", children, ...props }, ref) => {
    return /* @__PURE__ */ React34__default.default.createElement(
      "select",
      {
        ref,
        className: ["w-full text-xs p-2 rounded-(--radius-sm) border border-(--border-subtle) bg-(--bg-primary) text-(--text-primary) cursor-pointer focus:outline-none focus:border-(--accent-primary) focus:ring-1 focus:ring-(--accent-primary) transition", className].filter(Boolean).join(" "),
        ...props
      },
      children
    );
  }
);
NativeSelect.displayName = "NativeSelect";
var Accordion = ({ items, type = "single", className = "" }) => {
  const [openIds, setOpenIds] = React34.useState([]);
  const toggle = (id) => {
    if (type === "single") {
      setOpenIds(openIds.includes(id) ? [] : [id]);
    } else {
      setOpenIds(openIds.includes(id) ? openIds.filter((item) => item !== id) : [...openIds, id]);
    }
  };
  return /* @__PURE__ */ React34__default.default.createElement("div", { className: `atom-accordion ${className}` }, items.map((item) => {
    const isOpen = openIds.includes(item.id);
    return /* @__PURE__ */ React34__default.default.createElement("div", { key: item.id, className: "atom-accordion-item" }, /* @__PURE__ */ React34__default.default.createElement(
      "button",
      {
        type: "button",
        className: "atom-accordion-trigger",
        onClick: () => toggle(item.id),
        "aria-expanded": isOpen
      },
      /* @__PURE__ */ React34__default.default.createElement("span", null, item.title),
      /* @__PURE__ */ React34__default.default.createElement("span", { className: "atom-accordion-icon", style: { transform: isOpen ? "rotate(180deg)" : "none" } }, "\u25BE")
    ), isOpen && /* @__PURE__ */ React34__default.default.createElement("div", { className: "atom-accordion-content" }, item.content));
  }));
};
var Tooltip = ({ content, children, position = "top", className = "" }) => {
  const [isVisible, setIsVisible] = React34.useState(false);
  return /* @__PURE__ */ React34__default.default.createElement(
    "div",
    {
      className: `atom-tooltip-wrapper ${className}`,
      onMouseEnter: () => setIsVisible(true),
      onMouseLeave: () => setIsVisible(false),
      onFocus: () => setIsVisible(true),
      onBlur: () => setIsVisible(false)
    },
    children,
    isVisible && /* @__PURE__ */ React34__default.default.createElement("div", { className: `atom-tooltip-bubble atom-tooltip-${position}`, role: "tooltip" }, content)
  );
};
var Pagination = ({
  currentPage,
  totalPages,
  onPageChange,
  className = ""
}) => {
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  return /* @__PURE__ */ React34__default.default.createElement("nav", { className: `atom-pagination ${className}`, "aria-label": "\uD398\uC774\uC9C0 \uB124\uBE44\uAC8C\uC774\uC158" }, /* @__PURE__ */ React34__default.default.createElement(
    "button",
    {
      type: "button",
      disabled: currentPage <= 1,
      onClick: () => onPageChange?.(currentPage - 1),
      className: "atom-pagination-btn"
    },
    "< \uC774\uC804"
  ), pages.map((p) => /* @__PURE__ */ React34__default.default.createElement(
    "button",
    {
      key: p,
      type: "button",
      onClick: () => onPageChange?.(p),
      className: `atom-pagination-btn ${p === currentPage ? "atom-pagination-active" : ""}`,
      "aria-current": p === currentPage ? "page" : void 0
    },
    p
  )), /* @__PURE__ */ React34__default.default.createElement(
    "button",
    {
      type: "button",
      disabled: currentPage >= totalPages,
      onClick: () => onPageChange?.(currentPage + 1),
      className: "atom-pagination-btn"
    },
    "\uB2E4\uC74C >"
  ));
};
var RadioGroup = ({
  name = "atom-radio-group",
  value,
  options,
  onChange,
  className = ""
}) => {
  return /* @__PURE__ */ React34__default.default.createElement("div", { className: `atom-radio-group ${className}`, role: "radiogroup" }, options.map((opt) => /* @__PURE__ */ React34__default.default.createElement("label", { key: opt.value, className: "atom-radio-label" }, /* @__PURE__ */ React34__default.default.createElement(
    "input",
    {
      type: "radio",
      name,
      value: opt.value,
      checked: value === opt.value,
      onChange: () => onChange?.(opt.value),
      className: "atom-radio"
    }
  ), /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex flex-col" }, /* @__PURE__ */ React34__default.default.createElement("span", { className: "font-semibold" }, opt.label), opt.description && /* @__PURE__ */ React34__default.default.createElement("span", { className: "text-xs text-(--text-secondary)" }, opt.description)))));
};
var Slider = ({
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  className = ""
}) => {
  return /* @__PURE__ */ React34__default.default.createElement("div", { className: `atom-slider ${className}` }, /* @__PURE__ */ React34__default.default.createElement(
    "input",
    {
      type: "range",
      min,
      max,
      step,
      value,
      onChange: (e) => onChange?.(Number(e.target.value)),
      className: "atom-slider-input"
    }
  ));
};
var Avatar = ({
  src,
  alt = "Avatar",
  fallback,
  size = "md",
  status,
  className = ""
}) => {
  const [hasError, setHasError] = React34.useState(!src);
  return /* @__PURE__ */ React34__default.default.createElement("div", { className: `atom-avatar atom-avatar-${size} ${className}` }, src && !hasError ? /* @__PURE__ */ React34__default.default.createElement("img", { src, alt, onError: () => setHasError(true), className: "atom-avatar-img" }) : /* @__PURE__ */ React34__default.default.createElement("span", { className: "atom-avatar-fallback" }, fallback || alt.slice(0, 2).toUpperCase()), status && /* @__PURE__ */ React34__default.default.createElement("span", { className: `atom-avatar-status atom-avatar-status-${status}` }));
};
var Progress = ({
  value,
  max = 100,
  variant = "primary",
  className = ""
}) => {
  const percent = Math.min(100, Math.max(0, value / max * 100));
  return /* @__PURE__ */ React34__default.default.createElement(
    "div",
    {
      className: `atom-progress ${className}`,
      role: "progressbar",
      "aria-valuenow": value,
      "aria-valuemin": 0,
      "aria-valuemax": max
    },
    /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        className: `atom-progress-bar atom-progress-${variant}`,
        style: { width: `${percent}%` }
      }
    )
  );
};
var Skeleton = ({
  width = "100%",
  height = "1rem",
  circle = false,
  className = ""
}) => {
  return /* @__PURE__ */ React34__default.default.createElement(
    "div",
    {
      className: `atom-skeleton ${circle ? "!rounded-full" : ""} ${className}`,
      style: {
        width: typeof width === "number" ? `${width}px` : width,
        height: typeof height === "number" ? `${height}px` : height
      }
    }
  );
};
var Breadcrumb = ({
  items,
  separator = "/",
  className = ""
}) => {
  return /* @__PURE__ */ React34__default.default.createElement("nav", { className: `atom-breadcrumb ${className}`, "aria-label": "Breadcrumb" }, /* @__PURE__ */ React34__default.default.createElement("ol", { className: "atom-breadcrumb-list" }, items.map((item, idx) => {
    const isLast = idx === items.length - 1;
    return /* @__PURE__ */ React34__default.default.createElement(React34__default.default.Fragment, { key: idx }, /* @__PURE__ */ React34__default.default.createElement("li", { className: `atom-breadcrumb-item ${isLast ? "atom-breadcrumb-current" : ""}` }, isLast || !item.href ? /* @__PURE__ */ React34__default.default.createElement("span", { "aria-current": isLast ? "page" : void 0 }, item.label) : /* @__PURE__ */ React34__default.default.createElement("a", { href: item.href }, item.label)), !isLast && /* @__PURE__ */ React34__default.default.createElement("li", { className: "atom-breadcrumb-separator" }, separator));
  })));
};
var Separator = ({
  orientation = "horizontal",
  label,
  className = ""
}) => {
  if (label && orientation === "horizontal") {
    return /* @__PURE__ */ React34__default.default.createElement("div", { className: `atom-separator-with-label ${className}` }, /* @__PURE__ */ React34__default.default.createElement("span", null, label));
  }
  return /* @__PURE__ */ React34__default.default.createElement(
    "div",
    {
      role: "separator",
      "aria-orientation": orientation,
      className: `atom-separator atom-separator-${orientation} ${className}`
    }
  );
};
var Textarea = React34__default.default.forwardRef(
  ({ maxLength, label, value, className = "", ...props }, ref) => {
    const currentLength = typeof value === "string" ? value.length : 0;
    return /* @__PURE__ */ React34__default.default.createElement("div", { className: "atom-textarea-group" }, label && /* @__PURE__ */ React34__default.default.createElement("label", { className: "text-xs font-semibold text-(--text-secondary) dark:text-(--text-muted)" }, label), /* @__PURE__ */ React34__default.default.createElement("textarea", { ref, value, maxLength, className: `atom-textarea ${className}`, ...props }), maxLength && /* @__PURE__ */ React34__default.default.createElement("div", { className: "atom-textarea-counter" }, currentLength, " / ", maxLength, "\uC790"));
  }
);
Textarea.displayName = "Textarea";
var Tree = ({
  data,
  selectedId,
  onSelect,
  defaultExpandedIds = [],
  className = ""
}) => {
  const [expandedIds, setExpandedIds] = React34.useState(defaultExpandedIds);
  const [internalSelectedId, setInternalSelectedId] = React34.useState(selectedId);
  const activeSelectedId = selectedId !== void 0 ? selectedId : internalSelectedId;
  const toggleExpand = (id, e) => {
    e.stopPropagation();
    setExpandedIds(
      (prev) => prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };
  const handleSelect = (node) => {
    if (node.disabled) return;
    setInternalSelectedId(node.id);
    if (onSelect) {
      onSelect(node);
    }
  };
  const renderNodes = (nodes) => {
    return /* @__PURE__ */ React34__default.default.createElement("ul", { className: "atom-tree-list", role: "group" }, nodes.map((node) => {
      const hasChildren = Boolean(node.children && node.children.length > 0);
      const isExpanded = expandedIds.includes(node.id);
      const isSelected = activeSelectedId === node.id;
      return /* @__PURE__ */ React34__default.default.createElement(
        "li",
        {
          key: node.id,
          className: "atom-tree-item",
          role: "treeitem",
          "aria-expanded": hasChildren ? isExpanded : void 0,
          "aria-selected": isSelected,
          "aria-disabled": node.disabled
        },
        /* @__PURE__ */ React34__default.default.createElement(
          "div",
          {
            className: `atom-tree-node ${isSelected ? "is-selected" : ""} ${node.disabled ? "is-disabled" : ""}`,
            onClick: () => {
              if (hasChildren && !isExpanded) {
                setExpandedIds((prev) => [...prev, node.id]);
              }
              handleSelect(node);
            },
            tabIndex: node.disabled ? -1 : 0,
            onKeyDown: (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                if (hasChildren) {
                  setExpandedIds(
                    (prev) => prev.includes(node.id) ? prev.filter((item) => item !== node.id) : [...prev, node.id]
                  );
                }
                handleSelect(node);
              }
            }
          },
          hasChildren ? /* @__PURE__ */ React34__default.default.createElement(
            "button",
            {
              type: "button",
              className: `atom-tree-toggle ${isExpanded ? "is-expanded" : ""}`,
              onClick: (e) => toggleExpand(node.id, e),
              "aria-label": isExpanded ? "\uC811\uAE30" : "\uD3BC\uCE58\uAE30",
              tabIndex: -1
            },
            "\u25B6"
          ) : /* @__PURE__ */ React34__default.default.createElement("span", { className: "atom-tree-toggle-spacer", "aria-hidden": "true" }),
          node.icon && /* @__PURE__ */ React34__default.default.createElement("span", { className: "atom-tree-icon" }, node.icon),
          /* @__PURE__ */ React34__default.default.createElement("span", { className: "atom-tree-label" }, node.label)
        ),
        hasChildren && isExpanded && /* @__PURE__ */ React34__default.default.createElement("div", { className: "atom-tree-children" }, renderNodes(node.children))
      );
    }));
  };
  return /* @__PURE__ */ React34__default.default.createElement("div", { className: `atom-tree ${className}`, role: "tree" }, renderNodes(data));
};
var Table = React34__default.default.forwardRef(
  ({ className = "", children, ...props }, ref) => /* @__PURE__ */ React34__default.default.createElement("div", { className: "w-full overflow-auto rounded-(--radius) border border-(--border-subtle)" }, /* @__PURE__ */ React34__default.default.createElement(
    "table",
    {
      ref,
      className: `w-full caption-bottom text-sm text-left ${className}`,
      ...props
    },
    children
  ))
);
Table.displayName = "Table";
var TableHeader = React34__default.default.forwardRef(({ className = "", children, ...props }, ref) => /* @__PURE__ */ React34__default.default.createElement(
  "thead",
  {
    ref,
    className: `bg-(--bg-secondary)/60 border-b border-(--border-subtle) font-semibold text-(--text-secondary) ${className}`,
    ...props
  },
  children
));
TableHeader.displayName = "TableHeader";
var TableBody = React34__default.default.forwardRef(({ className = "", children, ...props }, ref) => /* @__PURE__ */ React34__default.default.createElement(
  "tbody",
  {
    ref,
    className: `divide-y divide-(--border-subtle) bg-(--bg-primary) ${className}`,
    ...props
  },
  children
));
TableBody.displayName = "TableBody";
var TableRow = React34__default.default.forwardRef(({ className = "", children, ...props }, ref) => /* @__PURE__ */ React34__default.default.createElement(
  "tr",
  {
    ref,
    className: `hover:bg-(--bg-secondary)/40 transition-colors ${className}`,
    ...props
  },
  children
));
TableRow.displayName = "TableRow";
var TableHead = React34__default.default.forwardRef(({ className = "", children, ...props }, ref) => /* @__PURE__ */ React34__default.default.createElement(
  "th",
  {
    ref,
    className: `p-3 text-left font-medium text-(--text-secondary) ${className}`,
    ...props
  },
  children
));
TableHead.displayName = "TableHead";
var TableCell = React34__default.default.forwardRef(({ className = "", children, ...props }, ref) => /* @__PURE__ */ React34__default.default.createElement(
  "td",
  {
    ref,
    className: `p-3 text-(--text-primary) align-middle ${className}`,
    ...props
  },
  children
));
TableCell.displayName = "TableCell";
var TabsList = React34__default.default.forwardRef(
  ({ className = "", children, ...props }, ref) => /* @__PURE__ */ React34__default.default.createElement(
    "div",
    {
      ref,
      className: `inline-flex items-center p-1 rounded-(--radius) bg-(--bg-secondary) text-sm border border-(--border-subtle) ${className}`,
      ...props
    },
    children
  )
);
TabsList.displayName = "TabsList";
var TabsTrigger = React34__default.default.forwardRef(
  ({ active = false, className = "", children, ...props }, ref) => /* @__PURE__ */ React34__default.default.createElement(
    "button",
    {
      ref,
      type: "button",
      className: `px-3 py-1.5 rounded-(--radius-sm) font-medium text-sm transition-colors ${active ? "bg-(--bg-primary) text-(--text-primary) shadow-xs font-semibold" : "text-(--text-secondary) hover:text-(--text-primary)"} ${className}`,
      ...props
    },
    children
  )
);
TabsTrigger.displayName = "TabsTrigger";
var TabsContent = React34__default.default.forwardRef(
  ({ active = false, className = "", children, ...props }, ref) => {
    if (!active) return null;
    return /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        ref,
        className: `p-4 rounded-(--radius) bg-(--bg-primary) border border-(--border-subtle) text-sm leading-relaxed ${className}`,
        ...props
      },
      children
    );
  }
);
TabsContent.displayName = "TabsContent";
var Switch = ({
  checked,
  onCheckedChange,
  disabled = false,
  className = "",
  id
}) => {
  return /* @__PURE__ */ React34__default.default.createElement(
    "button",
    {
      id,
      type: "button",
      role: "switch",
      "aria-checked": checked,
      disabled,
      onClick: () => onCheckedChange?.(!checked),
      className: `relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none disabled:opacity-40 disabled:cursor-not-allowed ${checked ? "bg-(--accent-primary)" : "bg-(--bg-secondary) border-(--border-subtle)"} ${className}`
    },
    /* @__PURE__ */ React34__default.default.createElement(
      "span",
      {
        className: `pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${checked ? "translate-x-4" : "translate-x-0"}`
      }
    )
  );
};
var SIZE_MAP = {
  sm: "max-w-(--atom-container-sm,640px)",
  md: "max-w-(--atom-container-md,768px)",
  lg: "max-w-(--atom-container-lg,1024px)",
  xl: "max-w-(--atom-container-xl,1280px)",
  "2xl": "max-w-(--atom-container-2xl,1536px)",
  full: "max-w-full"
};
var Container = ({
  size = "xl",
  gutters = true,
  center = true,
  as: Component = "div",
  className = "",
  children,
  ...props
}) => {
  const sizeClass = SIZE_MAP[size] || SIZE_MAP.xl;
  const gutterClass = gutters ? "px-[var(--atom-layout-gutter,16px)] sm:px-[var(--atom-layout-gutter-lg,24px)]" : "";
  const centerClass = center ? "mx-auto" : "";
  return /* @__PURE__ */ React34__default.default.createElement(
    Component,
    {
      className: `w-full ${sizeClass} ${gutterClass} ${centerClass} ${className}`.trim(),
      ...props
    },
    children
  );
};
Container.displayName = "Container";
var SIDEBAR_WIDTH_MAP = {
  sm: "w-48 lg:w-56",
  md: "w-60 lg:w-64",
  lg: "w-72 lg:w-80"
};
var STACK_GAP_MAP = {
  "1": "gap-[var(--atom-space-1,4px)]",
  "2": "gap-[var(--atom-space-2,8px)]",
  "3": "gap-[var(--atom-space-3,12px)]",
  "4": "gap-[var(--atom-space-4,16px)]",
  "6": "gap-[var(--atom-space-6,24px)]",
  "8": "gap-[var(--atom-space-8,32px)]",
  "12": "gap-[var(--atom-space-12,48px)]"
};
var STACK_ALIGN_MAP = {
  start: "items-start",
  center: "items-center",
  end: "items-end",
  stretch: "items-stretch"
};
var STACK_JUSTIFY_MAP = {
  start: "justify-start",
  center: "justify-center",
  end: "justify-end",
  between: "justify-between",
  around: "justify-around"
};
var GRID_COLS_MAP = {
  1: "grid-cols-1",
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
  6: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6",
  12: "grid-cols-12"
};
var SECTION_SPACING_MAP = {
  none: "",
  sm: "py-[var(--atom-space-4,16px)] sm:py-[var(--atom-space-6,24px)]",
  md: "py-[var(--atom-space-8,32px)] sm:py-[var(--atom-space-12,48px)]",
  lg: "py-[var(--atom-space-12,48px)] sm:py-[var(--atom-space-16,64px)]"
};
var LayoutHeader = ({
  sticky = true,
  className = "",
  children,
  ...props
}) => /* @__PURE__ */ React34__default.default.createElement(
  "header",
  {
    className: `${sticky ? "sticky top-0 z-40 backdrop-blur-md bg-(--bg-primary)/90" : ""} border-b border-(--border-subtle) transition-colors ${className}`.trim(),
    ...props
  },
  children
);
var LayoutSidebar = ({
  width = "md",
  className = "",
  children,
  ...props
}) => /* @__PURE__ */ React34__default.default.createElement(
  "aside",
  {
    className: `shrink-0 border-r border-(--border-subtle) bg-(--bg-primary) transition-colors ${SIDEBAR_WIDTH_MAP[width]} ${className}`.trim(),
    ...props
  },
  children
);
var LayoutContent = ({
  className = "",
  children,
  ...props
}) => /* @__PURE__ */ React34__default.default.createElement("main", { className: `flex-1 w-full transition-colors ${className}`.trim(), ...props }, children);
var LayoutFooter = ({
  className = "",
  children,
  ...props
}) => /* @__PURE__ */ React34__default.default.createElement(
  "footer",
  {
    className: `border-t border-(--border-subtle) bg-(--bg-primary) transition-colors ${className}`.trim(),
    ...props
  },
  children
);
var Stack = ({
  direction = "vertical",
  gap = "4",
  align = "stretch",
  justify = "start",
  wrap = false,
  className = "",
  children,
  ...props
}) => {
  const dirClass = direction === "horizontal" ? "flex flex-row" : "flex flex-col";
  const gapClass = STACK_GAP_MAP[gap] || STACK_GAP_MAP["4"];
  const alignClass = STACK_ALIGN_MAP[align] || "";
  const justifyClass = STACK_JUSTIFY_MAP[justify] || "";
  const wrapClass = wrap ? "flex-wrap" : "flex-nowrap";
  return /* @__PURE__ */ React34__default.default.createElement(
    "div",
    {
      className: `${dirClass} ${gapClass} ${alignClass} ${justifyClass} ${wrapClass} ${className}`.trim(),
      ...props
    },
    children
  );
};
var Grid = ({
  cols = 3,
  gap = "4",
  className = "",
  children,
  ...props
}) => {
  const colsClass = GRID_COLS_MAP[cols] || GRID_COLS_MAP[3];
  const gapClass = STACK_GAP_MAP[gap] || STACK_GAP_MAP["4"];
  return /* @__PURE__ */ React34__default.default.createElement("div", { className: `grid ${colsClass} ${gapClass} ${className}`.trim(), ...props }, children);
};
var Section = ({
  spacing = "md",
  className = "",
  children,
  ...props
}) => {
  const spacingClass = SECTION_SPACING_MAP[spacing];
  return /* @__PURE__ */ React34__default.default.createElement("section", { className: `w-full ${spacingClass} ${className}`.trim(), ...props }, children);
};
var Layout = ({ as: Component = "div", className = "", children, ...props }) => {
  return /* @__PURE__ */ React34__default.default.createElement(
    Component,
    {
      className: `min-h-screen bg-(--bg-primary) text-(--text-primary) flex flex-col font-sans transition-colors ${className}`.trim(),
      ...props
    },
    children
  );
};
Layout.Header = LayoutHeader;
Layout.Sidebar = LayoutSidebar;
Layout.Content = LayoutContent;
Layout.Footer = LayoutFooter;
Layout.Stack = Stack;
Layout.Grid = Grid;
Layout.Section = Section;
Layout.displayName = "Layout";
var Navbar = React34__default.default.forwardRef(
  ({
    sticky = false,
    bordered = true,
    blur = true,
    variable = "default",
    innerClassName = "h-14",
    className = "",
    mobileMenu,
    children,
    ...props
  }, ref) => {
    return /* @__PURE__ */ React34__default.default.createElement(
      "header",
      {
        ref,
        "data-component": "navbar",
        "data-variable": variable,
        className: `atom-navbar atom-navbar--${variable} ${sticky ? "sticky top-0 z-40" : "relative"} ${bordered ? "border-b border-(--border-subtle)" : ""} ${blur ? "backdrop-blur-md bg-(--bg-primary)/95" : "bg-(--bg-primary)"} w-full transition-colors ${className}`,
        ...props
      },
      /* @__PURE__ */ React34__default.default.createElement("div", { className: `max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4 ${innerClassName}` }, children),
      mobileMenu
    );
  }
);
Navbar.displayName = "Navbar";
var NavbarBrand = React34__default.default.forwardRef(
  ({ href, className = "", children, ...props }, ref) => {
    const content = /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        ref,
        className: `flex items-center gap-2.5 font-bold text-base text-(--text-primary) tracking-tight select-none cursor-pointer ${className}`,
        ...props
      },
      children
    );
    if (href) {
      return /* @__PURE__ */ React34__default.default.createElement("a", { href, className: "no-underline" }, content);
    }
    return content;
  }
);
NavbarBrand.displayName = "NavbarBrand";
var NavbarNav = React34__default.default.forwardRef(
  ({ className = "", children, ...props }, ref) => {
    return /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        ref,
        className: `hidden lg:flex items-center gap-1 text-sm font-medium shrink-0 ${className}`,
        ...props
      },
      children
    );
  }
);
NavbarNav.displayName = "NavbarNav";
var NavbarLink = React34__default.default.forwardRef(
  ({ active = false, className = "", children, ...props }, ref) => {
    return /* @__PURE__ */ React34__default.default.createElement(
      "a",
      {
        ref,
        className: `px-3 py-1.5 rounded-(--radius-sm) transition-colors text-sm font-medium ${active ? "text-(--atom-color-primary,var(--accent-primary)) font-semibold bg-(--atom-color-primary-subtle,rgba(49,130,246,0.1))" : "text-(--text-secondary) hover:text-(--text-primary) hover:bg-(--bg-secondary)"} ${className}`,
        ...props
      },
      children
    );
  }
);
NavbarLink.displayName = "NavbarLink";
var NavbarActions = React34__default.default.forwardRef(
  ({ className = "", children, ...props }, ref) => {
    return /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        ref,
        className: `flex items-center gap-2 sm:gap-3 ${className}`,
        ...props
      },
      children
    );
  }
);
NavbarActions.displayName = "NavbarActions";
var NavbarToggle = React34__default.default.forwardRef(
  ({ isOpen = false, onToggle, className = "", ...props }, ref) => {
    return /* @__PURE__ */ React34__default.default.createElement(
      "button",
      {
        ref,
        type: "button",
        onClick: onToggle,
        "aria-label": "Toggle navigation menu",
        className: `lg:hidden p-2 rounded-(--radius-sm) text-(--text-secondary) hover:text-(--text-primary) hover:bg-(--bg-secondary) transition ${className}`,
        ...props
      },
      /* @__PURE__ */ React34__default.default.createElement(
        "svg",
        {
          className: "w-5 h-5",
          fill: "none",
          stroke: "currentColor",
          viewBox: "0 0 24 24"
        },
        isOpen ? /* @__PURE__ */ React34__default.default.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: "2", d: "M6 18L18 6M6 6l12 12" }) : /* @__PURE__ */ React34__default.default.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: "2", d: "M4 6h16M4 12h16M4 18h16" })
      )
    );
  }
);
NavbarToggle.displayName = "NavbarToggle";
var NavbarMobileMenu = ({
  isOpen,
  className = "",
  children,
  ...props
}) => {
  if (!isOpen) return null;
  return /* @__PURE__ */ React34__default.default.createElement(
    "div",
    {
      "data-component": "navbar-mobile-menu",
      className: `lg:hidden border-b border-(--border-subtle) bg-(--bg-primary) px-4 py-3 space-y-3 shadow-lg ${className}`,
      ...props
    },
    children
  );
};
NavbarMobileMenu.displayName = "NavbarMobileMenu";
var Sidebar = React34__default.default.forwardRef(
  ({
    collapsed = false,
    variable = "default",
    variant,
    size = "md",
    width = "260px",
    collapsedWidth = "72px",
    className = "",
    style,
    children,
    ...props
  }, ref) => {
    const currentWidth = collapsed ? collapsedWidth : width;
    const activeVar = variant || variable;
    return /* @__PURE__ */ React34__default.default.createElement(
      "aside",
      {
        ref,
        "data-component": "sidebar",
        "data-variable": activeVar,
        "data-collapsed": collapsed,
        style: { width: currentWidth, ...style },
        className: `atom-sidebar atom-sidebar--${activeVar} shrink-0 bg-(--bg-secondary)/40 border-r border-(--border-subtle) flex flex-col h-full transition-[width] duration-200 select-none ${className}`,
        ...props
      },
      children
    );
  }
);
Sidebar.displayName = "Sidebar";
var SidebarHeader = React34__default.default.forwardRef(
  ({ className = "", children, ...props }, ref) => {
    return /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        ref,
        className: `h-16 px-4 shrink-0 flex items-center justify-between border-b border-(--border-subtle)/70 ${className}`,
        ...props
      },
      children
    );
  }
);
SidebarHeader.displayName = "SidebarHeader";
var SidebarContent = React34__default.default.forwardRef(
  ({ className = "", children, ...props }, ref) => {
    return /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        ref,
        className: `flex-1 overflow-y-auto px-3 py-4 space-y-6 ${className}`,
        ...props
      },
      children
    );
  }
);
SidebarContent.displayName = "SidebarContent";
var SidebarGroup = React34__default.default.forwardRef(
  ({ label, collapsible = false, defaultOpen = true, className = "", children, ...props }, ref) => {
    const [isOpen, setIsOpen] = React34__default.default.useState(defaultOpen);
    return /* @__PURE__ */ React34__default.default.createElement("div", { ref, "data-component": "sidebar-group", className: `space-y-1 ${className}`, ...props }, label && /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        onClick: collapsible ? () => setIsOpen(!isOpen) : void 0,
        className: `px-3 py-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-(--text-muted) truncate flex items-center justify-between ${collapsible ? "cursor-pointer select-none hover:text-(--text-primary)" : ""}`
      },
      /* @__PURE__ */ React34__default.default.createElement("span", null, label),
      collapsible && /* @__PURE__ */ React34__default.default.createElement(
        "svg",
        {
          className: `w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? "rotate-90" : ""}`,
          fill: "none",
          viewBox: "0 0 24 24",
          stroke: "currentColor",
          strokeWidth: 2
        },
        /* @__PURE__ */ React34__default.default.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", d: "M9 5l7 7-7 7" })
      )
    ), (!collapsible || isOpen) && children);
  }
);
SidebarGroup.displayName = "SidebarGroup";
var SidebarGroupLabel = React34__default.default.forwardRef(
  ({ className = "", children, ...props }, ref) => {
    return /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        ref,
        className: `px-3 py-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-(--text-muted) truncate ${className}`,
        ...props
      },
      children
    );
  }
);
SidebarGroupLabel.displayName = "SidebarGroupLabel";
var SidebarMenu = React34__default.default.forwardRef(
  ({ className = "", children, ...props }, ref) => {
    return /* @__PURE__ */ React34__default.default.createElement("ul", { ref, className: `space-y-0.5 list-none m-0 p-0 ${className}`, ...props }, children);
  }
);
SidebarMenu.displayName = "SidebarMenu";
var SidebarMenuItem = React34__default.default.forwardRef(
  ({ active = false, icon, badge, label, className = "", children, ...props }, ref) => {
    return /* @__PURE__ */ React34__default.default.createElement("li", { ref, "data-active": active, className: `list-none ${className}`, ...props }, children ? children : /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        className: `flex items-center justify-between px-3 py-2 rounded-(--radius-sm) text-xs sm:text-sm font-medium transition cursor-pointer select-none ${active ? "bg-(--accent-primary) text-(--bg-primary) font-semibold shadow-xs" : "text-(--text-secondary) hover:text-(--text-primary) hover:bg-(--bg-secondary)"}`
      },
      /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex items-center gap-2.5 min-w-0" }, icon && /* @__PURE__ */ React34__default.default.createElement("span", { className: "shrink-0 w-4 h-4 flex items-center justify-center" }, icon), /* @__PURE__ */ React34__default.default.createElement("span", { className: "truncate" }, label)),
      badge && /* @__PURE__ */ React34__default.default.createElement("span", { className: "shrink-0 ml-2" }, badge)
    ));
  }
);
SidebarMenuItem.displayName = "SidebarMenuItem";
var SidebarMenuButton = React34__default.default.forwardRef(
  ({
    active = false,
    icon,
    badge,
    collapsed = false,
    className = "",
    children,
    ...props
  }, ref) => {
    return /* @__PURE__ */ React34__default.default.createElement(
      "button",
      {
        ref,
        type: "button",
        "aria-current": active ? "page" : void 0,
        title: collapsed && typeof children === "string" ? children : void 0,
        className: `w-full flex items-center gap-3 px-3 py-2 rounded-(--radius-sm) text-xs sm:text-sm font-medium transition cursor-pointer ${collapsed ? "justify-center px-2" : "justify-between"} ${active ? "bg-(--atom-color-primary,var(--accent-primary)) text-white font-semibold shadow-xs" : "text-(--text-secondary) hover:text-(--text-primary) hover:bg-(--bg-primary)"} ${className}`,
        ...props
      },
      /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex items-center gap-2.5 min-w-0" }, icon && /* @__PURE__ */ React34__default.default.createElement("span", { className: "shrink-0 w-4 h-4 flex items-center justify-center" }, icon), !collapsed && /* @__PURE__ */ React34__default.default.createElement("span", { className: "truncate" }, children)),
      !collapsed && badge && /* @__PURE__ */ React34__default.default.createElement("span", { className: "shrink-0" }, badge)
    );
  }
);
SidebarMenuButton.displayName = "SidebarMenuButton";
var SidebarFooter = React34__default.default.forwardRef(
  ({ className = "", children, ...props }, ref) => {
    return /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        ref,
        className: `p-3 shrink-0 border-t border-(--border-subtle)/70 ${className}`,
        ...props
      },
      children
    );
  }
);
SidebarFooter.displayName = "SidebarFooter";
var SidebarToggle = React34__default.default.forwardRef(
  ({ collapsed = false, onToggle, className = "", ...props }, ref) => {
    return /* @__PURE__ */ React34__default.default.createElement(
      "button",
      {
        ref,
        type: "button",
        onClick: onToggle,
        "aria-label": collapsed ? "\uC0AC\uC774\uB4DC\uBC14 \uD3BC\uCE58\uAE30" : "\uC0AC\uC774\uB4DC\uBC14 \uC811\uAE30",
        className: `p-1.5 rounded-(--radius-sm) text-(--text-muted) hover:text-(--text-primary) hover:bg-(--bg-secondary) transition ${className}`,
        ...props
      },
      /* @__PURE__ */ React34__default.default.createElement(
        "svg",
        {
          className: `w-4 h-4 transition-transform duration-200 ${collapsed ? "rotate-180" : ""}`,
          fill: "none",
          stroke: "currentColor",
          viewBox: "0 0 24 24"
        },
        /* @__PURE__ */ React34__default.default.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: "2", d: "M11 19l-7-7 7-7m8 14l-7-7 7-7" })
      )
    );
  }
);
SidebarToggle.displayName = "SidebarToggle";
var SidebarSubMenu = ({
  label,
  icon,
  badge,
  defaultOpen = false,
  className = "",
  children,
  ...props
}) => {
  const [isOpen, setIsOpen] = React34__default.default.useState(defaultOpen);
  return /* @__PURE__ */ React34__default.default.createElement("div", { "data-component": "sidebar-sub-menu", className: `space-y-0.5 ${className}`, ...props }, /* @__PURE__ */ React34__default.default.createElement(
    "button",
    {
      type: "button",
      onClick: () => setIsOpen(!isOpen),
      "aria-expanded": isOpen,
      className: "w-full flex items-center justify-between px-3 py-2 rounded-(--radius-sm) text-xs sm:text-sm font-medium text-(--text-secondary) hover:text-(--text-primary) hover:bg-(--bg-secondary) transition cursor-pointer select-none"
    },
    /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex items-center gap-2.5 min-w-0" }, icon && /* @__PURE__ */ React34__default.default.createElement("span", { className: "shrink-0 w-4 h-4 flex items-center justify-center" }, icon), /* @__PURE__ */ React34__default.default.createElement("span", { className: "truncate" }, label)),
    /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex items-center gap-1.5 shrink-0 ml-2" }, badge && /* @__PURE__ */ React34__default.default.createElement("span", null, badge), /* @__PURE__ */ React34__default.default.createElement(
      "svg",
      {
        className: `w-3.5 h-3.5 transition-transform duration-200 text-(--text-muted) ${isOpen ? "rotate-90" : ""}`,
        fill: "none",
        viewBox: "0 0 24 24",
        stroke: "currentColor",
        strokeWidth: 2
      },
      /* @__PURE__ */ React34__default.default.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", d: "M9 5l7 7-7 7" })
    ))
  ), isOpen && /* @__PURE__ */ React34__default.default.createElement("div", { className: "pl-6 pr-1 py-0.5 space-y-0.5 border-l border-(--border-subtle) ml-4" }, children));
};
SidebarSubMenu.displayName = "SidebarSubMenu";
var SideMenu = Sidebar;
var SideMenuGroup = SidebarGroup;
var SideMenuItem = SidebarMenuItem;
var SideSubMenu = SidebarSubMenu;
var Checkbox = React34__default.default.forwardRef(
  ({ label, description, error, className = "", id, disabled, checked, onChange, ...props }, ref) => {
    const generatedId = React34__default.default.useId();
    const checkboxId = id || generatedId;
    return /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex items-start gap-2.5 select-none" }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "relative flex items-center justify-center mt-0.5" }, /* @__PURE__ */ React34__default.default.createElement(
      "input",
      {
        ref,
        id: checkboxId,
        type: "checkbox",
        checked,
        onChange,
        disabled,
        "data-component": "checkbox",
        className: ["peer appearance-none w-4 h-4 rounded-(--radius-sm) border border-(--border-strong) bg-(--bg-primary) checked:bg-(--accent-primary) checked:border-(--accent-primary) focus:outline-none focus:ring-2 focus:ring-(--accent-primary)/30 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed", className].filter(Boolean).join(" "),
        ...props
      }
    ), /* @__PURE__ */ React34__default.default.createElement(
      "svg",
      {
        className: "pointer-events-none absolute w-2.5 h-2.5 text-white opacity-0 peer-checked:opacity-100 transition-opacity",
        fill: "none",
        viewBox: "0 0 24 24",
        stroke: "currentColor",
        strokeWidth: 3
      },
      /* @__PURE__ */ React34__default.default.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", d: "M4.5 12.75l6 6 9-13.5" })
    )), (label || description || error) && /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex flex-col gap-0.5 leading-none" }, label && /* @__PURE__ */ React34__default.default.createElement(
      "label",
      {
        htmlFor: checkboxId,
        className: ["text-xs font-medium cursor-pointer", disabled ? "text-(--text-muted) cursor-not-allowed" : "text-(--text-primary)"].join(" ")
      },
      label
    ), description && /* @__PURE__ */ React34__default.default.createElement("span", { className: "text-[11px] text-(--text-secondary)" }, description), error && /* @__PURE__ */ React34__default.default.createElement("span", { className: "text-[11px] text-(--atom-color-destructive)" }, error)));
  }
);
Checkbox.displayName = "Checkbox";
var NavContext = React34__default.default.createContext({
  variant: "default",
  size: "md",
  orientation: "horizontal"
});
var Nav = React34__default.default.forwardRef(
  ({
    variant = "default",
    size = "md",
    orientation = "horizontal",
    fluid = false,
    className = "",
    children,
    ...props
  }, ref) => {
    const isPills = variant === "pills";
    const isSegmented = variant === "segmented";
    const isTabs = variant === "tabs";
    const containerStyle = isSegmented ? "p-1 rounded-(--radius) bg-(--bg-secondary)/80 border border-(--border-subtle)" : isPills ? "p-1.5 rounded-(--radius) bg-(--bg-secondary)/60 border border-(--border-subtle) flex-wrap" : isTabs ? "border-b border-(--border-subtle) gap-6" : "gap-1";
    const orientationStyle = orientation === "vertical" ? "flex-col" : "flex-row items-center";
    return /* @__PURE__ */ React34__default.default.createElement(NavContext.Provider, { value: { variant, size, orientation } }, /* @__PURE__ */ React34__default.default.createElement(
      "nav",
      {
        ref,
        "data-component": "nav",
        "data-variant": variant,
        "data-orientation": orientation,
        className: `atom-nav atom-nav--${variant} flex ${orientationStyle} ${containerStyle} ${fluid ? "w-full" : ""} ${className}`,
        ...props
      },
      children
    ));
  }
);
Nav.displayName = "Nav";
var NavItem = React34__default.default.forwardRef(
  ({ active = false, className = "", children, ...props }, ref) => {
    return /* @__PURE__ */ React34__default.default.createElement(
      "li",
      {
        ref,
        "data-component": "nav-item",
        className: `list-none inline-flex items-center relative ${className}`,
        ...props
      },
      children
    );
  }
);
NavItem.displayName = "NavItem";
var NavLink = React34__default.default.forwardRef(
  ({
    active = false,
    disabled = false,
    icon,
    badge,
    variant: overrideVariant,
    size: overrideSize,
    asButton = false,
    as = "a",
    className = "",
    children,
    ...props
  }, ref) => {
    const context = React34__default.default.useContext(NavContext);
    const variant = overrideVariant || context.variant;
    const size = overrideSize || context.size;
    const sizeClasses = size === "sm" ? "text-xs px-2.5 py-1" : size === "lg" ? "text-base px-4 py-2.5" : "text-sm px-3 py-1.5";
    let variantClasses = "";
    if (variant === "pills" || variant === "segmented") {
      variantClasses = active ? "bg-(--accent-primary) text-(--bg-primary) font-semibold shadow-xs" : "text-(--text-secondary) hover:text-(--text-primary) hover:bg-(--bg-secondary)";
    } else if (variant === "tabs") {
      variantClasses = active ? "text-(--accent-primary) font-bold border-b-2 border-(--accent-primary) -mb-[1px]" : "text-(--text-secondary) hover:text-(--text-primary) border-b-2 border-transparent -mb-[1px]";
    } else {
      variantClasses = active ? "text-(--text-primary) font-semibold bg-(--bg-secondary)" : "text-(--text-secondary) hover:text-(--text-primary) hover:bg-(--bg-secondary)/60";
    }
    const baseClasses = `inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-(--radius-sm) font-medium transition cursor-pointer select-none no-underline ${sizeClasses} ${variantClasses} ${disabled ? "opacity-50 pointer-events-none cursor-not-allowed" : ""} ${className}`;
    if (asButton) {
      return /* @__PURE__ */ React34__default.default.createElement(
        "button",
        {
          ref,
          type: "button",
          disabled,
          "aria-current": active ? "page" : void 0,
          "data-component": "nav-link",
          className: baseClasses,
          ...props
        },
        icon && /* @__PURE__ */ React34__default.default.createElement("span", { className: "shrink-0" }, icon),
        /* @__PURE__ */ React34__default.default.createElement("span", null, children),
        badge && /* @__PURE__ */ React34__default.default.createElement("span", { className: "shrink-0 ml-1" }, badge)
      );
    }
    if (as === "span") {
      return /* @__PURE__ */ React34__default.default.createElement(
        "span",
        {
          ref,
          "aria-current": active ? "page" : void 0,
          "data-component": "nav-link",
          className: baseClasses,
          ...props
        },
        icon && /* @__PURE__ */ React34__default.default.createElement("span", { className: "shrink-0" }, icon),
        /* @__PURE__ */ React34__default.default.createElement("span", null, children),
        badge && /* @__PURE__ */ React34__default.default.createElement("span", { className: "shrink-0 ml-1" }, badge)
      );
    }
    return /* @__PURE__ */ React34__default.default.createElement(
      "a",
      {
        ref,
        "aria-current": active ? "page" : void 0,
        "data-component": "nav-link",
        className: baseClasses,
        ...props
      },
      icon && /* @__PURE__ */ React34__default.default.createElement("span", { className: "shrink-0" }, icon),
      /* @__PURE__ */ React34__default.default.createElement("span", null, children),
      badge && /* @__PURE__ */ React34__default.default.createElement("span", { className: "shrink-0 ml-1" }, badge)
    );
  }
);
NavLink.displayName = "NavLink";
var NavDropdown = ({
  label,
  active = false,
  children,
  className = "",
  triggerClassName = "",
  align = "left",
  icon
}) => {
  const [isOpen, setIsOpen] = React34.useState(false);
  const containerRef = React34.useRef(null);
  const timeoutRef = React34.useRef(null);
  const handleMouseEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsOpen(true);
  };
  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => {
      setIsOpen(false);
    }, 150);
  };
  React34.useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  return /* @__PURE__ */ React34__default.default.createElement(
    "div",
    {
      ref: containerRef,
      onMouseEnter: handleMouseEnter,
      onMouseLeave: handleMouseLeave,
      "data-component": "nav-dropdown",
      className: `relative inline-block ${className}`
    },
    /* @__PURE__ */ React34__default.default.createElement(
      "button",
      {
        type: "button",
        onClick: () => setIsOpen(!isOpen),
        "aria-haspopup": "true",
        "aria-expanded": isOpen,
        "aria-current": active ? "page" : void 0,
        className: `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-(--radius-sm) text-sm font-medium transition cursor-pointer select-none ${active || isOpen ? "text-(--text-primary) font-semibold bg-(--bg-secondary)" : "text-(--text-secondary) hover:text-(--text-primary) hover:bg-(--bg-secondary)/60"} ${triggerClassName}`
      },
      icon && /* @__PURE__ */ React34__default.default.createElement("span", { className: "shrink-0" }, icon),
      /* @__PURE__ */ React34__default.default.createElement("span", null, label),
      /* @__PURE__ */ React34__default.default.createElement(
        "svg",
        {
          className: `w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? "rotate-180" : "opacity-60"}`,
          fill: "none",
          viewBox: "0 0 24 24",
          stroke: "currentColor",
          strokeWidth: 2
        },
        /* @__PURE__ */ React34__default.default.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", d: "M19 9l-7 7-7-7" })
      )
    ),
    isOpen && /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        role: "menu",
        className: `absolute top-full mt-1.5 ${align === "right" ? "right-0" : "left-0"} w-72 p-2 rounded-(--radius) bg-(--bg-primary) border border-(--border-subtle) shadow-xl z-50 flex flex-col gap-1 animate-in fade-in zoom-in-95 duration-150`
      },
      children
    )
  );
};
var NavDropdownItem = React34__default.default.forwardRef(
  ({
    active = false,
    icon,
    title,
    description,
    badge,
    asButton = false,
    as,
    className = "",
    ...props
  }, ref) => {
    const itemContent = /* @__PURE__ */ React34__default.default.createElement(React34__default.default.Fragment, null, icon && /* @__PURE__ */ React34__default.default.createElement("span", { className: "shrink-0 w-4 h-4 text-(--accent-primary) mt-0.5" }, icon), /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex-1 min-w-0" }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex items-center justify-between gap-2" }, /* @__PURE__ */ React34__default.default.createElement("span", { className: `text-xs font-semibold ${active ? "text-(--accent-primary)" : "text-(--text-primary)"}` }, title), badge && /* @__PURE__ */ React34__default.default.createElement("span", { className: "shrink-0" }, badge)), description && /* @__PURE__ */ React34__default.default.createElement("p", { className: "text-[11px] text-(--text-secondary) truncate mt-0.5 leading-snug" }, description)));
    const baseClass = `w-full flex items-start gap-2.5 p-2 rounded-(--radius-sm) transition text-left cursor-pointer no-underline ${active ? "bg-(--accent-primary)/10 text-(--accent-primary)" : "hover:bg-(--bg-secondary) text-(--text-primary)"} ${className}`;
    if (asButton || as === "button") {
      return /* @__PURE__ */ React34__default.default.createElement(
        "button",
        {
          ref,
          type: "button",
          role: "menuitem",
          className: baseClass,
          ...props
        },
        itemContent
      );
    }
    if (as === "div" || !props.href && as !== "a") {
      return /* @__PURE__ */ React34__default.default.createElement(
        "div",
        {
          ref,
          role: "menuitem",
          className: baseClass,
          ...props
        },
        itemContent
      );
    }
    return /* @__PURE__ */ React34__default.default.createElement(
      "a",
      {
        ref,
        role: "menuitem",
        className: baseClass,
        ...props
      },
      itemContent
    );
  }
);
NavDropdownItem.displayName = "NavDropdownItem";
var Chart = ({
  data = [],
  type = "line",
  variant = "primary",
  height = 200,
  showGrid = true,
  showPoints = true,
  showLabels = true,
  showTooltip = true,
  strokeColor,
  fillColor,
  gridColor,
  loading = false,
  disabled = false,
  componentType,
  value,
  className = "",
  style,
  ...rest
}) => {
  const gradientId = React34.useId();
  const [hoveredIndex, setHoveredIndex] = React34.useState(null);
  const variantColorMap = {
    primary: { stroke: "var(--accent-primary)", fill: "var(--accent-primary)" },
    secondary: { stroke: "var(--text-secondary)", fill: "var(--text-secondary)" },
    success: { stroke: "var(--atom-color-success)", fill: "var(--atom-color-success)" },
    danger: { stroke: "var(--atom-color-destructive)", fill: "var(--atom-color-destructive)" },
    warning: { stroke: "var(--atom-color-warning)", fill: "var(--atom-color-warning)" }
  };
  const activeStroke = strokeColor || variantColorMap[variant]?.stroke || "var(--accent-primary)";
  const activeFill = fillColor || variantColorMap[variant]?.fill || "var(--accent-primary)";
  const activeGrid = gridColor || "var(--border-subtle)";
  if (loading) {
    return /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        className: `w-full flex flex-col items-center justify-center p-6 rounded-(--radius) bg-(--bg-secondary)/40 border border-(--border-subtle) animate-pulse ${className}`,
        style: { height, ...style },
        ...rest
      },
      /* @__PURE__ */ React34__default.default.createElement("div", { className: "w-8 h-8 rounded-full border-2 border-(--border-subtle) border-t-(--accent-primary) animate-spin mb-2" }),
      /* @__PURE__ */ React34__default.default.createElement("span", { className: "text-xs font-mono text-(--text-muted)" }, "Loading chart...")
    );
  }
  if (!data || data.length === 0) {
    return /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        className: `w-full flex items-center justify-center p-6 rounded-(--radius) bg-(--bg-secondary)/30 border border-(--border-subtle) text-xs text-(--text-muted) ${className}`,
        style: { height, ...style },
        ...rest
      },
      "No chart data available"
    );
  }
  const values = data.map((d) => d.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const minVal = rawMin === rawMax ? rawMin > 0 ? 0 : rawMin - 10 : rawMin * 0.95;
  const maxVal = rawMin === rawMax ? rawMax > 0 ? rawMax * 1.5 : 10 : rawMax * 1.05;
  const valRange = maxVal - minVal || 1;
  const svgWidth = 600;
  const svgHeight = height;
  const paddingLeft = 36;
  const paddingRight = 24;
  const paddingTop = 20;
  const paddingBottom = showLabels ? 30 : 16;
  const chartInnerWidth = svgWidth - paddingLeft - paddingRight;
  const chartInnerHeight = svgHeight - paddingTop - paddingBottom;
  const getX = (index) => {
    if (data.length <= 1) return paddingLeft + chartInnerWidth / 2;
    return paddingLeft + index / (data.length - 1) * chartInnerWidth;
  };
  const getY = (val) => {
    return paddingTop + chartInnerHeight - (val - minVal) / valRange * chartInnerHeight;
  };
  const linePoints = data.map((d, i) => `${i === 0 ? "M" : "L"} ${getX(i)} ${getY(d.value)}`).join(" ");
  const areaPath = `${linePoints} L ${getX(data.length - 1)} ${paddingTop + chartInnerHeight} L ${getX(0)} ${paddingTop + chartInnerHeight} Z`;
  const gridLevels = [0, 0.33, 0.66, 1];
  const hoveredItem = hoveredIndex !== null && data[hoveredIndex] ? data[hoveredIndex] : null;
  return /* @__PURE__ */ React34__default.default.createElement(
    "div",
    {
      className: `relative w-full rounded-(--radius) bg-(--bg-primary) border border-(--border-subtle) p-2 overflow-hidden transition-all ${disabled ? "opacity-40 pointer-events-none" : ""} ${className}`,
      style,
      role: "graphics-document",
      "aria-label": "Interactive Data Chart",
      "data-component": "chart",
      "data-type": componentType,
      "data-value": value,
      ...rest
    },
    /* @__PURE__ */ React34__default.default.createElement(
      "svg",
      {
        viewBox: `0 0 ${svgWidth} ${svgHeight}`,
        className: "w-full h-auto overflow-visible select-none",
        style: { maxHeight: height }
      },
      /* @__PURE__ */ React34__default.default.createElement("defs", null, /* @__PURE__ */ React34__default.default.createElement("linearGradient", { id: `chart-grad-${gradientId}`, x1: "0", y1: "0", x2: "0", y2: "1" }, /* @__PURE__ */ React34__default.default.createElement("stop", { offset: "0%", stopColor: activeFill, stopOpacity: "0.32" }), /* @__PURE__ */ React34__default.default.createElement("stop", { offset: "100%", stopColor: activeFill, stopOpacity: "0.0" }))),
      showGrid && gridLevels.map((lvl, idx) => {
        const y = paddingTop + chartInnerHeight * (1 - lvl);
        const gridVal = minVal + valRange * lvl;
        return /* @__PURE__ */ React34__default.default.createElement("g", { key: idx }, /* @__PURE__ */ React34__default.default.createElement(
          "line",
          {
            x1: paddingLeft,
            y1: y,
            x2: svgWidth - paddingRight,
            y2: y,
            stroke: activeGrid,
            strokeDasharray: "4 4",
            strokeWidth: "1",
            opacity: "0.75"
          }
        ), /* @__PURE__ */ React34__default.default.createElement(
          "text",
          {
            x: paddingLeft - 8,
            y: y + 3,
            textAnchor: "end",
            fontSize: "9",
            fill: "var(--text-muted)",
            fontFamily: "monospace"
          },
          Math.round(gridVal)
        ));
      }),
      type === "bar" && data.map((d, i) => {
        const barW = Math.max(12, chartInnerWidth / data.length * 0.55);
        const x = getX(i) - barW / 2;
        const y = getY(d.value);
        const barH = paddingTop + chartInnerHeight - y;
        const isHovered = hoveredIndex === i;
        return /* @__PURE__ */ React34__default.default.createElement("g", { key: i }, /* @__PURE__ */ React34__default.default.createElement(
          "rect",
          {
            x,
            y,
            width: barW,
            height: Math.max(2, barH),
            rx: "3",
            fill: isHovered ? activeStroke : activeFill,
            opacity: isHovered ? 1 : 0.85,
            className: "transition-all duration-150 cursor-pointer",
            onMouseEnter: () => setHoveredIndex(i),
            onMouseLeave: () => setHoveredIndex(null)
          }
        ));
      }),
      type === "area" && /* @__PURE__ */ React34__default.default.createElement("path", { d: areaPath, fill: `url(#chart-grad-${gradientId})` }),
      (type === "line" || type === "area") && /* @__PURE__ */ React34__default.default.createElement(
        "path",
        {
          d: linePoints,
          fill: "none",
          stroke: activeStroke,
          strokeWidth: "2.5",
          strokeLinecap: "round",
          strokeLinejoin: "round"
        }
      ),
      (type === "line" || type === "area") && data.map((d, i) => {
        const cx = getX(i);
        const cy = getY(d.value);
        const isHovered = hoveredIndex === i;
        return /* @__PURE__ */ React34__default.default.createElement("g", { key: i, className: "cursor-pointer", onMouseEnter: () => setHoveredIndex(i), onMouseLeave: () => setHoveredIndex(null) }, /* @__PURE__ */ React34__default.default.createElement("circle", { cx, cy, r: "14", fill: "transparent" }), showPoints && /* @__PURE__ */ React34__default.default.createElement(
          "circle",
          {
            cx,
            cy,
            r: isHovered ? 5.5 : 3.5,
            fill: "var(--bg-primary)",
            stroke: activeStroke,
            strokeWidth: isHovered ? "2.5" : "2",
            className: "transition-all duration-150 shadow-xs"
          }
        ));
      }),
      showLabels && data.map((d, i) => {
        const x = getX(i);
        const y = svgHeight - 8;
        const isHovered = hoveredIndex === i;
        return /* @__PURE__ */ React34__default.default.createElement(
          "text",
          {
            key: i,
            x,
            y,
            textAnchor: "middle",
            fontSize: "10",
            fill: isHovered ? "var(--text-primary)" : "var(--text-muted)",
            fontWeight: isHovered ? "bold" : "normal",
            className: "transition-colors select-none"
          },
          d.label
        );
      })
    ),
    showTooltip && hoveredItem && hoveredIndex !== null && /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        className: "absolute z-10 px-2.5 py-1.5 rounded-(--radius-sm) bg-(--bg-primary) border border-(--border-strong) text-[11px] shadow-lg pointer-events-none transform -translate-x-1/2 -translate-y-full transition-all duration-75",
        style: {
          left: `${getX(hoveredIndex) / svgWidth * 100}%`,
          top: `${getY(hoveredItem.value) / svgHeight * 100 - 8}%`
        }
      },
      /* @__PURE__ */ React34__default.default.createElement("div", { className: "font-semibold text-(--text-primary)" }, hoveredItem.label),
      /* @__PURE__ */ React34__default.default.createElement("div", { className: "font-mono font-bold", style: { color: activeStroke } }, hoveredItem.value.toLocaleString())
    )
  );
};
var Offcanvas = ({
  isOpen,
  onClose,
  title,
  description,
  placement = "right",
  size = "md",
  showCloseButton = true,
  closeOnBackdrop = true,
  closeOnEscape = true,
  children,
  footer,
  className = "",
  backdropClassName = "",
  inline = false,
  componentType,
  value,
  style
}) => {
  const handleKeyDown = React34.useCallback(
    (e) => {
      if (closeOnEscape && e.key === "Escape") {
        onClose();
      }
    },
    [closeOnEscape, onClose]
  );
  React34.useEffect(() => {
    if (inline) return;
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, inline, handleKeyDown]);
  const sizeClasses = {
    right: {
      sm: "w-72 max-w-[85vw]",
      md: "w-96 max-w-[90vw]",
      lg: "w-[480px] max-w-[95vw]",
      full: "w-full"
    },
    left: {
      sm: "w-72 max-w-[85vw]",
      md: "w-96 max-w-[90vw]",
      lg: "w-[480px] max-w-[95vw]",
      full: "w-full"
    },
    top: {
      sm: "h-48 max-h-[70vh]",
      md: "h-72 max-h-[80vh]",
      lg: "h-96 max-h-[90vh]",
      full: "h-full"
    },
    bottom: {
      sm: "h-48 max-h-[70vh]",
      md: "h-72 max-h-[80vh]",
      lg: "h-96 max-h-[90vh]",
      full: "h-full"
    }
  };
  const placementClasses = {
    right: "inset-y-0 right-0 border-l animate-in slide-in-from-right duration-250",
    left: "inset-y-0 left-0 border-r animate-in slide-in-from-left duration-250",
    top: "inset-x-0 top-0 border-b animate-in slide-in-from-top duration-250",
    bottom: "inset-x-0 bottom-0 border-t animate-in slide-in-from-bottom duration-250"
  };
  if (inline) {
    return /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        className: `w-full max-w-md rounded-(--radius) bg-(--bg-primary) border border-(--border-subtle) shadow-lg overflow-hidden flex flex-col transition-all ${className}`,
        style,
        "data-component": "offcanvas",
        "data-type": componentType,
        "data-value": value
      },
      (title || showCloseButton) && /* @__PURE__ */ React34__default.default.createElement("div", { className: "p-4 border-b border-(--border-subtle) flex items-start justify-between gap-3 bg-(--bg-secondary)/30" }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "min-w-0 flex-1" }, title && /* @__PURE__ */ React34__default.default.createElement("h3", { className: "font-bold text-sm text-(--text-primary) truncate" }, title), description && /* @__PURE__ */ React34__default.default.createElement("p", { className: "text-xs text-(--text-secondary) mt-0.5 leading-relaxed" }, description)), showCloseButton && /* @__PURE__ */ React34__default.default.createElement(
        Button,
        {
          variant: "ghost",
          size: "sm",
          isIconOnly: true,
          onClick: onClose,
          className: "p-1 h-auto text-(--text-muted) hover:text-(--text-primary) shrink-0",
          "aria-label": "\uB2EB\uAE30"
        },
        /* @__PURE__ */ React34__default.default.createElement(lucideReact.X, { className: "w-4 h-4" })
      )),
      /* @__PURE__ */ React34__default.default.createElement("div", { className: "p-4 flex-1 overflow-y-auto text-xs text-(--text-secondary) space-y-3" }, children),
      footer && /* @__PURE__ */ React34__default.default.createElement("div", { className: "p-3.5 border-t border-(--border-subtle) bg-(--bg-secondary)/40 flex items-center justify-end gap-2" }, footer)
    );
  }
  if (!isOpen) return null;
  return /* @__PURE__ */ React34__default.default.createElement(
    "div",
    {
      role: "dialog",
      "aria-modal": "true",
      className: "fixed inset-0 z-50 flex overflow-hidden"
    },
    /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        className: `fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in duration-200 ${backdropClassName}`,
        onClick: closeOnBackdrop ? onClose : void 0,
        "aria-hidden": "true"
      }
    ),
    /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        className: `fixed z-50 flex flex-col bg-(--bg-primary) border-(--border-subtle) shadow-2xl overflow-hidden ${placementClasses[placement]} ${sizeClasses[placement][size]} ${className}`,
        style,
        "data-component": "offcanvas",
        "data-type": componentType,
        "data-value": value
      },
      (title || showCloseButton) && /* @__PURE__ */ React34__default.default.createElement("div", { className: "p-4 sm:p-5 border-b border-(--border-subtle) flex items-start justify-between gap-3 shrink-0" }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "min-w-0 flex-1" }, title && /* @__PURE__ */ React34__default.default.createElement("h3", { className: "font-bold text-sm sm:text-base text-(--text-primary) tracking-tight" }, title), description && /* @__PURE__ */ React34__default.default.createElement("p", { className: "text-xs text-(--text-secondary) mt-1 leading-relaxed" }, description)), showCloseButton && /* @__PURE__ */ React34__default.default.createElement(
        Button,
        {
          variant: "ghost",
          size: "sm",
          isIconOnly: true,
          onClick: onClose,
          className: "p-1.5 h-auto text-(--text-muted) hover:text-(--text-primary) shrink-0 rounded-(--radius-sm)",
          "aria-label": "\uB2EB\uAE30"
        },
        /* @__PURE__ */ React34__default.default.createElement(lucideReact.X, { className: "w-4 h-4" })
      )),
      /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs sm:text-sm text-(--text-secondary)" }, children),
      footer && /* @__PURE__ */ React34__default.default.createElement("div", { className: "p-4 border-t border-(--border-subtle) bg-(--bg-secondary)/30 flex items-center justify-end gap-2 shrink-0" }, footer)
    )
  );
};
var OffcanvasHeader = ({
  className = "",
  children,
  ...props
}) => /* @__PURE__ */ React34__default.default.createElement("div", { className: `p-4 border-b border-(--border-subtle) flex items-center justify-between ${className}`, ...props }, children);
var OffcanvasBody = ({
  className = "",
  children,
  ...props
}) => /* @__PURE__ */ React34__default.default.createElement("div", { className: `flex-1 overflow-y-auto p-4 ${className}`, ...props }, children);
var OffcanvasFooter = ({
  className = "",
  children,
  ...props
}) => /* @__PURE__ */ React34__default.default.createElement("div", { className: `p-4 border-t border-(--border-subtle) bg-(--bg-secondary)/30 flex items-center justify-end gap-2 ${className}`, ...props }, children);
var defaultIcons = {
  info: /* @__PURE__ */ React34__default.default.createElement(lucideReact.Info, { className: "w-5 h-5 text-(--accent-primary) shrink-0" }),
  success: /* @__PURE__ */ React34__default.default.createElement(lucideReact.CheckCircle2, { className: "w-5 h-5 text-(--atom-color-success,var(--accent-primary)) shrink-0" }),
  warning: /* @__PURE__ */ React34__default.default.createElement(lucideReact.AlertTriangle, { className: "w-5 h-5 text-(--atom-color-warning,#f59e0b) shrink-0" }),
  danger: /* @__PURE__ */ React34__default.default.createElement(lucideReact.AlertCircle, { className: "w-5 h-5 text-(--atom-color-destructive,#ef4444) shrink-0" }),
  action: /* @__PURE__ */ React34__default.default.createElement(lucideReact.Info, { className: "w-5 h-5 text-(--accent-primary) shrink-0" })
};
var Toast = ({
  variant = "info",
  title,
  description,
  children,
  icon,
  action,
  onClose,
  showCloseButton = true,
  duration = 0,
  isOpen = true,
  inline = false,
  componentType,
  value,
  status = "default",
  className = "",
  style,
  ...props
}) => {
  const [visible, setVisible] = React34.useState(isOpen);
  React34.useEffect(() => {
    setVisible(isOpen);
  }, [isOpen]);
  React34.useEffect(() => {
    if (visible && duration > 0 && onClose) {
      const timer = setTimeout(() => {
        setVisible(false);
        onClose();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [visible, duration, onClose]);
  if (!visible) return null;
  const resolvedIcon = icon !== void 0 ? icon : defaultIcons[variant] || defaultIcons.info;
  const statusClass = status && status !== "default" ? `atom-status--${status}` : "";
  const content = /* @__PURE__ */ React34__default.default.createElement(
    "div",
    {
      role: "status",
      "aria-live": "polite",
      "data-component": "toast",
      "data-variant": variant,
      "data-status": status,
      "data-type": componentType,
      "data-value": value || variant,
      className: `atom-toast atom-toast--${variant} ${statusClass} flex items-start gap-3 p-4 rounded-(--radius) bg-(--bg-primary) border border-(--border-subtle) shadow-lg text-(--text-primary) transition-all duration-200 select-none ${className}`,
      style,
      ...props
    },
    resolvedIcon && /* @__PURE__ */ React34__default.default.createElement("div", { className: "mt-0.5" }, resolvedIcon),
    /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex-1 min-w-0 pr-1" }, title && /* @__PURE__ */ React34__default.default.createElement("div", { className: "font-semibold text-sm leading-tight text-inherit" }, title), (description || children) && /* @__PURE__ */ React34__default.default.createElement("div", { className: `text-xs text-inherit opacity-85 leading-relaxed ${title ? "mt-1" : ""}` }, description || children)),
    action && /* @__PURE__ */ React34__default.default.createElement("div", { className: "shrink-0 pl-1" }, React34__default.default.isValidElement(action) ? action : /* @__PURE__ */ React34__default.default.createElement(
      Button,
      {
        variant: "outline",
        size: "sm",
        onClick: action.onClick,
        className: "text-xs font-medium px-2 py-1 h-auto"
      },
      action.label
    )),
    showCloseButton && onClose && /* @__PURE__ */ React34__default.default.createElement("div", { className: "shrink-0 -mr-1 -mt-1" }, /* @__PURE__ */ React34__default.default.createElement(
      Button,
      {
        variant: "ghost",
        size: "sm",
        onClick: () => {
          setVisible(false);
          onClose();
        },
        "aria-label": "\uC54C\uB9BC \uB2EB\uAE30",
        className: "p-1 h-auto w-auto text-inherit opacity-70 hover:opacity-100"
      },
      /* @__PURE__ */ React34__default.default.createElement(lucideReact.X, { className: "w-4 h-4" })
    ))
  );
  if (inline) {
    return /* @__PURE__ */ React34__default.default.createElement("div", { className: "w-full" }, content);
  }
  return content;
};
Toast.displayName = "Toast";
var isColorValue = (val) => {
  if (!val) return false;
  return val.startsWith("#") || val.startsWith("rgb") || val.startsWith("hsl") || val.includes("--atom-palette-") || val.includes("--atom-color-");
};
var TokenSelect = ({
  options = [],
  value = "",
  onChange,
  placeholder = "\uD1A0\uD070 \uAC80\uC0C9 \uBC0F \uC120\uD0DD...",
  label,
  size = "md",
  variant = "outlined",
  disabled = false,
  className = "",
  showColorSwatch = true,
  showVarId = true,
  showValueBadge = true,
  id,
  "aria-label": ariaLabel
}) => {
  const [isOpen, setIsOpen] = React34.useState(false);
  const [searchQuery, setSearchQuery] = React34.useState("");
  const [selectedFamily, setSelectedFamily] = React34.useState("all");
  const containerRef = React34.useRef(null);
  const searchInputRef = React34.useRef(null);
  const selectedOption = React34.useMemo(() => {
    return options.find((opt) => opt.id === value || opt.value === value);
  }, [options, value]);
  const uniqueFamilies = React34.useMemo(() => {
    const families = /* @__PURE__ */ new Set();
    options.forEach((opt) => {
      if (opt.family) families.add(opt.family);
      else if (opt.category) families.add(opt.category);
    });
    return Array.from(families);
  }, [options]);
  const filteredOptions = React34.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return options.filter((opt) => {
      if (selectedFamily !== "all") {
        const matchesFamily = opt.family === selectedFamily || opt.category === selectedFamily;
        if (!matchesFamily) return false;
      }
      if (!q) return true;
      const matchName = opt.name.toLowerCase().includes(q);
      const matchId = opt.id.toLowerCase().includes(q);
      const matchVal = opt.value.toLowerCase().includes(q);
      const matchFamily = opt.family?.toLowerCase().includes(q);
      return matchName || matchId || matchVal || matchFamily;
    });
  }, [options, searchQuery, selectedFamily]);
  React34.useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);
  React34.useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else {
      setSearchQuery("");
      setSelectedFamily("all");
    }
  }, [isOpen]);
  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      setIsOpen(false);
    } else if (e.key === "Enter" && isOpen && filteredOptions.length > 0) {
      const topMatch = filteredOptions[0];
      onChange?.(topMatch.id, topMatch);
      setIsOpen(false);
    }
  };
  const sizeClasses = {
    sm: "h-7 text-xs px-2 py-1",
    md: "h-8 text-xs px-2.5 py-1.5",
    lg: "h-10 text-sm px-3 py-2"
  }[size];
  const variantClasses = {
    outlined: "border border-(--border-subtle) bg-(--bg-primary) hover:border-(--border-strong)",
    filled: "border border-transparent bg-(--bg-secondary)/80 hover:bg-(--bg-secondary)",
    subtle: "border border-transparent bg-transparent hover:bg-(--bg-secondary)/60"
  }[variant];
  const displayColor = selectedOption && isColorValue(selectedOption.value) ? selectedOption.value : null;
  return /* @__PURE__ */ React34__default.default.createElement(
    "div",
    {
      ref: containerRef,
      className: `relative w-full flex flex-col gap-1 ${className}`,
      onKeyDown: handleKeyDown
    },
    label && /* @__PURE__ */ React34__default.default.createElement(
      "label",
      {
        htmlFor: id,
        className: "text-[11px] font-medium text-(--text-secondary) block select-none"
      },
      label
    ),
    /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        role: "combobox",
        "aria-expanded": isOpen,
        "aria-haspopup": "listbox",
        "aria-label": ariaLabel || label || placeholder,
        tabIndex: disabled ? -1 : 0,
        onClick: () => !disabled && setIsOpen(!isOpen),
        className: `w-full flex items-center justify-between gap-2 rounded-(--radius-sm) cursor-pointer select-none transition-all outline-none focus-visible:ring-1 focus-visible:ring-(--accent-primary) ${sizeClasses} ${variantClasses} ${disabled ? "opacity-50 cursor-not-allowed pointer-events-none" : ""} ${isOpen ? "ring-1 ring-(--accent-primary) border-(--accent-primary)" : ""}`
      },
      /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex items-center gap-2 min-w-0 flex-1" }, showColorSwatch && displayColor && /* @__PURE__ */ React34__default.default.createElement(
        "span",
        {
          style: { backgroundColor: displayColor },
          className: "w-4 h-4 rounded-xs border border-(--border-subtle) shrink-0 shadow-2xs",
          title: displayColor
        }
      ), /* @__PURE__ */ React34__default.default.createElement("span", { className: "truncate font-medium text-(--text-primary)" }, selectedOption ? selectedOption.name : placeholder), showValueBadge && selectedOption && /* @__PURE__ */ React34__default.default.createElement("span", { className: "text-[10px] font-mono px-1 py-0.2 rounded bg-(--bg-secondary) text-(--text-secondary) shrink-0 border border-(--border-subtle)/50" }, selectedOption.value)),
      /* @__PURE__ */ React34__default.default.createElement(
        lucideReact.ChevronDown,
        {
          className: `w-3.5 h-3.5 text-(--text-muted) shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180 text-(--accent-primary)" : ""}`
        }
      )
    ),
    isOpen && /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        role: "listbox",
        className: "absolute top-full left-0 right-0 z-50 mt-1 min-w-[280px] max-w-[420px] rounded-(--radius) bg-(--bg-primary) border border-(--border-subtle) shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100 flex flex-col",
        style: { maxHeight: "340px" }
      },
      /* @__PURE__ */ React34__default.default.createElement("div", { className: "p-2 border-b border-(--border-subtle) bg-(--bg-secondary)/40 flex items-center gap-1.5 shrink-0" }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "relative flex-1" }, /* @__PURE__ */ React34__default.default.createElement(
        Input,
        {
          ref: searchInputRef,
          value: searchQuery,
          onChange: (e) => setSearchQuery(e.target.value),
          placeholder: "\uD1A0\uD070\uBA85, var ID, HEX \uAC80\uC0C9...",
          leftIcon: /* @__PURE__ */ React34__default.default.createElement(lucideReact.Search, { className: "w-3.5 h-3.5 text-(--text-muted)" }),
          className: "h-7 text-xs bg-(--bg-primary)"
        }
      ), searchQuery && /* @__PURE__ */ React34__default.default.createElement(
        "div",
        {
          role: "button",
          tabIndex: 0,
          onClick: () => setSearchQuery(""),
          className: "absolute right-2 top-1/2 -translate-y-1/2 text-(--text-muted) hover:text-(--text-primary) cursor-pointer",
          title: "\uAC80\uC0C9\uC5B4 \uC9C0\uC6B0\uAE30"
        },
        /* @__PURE__ */ React34__default.default.createElement(lucideReact.X, { className: "w-3 h-3" })
      ))),
      uniqueFamilies.length > 1 && /* @__PURE__ */ React34__default.default.createElement("div", { className: "px-2 py-1.5 border-b border-(--border-subtle)/60 bg-(--bg-secondary)/20 flex items-center gap-1 overflow-x-auto shrink-0 scrollbar-none" }, /* @__PURE__ */ React34__default.default.createElement(
        "span",
        {
          role: "button",
          tabIndex: 0,
          onClick: () => setSelectedFamily("all"),
          className: `text-[10px] font-mono px-2 py-0.5 rounded cursor-pointer transition shrink-0 ${selectedFamily === "all" ? "bg-(--accent-primary) text-white font-semibold" : "bg-(--bg-primary) text-(--text-secondary) hover:text-(--text-primary) border border-(--border-subtle)"}`
        },
        "\uC804\uCCB4 (",
        options.length,
        ")"
      ), uniqueFamilies.map((fam) => {
        const count = options.filter(
          (o) => o.family === fam || o.category === fam
        ).length;
        return /* @__PURE__ */ React34__default.default.createElement(
          "span",
          {
            key: fam,
            role: "button",
            tabIndex: 0,
            onClick: () => setSelectedFamily(fam),
            className: `text-[10px] font-mono px-2 py-0.5 rounded cursor-pointer transition shrink-0 capitalize ${selectedFamily === fam ? "bg-(--accent-primary) text-white font-semibold" : "bg-(--bg-primary) text-(--text-secondary) hover:text-(--text-primary) border border-(--border-subtle)"}`
          },
          fam,
          " (",
          count,
          ")"
        );
      })),
      /* @__PURE__ */ React34__default.default.createElement("div", { className: "overflow-y-auto flex-1 divide-y divide-(--border-subtle)/30" }, filteredOptions.length === 0 ? /* @__PURE__ */ React34__default.default.createElement("div", { className: "p-4 text-center text-xs text-(--text-muted) flex flex-col items-center justify-center gap-1" }, /* @__PURE__ */ React34__default.default.createElement(lucideReact.Search, { className: "w-4 h-4 opacity-40 mb-1" }), /* @__PURE__ */ React34__default.default.createElement("span", null, "\uC77C\uCE58\uD558\uB294 \uB514\uC790\uC778 \uD1A0\uD070\uC774 \uC5C6\uC2B5\uB2C8\uB2E4."), /* @__PURE__ */ React34__default.default.createElement("span", { className: "text-[10px] opacity-70" }, "\uB2E4\uB978 \uD0A4\uC6CC\uB4DC\uB098 \uC0C9\uC0C1\uAC12(HEX)\uC73C\uB85C \uAC80\uC0C9\uD574 \uBCF4\uC138\uC694.")) : filteredOptions.map((opt) => {
        const isSelected = opt.id === value || opt.value === value;
        const isColor = isColorValue(opt.value);
        return /* @__PURE__ */ React34__default.default.createElement(
          "div",
          {
            key: opt.id,
            role: "option",
            "aria-selected": isSelected,
            onClick: () => {
              onChange?.(opt.id, opt);
              setIsOpen(false);
            },
            className: `px-2.5 py-1.5 flex items-center justify-between gap-2 cursor-pointer transition text-xs select-none ${isSelected ? "bg-(--accent-primary)/10 border-l-2 border-(--accent-primary)" : "hover:bg-(--bg-secondary)/70"}`
          },
          /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex items-center gap-2 min-w-0 flex-1" }, /* @__PURE__ */ React34__default.default.createElement("span", { className: "w-3.5 h-3.5 flex items-center justify-center shrink-0" }, isSelected ? /* @__PURE__ */ React34__default.default.createElement(lucideReact.Check, { className: "w-3.5 h-3.5 text-(--accent-primary)" }) : null), showColorSwatch && isColor && /* @__PURE__ */ React34__default.default.createElement(
            "span",
            {
              style: { backgroundColor: opt.value },
              className: "w-4 h-4 rounded-xs border border-(--border-subtle) shrink-0 shadow-2xs"
            }
          ), /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex flex-col min-w-0" }, /* @__PURE__ */ React34__default.default.createElement(
            "span",
            {
              className: `truncate text-xs ${isSelected ? "font-bold text-(--accent-primary)" : "font-medium text-(--text-primary)"}`
            },
            opt.name
          ), showVarId && /* @__PURE__ */ React34__default.default.createElement("span", { className: "text-[10px] font-mono text-(--text-muted) truncate" }, "var(", opt.id, ")"))),
          /* @__PURE__ */ React34__default.default.createElement("div", { className: "shrink-0 flex items-center gap-1" }, opt.family && /* @__PURE__ */ React34__default.default.createElement("span", { className: "text-[9px] font-mono px-1 py-0.2 rounded bg-(--bg-secondary)/60 text-(--text-muted) uppercase" }, opt.family), /* @__PURE__ */ React34__default.default.createElement("span", { className: "text-[10px] font-mono px-1.5 py-0.5 rounded bg-(--bg-secondary) text-(--text-secondary) border border-(--border-subtle)/50" }, opt.value))
        );
      })),
      /* @__PURE__ */ React34__default.default.createElement("div", { className: "px-2.5 py-1 bg-(--bg-secondary)/30 border-t border-(--border-subtle) text-[10px] font-mono text-(--text-muted) flex items-center justify-between shrink-0" }, /* @__PURE__ */ React34__default.default.createElement("span", null, "\uCD1D ", filteredOptions.length, "\uAC1C \uD1A0\uD070"), /* @__PURE__ */ React34__default.default.createElement("span", { className: "flex items-center gap-1" }, /* @__PURE__ */ React34__default.default.createElement(lucideReact.Sparkles, { className: "w-2.5 h-2.5 text-(--accent-primary)" }), "W3C DTCG"))
    )
  );
};
var TONE_TOKEN_MAP = {
  info: {
    color: "var(--accent-primary, var(--atom-color-primary, var(--accent-primary)))",
    bgVar: "var(--atom-color-primary-subtle, rgba(49, 130, 246, 0.08))",
    borderVar: "var(--accent-primary, var(--atom-color-primary, var(--accent-primary)))"
  },
  success: {
    color: "var(--atom-color-success, #10b981)",
    bgVar: "var(--atom-color-success-subtle, rgba(16, 185, 129, 0.08))",
    borderVar: "var(--atom-color-success, #10b981)"
  },
  warning: {
    color: "var(--atom-color-warning, #f59e0b)",
    bgVar: "var(--atom-color-warning-subtle, rgba(245, 158, 11, 0.08))",
    borderVar: "var(--atom-color-warning, #f59e0b)"
  },
  destructive: {
    color: "var(--atom-color-destructive, var(--atom-color-danger, #ef4444))",
    bgVar: "var(--atom-color-danger-subtle, rgba(239, 68, 68, 0.08))",
    borderVar: "var(--atom-color-destructive, var(--atom-color-danger, #ef4444))"
  },
  neutral: {
    color: "var(--text-primary)",
    bgVar: "var(--bg-secondary)",
    borderVar: "var(--border-strong)"
  }
};
var DEFAULT_ICONS = {
  info: /* @__PURE__ */ React34__default.default.createElement(lucideReact.Info, { className: "w-4 h-4 shrink-0" }),
  success: /* @__PURE__ */ React34__default.default.createElement(lucideReact.CheckCircle2, { className: "w-4 h-4 shrink-0" }),
  warning: /* @__PURE__ */ React34__default.default.createElement(lucideReact.AlertTriangle, { className: "w-4 h-4 shrink-0" }),
  destructive: /* @__PURE__ */ React34__default.default.createElement(lucideReact.AlertCircle, { className: "w-4 h-4 shrink-0" }),
  neutral: /* @__PURE__ */ React34__default.default.createElement(lucideReact.Bell, { className: "w-4 h-4 shrink-0" })
};
var Alert = React34__default.default.forwardRef(
  ({
    componentType = "soft",
    variant = "info",
    variable,
    status = "default",
    title,
    description,
    icon,
    action,
    onClose,
    children,
    className = "",
    style,
    ...props
  }, ref) => {
    const rawTone = (variable || variant || "info").toLowerCase();
    const activeTone = rawTone === "danger" || rawTone === "error" ? "destructive" : rawTone;
    const toneMeta = TONE_TOKEN_MAP[activeTone] || TONE_TOKEN_MAP.info;
    const resolvedIcon = icon !== void 0 ? icon : DEFAULT_ICONS[activeTone] || DEFAULT_ICONS.info;
    const typeKey = (componentType || "soft").toLowerCase();
    const isSolid = typeKey.includes("solid");
    const isOutlined = typeKey.includes("outline");
    const isAccentBorder = typeKey.includes("accent");
    const computedTypeStyle = isSolid ? {
      backgroundColor: toneMeta.color,
      borderColor: toneMeta.color,
      color: activeTone === "neutral" ? "var(--bg-primary)" : "#ffffff"
    } : isOutlined ? {
      backgroundColor: "var(--bg-primary)",
      borderColor: toneMeta.borderVar,
      color: "var(--text-primary)"
    } : isAccentBorder ? {
      backgroundColor: "var(--bg-secondary)",
      borderColor: "var(--border-subtle)",
      borderLeftWidth: "4px",
      borderLeftColor: toneMeta.borderVar,
      color: "var(--text-primary)"
    } : {
      backgroundColor: `color-mix(in srgb, ${toneMeta.color} 10%, var(--bg-primary))`,
      borderColor: `color-mix(in srgb, ${toneMeta.color} 28%, transparent)`,
      color: "var(--text-primary)"
    };
    const statusClass = status && status !== "default" ? `atom-status--${status}` : "";
    const iconColor = isSolid ? activeTone === "neutral" ? "var(--bg-primary)" : "#ffffff" : toneMeta.color;
    return /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        ref,
        role: "alert",
        "data-component": "alert",
        "data-type": componentType,
        "data-variable": activeTone,
        "data-status": status,
        className: `atom-alert atom-alert--${activeTone} atom-alert--type-${typeKey} ${statusClass} w-full rounded-(--radius) border p-4 flex items-start justify-between gap-3 transition-all ${className}`.trim(),
        style: {
          ...computedTypeStyle,
          ...style
        },
        ...props
      },
      /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex items-start gap-2.5 min-w-0 flex-1" }, resolvedIcon && /* @__PURE__ */ React34__default.default.createElement("span", { className: "mt-0.5 shrink-0", style: { color: iconColor } }, resolvedIcon), /* @__PURE__ */ React34__default.default.createElement("div", { className: "min-w-0 flex-1 space-y-1" }, title && /* @__PURE__ */ React34__default.default.createElement("div", { className: "font-bold text-sm leading-snug text-inherit" }, title), (description || children) && /* @__PURE__ */ React34__default.default.createElement("div", { className: "text-xs leading-relaxed opacity-90 text-inherit" }, description || children), action && /* @__PURE__ */ React34__default.default.createElement("div", { className: "pt-1.5" }, action))),
      onClose && /* @__PURE__ */ React34__default.default.createElement(
        Button,
        {
          variant: "ghost",
          size: "sm",
          isIconOnly: true,
          onClick: onClose,
          "aria-label": "\uB2EB\uAE30",
          className: "h-6 w-6 p-0 shrink-0 text-inherit opacity-70 hover:opacity-100"
        },
        /* @__PURE__ */ React34__default.default.createElement(lucideReact.X, { className: "w-3.5 h-3.5" })
      )
    );
  }
);
Alert.displayName = "Alert";

// lib/services/themeEngine.ts
var STYLE_ELEMENT_ID = "atom-theme-live-engine-style";
var FONT_IMPORT_MAP = {
  "Spoqa Han Sans Neo": '@import url("https://spoqa.github.io/spoqa-han-sans/css/SpoqaHanSansNeo.css");',
  Pretendard: '@import url("https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css");',
  Inter: '@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap");',
  "Noto Sans KR": '@import url("https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;900&display=swap");',
  "JetBrains Mono": '@import url("https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&display=swap");',
  Outfit: '@import url("https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap");',
  "Plus Jakarta Sans": '@import url("https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap");'
};
function injectWebfontLink(cdnUrl, linkId = "atom-custom-webfont-cdn") {
  if (typeof document === "undefined") return;
  const trimmed = cdnUrl?.trim() || "";
  let linkEl = document.getElementById(linkId);
  if (!trimmed || !(trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("//"))) {
    if (linkEl) {
      linkEl.remove();
    }
    return;
  }
  if (!linkEl) {
    linkEl = document.createElement("link");
    linkEl.id = linkId;
    linkEl.rel = "stylesheet";
    linkEl.type = "text/css";
    document.head.appendChild(linkEl);
  }
  if (linkEl.href !== trimmed) {
    linkEl.href = trimmed;
  }
}
function generateThemeCSS(theme) {
  const { color, typography, borderRadius } = theme;
  const hasCustomPrimary = !!color.primary && !color.primary.includes("var(--accent-primary)") && !color.primary.includes("var(--atom-color-primary)");
  const hasCustomPrimaryHover = !!color.primaryHover && !color.primaryHover.includes("var(--accent-hover)") && !color.primaryHover.includes("var(--accent-primary-hover)");
  const safePrimary = hasCustomPrimary ? color.primary : "var(--accent-primary)";
  const safePrimaryHover = hasCustomPrimaryHover ? color.primaryHover : "var(--accent-primary-hover)";
  const primaryDecls = hasCustomPrimary ? `--accent-primary: ${color.primary};
  --atom-color-primary: ${color.primary};` : "";
  const primaryHoverDecls = hasCustomPrimaryHover ? `--accent-hover: ${color.primaryHover};
  --accent-primary-hover: ${color.primaryHover};
  --atom-color-primary-hover: ${color.primaryHover};` : "";
  const isDark = isDarkColor(color.bgPrimary);
  let fontImportCSS = "";
  for (const [fontKey, importRule] of Object.entries(FONT_IMPORT_MAP)) {
    if (typography.fontFamily.includes(fontKey)) {
      fontImportCSS = `${importRule}
`;
      break;
    }
  }
  return `
${fontImportCSS}/* [AtomDesignToken] Live Injected Theme Variables */
:root, .dark, [data-theme="dark"], [data-theme="light"] {
  /* Font Family */
  --font-sans: ${typography.fontFamily};
  --atom-font-sans: ${typography.fontFamily};

  /* Semantic Colors */
  ${primaryDecls}
  ${primaryHoverDecls}
  --accent-light: ${color.primaryLight};
  --bg-primary: ${color.bgPrimary};
  --bg-secondary: ${color.bgSecondary};
  --text-primary: ${color.textPrimary};
  --text-secondary: ${color.textSecondary};
  --text-muted: ${color.textMuted};
  --border-subtle: ${color.borderSubtle};
  --border-strong: ${color.borderStrong};

  /* Atom System Specific Variables & Universal Aliases */
  --atom-text-primary: ${color.textPrimary};
  --atom-text-secondary: ${color.textSecondary};
  --atom-text-muted: ${color.textMuted};
  --atom-bg-primary: ${color.bgPrimary};
  --atom-bg-secondary: ${color.bgSecondary};
  --atom-border-subtle: ${color.borderSubtle};
  --atom-border-strong: ${color.borderStrong};
  --atom-navbar-default-background: ${color.bgPrimary};
  --atom-navbar-default-borderColor: ${color.borderSubtle};
  --atom-navbar-default-textColor: ${color.textSecondary};
  --atom-navbar-default-activeText: ${safePrimary};
  --atom-nav-default-textColor: ${color.textSecondary};
  --atom-nav-default-activeBackground: ${color.bgSecondary};
  --atom-nav-default-activeText: ${color.textPrimary};

  /* Atom System Specific Variables */
  --atom-color-primary-subtle: ${color.primaryLight};
  --atom-color-secondary: ${color.secondary || (isDark ? "#334155" : "#e2e8f0")};
  --atom-color-secondary-hover: ${color.secondaryHover || (isDark ? "#475569" : "#cbd5e1")};
  --atom-color-secondary-subtle: ${color.secondaryLight || (isDark ? "#1e293b" : "#f8fafc")};
  --atom-secondary: var(--atom-color-secondary);
  --atom-secondary-hover: var(--atom-color-secondary-hover);
  --atom-secondary-light: var(--atom-color-secondary-subtle);
  --atom-color-bg: ${color.bgPrimary};
  --atom-color-surface: ${color.bgSecondary};
  --atom-color-text: ${color.textPrimary};
  --atom-color-text-secondary: ${color.textSecondary};
  --atom-color-border: ${color.borderSubtle};
  --atom-status-success: ${color.statusSuccess};
  --atom-status-danger: ${color.statusDanger};
  --atom-status-warning: ${color.statusWarning};
  --atom-radius: ${borderRadius};

  /* All Atom UI Component CSS Variable Mappings */
  --atom-btn-radius: ${borderRadius};
  --atom-btn-py: ${theme.buttonSpacing?.paddingY || "8px"};
  --atom-btn-px: ${theme.buttonSpacing?.paddingX || "16px"};
  --atom-btn-py-sm: calc((${theme.buttonSpacing?.paddingY || "8px"}) * 0.5);
  --atom-btn-px-sm: calc((${theme.buttonSpacing?.paddingX || "16px"}) * 0.625);
  --atom-btn-py-lg: calc((${theme.buttonSpacing?.paddingY || "8px"}) * 1.5);
  --atom-btn-px-lg: calc((${theme.buttonSpacing?.paddingX || "16px"}) * 1.5);
  --atom-input-radius: ${borderRadius};
  --atom-card-radius: ${borderRadius};
  --atom-card-bg: ${color.bgSecondary};
  --atom-card-border: ${color.borderSubtle};
  --atom-tree-bg: ${color.bgSecondary};
  --atom-tree-border: ${color.borderSubtle};
  --atom-tree-selected-bg: ${color.primaryLight};
  --atom-tree-selected-text: ${color.primary};

  /* Typography Variables */
  --atom-font-h1-size: ${typography.h1.fontSize}px;
  --atom-font-h1-lh: ${typography.h1.lineHeight};
  --atom-font-h1-weight: ${typography.h1.fontWeight};
  --atom-font-h1-spacing: ${typography.h1.letterSpacing};

  --atom-font-h2-size: ${typography.h2.fontSize}px;
  --atom-font-h2-lh: ${typography.h2.lineHeight};
  --atom-font-h2-weight: ${typography.h2.fontWeight};
  --atom-font-h2-spacing: ${typography.h2.letterSpacing};

  --atom-font-h3-size: ${typography.h3.fontSize}px;
  --atom-font-h3-lh: ${typography.h3.lineHeight};
  --atom-font-h3-weight: ${typography.h3.fontWeight};
  --atom-font-h3-spacing: ${typography.h3.letterSpacing};

  --atom-font-h4-size: ${typography.h4.fontSize}px;
  --atom-font-h4-lh: ${typography.h4.lineHeight};
  --atom-font-h4-weight: ${typography.h4.fontWeight};
  --atom-font-h4-spacing: ${typography.h4.letterSpacing};

  --atom-font-h5-size: ${typography.h5.fontSize}px;
  --atom-font-h5-lh: ${typography.h5.lineHeight};
  --atom-font-h5-weight: ${typography.h5.fontWeight};
  --atom-font-h5-spacing: ${typography.h5.letterSpacing};

  --atom-font-h6-size: ${typography.h6.fontSize}px;
  --atom-font-h6-lh: ${typography.h6.lineHeight};
  --atom-font-h6-weight: ${typography.h6.fontWeight};
  --atom-font-h6-spacing: ${typography.h6.letterSpacing};

  --atom-font-body-size: ${typography.body.fontSize}px;
  --atom-font-body-lh: ${typography.body.lineHeight};
  --atom-font-body-weight: ${typography.body.fontWeight};
  --atom-font-body-spacing: ${typography.body.letterSpacing};

  --atom-font-sm-size: ${typography.sm.fontSize}px;
  --atom-font-sm-lh: ${typography.sm.lineHeight};
  --atom-font-sm-weight: ${typography.sm.fontWeight};
  --atom-font-sm-spacing: ${typography.sm.letterSpacing};

  --atom-font-xs-size: ${typography.xs.fontSize}px;
  --atom-font-xs-lh: ${typography.xs.lineHeight};
  --atom-font-xs-weight: ${typography.xs.fontWeight};
  --atom-font-xs-spacing: ${typography.xs.letterSpacing};
}

/* Typography Tag Overrides (Applied globally with high priority) */
h1, .atom-h1 {
  font-size: ${typography.h1.fontSize}px !important;
  line-height: ${typography.h1.lineHeight} !important;
  font-weight: ${typography.h1.fontWeight} !important;
  letter-spacing: ${typography.h1.letterSpacing} !important;
}

h2, .atom-h2 {
  font-size: ${typography.h2.fontSize}px !important;
  line-height: ${typography.h2.lineHeight} !important;
  font-weight: ${typography.h2.fontWeight} !important;
  letter-spacing: ${typography.h2.letterSpacing} !important;
}

h3, .atom-h3 {
  font-size: ${typography.h3.fontSize}px !important;
  line-height: ${typography.h3.lineHeight} !important;
  font-weight: ${typography.h3.fontWeight} !important;
  letter-spacing: ${typography.h3.letterSpacing} !important;
}

h4, .atom-h4 {
  font-size: ${typography.h4.fontSize}px !important;
  line-height: ${typography.h4.lineHeight} !important;
  font-weight: ${typography.h4.fontWeight} !important;
  letter-spacing: ${typography.h4.letterSpacing} !important;
}

h5, .atom-h5 {
  font-size: ${typography.h5.fontSize}px !important;
  line-height: ${typography.h5.lineHeight} !important;
  font-weight: ${typography.h5.fontWeight} !important;
  letter-spacing: ${typography.h5.letterSpacing} !important;
}

h6, .atom-h6 {
  font-size: ${typography.h6.fontSize}px !important;
  line-height: ${typography.h6.lineHeight} !important;
  font-weight: ${typography.h6.fontWeight} !important;
  letter-spacing: ${typography.h6.letterSpacing} !important;
}

/* Body & Paragraph styles */
html, body, button, input, select, textarea, h1, h2, h3, h4, h5, h6 {
  font-family: ${typography.fontFamily} !important;
}

body {
  background-color: ${color.bgPrimary};
  color: ${color.textPrimary};
}

.atom-body, p:not([class*="text-xs"]):not([class*="text-sm"]) {
  font-size: ${typography.body.fontSize}px;
  line-height: ${typography.body.lineHeight};
  font-weight: ${typography.body.fontWeight};
  letter-spacing: ${typography.body.letterSpacing};
}

/* Small & Micro texts */
.text-sm, small, .atom-sm {
  font-size: ${typography.sm.fontSize}px;
  line-height: ${typography.sm.lineHeight};
  font-weight: ${typography.sm.fontWeight};
  letter-spacing: ${typography.sm.letterSpacing};
}

.text-xs, .atom-xs {
  font-size: ${typography.xs.fontSize}px;
  line-height: ${typography.xs.lineHeight};
  font-weight: ${typography.xs.fontWeight};
  letter-spacing: ${typography.xs.letterSpacing};
}

/* Card & Surface Synchronizations */
html.dark {
  --color-neutral-900: ${color.bgSecondary};
  --color-neutral-850: ${color.bgSecondary};
}

/* Global Component Surface Overrides */
.atom-card, .atom-modal, .atom-sheet, .atom-tree, .atom-table, .atom-input, .atom-button {
  transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease, border-radius 0.2s ease;
}

.atom-button-primary {
  background-color: ${safePrimary} !important;
  color: #ffffff !important;
  border-radius: ${borderRadius} !important;
}

.atom-button-primary:hover {
  background-color: ${safePrimaryHover} !important;
}

.atom-card {
  background-color: ${color.bgSecondary} !important;
  border-color: ${color.borderSubtle} !important;
  border-radius: ${borderRadius} !important;
}

.atom-tree-node.is-selected {
  background-color: ${color.primaryLight} !important;
  color: ${safePrimary} !important;
  border-radius: ${borderRadius} !important;
}

html.dark .bg-white:not([data-keep-white]):not([role="switch"]):not([aria-hidden="true"]) {
  background-color: ${color.bgSecondary} !important;
}

html.dark .border-(--border-subtle),
html.dark .border-(--border-subtle)\\/80 {
  border-color: ${color.borderSubtle} !important;
}

/* Ensure tab active pills and chips using dark:bg-white take brand accent */
html.dark [class*="dark:bg-white"]:not([data-keep-white]) {
  background-color: ${safePrimary} !important;
  color: #ffffff !important;
}
`.trim();
}
function isDarkColor(hexColor) {
  if (!hexColor || typeof hexColor !== "string") return false;
  const clean = hexColor.replace("#", "").trim();
  if (clean.length === 3) {
    const r2 = parseInt(clean[0] + clean[0], 16);
    const g2 = parseInt(clean[1] + clean[1], 16);
    const b2 = parseInt(clean[2] + clean[2], 16);
    return (r2 * 299 + g2 * 587 + b2 * 114) / 1e3 < 128;
  }
  if (clean.length < 6) return false;
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  if (isNaN(r) || isNaN(g) || isNaN(b)) return false;
  return (r * 299 + g * 587 + b * 114) / 1e3 < 128;
}
function applyThemeToDOM(theme) {
  if (typeof document === "undefined") return;
  const isDark = isDarkColor(theme.color.bgPrimary);
  if (isDark) {
    document.documentElement.classList.add("dark");
    document.documentElement.setAttribute("data-theme", "dark");
  } else {
    document.documentElement.classList.remove("dark");
    document.documentElement.setAttribute("data-theme", "light");
  }
  let styleTag = document.getElementById(STYLE_ELEMENT_ID);
  if (!styleTag) {
    styleTag = document.createElement("style");
    styleTag.id = STYLE_ELEMENT_ID;
    document.head.appendChild(styleTag);
  }
  styleTag.textContent = generateThemeCSS(theme);
}
function exportToCSS(theme) {
  return generateThemeCSS(theme);
}
function exportToTailwind(theme) {
  const { color, typography, borderRadius } = theme;
  const tailwindSnippet = {
    theme: {
      extend: {
        colors: {
          brand: {
            primary: color.primary,
            hover: color.primaryHover,
            light: color.primaryLight
          },
          surface: {
            DEFAULT: color.bgPrimary,
            secondary: color.bgSecondary
          },
          border: {
            subtle: color.borderSubtle,
            strong: color.borderStrong
          },
          status: {
            success: color.statusSuccess,
            danger: color.statusDanger,
            warning: color.statusWarning
          }
        },
        fontSize: {
          h1: [`${typography.h1.fontSize}px`, { lineHeight: `${typography.h1.lineHeight}`, fontWeight: `${typography.h1.fontWeight}`, letterSpacing: typography.h1.letterSpacing }],
          h2: [`${typography.h2.fontSize}px`, { lineHeight: `${typography.h2.lineHeight}`, fontWeight: `${typography.h2.fontWeight}`, letterSpacing: typography.h2.letterSpacing }],
          h3: [`${typography.h3.fontSize}px`, { lineHeight: `${typography.h3.lineHeight}`, fontWeight: `${typography.h3.fontWeight}`, letterSpacing: typography.h3.letterSpacing }],
          h4: [`${typography.h4.fontSize}px`, { lineHeight: `${typography.h4.lineHeight}`, fontWeight: `${typography.h4.fontWeight}`, letterSpacing: typography.h4.letterSpacing }],
          h5: [`${typography.h5.fontSize}px`, { lineHeight: `${typography.h5.lineHeight}`, fontWeight: `${typography.h5.fontWeight}`, letterSpacing: typography.h5.letterSpacing }],
          h6: [`${typography.h6.fontSize}px`, { lineHeight: `${typography.h6.lineHeight}`, fontWeight: `${typography.h6.fontWeight}`, letterSpacing: typography.h6.letterSpacing }],
          body: [`${typography.body.fontSize}px`, { lineHeight: `${typography.body.lineHeight}`, fontWeight: `${typography.body.fontWeight}`, letterSpacing: typography.body.letterSpacing }],
          sm: [`${typography.sm.fontSize}px`, { lineHeight: `${typography.sm.lineHeight}`, fontWeight: `${typography.sm.fontWeight}`, letterSpacing: typography.sm.letterSpacing }],
          xs: [`${typography.xs.fontSize}px`, { lineHeight: `${typography.xs.lineHeight}`, fontWeight: `${typography.xs.fontWeight}`, letterSpacing: typography.xs.letterSpacing }]
        },
        borderRadius: {
          custom: borderRadius
        }
      }
    }
  };
  return `// tailwind.config.ts
import type { Config } from 'tailwindcss';

export default ${JSON.stringify(tailwindSnippet, null, 2)} as Config;`;
}
function exportToTokensJson(theme) {
  const { color, typography, borderRadius } = theme;
  const dtcgTokens = {
    $schema: "https://design-tokens.github.io/community-group/format/",
    color: {
      brand: {
        primary: { $value: color.primary, $type: "color" },
        hover: { $value: color.primaryHover, $type: "color" },
        subtle: { $value: color.primaryLight, $type: "color" }
      },
      surface: {
        background: { $value: color.bgPrimary, $type: "color" },
        secondary: { $value: color.bgSecondary, $type: "color" }
      },
      text: {
        primary: { $value: color.textPrimary, $type: "color" },
        secondary: { $value: color.textSecondary, $type: "color" },
        muted: { $value: color.textMuted, $type: "color" }
      },
      border: {
        subtle: { $value: color.borderSubtle, $type: "color" },
        strong: { $value: color.borderStrong, $type: "color" }
      }
    },
    typography: {
      h1: {
        fontSize: { $value: `${typography.h1.fontSize}px`, $type: "dimension" },
        lineHeight: { $value: typography.h1.lineHeight, $type: "number" },
        fontWeight: { $value: typography.h1.fontWeight, $type: "fontWeight" }
      },
      h2: {
        fontSize: { $value: `${typography.h2.fontSize}px`, $type: "dimension" },
        lineHeight: { $value: typography.h2.lineHeight, $type: "number" },
        fontWeight: { $value: typography.h2.fontWeight, $type: "fontWeight" }
      },
      h3: {
        fontSize: { $value: `${typography.h3.fontSize}px`, $type: "dimension" },
        lineHeight: { $value: typography.h3.lineHeight, $type: "number" },
        fontWeight: { $value: typography.h3.fontWeight, $type: "fontWeight" }
      },
      h4: {
        fontSize: { $value: `${typography.h4.fontSize}px`, $type: "dimension" },
        lineHeight: { $value: typography.h4.lineHeight, $type: "number" },
        fontWeight: { $value: typography.h4.fontWeight, $type: "fontWeight" }
      },
      h5: {
        fontSize: { $value: `${typography.h5.fontSize}px`, $type: "dimension" },
        lineHeight: { $value: typography.h5.lineHeight, $type: "number" },
        fontWeight: { $value: typography.h5.fontWeight, $type: "fontWeight" }
      },
      h6: {
        fontSize: { $value: `${typography.h6.fontSize}px`, $type: "dimension" },
        lineHeight: { $value: typography.h6.lineHeight, $type: "number" },
        fontWeight: { $value: typography.h6.fontWeight, $type: "fontWeight" }
      },
      body: {
        fontSize: { $value: `${typography.body.fontSize}px`, $type: "dimension" },
        lineHeight: { $value: typography.body.lineHeight, $type: "number" },
        fontWeight: { $value: typography.body.fontWeight, $type: "fontWeight" }
      },
      sm: {
        fontSize: { $value: `${typography.sm.fontSize}px`, $type: "dimension" },
        lineHeight: { $value: typography.sm.lineHeight, $type: "number" },
        fontWeight: { $value: typography.sm.fontWeight, $type: "fontWeight" }
      },
      xs: {
        fontSize: { $value: `${typography.xs.fontSize}px`, $type: "dimension" },
        lineHeight: { $value: typography.xs.lineHeight, $type: "number" },
        fontWeight: { $value: typography.xs.fontWeight, $type: "fontWeight" }
      }
    },
    borderRadius: {
      default: { $value: borderRadius, $type: "dimension" }
    }
  };
  return JSON.stringify(dtcgTokens, null, 2);
}

// components/ui/ThemeSwitcher.tsx
var OVERRIDES_STORAGE_KEY = "atom-floating-token-overrides";
var ICON_STYLE_ID = "atom-floating-icon-overrides";
var STUDIO_FONT_OPTIONS = [
  {
    label: "Spoqa Han Sans Neo (\uAE30\uBCF8)",
    value: "'Spoqa Han Sans Neo', -apple-system, BlinkMacSystemFont, system-ui, Roboto, sans-serif",
    cdnUrl: "https://spoqa.github.io/spoqa-han-sans/css/SpoqaHanSansNeo.css"
  },
  {
    label: "Pretendard",
    value: "'Pretendard', -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
    cdnUrl: "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css"
  },
  {
    label: "Inter",
    value: "'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
    cdnUrl: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"
  },
  {
    label: "Noto Sans KR",
    value: "'Noto Sans KR', -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
    cdnUrl: "https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;900&display=swap"
  },
  {
    label: "JetBrains Mono",
    value: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
    cdnUrl: "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&display=swap"
  }
];
function applyTokenOverridesToRoot(overrides) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (overrides.radius) {
    root.style.setProperty("--radius", overrides.radius);
    root.style.setProperty("--atom-radius-md", overrides.radius);
    root.style.setProperty("--atom-radius-lg", overrides.radius);
  }
  if (overrides.spacing) {
    root.style.setProperty("--atom-layout-gutter", overrides.spacing);
    root.style.setProperty("--atom-space-4", overrides.spacing);
  }
  if (overrides.fontFamily) {
    root.style.setProperty("--font-sans", overrides.fontFamily);
    root.style.setProperty("--atom-font-sans", overrides.fontFamily);
    if (overrides.fontCdnUrl) injectWebfontLink(overrides.fontCdnUrl);
  }
  if (overrides.fontSize) {
    root.style.fontSize = overrides.fontSize;
    root.style.setProperty("--atom-typography-base", overrides.fontSize);
  } else {
    root.style.removeProperty("font-size");
  }
  let iconStyleEl = document.getElementById(ICON_STYLE_ID);
  if (overrides.iconSize || overrides.iconStroke || overrides.iconColor) {
    if (!iconStyleEl) {
      iconStyleEl = document.createElement("style");
      iconStyleEl.id = ICON_STYLE_ID;
      document.head.appendChild(iconStyleEl);
    }
    const rules = [];
    if (overrides.iconSize) {
      rules.push(`width: ${overrides.iconSize} !important; height: ${overrides.iconSize} !important;`);
    }
    if (overrides.iconStroke) {
      rules.push(`stroke-width: ${overrides.iconStroke} !important;`);
    }
    if (overrides.iconColor) {
      rules.push(`color: ${overrides.iconColor} !important;`);
    }
    iconStyleEl.textContent = `svg.lucide { ${rules.join(" ")} }`;
  } else if (iconStyleEl) {
    iconStyleEl.remove();
  }
}
function applyStudioThemeToRoot(theme) {
  if (typeof document === "undefined") return;
  const legacyStyle = document.getElementById("atom-theme-live-engine-style");
  if (legacyStyle) legacyStyle.remove();
  const root = document.documentElement;
  root.setAttribute("data-atom-theme", theme.id);
  root.style.colorScheme = theme.mode;
  const c = theme.colors;
  const fallbackSecondary = c.secondary || c.bgSecondary;
  const fallbackSecondaryHover = c.secondaryHover || c.borderStrong;
  const entries = [
    ["--atom-color-primary", c.primary],
    ["--atom-primary", c.primary],
    ["--accent-primary", c.primary],
    ["--atom-color-primary-hover", c.primaryHover],
    ["--accent-primary-hover", c.primaryHover],
    ["--atom-color-primary-subtle", c.primaryLight],
    ["--atom-color-secondary", fallbackSecondary],
    ["--atom-color-secondary-hover", fallbackSecondaryHover],
    ["--atom-color-secondary-subtle", c.secondaryLight || c.bgSecondary],
    ["--atom-bg-primary", c.bgPrimary],
    ["--bg-primary", c.bgPrimary],
    ["--atom-bg-secondary", c.bgSecondary],
    ["--atom-bg-surface", c.bgSecondary],
    ["--atom-bg-muted", c.bgSecondary],
    ["--bg-secondary", c.bgSecondary],
    ["--atom-text-primary", c.textPrimary],
    ["--text-primary", c.textPrimary],
    ["--atom-text-secondary", c.textSecondary],
    ["--text-secondary", c.textSecondary],
    ["--atom-text-muted", c.textMuted],
    ["--text-muted", c.textMuted],
    ["--atom-border-subtle", c.borderSubtle],
    ["--border-subtle", c.borderSubtle],
    ["--atom-border-strong", c.borderStrong],
    ["--border-strong", c.borderStrong],
    ["--atom-color-success", c.statusSuccess],
    ["--atom-color-destructive", c.statusDanger],
    ["--atom-color-warning", c.statusWarning],
    ["--radius", theme.borderRadius]
  ];
  for (const [prop, value] of entries) {
    if (value) root.style.setProperty(prop, value);
  }
}
var ThemeSwitcher = ({
  variant = "dropdown",
  size = "md",
  themes: themesProp,
  value,
  defaultThemeId,
  persistKey = "atom-active-theme",
  label,
  showModeBadge = true,
  allowInProduction = false,
  className = "",
  onThemeChange
}) => {
  const [isLocalHost, setIsLocalHost] = React34.useState(false);
  const [floatingTab, setFloatingTab] = React34.useState("theme");
  const [overrides, setOverrides] = React34.useState(() => {
    if (typeof window === "undefined") return {};
    try {
      const raw = window.localStorage.getItem(OVERRIDES_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  React34.useEffect(() => {
    if (typeof window === "undefined") return;
    const h = window.location.hostname;
    const isDev = process.env.NODE_ENV === "development";
    const isLocal = h === "localhost" || h === "127.0.0.1" || h.endsWith(".local") || h.startsWith("192.168.") || h.startsWith("10.");
    setIsLocalHost(isDev || isLocal);
  }, []);
  const availableThemes = React34.useMemo(
    () => themesProp && themesProp.length > 0 ? themesProp : INITIAL_STUDIO_THEMES,
    [themesProp]
  );
  const radiusTokens = React34.useMemo(
    () => INITIAL_PALETTE_VARIABLES.filter((p) => p.category === "radius"),
    []
  );
  const spacingTokens = React34.useMemo(
    () => INITIAL_PALETTE_VARIABLES.filter(
      (p) => p.category === "spacing" && ["8px", "12px", "16px", "20px", "24px", "32px"].includes(p.value)
    ),
    []
  );
  const ssotThemeId = atomTokens.theme.activeThemeId || availableThemes[0]?.id || "ocean-blue";
  const initialId = React34.useMemo(() => {
    const fallback = defaultThemeId || ssotThemeId;
    if (typeof window !== "undefined" && persistKey) {
      const saved = window.localStorage.getItem(persistKey);
      const savedSsot = window.localStorage.getItem(`${persistKey}:ssot`);
      if (saved && savedSsot === ssotThemeId && availableThemes.some((t) => t.id === saved)) {
        return saved;
      }
    }
    return fallback;
  }, [availableThemes, defaultThemeId, persistKey, ssotThemeId]);
  const [selectedId, setSelectedId] = React34.useState(initialId);
  const [floatingOpen, setFloatingOpen] = React34.useState(false);
  const activeThemeId = value ?? selectedId;
  const currentTheme = React34.useMemo(
    () => availableThemes.find((t) => t.id === activeThemeId) || availableThemes[0],
    [availableThemes, activeThemeId]
  );
  const updateOverrides = React34.useCallback((patch) => {
    setOverrides((prev) => {
      const next = { ...prev, ...patch };
      applyTokenOverridesToRoot(next);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(OVERRIDES_STORAGE_KEY, JSON.stringify(next));
      }
      return next;
    });
  }, []);
  const resetOverrides = React34.useCallback(() => {
    setOverrides({});
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(OVERRIDES_STORAGE_KEY);
    }
    if (currentTheme) {
      applyStudioThemeToRoot(currentTheme);
      applyTokenOverridesToRoot({});
    }
  }, [currentTheme]);
  const selectTheme = React34.useCallback(
    (nextId) => {
      const target = availableThemes.find((t) => t.id === nextId);
      if (!target) return;
      setSelectedId(target.id);
      setOverrides({});
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(OVERRIDES_STORAGE_KEY);
        if (persistKey) {
          window.localStorage.setItem(persistKey, target.id);
          window.localStorage.setItem(`${persistKey}:ssot`, ssotThemeId);
        }
      }
      applyStudioThemeToRoot(target);
      applyTokenOverridesToRoot({});
      onThemeChange?.(target);
    },
    [availableThemes, onThemeChange, persistKey, ssotThemeId]
  );
  React34.useEffect(() => {
    if (currentTheme) {
      applyStudioThemeToRoot(currentTheme);
      applyTokenOverridesToRoot(overrides);
    }
  }, [currentTheme, overrides]);
  if (availableThemes.length === 0) return null;
  if (variant === "floating") {
    if (!allowInProduction && !isLocalHost) return null;
    return /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        "data-component": "theme-switcher",
        "data-variable": "floating",
        style: { zIndex: 9999 },
        className: `fixed bottom-5 right-5 flex flex-col items-end gap-2 ${className}`
      },
      floatingOpen && /* @__PURE__ */ React34__default.default.createElement(Card, { className: "w-80 p-3.5 shadow-xl border border-(--border-strong) bg-(--bg-primary) space-y-3" }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex items-center justify-between pb-2 border-b border-(--border-subtle)" }, /* @__PURE__ */ React34__default.default.createElement("span", { className: "text-xs font-bold text-(--text-primary) flex items-center gap-1.5" }, /* @__PURE__ */ React34__default.default.createElement(lucideReact.Palette, { className: "w-3.5 h-3.5 text-(--accent-primary)" }), /* @__PURE__ */ React34__default.default.createElement("span", null, label || "AtomSystem Studio Bar")), /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex items-center gap-1" }, /* @__PURE__ */ React34__default.default.createElement(
        Button,
        {
          variant: "ghost",
          size: "sm",
          isIconOnly: true,
          onClick: resetOverrides,
          title: "\uD1A0\uD070 \uCD08\uAE30\uD654"
        },
        /* @__PURE__ */ React34__default.default.createElement(lucideReact.RotateCcw, { className: "w-3.5 h-3.5" })
      ), /* @__PURE__ */ React34__default.default.createElement(
        Button,
        {
          variant: "ghost",
          size: "sm",
          isIconOnly: true,
          onClick: () => setFloatingOpen(false),
          title: "\uB2EB\uAE30"
        },
        /* @__PURE__ */ React34__default.default.createElement(lucideReact.X, { className: "w-3.5 h-3.5" })
      ))), /* @__PURE__ */ React34__default.default.createElement(TabsList, { className: "w-full grid grid-cols-4 gap-0.5 p-0.5 text-[11px]" }, /* @__PURE__ */ React34__default.default.createElement(TabsTrigger, { active: floatingTab === "theme", onClick: () => setFloatingTab("theme"), className: "px-1.5 py-1 text-[11px]" }, "\uD14C\uB9C8"), /* @__PURE__ */ React34__default.default.createElement(TabsTrigger, { active: floatingTab === "space", onClick: () => setFloatingTab("space"), className: "px-1.5 py-1 text-[11px]" }, "\uAC04\uACA9"), /* @__PURE__ */ React34__default.default.createElement(TabsTrigger, { active: floatingTab === "font", onClick: () => setFloatingTab("font"), className: "px-1.5 py-1 text-[11px]" }, "\uAE00\uC528"), /* @__PURE__ */ React34__default.default.createElement(TabsTrigger, { active: floatingTab === "icon", onClick: () => setFloatingTab("icon"), className: "px-1.5 py-1 text-[11px]" }, "\uC544\uC774\uCF58")), /* @__PURE__ */ React34__default.default.createElement(TabsContent, { active: floatingTab === "theme", className: "p-2 border-0 bg-transparent" }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex flex-col gap-1.5 max-h-64 overflow-y-auto" }, availableThemes.map((theme) => {
        const isActive = theme.id === currentTheme?.id;
        return /* @__PURE__ */ React34__default.default.createElement(
          Button,
          {
            key: theme.id,
            variant: isActive ? "primary" : "ghost",
            size: "sm",
            onClick: () => selectTheme(theme.id),
            className: "w-full justify-between px-2.5 py-2 h-auto"
          },
          /* @__PURE__ */ React34__default.default.createElement("span", { className: "flex items-center gap-2 min-w-0" }, /* @__PURE__ */ React34__default.default.createElement(
            "span",
            {
              className: "w-3 h-3 rounded-full border border-(--border-strong) shrink-0",
              style: { backgroundColor: theme.brandColor || theme.colors.primary },
              "aria-hidden": "true"
            }
          ), /* @__PURE__ */ React34__default.default.createElement("span", { className: "truncate text-xs" }, theme.name)),
          /* @__PURE__ */ React34__default.default.createElement("span", { className: "text-[11px] opacity-80 shrink-0" }, isActive ? "\u2713" : theme.mode)
        );
      }))), /* @__PURE__ */ React34__default.default.createElement(TabsContent, { active: floatingTab === "space", className: "p-2 border-0 bg-transparent space-y-3" }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "space-y-1" }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "text-[11px] font-semibold text-(--text-secondary) flex items-center gap-1" }, /* @__PURE__ */ React34__default.default.createElement(lucideReact.Maximize2, { className: "w-3 h-3" }), /* @__PURE__ */ React34__default.default.createElement("span", null, "\uBAA8\uC11C\uB9AC \uACE1\uB960 (--radius)")), /* @__PURE__ */ React34__default.default.createElement(
        NativeSelect,
        {
          value: overrides.radius || currentTheme?.borderRadius || "8px",
          onChange: (e) => updateOverrides({ radius: e.target.value }),
          className: "h-8 text-xs"
        },
        radiusTokens.map((r) => /* @__PURE__ */ React34__default.default.createElement("option", { key: r.id, value: r.value }, r.name))
      )), /* @__PURE__ */ React34__default.default.createElement("div", { className: "space-y-1" }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "text-[11px] font-semibold text-(--text-secondary)" }, "\uB808\uC774\uC544\uC6C3 \uAC04\uACA9 (--atom-layout-gutter)"), /* @__PURE__ */ React34__default.default.createElement(
        NativeSelect,
        {
          value: overrides.spacing || "16px",
          onChange: (e) => updateOverrides({ spacing: e.target.value }),
          className: "h-8 text-xs"
        },
        spacingTokens.map((s) => /* @__PURE__ */ React34__default.default.createElement("option", { key: s.id, value: s.value }, s.name))
      ))), /* @__PURE__ */ React34__default.default.createElement(TabsContent, { active: floatingTab === "font", className: "p-2 border-0 bg-transparent space-y-3" }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "space-y-1" }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "text-[11px] font-semibold text-(--text-secondary) flex items-center gap-1" }, /* @__PURE__ */ React34__default.default.createElement(lucideReact.Type, { className: "w-3 h-3" }), /* @__PURE__ */ React34__default.default.createElement("span", null, "\uD3F0\uD2B8 \uD328\uBC00\uB9AC (--font-sans)")), /* @__PURE__ */ React34__default.default.createElement(
        NativeSelect,
        {
          value: overrides.fontFamily || STUDIO_FONT_OPTIONS[0].value,
          onChange: (e) => {
            const found = STUDIO_FONT_OPTIONS.find((f) => f.value === e.target.value);
            updateOverrides({ fontFamily: e.target.value, fontCdnUrl: found?.cdnUrl });
          },
          className: "h-8 text-xs"
        },
        STUDIO_FONT_OPTIONS.map((f) => /* @__PURE__ */ React34__default.default.createElement("option", { key: f.label, value: f.value }, f.label))
      )), /* @__PURE__ */ React34__default.default.createElement("div", { className: "space-y-1" }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "text-[11px] font-semibold text-(--text-secondary)" }, "\uAE30\uBCF8 \uAE00\uC790 \uD06C\uAE30 (--atom-typography-base)"), /* @__PURE__ */ React34__default.default.createElement(
        NativeSelect,
        {
          value: overrides.fontSize || "16px",
          onChange: (e) => updateOverrides({ fontSize: e.target.value }),
          className: "h-8 text-xs"
        },
        ["14px", "15px", "16px", "17px", "18px"].map((sz) => /* @__PURE__ */ React34__default.default.createElement("option", { key: sz, value: sz }, sz))
      ))), /* @__PURE__ */ React34__default.default.createElement(TabsContent, { active: floatingTab === "icon", className: "p-2 border-0 bg-transparent space-y-3" }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "space-y-1" }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "text-[11px] font-semibold text-(--text-secondary) flex items-center gap-1" }, /* @__PURE__ */ React34__default.default.createElement(lucideReact.Sparkles, { className: "w-3 h-3" }), /* @__PURE__ */ React34__default.default.createElement("span", null, "\uC544\uC774\uCF58 \uD06C\uAE30 (--atom-icon-size)")), /* @__PURE__ */ React34__default.default.createElement(
        NativeSelect,
        {
          value: overrides.iconSize || "",
          onChange: (e) => updateOverrides({ iconSize: e.target.value || void 0 }),
          className: "h-8 text-xs"
        },
        /* @__PURE__ */ React34__default.default.createElement("option", { value: "" }, "\uAE30\uBCF8\uAC12 (\uCEF4\uD3EC\uB10C\uD2B8\uBCC4 \uADDC\uACA9)"),
        /* @__PURE__ */ React34__default.default.createElement("option", { value: "14px" }, "Small (14px)"),
        /* @__PURE__ */ React34__default.default.createElement("option", { value: "16px" }, "Medium (16px)"),
        /* @__PURE__ */ React34__default.default.createElement("option", { value: "18px" }, "Large (18px)"),
        /* @__PURE__ */ React34__default.default.createElement("option", { value: "20px" }, "XLarge (20px)")
      )), /* @__PURE__ */ React34__default.default.createElement("div", { className: "space-y-1" }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "text-[11px] font-semibold text-(--text-secondary)" }, "\uC120 \uB450\uAED8 (--atom-icon-stroke)"), /* @__PURE__ */ React34__default.default.createElement(
        NativeSelect,
        {
          value: overrides.iconStroke || "",
          onChange: (e) => updateOverrides({ iconStroke: e.target.value || void 0 }),
          className: "h-8 text-xs"
        },
        /* @__PURE__ */ React34__default.default.createElement("option", { value: "" }, "\uAE30\uBCF8\uAC12 (2)"),
        /* @__PURE__ */ React34__default.default.createElement("option", { value: "1.5" }, "Thin (1.5)"),
        /* @__PURE__ */ React34__default.default.createElement("option", { value: "1.75" }, "Regular (1.75)"),
        /* @__PURE__ */ React34__default.default.createElement("option", { value: "2" }, "Medium (2)"),
        /* @__PURE__ */ React34__default.default.createElement("option", { value: "2.5" }, "Bold (2.5)")
      )), /* @__PURE__ */ React34__default.default.createElement("div", { className: "space-y-1" }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "text-[11px] font-semibold text-(--text-secondary)" }, "\uC544\uC774\uCF58 \uC0C9\uC0C1 (--atom-icon-color)"), /* @__PURE__ */ React34__default.default.createElement(
        NativeSelect,
        {
          value: overrides.iconColor || "",
          onChange: (e) => updateOverrides({ iconColor: e.target.value || void 0 }),
          className: "h-8 text-xs"
        },
        /* @__PURE__ */ React34__default.default.createElement("option", { value: "" }, "\uAE30\uBCF8\uAC12 (\uC0C1\uC18D)"),
        /* @__PURE__ */ React34__default.default.createElement("option", { value: "var(--accent-primary)" }, "\uBE0C\uB79C\uB4DC \uAC15\uC870\uC0C9 (--accent-primary)"),
        /* @__PURE__ */ React34__default.default.createElement("option", { value: "var(--text-primary)" }, "\uAE30\uBCF8 \uD14D\uC2A4\uD2B8 (--text-primary)"),
        /* @__PURE__ */ React34__default.default.createElement("option", { value: "var(--text-secondary)" }, "\uBCF4\uC870 \uD14D\uC2A4\uD2B8 (--text-secondary)")
      )))),
      /* @__PURE__ */ React34__default.default.createElement(
        Button,
        {
          variant: "primary",
          size: size === "lg" ? "lg" : "md",
          onClick: () => setFloatingOpen((prev) => !prev),
          className: "rounded-full shadow-lg gap-2"
        },
        /* @__PURE__ */ React34__default.default.createElement(lucideReact.Palette, { className: "w-4 h-4" }),
        /* @__PURE__ */ React34__default.default.createElement("span", { className: "text-xs font-semibold" }, currentTheme?.name || "Theme")
      )
    );
  }
  if (variant === "pills") {
    const btnSize = size === "lg" ? "md" : "sm";
    return /* @__PURE__ */ React34__default.default.createElement(
      "div",
      {
        "data-component": "theme-switcher",
        "data-variable": "pills",
        className: `flex flex-wrap items-center gap-2 ${className}`
      },
      label && /* @__PURE__ */ React34__default.default.createElement("span", { className: "text-xs font-medium text-(--text-secondary) mr-1" }, label),
      availableThemes.map((theme) => {
        const isActive = theme.id === currentTheme?.id;
        return /* @__PURE__ */ React34__default.default.createElement(
          Button,
          {
            key: theme.id,
            variant: isActive ? "primary" : "outline",
            size: btnSize,
            onClick: () => selectTheme(theme.id),
            className: "gap-1.5"
          },
          /* @__PURE__ */ React34__default.default.createElement(
            "span",
            {
              className: "w-2.5 h-2.5 rounded-full border border-(--border-strong) shrink-0",
              style: { backgroundColor: theme.brandColor || theme.colors.primary },
              "aria-hidden": "true"
            }
          ),
          /* @__PURE__ */ React34__default.default.createElement("span", null, theme.name),
          isActive && /* @__PURE__ */ React34__default.default.createElement(lucideReact.Check, { className: "w-3 h-3" })
        );
      })
    );
  }
  const selectSizeClass = size === "sm" ? "h-8 text-xs" : size === "lg" ? "h-11 text-sm" : "h-9 text-xs sm:text-sm";
  return /* @__PURE__ */ React34__default.default.createElement(
    "div",
    {
      "data-component": "theme-switcher",
      "data-variable": variant,
      className: `inline-flex items-center gap-2 ${className}`
    },
    label && /* @__PURE__ */ React34__default.default.createElement("span", { className: "text-xs font-medium text-(--text-secondary) whitespace-nowrap" }, label),
    /* @__PURE__ */ React34__default.default.createElement("div", { className: "inline-flex items-center gap-1.5" }, /* @__PURE__ */ React34__default.default.createElement(lucideReact.Palette, { className: "w-4 h-4 text-(--accent-primary) shrink-0", "aria-hidden": "true" }), /* @__PURE__ */ React34__default.default.createElement(
      NativeSelect,
      {
        value: currentTheme?.id || "",
        onChange: (e) => selectTheme(e.target.value),
        "aria-label": label || "Select theme",
        className: `w-auto min-w-[160px] ${selectSizeClass}`
      },
      availableThemes.map((theme) => /* @__PURE__ */ React34__default.default.createElement("option", { key: theme.id, value: theme.id }, theme.name, " (", theme.mode, ")"))
    )),
    variant === "dropdown" && showModeBadge && currentTheme && /* @__PURE__ */ React34__default.default.createElement(Badge, { variant: "neutral", className: "inline-flex items-center gap-1 shrink-0" }, currentTheme.mode === "dark" ? /* @__PURE__ */ React34__default.default.createElement(lucideReact.Moon, { className: "w-3 h-3" }) : /* @__PURE__ */ React34__default.default.createElement(lucideReact.Sun, { className: "w-3 h-3" }), /* @__PURE__ */ React34__default.default.createElement("span", null, currentTheme.mode))
  );
};
ThemeSwitcher.displayName = "ThemeSwitcher";

// lib/services/studioEngine.ts
var STUDIO_CUSTOM_STYLES_START = "/* === Studio Registered Component Styles Start === */";
var STUDIO_CUSTOM_STYLES_END = "/* === Studio Registered Component Styles End === */";
var BUILTIN_CSS_HANDLED_IDS = /* @__PURE__ */ new Set([
  "button",
  "badge",
  "card",
  "input",
  "navbar",
  "sidebar",
  "alert",
  "tree"
]);
function exportStudioToTokensJson(palette, components, statusTokens = INITIAL_SEMANTIC_STATUS_TOKENS, options) {
  const baseDocument = options?.baseDocument || UNIFIED_TOKENS_DOCUMENT;
  const system = AtomTokenSystem.fromStudioRegistry(
    {
      version: options?.version || baseDocument.version || "0.14.2",
      updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      activeThemeId: options?.activeThemeId || baseDocument.theme?.activeThemeId || "ocean-blue",
      ...options?.brand ? { brand: options.brand } : {},
      statusTokens,
      paletteVariables: palette,
      components,
      ...options?.themes ? { themes: options.themes } : {}
    },
    {
      themes: options?.themes,
      baseDocument
    }
  );
  return `${system.toJson(true)}
`;
}
function exportStudioToCSS(palette, components, statusTokens = INITIAL_SEMANTIC_STATUS_TOKENS, basePalette = UNIFIED_TOKENS_DOCUMENT.palette) {
  const cdnUrls = /* @__PURE__ */ new Set();
  palette.forEach((p) => {
    if (p.cdnUrl && p.cdnUrl.trim()) {
      cdnUrls.add(p.cdnUrl.trim());
    } else if (p.id === "--atom-font-sans" && p.value.includes("Spoqa Han Sans Neo")) {
      cdnUrls.add("https://spoqa.github.io/spoqa-han-sans/css/SpoqaHanSansNeo.css");
    }
  });
  const importBlock = Array.from(cdnUrls).map((url) => `@import url("${url}");`).join("\n");
  let css = `${importBlock ? `${importBlock}

` : ""}/**
 * AtomDesignToken Studio Variables & Components CSS
 * Auto-generated by AtomDesignToken Studio from tokens/tokens.json
 */

:root {
  /* === 1. Global Palette Tokens === */
`;
  const emittedVars = /* @__PURE__ */ new Set();
  palette.forEach((p) => {
    emittedVars.add(p.id);
    css += `  ${p.id}: ${p.value}; /* ${p.name} */
`;
  });
  if (basePalette?.shadow) {
    Object.values(basePalette.shadow).forEach((s) => {
      if (s.variable && !emittedVars.has(s.variable)) {
        emittedVars.add(s.variable);
        css += `  ${s.variable}: ${s.$value}; /* ${s.name || s.variable} */
`;
      }
    });
  }
  if (basePalette?.layout) {
    for (const grp of [basePalette.layout.container, basePalette.layout.gutter, basePalette.layout.gap]) {
      if (!grp) continue;
      Object.values(grp).forEach((l) => {
        if (l.variable && !emittedVars.has(l.variable)) {
          emittedVars.add(l.variable);
          css += `  ${l.variable}: ${l.$value}; /* ${l.name || l.variable} */
`;
        }
      });
    }
  }
  css += `
  /* === 2. Semantic System State Tokens (\uC0C1\uD0DC \uD1A0\uD070) === */
`;
  statusTokens.forEach((st) => {
    css += `  ${st.id}: var(${st.paletteId}); /* ${st.name} */
`;
    if (st.hoverPaletteId) {
      css += `  ${st.id}-hover: var(${st.hoverPaletteId});
`;
    }
    if (st.subtlePaletteId) {
      css += `  ${st.id}-subtle: var(${st.subtlePaletteId});
`;
    }
  });
  css += `
  /* === 3. Universal Semantic Aliases (\uC0C1\uD0DC \uD1A0\uD070 \uC804\uC5ED \uBC14\uC778\uB529) === */
`;
  css += `  --atom-primary: var(--atom-color-primary);
`;
  css += `  --atom-primary-hover: var(--atom-color-primary-hover);
`;
  css += `  --atom-primary-light: var(--atom-color-primary-subtle);
`;
  css += `  --atom-secondary: var(--atom-color-secondary);
`;
  css += `  --atom-secondary-hover: var(--atom-color-secondary-hover);
`;
  css += `  --atom-secondary-light: var(--atom-color-secondary-subtle);
`;
  css += `  --atom-success: var(--atom-color-success);
`;
  css += `  --atom-success-hover: var(--atom-color-success-hover);
`;
  css += `  --atom-success-light: var(--atom-color-success-subtle);
`;
  css += `  --atom-destructive: var(--atom-color-danger);
`;
  css += `  --atom-destructive-hover: var(--atom-color-danger-hover);
`;
  css += `  --atom-destructive-light: var(--atom-color-danger-subtle);
`;
  css += `  --atom-warning: var(--atom-color-warning);
`;
  css += `  --atom-warning-hover: var(--atom-color-warning-hover);
`;
  css += `  --atom-warning-light: var(--atom-color-warning-subtle);
`;
  css += `  --atom-status-success: var(--atom-color-success);
`;
  css += `  --atom-status-danger: var(--atom-color-danger);
`;
  css += `  --atom-status-warning: var(--atom-color-warning);
`;
  css += `  --accent-primary: var(--atom-color-primary);
`;
  css += `  --accent-primary-hover: var(--atom-color-primary-hover);
`;
  css += `  --font-sans: var(--atom-font-sans, 'Spoqa Han Sans Neo', -apple-system, BlinkMacSystemFont, sans-serif);
`;
  css += `  --font-mono: var(--atom-font-mono, 'JetBrains Mono', monospace);
`;
  css += `}

body {
  font-family: var(--atom-font-sans, var(--font-sans));
}

/* === Universal Interaction Status Attributes (Code-Connected Status System) === */
`;
  css += `[data-status="hover"], .atom-status--hover { filter: brightness(0.95); box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12); cursor: pointer; }
`;
  css += `[data-status="active"], .atom-status--active { transform: scale(0.97); filter: brightness(0.9); }
`;
  css += `[data-status="focus"], .atom-status--focus { outline: 2px solid var(--accent-primary, var(--atom-color-primary)); outline-offset: 2px; }
`;
  css += `[data-status="disabled"], .atom-status--disabled, :disabled { opacity: 0.45 !important; cursor: not-allowed !important; pointer-events: none !important; }
`;
  css += `[data-status="loading"], .atom-status--loading { opacity: 0.85 !important; cursor: wait !important; pointer-events: none !important; }

`;
  css += `/* === 4. Component Variable Token Scopes & Direct Visual Selectors === */
`;
  components.forEach((comp) => {
    comp.variables.forEach((v) => {
      css += `[data-component="${comp.id}"][data-variable="${v.id}"],
.atom-${comp.id}--${v.id} {
`;
      Object.entries(v.tokenBindings).forEach(([propKey, paletteId]) => {
        const cssVarName = `--atom-${comp.id}-${v.id}-${propKey}`;
        css += `  ${cssVarName}: var(${paletteId});
`;
      });
      css += `}

`;
      if (comp.id === "button") {
        css += `.atom-btn.atom-button--${v.id},
.atom-btn[data-variable="${v.id}"],
[data-component="button"][data-variable="${v.id}"] {
`;
        if (v.tokenBindings.background) css += `  background-color: var(--atom-${comp.id}-${v.id}-background);
`;
        if (v.tokenBindings.textColor) css += `  color: var(--atom-${comp.id}-${v.id}-textColor);
`;
        if (v.tokenBindings.borderColor) css += `  border-color: var(--atom-${comp.id}-${v.id}-borderColor);
`;
        if (v.tokenBindings.borderRadius) css += `  border-radius: var(--atom-${comp.id}-${v.id}-borderRadius);
`;
        if (v.tokenBindings.paddingX || v.tokenBindings.paddingY) {
          const py = v.tokenBindings.paddingY ? `var(--atom-${comp.id}-${v.id}-paddingY)` : "8px";
          const px = v.tokenBindings.paddingX ? `var(--atom-${comp.id}-${v.id}-paddingX)` : "16px";
          css += `  padding: ${py} ${px};
`;
        }
        css += `}
`;
        if (v.tokenBindings.hoverBackground) {
          css += `.atom-btn.atom-button--${v.id}:hover:not(:disabled),
.atom-btn[data-variable="${v.id}"]:hover:not(:disabled),
[data-component="button"][data-variable="${v.id}"]:hover:not(:disabled) {
`;
          css += `  background-color: var(--atom-${comp.id}-${v.id}-hoverBackground);
`;
          css += `}

`;
        }
      } else if (comp.id === "badge") {
        css += `.atom-badge.atom-badge--${v.id},
.atom-badge[data-variable="${v.id}"],
[data-component="badge"][data-variable="${v.id}"] {
`;
        if (v.tokenBindings.background) css += `  background-color: var(--atom-${comp.id}-${v.id}-background);
`;
        if (v.tokenBindings.textColor) css += `  color: var(--atom-${comp.id}-${v.id}-textColor);
`;
        if (v.tokenBindings.borderColor) css += `  border-color: var(--atom-${comp.id}-${v.id}-borderColor);
`;
        if (v.tokenBindings.borderRadius) css += `  border-radius: var(--atom-${comp.id}-${v.id}-borderRadius);
`;
        if (v.tokenBindings.paddingX || v.tokenBindings.paddingY) {
          const py = v.tokenBindings.paddingY ? `var(--atom-${comp.id}-${v.id}-paddingY)` : "2px";
          const px = v.tokenBindings.paddingX ? `var(--atom-${comp.id}-${v.id}-paddingX)` : "8px";
          css += `  padding: ${py} ${px};
`;
        }
        css += `}

`;
      } else if (comp.id === "card") {
        css += `.atom-card.atom-card--${v.id},
.atom-card[data-variable="${v.id}"],
[data-component="card"][data-variable="${v.id}"] {
`;
        if (v.tokenBindings.background) css += `  background-color: var(--atom-${comp.id}-${v.id}-background);
`;
        if (v.tokenBindings.borderColor) css += `  border-color: var(--atom-${comp.id}-${v.id}-borderColor);
`;
        if (v.tokenBindings.borderRadius) css += `  border-radius: var(--atom-${comp.id}-${v.id}-borderRadius);
`;
        if (v.tokenBindings.padding) css += `  padding: var(--atom-${comp.id}-${v.id}-padding);
`;
        css += `}

`;
      } else if (comp.id === "input") {
        css += `.atom-input.atom-input--${v.id},
.atom-input[data-variable="${v.id}"],
[data-component="input"][data-variable="${v.id}"] {
`;
        if (v.tokenBindings.background) css += `  background-color: var(--atom-${comp.id}-${v.id}-background);
`;
        if (v.tokenBindings.borderColor) css += `  border-color: var(--atom-${comp.id}-${v.id}-borderColor);
`;
        if (v.tokenBindings.borderRadius) css += `  border-radius: var(--atom-${comp.id}-${v.id}-borderRadius);
`;
        if (v.tokenBindings.textColor) css += `  color: var(--atom-${comp.id}-${v.id}-textColor);
`;
        if (v.tokenBindings.paddingX || v.tokenBindings.paddingY) {
          const py = v.tokenBindings.paddingY ? `var(--atom-${comp.id}-${v.id}-paddingY)` : "8px";
          const px = v.tokenBindings.paddingX ? `var(--atom-${comp.id}-${v.id}-paddingX)` : "12px";
          css += `  padding: ${py} ${px};
`;
        }
        css += `}
`;
        if (v.tokenBindings.focusBorderColor) {
          css += `.atom-input.atom-input--${v.id}:focus,
.atom-input[data-variable="${v.id}"]:focus,
[data-component="input"][data-variable="${v.id}"]:focus {
`;
          css += `  border-color: var(--atom-${comp.id}-${v.id}-focusBorderColor);
`;
          css += `  outline: 2px solid var(--atom-${comp.id}-${v.id}-focusBorderColor);
`;
          css += `}

`;
        }
      } else if (comp.id === "navbar") {
        css += `.atom-navbar.atom-navbar--${v.id},
.atom-navbar[data-variable="${v.id}"],
[data-component="navbar"][data-variable="${v.id}"] {
`;
        if (v.tokenBindings.background) css += `  background-color: var(--atom-${comp.id}-${v.id}-background);
`;
        if (v.tokenBindings.borderColor) css += `  border-color: var(--atom-${comp.id}-${v.id}-borderColor);
`;
        if (v.tokenBindings.borderRadius) css += `  border-radius: var(--atom-${comp.id}-${v.id}-borderRadius);
`;
        if (v.tokenBindings.textColor) css += `  color: var(--atom-${comp.id}-${v.id}-textColor);
`;
        css += `}

`;
      } else if (comp.id === "sidebar") {
        css += `.atom-sidebar.atom-sidebar--${v.id},
.atom-sidebar[data-variable="${v.id}"],
[data-component="sidebar"][data-variable="${v.id}"] {
`;
        if (v.tokenBindings.background) css += `  background-color: var(--atom-${comp.id}-${v.id}-background);
`;
        if (v.tokenBindings.borderColor) css += `  border-color: var(--atom-${comp.id}-${v.id}-borderColor);
`;
        if (v.tokenBindings.textColor) css += `  color: var(--atom-${comp.id}-${v.id}-textColor);
`;
        css += `}
`;
        if (v.tokenBindings.activeBackground || v.tokenBindings.activeText) {
          css += `.atom-sidebar.atom-sidebar--${v.id} [aria-current="page"],
.atom-sidebar[data-variable="${v.id}"] [aria-current="page"] {
`;
          if (v.tokenBindings.activeBackground) css += `  background-color: var(--atom-${comp.id}-${v.id}-activeBackground);
`;
          if (v.tokenBindings.activeText) css += `  color: var(--atom-${comp.id}-${v.id}-activeText);
`;
          css += `}

`;
        }
      } else if (comp.id === "alert") {
        css += `.atom-alert.atom-alert--${v.id},
.atom-alert[data-variable="${v.id}"],
[data-component="alert"][data-variable="${v.id}"] {
`;
        if (v.tokenBindings.background) css += `  background-color: var(--atom-${comp.id}-${v.id}-background);
`;
        if (v.tokenBindings.borderColor) css += `  border-color: var(--atom-${comp.id}-${v.id}-borderColor);
`;
        if (v.tokenBindings.textColor) css += `  color: var(--atom-${comp.id}-${v.id}-textColor);
`;
        if (v.tokenBindings.borderRadius) css += `  border-radius: var(--atom-${comp.id}-${v.id}-borderRadius);
`;
        if (v.tokenBindings.padding) css += `  padding: var(--atom-${comp.id}-${v.id}-padding);
`;
        css += `}

`;
      } else if (comp.id === "tree") {
        css += `.atom-tree.atom-tree--${v.id},
.atom-tree[data-variable="${v.id}"],
[data-component="tree"][data-variable="${v.id}"] {
`;
        if (v.tokenBindings.background) css += `  background-color: var(--atom-${comp.id}-${v.id}-background);
`;
        if (v.tokenBindings.borderColor) css += `  border-color: var(--atom-${comp.id}-${v.id}-borderColor);
`;
        if (v.tokenBindings.textColor) css += `  color: var(--atom-${comp.id}-${v.id}-textColor);
`;
        if (v.tokenBindings.borderRadius) css += `  border-radius: var(--atom-${comp.id}-${v.id}-borderRadius);
`;
        if (v.tokenBindings.padding) css += `  padding: var(--atom-${comp.id}-${v.id}-padding);
`;
        css += `}
`;
        if (v.tokenBindings.activeBackground || v.tokenBindings.activeText) {
          css += `.atom-tree.atom-tree--${v.id} .atom-tree-node.is-selected,
[data-component="tree"][data-variable="${v.id}"] .atom-tree-node.is-selected {
`;
          if (v.tokenBindings.activeBackground) css += `  background-color: var(--atom-${comp.id}-${v.id}-activeBackground);
`;
          if (v.tokenBindings.activeText) css += `  color: var(--atom-${comp.id}-${v.id}-activeText);
`;
          css += `}

`;
        }
      }
    });
  });
  const customStyles = exportStudioCustomComponentStyles(components);
  if (customStyles) {
    css += `
${customStyles}
`;
  }
  return css;
}
function exportStudioCustomComponentStyles(components) {
  const blocks = [];
  components.forEach((comp) => {
    if (!BUILTIN_CSS_HANDLED_IDS.has(comp.id)) {
      const varBlocks = [];
      comp.variables.forEach((v) => {
        const b = v.tokenBindings || {};
        const lines = [];
        if (b.background) lines.push(`  background-color: var(--atom-${comp.id}-${v.id}-background, var(${b.background}));`);
        if (b.textColor) lines.push(`  color: var(--atom-${comp.id}-${v.id}-textColor, var(${b.textColor}));`);
        if (b.borderColor) {
          lines.push(`  border-color: var(--atom-${comp.id}-${v.id}-borderColor, var(${b.borderColor}));`);
          lines.push(`  border-style: solid;`);
          lines.push(`  border-width: 1px;`);
        }
        if (b.borderRadius) lines.push(`  border-radius: var(--atom-${comp.id}-${v.id}-borderRadius, var(${b.borderRadius}));`);
        if (b.padding) {
          lines.push(`  padding: var(--atom-${comp.id}-${v.id}-padding, var(${b.padding}));`);
        } else if (b.paddingX || b.paddingY) {
          const py = b.paddingY ? `var(--atom-${comp.id}-${v.id}-paddingY, var(${b.paddingY}))` : "8px";
          const px = b.paddingX ? `var(--atom-${comp.id}-${v.id}-paddingX, var(${b.paddingX}))` : "14px";
          lines.push(`  padding: ${py} ${px};`);
        }
        if (lines.length > 0) {
          varBlocks.push(
            `.atom-${comp.id}.atom-${comp.id}--${v.id},
.atom-${comp.id}[data-variable="${v.id}"],
[data-component="${comp.id}"][data-variable="${v.id}"] {
${lines.join("\n")}
}`
          );
        }
        const hoverLines = [];
        if (b.hoverBackground) hoverLines.push(`  background-color: var(--atom-${comp.id}-${v.id}-hoverBackground, var(${b.hoverBackground}));`);
        if (b.hoverTextColor) hoverLines.push(`  color: var(--atom-${comp.id}-${v.id}-hoverTextColor, var(${b.hoverTextColor}));`);
        if (b.hoverBorderColor) hoverLines.push(`  border-color: var(--atom-${comp.id}-${v.id}-hoverBorderColor, var(${b.hoverBorderColor}));`);
        if (hoverLines.length > 0) {
          varBlocks.push(
            `.atom-${comp.id}[data-variable="${v.id}"]:hover:not(:disabled),
[data-component="${comp.id}"][data-variable="${v.id}"]:hover:not(:disabled) {
${hoverLines.join("\n")}
}`
          );
        }
      });
      if (varBlocks.length > 0) {
        blocks.push(`/* Component: ${comp.id} */
${varBlocks.join("\n")}`);
      }
    }
    (comp.types || []).forEach((tp) => {
      if (!tp.visualTraits) return;
      const traitLines = [];
      if (tp.visualTraits.hasBackground === false) traitLines.push(`  background-color: transparent;`);
      if (tp.visualTraits.hasBorder === false) traitLines.push(`  border-color: transparent;`);
      else if (tp.visualTraits.hasBorder === true) traitLines.push(`  border-style: solid; border-width: 1px;`);
      if (tp.visualTraits.borderRadius) traitLines.push(`  border-radius: ${tp.visualTraits.borderRadius};`);
      if (tp.visualTraits.shadow) traitLines.push(`  box-shadow: ${tp.visualTraits.shadow};`);
      if (traitLines.length > 0) {
        blocks.push(
          `[data-component="${comp.id}"][data-type="${tp.id}"],
.atom-${comp.id}--type-${tp.id} {
${traitLines.join("\n")}
}`
        );
      }
    });
    if (comp.customCss && comp.customCss.trim()) {
      blocks.push(`/* Custom CSS: ${comp.id} */
${comp.customCss.trim()}`);
    }
  });
  if (blocks.length === 0) return "";
  return `${STUDIO_CUSTOM_STYLES_START}
${blocks.join("\n\n")}
${STUDIO_CUSTOM_STYLES_END}`;
}
function cn(...inputs) {
  return tailwindMerge.twMerge(clsx.clsx(inputs));
}
var TOKEN_REPLACEMENTS = [
  // A. Arbitrary Hex Colors in styles/classes
  {
    pattern: /#3182f6\b/gi,
    replacement: "var(--accent-primary)",
    type: "color"
  },
  {
    pattern: /#1b64da\b/gi,
    replacement: "var(--accent-primary-hover)",
    type: "color"
  },
  {
    pattern: /#111111\b/gi,
    replacement: "var(--text-primary)",
    type: "color"
  },
  {
    pattern: /#666666\b/gi,
    replacement: "var(--text-secondary)",
    type: "color"
  },
  {
    pattern: /#eaeaea\b/gi,
    replacement: "var(--border-subtle)",
    type: "color"
  },
  {
    pattern: /#d4d4d8\b/gi,
    replacement: "var(--border-strong)",
    type: "color"
  },
  {
    pattern: /#f9f9fb\b/gi,
    replacement: "var(--bg-secondary)",
    type: "color"
  },
  // A2. Direct Palette CSS Variable References -> Semantic Role Tokens
  {
    pattern: /var\(--atom-palette-white\)/g,
    replacement: "var(--bg-primary)",
    type: "color"
  },
  {
    pattern: /var\(--atom-palette-gray-(?:50|100)\)/g,
    replacement: "var(--bg-secondary)",
    type: "color"
  },
  {
    pattern: /var\(--atom-palette-gray-200\)/g,
    replacement: "var(--border-subtle)",
    type: "color"
  },
  {
    pattern: /var\(--atom-palette-gray-300\)/g,
    replacement: "var(--border-strong)",
    type: "color"
  },
  {
    pattern: /var\(--atom-palette-gray-900\)/g,
    replacement: "var(--text-primary)",
    type: "color"
  },
  {
    pattern: /var\(--atom-palette-gray-[67]00\)/g,
    replacement: "var(--text-secondary)",
    type: "color"
  },
  {
    pattern: /var\(--atom-palette-gray-[45]00\)/g,
    replacement: "var(--text-muted)",
    type: "color"
  },
  {
    pattern: /var\(--atom-palette-blue-500\)/g,
    replacement: "var(--accent-primary)",
    type: "color"
  },
  {
    pattern: /var\(--atom-palette-blue-600\)/g,
    replacement: "var(--accent-primary-hover)",
    type: "color"
  },
  // B. Tailwind Standard Colors to Semantic Tokens
  // Text Colors
  {
    pattern: /\btext-blue-[56]00\b/g,
    replacement: "text-(--accent-primary)",
    type: "tailwind-color"
  },
  {
    pattern: /\btext-(gray|neutral|zinc)-900\b/g,
    replacement: "text-(--text-primary)",
    type: "tailwind-color"
  },
  {
    pattern: /\btext-(gray|neutral|zinc)-[56]00\b/g,
    replacement: "text-(--text-secondary)",
    type: "tailwind-color"
  },
  {
    pattern: /\btext-(gray|neutral|zinc)-400\b/g,
    replacement: "text-(--text-muted)",
    type: "tailwind-color"
  },
  // Background Colors
  {
    pattern: /\bbg-blue-[56]00\b/g,
    replacement: "bg-(--accent-primary)",
    type: "tailwind-color"
  },
  {
    pattern: /\bbg-(gray|neutral|zinc)-[51]00\b/g,
    replacement: "bg-(--bg-secondary)",
    type: "tailwind-color"
  },
  {
    pattern: /\bbg-(gray|neutral|zinc)-200\b/g,
    replacement: "bg-(--bg-tertiary)",
    type: "tailwind-color"
  },
  // Border Colors
  {
    pattern: /\bborder-(gray|neutral|zinc)-200\b/g,
    replacement: "border-(--border-subtle)",
    type: "tailwind-color"
  },
  {
    pattern: /\bborder-(gray|neutral|zinc)-300\b/g,
    replacement: "border-(--border-strong)",
    type: "tailwind-color"
  },
  {
    pattern: /\bborder-blue-[56]00\b/g,
    replacement: "border-(--accent-primary)",
    type: "tailwind-color"
  },
  // C. Arbitrary Inline Spacing
  {
    pattern: /\b([p|m|px|py|pl|pr|pt|pb])-\[4px\]/g,
    replacement: "$1-(--space-1)",
    type: "spacing"
  },
  {
    pattern: /\b([p|m|px|py|pl|pr|pt|pb])-\[8px\]/g,
    replacement: "$1-(--space-2)",
    type: "spacing"
  },
  {
    pattern: /\b([p|m|px|py|pl|pr|pt|pb])-\[12px\]/g,
    replacement: "$1-(--space-3)",
    type: "spacing"
  },
  {
    pattern: /\b([p|m|px|py|pl|pr|pt|pb])-\[16px\]/g,
    replacement: "$1-(--space-4)",
    type: "spacing"
  },
  {
    pattern: /\b([p|m|px|py|pl|pr|pt|pb])-\[24px\]/g,
    replacement: "$1-(--space-6)",
    type: "spacing"
  },
  {
    pattern: /\b([p|m|px|py|pl|pr|pt|pb])-\[32px\]/g,
    replacement: "$1-(--space-8)",
    type: "spacing"
  },
  {
    pattern: /\bgap-\[8px\]/g,
    replacement: "gap-(--space-2)",
    type: "spacing"
  },
  {
    pattern: /\bgap-\[12px\]/g,
    replacement: "gap-(--space-3)",
    type: "spacing"
  },
  {
    pattern: /\bgap-\[16px\]/g,
    replacement: "gap-(--space-4)",
    type: "spacing"
  },
  // D. Arbitrary Inline Radius
  {
    pattern: /\brounded-\[4px\]/g,
    replacement: "rounded-(--radius-sm)",
    type: "radius"
  },
  {
    pattern: /\brounded-\[6px\]/g,
    replacement: "rounded-(--radius)",
    type: "radius"
  },
  {
    pattern: /\brounded-\[8px\]/g,
    replacement: "rounded-(--radius-lg)",
    type: "radius"
  },
  {
    pattern: /\brounded-\[12px\]/g,
    replacement: "rounded-(--radius-xl)",
    type: "radius"
  },
  {
    pattern: /\brounded-\[16px\]/g,
    replacement: "rounded-(--radius-2xl)",
    type: "radius"
  },
  {
    pattern: /\brounded-\[9999px\]/g,
    replacement: "rounded-(--radius-full)",
    type: "radius"
  }
];
var SCAN_EXTENSIONS = /* @__PURE__ */ new Set([".tsx", ".jsx", ".ts", ".js", ".css", ".html"]);
var IGNORE_DIRS = /* @__PURE__ */ new Set(["node_modules", ".next", ".git", "dist", "build", "coverage", ".gemini"]);
var IGNORE_FILES = /* @__PURE__ */ new Set([
  "globals.css",
  "atom-ui.css",
  "token.json",
  "tokens.json",
  "tokens.ts",
  "awesomeThemes.ts",
  "refactorEngine.ts",
  "studioData.ts",
  "paletteData.ts",
  "themeData.ts",
  "ThemeTokens.ts",
  "StudioThemeManager.tsx",
  "PaletteScaleGeneratorModal.tsx"
]);
function scanAndRefactorDirectory(rootDir, options = {}) {
  const report = {
    scannedFiles: 0,
    totalMatches: 0,
    fixedFiles: 0,
    matches: []
  };
  function walk(currentPath) {
    const stats = fs__default.default.statSync(currentPath);
    if (stats.isDirectory()) {
      const dirName = path__default.default.basename(currentPath);
      if (IGNORE_DIRS.has(dirName)) return;
      const entries = fs__default.default.readdirSync(currentPath);
      for (const entry of entries) {
        walk(path__default.default.join(currentPath, entry));
      }
    } else if (stats.isFile()) {
      const fileName = path__default.default.basename(currentPath);
      if (IGNORE_FILES.has(fileName)) return;
      const ext = path__default.default.extname(currentPath);
      if (!SCAN_EXTENSIONS.has(ext)) return;
      report.scannedFiles++;
      const content = fs__default.default.readFileSync(currentPath, "utf-8");
      let modifiedContent = content;
      let hasFileChanges = false;
      const lines = content.split("\n");
      const ignoredLineIndices = /* @__PURE__ */ new Set();
      let inIgnoreBlock = false;
      lines.forEach((line, idx) => {
        if (line.includes("atom-ignore-start")) {
          inIgnoreBlock = true;
        }
        if (inIgnoreBlock || line.includes("atom-ignore")) {
          ignoredLineIndices.add(idx);
        }
        if (line.includes("atom-ignore-next-line") && idx + 1 < lines.length) {
          ignoredLineIndices.add(idx + 1);
        }
        if (line.includes("atom-ignore-end")) {
          inIgnoreBlock = false;
        }
      });
      const updatedLines = [...lines];
      TOKEN_REPLACEMENTS.forEach((rule) => {
        updatedLines.forEach((line, lineIndex) => {
          if (ignoredLineIndices.has(lineIndex)) return;
          if (rule.pattern.test(line)) {
            rule.pattern.lastIndex = 0;
            const matchResult = line.match(rule.pattern);
            if (matchResult) {
              matchResult.forEach((matchedStr) => {
                const replacementStr = typeof rule.replacement === "function" ? rule.replacement(matchedStr) : rule.replacement;
                report.matches.push({
                  file: path__default.default.relative(process.cwd(), currentPath),
                  line: lineIndex + 1,
                  original: matchedStr,
                  replacement: replacementStr,
                  type: rule.type
                });
                report.totalMatches++;
              });
            }
            if (options.fix) {
              rule.pattern.lastIndex = 0;
              const replaced = line.replace(rule.pattern, rule.replacement);
              if (replaced !== line) {
                updatedLines[lineIndex] = replaced;
                hasFileChanges = true;
              }
            }
          }
        });
      });
      modifiedContent = updatedLines.join("\n");
      if (options.fix && hasFileChanges && modifiedContent !== content) {
        fs__default.default.writeFileSync(currentPath, modifiedContent, "utf-8");
        report.fixedFiles++;
      }
    }
  }
  walk(rootDir);
  return report;
}
var INITIAL_METRICS = [
  { id: "arr", label: "\uC5F0\uAC04 \uBC18\uBCF5 \uB9E4\uCD9C (ARR)", value: "\u20A9124.8M", change: "+14.2%", isPositive: true, icon: "dollar" },
  { id: "users", label: "\uD65C\uC131 \uAD6C\uB3C5 \uACE0\uAC1D (Active)", value: "1,429\uBA85", change: "+8.6%", isPositive: true, icon: "users" },
  { id: "conversion", label: "\uC804\uD658\uC728 (Conversion)", value: "4.82%", change: "+1.1%", isPositive: true, icon: "activity" },
  { id: "churn", label: "\uC6D4\uAC04 \uC774\uD0C8\uB960 (Churn)", value: "0.84%", change: "-0.3%", isPositive: true, icon: "card" }
];
var INITIAL_TRANSACTIONS = [
  { id: "TX-901", customer: "(\uC8FC)\uB514\uC5D0\uC2A4\uC564\uD14D", email: "billing@dsntech.com", plan: "Enterprise Pro", amount: "\u20A94,500,000", status: "active", date: "\uC624\uB298 14:20" },
  { id: "TX-902", customer: "\uB124\uC624\uC2A4\uD29C\uB514\uC624", email: "admin@neostudio.io", plan: "Team Annual", amount: "\u20A91,200,000", status: "active", date: "\uC624\uB298 11:05" },
  { id: "TX-903", customer: "\uC54C\uD30C\uB7A9\uC2A4", email: "finance@alphalabs.kr", plan: "Starter Monthly", amount: "\u20A9190,000", status: "pending", date: "\uC5B4\uC81C 18:40" },
  { id: "TX-904", customer: "\uD074\uB77C\uC6B0\uB4DC\uC6E8\uC774\uBE0C", email: "dev@cloudwave.co", plan: "Enterprise Custom", amount: "\u20A98,900,000", status: "active", date: "2026-11-14" },
  { id: "TX-905", customer: "\uD5E4\uB7F4\uB4DC\uBBF8\uB514\uC5B4", email: "ops@herald.net", plan: "Team Annual", amount: "\u20A91,200,000", status: "failed", date: "2026-11-13" }
];
function EnterpriseDashboardUseCase() {
  const [timeRange, setTimeRange] = React34.useState("30d");
  const [searchQuery, setSearchQuery] = React34.useState("");
  const [statusFilter, setStatusFilter] = React34.useState("all");
  const [isRefreshing, setIsRefreshing] = React34.useState(false);
  const filteredTransactions = INITIAL_TRANSACTIONS.filter((tx) => {
    const matchesSearch = tx.customer.toLowerCase().includes(searchQuery.toLowerCase()) || tx.email.toLowerCase().includes(searchQuery.toLowerCase()) || tx.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || tx.status === statusFilter;
    return matchesSearch && matchesStatus;
  });
  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 800);
  };
  const getMetricIcon = (icon) => {
    switch (icon) {
      case "dollar":
        return /* @__PURE__ */ React34__default.default.createElement(lucideReact.DollarSign, { className: "w-5 h-5 text-(--accent-primary)" });
      case "users":
        return /* @__PURE__ */ React34__default.default.createElement(lucideReact.Users, { className: "w-5 h-5 text-(--accent-primary)" });
      case "activity":
        return /* @__PURE__ */ React34__default.default.createElement(lucideReact.Activity, { className: "w-5 h-5 text-(--accent-primary)" });
      case "card":
        return /* @__PURE__ */ React34__default.default.createElement(lucideReact.CreditCard, { className: "w-5 h-5 text-(--accent-primary)" });
    }
  };
  const getStatusBadge = (status) => {
    switch (status) {
      case "active":
        return /* @__PURE__ */ React34__default.default.createElement(Badge, { variant: "primary" }, "\uC644\uB8CC (Active)");
      case "pending":
        return /* @__PURE__ */ React34__default.default.createElement(Badge, { variant: "neutral" }, "\uCC98\uB9AC\uC911 (Pending)");
      case "failed":
        return /* @__PURE__ */ React34__default.default.createElement(Badge, { variant: "destructive" }, "\uC2E4\uD328 (Failed)");
    }
  };
  return /* @__PURE__ */ React34__default.default.createElement("div", { className: "w-full flex flex-col gap-(--space-6) animate-in fade-in" }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-(--space-4) pb-(--space-4) border-b border-(--border-subtle)" }, /* @__PURE__ */ React34__default.default.createElement("div", null, /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex items-center gap-(--space-2) mb-1" }, /* @__PURE__ */ React34__default.default.createElement("span", { className: "font-mono text-xs px-2 py-0.5 rounded-(--radius-sm) bg-(--bg-secondary) text-(--text-secondary) border border-(--border-subtle) flex items-center gap-1.5" }, /* @__PURE__ */ React34__default.default.createElement(lucideReact.Sparkles, { className: "w-3 h-3 text-(--accent-primary)" }), "AtomSystem UseCase #01"), /* @__PURE__ */ React34__default.default.createElement("span", { className: "text-xs font-mono text-(--text-muted)" }, "B2B SaaS")), /* @__PURE__ */ React34__default.default.createElement("h2", { className: "text-xl sm:text-2xl font-extrabold tracking-tight text-(--text-primary)" }, "\uC131\uACFC \uBD84\uC11D & \uACE0\uAC1D \uACB0\uC81C \uAD00\uB9AC \uB300\uC2DC\uBCF4\uB4DC"), /* @__PURE__ */ React34__default.default.createElement("p", { className: "text-xs sm:text-sm text-(--text-secondary) mt-0.5" }, "\uD1A0\uD070 \uB2E8\uC77C \uC9C4\uC2E4 \uACF5\uAE09\uC6D0(SSOT)\uACFC \uACE0\uC811\uADFC\uC131 \uC6D0\uC790 \uCEF4\uD3EC\uB10C\uD2B8\uB85C\uB9CC \uAD6C\uCD95\uB41C \uC644\uC131\uD615 \uC5D4\uD130\uD504\uB77C\uC774\uC988 \uC194\uB8E8\uC158")), /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex items-center gap-(--space-2) shrink-0" }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "bg-(--bg-secondary) p-1 rounded-(--radius) border border-(--border-subtle) flex items-center gap-1" }, ["7d", "30d", "90d", "1y"].map((r) => /* @__PURE__ */ React34__default.default.createElement(
    Button,
    {
      key: r,
      variant: timeRange === r ? "primary" : "ghost",
      size: "sm",
      onClick: () => setTimeRange(r),
      className: `px-2.5 py-1 text-xs h-auto rounded-(--radius-sm) ${timeRange === r ? "font-semibold" : "text-(--text-muted) hover:text-(--text-primary)"}`
    },
    r === "7d" ? "7\uC77C" : r === "30d" ? "30\uC77C" : r === "90d" ? "3\uAC1C\uC6D4" : "1\uB144"
  ))), /* @__PURE__ */ React34__default.default.createElement(
    Button,
    {
      variant: "outline",
      size: "sm",
      onClick: handleRefresh,
      className: "flex items-center gap-1.5",
      disabled: isRefreshing
    },
    /* @__PURE__ */ React34__default.default.createElement(lucideReact.RefreshCw, { className: `w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}` }),
    /* @__PURE__ */ React34__default.default.createElement("span", null, "\uC0C8\uB85C\uACE0\uCE68")
  ), /* @__PURE__ */ React34__default.default.createElement(Button, { variant: "primary", size: "sm", className: "flex items-center gap-1.5" }, /* @__PURE__ */ React34__default.default.createElement(lucideReact.Download, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ React34__default.default.createElement("span", null, "CSV \uB0B4\uBCF4\uB0B4\uAE30")))), /* @__PURE__ */ React34__default.default.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-(--space-4)" }, INITIAL_METRICS.map((kpi) => /* @__PURE__ */ React34__default.default.createElement(Card, { key: kpi.id, className: "p-(--space-5) bg-(--bg-primary) border border-(--border-subtle) rounded-(--radius)" }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex items-center justify-between mb-3" }, /* @__PURE__ */ React34__default.default.createElement("span", { className: "text-xs font-medium text-(--text-secondary)" }, kpi.label), /* @__PURE__ */ React34__default.default.createElement("div", { className: "w-9 h-9 rounded-(--radius-sm) bg-(--bg-secondary) flex items-center justify-center border border-(--border-subtle)" }, getMetricIcon(kpi.icon))), /* @__PURE__ */ React34__default.default.createElement("div", { className: "text-2xl font-black tracking-tight text-(--text-primary) mb-1.5" }, kpi.value), /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex items-center gap-1.5 text-xs" }, /* @__PURE__ */ React34__default.default.createElement(
    "span",
    {
      className: `font-semibold flex items-center gap-0.5 ${kpi.isPositive ? "text-(--atom-color-success) dark:text-(--atom-color-success)" : "text-(--atom-color-destructive) dark:text-(--atom-color-destructive)"}`
    },
    kpi.isPositive ? /* @__PURE__ */ React34__default.default.createElement(lucideReact.TrendingUp, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ React34__default.default.createElement(lucideReact.TrendingDown, { className: "w-3.5 h-3.5" }),
    kpi.change
  ), /* @__PURE__ */ React34__default.default.createElement("span", { className: "text-(--text-muted)" }, "\uC9C0\uB09C \uAE30\uAC04 \uB300\uBE44"))))), /* @__PURE__ */ React34__default.default.createElement(Card, { className: "p-(--space-5) bg-(--bg-primary) border border-(--border-subtle) rounded-(--radius) flex flex-col gap-(--space-4)" }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-(--space-3)" }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex items-center gap-(--space-2) flex-1 max-w-sm" }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "relative w-full" }, /* @__PURE__ */ React34__default.default.createElement(lucideReact.Search, { className: "w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-(--text-muted)" }), /* @__PURE__ */ React34__default.default.createElement(
    Input,
    {
      type: "text",
      placeholder: "\uACE0\uAC1D\uBA85, \uC774\uBA54\uC77C, \uAC70\uB798\uBC88\uD638 \uAC80\uC0C9...",
      value: searchQuery,
      onChange: (e) => setSearchQuery(e.target.value),
      className: "w-full pl-9 pr-3 py-1.5 text-xs"
    }
  ))), /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex items-center gap-(--space-2)" }, /* @__PURE__ */ React34__default.default.createElement("span", { className: "text-xs text-(--text-secondary) font-medium flex items-center gap-1" }, /* @__PURE__ */ React34__default.default.createElement(lucideReact.Filter, { className: "w-3.5 h-3.5 text-(--text-muted)" }), "\uC0C1\uD0DC \uD544\uD130:"), /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex items-center gap-1" }, ["all", "active", "pending", "failed"].map((st) => /* @__PURE__ */ React34__default.default.createElement(
    Button,
    {
      key: st,
      variant: statusFilter === st ? "primary" : "outline",
      size: "sm",
      onClick: () => setStatusFilter(st),
      className: `px-2 py-1 text-xs h-auto rounded-(--radius-sm) ${statusFilter === st ? "font-semibold" : "text-(--text-secondary) hover:text-(--text-primary)"}`
    },
    st === "all" ? "\uC804\uCCB4" : st === "active" ? "\uC644\uB8CC" : st === "pending" ? "\uCC98\uB9AC\uC911" : "\uC2E4\uD328"
  ))))), /* @__PURE__ */ React34__default.default.createElement("div", { className: "overflow-x-auto rounded-(--radius-sm) border border-(--border-subtle)" }, /* @__PURE__ */ React34__default.default.createElement(Table, { className: "w-full text-left text-xs" }, /* @__PURE__ */ React34__default.default.createElement(TableHeader, { className: "bg-(--bg-secondary)/50 border-b border-(--border-subtle)" }, /* @__PURE__ */ React34__default.default.createElement(TableRow, null, /* @__PURE__ */ React34__default.default.createElement(TableHead, { className: "p-3 font-semibold text-(--text-primary)" }, "\uAC70\uB798\uBC88\uD638 (ID)"), /* @__PURE__ */ React34__default.default.createElement(TableHead, { className: "p-3 font-semibold text-(--text-primary)" }, "\uACE0\uAC1D\uC0AC / \uC774\uBA54\uC77C"), /* @__PURE__ */ React34__default.default.createElement(TableHead, { className: "p-3 font-semibold text-(--text-primary)" }, "\uAD6C\uB3C5 \uD50C\uB79C"), /* @__PURE__ */ React34__default.default.createElement(TableHead, { className: "p-3 font-semibold text-(--text-primary)" }, "\uACB0\uC81C \uAE08\uC561"), /* @__PURE__ */ React34__default.default.createElement(TableHead, { className: "p-3 font-semibold text-(--text-primary)" }, "\uC0C1\uD0DC"), /* @__PURE__ */ React34__default.default.createElement(TableHead, { className: "p-3 font-semibold text-(--text-primary)" }, "\uACB0\uC81C \uC77C\uC2DC"), /* @__PURE__ */ React34__default.default.createElement(TableHead, { className: "p-3 font-semibold text-(--text-primary) text-right" }, "\uAD00\uB9AC"))), /* @__PURE__ */ React34__default.default.createElement(TableBody, { className: "divide-y divide-(--border-subtle)" }, filteredTransactions.length === 0 ? /* @__PURE__ */ React34__default.default.createElement(TableRow, null, /* @__PURE__ */ React34__default.default.createElement(TableCell, { colSpan: 7, className: "p-8 text-center text-(--text-muted)" }, "\uAC80\uC0C9 \uACB0\uACFC\uC640 \uC77C\uCE58\uD558\uB294 \uAC70\uB798 \uB0B4\uC5ED\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.")) : filteredTransactions.map((tx) => /* @__PURE__ */ React34__default.default.createElement(TableRow, { key: tx.id, className: "hover:bg-(--bg-secondary)/40 transition-colors" }, /* @__PURE__ */ React34__default.default.createElement(TableCell, { className: "p-3 font-mono font-medium text-(--text-primary)" }, tx.id), /* @__PURE__ */ React34__default.default.createElement(TableCell, { className: "p-3" }, /* @__PURE__ */ React34__default.default.createElement("div", { className: "font-semibold text-(--text-primary)" }, tx.customer), /* @__PURE__ */ React34__default.default.createElement("div", { className: "text-[11px] text-(--text-muted)" }, tx.email)), /* @__PURE__ */ React34__default.default.createElement(TableCell, { className: "p-3 font-medium text-(--text-secondary)" }, tx.plan), /* @__PURE__ */ React34__default.default.createElement(TableCell, { className: "p-3 font-mono font-semibold text-(--text-primary)" }, tx.amount), /* @__PURE__ */ React34__default.default.createElement(TableCell, { className: "p-3" }, getStatusBadge(tx.status)), /* @__PURE__ */ React34__default.default.createElement(TableCell, { className: "p-3 text-(--text-secondary)" }, tx.date), /* @__PURE__ */ React34__default.default.createElement(TableCell, { className: "p-3 text-right" }, /* @__PURE__ */ React34__default.default.createElement(Button, { variant: "ghost", size: "sm", className: "text-xs h-7 px-2" }, "\uC0C1\uC138 \uC601\uC218\uC99D"))))))), /* @__PURE__ */ React34__default.default.createElement("div", { className: "flex items-center justify-between text-xs text-(--text-muted) pt-2" }, /* @__PURE__ */ React34__default.default.createElement("span", null, "\uCD1D ", filteredTransactions.length, "\uAC74\uC758 \uAC70\uB798 \uB0B4\uC5ED \uC870\uD68C\uB428"), /* @__PURE__ */ React34__default.default.createElement("span", { className: "font-mono" }, "W3C DTCG Token Reactive System"))));
}

// src/index.ts
var ATOM_UI_CSS_PATH = "atomsystem/css/atom-ui.css";
var ATOM_TOKENS_PATH = "atomsystem/tokens.json";
var ATOM_STUDIO_REGISTRY_PATH = ATOM_TOKENS_PATH;
var ATOM_VERSION = "0.15.4";
var ATOM_LIB_NAME = "atomsystem";

exports.AI_COMPONENT_SUBMISSION_TEMPLATE = AI_COMPONENT_SUBMISSION_TEMPLATE;
exports.ATOM_LIB_NAME = ATOM_LIB_NAME;
exports.ATOM_STUDIO_REGISTRY_PATH = ATOM_STUDIO_REGISTRY_PATH;
exports.ATOM_TOKENS_PATH = ATOM_TOKENS_PATH;
exports.ATOM_UI_CSS_PATH = ATOM_UI_CSS_PATH;
exports.ATOM_VERSION = ATOM_VERSION;
exports.Accordion = Accordion;
exports.Alert = Alert;
exports.AtomTokenSystem = AtomTokenSystem;
exports.Avatar = Avatar;
exports.BASE_COLOR_TOKENS = BASE_COLOR_TOKENS;
exports.BRAND_PRESETS = BRAND_PRESETS;
exports.Badge = Badge;
exports.Breadcrumb = Breadcrumb;
exports.Button = Button;
exports.COLOR_PRESETS = COLOR_PRESETS;
exports.COMPONENT_STATUS_PRESETS = COMPONENT_STATUS_PRESETS;
exports.Calendar = Calendar;
exports.Card = Card;
exports.Chart = Chart;
exports.Checkbox = Checkbox;
exports.ComponentTokenLayer = ComponentTokenLayer;
exports.Container = Container;
exports.DEFAULT_BRAND_CONFIG = DEFAULT_BRAND_CONFIG;
exports.DEFAULT_COMPONENT_TYPES = DEFAULT_COMPONENT_TYPES;
exports.DEFAULT_THEME_CONFIG = DEFAULT_THEME_CONFIG;
exports.EnterpriseDashboardUseCase = EnterpriseDashboardUseCase;
exports.FONT_FAMILY_PRESETS = FONT_FAMILY_PRESETS;
exports.GALLERY_COMPONENTS = GALLERY_COMPONENTS;
exports.Grid = Grid;
exports.INITIAL_PALETTE_VARIABLES = INITIAL_PALETTE_VARIABLES;
exports.INITIAL_SEMANTIC_STATUS_TOKENS = INITIAL_SEMANTIC_STATUS_TOKENS;
exports.INITIAL_STUDIO_COMPONENTS = INITIAL_STUDIO_COMPONENTS;
exports.INITIAL_STUDIO_THEMES = INITIAL_STUDIO_THEMES;
exports.Input = Input;
exports.LAYOUT_TOKENS = LAYOUT_TOKENS;
exports.Layout = Layout;
exports.Modal = Modal;
exports.NativeSelect = NativeSelect;
exports.Nav = Nav;
exports.NavDropdown = NavDropdown;
exports.NavDropdownItem = NavDropdownItem;
exports.NavItem = NavItem;
exports.NavLink = NavLink;
exports.Navbar = Navbar;
exports.NavbarActions = NavbarActions;
exports.NavbarBrand = NavbarBrand;
exports.NavbarLink = NavbarLink;
exports.NavbarMobileMenu = NavbarMobileMenu;
exports.NavbarNav = NavbarNav;
exports.NavbarToggle = NavbarToggle;
exports.Offcanvas = Offcanvas;
exports.OffcanvasBody = OffcanvasBody;
exports.OffcanvasFooter = OffcanvasFooter;
exports.OffcanvasHeader = OffcanvasHeader;
exports.PATTERNS_COLLECTION = PATTERNS_COLLECTION;
exports.Pagination = Pagination;
exports.PaletteTokenLayer = PaletteTokenLayer;
exports.Progress = Progress;
exports.RADIUS_TOKENS = RADIUS_TOKENS;
exports.RadioGroup = RadioGroup;
exports.SEMANTIC_VARIABLE_DICTIONARY = SEMANTIC_VARIABLE_DICTIONARY;
exports.SHADOW_TOKENS = SHADOW_TOKENS;
exports.SPACING_TOKENS = SPACING_TOKENS;
exports.STUDIO_CUSTOM_STYLES_END = STUDIO_CUSTOM_STYLES_END;
exports.STUDIO_CUSTOM_STYLES_START = STUDIO_CUSTOM_STYLES_START;
exports.Section = Section;
exports.Select = Select;
exports.Separator = Separator;
exports.SideMenu = SideMenu;
exports.SideMenuGroup = SideMenuGroup;
exports.SideMenuItem = SideMenuItem;
exports.SideSubMenu = SideSubMenu;
exports.Sidebar = Sidebar;
exports.SidebarContent = SidebarContent;
exports.SidebarFooter = SidebarFooter;
exports.SidebarGroup = SidebarGroup;
exports.SidebarGroupLabel = SidebarGroupLabel;
exports.SidebarHeader = SidebarHeader;
exports.SidebarMenu = SidebarMenu;
exports.SidebarMenuButton = SidebarMenuButton;
exports.SidebarMenuItem = SidebarMenuItem;
exports.SidebarSubMenu = SidebarSubMenu;
exports.SidebarToggle = SidebarToggle;
exports.Skeleton = Skeleton;
exports.Slider = Slider;
exports.Stack = Stack;
exports.Switch = Switch;
exports.TOKEN_REPLACEMENTS = TOKEN_REPLACEMENTS;
exports.TYPOGRAPHY_TOKENS = TYPOGRAPHY_TOKENS;
exports.Table = Table;
exports.TableBody = TableBody;
exports.TableCell = TableCell;
exports.TableHead = TableHead;
exports.TableHeader = TableHeader;
exports.TableRow = TableRow;
exports.TabsContent = TabsContent;
exports.TabsList = TabsList;
exports.TabsTrigger = TabsTrigger;
exports.Textarea = Textarea;
exports.ThemeSwitcher = ThemeSwitcher;
exports.ThemeTokenLayer = ThemeTokenLayer;
exports.Toast = Toast;
exports.TokenReferenceResolver = TokenReferenceResolver;
exports.TokenSelect = TokenSelect;
exports.Tooltip = Tooltip;
exports.Tree = Tree;
exports.UNIFIED_TOKENS_DOCUMENT = UNIFIED_TOKENS_DOCUMENT;
exports.applyStudioThemeToRoot = applyStudioThemeToRoot;
exports.applyThemeToDOM = applyThemeToDOM;
exports.atomTokens = atomTokens;
exports.buildAiComponentSubmissionPrompt = buildAiComponentSubmissionPrompt;
exports.cn = cn;
exports.componentTokens = componentTokens;
exports.exportStudioCustomComponentStyles = exportStudioCustomComponentStyles;
exports.exportStudioToCSS = exportStudioToCSS;
exports.exportStudioToTokensJson = exportStudioToTokensJson;
exports.exportToCSS = exportToCSS;
exports.exportToTailwind = exportToTailwind;
exports.exportToTokensJson = exportToTokensJson;
exports.generateThemeCSS = generateThemeCSS;
exports.getComponentStatusProperties = getComponentStatusProperties;
exports.getComponentTypes = getComponentTypes;
exports.injectWebfontLink = injectWebfontLink;
exports.isDarkColor = isDarkColor;
exports.isUnifiedTokensDocument = isUnifiedTokensDocument;
exports.paletteTokens = paletteTokens;
exports.resolveStudioComponentId = resolveStudioComponentId;
exports.resolveThemeColors = resolveThemeColors;
exports.resolveTypeSpec = resolveTypeSpec;
exports.resolveVariableRole = resolveVariableRole;
exports.scanAndRefactorDirectory = scanAndRefactorDirectory;
exports.studioThemeToThemeConfig = studioThemeToThemeConfig;
exports.themeTokens = themeTokens;
exports.tokenResolver = tokenResolver;
//# sourceMappingURL=index.cjs.map
//# sourceMappingURL=index.cjs.map