const catalogService = require("../services/catalogService");

function listTemplates(_request, response, next) {
  try {
    response.json(catalogService.listTemplates());
  } catch (error) {
    next(error);
  }
}

function getTemplateDetail(request, response, next) {
  try {
    const templateId = Number(request.params.id);
    response.json(catalogService.getTemplateDetail(templateId));
  } catch (error) {
    next(error);
  }
}

function createTemplate(request, response, next) {
  try {
    const template = catalogService.createTemplate(request.body);
    response.status(201).json(template);
  } catch (error) {
    next(error);
  }
}

function addMaterialToTemplate(request, response, next) {
  try {
    const templateId = Number(request.params.id);
    const template = catalogService.addRuleToTemplate(templateId, request.body);
    response.status(201).json(template);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  addMaterialToTemplate,
  createTemplate,
  getTemplateDetail,
  listTemplates,
};
