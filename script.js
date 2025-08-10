(() => {
  // Unit conversion factors (relative to meters for length, cubic meters for volume)
  const unitConversions = {
    length: {
      m: 1,
      cm: 100,
      inch: 39.3701,
    },
    volume: {
      "m³": 1,
      L: 1000, // 1 m³ = 1000 L
      "ft³": 35.3147,
    },
  };

  const geometryCalcTypes = {
    circle: ["area", "circumference"],
    rectangle: ["area", "perimeter"],
    cube: ["surface area", "volume"],
    sphere: ["surface area", "volume"],
  };

  const unitsByType = {
    length: ["m", "cm", "inch"],
    volume: ["m³", "L", "ft³"],
  };

  // Elements
  const toggleBtn = document.getElementById("toggle-mode-btn");
  const arithmeticModeDiv = document.getElementById("arithmetic-mode");
  const geometryModeDiv = document.getElementById("geometry-mode");
  const arithmeticDisplay = document.getElementById("arithmetic-display");
  const arithmeticResult = document.getElementById("arithmetic-result");
  const arithmeticButtonsDiv = document.getElementById("arithmetic-buttons");
  const shapeSelect = document.getElementById("shape-select");
  const geometryInputsDiv = document.getElementById("geometry-inputs");
  const calcTypeSelect = document.getElementById("calc-type-select");
  const unitFromSelect = document.getElementById("unit-from-select");
  const unitToSelect = document.getElementById("unit-to-select");
  const geometryCalcBtn = document.getElementById("geometry-calc-btn");
  const geometryResultDiv = document.getElementById("geometry-result");
  const historyList = document.getElementById("history-list");
  const clearHistoryBtn = document.getElementById("clear-history-btn");
  const toggleThemeBtn = document.getElementById("toggle-theme-btn");
  const calculatorDiv = document.getElementById("calculator");

  // State
  let mode = "arithmetic"; // or 'geometry'
  let expression = "";
  let history = [];
  let geometryInputs = {};
  let geometryCalcType = geometryCalcTypes.circle[0];
  let currentShape = "circle";
  let unitType = "length";
  let unitFrom = "m";
  let unitTo = "cm";
  let darkMode = false;

  // Arithmetic buttons (with order)
  const arithmeticButtons = [
    "7","8","9","/",
    "4","5","6","*",
    "1","2","3","-",
    "0",".","C","+"
  ];

  // Initialize Arithmetic Buttons
  function createArithmeticButtons() {
    arithmeticButtonsDiv.innerHTML = "";
    arithmeticButtons.forEach(btnVal => {
      const btn = document.createElement("button");
      btn.textContent = btnVal;
      btn.title = btnVal === "C" ? "Clear" : btnVal;
      btn.addEventListener("click", () => handleArithmeticButtonClick(btnVal));
      arithmeticButtonsDiv.appendChild(btn);
    });
    // Equals button
    const equalsBtn = document.createElement("button");
    equalsBtn.textContent = "=";
    equalsBtn.title = "Calculate";
    equalsBtn.classList.add("equals");
    equalsBtn.addEventListener("click", () => handleArithmeticButtonClick("="));
    arithmeticButtonsDiv.appendChild(equalsBtn);
  }

  // Update Arithmetic Display
  function updateArithmeticDisplay() {
    arithmeticDisplay.textContent = expression || "0";
    arithmeticResult.textContent = `Result: ${resultDisplay === null ? "-" : resultDisplay}`;
  }

  // Safe eval function for arithmetic expressions
  function safeEval(expr) {
    try {
      if (/^[0-9+\-*/().\s]+$/.test(expr)) {
        // eslint-disable-next-line no-new-func
        const val = new Function(`"use strict";return (${expr})`)();
        if (typeof val === "number" && !isNaN(val)) return val;
      }
      return "Error";
    } catch {
      return "Error";
    }
  }

  let resultDisplay = null;

  function handleArithmeticButtonClick(val) {
    if (val === "C") {
      expression = "";
      resultDisplay = null;
      updateArithmeticDisplay();
    } else if (val === "=") {
      const res = safeEval(expression);
      if (res !== "Error") {
        resultDisplay = res;
        addHistory({
          mode: "arithmetic",
          expr: expression,
          res: res.toString()
        });
      } else {
        resultDisplay = "Error";
      }
      updateArithmeticDisplay();
    } else {
      expression += val;
      updateArithmeticDisplay();
    }
  }

  // Add to history and update UI
  function addHistory(item) {
    history.push(item);
    renderHistory();
  }

  function renderHistory() {
    historyList.innerHTML = "";
    if (history.length === 0) {
      historyList.innerHTML = "<li>No calculations yet.</li>";
      clearHistoryBtn.style.display = "none";
      return;
    }
    clearHistoryBtn.style.display = "inline-block";

    history.forEach((item) => {
      const li = document.createElement("li");
      if (item.mode === "arithmetic") {
        li.innerHTML = `<code>${item.expr}</code> = <b>${item.res}</b>`;
      } else if (item.mode === "geometry") {
        const inputsStr = Object.entries(item.inputs)
          .map(([k,v]) => `${k}: ${v}`)
          .join(", ");
        li.innerHTML = `<b>${capitalize(item.shape)}</b> - ${capitalize(item.calcType)} (${inputsStr})<br>Result: ${item.res} ${item.unitTo}`;
      }
      historyList.appendChild(li);
    });
  }

  clearHistoryBtn.addEventListener("click", () => {
    history = [];
    resultDisplay = null;
    expression = "";
    updateArithmeticDisplay();
    geometryResultDiv.textContent = "Result: -";
    renderHistory();
  });

  // Toggle mode
  toggleBtn.addEventListener("click", () => {
    if (mode === "arithmetic") {
      mode = "geometry";
      toggleBtn.textContent = "Switch to Arithmetic Mode";
      toggleBtn.classList.add("geometry");
      arithmeticModeDiv.style.display = "none";
      geometryModeDiv.style.display = "block";
      resetGeometryState();
    } else {
      mode = "arithmetic";
      toggleBtn.textContent = "Switch to Geometry Mode";
      toggleBtn.classList.remove("geometry");
      geometryModeDiv.style.display = "none";
      arithmeticModeDiv.style.display = "block";
    }
  });

  // Geometry input fields render
  function renderGeometryInputs() {
    geometryInputsDiv.innerHTML = "";
    switch(currentShape) {
      case "circle":
        createNumberInput("radius", "Radius:");
        break;
      case "rectangle":
        createNumberInput("width", "Width:");
        createNumberInput("height", "Height:");
        break;
      case "cube":
        createNumberInput("edge", "Edge length:");
        break;
      case "sphere":
        createNumberInput("radius", "Radius:");
        break;
    }
  }

  function createNumberInput(name, label) {
    const wrapper = document.createElement("div");
    wrapper.style.marginBottom = "10px";
    const labelEl = document.createElement("label");
    labelEl.textContent = label;
    const inputEl = document.createElement("input");
    inputEl.type = "number";
    inputEl.min = "0";
    inputEl.step = "any";
    inputEl.value = geometryInputs[name] || "";
    inputEl.style.marginLeft = "5px";
    inputEl.addEventListener("input", e => {
      geometryInputs[name] = e.target.value;
    });
    labelEl.appendChild(inputEl);
    wrapper.appendChild(labelEl);
    geometryInputsDiv.appendChild(wrapper);
  }

  // Populate calculation type select based on shape
  function populateCalcTypeOptions() {
    calcTypeSelect.innerHTML = "";
    geometryCalcTypes[currentShape].forEach(type => {
      const option = document.createElement("option");
      option.value = type;
      option.textContent = capitalize(type);
      calcTypeSelect.appendChild(option);
    });
    geometryCalcType = geometryCalcTypes[currentShape][0];
    calcTypeSelect.value = geometryCalcType;
  }

  // Populate units select based on unitType
  function populateUnitSelects() {
    unitFromSelect.innerHTML = "";
    unitToSelect.innerHTML = "";
    unitsByType[unitType].forEach(unit => {
      const optionFrom = document.createElement("option");
      optionFrom.value = unit;
      optionFrom.textContent = unit;
      unitFromSelect.appendChild(optionFrom);

      const optionTo = document.createElement("option");
      optionTo.value = unit;
      optionTo.textContent = unit;
      unitToSelect.appendChild(optionTo);
    });
    unitFrom = unitsByType[unitType][0];
    unitTo = unitsByType[unitType][1] || unitsByType[unitType][0];
    unitFromSelect.value = unitFrom;
    unitToSelect.value = unitTo;
  }

  // Capitalize first letter utility
  function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  // Reset geometry state when switching or shape change
  function resetGeometryState() {
    geometryInputs = {};
    geometryCalcType = geometryCalcTypes[currentShape][0];
    unitType = "length"; // default, may be updated in calculation
    unitFrom = "m";
    unitTo = "cm";
    geometryResultDiv.textContent = "Result: -";
    renderGeometryInputs();
    populateCalcTypeOptions();
    populateUnitSelects();
  }

  // Calculate geometry
  function calculateGeometry() {
    let res = null;
    try {
      switch(currentShape) {
        case "circle": {
          const r = parseFloat(geometryInputs.radius);
          if (isNaN(r) || r < 0) {
            alert("Please enter a valid radius (>= 0).");
            return;
          }
          if (geometryCalcType === "area") res = Math.PI * r * r;
          else if (geometryCalcType === "circumference") res = 2 * Math.PI * r;
          unitType = geometryCalcType === "circumference" ? "length" : "length";
          break;
        }
        case "rectangle": {
          const w = parseFloat(geometryInputs.width);
          const h = parseFloat(geometryInputs.height);
          if (isNaN(w) || w < 0 || isNaN(h) || h < 0) {
            alert("Please enter valid width and height (>= 0).");
            return;
          }
          if (geometryCalcType === "area") res = w * h;
          else if (geometryCalcType === "perimeter") res = 2 * (w + h);
          unitType = "length";
          break;
        }
        case "cube": {
          const a = parseFloat(geometryInputs.edge);
          if (isNaN(a) || a < 0) {
            alert("Please enter a valid edge length (>= 0).");
            return;
          }
          if (geometryCalcType === "surface area") res = 6 * a * a;
          else if (geometryCalcType === "volume") res = a * a * a;
          unitType = geometryCalcType === "volume" ? "volume" : "length";
          break;
        }
        case "sphere": {
          const r = parseFloat(geometryInputs.radius);
          if (isNaN(r) || r < 0) {
            alert("Please enter a valid radius (>= 0).");
            return;
          }
          if (geometryCalcType === "surface area") res = 4 * Math.PI * r * r;
          else if (geometryCalcType === "volume") res = (4/3) * Math.PI * r * r * r;
          unitType = geometryCalcType === "volume" ? "volume" : "length";
          break;
        }
        default:
          alert("Invalid shape.");
          return;
      }
      if (res !== null) {
        // Convert units
        const fromFactor = unitConversions[unitType][unitFrom];
        const toFactor = unitConversions[unitType][unitTo];
        // For volume and length, conversion factor is direct ratio
        // (already in consistent units)
        const converted = (res * fromFactor) / toFactor;
        const rounded = +converted.toFixed(5);
        geometryResultDiv.textContent = `Result: ${rounded} ${unitTo}`;
        addHistory({
          mode: "geometry",
          shape: currentShape,
          calcType: geometryCalcType,
          inputs: {...geometryInputs},
          unitFrom,
          unitTo,
          res: rounded.toString()
        });
      }
    } catch(e) {
      alert("Error in calculation.");
    }
  }

  // Event Listeners for Geometry Controls
  shapeSelect.addEventListener("change", () => {
    currentShape = shapeSelect.value;
    resetGeometryState();
  });

  calcTypeSelect.addEventListener("change", () => {
    geometryCalcType = calcTypeSelect.value;
  });

  unitFromSelect.addEventListener("change", () => {
    unitFrom = unitFromSelect.value;
  });

  unitToSelect.addEventListener("change", () => {
    unitTo = unitToSelect.value;
  });

  geometryCalcBtn.addEventListener("click", calculateGeometry);

  // Toggle theme
  toggleThemeBtn.addEventListener("click", () => {
    darkMode = !darkMode;
    if (darkMode) {
      calculatorDiv.classList.remove("light-mode");
      calculatorDiv.classList.add("dark-mode");
      toggleThemeBtn.textContent = "Switch to Light Mode";
    } else {
      calculatorDiv.classList.add("light-mode");
      calculatorDiv.classList.remove("dark-mode");
      toggleThemeBtn.textContent = "Switch to Dark Mode";
    }
  });

  // Initialization
  function init() {
    createArithmeticButtons();
    updateArithmeticDisplay();
    resetGeometryState();
    renderHistory();
  }

  init();
})();