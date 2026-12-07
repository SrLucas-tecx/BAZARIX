/**
 * BAZARIX — charts.js
 * Resumen visual y detalles de categorías, pagos, asistencia y confirmación.
 * Dependencias: state.js, utils.js, metricas.js, modales.js, Chart.js.
 */

let chartCategoriesInstance = null;
let chartPaymentsInstance = null;
let chartDetailsReturnFocus = null;

function getChartColor(property, fallback) {
  if (typeof getComputedStyle !== "function") return fallback;
  return getComputedStyle(document.body).getPropertyValue(property).trim() || fallback;
}

function getChartCategoryRows(bz) {
  const expositores = Array.isArray(bz?.expositores) ? bz.expositores : [];
  return getCategoriasPrincipales()
    .map((category) => ({
      name: String(category.nombre || ""),
      color: category.color || getChartColor("--color-accent", "#0d9488"),
      count: expositores.filter((expositor) => expositor.categoria === category.id).length,
    }))
    .filter((category) => category.count > 0)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "es"));
}

function getPaymentTotals(bz) {
  let paid = 0, pending = 0, paidCount = 0, pendingCount = 0;
  const expositores = Array.isArray(bz?.expositores) ? bz.expositores : [];
  expositores.forEach((expositor) => {
    const amount = Number(expositor.costo || 0);
    if (!Number.isFinite(amount)) return;
    if (expositor.pagado) {
      paid += amount;
      paidCount++;
    } else {
      pending += amount;
      pendingCount++;
    }
  });
  return { paid, pending, paidCount, pendingCount, total: paid + pending };
}

function getGuestCounts(bz, field) {
  const invitados = Array.isArray(bz?.invitados) ? bz.invitados : [];
  const count = invitados.filter((guest) => guest[field]).length;
  return { count, total: invitados.length, remaining: invitados.length - count };
}

function setChartMessage(canvasId, messageId, message) {
  const canvas = document.getElementById(canvasId);
  const messageElement = document.getElementById(messageId);
  if (!canvas || !messageElement) return;
  canvas.hidden = Boolean(message);
  messageElement.hidden = !message;
  messageElement.textContent = message;
}

function updateProgressCard(prefix, counts, labels) {
  const percentage = counts.total ? Math.round((counts.count / counts.total) * 100) : 0;
  const value = document.getElementById(`${prefix}-value`);
  const count = document.getElementById(`${prefix}-count`);
  const track = document.getElementById(`${prefix}-track`);
  const fill = document.getElementById(`${prefix}-bar`);
  const note = document.getElementById(`${prefix}-note`);
  if (value) value.textContent = `${percentage}%`;
  if (count) count.textContent = `${counts.count} de ${counts.total} invitados`;
  if (fill) fill.style.width = `${percentage}%`;
  if (track) {
    track.setAttribute("aria-valuenow", String(percentage));
    track.setAttribute("aria-valuetext", `${percentage}%, ${counts.count} de ${counts.total} invitados`);
  }
  if (note) {
    const done = counts.count === 1 ? labels.doneSingular : labels.donePlural;
    const remaining = counts.remaining === 1 ? labels.remainingSingular : labels.remainingPlural;
    note.textContent = counts.total ? `${counts.count} ${done}; ${counts.remaining} ${remaining}.` : "Aún no hay invitados registrados.";
  }
}

