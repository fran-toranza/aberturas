const { db } = require("../config/database");

function mapTemplate(row) {
  return {
    id: row.id,
    nombre: row.nombre,
    activo: Boolean(row.activo),
    materialesConfigurados: row.materiales_configurados ?? 0,
  };
}

function getAllTemplates() {
  const rows = db
    .prepare(
      `
        SELECT p.id, p.nombre, p.activo, COUNT(pm.id) AS materiales_configurados
        FROM plantillas p
        LEFT JOIN plantilla_materiales pm ON pm.plantilla_id = p.id
        WHERE p.activo = 1
        GROUP BY p.id, p.nombre, p.activo
        ORDER BY p.nombre ASC
      `,
    )
    .all();

  return rows.map(mapTemplate);
}

function getTemplateById(id) {
  const row = db
    .prepare(
      `
        SELECT p.id, p.nombre, p.activo, COUNT(pm.id) AS materiales_configurados
        FROM plantillas p
        LEFT JOIN plantilla_materiales pm ON pm.plantilla_id = p.id
        WHERE p.id = ?
        GROUP BY p.id, p.nombre, p.activo
      `,
    )
    .get(id);

  return row ? mapTemplate(row) : null;
}

function getTemplateRules(templateId) {
  return db
    .prepare(
      `
        SELECT
          pm.id,
          pm.plantilla_id,
          pm.material_id,
          pm.modo_calculo,
          pm.formula,
          pm.cantidad_fija,
          pm.unidad_resultado,
          pm.merma_pct,
          pm.orden,
          m.nombre AS material_nombre,
          m.tipo AS material_tipo,
          m.unidad_compra,
          m.precio_unitario,
          m.kg_por_metro
        FROM plantilla_materiales pm
        INNER JOIN materiales m ON m.id = pm.material_id
        WHERE pm.plantilla_id = ?
        ORDER BY pm.orden ASC, pm.id ASC
      `,
    )
    .all(templateId)
    .map((row) => ({
      id: row.id,
      plantillaId: row.plantilla_id,
      materialId: row.material_id,
      modoCalculo: row.modo_calculo,
      formula: row.formula,
      cantidadFija: row.cantidad_fija,
      unidadResultado: row.unidad_resultado,
      mermaPct: row.merma_pct,
      orden: row.orden,
      material: {
        id: row.material_id,
        nombre: row.material_nombre,
        tipo: row.material_tipo,
        unidadCompra: row.unidad_compra,
        precioUnitario: row.precio_unitario,
        kgPorMetro: row.kg_por_metro,
      },
    }));
}

function createTemplate({ nombre }) {
  const result = db
    .prepare(
      `
        INSERT INTO plantillas (nombre, activo)
        VALUES (?, 1)
      `,
    )
    .run(nombre);

  return getTemplateById(result.lastInsertRowid);
}

function getRuleCountByTemplateId(templateId) {
  const row = db
    .prepare("SELECT COUNT(*) AS total FROM plantilla_materiales WHERE plantilla_id = ?")
    .get(templateId);

  return row.total;
}

function addRule({
  plantillaId,
  materialId,
  modoCalculo,
  formula,
  cantidadFija,
  unidadResultado,
  mermaPct,
  orden,
}) {
  const result = db
    .prepare(
      `
        INSERT INTO plantilla_materiales (
          plantilla_id,
          material_id,
          modo_calculo,
          formula,
          cantidad_fija,
          unidad_resultado,
          merma_pct,
          orden
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
    )
    .run(
      plantillaId,
      materialId,
      modoCalculo,
      formula,
      cantidadFija,
      unidadResultado,
      mermaPct,
      orden,
    );

  return db
    .prepare(
      `
        SELECT
          id,
          plantilla_id,
          material_id,
          modo_calculo,
          formula,
          cantidad_fija,
          unidad_resultado,
          merma_pct,
          orden
        FROM plantilla_materiales
        WHERE id = ?
      `,
    )
    .get(result.lastInsertRowid);
}

module.exports = {
  addRule,
  createTemplate,
  getAllTemplates,
  getRuleCountByTemplateId,
  getTemplateById,
  getTemplateRules,
};
