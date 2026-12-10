/** Сумма в рублях с пробелом вместо неразрывного пробела: так её можно найти текстом. */
export const formatRub = (value: number) =>
  `${value
    .toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    .replace(/\u00a0/g, " ")} ₽`;