function renderCategoryChart(bz) {
  const canvas = document.getElementById("chart-categorias");
  if (!canvas) return;
  const rows = getChartCategoryRows(bz);
  if (chartCategoriesInstance) {
    chartCategoriesInstance.destroy();
    chartCategoriesInstance = null;
  }
  if (!rows.length) {
    setChartMessage("chart-categorias", "chart-categorias-empty", "Aún no hay expositores con categoría asignada.");
    return;
  }

  setChartMessage("chart-categorias", "chart-categorias-empty", "");
  const topRows = rows.slice(0, 5);
  const otherCount = rows.slice(5).reduce((sum, row) => sum + row.count, 0);
  if (otherCount) topRows.push({ name: "Otras", count: otherCount, color: "#94a3b8" });
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  const labels = topRows.map((row) => row.name.length > 22 ? `${row.name.slice(0, 21)}…` : row.name);

  chartCategoriesInstance = new Chart(canvas, {
    type: "bar",
    data: {
      labels,
      datasets: [{
        data: topRows.map((row) => row.count),
        backgroundColor: topRows.map((row) => row.color),
        borderRadius: 6,
        barThickness: 18,
      }],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (context) => {
              const count = Number(context.raw) || 0;
              const share = total ? Math.round((count / total) * 100) : 0;
              return `${count} ${count === 1 ? "expositor" : "expositores"} (${share}%)`;
            },
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          ticks: { precision: 0, color: getChartColor("--color-text-muted", "#64748b") },
          grid: { color: getChartColor("--color-border", "#e2e8f0") },
        },
        y: {
          ticks: { color: getChartColor("--color-text", "#1f2937") },
          grid: { display: false },
        },
      },
    },
  });
}

function renderPaymentChart(bz) {
  const canvas = document.getElementById("chart-pagos");
  if (!canvas) return;
  const totals = getPaymentTotals(bz);
  const paidPercent = totals.total ? Math.round((totals.paid / totals.total) * 100) : 0;
  const pendingPercent = totals.total ? 100 - paidPercent : 0;
  const paidAmount = document.getElementById("chart-pagos-paid-amount");
  const paidShare = document.getElementById("chart-pagos-paid-share");
  const pendingAmount = document.getElementById("chart-pagos-pending-amount");
  const pendingShare = document.getElementById("chart-pagos-pending-share");
  if (paidAmount) paidAmount.textContent = formatCurrency(totals.paid);
  if (paidShare) paidShare.textContent = `${paidPercent}%`;
  if (pendingAmount) pendingAmount.textContent = formatCurrency(totals.pending);
  if (pendingShare) pendingShare.textContent = `${pendingPercent}%`;

  if (chartPaymentsInstance) {
    chartPaymentsInstance.destroy();
    chartPaymentsInstance = null;
  }
  if (!totals.total) {
    setChartMessage("chart-pagos", "chart-pagos-empty", "Aún no hay montos de expositores para comparar.");
    return;
  }

  setChartMessage("chart-pagos", "chart-pagos-empty", "");
  chartPaymentsInstance = new Chart(canvas, {
    type: "bar",
    data: {
      labels: ["Total estimado"],
      datasets: [
        {
          label: "Cobrado",
          data: [totals.paid],
          backgroundColor: getChartColor("--color-paid-card", "#10b981"),
          borderRadius: 6,
          borderSkipped: false,
        },
        {
          label: "Pendiente",
          data: [totals.pending],
          backgroundColor: getChartColor("--color-unpaid-card", "#f59e0b"),
          borderRadius: 6,
          borderSkipped: false,
        },
      ],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (context) => `${context.dataset.label}: ${formatCurrency(context.raw)}` } },
      },
      scales: {
        x: {
          stacked: true,
          beginAtZero: true,
          ticks: {
            color: getChartColor("--color-text-muted", "#64748b"),
            callback: (value) => `$${Number(value).toLocaleString("es-MX")}`,
          },
          grid: { color: getChartColor("--color-border", "#e2e8f0") },
        },
        y: { stacked: true, display: false },
      },
    },
  });
}

