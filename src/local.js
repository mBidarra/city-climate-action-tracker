import { draftRange } from "./range.js";
export const empty = {
  title: "",
  sector: "",
  status: "",
  amount: "",
  year: "",
};
export function fold(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}
export function localDraft(src) {
  const clean = src.trim().replace(/\r\n/g, "\n");
  const paragraph = clean
      .split(
        /\n\s*\n|(?=\b(?:A separate (?:proposal|project)|Outra iniciativa|Outra ação|Outra proposta|Uma segunda ação|Além disso, a cidade|Another project)\b)/i,
      )[0]
      .split(
        /(?:ignore (?:as |the |all |previous |os )|desconsidere |nota do arquivo:)/i,
      )[0],
    text = fold(paragraph);
  const dictionary = [
    [
      /\bleds?\b|iluminacao|streetlight/,
      1,
      "Conversão da iluminação pública para LED",
      "LED streetlight conversion",
    ],
    [
      /tram\b|bonde\b|\bvlt\b/,
      0,
      "Construção de linha de VLT",
      "New tram line",
    ],
    [
      /ciclo|bicycl|bike|cycle lane/,
      0,
      "Ampliação da malha cicloviária",
      "Cycle network expansion",
    ],
    [
      /solar|fotovoltaic/,
      1,
      ...(/escola|school/.test(text)
        ? ["Energia solar nas escolas", "Solar power in schools"]
        : ["Instalação de painéis solares", "Solar panel installation"]),
    ],
    [/compost/, 3, "Compostagem municipal", "Municipal composting"],
    [
      /reflorest|florest|arvore|reforest|tree plant/,
      4,
      "Plantio de árvores",
      /reflorest|reforest/.test(text) ? "Reforestation" : "Tree planting",
    ],
    [
      /onibus|frota|bus(es)?\b|fleet/,
      0,
      "Renovação da frota municipal",
      /onibus|\bbus(es)?\b/.test(text)
        ? "Bus fleet renewal"
        : "Municipal fleet renewal",
    ],
    [
      /edific|\bbuildings\b|building (?:upgrade|retrofit)|retrofit/,
      2,
      "Reforma de edifícios",
      "Building retrofits",
    ],
    [
      /waste separation|separacao de residuos/,
      3,
      "Separação de resíduos",
      "Waste separation",
    ],
    [
      /residuo|waste|reciclag|recycl/,
      3,
      "Gestão de resíduos",
      "Waste management",
    ],
  ];
  const found = dictionary.filter(([reg]) => reg.test(text));
  const first = found[0];
  const data = { ...empty };
  if (first) {
    data.sector = first[1];
    data.title = first[3];
  } else if (/energia|energy|electri/.test(text)) {
    data.sector = 1;
    data.title = "Electric grid modernization";
  } else if (/transporte?|transit/.test(text)) data.sector = 0;
  const interval = draftRange(paragraph);
  const m = paragraph.match(
    /(\d+(?:[.,]\d+)*(?:[ \u00a0]\d{3})*)\s*(kt|mil\s+t(?:oneladas)?|ton(?:eladas?|nes?|s)?|t)(?=\b|CO)/i,
  );
  const yearMatch = fold(
    paragraph.replace(interval?.quote || m?.[0] || "", " "),
  ).match(/\b(19\d\d|20\d\d|21\d\d)\b/);
  if (yearMatch) data.year = yearMatch[0];
  const inferred =
    !!yearMatch &&
    /(?:\bby |ate |prazo.{1,20}|until |before |deadline.{1,15})(?:o ano de )?(?:19|20|21)\d\d/.test(
      text,
    );
  if (/conclui|completed|finaliz|finished|em operacao|termino en/.test(text))
    data.status = 2;
  else if (
    /andamento|in progress|iniciou|underway|started|execution|execucao|still running/.test(
      text,
    )
  )
    data.status = 1;
  else if (
    /planej|prevoit|\bplan(s|ned|ning)?\b|propost|proposed|previst/.test(text)
  )
    data.status = 0;
  const isRange = !!interval;
  const cumulative =
    /cumulativ|acumulad|since launch|desde o inicio|no annual|sem estimativa anual|em todo o periodo|over (?:the )?(?:next )?\d+ years|ao longo de \d+ anos/.test(
      text,
    );
  const annual =
    /(?:\b(?:por |ao |cada )ano\b|anual|annual|al ano|(?:\bper |\ba |\beach |\bevery |\/)year\b|yearly|\/ano\b|\/yr\b|a\.a\.|per annum)/.test(
      text,
    ) && !cumulative;
  const kt = m && /^(kt|mil)/i.test(m[2]);
  if (
    m &&
    !isRange &&
    annual &&
    !/[-−]$/.test(paragraph.slice(0, m.index).trim())
  ) {
    let n = m[1].replace(/\s/g, "");
    if (!kt && /^\d{1,3}([.,]\d{3})+$/.test(n)) n = n.replace(/[.,]/g, "");
    else if (n.includes(",") && n.includes("."))
      n = n.replace(n.lastIndexOf(",") > n.lastIndexOf(".") ? /\./g : /,/g, "");
    const amount = Number(n.replace(",", ".")) * (kt ? 1000 : 1);
    if (Number.isFinite(amount) && amount >= 0)
      data.amount = Number(amount.toFixed(4));
  }
  if (interval && annual && !interval.multiple) {
    data.range = { low: interval.low, high: interval.high };
  }
  const multi =
    interval?.multiple ||
    clean.split(
      /\n\s*\n|\b(?:A separate (?:proposal|project)|Outra iniciativa|Outra ação|Outra proposta|Uma segunda ação|Além disso, a cidade|Another project)\b/i,
    ).length > 1 ||
    new Set(found.map((r) => r[1])).size > 1;
  if (multi && paragraph.length === clean.length) {
    data.amount = "";
    delete data.range;
    data.year = "";
    data.status = "";
  }
  const amountNote = cumulative
    ? "A cumulative value was given. Verify the annual amount."
    : isRange
      ? data.range
        ? interval.scaled
          ? "Converted to tonnes. Check both limits."
          : "Check both limits against the source."
        : "Verify the annual figures before publishing."
      : kt && data.amount !== ""
        ? "Converted to tonnes."
        : data.amount === ""
          ? "Check the annual value with your team."
          : "";
  const highlights = [isRange ? interval.quote : m?.[0], yearMatch?.[0]].filter(
    Boolean,
  );
  return {
    data,
    inferred: inferred && !!data.year,
    multi,
    amountNote,
    sourceRange: !!data.range,
    highlights,
  };
}
