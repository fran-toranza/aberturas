const { db } = require("../config/database");

function mapMaterial(row) {
  return {
    id: row.id,
    nombre: row.nombre,
    tipo: row.tipo,
    unidadCompra: row.unidad_compra,
    precioUnitario: row.precio_unitario,
    kgPorMetro: row.kg_por_metro,
    activo: Boolean(row.activo),
  };
}

function getAllMaterials() {
  const rows = db
    .prepare(
      `
        SELECT id, nombre, tipo, unidad_compra, precio_unitario, kg_por_metro, activo
        FROM materiales
        WHERE activo = 1
        ORDER BY nombre ASC
      `,
    )
    .all();

  return rows.map(mapMaterial);
}

function getMaterialById(id) {
  const row = db
    .prepare(
      `
        SELECT id, nombre, tipo, unidad_compra, precio_unitario, kg_por_metro, activo
        FROM materiales
        WHERE id = ?
      `,
    )
    .get(id);

  return row ? mapMaterial(row) : null;
}

function createMaterial({ nombre, tipo, unidadCompra, precioUnitario, kgPorMetro }) {
  const result = db
    .prepare(
      `
        INSERT INTO materiales (nombre, tipo, unidad_compra, precio_unitario, kg_por_metro, activo)
        VALUES (?, ?, ?, ?, ?, 1)
      `,
    )
    .run(nombre, tipo, unidadCompra, precioUnitario, kgPorMetro);

  return getMaterialById(result.lastInsertRowid);
}

module.exports = {
  createMaterial,
  getAllMaterials,
  getMaterialById,
};
