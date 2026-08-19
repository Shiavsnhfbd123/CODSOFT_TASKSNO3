const display = document.querySelector("#display");
const expression = document.querySelector("#expression");
const buttons = document.querySelectorAll("[data-action]");

const operatorSymbols = {
  "+": "+",
  "-": "−",
  "*": "×",
  "/": "÷",
};

const calculations = {
  "+": (left, right) => left + right,
  "-": (left, right) => left - right,
  "*": (left, right) => left * right,
  "/": (left, right) => left / right,
};

const state = {
  input: "0",
  firstOperand: null,
  operator: null,
  waitingForOperand: false,
  expression: "",
  error: false,
};

function formatResult(value) {
  if (!Number.isFinite(value)) {
    return null;
  }

  const rounded = Number.parseFloat(value.toPrecision(12));
  return Object.is(rounded, -0) ? "0" : String(rounded);
}

function formatDisplay(value) {
  if (value === "Error") {
    return value;
  }

  if (value.includes("e")) {
    return value.replace("e+", "e+");
  }

  const [wholePart, decimalPart] = value.split(".");
  const isNegative = wholePart.startsWith("-");
  const unsignedWhole = isNegative ? wholePart.slice(1) : wholePart;
  const formattedWhole = Number(unsignedWhole || "0").toLocaleString("en-US", {
    maximumFractionDigits: 0,
  });
  const sign = isNegative ? "−" : "";

  return decimalPart === undefined
    ? sign + formattedWhole
    : sign + formattedWhole + "." + decimalPart;
}

function render() {
  display.textContent = formatDisplay(state.input);
  expression.textContent = state.expression || "\u00a0";
}

function clearCalculator() {
  state.input = "0";
  state.firstOperand = null;
  state.operator = null;
  state.waitingForOperand = false;
  state.expression = "";
  state.error = false;
  render();
}

function showError() {
  state.input = "Error";
  state.firstOperand = null;
  state.operator = null;
  state.waitingForOperand = true;
  state.expression = "Undefined calculation";
  state.error = true;
  render();
}

function beginFreshInput() {
  if (state.error) {
    clearCalculator();
  }
}

function inputDigit(digit) {
  beginFreshInput();

  if (state.waitingForOperand) {
    state.input = digit;
    state.waitingForOperand = false;

    if (!state.operator) {
      state.expression = "";
    }
  } else if (state.input === "0") {
    state.input = digit;
  } else if (state.input === "-0") {
    state.input = "-" + digit;
  } else if (state.input.replace("-", "").replace(".", "").length < 14) {
    state.input += digit;
  }

  render();
}

function inputDecimal() {
  beginFreshInput();

  if (state.waitingForOperand) {
    state.input = "0.";
    state.waitingForOperand = false;

    if (!state.operator) {
      state.expression = "";
    }
  } else if (!state.input.includes(".")) {
    state.input += ".";
  }

  render();
}

function calculate(left, right, operator) {
  if (operator === "/" && right === 0) {
    return null;
  }

  return formatResult(calculations[operator](left, right));
}

function chooseOperator(nextOperator) {
  if (state.error) {
    return;
  }

  const inputValue = Number(state.input);

  if (state.operator && state.firstOperand !== null) {
    if (state.waitingForOperand) {
      state.operator = nextOperator;
      state.expression = formatDisplay(String(state.firstOperand)) + " " + operatorSymbols[nextOperator];
      render();
      return;
    }

    const result = calculate(state.firstOperand, inputValue, state.operator);

    if (result === null) {
      showError();
      return;
    }

    state.input = result;
    state.firstOperand = Number(result);
  } else {
    state.firstOperand = inputValue;
  }

  state.operator = nextOperator;
  state.waitingForOperand = true;
  state.expression = formatDisplay(String(state.firstOperand)) + " " + operatorSymbols[nextOperator];
  render();
}

function calculateResult() {
  if (
    state.error ||
    !state.operator ||
    state.firstOperand === null ||
    state.waitingForOperand
  ) {
    return;
  }

  const secondOperand = Number(state.input);
  const result = calculate(state.firstOperand, secondOperand, state.operator);

  if (result === null) {
    showError();
    return;
  }

  state.expression =
    formatDisplay(String(state.firstOperand)) +
    " " +
    operatorSymbols[state.operator] +
    " " +
    formatDisplay(state.input) +
    " =";
  state.input = result;
  state.firstOperand = null;
  state.operator = null;
  state.waitingForOperand = true;
  render();
}

function toggleSign() {
  beginFreshInput();

  if (state.waitingForOperand) {
    state.input = "-0";
    state.waitingForOperand = false;

    if (!state.operator) {
      state.expression = "";
    }
  } else if (state.input.startsWith("-")) {
    state.input = state.input.slice(1);
  } else {
    state.input = "-" + state.input;
  }

  render();
}

function convertToPercent() {
  beginFreshInput();

  if (state.waitingForOperand) {
    state.input = "0";
    state.waitingForOperand = false;

    if (!state.operator) {
      state.expression = "";
    }
  }

  state.input = formatResult(Number(state.input) / 100) || "0";
  render();
}

function deleteLastDigit() {
  beginFreshInput();

  if (state.waitingForOperand) {
    state.waitingForOperand = false;

    if (!state.operator) {
      state.expression = "";
    }
  }

  if (state.input.length <= 1 || state.input === "-0") {
    state.input = "0";
  } else {
    state.input = state.input.slice(0, -1);

    if (state.input === "-") {
      state.input = "0";
    }
  }

  render();
}

function handleAction(action, value) {
  if (action === "digit") {
    inputDigit(value);
  } else if (action === "decimal") {
    inputDecimal();
  } else if (action === "operator") {
    chooseOperator(value);
  } else if (action === "equals") {
    calculateResult();
  } else if (action === "clear") {
    clearCalculator();
  } else if (action === "sign") {
    toggleSign();
  } else if (action === "percent") {
    convertToPercent();
  } else if (action === "backspace") {
    deleteLastDigit();
  }
}

buttons.forEach((button) => {
  button.addEventListener("click", () => {
    handleAction(button.dataset.action, button.dataset.value);
  });
});

document.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) {
    return;
  }

  const { key } = event;

  if (/^\d$/.test(key)) {
    event.preventDefault();
    inputDigit(key);
  } else if (key === ".") {
    event.preventDefault();
    inputDecimal();
  } else if (key === "+" || key === "-" || key === "/" || key === "*") {
    event.preventDefault();
    chooseOperator(key);
  } else if (key === "x" || key === "X") {
    event.preventDefault();
    chooseOperator("*");
  } else if (key === "=" || key === "Enter") {
    event.preventDefault();
    calculateResult();
  } else if (key === "Escape" || key === "Delete") {
    event.preventDefault();
    clearCalculator();
  } else if (key === "Backspace") {
    event.preventDefault();
    deleteLastDigit();
  } else if (key === "%") {
    event.preventDefault();
    convertToPercent();
  }
});

render();
