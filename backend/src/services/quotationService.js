const templateRepository = require("../repositories/templateRepository");
const { evaluateExpression } = require("../utils/expressionEvaluator");
const { httpError } = require("../utils/httpError");

function round2(value) {
  return Number(value.toFixed(2));
}

function round3(value) {
  return Number(value.toFixed(3));
}

function ensurePositiveMeasure(value, label) {
  const numericValue = Number(value);

  if (!Number.isFinite(numericValue) || numericValue <= 0) {
    throw httpError(`${label} debe ser un numero mayor a cero.`);
  }

  return numericValue;
}

function convertQuantity(rule, quantityWithWaste) {
  const material = rule.material;

  switch (material.tipo) {
    case "perfil": {
      if (rule.unidadResultado !== "mm") {
        throw httpError(`La regla del perfil ${material.nombre} debe devolver mm.`);
      }

      if (!Number.isFinite(material.kgPorMetro) || material.kgPorMetro <= 0) {
        throw httpError(`El perfil ${material.nombre} no tiene kg por metro configurado.`);
      }

      const metros = quantityWithWaste / 1000;
      const kilos = metros * material.kgPorMetro;

      return {
        cantidadBaseConvertida: round3(metros),
        unidadBaseConvertida: "m",
        cantidadFinal: round3(kilos),
        unidadFinal: "kg",
        detalleCantidad: `${round3(metros)} m -> ${round3(kilos)} kg`,
      };
    }
    case "vidrio": {
      if (rule.unidadResultado !== "mm2") {
        throw httpError(`La regla del vidrio ${material.nombre} debe devolver mm2.`);
      }

      const metrosCuadrados = quantityWithWaste / 1000000;

      return {
        cantidadBaseConvertida: round3(metrosCuadrados),
        unidadBaseConvertida: "m2",
        cantidadFinal: round3(metrosCuadrados),
        unidadFinal: "m2",
        detalleCantidad: `${round3(metrosCuadrados)} m2`,
      };
    }
    case "accesorio": {
      if (rule.unidadResultado !== "unidad") {
        throw httpError(`La regla del accesorio ${material.nombre} debe devolver unidades.`);
      }

      const unidades = Math.ceil(quantityWithWaste);

      return {
        cantidadBaseConvertida: unidades,
        unidadBaseConvertida: "unidad",
        cantidadFinal: unidades,
        unidadFinal: "unidad",
        detalleCantidad: `${unidades} unidad(es)`,
      };
    }
    default:
      throw httpError(`Tipo de material no soportado: ${material.tipo}.`);
  }
}

function calculateQuotation({ plantillaId, ancho, alto }) {
  const numericTemplateId = Number(plantillaId);
  const width = ensurePositiveMeasure(ancho, "Ancho");
  const height = ensurePositiveMeasure(alto, "Alto");

  const template = templateRepository.getTemplateById(numericTemplateId);

  if (!template) {
    throw httpError("La plantilla seleccionada no existe.", 404);
  }

  const rules = templateRepository.getTemplateRules(numericTemplateId);

  if (rules.length === 0) {
    throw httpError("La plantilla no tiene materiales configurados.");
  }

  const variables = { ancho: width, alto: height };

  const items = rules.map((rule) => {
    const cantidadBase =
      rule.modoCalculo === "formula"
        ? evaluateExpression(rule.formula, variables)
        : Number(rule.cantidadFija);

    if (!Number.isFinite(cantidadBase)) {
      throw httpError(`No se pudo calcular el material ${rule.material.nombre}.`);
    }

    if (cantidadBase < 0) {
      throw httpError(`La regla de ${rule.material.nombre} produjo una cantidad negativa.`);
    }

    const cantidadConMerma = cantidadBase * (1 + rule.mermaPct / 100);
    const conversion = convertQuantity(rule, cantidadConMerma);
    const subtotal = round2(conversion.cantidadFinal * rule.material.precioUnitario);

    return {
      reglaId: rule.id,
      materialId: rule.materialId,
      material: rule.material.nombre,
      tipo: rule.material.tipo,
      modoCalculo: rule.modoCalculo,
      formula: rule.formula,
      cantidadBase: round3(cantidadBase),
      unidadBase: rule.unidadResultado,
      cantidadConMerma: round3(cantidadConMerma),
      mermaPct: round3(rule.mermaPct),
      cantidadBaseConvertida: conversion.cantidadBaseConvertida,
      unidadBaseConvertida: conversion.unidadBaseConvertida,
      cantidadFinal: conversion.cantidadFinal,
      unidadFinal: conversion.unidadFinal,
      detalleCantidad: conversion.detalleCantidad,
      precioUnitario: round2(rule.material.precioUnitario),
      subtotal,
    };
  });

  return {
    plantilla: {
      id: template.id,
      nombre: template.nombre,
    },
    medidas: {
      ancho: width,
      alto: height,
      unidad: "mm",
    },
    items,
    total: round2(items.reduce((accumulator, item) => accumulator + item.subtotal, 0)),
  };
}

module.exports = {
  calculateQuotation,
};
