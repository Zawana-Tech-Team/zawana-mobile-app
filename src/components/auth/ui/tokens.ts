import { StyleSheet } from "react-native";
export const authColors = {
  navy: "#252720",
  muted: "#6F7267",
  paper: "#FAF9F5",
  outline: "#DEDFD5",
  gold: "#DFB449",
  goldDark: "#89691F",
  error: "#AD4142",
  success: "#327562",
} as const;
// Platform typography until an authorized brand font is bundled.
export const authText = StyleSheet.create({
  title: {
    color: authColors.navy,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "600",
    letterSpacing: -1.1,
  },
  body: { color: authColors.muted, fontSize: 15, lineHeight: 23 },
  label: {
    color: authColors.navy,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "500",
  },
  link: { color: authColors.goldDark, fontSize: 14, fontWeight: "600" },
});
