import React, { useEffect, useState, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './BalanceChart.css';

const niceNumber = (value, round) => {
  if (value === 0) return 0;
  const exponent = Math.floor(Math.log10(Math.abs(value)));
  const fraction = Math.abs(value) / Math.pow(10, exponent);
  let niceFraction;

  if (round) {
    if (fraction < 1.5) niceFraction = 1;
    else if (fraction < 3) niceFraction = 2;
    else if (fraction < 7) niceFraction = 5;
    else niceFraction = 10;
  } else {
    if (fraction <= 1) niceFraction = 1;
    else if (fraction <= 2) niceFraction = 2;
    else if (fraction <= 5) niceFraction = 5;
    else niceFraction = 10;
  }

  return Math.sign(value) * niceFraction * Math.pow(10, exponent);
};

const calculateNiceTicks = (min, max, tickCount = 5) => {
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    return { ticks: [0], adjustedMin: 0, adjustedMax: 0 };
  }

  let adjustedMin = min;
  let adjustedMax = max;

  // When min equals max (flat line), create a symmetric range around the value
  if (min === max) {
    const value = min;
    // Create a range that's at least $200 on each side, or 30% of value
    const offset = Math.max(200, Math.abs(value) * 0.3);
    adjustedMin = value - offset;
    adjustedMax = value + offset;
  } else {
    // Ensure minimum visual range to prevent overlapping labels
    const minRange = Math.max(Math.abs(max) * 0.4, 400);
    if (max - min < minRange) {
      const center = (max + min) / 2;
      adjustedMin = center - minRange / 2;
      adjustedMax = center + minRange / 2;
    }
  }

  const range = niceNumber(adjustedMax - adjustedMin, false);
  const interval = niceNumber(range / (tickCount - 1), true);
  
  // Ensure interval is at least $100 to prevent too many ticks
  const minInterval = 100;
  const adjustedInterval = Math.max(interval, minInterval);
  
  const lower = Math.floor(adjustedMin / adjustedInterval) * adjustedInterval;
  const upper = Math.ceil(adjustedMax / adjustedInterval) * adjustedInterval;

  const ticks = [];
  for (let v = lower; v <= upper + adjustedInterval / 2; v += adjustedInterval) {
    ticks.push(parseFloat(v.toFixed(2)));
  }

  // Strictly limit to tickCount ticks with even spacing
  let finalTicks = ticks;
  if (ticks.length > tickCount) {
    const result = [];
    const step = (ticks.length - 1) / (tickCount - 1);
    for (let i = 0; i < tickCount; i++) {
      result.push(ticks[Math.round(i * step)]);
    }
    finalTicks = result;
  }
  
  // Return ticks along with the adjusted range for proper positioning
  return {
    ticks: finalTicks,
    adjustedMin: finalTicks[0],
    adjustedMax: finalTicks[finalTicks.length - 1]
  };
};

