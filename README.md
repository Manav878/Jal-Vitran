# 💧 Jal Vitran

Smart water supply operations and citizen portal for **Butibori Nagar Parishad** (Mohgaon–Butibori–MIDC, Nagpur).

Built with a clean light theme, a **Simple vs. Engineer** view toggle, 14 interactive graphs and diagrams, zero paid API keys, and persistent **MongoDB Atlas** storage with an automatic **SQLite** fallback.

---

## ✨ Highlights

- **🏘️ Two-Way Citizen ↔ Officer Loop**  
  Residents check ward supply windows, report leaks, and book tankers on `/citizen`. Municipal officers review, dispatch, and resolve those tickets live on `/operations`.

- **🌗 Simple & Engineer Modes**  
  Plain-English UI by default for residents and judges, with an instant toggle to reveal hydraulic formulas, ILI/UARL metrics, and ISA-18.2 tags.

- **🗺️ Keyless Mohgaon–Butibori GIS**  
  Centered on Mohgaon (`20.9596° N, 79.0173° E`) along NH-44 down to Butibori, MIDC, and the Vena River, with an offline SVG schematic fallback.

- **📊 14 Engineering Visuals**  
  Interactive Chart.js graphs and responsive SVG diagrams covering the IWA Sankey balance, ESR life/fill, 2021–2053 demand vs. storage cliff, MNF, FAVAD, HGL profile, equity UC, and valve Gantt.

- **🗄️ Dual-Backend Persistence**  
  Uses MongoDB Atlas as the primary database and automatically falls back to SQLite (`butibori_water.db`) so tickets, audit logs, counters, and settings persist across restarts.

- **🔒 Zero Paid APIs**  
  No Google Maps, Mapbox, or weather API keys required.

---

## 🧭 Multi-Page Architecture

| Route | Page | What It Includes |
| :--- | :--- | :--- |
| `/` | **City Overview** | Mohgaon–Butibori GIS map, ESR storage & design-life bars, MoHUA SLB scorecard |
| `/citizen` | **Citizen Portal** | Ward supply checker, leak/outage reporting, emergency tanker booking, live ticket tracker |
| `/audit` | **Water Loss & Savings** | Interactive audit sliders, IWA Sankey water balance, ILI & ₹11/kL NRW recovery |
| `/forecast` | **Future Demand** | 24h diurnal curve, 2021–2053 demand vs. WTP/ESR cliff, 2038 augmentation bridge |
| `/hydraulics` | **Pipe Pressure & Quality** | MNF decomposition, FAVAD curves, Hazen-Williams HGL profile, burst simulator, IS 10500 strip |
| `/operations` | **Officer Dispatch** | Live citizen inbox, tanker/crew dispatch, staggered valve equity, CSV shift export |

---

## 🚀 How to Run

### 1. Clone & enter the project
```bash
git clone [https://github.com/YOUR_USERNAME/Jal-Vitran.git](https://github.com/YOUR_USERNAME/Jal-Vitran.git)
cd Jal-Vitran
