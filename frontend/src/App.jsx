import { useEffect, useState } from "react";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:3001/api";

const RULE_UNITS = {
  perfil: "mm",
  vidrio: "mm2",
  accesorio: "unidad",
};

const emptyMaterialForm = {
  nombre: "",
  tipo: "perfil",
  precioUnitario: "",
  kgPorMetro: "",
};

const emptyTemplateForm = {
  nombre: "",
};

function buildEmptyRuleForm(templateId = "", materialId = "", materialType = "perfil") {
  return {
    plantillaId: templateId,
    materialId,
    modoCalculo: "formula",
    formula: "2 * ancho + 2 * alto",
    cantidadFija: "",
    unidadResultado: RULE_UNITS[materialType],
    mermaPct: "0",
    orden: "",
  };
}

function formatCurrency(value) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function App() {
  const [templates, setTemplates] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [templateDetail, setTemplateDetail] = useState(null);
  const [quoteForm, setQuoteForm] = useState({
    ancho: "1200",
    alto: "1000",
  });
  const [quote, setQuote] = useState(null);
  const [materialForm, setMaterialForm] = useState(emptyMaterialForm);
  const [templateForm, setTemplateForm] = useState(emptyTemplateForm);
  const [ruleForm, setRuleForm] = useState(buildEmptyRuleForm());
  const [status, setStatus] = useState({
    loading: true,
    quoteLoading: false,
    adminLoading: false,
    error: "",
    notice: "",
  });

  useEffect(() => {
    loadCatalog();
  }, []);

  useEffect(() => {
    if (!selectedTemplateId) {
      return;
    }

    loadTemplateDetail(selectedTemplateId);
    setRuleForm((current) => ({
      ...current,
      plantillaId: String(selectedTemplateId),
    }));
  }, [selectedTemplateId]);

  useEffect(() => {
    if (materials.length === 0) {
      return;
    }

    const material = materials.find((item) => String(item.id) === String(ruleForm.materialId));

    if (!material) {
      setRuleForm((current) => ({
        ...current,
        materialId: String(materials[0].id),
        unidadResultado: RULE_UNITS[materials[0].tipo],
      }));
      return;
    }

    const expectedUnit = RULE_UNITS[material.tipo];

    if (ruleForm.unidadResultado !== expectedUnit) {
      setRuleForm((current) => ({
        ...current,
        unidadResultado: expectedUnit,
      }));
    }
  }, [materials, ruleForm.materialId, ruleForm.unidadResultado]);

  async function request(path, options = {}) {
    const response = await fetch(`${API_BASE}${path}`, {
      headers: {
        "Content-Type": "application/json",
      },
      ...options,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.error || "Ocurrio un error inesperado.");
    }

    return data;
  }

  async function loadCatalog(preferredTemplateId) {
    setStatus((current) => ({ ...current, loading: true, error: "" }));

    try {
      const [templatesResponse, materialsResponse] = await Promise.all([
        request("/plantillas"),
        request("/materiales"),
      ]);

      setTemplates(templatesResponse);
      setMaterials(materialsResponse);

      const nextTemplateId =
        preferredTemplateId ||
        selectedTemplateId ||
        (templatesResponse.length > 0 ? String(templatesResponse[0].id) : "");

      setSelectedTemplateId(nextTemplateId);

      if (materialsResponse.length > 0) {
        const firstMaterial = materialsResponse[0];
        setRuleForm((current) => ({
          ...current,
          plantillaId: nextTemplateId,
          materialId: current.materialId || String(firstMaterial.id),
          unidadResultado: RULE_UNITS[firstMaterial.tipo],
        }));
      }
    } catch (error) {
      setStatus((current) => ({ ...current, error: error.message }));
    } finally {
      setStatus((current) => ({ ...current, loading: false }));
    }
  }

  async function loadTemplateDetail(templateId) {
    try {
      const detail = await request(`/plantillas/${templateId}`);
      setTemplateDetail(detail);
    } catch (error) {
      setStatus((current) => ({ ...current, error: error.message }));
    }
  }

  async function handleCalculate(event) {
    event.preventDefault();
    setStatus((current) => ({
      ...current,
      quoteLoading: true,
      error: "",
      notice: "",
    }));

    try {
      const result = await request("/calcular", {
        method: "POST",
        body: JSON.stringify({
          plantillaId: selectedTemplateId,
          ancho: quoteForm.ancho,
          alto: quoteForm.alto,
        }),
      });

      setQuote(result);
    } catch (error) {
      setQuote(null);
      setStatus((current) => ({ ...current, error: error.message }));
    } finally {
      setStatus((current) => ({ ...current, quoteLoading: false }));
    }
  }

  async function handleMaterialSubmit(event) {
    event.preventDefault();
    setStatus((current) => ({
      ...current,
      adminLoading: true,
      error: "",
      notice: "",
    }));

    try {
      await request("/admin/materiales", {
        method: "POST",
        body: JSON.stringify(materialForm),
      });

      setMaterialForm(emptyMaterialForm);
      setStatus((current) => ({
        ...current,
        notice: "Material creado correctamente.",
      }));
      await loadCatalog(selectedTemplateId);
    } catch (error) {
      setStatus((current) => ({ ...current, error: error.message }));
    } finally {
      setStatus((current) => ({ ...current, adminLoading: false }));
    }
  }

  async function handleTemplateSubmit(event) {
    event.preventDefault();
    setStatus((current) => ({
      ...current,
      adminLoading: true,
      error: "",
      notice: "",
    }));

    try {
      const newTemplate = await request("/admin/plantillas", {
        method: "POST",
        body: JSON.stringify(templateForm),
      });

      setTemplateForm(emptyTemplateForm);
      setStatus((current) => ({
        ...current,
        notice: "Plantilla creada correctamente.",
      }));
      await loadCatalog(String(newTemplate.id));
    } catch (error) {
      setStatus((current) => ({ ...current, error: error.message }));
    } finally {
      setStatus((current) => ({ ...current, adminLoading: false }));
    }
  }

  async function handleRuleSubmit(event) {
    event.preventDefault();
    setStatus((current) => ({
      ...current,
      adminLoading: true,
      error: "",
      notice: "",
    }));

    try {
      const payload = {
        materialId: ruleForm.materialId,
        modoCalculo: ruleForm.modoCalculo,
        formula: ruleForm.modoCalculo === "formula" ? ruleForm.formula : undefined,
        cantidadFija: ruleForm.modoCalculo === "fijo" ? ruleForm.cantidadFija : undefined,
        unidadResultado: ruleForm.unidadResultado,
        mermaPct: ruleForm.mermaPct,
        orden: ruleForm.orden,
      };

      const detail = await request(`/admin/plantillas/${ruleForm.plantillaId}/materiales`, {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setTemplateDetail(detail);
      setRuleForm((current) =>
        buildEmptyRuleForm(
          current.plantillaId,
          materials[0] ? String(materials[0].id) : "",
          materials[0]?.tipo || "perfil",
        ),
      );
      setStatus((current) => ({
        ...current,
        notice: "Regla agregada correctamente.",
      }));
      await loadCatalog(ruleForm.plantillaId);
    } catch (error) {
      setStatus((current) => ({ ...current, error: error.message }));
    } finally {
      setStatus((current) => ({ ...current, adminLoading: false }));
    }
  }

  const selectedMaterial = materials.find(
    (item) => String(item.id) === String(ruleForm.materialId),
  );

  return (
    <main className="app-shell">
      <section className="hero panel">
        <div>
          <span className="eyebrow">Presupuestacion automatica</span>
          <h1>Aberturas de aluminio con reglas configurables</h1>
          <p className="hero-copy">
            La pagina calcula materiales, cantidades y costos desde plantillas, sin
            tocar el codigo para cambiar formulas o precios.
          </p>
        </div>
        <div className="hero-metrics">
          <article>
            <strong>{templates.length}</strong>
            <span>Plantillas activas</span>
          </article>
          <article>
            <strong>{materials.length}</strong>
            <span>Materiales cargados</span>
          </article>
          <article>
            <strong>{templateDetail?.reglas?.length || 0}</strong>
            <span>Reglas en plantilla</span>
          </article>
        </div>
      </section>

      {(status.error || status.notice) && (
        <section className={`feedback ${status.error ? "feedback-error" : "feedback-ok"}`}>
          {status.error || status.notice}
        </section>
      )}

      <section className="workspace-grid">
        <article className="panel">
          <div className="section-head">
            <span className="eyebrow">Cotizador</span>
            <h2>Calculo en tiempo real</h2>
          </div>

          <div className="template-pills">
            {templates.map((template) => (
              <button
                key={template.id}
                type="button"
                className={
                  String(template.id) === String(selectedTemplateId) ? "pill active" : "pill"
                }
                onClick={() => setSelectedTemplateId(String(template.id))}
              >
                {template.nombre}
              </button>
            ))}
          </div>

          <form className="form-grid" onSubmit={handleCalculate}>
            <label>
              Plantilla
              <select
                value={selectedTemplateId}
                onChange={(event) => setSelectedTemplateId(event.target.value)}
              >
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.nombre}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Ancho (mm)
              <input
                type="number"
                min="1"
                value={quoteForm.ancho}
                onChange={(event) =>
                  setQuoteForm((current) => ({ ...current, ancho: event.target.value }))
                }
              />
            </label>

            <label>
              Alto (mm)
              <input
                type="number"
                min="1"
                value={quoteForm.alto}
                onChange={(event) =>
                  setQuoteForm((current) => ({ ...current, alto: event.target.value }))
                }
              />
            </label>

            <button type="submit" className="primary-button" disabled={status.quoteLoading}>
              {status.quoteLoading ? "Calculando..." : "Calcular presupuesto"}
            </button>
          </form>
        </article>

        <article className="panel panel-accent">
          <div className="section-head">
            <span className="eyebrow">Plantilla activa</span>
            <h2>{templateDetail?.nombre || "Sin seleccion"}</h2>
          </div>

          <div className="rule-preview">
            {(templateDetail?.reglas || []).map((rule) => (
              <div key={rule.id} className="rule-chip">
                <strong>{rule.material.nombre}</strong>
                <span>
                  {rule.modoCalculo === "formula"
                    ? rule.formula
                    : `${rule.cantidadFija} ${rule.unidadResultado}`}
                </span>
                <span>Merma {rule.mermaPct}%</span>
              </div>
            ))}

            {!templateDetail?.reglas?.length && (
              <p className="muted">
                Esta plantilla todavia no tiene materiales asociados desde el panel admin.
              </p>
            )}
          </div>
        </article>
      </section>

      <section className="panel">
        <div className="section-head">
          <span className="eyebrow">Resultado</span>
          <h2>Detalle del presupuesto</h2>
        </div>

        {quote ? (
          <>
            <div className="quote-summary">
              <div>
                <span>Plantilla</span>
                <strong>{quote.plantilla.nombre}</strong>
              </div>
              <div>
                <span>Medidas</span>
                <strong>
                  {quote.medidas.ancho} x {quote.medidas.alto} mm
                </strong>
              </div>
              <div>
                <span>Total</span>
                <strong>{formatCurrency(quote.total)}</strong>
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Material</th>
                    <th>Tipo</th>
                    <th>Base</th>
                    <th>Con merma</th>
                    <th>Facturable</th>
                    <th>Precio unit.</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {quote.items.map((item) => (
                    <tr key={item.reglaId}>
                      <td>{item.material}</td>
                      <td>{item.tipo}</td>
                      <td>
                        {item.cantidadBase} {item.unidadBase}
                      </td>
                      <td>
                        {item.cantidadConMerma} {item.unidadBase}
                      </td>
                      <td>{item.detalleCantidad}</td>
                      <td>{formatCurrency(item.precioUnitario)}</td>
                      <td>{formatCurrency(item.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="muted">
            Ingresa medidas y calcula. El sistema devolvera materiales, cantidades y costo
            total.
          </p>
        )}
      </section>

      <section className="admin-grid">
        <article className="panel">
          <div className="section-head">
            <span className="eyebrow">Admin</span>
            <h2>Nuevo material</h2>
          </div>

          <form className="form-grid" onSubmit={handleMaterialSubmit}>
            <label>
              Nombre
              <input
                value={materialForm.nombre}
                onChange={(event) =>
                  setMaterialForm((current) => ({ ...current, nombre: event.target.value }))
                }
              />
            </label>

            <label>
              Tipo
              <select
                value={materialForm.tipo}
                onChange={(event) =>
                  setMaterialForm((current) => ({
                    ...current,
                    tipo: event.target.value,
                    kgPorMetro: event.target.value === "perfil" ? current.kgPorMetro : "",
                  }))
                }
              >
                <option value="perfil">Perfil</option>
                <option value="vidrio">Vidrio</option>
                <option value="accesorio">Accesorio</option>
              </select>
            </label>

            <label>
              Precio unitario
              <input
                type="number"
                min="0"
                step="0.01"
                value={materialForm.precioUnitario}
                onChange={(event) =>
                  setMaterialForm((current) => ({
                    ...current,
                    precioUnitario: event.target.value,
                  }))
                }
              />
            </label>

            <label>
              Kg por metro
              <input
                type="number"
                min="0"
                step="0.001"
                disabled={materialForm.tipo !== "perfil"}
                value={materialForm.kgPorMetro}
                onChange={(event) =>
                  setMaterialForm((current) => ({ ...current, kgPorMetro: event.target.value }))
                }
              />
            </label>

            <button type="submit" className="secondary-button" disabled={status.adminLoading}>
              Guardar material
            </button>
          </form>
        </article>

        <article className="panel">
          <div className="section-head">
            <span className="eyebrow">Admin</span>
            <h2>Nueva plantilla</h2>
          </div>

          <form className="form-grid" onSubmit={handleTemplateSubmit}>
            <label>
              Nombre de la plantilla
              <input
                value={templateForm.nombre}
                onChange={(event) =>
                  setTemplateForm((current) => ({ ...current, nombre: event.target.value }))
                }
              />
            </label>

            <button type="submit" className="secondary-button" disabled={status.adminLoading}>
              Crear plantilla
            </button>
          </form>
        </article>

        <article className="panel">
          <div className="section-head">
            <span className="eyebrow">Admin</span>
            <h2>Asociar regla</h2>
          </div>

          <form className="form-grid" onSubmit={handleRuleSubmit}>
            <label>
              Plantilla
              <select
                value={ruleForm.plantillaId}
                onChange={(event) =>
                  setRuleForm((current) => ({ ...current, plantillaId: event.target.value }))
                }
              >
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.nombre}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Material
              <select
                value={ruleForm.materialId}
                onChange={(event) =>
                  setRuleForm((current) => ({ ...current, materialId: event.target.value }))
                }
              >
                {materials.map((material) => (
                  <option key={material.id} value={material.id}>
                    {material.nombre}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Modo
              <select
                value={ruleForm.modoCalculo}
                onChange={(event) =>
                  setRuleForm((current) => ({ ...current, modoCalculo: event.target.value }))
                }
              >
                <option value="formula">Formula</option>
                <option value="fijo">Fijo</option>
              </select>
            </label>

            {ruleForm.modoCalculo === "formula" ? (
              <label className="field-span">
                Formula
                <input
                  value={ruleForm.formula}
                  onChange={(event) =>
                    setRuleForm((current) => ({ ...current, formula: event.target.value }))
                  }
                  placeholder="2 * ancho + 2 * alto"
                />
              </label>
            ) : (
              <label className="field-span">
                Cantidad fija
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={ruleForm.cantidadFija}
                  onChange={(event) =>
                    setRuleForm((current) => ({ ...current, cantidadFija: event.target.value }))
                  }
                />
              </label>
            )}

            <label>
              Unidad
              <input value={ruleForm.unidadResultado} disabled />
            </label>

            <label>
              Merma %
              <input
                type="number"
                min="0"
                step="0.01"
                value={ruleForm.mermaPct}
                onChange={(event) =>
                  setRuleForm((current) => ({ ...current, mermaPct: event.target.value }))
                }
              />
            </label>

            <label>
              Orden
              <input
                type="number"
                min="1"
                step="1"
                value={ruleForm.orden}
                onChange={(event) =>
                  setRuleForm((current) => ({ ...current, orden: event.target.value }))
                }
              />
            </label>

            <button type="submit" className="secondary-button" disabled={status.adminLoading}>
              Agregar regla
            </button>
          </form>

          <p className="muted">
            Material seleccionado: {selectedMaterial?.nombre || "Sin materiales cargados"}.
          </p>
        </article>
      </section>

      {status.loading && <section className="feedback">Cargando catalogo inicial...</section>}
    </main>
  );
}

export default App;
