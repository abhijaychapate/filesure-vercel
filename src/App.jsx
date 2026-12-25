
import { useEffect, useState } from "react";

import {
  LayoutDashboard,
  ChartNoAxesCombined,
  History,
  ShieldAlert,
  Files,
  Download,
  Building2,
  CalendarDays,
  TrendingUp,
  TrendingDown,
  Wallet,
  FileText,
  AlertTriangle,
  Menu,
  X,
  CheckCircle2,
  CircleDollarSign,
} from "lucide-react";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

import { getProcessedData } from "./data/processedData";
import "./App.css";

// ======================================================
// 1. NAVIGATION
// ======================================================

const navigation = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "financials", label: "Financial Analysis", icon: ChartNoAxesCombined },
  { id: "timeline", label: "Company Timeline", icon: History },
  { id: "quality", label: "Data Quality", icon: ShieldAlert },
  { id: "filings", label: "Filings", icon: Files },
];

// ======================================================
// 2. HELPERS
// ======================================================

const formatCurrency = (value) => {
  if (value == null || !Number.isFinite(value)) return "—";

  return `₹${value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} L`;
};

const formatPercent = (value) => {
  if (value == null || !Number.isFinite(value)) return "—";

  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
};

const formatDate = (date) => {
  if (!date) return "Date unavailable";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatYear = (year) => {
  if (!year) return "—";
  return `FY ${year.replace("-", "–")}`;
};

const getSeverityClass = (severity) => {
  switch (severity) {
    case "High":
      return "severity-high";
    case "Medium":
      return "severity-medium";
    default:
      return "severity-low";
  }
};

// ======================================================
// 3. SIDEBAR
// ======================================================

function Sidebar({ activePage, onNavigate, mobileOpen, onClose }) {
  return (
    <>
      {mobileOpen && (
        <button
          className="sidebar-overlay"
          onClick={onClose}
          aria-label="Close navigation"
        />
      )}

      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-symbol">
            <Files size={22} />
          </div>

          <div>
            <div className="brand-name">FileSure</div>
            <div className="brand-caption">Company Intelligence</div>
          </div>

          <button
            className="mobile-close"
            onClick={onClose}
            aria-label="Close menu"
          >
            <X size={21} />
          </button>
        </div>

        <div className="nav-section-label">WORKSPACE</div>

        <nav className="navigation">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`nav-item ${activePage === id ? "nav-active" : ""}`}
              onClick={() => {
                onNavigate(id);
                onClose();
              }}
            >
              <Icon size={19} />
              <span>{label}</span>

              {activePage === id && <span className="active-indicator" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-info">
            <div className="sidebar-info-icon">
              <Building2 size={18} />
            </div>

            <div>
              <strong>Company records</strong>
              <span>Original source data</span>
            </div>
          </div>

          <div className="sidebar-footer">
            FileSure Intelligence
            <span>Sample project · 2026</span>
          </div>
        </div>
      </aside>
    </>
  );
}

// ======================================================
// 4. HEADER
// ======================================================

function Header({ company, onDownload, onMenu }) {
  return (
    <header className="top-header">
      <button className="menu-button" onClick={onMenu} aria-label="Open menu">
        <Menu size={22} />
      </button>

      <div className="breadcrumb">
        <span>Companies</span>
        <span className="breadcrumb-separator">/</span>
        <strong>{company}</strong>
      </div>

      <button className="download-button" onClick={onDownload}>
        <Download size={16} />
        <span>Download JSON</span>
      </button>
    </header>
  );
}

// ======================================================
// 5. KPI CARD
// ======================================================

function StatCard({ title, value, subtitle, icon: Icon, trend, tone }) {
  return (
    <article className="stat-card">
      <div className="stat-card-top">
        <span className="stat-label">{title}</span>
        <span className={`stat-icon ${tone}`}>
          <Icon size={19} />
        </span>
      </div>

      <div className="stat-value">{value}</div>

      <div className="stat-footer">
        {trend === "up" && <TrendingUp size={15} className="positive-icon" />}
        {trend === "down" && <TrendingDown size={15} className="negative-icon" />}
        <span>{subtitle}</span>
      </div>
    </article>
  );
}

// ======================================================
// 6. COMPANY BANNER
// ======================================================

function CompanyBanner({ data }) {
  const incorporation = data.timelineEvents.find(
    (event) => event.form === "Incorporation"
  );

  const years = data.financialData;

  return (
    <section className="company-banner">
      <div className="company-banner-main">
        <div className="company-avatar">
          <Building2 size={27} />
        </div>

        <div className="company-details">
          <div className="company-eyebrow">
            <span className="status-dot" />
            FICTIONAL COMPANY RECORD
          </div>

          <h1>{data.company}</h1>

          <div className="company-meta">
            <span>
              <CalendarDays size={14} />
              Incorporated {formatDate(incorporation?.eventDate)}
            </span>

            <span>
              <FileText size={14} />
              {data.totalFilings} original filings
            </span>
          </div>
        </div>
      </div>

      <div className="company-banner-badge">
        <span>FINANCIAL YEARS COVERED</span>
        <strong>
          {years[0]?.year || "—"} to {years[years.length - 1]?.year || "—"}
        </strong>
      </div>
    </section>
  );
}

// ======================================================
// 7. FINANCIAL CHART DATA
// ======================================================

function prepareChartData(financialData) {
  return financialData.map((item) => ({
    year: item.year,
    revenue: item.revenue,
    profit: item.profit,
  }));
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="chart-tooltip">
      <strong>{formatYear(label)}</strong>

      {payload.map((item) => (
        <div key={item.dataKey}>
          <span>{item.name}: </span>
          <strong>
            {item.value == null ? "Unavailable" : formatCurrency(item.value)}
          </strong>
        </div>
      ))}
    </div>
  );
}

