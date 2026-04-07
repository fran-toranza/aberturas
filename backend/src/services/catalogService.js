const materialRepository = require("../repositories/materialRepository");
const templateRepository = require("../repositories/templateRepository");
const { validateExpression } = require("../utils/expressionEvaluator");
const { httpError } = require("../utils/httpError");

const UNIT_BY_TYPE = {
  perfil: "kg",
  vidrio: "m2",
  accesorio: "unidad",
};

const RESULT_UNIT_BY_TYPE = {
  perfil: "mm",
  vidrio: "mm2",
  accesorio: "unidad",
};

function listMaterials() {
  return materialRepository.getAllMaterials();
}

function createMaterial(input) {
  const nombre = String(input.nombre || "").trim();
  const tipo = String(input.tipo || "").trim();
  const precioUnitario = Number(input.precioUnitario);
  const kgPorMetroValue =
    input.kgPorMetro === "" || input.kgPorMetro === undefined || input.kgPorMetro === null
      ? null
      : Number(input.kgPorMetro);

  if (!nombre) {
    throw httpError("El nombre del material es obligatorio.");
  }

  if (!Object.prototype.hasOwnProperty.call(UNIT_BY_TYPE, tipo)) {
    throw httpError("El tipo de material es invalido.");
  }

  if (!Number.isFinite(precioUnitario) || precioUnitario < 0) {
    throw httpError("El precio unitario debe ser un numero valido.");
  }

  if (tipo === "perfil") {
    if (!Number.isFinite(kgPorMetroValue) || kgPorMetroValue <= 0) {
      throw httpError("Los perfiles requieren kg por metro mayor a cero.");
    }
  }

  if (tipo !== "perfil" && kgPorMetroValue !== null) {
    throw httpError("Solo los perfiles deben informar kg por metro.");
  }

  try {
    return materialRepository.createMaterial({
      nombre,
      tipo,
      unidadCompra: UNIT_BY_TYPE[tipo],
      precioUnitario,
      kgPorMetro: kgPorMetroValue,
    });
  } catch (error) {
    if (String(error.message).includes("UNIQUE")) {
      throw httpError("Ya existe un material con ese nombre.");
    }

    throw error;
  }
}

function listTemplates() {
  return templateRepository.getAllTemplates();
}

function getTemplateDetail(templateId) {
  const template = templateRepository.getTemplateById(templateId);

  if (!template) {
    throw httpError("La plantilla no existe.", 404);
  }

  return {
    ...template,
    reglas: templateRepository.getTemplateRules(templateId),
  };
}

function createTemplate(input) {
  const nombre = String(input.nombre || "").trim();

  if (!nombre) {
    throw httpError("El nombre de la plantilla es obligatorio.");
  }

  try {
    return templateRepository.createTemplate({ nombre });
  } catch (error) {
    if (String(error.message).includes("UNIQUE")) {
      throw httpError("Ya existe una plantilla con ese nombre.");
    }

    throw error;
  }
}

function addRuleToTemplate(templateId, input) {
  const template = templateRepository.getTemplateById(templateId);

  if (!template) {
    throw httpError("La plantilla indicada no existe.", 404);
  }

  const materialId = Number(input.materialId);
  const modoCalculo = String(input.modoCalculo || "").trim();
  const material = materialRepository.getMaterialById(materialId);

  if (!material) {
    throw httpError("El material seleccionado no existe.");
  }

  if (!["formula", "fijo"].includes(modoCalculo)) {
    throw httpError("El modo de calculo es invalido.");
  }

  const unidadResultado = String(input.unidadResultado || "").trim();
  const expectedUnit = RESULT_UNIT_BY_TYPE[material.tipo];

  if (unidadResultado !== expectedUnit) {
    throw httpError(
      `La unidad de resultado para ${material.tipo} debe ser ${expectedUnit}.`,
    );
  }

  const mermaPct = Number(input.mermaPct ?? 0);
  const ordenIngresado = Number(input.orden);
  const orden = Number.isFinite(ordenIngresado)
    ? ordenIngresado
    : templateRepository.getRuleCountByTemplateId(templateId) + 1;

  if (!Number.isFinite(mermaPct) || mermaPct < 0) {
    throw httpError("La merma debe ser un numero mayor o igual a cero.");
  }

  let formula = null;
  let cantidadFija = null;

  if (modoCalculo === "formula") {
    formula = String(input.formula || "").trim();
    validateExpression(formula);
  }

  if (modoCalculo === "fijo") {
    cantidadFija = Number(input.cantidadFija);

    if (!Number.isFinite(cantidadFija) || cantidadFija < 0) {
      throw httpError("La cantidad fija debe ser un numero valido.");
    }
  }

  try {
    templateRepository.addRule({
      plantillaId: templateId,
      materialId,
      modoCalculo,
      formula,
      cantidadFija,
      unidadResultado,
      mermaPct,
      orden,
    });
  } catch (error) {
    if (String(error.message).includes("UNIQUE")) {
      throw httpError("Ese material ya esta asociado a la plantilla.");
    }

    throw error;
  }

  return getTemplateDetail(templateId);
}

module.exports = {
  addRuleToTemplate,
  createMaterial,
  createTemplate,
  getTemplateDetail,
  listMaterials,
  listTemplates,
};
