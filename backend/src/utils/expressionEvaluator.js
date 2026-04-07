const { httpError } = require("./httpError");

const PRECEDENCE = {
  "+": 1,
  "-": 1,
  "*": 2,
  "/": 2,
  "u-": 3,
};

const RIGHT_ASSOCIATIVE = new Set(["u-"]);

function assertAllowedCharacters(expression) {
  if (!expression || typeof expression !== "string") {
    throw httpError("La formula es obligatoria.");
  }

  if (/[^0-9a-zA-Z_+\-*/().\s]/.test(expression)) {
    throw httpError("La formula contiene caracteres no permitidos.");
  }
}

function tokenize(expression) {
  assertAllowedCharacters(expression);

  const tokens = [];
  let index = 0;

  while (index < expression.length) {
    const char = expression[index];

    if (/\s/.test(char)) {
      index += 1;
      continue;
    }

    if (/[0-9.]/.test(char)) {
      let value = char;
      index += 1;

      while (index < expression.length && /[0-9.]/.test(expression[index])) {
        value += expression[index];
        index += 1;
      }

      if ((value.match(/\./g) || []).length > 1) {
        throw httpError("La formula tiene un numero invalido.");
      }

      tokens.push({ type: "number", value: Number(value) });
      continue;
    }

    if (/[a-zA-Z_]/.test(char)) {
      let value = char;
      index += 1;

      while (index < expression.length && /[a-zA-Z0-9_]/.test(expression[index])) {
        value += expression[index];
        index += 1;
      }

      tokens.push({ type: "identifier", value });
      continue;
    }

    if ("+-*/()".includes(char)) {
      tokens.push({
        type: char === "(" || char === ")" ? "paren" : "operator",
        value: char,
      });
      index += 1;
      continue;
    }

    throw httpError("La formula no pudo interpretarse.");
  }

  return tokens;
}

function normalizeUnaryOperators(tokens) {
  return tokens.map((token, index) => {
    if (token.type !== "operator" || token.value !== "-") {
      return token;
    }

    const previous = tokens[index - 1];

    if (
      !previous ||
      previous.type === "operator" ||
      (previous.type === "paren" && previous.value === "(")
    ) {
      return { ...token, value: "u-" };
    }

    return token;
  });
}

function toRpn(tokens, variables) {
  const output = [];
  const operators = [];
  const normalizedTokens = normalizeUnaryOperators(tokens);

  normalizedTokens.forEach((token) => {
    if (token.type === "number") {
      output.push(token);
      return;
    }

    if (token.type === "identifier") {
      if (!Object.prototype.hasOwnProperty.call(variables, token.value)) {
        throw httpError(`La formula usa una variable no permitida: ${token.value}.`);
      }

      output.push(token);
      return;
    }

    if (token.type === "operator") {
      while (operators.length > 0) {
        const top = operators[operators.length - 1];

        if (top.type !== "operator") {
          break;
        }

        const higherPrecedence =
          PRECEDENCE[top.value] > PRECEDENCE[token.value] ||
          (PRECEDENCE[top.value] === PRECEDENCE[token.value] &&
            !RIGHT_ASSOCIATIVE.has(token.value));

        if (!higherPrecedence) {
          break;
        }

        output.push(operators.pop());
      }

      operators.push(token);
      return;
    }

    if (token.type === "paren" && token.value === "(") {
      operators.push(token);
      return;
    }

    if (token.type === "paren" && token.value === ")") {
      let foundOpening = false;

      while (operators.length > 0) {
        const top = operators.pop();

        if (top.type === "paren" && top.value === "(") {
          foundOpening = true;
          break;
        }

        output.push(top);
      }

      if (!foundOpening) {
        throw httpError("La formula tiene parentesis desbalanceados.");
      }
    }
  });

  while (operators.length > 0) {
    const token = operators.pop();

    if (token.type === "paren") {
      throw httpError("La formula tiene parentesis desbalanceados.");
    }

    output.push(token);
  }

  return output;
}

function evaluateRpn(rpnTokens, variables) {
  const stack = [];

  rpnTokens.forEach((token) => {
    if (token.type === "number") {
      stack.push(token.value);
      return;
    }

    if (token.type === "identifier") {
      stack.push(Number(variables[token.value]));
      return;
    }

    if (token.type === "operator" && token.value === "u-") {
      if (stack.length < 1) {
        throw httpError("La formula es invalida.");
      }

      stack.push(-stack.pop());
      return;
    }

    if (token.type === "operator") {
      if (stack.length < 2) {
        throw httpError("La formula es invalida.");
      }

      const right = stack.pop();
      const left = stack.pop();

      switch (token.value) {
        case "+":
          stack.push(left + right);
          break;
        case "-":
          stack.push(left - right);
          break;
        case "*":
          stack.push(left * right);
          break;
        case "/":
          if (right === 0) {
            throw httpError("La formula genera una division por cero.");
          }

          stack.push(left / right);
          break;
        default:
          throw httpError("La formula contiene un operador no soportado.");
      }
    }
  });

  if (stack.length !== 1 || !Number.isFinite(stack[0])) {
    throw httpError("La formula es invalida.");
  }

  return stack[0];
}

function validateExpression(expression, variables = { ancho: 1200, alto: 1000 }) {
  const tokens = tokenize(expression);

  if (tokens.length === 0) {
    throw httpError("La formula no puede estar vacia.");
  }

  const rpn = toRpn(tokens, variables);
  evaluateRpn(rpn, variables);
}

function evaluateExpression(expression, variables) {
  const tokens = tokenize(expression);
  const rpn = toRpn(tokens, variables);
  return evaluateRpn(rpn, variables);
}

module.exports = {
  evaluateExpression,
  validateExpression,
};
