
// ============================================================
// FILESURE - DATA PROCESSING & VALIDATION ENGINE
// Source: public/filings.json
// All financial values are normalized to ₹ lakh.
// Original filing data is never modified.
// ============================================================

// ------------------------------------------------------------
// 1. DATE NORMALIZATION
// Supports YYYY-MM-DD and DD/MM/YYYY
// ------------------------------------------------------------

function normalizeDate(value) {
  if (!value) return null;

  const text = String(value).trim();

  let match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (match) {
    const [, year, month, day] = match;
    const date = new Date(`${year}-${month}-${day}T00:00:00Z`);

    if (
      date.getUTCFullYear() === Number(year) &&
      date.getUTCMonth() + 1 === Number(month) &&
      date.getUTCDate() === Number(day)
    ) {
      return `${year}-${month}-${day}`;
    }

    return null;
  }

  match = text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

  if (match) {
    const [, day, month, year] = match;
    return normalizeDate(`${year}-${month}-${day}`);
  }

  return null;
}

// ------------------------------------------------------------
// 2. FINANCIAL UNIT CONVERSION
// Everything is converted into ₹ lakh.
// ------------------------------------------------------------

function convertToLakhs(value, unit) {
  if (value == null || !Number.isFinite(Number(value))) {
    return null;
  }

  switch (String(unit || "").toLowerCase()) {
    case "rupees":
      return Number(value) / 100000;

    case "lakhs":
      return Number(value);

    case "crores":
      return Number(value) * 100;

    default:
      return null;
  }
}

// ------------------------------------------------------------
// 3. STABLE COMPARISON FOR DUPLICATE DETECTION
// Normalizes dates and object key ordering.
// ------------------------------------------------------------

function stableStringify(value) {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }

  if (value && typeof value === "object") {
    const normalized = { ...value };

    if (normalized.filed) {
      normalized.filed =
        normalizeDate(normalized.filed) || normalized.filed;
    }

    return `{${Object.keys(normalized)
      .sort()
      .map(
        (key) =>
          `${JSON.stringify(key)}:${stableStringify(normalized[key])}`
      )
      .join(",")}}`;
  }

  return JSON.stringify(value);
}

// ------------------------------------------------------------
// 4. DUPLICATE AND CONFLICT DETECTION
// Exact duplicates are removed from analytics.
// Conflicting records sharing an ID are flagged.
// ------------------------------------------------------------

function analyzeDuplicates(filings) {
  const seenRecords = new Set();
  const uniqueRecords = [];
  const conflictingIds = new Set();

  const idGroups = new Map();

  filings.forEach((filing) => {
    if (!filing.id) return;

    if (!idGroups.has(filing.id)) {
      idGroups.set(filing.id, []);
    }

    idGroups.get(filing.id).push(filing);
  });

  idGroups.forEach((records, id) => {
    const variants = new Set(
      records.map(stableStringify)
    );

    if (variants.size > 1) {
      conflictingIds.add(id);
    }
  });

  let duplicateCount = 0;

  filings.forEach((filing) => {
    const signature = stableStringify(filing);

    if (seenRecords.has(signature)) {
      duplicateCount++;
      return;
    }

    seenRecords.add(signature);
    uniqueRecords.push(filing);
  });

  return {
    uniqueRecords,
    duplicateCount,
    conflictingIds,
  };
}

// ------------------------------------------------------------
// 5. FINANCIAL YEAR UTILITIES
// ------------------------------------------------------------

function getFinancialYearStart(year) {
  const match = String(year || "").match(/^(\d{4})-\d{2}$/);
  return match ? Number(match[1]) : null;
}

function generateFinancialYears(years) {
  const starts = years
    .map(getFinancialYearStart)
    .filter((year) => year !== null);

  if (!starts.length) return [];

  const first = Math.min(...starts);
  const last = Math.max(...starts);

  return Array.from(
    { length: last - first + 1 },
    (_, index) => {
      const start = first + index;
      return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
    }
  );
}

// ------------------------------------------------------------
// 6. SELECT FINANCIAL STATEMENTS
// Revised statements take precedence.
// Conflicting filing IDs are excluded from calculations.
// ------------------------------------------------------------

