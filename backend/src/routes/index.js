const express = require("express");
const materialController = require("../controllers/materialController");
const quotationController = require("../controllers/quotationController");
const templateController = require("../controllers/templateController");

const router = express.Router();

router.get("/health", (_request, response) => {
  response.json({ status: "ok" });
});

router.get("/materiales", materialController.listMaterials);
router.get("/plantillas", templateController.listTemplates);
router.get("/plantillas/:id", templateController.getTemplateDetail);
router.post("/calcular", quotationController.calculate);

router.post("/admin/materiales", materialController.createMaterial);
router.post("/admin/plantillas", templateController.createTemplate);
router.post("/admin/plantillas/:id/materiales", templateController.addMaterialToTemplate);

module.exports = router;
