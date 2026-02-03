

import React, { useEffect, useRef } from 'react';
import type { DISCProfile } from '../types';

declare const Chart: any;

interface PsychometricChartProps {
  analysis: DISCProfile;
}

const isDarkMode = () => window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;

export const PsychometricChart: React.FC<PsychometricChartProps> = ({ analysis }) => {
  const chartRef = useRef<HTMLCanvasElement>(null);
  const chartInstance = useRef<any>(null);

  useEffect(() => {
    if (!analysis) return;
    
    if (typeof Chart === 'undefined') {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/chart.js';
        script.onload = () => {
            if(chartRef.current) {
                renderChart(chartRef.current);
            }
        };
        document.body.appendChild(script);
    } else {
         if(chartRef.current) {
            renderChart(chartRef.current);
         }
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
  }, [analysis]);

  const renderChart = (canvas: HTMLCanvasElement) => {
    if (chartInstance.current) {
      chartInstance.current.destroy();
    }
    
    const darkTheme = isDarkMode();
    const gridColor = darkTheme ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.1)';
    const ticksColor = darkTheme ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)';
    const pointLabelColor = darkTheme ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.9)';


    chartInstance.current = new Chart(canvas, {
      type: 'radar',
      data: {
        labels: ['Dominance', 'Influence', 'Steadiness', 'Conscientiousness'],
        datasets: [{
          label: 'DISC Profile Score',
          data: [
            analysis.dominance,
            analysis.influence,
            analysis.steadiness,
            analysis.conscientiousness
          ],
          fill: true,
          backgroundColor: 'rgba(59, 130, 246, 0.2)',
          borderColor: 'rgba(59, 130, 246, 1)',
          pointBackgroundColor: 'rgba(59, 130, 246, 1)',
          pointBorderColor: '#fff',
          pointHoverBackgroundColor: '#fff',
          pointHoverBorderColor: 'rgba(59, 130, 246, 1)'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        elements: {
          line: {
            borderWidth: 2
          }
        },
        scales: {
          r: {
            angleLines: {
              color: gridColor,
            },
            grid: {
              color: gridColor,
            },
            pointLabels: {
              color: pointLabelColor,
              font: {
                size: 12,
                weight: 'bold'
              }
            },
            ticks: {
              color: ticksColor,
              backdropColor: 'transparent',
              stepSize: 25
            },
            min: 0,
            max: 100
          }
        },
        plugins: {
          legend: {
            display: false
          }
        }
      }
    });
  };

  return <div style={{ position: 'relative', height: '150px' }}><canvas ref={chartRef}></canvas></div>;
};