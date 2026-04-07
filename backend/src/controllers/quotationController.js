const { calculateQuotation } = require("../services/quotationService");

function calculate(request, response, next) {
  try {
    const result = calculateQuotation(request.body);
    response.json(result);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  calculate,
};
