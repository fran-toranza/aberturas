const path = require("path");
const Database = require("better-sqlite3");

const dbPath = path.join(__dirname, "../../data/aberturas.sqlite");
const db = new Database(dbPath);

db.pragma("foreign_keys = ON");

try {
  db.pragma("journal_mode = WAL");
} catch (_error) {
  db.pragma("journal_mode = DELETE");
}

function initializeDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS materiales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL UNIQUE,
      tipo TEXT NOT NULL CHECK (tipo IN ('perfil', 'vidrio', 'accesorio')),
      unidad_compra TEXT NOT NULL CHECK (unidad_compra IN ('kg', 'm2', 'unidad')),
      precio_unitario REAL NOT NULL CHECK (precio_unitario >= 0),
      kg_por_metro REAL,
      activo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS plantillas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL UNIQUE,
      activo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS plantilla_materiales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      plantilla_id INTEGER NOT NULL,
      material_id INTEGER NOT NULL,
      modo_calculo TEXT NOT NULL CHECK (modo_calculo IN ('formula', 'fijo')),
      formula TEXT,
      cantidad_fija REAL,
      unidad_resultado TEXT NOT NULL CHECK (unidad_resultado IN ('mm', 'mm2', 'unidad')),
      merma_pct REAL NOT NULL DEFAULT 0 CHECK (merma_pct >= 0),
      orden INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (plantilla_id) REFERENCES plantillas(id) ON DELETE CASCADE,
      FOREIGN KEY (material_id) REFERENCES materiales(id) ON DELETE RESTRICT,
      UNIQUE (plantilla_id, material_id)
    );
  `);

  seedDatabase();
}

function seedDatabase() {
  const totalTemplates = db.prepare("SELECT COUNT(*) AS total FROM plantillas").get().total;

  if (totalTemplates > 0) {
    return;
  }

  const insertMaterial = db.prepare(`
    INSERT INTO materiales (nombre, tipo, unidad_compra, precio_unitario, kg_por_metro, activo)
    VALUES (@nombre, @tipo, @unidad_compra, @precio_unitario, @kg_por_metro, 1)
  `);

  const insertTemplate = db.prepare(`
    INSERT INTO plantillas (nombre, activo)
    VALUES (@nombre, 1)
  `);

  const insertRule = db.prepare(`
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
    VALUES (
      @plantilla_id,
      @material_id,
      @modo_calculo,
      @formula,
      @cantidad_fija,
      @unidad_resultado,
      @merma_pct,
      @orden
    )
  `);

  const seed = db.transaction(() => {
    [
      {
        nombre: "Perfil Marco A30",
        tipo: "perfil",
        unidad_compra: "kg",
        precio_unitario: 5200,
        kg_por_metro: 0.74,
      },
      {
        nombre: "Perfil Hoja A30",
        tipo: "perfil",
        unidad_compra: "kg",
        precio_unitario: 5200,
        kg_por_metro: 0.58,
      },
      {
        nombre: "Vidrio Float 4mm",
        tipo: "vidrio",
        unidad_compra: "m2",
        precio_unitario: 18000,
        kg_por_metro: null,
      },
      {
        nombre: "Rueda Doble",
        tipo: "accesorio",
        unidad_compra: "unidad",
        precio_unitario: 2500,
        kg_por_metro: null,
      },
      {
        nombre: "Cierre Central",
        tipo: "accesorio",
        unidad_compra: "unidad",
        precio_unitario: 3200,
        kg_por_metro: null,
      },
      {
        nombre: "Escuadra de Armado",
        tipo: "accesorio",
        unidad_compra: "unidad",
        precio_unitario: 950,
        kg_por_metro: null,
      },
    ].forEach((material) => insertMaterial.run(material));

    [{ nombre: "Ventana corrediza" }, { nombre: "Paño fijo" }].forEach((template) =>
      insertTemplate.run(template),
    );

    const getMaterialId = db.prepare("SELECT id FROM materiales WHERE nombre = ?");
    const getTemplateId = db.prepare("SELECT id FROM plantillas WHERE nombre = ?");

    const ventanaCorredizaId = getTemplateId.get("Ventana corrediza").id;
    const panoFijoId = getTemplateId.get("Paño fijo").id;

    [
      {
        plantilla_id: ventanaCorredizaId,
        material_id: getMaterialId.get("Perfil Marco A30").id,
        modo_calculo: "formula",
        formula: "2 * ancho + 2 * alto",
        cantidad_fija: null,
        unidad_resultado: "mm",
        merma_pct: 10,
        orden: 1,
      },
      {
        plantilla_id: ventanaCorredizaId,
        material_id: getMaterialId.get("Perfil Hoja A30").id,
        modo_calculo: "formula",
        formula: "4 * ancho + 4 * alto",
        cantidad_fija: null,
        unidad_resultado: "mm",
        merma_pct: 8,
        orden: 2,
      },
      {
        plantilla_id: ventanaCorredizaId,
        material_id: getMaterialId.get("Vidrio Float 4mm").id,
        modo_calculo: "formula",
        formula: "ancho * alto * 0.78",
        cantidad_fija: null,
        unidad_resultado: "mm2",
        merma_pct: 5,
        orden: 3,
      },
      {
        plantilla_id: ventanaCorredizaId,
        material_id: getMaterialId.get("Rueda Doble").id,
        modo_calculo: "fijo",
        formula: null,
        cantidad_fija: 4,
        unidad_resultado: "unidad",
        merma_pct: 0,
        orden: 4,
      },
      {
        plantilla_id: ventanaCorredizaId,
        material_id: getMaterialId.get("Cierre Central").id,
        modo_calculo: "fijo",
        formula: null,
        cantidad_fija: 1,
        unidad_resultado: "unidad",
        merma_pct: 0,
        orden: 5,
      },
      {
        plantilla_id: panoFijoId,
        material_id: getMaterialId.get("Perfil Marco A30").id,
        modo_calculo: "formula",
        formula: "2 * ancho + 2 * alto",
        cantidad_fija: null,
        unidad_resultado: "mm",
        merma_pct: 7,
        orden: 1,
      },
      {
        plantilla_id: panoFijoId,
        material_id: getMaterialId.get("Vidrio Float 4mm").id,
        modo_calculo: "formula",
        formula: "ancho * alto",
        cantidad_fija: null,
        unidad_resultado: "mm2",
        merma_pct: 5,
        orden: 2,
      },
      {
        plantilla_id: panoFijoId,
        material_id: getMaterialId.get("Escuadra de Armado").id,
        modo_calculo: "fijo",
        formula: null,
        cantidad_fija: 4,
        unidad_resultado: "unidad",
        merma_pct: 0,
        orden: 3,
      },
    ].forEach((rule) => insertRule.run(rule));
  });

  seed();
}

module.exports = {
  db,
  initializeDatabase,
};
