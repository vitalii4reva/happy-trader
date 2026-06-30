import { Chart, ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from 'chart.js';

// Chart.js v4 is tree-shaken — register only the pieces bar/pie widgets use.
// Idempotent: safe to import as a side-effect from multiple widgets.
Chart.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);