function selectFinancialStatements(filings, conflictingIds, issues) {
  const accounts = filings.filter(
    (filing) =>
      filing.form === "Accounts" &&
      filing.financial_year &&
      !conflictingIds.has(filing.id)
  );

  const grouped = {};

  accounts.forEach((filing) => {
    const year = filing.financial_year;

    if (!grouped[year]) {
      grouped[year] = [];
    }

    grouped[year].push(filing);
  });

  const selected = [];

  Object.entries(grouped).forEach(([year, records]) => {
    const revised = records.filter(
      (record) => record.note === "Revised"
    );

    if (revised.length > 0) {
      issues.push({
        type: "Revised financial statement",
        year,
        filingId: revised[revised.length - 1].id,
        description:
          `A revised financial statement exists for FY${year}. ` +
          "The revised statement is used instead of the original.",
        severity: "Medium",
      });
    } else if (records.length > 1) {
      issues.push({
        type: "Multiple financial statements",
        year,
        filingId: records[0].id,
        description:
          `Multiple financial statements exist for FY${year}. ` +
          "The latest dated statement is selected, but the records should be reviewed.",
        severity: "Medium",
      });
    }

    // Revised first, then latest filing date.
    records.sort((a, b) => {
      const revisedDifference =
        Number(b.note === "Revised") -
        Number(a.note === "Revised");

      if (revisedDifference !== 0) {
        return revisedDifference;
      }

      return (
        (normalizeDate(b.filed) || "").localeCompare(
          normalizeDate(a.filed) || ""
        )
      );
    });

    selected.push(records[0]);
  });

  return selected;
}

// ------------------------------------------------------------
// 7. BUILD YEAR-WISE FINANCIAL DATA
// ------------------------------------------------------------

function buildFinancialData(accounts, issues) {
  const years = generateFinancialYears(
    accounts.map((record) => record.financial_year)
  );

  const accountMap = new Map(
    accounts.map((record) => [record.financial_year, record])
  );

  return years.map((year) => {
    const filing = accountMap.get(year);

    if (!filing) {
      issues.push({
        type: "Missing financial year",
        year,
        filingId: null,
        description:
          `No financial statements were found for FY${year}. ` +
          "The year is displayed as missing; no values have been estimated.",
        severity: "High",
      });

      return {
        year,
        revenue: null,
        profit: null,
        margin: null,
        yoyGrowth: null,
        profitGrowth: null,
        filingId: null,
        filed: null,
        revised: false,
        missing: true,
      };
    }

    const revenue = convertToLakhs(
      filing.revenue,
      filing.unit
    );

    const profit = convertToLakhs(
      filing.profit,
      filing.unit
    );

    if (revenue === null || profit === null) {
      issues.push({
        type: "Invalid financial data",
        year,
        filingId: filing.id,
        description:
          "Revenue or profit could not be normalized because a value or financial unit is missing or invalid.",
        severity: "High",
      });
    }

    return {
      year,
      revenue,
      profit,

      margin:
        revenue !== null && revenue !== 0 && profit !== null
          ? (profit / revenue) * 100
          : null,

      yoyGrowth: null,
      profitGrowth: null,

      filingId: filing.id,
      filed: normalizeDate(filing.filed),
      revised: filing.note === "Revised",
      missing: false,
    };
  });
}

// ------------------------------------------------------------
// 8. CALCULATE YEAR-ON-YEAR GROWTH
// Growth is not calculated across a missing year.
// Negative previous-year values are not used for
// percentage growth because the result can mislead.
// ------------------------------------------------------------

function calculateGrowth(financialData) {
  financialData.forEach((item, index) => {
    if (index === 0) return;

    const previous = financialData[index - 1];

    if (
      previous.revenue !== null &&
      previous.revenue > 0 &&
      item.revenue !== null
    ) {
      item.yoyGrowth =
        ((item.revenue - previous.revenue) /
          previous.revenue) * 100;
    }

    if (
      previous.profit !== null &&
      previous.profit > 0 &&
      item.profit !== null
    ) {
      item.profitGrowth =
        ((item.profit - previous.profit) /
          previous.profit) * 100;
    }
  });

  return financialData;
}

// ------------------------------------------------------------
// 9. ANOMALY DETECTION
// ------------------------------------------------------------

function detectAnomalies(financialData, filings, issues) {
  // Suspicious revenue decline greater than 50%.
  for (let i = 1; i < financialData.length; i++) {
    const current = financialData[i];
    const previous = financialData[i - 1];

    if (
      current.revenue !== null &&
      previous.revenue !== null &&
      previous.revenue > 0 &&
      current.yoyGrowth !== null &&
      current.yoyGrowth <= -50
    ) {
      issues.push({
        type: "Suspicious revenue decline",
        year: current.year,
        filingId: current.filingId,
        description:
          `Revenue declined by ${Math.abs(current.yoyGrowth).toFixed(1)}% ` +
          `in FY${current.year} compared with the previous year. ` +
          "The original reported value is retained without automatic correction.",
        severity: "High",
      });
    }
  }

  // Loan chronology check.
  const registered = filings.filter(
    (item) => item.form === "Loan registered"
  );

  const repaid = filings.filter(
    (item) => item.form === "Loan repaid"
  );

  registered.forEach((loan) => {
    const registrationDate = normalizeDate(loan.filed);

    repaid.forEach((repayment) => {
      if (repayment.lender !== loan.lender) return;

      const repaymentDate = normalizeDate(repayment.filed);

      if (
        registrationDate &&
        repaymentDate &&
        repaymentDate < registrationDate
      ) {
        issues.push({
          type: "Loan chronology inconsistency",
          filingId: repayment.id,
          year: null,
          description:
            `The recorded loan repayment date (${repaymentDate}) ` +
            `precedes the loan registration date (${registrationDate}). ` +
            "Both original records are retained for review.",
          severity: "Medium",
        });
      }
    });
  });
}
// ------------------------------------------------------------
// 10. TIMELINE EVENTS
// Events are ordered by the recorded filing date.
// ------------------------------------------------------------