function getChartDetailHTML(type, bz) {
  if (type === "categorias") {
    return `<p class="chart-details-intro">Desglose completo de expositores, ingresos estimados, cobros y pendientes. El porcentaje de la tabla representa la participación en ingresos; la gráfica principal ordena por cantidad de expositores.</p>
      <div class="chart-detail-table-wrap">${buildResumenCategoriasHTML(bz)}</div>`;
  }
  if (type === "pagos") {
    const totals = getPaymentTotals(bz);
    return `<p class="chart-details-intro">El gráfico compara el monto marcado como cobrado con el monto que sigue pendiente. El porcentaje se calcula sobre el monto total, no sobre el número de expositores.</p>
      <div class="chart-detail-grid">
        <div><span>Cobrado</span><strong>${formatCurrency(totals.paid)}</strong><small>${totals.paidCount} ${totals.paidCount === 1 ? "expositor" : "expositores"}</small></div>
        <div><span>Pendiente</span><strong>${formatCurrency(totals.pending)}</strong><small>${totals.pendingCount} ${totals.pendingCount === 1 ? "expositor" : "expositores"}</small></div>
        <div><span>Total estimado</span><strong>${formatCurrency(totals.total)}</strong><small>${totals.paidCount + totals.pendingCount} expositores</small></div>
      </div>`;
  }
  if (type === "asistencia" || type === "confirmacion") {
    const isAttendance = type === "asistencia";
    const counts = getGuestCounts(bz, isAttendance ? "asistio" : "confirmado");
    const doneLabel = isAttendance ? "Asistieron" : "Confirmados";
    const remainingLabel = isAttendance ? "No asistieron" : "Sin confirmar";
    const percentage = counts.total ? Math.round((counts.count / counts.total) * 100) : 0;
    const description = isAttendance
      ? "Porcentaje calculado sobre los invitados registrados que tienen asistencia marcada."
      : "Porcentaje calculado sobre los invitados registrados que confirmaron.";
    return `<p class="chart-details-intro">${description}</p>
      <div class="chart-detail-grid">
        <div><span>${doneLabel}</span><strong>${counts.count}</strong><small>${percentage}% del total</small></div>
        <div><span>${remainingLabel}</span><strong>${counts.remaining}</strong><small>${counts.total ? 100 - percentage : 0}% del total</small></div>
        <div><span>Total de invitados</span><strong>${counts.total}</strong><small>Personas registradas</small></div>
      </div>`;
  }
  throw new RangeError(`Tipo de detalle de gráfica desconocido: ${type}`);
}

function openChartDetails(type) {
  const modal = document.getElementById("modal-chart-details");
  const title = document.getElementById("chart-details-title");
  const content = document.getElementById("chart-details-content");
  if (!modal || !title || !content) {
    console.error("No se encontró el modal de detalles de gráficas.");
    return;
  }

  const titles = {
    categorias: "Detalle: expositores por categoría",
    pagos: "Detalle: balance de pagos",
    asistencia: "Detalle: asistencia de invitados",
    confirmacion: "Detalle: confirmación de invitados",
  };
  if (!Object.prototype.hasOwnProperty.call(titles, type)) {
    throw new RangeError(`Tipo de gráfica desconocido: ${type}`);
  }

  title.textContent = titles[type];
  content.innerHTML = getChartDetailHTML(type, getActiveBazaar());
  chartDetailsReturnFocus = document.activeElement;
  openModal("modal-chart-details");
  document.getElementById("chart-details-close")?.focus();
}

function closeChartDetails() {
  closeModal("modal-chart-details");
  if (typeof chartDetailsReturnFocus?.focus === "function") chartDetailsReturnFocus.focus();
  chartDetailsReturnFocus = null;
}

function updateCharts() {
  if (typeof Chart === "undefined") return;
  const bz = getActiveBazaar();
  if (!bz) return;
  renderCategoryChart(bz);
  renderPaymentChart(bz);
  updateProgressCard("chart-asistencia", getGuestCounts(bz, "asistio"), {
    doneSingular: "asistió", donePlural: "asistieron", remainingSingular: "no asistió", remainingPlural: "no asistieron",
  });
  updateProgressCard("chart-confirmacion", getGuestCounts(bz, "confirmado"), {
    doneSingular: "confirmó", donePlural: "confirmaron", remainingSingular: "sin confirmar", remainingPlural: "sin confirmar",
  });
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && document.getElementById("modal-chart-details")?.classList.contains("open")) {
    closeChartDetails();
  }
});

document.getElementById("modal-chart-details")?.addEventListener("click", (event) => {
  if (event.target === event.currentTarget) closeChartDetails();
});
