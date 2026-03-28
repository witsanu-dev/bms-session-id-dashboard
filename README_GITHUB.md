# 🌐 BMS Session ID Analytics Dashboard

A modern, high-performance command center for hospital data visualization. This dashboard connects to BMS/HOSxP systems using the BMS Session ID protocol, featuring automatic database detection (MySQL/PostgreSQL) and a rich analytical user interface.

## 🚀 Key Highlights

*   **⚡ Native BMS Integration**: Seamlessly connects via BMS Session API with no extra backend required.
*   **🧠 Intelligent Query Engine**: Automatically detects database engines and transforms SQL syntax for cross-platform compatibility.
*   **🛠️ Robust Tech Stack**: Built with **React 19**, **Vite 6**, **Tailwind CSS v4**, and **Recharts**.
*   **🤖 Silent Auto-Reconnect**: Intelligent middleware that handles session expiries automatically in the background.

## 📊 Modules

| View | Description |
|------|-----------|
| **Overview** | Real-time KPI cards for OPD/IPD/ER and top-performing medical staff. |
| **Trends** | Deep-dive visit patterns using Radar, Area, and Line charts. |
| **Departments** | Analytical breakdown of department workloads and physician performance. |
| **Demographics** | Advanced patient distribution metrics (Gender, Age, Insurance). |

## 🏗️ Technical Architecture

```text
[BMS Session] -> [BMS API Proxy] -> [React 19 Dashboard]
      |                 |                    |
   Auth ID         SQL Execution        Visualization
```

## 🛠️ Performance & Spacing

*   **Standard Spacing**: Implemented 1.5rem (24px) structural spacing for optimal readability.
*   **Premium Design**: Features a Squircle-based user profile with a modern **Teal Gradient**.
*   **Responsive**: Full support for Desktop and Tablet viewports.

---

### 📥 Getting Started

1.  **Clone the Repo**: `git clone ...`
2.  **Install Dependencies**: `npm install`
3.  **Run Dev Mode**: `npm run dev`
4.  **Connect**: Visit `http://localhost:5173/?bms-session-id=YOUR_ID`

---
*Built for the future of healthcare data analytics.*