function buildTimeline(filings, conflictingIds) {
  return filings
    .map((filing, index) => ({
      ...filing,
      eventDate: normalizeDate(filing.filed),
      hasConflict: conflictingIds.has(filing.id),
      originalIndex: index,
    }))
    .sort((a, b) => {
      if (!a.eventDate) return 1;
      if (!b.eventDate) return -1;

      return (
        a.eventDate.localeCompare(b.eventDate) ||
        a.originalIndex - b.originalIndex
      );
    });
}

// ------------------------------------------------------------
// 11. MAIN PROCESSING FUNCTION
// ------------------------------------------------------------

export function processFilingsData(originalData) {
  if (
    !originalData ||
    typeof originalData !== "object" ||
    !Array.isArray(originalData.filings)
  ) {
    throw new Error(
      "Invalid company data: expected an object containing a filings array."
    );
  }

  const originalFilings = originalData.filings;
  const issues = [];

  // Detect duplicates and conflicting IDs.
  const duplicateResult = analyzeDuplicates(originalFilings);

  const uniqueRecords = duplicateResult.uniqueRecords;
  const conflictingIds = duplicateResult.conflictingIds;

  if (duplicateResult.duplicateCount > 0) {
    issues.push({
      type: "Duplicate filings",
      year: null,
      filingId: null,
      description:
        `${duplicateResult.duplicateCount} exact duplicate filing record(s) ` +
        "were identified and excluded from analytics. Original JSON remains unchanged.",
      severity: "Low",
    });
  }

  conflictingIds.forEach((id) => {
    issues.push({
      type: "Conflicting filing ID",
      year: null,
      filingId: id,
      description:
        `Multiple different records use filing ID ${id}. ` +
        "All versions are retained in the source, but excluded from financial calculations until reviewed.",
      severity: "High",
    });
  });

  // Identify records with invalid dates.
  uniqueRecords.forEach((filing) => {
    if (filing.filed && !normalizeDate(filing.filed)) {
      issues.push({
        type: "Invalid filing date",
        year: filing.financial_year || null,
        filingId: filing.id || null,
        description:
          `The recorded filing date "${filing.filed}" could not be interpreted.`,
        severity: "Medium",
      });
    }
  });

  // Prepare records for analytics.
  const analyticsFilings = uniqueRecords.filter(
    (filing) => !conflictingIds.has(filing.id)
  );

  // Select financial statements.
  const selectedAccounts = selectFinancialStatements(
    analyticsFilings,
    conflictingIds,
    issues
  );

  // Build financial history.
  let financialData = buildFinancialData(
    selectedAccounts,
    issues
  );

  financialData = calculateGrowth(financialData);

  // Detect unusual events.
  detectAnomalies(
    financialData,
    analyticsFilings,
    issues
  );

  // Create timeline.
  const timelineEvents = buildTimeline(
    uniqueRecords,
    conflictingIds
  );

  // Latest available financial position.
  const reportedYears = financialData.filter(
    (item) => !item.missing &&
      item.revenue !== null &&
      item.profit !== null
  );

  const latestFinancial = reportedYears.length
    ? reportedYears[reportedYears.length - 1]
    : null;

  return {
    company: originalData.company,

    totalFilings: originalFilings.length,

    uniqueFilings: uniqueRecords.length,

    duplicateCount: duplicateResult.duplicateCount,

    financialData,

    latestFinancial,

    timelineEvents,

    filings: uniqueRecords,

    anomalies: issues,

    qualityIssues: issues,

    conflictingIds: [...conflictingIds],

    originalData,
  };
}

// ------------------------------------------------------------
// 12. LOAD ORIGINAL JSON
// ------------------------------------------------------------

export async function getProcessedData() {
  const response = await fetch("/filings.json");

  if (!response.ok) {
    throw new Error(
      `Unable to load filings.json (HTTP ${response.status}).`
    );
  }

  const originalData = await response.json();

  return processFilingsData(originalData);
}
