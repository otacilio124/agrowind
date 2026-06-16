import api from "./client";

export const getRainfallReport = (start, end) =>
  api.get("/reports/rainfall/", { params: { start, end } });
