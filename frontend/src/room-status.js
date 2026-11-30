export const ROOM_STATUSES = [
  { key: "available", label: "Disponível" },
  { key: "occupied", label: "Em uso" },
  { key: "it", label: "Em uso pela TI" },
  { key: "cleaning", label: "Em uso pela limpeza" },
];

export function roomStatus(room) {
  if (room.estado === "disponivel") return ROOM_STATUSES[0];
  if (room.estado === "manutencao") return { key: "maintenance", label: "Manutenção" };
  if (room.estado !== "em_uso") return { key: "unknown", label: "Verificar estado" };
  if (room.responsavel_perfil === "limpeza") return ROOM_STATUSES[3];
  if (room.responsavel_perfil === "ti") return ROOM_STATUSES[2];
  return ROOM_STATUSES[1];
}

export function usageDate(value, locale = "pt-BR") {
  if (!value) return locale === "es-UY" ? "Hora no informada" : "Horário não informado";
  const parsed = new Date(value.replace(" ", "T") + "Z");
  if (Number.isNaN(parsed.getTime())) return locale === "es-UY" ? "Hora no informada" : "Horário não informado";
  return parsed.toLocaleString(locale, { timeZone: "America/Montevideo" });
}

export function roomUsage(room, locale = "pt-BR") {
  if (room.estado !== "em_uso") return null;
  return {
    name: room.responsavel_nome || (room.responsavel == null ? (locale === "es-UY" ? "Apertura por portería / sin responsable" : "Abertura pela portaria / sem responsável") : (locale === "es-UY" ? "Responsable no informado" : "Responsável não informado")),
    enrollment: Number(room.responsavel_externo) ? (locale === "es-UY" ? "NDA (persona externa)" : "NDA (pessoa externa)") : room.responsavel_matricula || (locale === "es-UY" ? "No informada" : "Não informada"),
    since: room.uso_desde ? usageDate(room.uso_desde, locale) : (locale === "es-UY" ? "Hora exacta desconocida" : "Horário exato desconhecido"),
    received: !room.uso_desde && room.uso_recebido_em ? usageDate(room.uso_recebido_em, locale) : null,
  };
}

// Centros aproximados de ambientes visíveis. São sugestões de placeholder,
// NÃO uma associação validada entre os números das salas e a planta física.
const SUGGESTED_CENTERS = {
  "Andar 1": [[43, 84], [56, 85], [32, 84], [70, 77], [77, 51], [21, 38], [24, 55], [30, 16], [77, 20], [59, 71], [50, 70], [21, 84], [56, 92]],
  "Andar 2": [[42, 82], [54, 82], [32, 82], [21, 82], [21, 57], [21, 32], [23, 15], [35, 17], [49, 22], [63, 24], [50, 32], [60, 33], [84, 38], [87, 23], [31, 53], [65, 84]],
  "Andar 3": [[43, 82], [30, 82], [34, 55], [52, 39], [49, 23], [35, 19], [63, 25], [60, 39], [23, 15], [21, 92], [21, 43], [21, 55], [81, 39], [87, 27], [78, 70], [66, 39], [77, 24]],
};

export function hasMapPosition(room) {
  return room.mapa_x != null && room.mapa_y != null &&
    Number.isFinite(Number(room.mapa_x)) && Number.isFinite(Number(room.mapa_y)) &&
    Number(room.mapa_x) >= 0 && Number(room.mapa_x) <= 100 &&
    Number(room.mapa_y) >= 0 && Number(room.mapa_y) <= 100;
}

export function markerPosition(room, index, floor) {
  if (hasMapPosition(room)) return { x: Number(room.mapa_x), y: Number(room.mapa_y), provisional: false };
  const center = SUGGESTED_CENTERS[floor]?.[index];
  // Excedentes ficam na margem, em vez de inventar novos ambientes na planta.
  const [x, y] = center || [5 + (index % 19) * 5, 97];
  return { x, y, provisional: true };
}

export function relativePosition(clientX, clientY, rect) {
  if (rect.width <= 0 || rect.height <= 0) return null;
  const clamp = value => Math.round(Math.max(0, Math.min(100, value)) * 1000) / 1000;
  return { mapa_x: clamp((clientX - rect.left) / rect.width * 100), mapa_y: clamp((clientY - rect.top) / rect.height * 100) };
}
