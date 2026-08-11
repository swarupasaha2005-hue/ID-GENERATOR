// Geometry of the photo placeholder and text fields within the HH Goa 2026
// Builder ID Card artwork.

export interface PlaceholderGeometry {
  cx: number;
  cy: number;
  r: number;
}

export interface TextRowStyle {
  label: string; // e.g. "NAME" — baked into the export, not just the form UI
  y: number; // shared baseline y (in card-space) for both the label and the value on this row
  minFontSize: number;
}

export interface TextFieldsStyle {
  x: number; // left x (in card-space) where every row's label starts
  gap: number; // px gap between the label and the value, in card-space
  rightEdge: number; // max x (in card-space) the value text may reach before shrinking
  // Single shared typography used for NAME / name / ROLE / role — labels and
  // values must render visually identically, per the card's own typography.
  fontFamily: string;
  fontWeight: string; // e.g. "600"
  fontStyle: string; // e.g. "normal"
  fontSize: number;
  color: string;
  name: TextRowStyle;
  role: TextRowStyle;
}

export interface CardTemplate {
  id: "builder";
  width: number;
  height: number;
  placeholder: PlaceholderGeometry;
  textFields?: TextFieldsStyle;
}

/**
 * HH Goa 2026 "Builder ID Card" template — 1774x887 canvas, a circular
 * photo placeholder, and inline "LABEL   value" rows (name / role) measured
 * from the supplied card artwork's "Your Name" / "Your Role" area.
 */
export const BUILDER_TEMPLATE: CardTemplate = {
  id: "builder",
  width: 1774,
  height: 887,
  placeholder: { cx: 888, cy: 361, r: 262 },
  textFields: {
    x: 727,
    gap: 20,
    rightEdge: 1050, // stays clear of the sparkle accent / chalkboard sign on the right
    fontFamily: "'Helvetica Neue', Arial, sans-serif",
    fontWeight: "700",
    fontStyle: "normal",
    fontSize: 32,
    color: "#fbc9d9",
    name: {
      label: "NAME:",
      y: 758,
      minFontSize: 22,
    },
    role: {
      label: "ROLE:",
      y: 826,
      minFontSize: 20,
    },
  },
};
