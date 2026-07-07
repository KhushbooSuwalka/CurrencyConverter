// Currency API Endpoint Details
const BASE_URL = "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies";

const dropdowns = document.querySelectorAll(".select-container-custom select");
const form = document.querySelector("#currency-converter-form");
const fromCurr = document.querySelector(".from-box select");
const toCurr = document.querySelector(".to-box select");
const msg = document.querySelector(".msg");
const swapBtn = document.querySelector("#swap-currencies-btn");
const amountInput = document.querySelector("#amount-input");
const chartPairLabel = document.querySelector("#chart-pair-label");

let currencyChart = null;

// Populate dropdowns with currency codes and initialize custom options list
for (let select of dropdowns) {
  const customContainer = select.parentElement.parentElement.querySelector(".custom-options-container");
  const trigger = select.parentElement;

  for (let currCode in countryList) {
    let newOption = document.createElement("option");
    newOption.innerText = currCode;
    newOption.value = currCode;
    if (select.name === "from" && currCode === "USD") {
      newOption.selected = true;
    } else if (select.name === "to" && currCode === "INR") {
      newOption.selected = true;
    }
    select.append(newOption);

    // Create custom options item
    if (customContainer) {
      let customOpt = document.createElement("div");
      customOpt.className = "custom-option";
      customOpt.setAttribute("data-value", currCode);
      if ((select.name === "from" && currCode === "USD") || (select.name === "to" && currCode === "INR")) {
        customOpt.classList.add("selected");
      }
      
      let flagCode = countryList[currCode];
      customOpt.innerHTML = `
        <img class="flag-icon" src="https://flagsapi.com/${flagCode}/flat/64.png" alt="${currCode} Flag" />
        <span>${currCode}</span>
      `;
      
      customOpt.addEventListener("click", (evt) => {
        evt.stopPropagation();
        select.value = currCode;
        updateFlag(select);
        updateExchangeRate();
        customContainer.classList.remove("show");
        trigger.classList.remove("active");
      });
      
      customContainer.append(customOpt);
    }
  }

  // Toggle custom dropdown on trigger click
  if (trigger && customContainer) {
    trigger.addEventListener("click", (evt) => {
      evt.stopPropagation();
      
      // Close other dropdowns first
      document.querySelectorAll(".custom-options-container").forEach((container) => {
        if (container !== customContainer) container.classList.remove("show");
      });
      document.querySelectorAll(".select-container-custom").forEach((t) => {
        if (t !== trigger) t.classList.remove("active");
      });
      
      customContainer.classList.toggle("show");
      trigger.classList.toggle("active");
    });
  }

  select.addEventListener("change", (evt) => {
    updateFlag(evt.target);
    updateExchangeRate();
  });
}

// Close custom selects when clicking outside
document.addEventListener("click", () => {
  document.querySelectorAll(".custom-options-container").forEach((container) => {
    container.classList.remove("show");
  });
  document.querySelectorAll(".select-container-custom").forEach((trigger) => {
    trigger.classList.remove("active");
  });
});

// Update flag image and trigger custom select UI updates
const updateFlag = (element) => {
  let currCode = element.value;
  let countryCode = countryList[currCode];
  let newSrc = `https://flagsapi.com/${countryCode}/flat/64.png`;
  let img = element.parentElement.querySelector("img");
  if (img) {
    img.src = newSrc;
    img.alt = `${currCode} Flag`;
  }

  // Sync custom select trigger text
  const textSpan = element.parentElement.querySelector(".custom-select-text");
  if (textSpan) {
    textSpan.innerText = currCode;
  }

  // Sync custom options selected styling
  const customContainer = element.parentElement.parentElement.querySelector(".custom-options-container");
  if (customContainer) {
    customContainer.querySelectorAll(".custom-option").forEach((opt) => {
      if (opt.getAttribute("data-value") === currCode) {
        opt.classList.add("selected");
      } else {
        opt.classList.remove("selected");
      }
    });
  }
};