const BalanceChart = ({ token }) => {
  const [data, setData] = useState([]);
  const [period, setPeriod] = useState('7d');
  const [loading, setLoading] = useState(true);
  const [hoveredPoint, setHoveredPoint] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, top: 0, offset: 32 });
  const chartRef = useRef(null);
  const svgRef = useRef(null);
  const initialRenderRef = useRef(true);

  useEffect(() => {
    const skipInitialDevRun = initialRenderRef.current && process.env.NODE_ENV !== 'production';
    if (initialRenderRef.current) {
      initialRenderRef.current = false;
      if (skipInitialDevRun) {
        return;
      }
    }

    let isCancelled = false;

    const fetchBalanceHistory = async () => {
      try {
        setLoading(true);
        const cacheBuster = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const response = await fetch(`/api/dashboard/balance-history?period=${period}&_=${cacheBuster}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          cache: 'no-store'
        });

        if (!response.ok || isCancelled) {
          return;
        }

        const result = await response.json();
        if (isCancelled) return;

        setData((result.history || []).map(item => ({
          ...item,
          balance: typeof item.balance === 'number' ? item.balance : Number(item.balance || 0)
        })));
      } catch (error) {
        if (isCancelled) return;
        console.error('Error fetching balance history:', error);
      } finally {
        if (isCancelled) return;
        setLoading(false);
      }
    };

    fetchBalanceHistory();

    return () => {
      isCancelled = true;
    };
  }, [period, token]);

  const handleMouseMove = (e) => {
    if (!svgRef.current || points.length === 0) return;

    const rect = svgRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Translate mouse position to SVG coordinate space
    const svgX = (x / rect.width) * chartWidth;
    const svgY = (y / rect.height) * chartHeight;

    // Find nearest point based on x distance (and small y adjustment)
    let closestIndex = 0;
    let smallestDistance = Infinity;

    points.forEach((point, index) => {
      const distance = Math.abs(point.x - svgX) + Math.abs(point.y - svgY) * 0.1;
      if (distance < smallestDistance) {
        closestIndex = index;
        smallestDistance = distance;
      }
    });

    const closestPoint = points[closestIndex];
    const tooltipX = (closestPoint.x / chartWidth) * rect.width;
    const tooltipY = (closestPoint.y / chartHeight) * rect.height;

    const tooltipHorizontalPadding = 16;
    const isLowPoint = tooltipY > rect.height * 0.7;
    const tooltipVerticalOffset = isLowPoint ? 88 : 32;
    const clampedX = Math.max(tooltipHorizontalPadding, Math.min(rect.width - tooltipHorizontalPadding, tooltipX));
    const minTop = 12;
    const maxTop = rect.height - tooltipVerticalOffset - 12;
    const calculatedTop = tooltipY - tooltipVerticalOffset;
    const clampedTop = Math.max(minTop, Math.min(maxTop, calculatedTop));

    setHoveredPoint(closestIndex);
    setTooltipPos({
      x: clampedX,
      top: clampedTop,
      offset: tooltipVerticalOffset
    });
  };

  const handleMouseLeave = () => {
    setHoveredPoint(null);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const sortedData = useMemo(() => {
    if (!Array.isArray(data)) return [];
    return [...data].sort((a, b) => new Date(a.date) - new Date(b.date));
  }, [data]);

  const compressedData = useMemo(() => {
    if (sortedData.length <= 2) return sortedData;

    const result = [];
    let i = 0;

    while (i < sortedData.length) {
      const runStart = sortedData[i];
      let runEnd = runStart;
      let j = i + 1;

      while (j < sortedData.length && sortedData[j].balance === runStart.balance) {
        runEnd = sortedData[j];
        j += 1;
      }

      result.push(runStart);
      if (runEnd !== runStart) {
        result.push(runEnd);
      }

      i = j;
    }

    // Ensure the very last data point is included exactly once
    const lastOriginal = sortedData[sortedData.length - 1];
    const lastCompressed = result[result.length - 1];
    if (lastCompressed?.date !== lastOriginal.date) {
      result.push(lastOriginal);
    }

    return result;
  }, [sortedData]);

  const xTickInterval = period === '7d' ? 1 : period === '30d' ? 5 : 15;

  const tickEntries = useMemo(() => {
    if (sortedData.length === 0) return [];

    const selected = [];
    for (let i = 0; i < sortedData.length; i += 1) {
      if (i === 0 || i === sortedData.length - 1 || i % xTickInterval === 0) {
        selected.push(sortedData[i]);
      }
    }

    const uniqueByDate = [];
    const seen = new Set();
    selected.forEach((entry) => {
      if (!seen.has(entry.date)) {
        uniqueByDate.push(entry);
        seen.add(entry.date);
      }
    });

    return uniqueByDate;
  }, [sortedData, xTickInterval]);

  if (loading || sortedData.length === 0) {
    return null;
  }

  // Fixed dimensions for the chart - wider aspect ratio for better fit
  const chartWidth = 1000; // Wider for better horizontal fit
  const chartHeight = 280; // Reduced height
  const padding = { top: 25, right: 70, bottom: 50, left: 70 };
  const innerWidth = chartWidth - padding.left - padding.right;
  const innerHeight = chartHeight - padding.top - padding.bottom;

  // Calculate data range
  const balances = sortedData.map(d => d.balance);
  const dataMaxBalance = Math.max(...balances);
  const dataMinBalance = Math.min(...balances);
  
  // Calculate nice ticks and get the adjusted range for proper positioning
  const tickResult = calculateNiceTicks(dataMinBalance, dataMaxBalance, 5);
  const yTickValues = tickResult.ticks;
  
  // Use the tick range for positioning to ensure labels align with grid
  const minBalance = tickResult.adjustedMin;
  const maxBalance = tickResult.adjustedMax;
  const balanceRange = maxBalance - minBalance;

  const startDate = new Date(sortedData[0].date);
  const endDate = new Date(sortedData[sortedData.length - 1].date);
  const totalDuration = Math.max(1, endDate.getTime() - startDate.getTime());

  const getXPosition = (dateString) => {
    const currentDate = new Date(dateString);
    const ratio = totalDuration === 0 ? 0 : (currentDate.getTime() - startDate.getTime()) / totalDuration;
    return padding.left + ratio * innerWidth;
  };

  const getYPosition = (balance) => {
    // balanceRange is always > 0 now due to the range adjustment above
    const normalized = (balance - minBalance) / balanceRange;
    // Clamp to prevent drawing outside chart area
    const clampedNormalized = Math.max(0, Math.min(1, normalized));
    return padding.top + (1 - clampedNormalized) * innerHeight;
  };

  // Create points for the chart with proper spacing
  const points = [...compressedData]
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .map((item) => {
      const x = getXPosition(item.date);
      const y = getYPosition(item.balance);
      return { x, y, ...item };
    });

  // Create SVG path with smooth curves
  const pathD = points.length > 1 ? 
    points.reduce((acc, point, i, arr) => {
      if (i === 0) return `M ${point.x},${point.y}`;
      
      const prev = arr[i - 1];
      const cp1x = prev.x + (point.x - prev.x) / 2;
      const cp2x = cp1x;
      
      return `${acc} C ${cp1x},${prev.y} ${cp2x},${point.y} ${point.x},${point.y}`;
    }, '') : '';

  const areaD = points.length > 1 ? 
    `${pathD} L ${points[points.length - 1].x} ${chartHeight - padding.bottom} L ${points[0].x} ${chartHeight - padding.bottom} Z` : '';

  // yTickValues already calculated above with the adjusted range
  return (
    <div className="balance-chart-container">
      <div className="balance-chart-header">
        <h3>Balance History</h3>
        <div className="period-selector">
          <button 
            className={period === '7d' ? 'active' : ''} 
            onClick={() => setPeriod('7d')}
          >
            7D
          </button>
          <button 
            className={period === '30d' ? 'active' : ''} 
            onClick={() => setPeriod('30d')}
          >
            30D
          </button>
          <button 
            className={period === '90d' ? 'active' : ''} 
            onClick={() => setPeriod('90d')}
          >
            90D
          </button>
        </div>
      </div>
      
      <motion.div 
        className="balance-chart"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        ref={chartRef}
      >
        <div className="chart-svg-container">
          <svg 
            ref={svgRef}
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            preserveAspectRatio="none"
            className="chart-svg"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
          {/* Gradient for area fill */}
          <defs>
            <linearGradient id="balanceGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.3" />
              <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0.05" />
            </linearGradient>
            <filter id="glow">
              <feGaussianBlur stdDeviation="0.5" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>
          
          {/* Y-axis grid lines */}
          {yTickValues.map((value, i) => {
            const y = getYPosition(value);
            return (
              <g key={`y-${i}`}>
                <line
                  x1={padding.left}
                  y1={y}
                  x2={chartWidth - padding.right}
                  y2={y}
                  stroke="rgba(255, 255, 255, 0.1)"
                  strokeWidth="0.1"
                  strokeDasharray="0.5,0.5"
                />
                <text
                  x={padding.left - 10}
                  y={y}
                  fontSize="14"
                  fill="var(--text-secondary)"
                  textAnchor="end"
                  dominantBaseline="middle"
                  fontWeight="500"
                >
                  {formatCurrency(value)}
                </text>
              </g>
            );
          })}

          {/* X-axis grid lines and labels */}
          {tickEntries.map((entry, idx) => {
            const xPosition = getXPosition(entry.date);
            return (
              <g key={`x-${entry.date}-${idx}`}>
                <line
                  x1={xPosition}
                  y1={padding.top}
                  x2={xPosition}
                  y2={chartHeight - padding.bottom}
                  stroke="rgba(255, 255, 255, 0.08)"
                  strokeWidth="0.12"
                />
                <text
                  x={xPosition}
                  y={chartHeight - padding.bottom + 18}
                  fontSize="13"
                  fill="var(--text-secondary)"
                  textAnchor="middle"
                  fontWeight="500"
                  style={{
                    pointerEvents: 'none',
                    userSelect: 'none'
                  }}
                >
                  {formatDate(entry.date)}
                </text>
              </g>
            );
          })}
          
          {/* Area */}
          <path
            d={areaD}
            fill="url(#balanceGradient)"
            className="chart-area"
          />
          
          {/* Line */}
          <path
            d={pathD}
            fill="none"
            stroke="var(--accent-primary)"
            strokeWidth="1.5"
            className="chart-line"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          
          {/* Points */}
          {points.map((point, index) => {
            const isHovered = hoveredPoint === index;

            return (
              <g key={index}>
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={isHovered ? "5" : "3.5"}
                  fill={isHovered ? "var(--accent-primary)" : "var(--card-bg)"}
                  stroke="var(--accent-primary)"
                  strokeWidth={isHovered ? "2.5" : "1.25"}
                  className={`chart-point ${isHovered ? 'hovered' : ''}`}
                  style={{
                    filter: isHovered ? 'drop-shadow(0 0 10px var(--accent-secondary))' : 'none',
                    transition: 'all 0.18s ease',
                    opacity: isHovered ? 1 : 0.85
                  }}
                />
                {isHovered && (
                  <text
                    x={point.x}
                    y={point.y - 12}
                    textAnchor="middle"
                    fontSize="11"
                    fill="var(--text-primary)"
                    fontWeight="600"
                    style={{
                      filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.65))',
                      pointerEvents: 'none',
                      userSelect: 'none'
                    }}
                  >
                    {formatCurrency(point.balance)}
                  </text>
                )}
              </g>
            );
          })}
          </svg>
        </div>
      </motion.div>
    </div>
  );
};

export default BalanceChart;
