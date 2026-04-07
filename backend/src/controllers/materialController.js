const catalogService = require("../services/catalogService");

function listMaterials(_request, response, next) {
  try {
    response.json(catalogService.listMaterials());
  } catch (error) {
    next(error);
  }
}

function createMaterial(request, response, next) {
  try {
    const material = catalogService.createMaterial(request.body);
    response.status(201).json(material);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createMaterial,
  listMaterials,
};