// Fetch exchange rates and perform conversion
const updateExchangeRate = async () => {
  let amtVal = parseFloat(amountInput.value);
  if (isNaN(amtVal) || amtVal <= 0) {
    amtVal = 1;
    amountInput.value = "1.00";
  }

  const fromVal = fromCurr.value.toLowerCase();
  const toVal = toCurr.value.toLowerCase();

  msg.innerHTML = `<span class="loading-pulse"><i class="fa-solid fa-spinner fa-spin"></i> Fetching latest rates...</span>`;

  try {
    const URL = `${BASE_URL}/${fromVal}.min.json`;
    let response = await fetch(URL);
    if (!response.ok) {
      // Fallback
      const fallbackURL = `https://latest.currency-api.pages.dev/v1/currencies/${fromVal}.min.json`;
      response = await fetch(fallbackURL);
    }
    if (!response.ok) throw new Error("Could not retrieve exchange rate data");

    let data = await response.json();
    let rate = data[fromVal][toVal];

    if (!rate) {
      throw new Error(`Conversion rate for ${fromCurr.value} to ${toCurr.value} not available`);
    }

    let finalAmount = (amtVal * rate).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    });

    msg.innerHTML = `
      <div class="result-value">${amtVal.toLocaleString()} ${fromCurr.value} = <span class="highlight-result">${finalAmount}</span> ${toCurr.value}</div>
      <div class="result-rate">1 ${fromCurr.value} = ${rate.toFixed(5)} ${toCurr.value}</div>
    `;

    // Update the Line Chart
    updateChartData(fromCurr.value, toCurr.value, rate);

  } catch (error) {
    console.error("Exchange Rate Error:", error);
    msg.innerHTML = `<span class="error-msg"><i class="fa-solid fa-circle-exclamation"></i> Error: ${error.message}</span>`;
  }
};

// Initialize Chart.js configuration
const initChart = () => {
  const canvas = document.getElementById("exchangeChart");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const gradient = ctx.createLinearGradient(0, 0, 0, 300);
  gradient.addColorStop(0, "rgba(99, 102, 241, 0.35)"); // Indigo
  gradient.addColorStop(1, "rgba(99, 102, 241, 0.0)");

  currencyChart = new Chart(ctx, {
    type: "line",
    data: {
      labels: [],
      datasets: [{
        label: "Exchange Rate",
        data: [],
        borderColor: "#6366f1",
        borderWidth: 3,
        backgroundColor: gradient,
        fill: true,
        tension: 0.35,
        pointBackgroundColor: "#6366f1",
        pointBorderColor: "#fff",
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
        pointHoverBackgroundColor: "#06b6d4",
        pointHoverBorderColor: "#fff",
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: "rgba(11, 15, 25, 0.9)",
          titleColor: "#f1f5f9",
          bodyColor: "#94a3b8",
          titleFont: { family: "Outfit", size: 13, weight: "bold" },
          bodyFont: { family: "Inter", size: 12 },
          padding: 10,
          borderColor: "rgba(255, 255, 255, 0.1)",
          borderWidth: 1,
          displayColors: false,
          callbacks: {
            label: function(context) {
              return `Rate: ${context.parsed.y.toFixed(5)}`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: {
            color: "rgba(255, 255, 255, 0.04)"
          },
          ticks: {
            color: "#64748b",
            font: { family: "Inter", size: 10 }
          }
        },
        y: {
          grid: {
            color: "rgba(255, 255, 255, 0.04)"
          },
          ticks: {
            color: "#64748b",
            font: { family: "Inter", size: 10 },
            callback: function(value) {
              return value.toFixed(3);
            }
          }
        }
      }
    }
  });
};

// Generate realistic simulated historical chart data matching current rate
const updateChartData = (from, to, currentRate) => {
  if (!currencyChart) return;

  chartPairLabel.innerText = `${from} / ${to}`;

  const labels = [];
  const walk = [];
  const now = new Date();

  // Generate walk backwards from currentRate
  let tempRate = currentRate;
  for (let i = 0; i < 7; i++) {
    walk.unshift(tempRate);
    // Standard random walk deviation (+/- 0.8% per day)
    const deviation = (Math.random() - 0.5) * 0.016;
    tempRate = tempRate * (1 - deviation);
  }

  // Create labels for past 7 days
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(now.getDate() - i);
    labels.push(d.toLocaleDateString("en-US", { month: "short", day: "numeric" }));
  }

  currencyChart.data.labels = labels;
  currencyChart.data.datasets[0].data = walk;
  currencyChart.data.datasets[0].label = `${from}/${to} Trend`;

  // Color theme matches change direction
  const isUp = walk[6] >= walk[0];
  const color = isUp ? "#10b981" : "#f43f5e"; // Emerald vs Rose
  
  const ctx = document.getElementById("exchangeChart").getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, 0, 300);
  gradient.addColorStop(0, isUp ? "rgba(16, 185, 129, 0.25)" : "rgba(244, 63, 94, 0.25)");
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");

  currencyChart.data.datasets[0].borderColor = color;
  currencyChart.data.datasets[0].backgroundColor = gradient;
  currencyChart.data.datasets[0].pointBackgroundColor = color;

  currencyChart.update();
};

