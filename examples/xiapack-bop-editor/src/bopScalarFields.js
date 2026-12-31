export const bopScalarFields = {
  initialValue: "initial_value",
  leftSide: "left_side",
  rightSide: "right_side",
  decisionCategory: "decision_category",
  id: "id",
  icon: "icon",
  min: "min",
  max: "max",
}

export function validateBopScalarField(t, property, value, kind, item) {
  if (kind !== "number") return ""
  const number = Number(value)
  if (!Number.isFinite(number) || number < -1 || number > 1) return t("invalidNumber")
  if (property === "min" && number >= Number(item.max)) return t("rangeOrder")
  if (property === "max" && number <= Number(item.min)) return t("rangeOrder")
  return ""
}