// ======================================================
// 8. REVENUE TREND
// ======================================================

function RevenueChart({ financialData }) {
  const chartData = prepareChartData(financialData);

  return (
    <section className="panel chart-panel">
      <div className="panel-heading">
        <div>
          <h2>Revenue trend</h2>
          <p>Annual revenue from operations</p>
        </div>

        <span className="chart-unit">₹ LAKH</span>
      </div>

      <div className="chart-container">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={chartData}
            margin={{ top: 12, right: 12, left: -12, bottom: 5 }}
          >
            <CartesianGrid
              stroke="#E9EDF4"
              strokeDasharray="4 4"
              vertical={false}
            />

            <XAxis
              dataKey="year"
              tickFormatter={(value) => value.slice(0, 4)}
              tick={{ fill: "#8792A5", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
            />

            <YAxis
              tick={{ fill: "#8792A5", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(value) => `₹${value}`}
            />

            <Tooltip content={<ChartTooltip />} />

            <Line
              type="monotone"
              dataKey="revenue"
              name="Revenue"
              stroke="#244A89"
              strokeWidth={2.7}
              connectNulls={false}
              dot={{ r: 4, fill: "#244A89" }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-note">
        <span className="chart-note-dot" />
        Missing financial years are shown as gaps, not zero values.
      </div>
    </section>
  );
}

// ======================================================
// 9. PROFIT TREND
// ======================================================

function ProfitChart({ financialData }) {
  const chartData = prepareChartData(financialData);

  return (
    <section className="panel chart-panel">
      <div className="panel-heading">
        <div>
          <h2>Profit trend</h2>
          <p>Annual net profit after tax</p>
        </div>

        <span className="chart-unit">₹ LAKH</span>
      </div>

      <div className="chart-container">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 12, right: 12, left: -12, bottom: 5 }}
          >
            <CartesianGrid
              stroke="#E9EDF4"
              strokeDasharray="4 4"
              vertical={false}
            />

            <XAxis
              dataKey="year"
              tickFormatter={(value) => value.slice(0, 4)}
              tick={{ fill: "#8792A5", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
            />

            <YAxis
              tick={{ fill: "#8792A5", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(value) => `₹${value}`}
            />

            <Tooltip content={<ChartTooltip />} />

            <Bar
              dataKey="profit"
              name="Profit"
              fill="#0D9F91"
              radius={[5, 5, 0, 0]}
              maxBarSize={35}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-note">
        <span className="chart-note-dot" />
        Negative profits are retained and shown below zero.
      </div>
    </section>
  );
}

// ======================================================
// 10. FINANCIAL TABLE
// ======================================================

function FinancialSnapshot({ financialData }) {
  return (
    <section className="panel snapshot-panel">
      <div className="panel-heading">
        <div>
          <h2>Year-wise financial figures</h2>
          <p>Normalized reported financial statements</p>
        </div>
      </div>

      <div className="table-scroll">
        <table className="financial-table">
          <thead>
            <tr>
              <th>Financial year</th>
              <th>Revenue</th>
              <th>Revenue growth</th>
              <th>Profit</th>
              <th>Margin</th>
              <th>Source</th>
            </tr>
          </thead>

          <tbody>
            {financialData.map((item) => (
              <tr key={item.year}>
                <td>
                  <strong>{formatYear(item.year)}</strong>
                  {item.revised && <span className="revised-tag">REVISED</span>}
                </td>

                {item.missing ? (
                  <td colSpan={5} className="missing-value">
                    No financial statements filed for this year
                  </td>
                ) : (
                  <>
                    <td>{formatCurrency(item.revenue)}</td>

                    <td
                      className={
                        item.yoyGrowth < 0
                          ? "negative-value"
                          : item.yoyGrowth > 0
                          ? "positive-value"
                          : ""
                      }
                    >
                      {formatPercent(item.yoyGrowth)}
                    </td>

                    <td
                      className={
                        item.profit < 0
                          ? "negative-value"
                          : "positive-value"
                      }
                    >
                      {formatCurrency(item.profit)}
                    </td>

                    <td>
                      {item.margin == null
                        ? "—"
                        : `${item.margin.toFixed(2)}%`}
                    </td>

                    <td>
                      <span className="filing-source">
                        {item.filingId || "—"}
                      </span>
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="table-footnote">
        All values are in ₹ lakh. Growth is not calculated across missing
        years or where a valid comparison is unavailable.
      </div>
    </section>
  );
}

// ======================================================
// 11. OVERVIEW PAGE
// ======================================================

function Overview({ data }) {
  const latest = data.latestFinancial;
  const growth = latest?.yoyGrowth;

  const revenueAnomaly = data.qualityIssues.find(
    (issue) => issue.type === "Suspicious revenue decline"
  );

  const latestIssues = data.qualityIssues.slice(0, 3);

  return (
    <div className="page-content">
      <div className="page-title-row">
        <div>
          <div className="page-eyebrow">DASHBOARD</div>
          <h1>Company overview</h1>
          <p className="page-description">
            A summary of everything on file for the company, with the latest
            reported financial position.
          </p>
        </div>
      </div>

      <CompanyBanner data={data} />

      <section className="stats-grid">
        <StatCard
          title="Latest revenue"
          value={formatCurrency(latest?.revenue)}
          subtitle={`${formatYear(latest?.year)} · Reported revenue`}
          icon={Wallet}
          tone="blue"
        />

        <StatCard
          title="Latest profit"
          value={formatCurrency(latest?.profit)}
          subtitle="Net profit after tax"
          icon={CircleDollarSign}
          tone="green"
        />

        <StatCard
          title="Profit margin"
          value={
            latest?.margin == null ? "—" : `${latest.margin.toFixed(2)}%`
          }
          subtitle="Latest reported financial year"
          icon={ChartNoAxesCombined}
          tone="purple"
        />

        <StatCard
          title="Total filings"
          value={data.totalFilings}
          subtitle={`${data.uniqueFilings} unique records`}
          icon={Files}
          tone="orange"
        />
      </section>

      <div className="overview-bottom-grid">
        <section className="panel business-summary">
          <div className="panel-heading">
            <div>
              <h2>Business at a glance</h2>
              <p>Latest available financial position</p>
            </div>
          </div>

          <p>
            {latest
              ? `${data.company} reported revenue of ${formatCurrency(
                  latest.revenue
                )} and net profit of ${formatCurrency(
                  latest.profit
                )} in ${formatYear(latest.year)}.`
              : "No valid financial statements are available."}
          </p>

          {revenueAnomaly && (
            <div className="summary-warning">
              <AlertTriangle size={18} />

              <div>
                <strong>Unusual revenue movement detected</strong>
                <p>
                  Revenue declined by 98.6% in FY2023–24 and then rebounded
                  sharply in FY2024–25. The latest growth percentage should
                  be interpreted in this context. Original reported figures
                  have been retained without automatic correction.
                </p>
              </div>
            </div>
          )}

          {!revenueAnomaly && growth != null && (
            <div className="summary-growth">
              {growth >= 0 ? (
                <TrendingUp size={17} />
              ) : (
                <TrendingDown size={17} />
              )}

              Revenue changed by {formatPercent(growth)} compared with the
              previous available financial year.
            </div>
          )}

          <div className="summary-footnote">
            Financial values are normalized to ₹ lakh. Missing figures are
            not estimated.
          </div>
        </section>

        <section className="panel overview-quality">
          <div className="panel-heading">
            <div>
              <h2>Important data alerts</h2>
              <p>Issues requiring attention</p>
            </div>

            <span className="quality-count">
              {data.qualityIssues.length} issues
            </span>
          </div>

          {latestIssues.length === 0 ? (
            <p>No data-quality issues detected.</p>
          ) : (
            latestIssues.map((issue, index) => (
              <div className="overview-alert" key={`${issue.type}-${index}`}>
                <AlertTriangle
                  size={16}
                  className={`issue-icon ${getSeverityClass(issue.severity)}`}
                />

                <div>
                  <strong>{issue.type}</strong>
                  <span>{issue.severity} priority</span>
                </div>
              </div>
            ))
          )}
        </section>
      </div>

      <footer className="dashboard-footer">
        <span>FileSure · Company Intelligence</span>
        <span>
          <CheckCircle2 size={14} />
          Original filings preserved
        </span>
      </footer>
    </div>
  );
}

// ======================================================
// 12. FINANCIAL ANALYSIS PAGE
// ======================================================

function FinancialAnalysis({ data }) {
  const missingYears = data.financialData.filter((item) => item.missing);

  const revenueAnomaly = data.qualityIssues.find(
    (issue) => issue.type === "Suspicious revenue decline"
  );

  return (
    <div className="page-content">
      <div className="page-title-row">
        <div>
          <div className="page-eyebrow">FINANCIAL ANALYSIS</div>
          <h1>Revenue and profit trends</h1>
          <p className="page-description">
            Financial performance based on reported annual statements.
            Duplicate filings are excluded and revised statements take
            precedence.
          </p>
        </div>
      </div>

      {missingYears.length > 0 && (
        <div className="financial-warning">
          <AlertTriangle size={18} />

          <div>
            <strong>Missing financial information</strong>
            <p>
              {missingYears.map((item) => formatYear(item.year)).join(", ")}
              {" "}has no financial statement. These years are shown as gaps
              rather than estimated values.
            </p>
          </div>
        </div>
      )}

      {revenueAnomaly && (
        <div className="financial-warning revenue-anomaly-warning">
          <AlertTriangle size={18} />

          <div>
            <strong>Unusual revenue movement detected</strong>
            <p>{revenueAnomaly.description} Original reported values are
              retained without automatic correction.</p>
          </div>
        </div>
      )}

      <div className="financial-charts-grid">
        <RevenueChart financialData={data.financialData} />
        <ProfitChart financialData={data.financialData} />
      </div>

      <FinancialSnapshot financialData={data.financialData} />

      <footer className="dashboard-footer">
        <span>FileSure · Financial Analysis</span>
        <span>
          <CheckCircle2 size={14} />
          Values normalized to ₹ lakh
        </span>
      </footer>
    </div>
  );
}

// ======================================================
// 13. TEMPORARY PAGES
// ======================================================



// ======================================================
// 13. COMPANY TIMELINE
// ======================================================

function getTimelineDescription(event) {
  switch (event.form) {
    case "Incorporation":
      return `The company was incorporated. ${
        event.directors?.length
          ? `Initial directors: ${event.directors.join(", ")}.`
          : ""
      }`;

    case "Accounts":
      return `Financial statements filed for ${formatYear(
        event.financial_year
      )}. Revenue: ${
        event.revenue != null
          ? `${Number(event.revenue).toLocaleString("en-IN")} ${event.unit || ""}`
          : "Not available"
      }. Net profit: ${
        event.profit != null
          ? `${Number(event.profit).toLocaleString("en-IN")} ${event.unit || ""}`
          : "Not available"
      }.`;

    case "Annual return":
      return `Annual return filed for ${formatYear(
        event.financial_year
      )}. Shareholders reported: ${event.shareholders ?? "Not specified"}.`;

    case "Share allotment":
      return `${event.shares ?? "An unspecified number of"} shares allotted. ${
        event.raised_inr != null
          ? `Reported amount raised: ₹${Number(event.raised_inr).toLocaleString("en-IN")}.`
          : ""
      }`;

    case "Loan registered":
      return `A loan was registered with ${
        event.lender || "an unspecified lender"
      }. ${
        event.amount_inr != null
          ? `Recorded amount: ₹${Number(event.amount_inr).toLocaleString("en-IN")}.`
          : ""
      }`;

    case "Loan repaid":
      return `A loan repayment was recorded for ${
        event.lender || "the recorded lender"
      }. ${
        event.amount_inr != null
          ? `Recorded amount: ₹${Number(event.amount_inr).toLocaleString("en-IN")}.`
          : ""
      }`;

    case "Director joined":
      return `${event.name || "A director"} was recorded as joining the company.`;

    case "Director left":
      return `${event.name || "A director"} was recorded as leaving the company.`;

    default:
      return "A company filing was recorded. Refer to the original filing for details.";
  }
}

function TimelineEventCard({ event }) {
  const isAccounts = event.form === "Accounts";

  return (
    <article className="timeline-event-card">
      <div className="timeline-event-top">
        <div className="timeline-event-heading">
          <span className="timeline-event-dot" />
          <div>
            <h3>{event.form || "Company filing"}</h3>
            <span className="timeline-filing-id">
              Filing ID: {event.id || "Unavailable"}
            </span>
          </div>
        </div>

        <span className="timeline-event-date">
          {formatDate(event.eventDate)}
        </span>
      </div>

      <p className="timeline-event-description">
        {getTimelineDescription(event)}
      </p>

      <div className="timeline-event-tags">
        {event.financial_year && (
          <span className="timeline-tag">
            {formatYear(event.financial_year)}
          </span>
        )}

        {event.note === "Revised" && (
          <span className="timeline-tag revised-tag">
            Revised statement
          </span>
        )}

        {event.hasConflict && (
          <span className="timeline-tag conflict-tag">
            ID conflict
          </span>
        )}

        {isAccounts && (
          <span className="timeline-tag">Financial filing</span>
        )}
      </div>
    </article>
  );
}

function CompanyTimeline({ data }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState("All");

  const events = data.timelineEvents || [];

  const eventTypes = [
    "All",
    ...new Set(events.map((event) => event.form).filter(Boolean)),
  ];

  const filteredEvents = events.filter((event) => {
    const matchesType =
      selectedType === "All" || event.form === selectedType;

    const searchableText = [
      event.id,
      event.form,
      event.name,
      event.lender,
      event.financial_year,
      event.filed,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return (
      matchesType &&
      searchableText.includes(searchTerm.toLowerCase())
    );
  });

  const datedEvents = filteredEvents.filter((event) => event.eventDate);
  const undatedEvents = filteredEvents.filter((event) => !event.eventDate);

  const groupedEvents = datedEvents.reduce((groups, event) => {
    const year = event.eventDate.slice(0, 4);
    if (!groups[year]) groups[year] = [];
    groups[year].push(event);
    return groups;
  }, {});

  const timelineYears = Object.keys(groupedEvents).sort(
    (a, b) => Number(b) - Number(a)
  );

  const revisedCount = events.filter(
    (event) => event.note === "Revised"
  ).length;

  const conflictCount = events.filter(
    (event) => event.hasConflict
  ).length;

  return (
    <div className="page-content">
      <div className="page-title-row">
        <div>
          <div className="page-eyebrow">COMPANY HISTORY</div>
          <h1>Company timeline</h1>
          <p className="page-description">
            A chronological view of the company's incorporation,
            corporate filings and important recorded events.
          </p>
        </div>
      </div>

      <section className="timeline-summary-grid">
        <div className="timeline-summary-card">
          <span>Total unique events</span>
          <strong>{events.length}</strong>
          <small>Records after exact duplicate removal</small>
        </div>

        <div className="timeline-summary-card">
          <span>Revised filings</span>
          <strong>{revisedCount}</strong>
          <small>Updated financial statements</small>
        </div>

        <div className="timeline-summary-card">
          <span>Conflicting IDs</span>
          <strong>{conflictCount}</strong>
          <small>Records requiring review</small>
        </div>
      </section>

      <section className="panel timeline-controls">
        <div className="timeline-controls-heading">
          <div>
            <h2>Filing history</h2>
            <p>Explore the events recorded in the original company data.</p>
          </div>
          <span className="timeline-result-count">
            {filteredEvents.length} of {events.length} records
          </span>
        </div>

        <input
          className="timeline-search"
          type="search"
          placeholder="Search filing ID, event, director or lender..."
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />

        <div className="timeline-filter-list">
          {eventTypes.map((type) => (
            <button
              key={type}
              className={`timeline-filter ${
                selectedType === type ? "timeline-filter-active" : ""
              }`}
              onClick={() => setSelectedType(type)}
            >
              {type}
            </button>
          ))}
        </div>
      </section>

      <section className="panel timeline-main-panel">
        {filteredEvents.length === 0 ? (
          <div className="timeline-empty">
            <History size={30} />
            <h3>No matching filings</h3>
            <p>Try another search term or select a different filter.</p>
          </div>
        ) : (
          <div className="timeline-list">
            {timelineYears.map((year) => (
              <section className="timeline-year-group" key={year}>
                <div className="timeline-year-heading">
                  <span>{year}</span>
                  <small>{groupedEvents[year].length} events</small>
                </div>

                <div className="timeline-year-events">
                  {groupedEvents[year].map((event) => (
                    <TimelineEventCard
                      key={`${event.id}-${event.originalIndex}`}
                      event={event}
                    />
                  ))}
                </div>
              </section>
            ))}

            {undatedEvents.length > 0 && (
              <section className="timeline-year-group">
                <div className="timeline-year-heading">
                  <span>Date unavailable</span>
                  <small>{undatedEvents.length} events</small>
                </div>
                <div className="timeline-year-events">
                  {undatedEvents.map((event) => (
                    <TimelineEventCard
                      key={`${event.id}-${event.originalIndex}`}
                      event={event}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </section>

      <footer className="dashboard-footer">
        <span>FileSure · Company Timeline</span>
        <span>
          <CheckCircle2 size={14} />
          Original filing dates retained
        </span>
      </footer>
    </div>
  );
}


function DataQuality({ data }) {
  const [selectedSeverity, setSelectedSeverity] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");

  const issues = data.qualityIssues || [];

  const highCount = issues.filter(
    (issue) => issue.severity === "High"
  ).length;

  const mediumCount = issues.filter(
    (issue) => issue.severity === "Medium"
  ).length;

  const lowCount = issues.filter(
    (issue) => issue.severity === "Low"
  ).length;

  const filteredIssues = issues.filter((issue) => {
    const matchesSeverity =
      selectedSeverity === "All" ||
      issue.severity === selectedSeverity;

    const searchableText = [
      issue.type,
      issue.year,
      issue.filingId,
      issue.description,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const matchesSearch = searchableText.includes(
      searchTerm.toLowerCase()
    );

    return matchesSeverity && matchesSearch;
  });

  function getHandling(type) {
    if (type === "Duplicate filings") {
      return {
        status: "Excluded from analytics",
        explanation:
          "The repeated record is excluded from calculations. The original JSON remains unchanged.",
      };
    }

    if (type === "Missing financial year") {
      return {
        status: "Displayed as missing",
        explanation:
          "No revenue or profit is estimated. Growth calculations do not bridge the missing year.",
      };
    }

    if (type === "Revised financial statement") {
      return {
        status: "Revised statement selected",
        explanation:
          "The revised filing takes precedence over the earlier statement for that financial year.",
      };
    }

    if (type === "Suspicious revenue decline") {
      return {
        status: "Original value retained",
        explanation:
          "The unusual reported figure is flagged for review, not automatically corrected.",
      };
    }

    if (type === "Loan chronology inconsistency") {
      return {
        status: "Flagged for review",
        explanation:
          "Both loan records are retained. The recorded dates are not silently changed.",
      };
    }

    if (type === "Conflicting filing ID") {
      return {
        status: "Excluded from financial calculations",
        explanation:
          "Different records share the same filing ID. All source versions are retained for review.",
      };
    }

    if (type === "Invalid filing date") {
      return {
        status: "Date flagged",
        explanation:
          "The original date is retained, but it is not used for chronological ordering.",
      };
    }

    if (type === "Invalid financial data") {
      return {
        status: "Excluded from reliable calculations",
        explanation:
          "Missing or invalid financial values are not treated as valid financial figures.",
      };
    }

    if (type === "Multiple financial statements") {
      return {
        status: "Latest statement selected",
        explanation:
          "The latest dated statement is used, while the multiple filings remain available for review.",
      };
    }

    return {
      status: "Flagged for review",
      explanation:
        "The original filing is retained and the issue is surfaced for further review.",
    };
  }

  return (
    <div className="page-content">
      <div className="page-title-row">
        <div>
          <div className="page-eyebrow">DATA VALIDATION</div>
          <h1>Data quality</h1>
          <p className="page-description">
            Identify inconsistencies, missing information and unusual
            financial movements in the company's filings.
          </p>
        </div>
      </div>

      <section className="quality-summary-grid">
        <div className="quality-summary-card">
          <span className="quality-summary-label">Total issues detected</span>
          <strong>{issues.length}</strong>
          <small>Across the available filing records</small>
        </div>

        <div className="quality-summary-card quality-high">
          <span className="quality-summary-label">High severity</span>
          <strong>{highCount}</strong>
          <small>Requires attention</small>
        </div>

        <div className="quality-summary-card quality-medium">
          <span className="quality-summary-label">Medium severity</span>
          <strong>{mediumCount}</strong>
          <small>Requires review</small>
        </div>

        <div className="quality-summary-card quality-low">
          <span className="quality-summary-label">Low severity</span>
          <strong>{lowCount}</strong>
          <small>Informational findings</small>
        </div>
      </section>

      <section className="quality-integrity-banner">
        <div className="quality-integrity-icon">✓</div>
        <div>
          <h3>Original filing data is preserved</h3>
          <p>
            FileSure flags data quality problems without silently changing
            the source records. Adjustments used for analytics are
            documented and explained.
          </p>
        </div>
      </section>

      <section className="panel quality-list-panel">
        <div className="quality-list-heading">
          <div>
            <h2>Detected issues</h2>
            <p>
              Review each finding and understand how it is handled.
            </p>
          </div>

          <span className="quality-result-count">
            {filteredIssues.length} of {issues.length} issues
          </span>
        </div>

        <input
          className="quality-search"
          type="search"
          placeholder="Search issue, financial year or filing ID..."
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />

        <div className="quality-filter-list">
          {["All", "High", "Medium", "Low"].map((severity) => (
            <button
              key={severity}
              className={`quality-filter ${
                selectedSeverity === severity
                  ? "quality-filter-active"
                  : ""
              }`}
              onClick={() => setSelectedSeverity(severity)}
            >
              {severity}
            </button>
          ))}
        </div>

        <div className="quality-issues-list">
          {filteredIssues.length === 0 ? (
            <div className="quality-empty">
              <h3>No matching issues</h3>
              <p>Try a different search or severity filter.</p>
            </div>
          ) : (
            filteredIssues.map((issue, index) => {
              const handling = getHandling(issue.type);

              return (
                <article
                  className="quality-issue-card"
                  key={`${issue.type}-${issue.filingId || issue.year || index}`}
                >
                  <div className="quality-issue-top">
                    <div className="quality-issue-title">
                      <h3>{issue.type}</h3>
                      <span
                        className={`quality-severity severity-${(
                          issue.severity || "low"
                        ).toLowerCase()}`}
                      >
                        {issue.severity || "Low"} severity
                      </span>
                    </div>
                  </div>

                  <div className="quality-metadata">
                    {issue.year && (
                      <span>Financial year: {formatYear(issue.year)}</span>
                    )}

                    {issue.filingId && (
                      <span>Filing ID: {issue.filingId}</span>
                    )}
                  </div>

                  <p className="quality-issue-description">
                    {issue.description}
                  </p>

                  <div className="quality-handling">
                    <div className="quality-handling-label">
                      FileSure handling
                    </div>

                    <strong>{handling.status}</strong>

                    <p>{handling.explanation}</p>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>

      <section className="quality-method-panel">
        <h2>How FileSure validates filings</h2>

        <div className="quality-method-grid">
          <div>
            <span>01</span>
            <h3>Normalize</h3>
            <p>
              Convert different date formats and financial units into
              consistent formats.
            </p>
          </div>

          <div>
            <span>02</span>
            <h3>Detect</h3>
            <p>
              Identify duplicates, missing years, conflicting IDs and
              unusual financial movements.
            </p>
          </div>

          <div>
            <span>03</span>
            <h3>Validate</h3>
            <p>
              Apply documented selection rules, such as prioritizing
              revised financial statements.
            </p>
          </div>

          <div>
            <span>04</span>
            <h3>Explain</h3>
            <p>
              Show the detected issue, its severity and the treatment
              applied to the analytics.
            </p>
          </div>
        </div>
      </section>

      <footer className="dashboard-footer">
        <span>FileSure · Data Quality</span>
        <span>Source records preserved</span>
      </footer>
    </div>
  );
}


// ======================================================
// 14. TEMPORARY PAGES
// ======================================================

function FilingsPage({ data }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState("All");
  const [selectedFiling, setSelectedFiling] = useState(null);

  // Use the unchanged original records, including duplicates.
  const originalFilings = data.originalData?.filings || [];

  const filingTypes = [
    "All",
    ...new Set(originalFilings.map((filing) => filing.form).filter(Boolean)),
  ];

  function normalizeFilingDate(value) {
    if (!value) return null;

    const text = String(value).trim();

    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
      return text;
    }

    const match = text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

    if (match) {
      return `${match[3]}-${match[2]}-${match[1]}`;
    }

    return null;
  }

  function displayFilingDate(value) {
    const normalized = normalizeFilingDate(value);

    if (!normalized) return value || "Date unavailable";

    return new Date(`${normalized}T00:00:00`).toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  }

  function getFilingSummary(filing) {
    switch (filing.form) {
      case "Incorporation":
        return "Company incorporation and initial director details.";

      case "Accounts":
        return `Annual financial statements for ${formatYear(
          filing.financial_year
        )}.`;

      case "Annual return":
        return `Annual return for ${formatYear(
          filing.financial_year
        )}.`;

      case "Share allotment":
        return `${Number(filing.shares || 0).toLocaleString("en-IN")} shares allotted.`;

      case "Loan registered":
        return `Loan registered with ${filing.lender || "an unspecified lender"}.`;

      case "Loan repaid":
        return `Loan repayment recorded for ${filing.lender || "an unspecified lender"}.`;

      case "Director joined":
        return `${filing.name || "A director"} joined the company.`;

      case "Director left":
        return `${filing.name || "A director"} left the company.`;

      default:
        return "Original company filing record.";
    }
  }

  function getFilingDetails(filing) {
    const excluded = ["id", "form", "filed"];

    return Object.entries(filing).filter(
      ([key]) => !excluded.includes(key)
    );
  }

  // Identify repeated records without removing them.
  const seenRecords = new Set();

  const filingsWithStatus = originalFilings.map((filing, index) => {
    const normalizedDate = normalizeFilingDate(filing.filed);

    const signature = JSON.stringify({
      ...filing,
      filed: normalizedDate || filing.filed,
    });

    const isDuplicate = seenRecords.has(signature);

    seenRecords.add(signature);

    return {
      ...filing,
      originalIndex: index,
      isDuplicate,
    };
  });

  const filteredFilings = filingsWithStatus
    .filter((filing) => {
      const matchesType =
        selectedType === "All" || filing.form === selectedType;

      const searchableText = [
        filing.id,
        filing.form,
        filing.financial_year,
        filing.filed,
        filing.lender,
        filing.name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        matchesType &&
        searchableText.includes(searchTerm.toLowerCase())
      );
    })
    .sort((a, b) => {
      const dateA = normalizeFilingDate(a.filed) || "";
      const dateB = normalizeFilingDate(b.filed) || "";

      return dateB.localeCompare(dateA) ||
        b.originalIndex - a.originalIndex;
    });

  const duplicateCount = filingsWithStatus.filter(
    (filing) => filing.isDuplicate
  ).length;

  const accountsCount = originalFilings.filter(
    (filing) => filing.form === "Accounts"
  ).length;

  const uniqueTypeCount = filingTypes.length - 1;

  return (
    <div className="page-content">
      <div className="page-title-row">
        <div>
          <div className="page-eyebrow">SOURCE RECORDS</div>
          <h1>Company filings</h1>
          <p className="page-description">
            Explore the original filings submitted for this company.
            Search, filter and inspect individual source records.
          </p>
        </div>
      </div>

      <section className="filings-summary-grid">
        <div className="filings-summary-card">
          <span>Total original filings</span>
          <strong>{originalFilings.length}</strong>
          <small>Records in source JSON</small>
        </div>

        <div className="filings-summary-card">
          <span>Financial statements</span>
          <strong>{accountsCount}</strong>
          <small>Accounts filings, including revisions</small>
        </div>

        <div className="filings-summary-card">
          <span>Filing categories</span>
          <strong>{uniqueTypeCount}</strong>
          <small>Different types of company records</small>
        </div>

        <div className="filings-summary-card">
          <span>Exact duplicates</span>
          <strong>{duplicateCount}</strong>
          <small>Retained in original source</small>
        </div>
      </section>

      <section className="filings-preservation-banner">
        <CheckCircle2 size={19} />
        <div>
          <strong>Original records preserved</strong>
          <p>
            This page displays the original source records, including
            duplicate entries. No filing has been deleted or rewritten.
          </p>
        </div>
      </section>

      <section className="panel filings-list-panel">
        <div className="filings-list-heading">
          <div>
            <h2>Filing register</h2>
            <p>Browse the company's complete filing history.</p>
          </div>

          <span className="filings-result-count">
            {filteredFilings.length} of {originalFilings.length} records
          </span>
        </div>

        <input
          className="filings-search"
          type="search"
          placeholder="Search filing ID, type, financial year or name..."
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />

        <div className="filings-filter-list">
          {filingTypes.map((type) => (
            <button
              key={type}
              className={`filings-filter ${
                selectedType === type ? "filings-filter-active" : ""
              }`}
              onClick={() => setSelectedType(type)}
            >
              {type}
            </button>
          ))}
        </div>

        <div className="filings-record-list">
          {filteredFilings.length === 0 ? (
            <div className="filings-empty">
              <Files size={30} />
              <h3>No matching filings</h3>
              <p>Try another search or filing category.</p>
            </div>
          ) : (
            filteredFilings.map((filing) => {
              const isSelected =
                selectedFiling === filing.originalIndex;

              return (
                <article
                  className={`filing-record-card ${
                    isSelected ? "filing-record-selected" : ""
                  }`}
                  key={filing.originalIndex}
                >
                  <div className="filing-record-main">
                    <div className="filing-record-icon">
                      <FileText size={20} />
                    </div>

                    <div className="filing-record-info">
                      <div className="filing-record-title">
                        <h3>{filing.form}</h3>

                        {filing.note === "Revised" && (
                          <span className="filing-badge filing-revised">
                            Revised
                          </span>
                        )}

                        {filing.isDuplicate && (
                          <span className="filing-badge filing-duplicate">
                            Duplicate
                          </span>
                        )}
                      </div>

                      <div className="filing-record-meta">
                        <span>ID: {filing.id || "Unavailable"}</span>

                        <span>
                          {displayFilingDate(filing.filed)}
                        </span>

                        {filing.financial_year && (
                          <span>{formatYear(filing.financial_year)}</span>
                        )}
                      </div>

                      <p className="filing-record-summary">
                        {getFilingSummary(filing)}
                      </p>
                    </div>

                    <button
                      className="filing-details-button"
                      onClick={() =>
                        setSelectedFiling(
                          isSelected ? null : filing.originalIndex
                        )
                      }
                    >
                      {isSelected ? "Hide details" : "View details"}
                    </button>
                  </div>

                  {isSelected && (
                    <div className="filing-detail-panel">
                      <div className="filing-detail-heading">
                        <strong>Original filing details</strong>
                        <span>Source record #{filing.originalIndex + 1}</span>
                      </div>

                      <div className="filing-detail-grid">
                        {getFilingDetails(filing).map(([key, value]) => (
                          <div
                            className="filing-detail-item"
                            key={key}
                          >
                            <span>
                              {key.replaceAll("_", " ")}
                            </span>

                            <strong>
                              {Array.isArray(value)
                                ? value.join(", ")
                                : typeof value === "object" && value !== null
                                ? JSON.stringify(value)
                                : String(value)}
                            </strong>
                          </div>
                        ))}
                      </div>

                      {filing.isDuplicate && (
                        <div className="filing-duplicate-note">
                          This record is an exact duplicate after date
                          normalization. It is retained here but excluded
                          from analytics.
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </section>

      <footer className="dashboard-footer">
        <span>FileSure · Original Filing Register</span>
        <span>
          <CheckCircle2 size={14} />
          Source data preserved
        </span>
      </footer>
    </div>
  );
}

function ComingSoon({ page }) {
  const selected = navigation.find((item) => item.id === page);
  const Icon = selected?.icon || Files;

  return (
    <div className="page-content">
      <div className="page-title-row">
        <div>
          <div className="page-eyebrow">COMPANY INTELLIGENCE</div>
          <h1>{selected?.label}</h1>
          <p className="page-description">
            Explore the company's records and corporate history.
          </p>
        </div>
      </div>

      <div className="coming-soon-panel">
        <div className="coming-soon-icon">
          <Icon size={32} />
        </div>

        <h2>{selected?.label}</h2>

        <p>
          This section is being developed and will be connected to the
          processed company filings.
        </p>

        <span>Under development</span>
      </div>
    </div>
  );
}

// ======================================================
// 14. MAIN APPLICATION
// ======================================================

function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activePage, setActivePage] = useState("overview");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        setLoading(true);

        const result = await getProcessedData();

        if (!cancelled) {
          setData(result);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load company data.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, []);

  // Download the unchanged original filings.
  const downloadOriginalJSON = () => {
    if (!data?.originalData) return;

    const blob = new Blob(
      [JSON.stringify(data.originalData, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "filesure-original-filings.json";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-logo">
          <Files size={28} />
        </div>

        <h2>FileSure</h2>
        <p>Preparing company intelligence...</p>

        <div className="loading-bar">
          <span />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-screen">
        <AlertTriangle size={36} />
        <h2>Unable to load company data</h2>
        <p>{error}</p>

        <button onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />

      <main className="main-area">
        <Header
          company={data.company}
          onDownload={downloadOriginalJSON}
          onMenu={() => setMobileOpen(true)}
        />

        {activePage === "overview" && <Overview data={data} />}

{activePage === "financials" && <FinancialAnalysis data={data} />}

{activePage === "timeline" && <CompanyTimeline data={data} />}

{activePage === "quality" && <DataQuality data={data} />}

{activePage === "filings" && <FilingsPage data={data} />}
      </main>
    </div>
  );
}

export default App;