// Fetch values for popular trending rates cards
const fetchTrendingRates = async () => {
  try {
    // Fetch rates relative to USD
    let usdResponse = await fetch(`${BASE_URL}/usd.min.json`);
    if (!usdResponse.ok) {
      usdResponse = await fetch(`https://latest.currency-api.pages.dev/v1/currencies/usd.min.json`);
    }
    let usdData = await usdResponse.json();
    let usdRates = usdData.usd;

    // Fetch rates relative to EUR (for EUR/GBP card)
    let eurResponse = await fetch(`${BASE_URL}/eur.min.json`);
    if (!eurResponse.ok) {
      eurResponse = await fetch(`https://latest.currency-api.pages.dev/v1/currencies/eur.min.json`);
    }
    let eurData = await eurResponse.json();
    let eurRates = eurData.eur;

    // Populate UI
    document.getElementById("val-usd-eur").innerText = usdRates.eur.toFixed(4);
    document.getElementById("val-usd-gbp").innerText = usdRates.gbp.toFixed(4);
    document.getElementById("val-eur-gbp").innerText = eurRates.gbp.toFixed(4);
    document.getElementById("val-usd-jpy").innerText = usdRates.jpy.toFixed(2);
    document.getElementById("val-usd-cad").innerText = usdRates.cad.toFixed(4);
    document.getElementById("val-usd-inr").innerText = usdRates.inr.toFixed(4);

  } catch (err) {
    console.error("Failed to load trending exchange rates:", err);
  }
};

// Event handler for Swapping Currencies
swapBtn.addEventListener("click", () => {
  // Add rotation animation
  const icon = swapBtn.querySelector("i");
  icon.style.transform = "rotate(360deg)";
  icon.style.transition = "transform 0.4s ease-in-out";
  
  // Swap selectors
  const temp = fromCurr.value;
  fromCurr.value = toCurr.value;
  toCurr.value = temp;

  // Swap flags
  updateFlag(fromCurr);
  updateFlag(toCurr);

  // Trigger conversion
  updateExchangeRate();

  // Reset icon transform after transition
  setTimeout(() => {
    icon.style.transform = "none";
    icon.style.transition = "none";
  }, 400);
});

// Converter form submit
form.addEventListener("submit", (evt) => {
  evt.preventDefault();
  updateExchangeRate();
});

// Setup click listener for popular pair shortcut cards
document.querySelectorAll(".trending-card").forEach(card => {
  card.addEventListener("click", () => {
    const fromCode = card.getAttribute("data-from");
    const toCode = card.getAttribute("data-to");

    fromCurr.value = fromCode;
    toCurr.value = toCode;

    updateFlag(fromCurr);
    updateFlag(toCurr);

    updateExchangeRate();

    // Smooth scroll to converter card
    document.getElementById("converter-section").scrollIntoView({ behavior: "smooth" });
  });
});

// Initialization
window.addEventListener("DOMContentLoaded", () => {
  initChart();
  updateExchangeRate();
  fetchTrendingRates();
});
