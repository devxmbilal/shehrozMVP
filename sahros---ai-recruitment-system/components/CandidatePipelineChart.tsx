
import React, { useEffect, useRef } from 'react';

declare const Chart: any;

interface CandidatePipelineChartProps {
  stats: {
    screening: number;
    automatedInterview: number;
    manualInterview: number;
  };
}

const isDarkMode = () => window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;

export const CandidatePipelineChart: React.FC<CandidatePipelineChartProps> = ({ stats }) => {
  const chartRef = useRef<HTMLCanvasElement>(null);
  const chartInstance = useRef<any>(null);

  useEffect(() => {
    if (typeof Chart === 'undefined') {
        // Handle case where Chart.js might not be loaded yet
        console.warn("Chart.js is not loaded.");
        return;
    }
    
    if(chartRef.current) {
        renderChart(chartRef.current);
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
        if (chartRef.current) {
            renderChart(chartRef.current);
        }
    };
    mediaQuery.addEventListener('change', handleChange);

    return () => {
      if (chartInstance.current) {
        chartInstance.current.destroy();
      }
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, [stats]);

  const renderChart = (canvas: HTMLCanvasElement) => {
    if (chartInstance.current) {
      chartInstance.current.destroy();
    }
    
    const darkTheme = isDarkMode();
    const gridColor = darkTheme ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)';
    const ticksColor = darkTheme ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)';
    const labelColor = darkTheme ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.9)';

    chartInstance.current = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: ['Screening', 'AI Interview', 'Manual Interview'],
        datasets: [{
          label: 'Number of Candidates',
          data: [
            stats.screening,
            stats.automatedInterview,
            stats.manualInterview
          ],
          backgroundColor: [
            'rgba(96, 165, 250, 0.7)',  // blue-400
            'rgba(59, 130, 246, 0.7)',  // blue-500
            'rgba(37, 99, 235, 0.7)'   // blue-600
          ],
          borderColor: [
            'rgba(96, 165, 250, 1)',
            'rgba(59, 130, 246, 1)',
            'rgba(37, 99, 235, 1)'
          ],
          borderWidth: 1,
          borderRadius: 4,
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            beginAtZero: true,
            grid: {
              color: gridColor,
              borderColor: gridColor,
            },
            ticks: {
              color: ticksColor,
              precision: 0,
            }
          },
          y: {
            grid: {
              display: false,
              borderColor: gridColor,
            },
            ticks: {
                color: ticksColor,
                font: {
                    size: 14,
                    weight: '500'
                }
            }
          }
        },
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            backgroundColor: darkTheme ? '#334155' : '#FFFFFF',
            titleColor: darkTheme ? '#FFFFFF' : '#334155',
            bodyColor: darkTheme ? '#FFFFFF' : '#334155',
            borderColor: gridColor,
            borderWidth: 1,
          }
        }
      }
    });
  };

  return <div style={{ position: 'relative', height: '250px' }}><canvas ref={chartRef}></canvas></div>;
};
